// CR-01: đăng nhập, phân quyền và các kiểm thử bảo mật ở cửa dispatch.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { seedBase } from '../../prisma/seed-data'
import { hashPassword, verifyPassword } from '../../src/main/lib/password'
import { routes } from '../../src/main/routes'
import { bookingData, db, loggedIn, PASSWORD, PASSWORDS, reset, workstation, type Username } from './helpers'

beforeAll(reset)
afterAll(() => db.$disconnect())

describe('Đăng nhập', () => {
  it.each([
    ['tiepnhan', 'RECEPTIONIST'],
    ['thanhtoan', 'CASHIER'],
    ['quanly', 'MANAGER']
  ])('TC-A-01 tài khoản %s vào đúng vai trò %s', async (username, role) => {
    const station = workstation()
    expect(await station.ok('auth:login', { username, password: PASSWORDS[username as Username] })).toMatchObject({
      username,
      role
    })
    expect(station.session.user?.role).toBe(role)
  })

  it('TC-A-07 không chấp nhận mật khẩu khởi tạo trùng nhau hoặc quá ngắn', async () => {
    await db.regulation.delete({ where: { id: 1 } })
    try {
      await expect(
        seedBase(db, { tiepnhan: 'matkhauchung', thanhtoan: 'matkhauchung', quanly: 'matkhauquanly' })
      ).rejects.toThrow(/khác nhau/)
      await expect(
        seedBase(db, { tiepnhan: 'ngan', thanhtoan: 'matkhauthanhtoan', quanly: 'matkhauquanly' })
      ).rejects.toThrow(/8 ký tự/)
    } finally {
      await db.regulation.create({ data: { id: 1, penaltyEnabled: true, penaltyRate: 1 } })
    }
  })

  it('TC-A-08 mật khẩu khởi tạo của nhân viên không đăng nhập được tài khoản quản lý', async () => {
    const result = await workstation().call('auth:login', { username: 'quanly', password: PASSWORDS.tiepnhan })
    expect(result.ok).toBe(false)
    expect((await workstation().call('auth:login', { username: 'quanly', password: PASSWORDS.quanly })).ok).toBe(true)
    const users = await db.user.findMany()
    expect(new Set(users.map((user) => user.passwordHash)).size).toBe(users.length)
  })

  it('TC-A-02 sai mật khẩu và sai tên cho cùng một thông báo', async () => {
    const wrongPassword = await workstation().call('auth:login', { username: 'tiepnhan', password: 'sai' })
    const wrongName = await workstation().call('auth:login', { username: 'khongco', password: 'sai' })
    expect(wrongPassword).toEqual({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' })
    expect(wrongName).toEqual(wrongPassword)
  })

  it('TC-A-03 khóa 1 phút sau 5 lần sai, hết hạn thì vào lại được', async () => {
    const station = workstation()
    for (let attempt = 0; attempt < 5; attempt++)
      await station.call('auth:login', { username: 'thanhtoan', password: 'sai' })
    const correct = { username: 'thanhtoan', password: PASSWORDS.thanhtoan }
    expect(await station.call('auth:login', correct)).toMatchObject({ ok: false, error: /1 phút/ })

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
    expect((await station.call('auth:login', correct)).ok).toBe(true)
    vi.restoreAllMocks()
  })

  it('TC-A-04 tài khoản ngừng hoạt động không vào được', async () => {
    await db.user.create({
      data: {
        username: 'nghiviec',
        fullName: 'Đã nghỉ',
        role: 'CASHIER',
        isActive: false,
        passwordHash: await hashPassword(PASSWORD)
      }
    })
    expect((await workstation().call('auth:login', { username: 'nghiviec', password: PASSWORD })).ok).toBe(false)
  })

  it('TC-A-05 đăng xuất xóa phiên', async () => {
    const station = await loggedIn('tiepnhan')
    await station.ok('auth:logout', undefined)
    expect(await station.call('halls:list', undefined)).toEqual({ ok: false, error: 'Bạn chưa đăng nhập' })
  })

  it('TC-A-06 đổi mật khẩu cần đúng mật khẩu cũ và có hiệu lực ngay', async () => {
    const station = await loggedIn('tiepnhan')
    const newPassword = `${PASSWORD}-moi`
    expect(await station.call('auth:changePassword', { currentPassword: 'sai', newPassword })).toMatchObject({
      ok: false,
      error: 'Mật khẩu hiện tại không đúng'
    })
    await station.ok('auth:changePassword', { currentPassword: PASSWORD, newPassword })
    expect((await workstation().call('auth:login', { username: 'tiepnhan', password: PASSWORD })).ok).toBe(false)
    expect((await workstation().call('auth:login', { username: 'tiepnhan', password: newPassword })).ok).toBe(true)
    await station.ok('auth:changePassword', { currentPassword: newPassword, newPassword: PASSWORD })
  })
})

describe('Bảo mật', () => {
  it('TC-S-01 mọi kênh đều từ chối khi chưa đăng nhập', async () => {
    const station = workstation()
    for (const channel of Object.keys(routes))
      expect(await station.send(channel, {}), channel).toEqual({ ok: false, error: 'Bạn chưa đăng nhập' })
  })

  it('TC-S-02 ma trận quyền: vai trò ngoài danh sách bị từ chối ở từng kênh', async () => {
    let denied = 0
    for (const username of ['tiepnhan', 'thanhtoan', 'quanly'] satisfies Username[]) {
      const station = await loggedIn(username)
      for (const [channel, { roles }] of Object.entries(routes)) {
        if ((roles as readonly string[]).includes(station.session.user!.role)) continue
        denied++
        expect(await station.send(channel, {}), `${username} ${channel}`).toEqual({
          ok: false,
          error: 'Bạn không có quyền dùng chức năng này'
        })
      }
    }
    expect(denied).toBeGreaterThan(20)
  })

  it('TC-S-03 kênh lạ và tên thuộc tính có sẵn của object bị từ chối', async () => {
    const station = await loggedIn('quanly')
    for (const channel of ['users:list', '__proto__', 'constructor', 'toString'])
      expect(await station.send(channel, {})).toEqual({ ok: false, error: 'Chức năng không tồn tại' })
  })

  it('TC-S-04 chuỗi SQL injection chỉ được xem là dữ liệu', async () => {
    const station = await loggedIn('quanly')
    for (const keyword of ["' OR '1'='1", "'; DROP TABLE bookings; --"])
      expect(await station.ok('bookings:search', { keyword })).toEqual([])
    expect(await db.booking.count()).toBe(0)
    expect((await workstation().call('auth:login', { username: "' OR 1=1 --", password: 'x' })).ok).toBe(false)
  })

  it('TC-S-05 mật khẩu được băm có salt, không lưu dạng rõ', async () => {
    const [first, second] = await Promise.all([hashPassword(PASSWORD), hashPassword(PASSWORD)])
    expect(first).not.toBe(second)
    expect(await verifyPassword(PASSWORD, first)).toBe(true)
    expect(await verifyPassword(`${PASSWORD}x`, first)).toBe(false)
    for (const user of await db.user.findMany()) expect(user.passwordHash).not.toContain(PASSWORD)
  })

  it('TC-S-06 giá và người lập do giao diện gửi thêm bị bỏ qua', async () => {
    const station = await loggedIn('tiepnhan')
    const data = await bookingData()
    const result = await station.send('bookings:create', {
      ...data,
      tablePrice: 1,
      createdById: 3,
      dishes: data.dishes.map((line) => ({ ...line, unitPrice: 1 }))
    })
    expect(result.ok).toBe(true)
    const saved = await db.booking.findFirstOrThrow({ include: { createdBy: true } })
    expect(Number(saved.tablePrice)).toBe(1_000_000)
    expect(saved.createdBy.username).toBe('tiepnhan')
  })
})
