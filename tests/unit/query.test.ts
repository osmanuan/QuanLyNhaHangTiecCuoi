// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { useQuery } from '../../src/renderer/src/lib/api'

const pending = new Map<string, (result: unknown) => void>()
const call = vi.fn(
  (_channel: string, input: { paidAt: string }) => new Promise((resolve) => pending.set(input.paidAt, resolve))
)
Object.defineProperty(window, 'api', { value: { call }, configurable: true })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const container = document.createElement('div')
document.body.appendChild(container)
const root = createRoot(container)

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

function Invoice({ date }: { date: string }) {
  const preview = useQuery('invoices:preview', date ? { bookingId: 1, paidAt: date } : null)
  return createElement('button', { disabled: !preview.data }, preview.data ? 'Có bản xem trước' : 'Đang tải')
}

it('TC-U-23 khóa lưu ngay khi đổi hoặc xóa ngày, chỉ mở khi bản xem trước đúng ngày đã tải', async () => {
  await act(async () => root.render(createElement(Invoice, { date: '2026-12-20' })))
  await act(async () => pending.get('2026-12-20')!({ ok: true, data: { paidAt: '2026-12-20' } }))
  expect(container.querySelector('button')!.disabled).toBe(false)

  await act(async () => root.render(createElement(Invoice, { date: '2026-12-21' })))
  expect(container.querySelector('button')!.disabled).toBe(true)
  const staleRequest = pending.get('2026-12-21')!
  await act(async () => root.render(createElement(Invoice, { date: '2026-12-20' })))
  expect(container.querySelector('button')!.disabled).toBe(true)
  await act(async () => staleRequest({ ok: true, data: { paidAt: '2026-12-21' } }))
  expect(container.querySelector('button')!.disabled).toBe(true)
  await act(async () => pending.get('2026-12-20')!({ ok: true, data: { paidAt: '2026-12-20' } }))
  expect(container.querySelector('button')!.disabled).toBe(false)

  await act(async () => root.render(createElement(Invoice, { date: '' })))
  expect(container.querySelector('button')!.disabled).toBe(true)
  await act(async () => root.render(createElement(Invoice, { date: '2026-12-20' })))
  expect(container.querySelector('button')!.disabled).toBe(true)
  await act(async () => pending.get('2026-12-20')!({ ok: true, data: { paidAt: '2026-12-20' } }))
  expect(container.querySelector('button')!.disabled).toBe(false)
})
