// Bản chạy thử trên trình duyệt: thay cầu nối IPC bằng dữ liệu giả lập lưu trong localStorage.
// Kiểm tra dữ liệu bằng đúng schema và quy tắc trong src/shared; chỉ dùng để xem giao diện, không thay main process.
import { z } from 'zod'
import { COUPLES, DEMO_EVENTS, DISHES, HALL_TYPES, HALLS, SERVICES, USERS } from '../../prisma/seed-catalog'
import type { Bridge, Result, SessionUser } from '../shared/api'
import {
  calculateInvoice,
  daysLate,
  fitsHall,
  serviceTotalOf,
  summarizeMonth,
  tablePriceOf,
  todayInVietnam
} from '../shared/rules'
import * as s from '../shared/schemas'
import { conflictsWithBooking, overlaps, shiftRange } from '../shared/shifts'

/** Mật khẩu chung của ba tài khoản trong bản chạy thử. */
export const DEMO_PASSWORD = 'demo1234'
const STORAGE_KEY = 'tiec-cuoi-demo-v1'
const DAY_MS = 86_400_000

type Role = SessionUser['role']
interface Item {
  id: number
  name: string
  isActive: boolean
}
interface HallType extends Item {
  minPricePerTable: number
}
interface Hall extends Item {
  hallTypeId: number
  maxTables: number
  note: string
}
interface Shift extends Item {
  time: string
}
interface Dish extends Item {
  unitPrice: number
  note: string
}
interface Service extends Item {
  unitPrice: number
}
interface User {
  id: number
  username: string
  fullName: string
  role: Role
  password: string
}
interface Booking {
  id: number
  hallId: number
  hallName: string
  hallTypeName: string
  shiftId: number
  shiftName: string
  shiftTime: string
  createdById: number
  bookedAt: string
  eventDate: string
  groomName: string
  brideName: string
  phone: string
  tableCount: number
  spareTables: number
  tablePrice: number
  depositAmount: number
  note: string
  dishes: { dishId: number; name: string; unitPrice: number; note: string }[]
  services: { serviceId: number; name: string; quantity: number; unitPrice: number }[]
}
interface Invoice {
  id: number
  bookingId: number
  paidAt: string
  tableCount: number
  tablePrice: number
  depositAmount: number
  tableTotal: number
  serviceTotal: number
  total: number
  penalty: number
  remainingAmount: number
  details: { serviceId: number; serviceName: string; quantity: number; unitPrice: number; amount: number }[]
}
interface State {
  hallTypes: HallType[]
  halls: Hall[]
  shifts: Shift[]
  dishes: Dish[]
  services: Service[]
  users: User[]
  regulation: { penaltyEnabled: boolean; penaltyRate: number }
  bookings: Booking[]
  invoices: Invoice[]
}

class AppError extends Error {}

const vnd = (value: number) => `${value.toLocaleString('vi-VN')} ₫`
const isoFrom = (base: string, offset: number) =>
  new Date(Date.parse(base) + offset * DAY_MS).toISOString().slice(0, 10)
const nextId = (rows: { id: number }[]) => rows.reduce((max, row) => Math.max(max, row.id), 0) + 1

/** Dữ liệu ban đầu giống `pnpm db:seed` với SEED_DEMO=true, tính theo ngày mở trang. */
function seed(): State {
  const today = todayInVietnam()
  const hallTypes = HALL_TYPES.map(([name, minPricePerTable], index) => ({
    id: index + 1,
    name,
    minPricePerTable,
    isActive: true
  }))
  const halls = HALLS.map(([name, type, maxTables], index) => ({
    id: index + 1,
    name,
    hallTypeId: hallTypes.find((row) => row.name === type)!.id,
    maxTables,
    note: '',
    isActive: true
  }))
  const shifts = [
    { id: 1, name: 'Trưa', time: '10:00 - 14:00', isActive: true },
    { id: 2, name: 'Tối', time: '17:00 - 21:30', isActive: true }
  ]
  const dishes = DISHES.map((dish, index) => ({ id: index + 1, ...dish, note: '', isActive: true }))
  const services = SERVICES.map(([name, unitPrice], index) => ({ id: index + 1, name, unitPrice, isActive: true }))
  const users = USERS.map(([username, fullName, role], index) => ({
    id: index + 1,
    username,
    fullName,
    role,
    password: DEMO_PASSWORD
  }))
  const state: State = {
    hallTypes,
    halls,
    shifts,
    dishes,
    services,
    users,
    regulation: { penaltyEnabled: true, penaltyRate: 1 },
    bookings: [],
    invoices: []
  }

  for (const [index, [offset, late]] of DEMO_EVENTS.entries()) {
    const hall = halls[index % halls.length]!
    const shift = shifts[index % shifts.length]!
    const menu = [0, 10, 18, 35, 46, 57, 80, 95].map((start) => dishes[(start + index) % dishes.length]!)
    const chosen = [index, index + 4, index + 9].map((position) => services[position % services.length]!)
    const lines = chosen.map((row) => ({ serviceId: row.id, name: row.name, quantity: 1, unitPrice: row.unitPrice }))
    const eventDate = isoFrom(today, offset)
    const tablePrice = tablePriceOf(menu)
    const tableCount = Math.min(hall.maxTables - 2, 15 + index * 3)
    const booking: Booking = {
      id: index + 1,
      hallId: hall.id,
      hallName: hall.name,
      hallTypeName: hallTypes.find((row) => row.id === hall.hallTypeId)!.name,
      shiftId: shift.id,
      shiftName: shift.name,
      shiftTime: shift.time,
      createdById: 1,
      bookedAt: isoFrom(today, offset - 45),
      eventDate,
      groomName: COUPLES[index]![0],
      brideName: COUPLES[index]![1],
      phone: `090000000${index}`,
      tableCount,
      spareTables: 2,
      tablePrice,
      depositAmount: 10_000_000,
      note: '',
      dishes: menu.map((dish) => ({ dishId: dish.id, name: dish.name, unitPrice: dish.unitPrice, note: '' })),
      services: lines
    }
    state.bookings.push(booking)
    if (late !== null) state.invoices.push(makeInvoice(state, booking, isoFrom(eventDate, late)))
  }
  return state
}

function makeInvoice(state: State, booking: Booking, paidAt: string): Invoice {
  const amounts = calculateInvoice({ ...booking, ...state.regulation, paidAt })
  return {
    id: nextId(state.invoices),
    bookingId: booking.id,
    paidAt,
    tableCount: booking.tableCount,
    tablePrice: booking.tablePrice,
    depositAmount: booking.depositAmount,
    tableTotal: amounts.tableTotal,
    serviceTotal: amounts.serviceTotal,
    total: amounts.total,
    penalty: amounts.penalty,
    remainingAmount: amounts.remainingAmount,
    details: booking.services.map((line) => ({
      serviceId: line.serviceId,
      serviceName: line.name,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      amount: line.quantity * line.unitPrice
    }))
  }
}

function load(): State {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return JSON.parse(saved) as State
  } catch {
    // Dữ liệu cũ hỏng thì tạo lại từ đầu.
  }
  return seed()
}

let state = load()
let user: SessionUser | null = null
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state))

/** Xóa mọi thay đổi và nạp lại dữ liệu mẫu. */
export function resetDemo(): void {
  localStorage.removeItem(STORAGE_KEY)
  state = seed()
}

// Danh mục: thêm mới, dùng lại mục đã ngừng có cùng tên, hoặc cập nhật.
function upsert<T extends Item>(rows: T[], label: string, input: { id?: number; name: string }, data: Partial<T>) {
  const same = rows.find((row) => row.name === input.name && row.id !== input.id)
  if (same?.isActive || (same && input.id)) throw new AppError(`Đã có ${label} "${input.name}"`)
  if (input.id) {
    const row = rows.find((item) => item.id === input.id)
    if (!row) throw new AppError('Không tìm thấy dữ liệu')
    Object.assign(row, data)
  } else if (same) Object.assign(same, data, { isActive: true })
  else rows.push({ id: nextId(rows), isActive: true, ...data } as T)
}

function remove<T extends Item>(rows: T[], id: number, used: boolean) {
  const index = rows.findIndex((row) => row.id === id)
  if (index < 0) throw new AppError('Không tìm thấy dữ liệu')
  if (used) rows[index]!.isActive = false
  else rows.splice(index, 1)
  return { deactivated: used }
}

const active = <T extends Item>(rows: T[]) =>
  rows.filter((row) => row.isActive).sort((a, b) => a.name.localeCompare(b.name, 'vi'))

function listHalls() {
  return active(state.halls).map((hall) => {
    const type = state.hallTypes.find((row) => row.id === hall.hallTypeId)!
    return {
      ...hall,
      hallTypeName: type.name,
      hallTypeActive: type.isActive,
      minPricePerTable: type.minPricePerTable
    }
  })
}

function getBooking(id: number) {
  const row = state.bookings.find((booking) => booking.id === id)
  if (!row) throw new AppError('Không tìm thấy phiếu đặt tiệc')
  const { createdById, hallId: _hall, shiftId: _shift, ...fields } = row
  return {
    ...fields,
    createdBy: state.users.find((item) => item.id === createdById)?.fullName ?? '',
    invoiceId: state.invoices.find((invoice) => invoice.bookingId === id)?.id ?? null,
    dishes: [...row.dishes].sort((a, b) => a.dishId - b.dishId),
    services: [...row.services].sort((a, b) => a.serviceId - b.serviceId)
  }
}

function previewInvoice(input: z.output<typeof s.invoiceInput>, today: string) {
  const booking = getBooking(input.bookingId)
  if (booking.invoiceId) throw new AppError('Tiệc này đã có hóa đơn')
  if (input.paidAt > today) throw new AppError('Ngày thanh toán không được sau hôm nay')
  if (input.paidAt < booking.bookedAt) throw new AppError('Ngày thanh toán không được trước ngày đặt tiệc')
  const amounts = calculateInvoice({ ...booking, ...state.regulation, paidAt: input.paidAt })
  return { booking, ...state.regulation, paidAt: input.paidAt, ...amounts }
}

function createBooking(input: z.output<typeof s.bookingInput>, today: string, me: SessionUser) {
  if (input.eventDate < today) throw new AppError('Ngày tổ chức đã qua, hãy chọn ngày khác')
  const hall = state.halls.find((row) => row.id === input.hallId && row.isActive)
  const type = hall && state.hallTypes.find((row) => row.id === hall.hallTypeId)
  const shift = state.shifts.find((row) => row.id === input.shiftId && row.isActive)
  if (!hall || !type?.isActive) throw new AppError('Sảnh hoặc loại sảnh không còn được sử dụng')
  if (!shift || !shiftRange(shift.time)) throw new AppError('Ca không còn sử dụng hoặc giờ ca không hợp lệ')
  if (
    hall.name !== input.confirmedSlot.hallName ||
    shift.name !== input.confirmedSlot.shiftName ||
    shift.time !== input.confirmedSlot.shiftTime
  )
    throw new AppError('Thông tin sảnh hoặc ca đã thay đổi. Hãy kiểm tra lại lịch trước khi lưu.')
  if (!fitsHall(input.tableCount, input.spareTables, hall.maxTables))
    throw new AppError(`Sảnh ${hall.name} chỉ chứa tối đa ${hall.maxTables} bàn, tính cả bàn dự trữ`)
  const taken = state.bookings.some(
    (row) => row.hallId === hall.id && row.eventDate === input.eventDate && conflictsWithBooking(shift, row)
  )
  if (taken) throw new AppError('Sảnh đã có tiệc trong ngày và khung giờ này, hãy chọn sảnh, ngày hoặc ca khác')

  const check = (item: Dish | Service | undefined, confirmed: { name: string; unitPrice: number }, missing: string) => {
    if (!item?.isActive) throw new AppError(missing)
    if (item.name !== confirmed.name || item.unitPrice !== confirmed.unitPrice)
      throw new AppError(`Tên hoặc đơn giá của “${confirmed.name}” đã thay đổi. Hãy kiểm tra lại phiếu trước khi lưu.`)
    return item
  }
  const dishes = input.dishes.map(({ dishId, note, confirmed }) => {
    const dish = check(
      state.dishes.find((row) => row.id === dishId),
      confirmed,
      'Có món ăn không còn được phục vụ'
    )
    return { dishId, name: dish.name, unitPrice: dish.unitPrice, note }
  })
  const services = input.services.map(({ serviceId, quantity, confirmed }) => {
    const service = check(
      state.services.find((row) => row.id === serviceId),
      confirmed,
      'Có dịch vụ không còn được cung cấp'
    )
    return { serviceId, name: service.name, quantity, unitPrice: service.unitPrice }
  })
  const tablePrice = tablePriceOf(dishes)
  if (tablePrice < type.minPricePerTable)
    throw new AppError(
      `Đơn giá bàn ${vnd(tablePrice)} thấp hơn mức tối thiểu ${vnd(type.minPricePerTable)} của loại sảnh ${type.name}`
    )
  const estimate = tablePrice * input.tableCount + serviceTotalOf(services)
  if (input.depositAmount > estimate)
    throw new AppError(`Tiền đặt cọc không được vượt tổng tiền dự kiến ${vnd(estimate)}`)
  const booking: Booking = {
    id: nextId(state.bookings),
    hallId: hall.id,
    hallName: hall.name,
    hallTypeName: type.name,
    shiftId: shift.id,
    shiftName: shift.name,
    shiftTime: shift.time,
    createdById: me.id,
    bookedAt: today,
    eventDate: input.eventDate,
    groomName: input.groomName,
    brideName: input.brideName,
    phone: input.phone,
    tableCount: input.tableCount,
    spareTables: input.spareTables,
    tablePrice,
    depositAmount: input.depositAmount,
    note: input.note,
    dishes,
    services
  }
  state.bookings.push(booking)
  return { id: booking.id }
}

const ALL: readonly Role[] = ['RECEPTIONIST', 'CASHIER', 'MANAGER']
const RECEPTION: readonly Role[] = ['RECEPTIONIST', 'MANAGER']
const CASHIER: readonly Role[] = ['CASHIER', 'MANAGER']
const MANAGER: readonly Role[] = ['MANAGER']

interface Handler {
  roles: readonly Role[]
  input: z.ZodType
  // Dữ liệu đã qua schema của từng kênh.
  run: (input: never, today: string, me: SessionUser) => unknown
}
const h = <S extends z.ZodType>(
  roles: readonly Role[],
  input: S,
  run: (input: z.output<S>, today: string, me: SessionUser) => unknown
): Handler => ({
  roles,
  input,
  run: run as Handler['run']
})
const used = {
  hall: (id: number) => state.bookings.some((row) => row.hallId === id),
  shift: (id: number) => state.bookings.some((row) => row.shiftId === id),
  dish: (id: number) => state.bookings.some((row) => row.dishes.some((line) => line.dishId === id)),
  service: (id: number) => state.bookings.some((row) => row.services.some((line) => line.serviceId === id))
}

// Cùng vai trò và schema như src/main/routes.ts.
const handlers: Record<string, Handler> = {
  'auth:me': h(ALL, s.empty, (_input, _today, me) => me),
  'auth:logout': h(ALL, s.empty, () => {
    user = null
  }),
  'auth:changePassword': h(ALL, s.changePasswordInput, (input, _today, me) => {
    const row = state.users.find((item) => item.id === me.id)!
    if (row.password !== input.currentPassword) throw new AppError('Mật khẩu hiện tại không đúng')
    row.password = input.newPassword
  }),

  'halls:list': h(ALL, s.empty, listHalls),
  'halls:save': h(RECEPTION, s.hallInput, (input) => {
    if (!state.hallTypes.some((row) => row.id === input.hallTypeId && row.isActive))
      throw new AppError('Loại sảnh không còn được sử dụng')
    upsert(state.halls, 'sảnh tên', input, input)
  }),
  'halls:remove': h(RECEPTION, s.idInput, ({ id }) => remove(state.halls, id, used.hall(id))),
  'halls:availability': h(RECEPTION, s.availabilityInput, (input) => {
    const shift = state.shifts.find((row) => row.id === input.shiftId && row.isActive)
    if (!shift || !shiftRange(shift.time)) throw new AppError('Ca không còn sử dụng hoặc giờ ca không hợp lệ')
    const booked = new Set(
      state.bookings
        .filter((row) => row.eventDate === input.eventDate && conflictsWithBooking(shift, row))
        .map((row) => row.hallId)
    )
    return listHalls()
      .filter((hall) => hall.hallTypeActive)
      .map((hall) => ({ ...hall, available: !booked.has(hall.id) }))
  }),

  'hallTypes:list': h(RECEPTION, s.empty, () => active(state.hallTypes)),
  'hallTypes:save': h(MANAGER, s.hallTypeInput, (input) => upsert(state.hallTypes, 'loại sảnh', input, input)),
  'hallTypes:remove': h(MANAGER, s.idInput, ({ id }) => {
    const halls = state.halls.filter((row) => row.hallTypeId === id)
    if (halls.some((row) => row.isActive))
      throw new AppError('Hãy chuyển các sảnh đang sử dụng sang loại khác trước khi ngừng loại sảnh')
    return remove(state.hallTypes, id, halls.length > 0)
  }),
  'shifts:list': h(ALL, s.empty, () => state.shifts.filter((row) => row.isActive).sort((a, b) => a.id - b.id)),
  'shifts:save': h(MANAGER, s.shiftInput, (input) => {
    const conflict = state.shifts.find((row) => row.isActive && row.id !== input.id && overlaps(row.time, input.time))
    if (conflict) throw new AppError(`Giờ ca trùng hoặc giao với ca ${conflict.name} (${conflict.time})`)
    upsert(state.shifts, 'ca', input, input)
  }),
  'shifts:remove': h(MANAGER, s.idInput, ({ id }) => remove(state.shifts, id, used.shift(id))),
  'dishes:list': h(RECEPTION, s.empty, () => active(state.dishes)),
  'dishes:save': h(MANAGER, s.dishInput, (input) => upsert(state.dishes, 'món', input, input)),
  'dishes:remove': h(MANAGER, s.idInput, ({ id }) => remove(state.dishes, id, used.dish(id))),
  'services:list': h(RECEPTION, s.empty, () => active(state.services)),
  'services:save': h(MANAGER, s.serviceInput, (input) => upsert(state.services, 'dịch vụ', input, input)),
  'services:remove': h(MANAGER, s.idInput, ({ id }) => remove(state.services, id, used.service(id))),

  'bookings:create': h(RECEPTION, s.bookingInput, createBooking),
  'bookings:search': h(ALL, s.bookingFilter, (filter) => {
    if (filter.fromDate && filter.toDate && filter.fromDate > filter.toDate)
      throw new AppError('Khoảng ngày không hợp lệ: từ ngày phải trước đến ngày')
    const keyword = filter.keyword.toLocaleLowerCase('vi')
    const paid = new Set(state.invoices.map((invoice) => invoice.bookingId))
    return state.bookings
      .filter(
        (row) =>
          (!keyword ||
            [row.groomName, row.brideName, row.phone].some((text) => text.toLocaleLowerCase('vi').includes(keyword))) &&
          (!filter.fromDate || row.eventDate >= filter.fromDate) &&
          (!filter.toDate || row.eventDate <= filter.toDate) &&
          (!filter.hallId || row.hallId === filter.hallId) &&
          (!filter.shiftId || row.shiftId === filter.shiftId) &&
          (!filter.unpaidOnly || !paid.has(row.id))
      )
      .sort((a, b) => b.eventDate.localeCompare(a.eventDate) || b.id - a.id)
      .slice(0, 200)
      .map((row) => ({
        id: row.id,
        groomName: row.groomName,
        brideName: row.brideName,
        phone: row.phone,
        hallName: row.hallName,
        eventDate: row.eventDate,
        shiftName: row.shiftName,
        shiftTime: row.shiftTime,
        tableCount: row.tableCount,
        paid: paid.has(row.id)
      }))
  }),
  'bookings:get': h(ALL, s.idInput, ({ id }) => getBooking(id)),

  'invoices:preview': h(CASHIER, s.invoiceInput, previewInvoice),
  'invoices:create': h(CASHIER, s.invoiceCreateInput, (input, today) => {
    previewInvoice(input, today)
    const { penaltyEnabled, penaltyRate } = state.regulation
    if (
      penaltyEnabled !== input.confirmedRegulation.penaltyEnabled ||
      penaltyRate !== input.confirmedRegulation.penaltyRate
    )
      throw new AppError('Quy định phạt đã thay đổi, hãy xem và xác nhận lại hóa đơn')
    const booking = state.bookings.find((row) => row.id === input.bookingId)!
    const invoice = makeInvoice(state, booking, input.paidAt)
    state.invoices.push(invoice)
    return { id: invoice.id }
  }),
  'invoices:get': h(CASHIER, s.idInput, ({ id }) => {
    const row = state.invoices.find((invoice) => invoice.id === id)
    if (!row) throw new AppError('Không tìm thấy hóa đơn')
    const booking = state.bookings.find((item) => item.id === row.bookingId)!
    return {
      ...row,
      groomName: booking.groomName,
      brideName: booking.brideName,
      phone: booking.phone,
      hallName: booking.hallName,
      shiftName: booking.shiftName,
      eventDate: booking.eventDate,
      daysLate: daysLate(booking.eventDate, row.paidAt),
      details: [...row.details].sort((a, b) => a.serviceId - b.serviceId)
    }
  }),

  'reports:monthly': h(MANAGER, s.reportInput, ({ month, year }) => {
    const prefix = `${year}-${String(month).padStart(2, '0')}-`
    return { month, year, ...summarizeMonth(state.invoices.filter((row) => row.paidAt.startsWith(prefix))) }
  }),

  'regulations:get': h(MANAGER, s.empty, () => ({ ...state.regulation })),
  'regulations:save': h(MANAGER, s.regulationInput, (input) => {
    state.regulation = input
  })
}

const ok = <T>(data: T): Result<T> => ({ ok: true, data })

function dispatch(channel: string, input: unknown): Result<unknown> {
  try {
    if (channel === 'auth:login') {
      const form = s.loginInput.parse(input)
      const row = state.users.find((item) => item.username === form.username && item.password === form.password)
      if (!row) throw new AppError('Tên đăng nhập hoặc mật khẩu không đúng')
      user = { id: row.id, username: row.username, fullName: row.fullName, role: row.role }
      return ok(user)
    }
    const handler = handlers[channel]
    if (!handler) throw new AppError('Chức năng không tồn tại')
    if (!user) throw new AppError('Bạn chưa đăng nhập')
    if (!handler.roles.includes(user.role)) throw new AppError('Bạn không có quyền dùng chức năng này')
    const data = handler.run(handler.input.parse(input) as never, todayInVietnam(), user)
    save()
    return ok(data)
  } catch (error) {
    if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' }
    if (error instanceof AppError) return { ok: false, error: error.message }
    console.error(channel, error)
    return { ok: false, error: 'Có lỗi hệ thống, hãy thử lại hoặc báo quản trị' }
  }
}

function csvCell(value: string | number): string {
  if (typeof value === 'number') return String(value)
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${text.replaceAll('"', '""')}"`
}

export const mockBridge: Bridge = {
  // Bản sao sâu để giao diện không sửa trực tiếp vào dữ liệu giả lập.
  call: async (channel, input) => structuredClone(dispatch(channel, input)) as never,
  dbStatus: async () => ok(null),
  dbConfigure: async () => ok(null),
  savePdf: async () => {
    window.print()
    return ok(null)
  },
  saveCsv: async (name, rows) => {
    const text = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
    link.download = `${name}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
    return ok(`${name}.csv`)
  }
}
