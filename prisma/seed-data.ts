// Dữ liệu ban đầu: quy định, 5 loại sảnh, 2 ca, 100 món ăn, 20 dịch vụ, 3 tài khoản và dữ liệu demo tùy chọn.
// Chạy lại nhiều lần an toàn: phần nào đã có thì bỏ qua, không ghi đè cấu hình người dùng đã sửa.
import { toDate, toIso, type Db } from '../src/main/lib/db'
import { hashPassword } from '../src/main/lib/password'
import { calculateInvoice, todayInVietnam } from '../src/shared/rules'
import { COUPLES, DEMO_EVENTS, DISHES, HALL_TYPES, HALLS, SERVICES, USERS } from './seed-catalog'

/** Dữ liệu bắt buộc để ứng dụng hoạt động. */
export type SeedPasswords = { tiepnhan: string; thanhtoan: string; quanly: string }

export async function seedBase(db: Db, passwords: SeedPasswords): Promise<void> {
  if (await db.regulation.findUnique({ where: { id: 1 } })) return
  const values = Object.values(passwords)
  if (values.some((password) => password.length < 8) || new Set(values).size !== values.length)
    throw new Error('Mật khẩu khởi tạo phải khác nhau và có ít nhất 8 ký tự')
  const users = await Promise.all(
    USERS.map(async ([username, fullName, role]) => ({
      username,
      fullName,
      role,
      passwordHash: await hashPassword(passwords[username])
    }))
  )
  await db.$transaction(async (tx) => {
    await tx.hallType.createMany({ data: HALL_TYPES.map(([name, price]) => ({ name, minPricePerTable: price })) })
    const typeId = new Map((await tx.hallType.findMany()).map((type) => [type.name, type.id]))
    await tx.hall.createMany({
      data: HALLS.map(([name, type, maxTables]) => ({ name, maxTables, hallTypeId: typeId.get(type)! }))
    })
    await tx.shift.createMany({
      data: [
        { name: 'Trưa', time: '10:00 - 14:00' },
        { name: 'Tối', time: '17:00 - 21:30' }
      ]
    })
    await tx.dish.createMany({ data: DISHES })
    await tx.service.createMany({ data: SERVICES.map(([name, unitPrice]) => ({ name, unitPrice })) })
    await tx.user.createMany({
      data: users
    })
    // Tạo sau cùng: dòng này đánh dấu CSDL đã sẵn sàng.
    await tx.regulation.create({ data: { id: 1, penaltyEnabled: true, penaltyRate: 1 } })
  })
}

/** Tiệc và hóa đơn mẫu để demo; bỏ qua khi CSDL đã có tiệc. */
export async function seedDemo(db: Db): Promise<void> {
  if ((await db.booking.count()) > 0) return
  const [halls, shifts, dishes, services, creator] = await Promise.all([
    db.hall.findMany({ orderBy: { id: 'asc' }, include: { hallType: true } }),
    db.shift.findMany({ orderBy: { id: 'asc' } }),
    db.dish.findMany({ orderBy: { id: 'asc' } }),
    db.service.findMany({ orderBy: { id: 'asc' } }),
    db.user.findUniqueOrThrow({ where: { username: 'tiepnhan' } })
  ])
  const today = Date.parse(todayInVietnam())
  const dayFromToday = (offset: number) => toIso(new Date(today + offset * 86_400_000))

  for (const [index, [offset, late]] of DEMO_EVENTS.entries()) {
    const hall = halls[index % halls.length]!
    const menu = [0, 10, 18, 35, 46, 57, 80, 95].map((start) => dishes[(start + index) % dishes.length]!)
    const chosen = [index, index + 4, index + 9].map((position) => services[position % services.length]!)
    const lines = chosen.map((service) => ({
      serviceId: service.id,
      serviceName: service.name,
      quantity: 1,
      unitPrice: Number(service.unitPrice)
    }))
    const eventDate = dayFromToday(offset)
    const tablePrice = menu.reduce((sum, dish) => sum + Number(dish.unitPrice), 0)
    const tableCount = Math.min(hall.maxTables - 2, 15 + index * 3)
    const depositAmount = 10_000_000
    const booking = await db.booking.create({
      data: {
        groomName: COUPLES[index]![0],
        brideName: COUPLES[index]![1],
        phone: `090000000${index}`,
        eventDate: toDate(eventDate),
        bookedAt: toDate(dayFromToday(offset - 45)),
        hallId: hall.id,
        hallName: hall.name,
        hallTypeName: hall.hallType.name,
        shiftId: shifts[index % shifts.length]!.id,
        shiftName: shifts[index % shifts.length]!.name,
        shiftTime: shifts[index % shifts.length]!.time,
        createdById: creator.id,
        tableCount,
        spareTables: 2,
        tablePrice,
        depositAmount,
        dishes: { create: menu.map((dish) => ({ dishId: dish.id, dishName: dish.name, unitPrice: dish.unitPrice })) },
        services: { create: lines }
      }
    })
    if (late === null) continue
    const paidAt = dayFromToday(offset + late)
    const { daysLate: _daysLate, ...amounts } = calculateInvoice({
      tableCount,
      tablePrice,
      services: lines,
      depositAmount,
      eventDate,
      paidAt,
      penaltyEnabled: true,
      penaltyRate: 1
    })
    await db.invoice.create({
      data: {
        bookingId: booking.id,
        paidAt: toDate(paidAt),
        tableCount,
        tablePrice,
        depositAmount,
        ...amounts,
        details: {
          create: lines.map((line) => ({
            ...line,
            amount: line.quantity * line.unitPrice
          }))
        }
      }
    })
  }
}
