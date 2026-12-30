// F04, F05, F06: hóa đơn, báo cáo tháng và thay đổi quy định.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { bookingData, db, dishId, loggedIn, reset, serviceId } from './helpers'

const REGULATION = { penaltyEnabled: true, penaltyRate: 1 }

type Station = Awaited<ReturnType<typeof loggedIn>>
let reception: Station
let cashier: Station
let manager: Station
beforeAll(async () => {
  await reset()
  reception = await loggedIn('tiepnhan')
  // Thu ngân và quản lý làm việc sau ngày tiệc để thử được tình huống trả trễ.
  cashier = await loggedIn('thanhtoan', '2027-01-15')
  manager = await loggedIn('quanly', '2027-01-15')
})
beforeEach(async () => {
  await db.invoice.deleteMany()
  await db.booking.deleteMany()
  await manager.ok('regulations:save', { penaltyEnabled: true, penaltyRate: 1 })
})
afterAll(() => db.$disconnect())

/** Tiệc 10 bàn x 1.000.000 + 2 x 500.000 dịch vụ = 11.000.000, cọc 1.000.000. */
async function newBooking(eventDate = '2026-12-20'): Promise<number> {
  const service = await serviceId('Dịch vụ kiểm thử', 500_000)
  await db.service.update({ where: { id: service }, data: { unitPrice: 500_000 } })
  const data = await bookingData({ eventDate, services: [{ serviceId: service, quantity: 2 }] })
  return (await reception.ok('bookings:create', data)).id
}

describe('F04 Lập hóa đơn', () => {
  it('TC-F04-01 đúng hạn: xem trước khớp với hóa đơn đã lưu', async () => {
    const bookingId = await newBooking()
    const preview = await cashier.ok('invoices:preview', { bookingId, paidAt: '2026-12-20' })
    const expected = { total: 11_000_000, penalty: 0, remainingAmount: 10_000_000 }
    expect(preview).toMatchObject(expected)
    const { id } = await cashier.ok('invoices:create', {
      bookingId,
      paidAt: '2026-12-20',
      confirmedRegulation: REGULATION
    })
    expect(await cashier.ok('invoices:get', { id })).toMatchObject({
      ...expected,
      tableTotal: 10_000_000,
      serviceTotal: 1_000_000,
      depositAmount: 1_000_000,
      details: [{ quantity: 2, unitPrice: 500_000, amount: 1_000_000 }]
    })
  })

  it('TC-F04-08 từ chối lưu nếu quy định đổi sau khi xem trước, cho xác nhận lại', async () => {
    const bookingId = await newBooking()
    const input = { bookingId, paidAt: '2026-12-23' }
    const preview = await cashier.ok('invoices:preview', input)
    await manager.ok('regulations:save', { penaltyEnabled: true, penaltyRate: 2 })
    expect(
      await cashier.call('invoices:create', {
        ...input,
        confirmedRegulation: { penaltyEnabled: preview.penaltyEnabled, penaltyRate: preview.penaltyRate }
      })
    ).toMatchObject({ ok: false, error: /thay đổi/ })
    expect(await db.invoice.count()).toBe(0)
    const updated = await cashier.ok('invoices:preview', input)
    const invoice = await cashier.ok('invoices:create', {
      ...input,
      confirmedRegulation: { penaltyEnabled: updated.penaltyEnabled, penaltyRate: updated.penaltyRate }
    })
    expect((await cashier.ok('invoices:get', { id: invoice.id })).penalty).toBe(updated.penalty)
  })

  it('TC-F04-02 trễ 3 ngày: phạt 1%/ngày trên tổng hóa đơn', async () => {
    const bookingId = await newBooking()
    const { id } = await cashier.ok('invoices:create', {
      bookingId,
      paidAt: '2026-12-23',
      confirmedRegulation: REGULATION
    })
    expect(await cashier.ok('invoices:get', { id })).toMatchObject({
      daysLate: 3,
      penalty: 330_000,
      remainingAmount: 10_330_000
    })
  })

  it('TC-F04-03 trễ nhưng quy định phạt đang tắt', async () => {
    const bookingId = await newBooking()
    await manager.ok('regulations:save', { penaltyEnabled: false, penaltyRate: 1 })
    expect(await cashier.ok('invoices:preview', { bookingId, paidAt: '2026-12-23' })).toMatchObject({ penalty: 0 })
  })

  it('TC-F04-04 dùng giá dịch vụ lúc đặt tiệc, không dùng giá mới (QĐ4)', async () => {
    const bookingId = await newBooking()
    const service = await serviceId('Dịch vụ kiểm thử', 500_000)
    await manager.ok('services:save', { id: service, name: 'Dịch vụ kiểm thử', unitPrice: 900_000 })
    expect(await cashier.ok('invoices:preview', { bookingId, paidAt: '2026-12-20' })).toMatchObject({
      serviceTotal: 1_000_000
    })
  })

  it('TC-F04-05 mỗi tiệc chỉ có một hóa đơn, kể cả khi hai máy lưu cùng lúc', async () => {
    const bookingId = await newBooking()
    const input = { bookingId, paidAt: '2026-12-20', confirmedRegulation: REGULATION }
    const results = await Promise.all([cashier.call('invoices:create', input), manager.call('invoices:create', input)])
    expect(results.filter((result) => result.ok)).toHaveLength(1)
    expect(await cashier.call('invoices:create', input)).toEqual({ ok: false, error: 'Tiệc này đã có hóa đơn' })
    expect(await db.invoice.count()).toBe(1)
  })

  it.each([
    ['trước ngày đặt', '2026-12-09', false],
    ['đúng ngày đặt', '2026-12-10', true],
    ['hôm nay', '2027-01-15', true],
    ['ngày mai', '2027-01-16', false]
  ])('TC-F04-06 ngày thanh toán %s', async (_name, paidAt, expected) => {
    const bookingId = await newBooking()
    expect((await cashier.call('invoices:preview', { bookingId, paidAt })).ok).toBe(expected)
  })

  it('TC-F04-07 tra cứu tiệc chưa có hóa đơn', async () => {
    const paid = await newBooking('2026-12-20')
    const unpaid = await newBooking('2026-12-21')
    await cashier.ok('invoices:create', { bookingId: paid, paidAt: '2026-12-20', confirmedRegulation: REGULATION })
    const rows = await cashier.ok('bookings:search', { unpaidOnly: true })
    expect(rows.map((row) => row.id)).toEqual([unpaid])
  })
})

describe('F05 Báo cáo tháng', () => {
  it('TC-F05-01 gộp theo ngày thanh toán, không gồm tiền phạt và tháng khác', async () => {
    for (const [eventDate, paidAt] of [
      ['2026-12-20', '2026-12-20'],
      ['2026-12-21', '2026-12-23'],
      ['2026-12-22', '2026-12-23'],
      ['2026-12-31', '2027-01-01']
    ] as const)
      await cashier.ok('invoices:create', {
        bookingId: await newBooking(eventDate),
        paidAt,
        confirmedRegulation: REGULATION
      })
    const report = await manager.ok('reports:monthly', { month: 12, year: 2026 })
    expect(report).toEqual({
      month: 12,
      year: 2026,
      totalRevenue: 33_000_000,
      days: [
        { day: 20, bookingCount: 1, revenue: 11_000_000, revenueRatio: 33.33 },
        { day: 23, bookingCount: 2, revenue: 22_000_000, revenueRatio: 66.67 }
      ]
    })
    expect((await manager.ok('reports:monthly', { month: 1, year: 2027 })).totalRevenue).toBe(11_000_000)
  })

  it('TC-F05-02 tháng không có hóa đơn', async () => {
    expect(await manager.ok('reports:monthly', { month: 6, year: 2026 })).toMatchObject({ totalRevenue: 0, days: [] })
  })

  it('TC-F05-03 lập lại báo cáo thì thay bản cũ, không nhân đôi', async () => {
    const bookingId = await newBooking()
    await cashier.ok('invoices:create', { bookingId, paidAt: '2026-12-20', confirmedRegulation: REGULATION })
    await manager.ok('reports:monthly', { month: 12, year: 2026 })
    await manager.ok('reports:monthly', { month: 12, year: 2026 })
    const reports = await db.monthlyReport.findMany({ where: { month: 12, year: 2026 }, include: { details: true } })
    expect(reports).toHaveLength(1)
    expect(reports[0]?.details).toHaveLength(1)
  })
})

describe('F06 Thay đổi quy định', () => {
  it('TC-F06-01 đổi giá tối thiểu áp dụng cho phiếu mới, phiếu cũ giữ nguyên', async () => {
    const oldBooking = await newBooking()
    const type = await db.hallType.findUniqueOrThrow({ where: { name: 'A' } })
    await manager.ok('hallTypes:save', { id: type.id, name: 'A', minPricePerTable: 1_050_000 })
    expect(await reception.call('bookings:create', await bookingData({ eventDate: '2026-12-28' }))).toMatchObject({
      ok: false,
      error: /tối thiểu/
    })
    expect((await reception.ok('bookings:get', { id: oldBooking })).tablePrice).toBe(1_000_000)
    await manager.ok('hallTypes:save', { id: type.id, name: 'A', minPricePerTable: 1_000_000 })
  })

  it('TC-F06-02 đổi tỷ lệ phạt không làm thay đổi hóa đơn đã lập', async () => {
    const { id } = await cashier.ok('invoices:create', {
      bookingId: await newBooking(),
      paidAt: '2026-12-23',
      confirmedRegulation: REGULATION
    })
    await manager.ok('regulations:save', { penaltyEnabled: true, penaltyRate: 2.5 })
    expect((await cashier.ok('invoices:get', { id })).penalty).toBe(330_000)
    const next = await newBooking('2026-12-21')
    expect(await cashier.ok('invoices:preview', { bookingId: next, paidAt: '2026-12-22' })).toMatchObject({
      penalty: 275_000
    })
  })

  it('TC-F06-10 chặn ngừng loại còn sảnh dùng và giữ loại trên phiếu cũ sau khi chuyển sảnh', async () => {
    await manager.ok('hallTypes:save', { name: 'Loại thử', minPricePerTable: 1_000_000 })
    const typeA = await db.hallType.findUniqueOrThrow({ where: { name: 'Loại thử' } })
    const typeB = await db.hallType.findUniqueOrThrow({ where: { name: 'B' } })
    await reception.ok('halls:save', { name: 'Sảnh thử', hallTypeId: typeA.id, maxTables: 20 })
    const hall = await db.hall.findUniqueOrThrow({ where: { name: 'Sảnh thử' } })
    const bookingId = (await reception.ok('bookings:create', await bookingData({ hallId: hall.id }))).id
    expect(await manager.call('hallTypes:remove', { id: typeA.id })).toMatchObject({ ok: false, error: /chuyển/ })
    await reception.ok('halls:save', {
      id: hall.id,
      name: hall.name,
      hallTypeId: typeB.id,
      maxTables: hall.maxTables,
      note: hall.note
    })
    await manager.ok('hallTypes:remove', { id: typeA.id })
    expect((await reception.ok('bookings:get', { id: bookingId })).hallTypeName).toBe('Loại thử')
    expect(await db.hall.findMany({ where: { hallTypeId: typeA.id, isActive: true } })).toHaveLength(0)
  })

  it('TC-F06-11 không đặt sảnh thuộc loại đã ngừng trong dữ liệu cũ', async () => {
    const type = await db.hallType.findUniqueOrThrow({ where: { name: 'A' } })
    const data = await bookingData()
    try {
      await db.hallType.update({ where: { id: type.id }, data: { isActive: false } })
      expect(await reception.call('bookings:create', data)).toMatchObject({ ok: false, error: /loại sảnh/ })
      const halls = await reception.ok('halls:availability', { eventDate: data.eventDate, shiftId: data.shiftId })
      expect(halls.some((hall) => hall.id === data.hallId)).toBe(false)
    } finally {
      await db.hallType.update({ where: { id: type.id }, data: { isActive: true } })
    }
  })

  it('TC-F06-12 phiếu đã đặt giữ giờ ca cũ khi giờ ca được cập nhật', async () => {
    const bookingId = await newBooking()
    const original = await reception.ok('bookings:get', { id: bookingId })
    const shift = await db.shift.findUniqueOrThrow({ where: { name: 'Trưa' } })
    try {
      await manager.ok('shifts:save', { id: shift.id, name: shift.name, time: '11:00 - 15:00' })
      expect((await reception.ok('bookings:get', { id: bookingId })).shiftTime).toBe(original.shiftTime)
      const search = await reception.ok('bookings:search', { keyword: 'Nguyễn Văn An' })
      expect(search.find((row) => row.id === bookingId)?.shiftTime).toBe(original.shiftTime)
      const later = await newBooking('2026-12-21')
      expect((await reception.ok('bookings:get', { id: later })).shiftTime).toBe('11:00 - 15:00')
    } finally {
      await manager.ok('shifts:save', { id: shift.id, name: shift.name, time: shift.time })
    }
  })

  it('TC-F06-03 thêm ca, món ăn, dịch vụ, loại sảnh rồi xóa khi chưa dùng', async () => {
    await manager.ok('shifts:save', { name: 'Sáng', time: '07:00 - 10:00' })
    await manager.ok('dishes:save', { name: 'Món mới', unitPrice: 50_000 })
    await manager.ok('services:save', { name: 'Dịch vụ mới', unitPrice: 0 })
    await manager.ok('hallTypes:save', { name: 'F', minPricePerTable: 2_000_000 })
    const kinds = ['shifts', 'dishes', 'services', 'hallTypes'] as const
    for (const [index, name] of ['Sáng', 'Món mới', 'Dịch vụ mới', 'F'].entries()) {
      const kind = kinds[index]!
      const row = (await manager.ok(`${kind}:list`, undefined)).find((item) => item.name === name)
      expect(row, name).toBeDefined()
      expect(await manager.ok(`${kind}:remove`, { id: row!.id })).toEqual({ deactivated: false })
    }
  })

  it('TC-F06-04 xóa món đã dùng: ngừng sử dụng, phiếu cũ còn nguyên tên và giá', async () => {
    const bookingId = await newBooking()
    const dish = await dishId(1_000_000)
    expect(await manager.ok('dishes:remove', { id: dish })).toEqual({ deactivated: true })
    expect((await reception.ok('bookings:get', { id: bookingId })).dishes[0]).toMatchObject({ unitPrice: 1_000_000 })
    await db.dish.update({ where: { id: dish }, data: { isActive: true } })
  })

  it('TC-F06-05 thêm lại món đã ngừng sử dụng', async () => {
    await newBooking()
    const dish = await db.dish.findUniqueOrThrow({ where: { id: await dishId(1_000_000) } })
    await manager.ok('dishes:remove', { id: dish.id })
    await manager.ok('dishes:save', { name: dish.name, unitPrice: 1_000_000 })
    const listed = (await manager.ok('dishes:list', undefined)).filter((row) => row.name === dish.name)
    expect(listed).toHaveLength(1)
  })

  it('TC-F06-06 ràng buộc CHECK chặn ghi sai trực tiếp vào CSDL', async () => {
    await expect(db.$executeRaw`UPDATE regulations SET penalty_rate = 101`).rejects.toThrow()
    await expect(db.$executeRaw`UPDATE halls SET max_tables = 0`).rejects.toThrow()
  })
})
