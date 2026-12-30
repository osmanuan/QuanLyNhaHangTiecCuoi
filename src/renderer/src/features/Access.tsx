// Màn hình cấu hình CSDL lần đầu, đăng nhập và đổi mật khẩu.
import { useState, type FormEvent, type ReactNode } from 'react'
import type { SessionUser } from '../../../shared/api'
import { Logo } from '../components/Icon'
import { Dialog, ErrorMessage, Field, NumberInput, SuccessMessage } from '../components/ui'
import { call, unwrap, useAction } from '../lib/api'

/** Khung hai cột của màn hình kết nối và đăng nhập: bên trái giới thiệu, bên phải là biểu mẫu. */
function Gate({ children }: { children: ReactNode }) {
  return (
    <main className="gate">
      <section className="gate-intro" aria-hidden="true">
        <p className="brand">
          <Logo />
          <span>
            Tiệc cưới
            <small>Quản lý nhà hàng</small>
          </span>
        </p>
        <div>
          <p className="gate-title">
            Mỗi sảnh, mỗi ca,
            <br />
            đúng một tiệc.
          </p>
          <p className="gate-text">
            Nhận đặt tiệc, lập hóa đơn và theo dõi doanh thu của nhà hàng trên cùng một dữ liệu.
          </p>
        </div>
        <svg className="rings" viewBox="0 0 400 220" fill="none">
          <circle cx="150" cy="120" r="88" />
          <circle cx="250" cy="120" r="88" />
          <circle cx="150" cy="120" r="64" />
          <circle cx="250" cy="120" r="64" />
        </svg>
        <p className="gate-foot">Ứng dụng nội bộ · Đồ án SE104</p>
      </section>
      <div className="gate-form">{children}</div>
    </main>
  )
}

export function DbSetup({ reason, onConnected }: { reason: string; onConnected: () => void }) {
  const [form, setForm] = useState({
    host: '127.0.0.1',
    port: 5433,
    database: 'wedding',
    user: 'wedding',
    password: ''
  })
  const { busy, error, run } = useAction()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      unwrap(await window.api.dbConfigure(form))
      onConnected()
    })
  }
  return (
    <Gate>
      <form onSubmit={submit}>
        <h1>Kết nối cơ sở dữ liệu</h1>
        <p className="muted">Lần đầu mở trên máy này, hãy nhập thông tin máy chủ PostgreSQL của nhà hàng.</p>
        <ErrorMessage>{error ?? reason}</ErrorMessage>
        <Field label="Địa chỉ máy chủ" hint="Địa chỉ IP của máy chạy PostgreSQL trong mạng nội bộ">
          <input required value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} />
        </Field>
        <Field label="Cổng">
          <NumberInput required min={1} max={65535} value={form.port} onChange={(port) => setForm({ ...form, port })} />
        </Field>
        <Field label="Tên CSDL">
          <input required value={form.database} onChange={(e) => setForm({ ...form, database: e.target.value })} />
        </Field>
        <Field label="Tài khoản CSDL">
          <input required value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} />
        </Field>
        <Field label="Mật khẩu CSDL">
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <button className="primary wide" disabled={busy}>
          {busy ? 'Đang kết nối…' : 'Kết nối'}
        </button>
      </form>
    </Gate>
  )
}

export function Login({ onLogin }: { onLogin: (user: SessionUser) => void }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const { busy, error, run } = useAction()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => onLogin(await call('auth:login', form)))
  }
  return (
    <Gate>
      <form onSubmit={submit}>
        <h1>Đăng nhập</h1>
        <p className="muted">Dùng tài khoản nội bộ do quản lý cấp.</p>
        <ErrorMessage>{error}</ErrorMessage>
        <Field label="Tên đăng nhập">
          <input
            required
            autoFocus
            autoComplete="username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </Field>
        <Field label="Mật khẩu">
          <input
            required
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <button className="primary wide" disabled={busy}>
          {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </Gate>
  )
}

export function ChangePassword({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' })
  const [done, setDone] = useState(false)
  const { busy, error, run } = useAction()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      await call('auth:changePassword', form)
      setDone(true)
    })
  }
  return (
    <Dialog title="Đổi mật khẩu" onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorMessage>{error}</ErrorMessage>
        <SuccessMessage>{done ? 'Đã đổi mật khẩu' : undefined}</SuccessMessage>
        <Field label="Mật khẩu hiện tại">
          <input
            required
            type="password"
            value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
          />
        </Field>
        <Field label="Mật khẩu mới" hint="Tối thiểu 8 ký tự">
          <input
            required
            type="password"
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          />
        </Field>
        <div className="actions end">
          <button type="button" onClick={onClose}>
            Đóng
          </button>
          <button className="primary" disabled={busy}>
            Đổi mật khẩu
          </button>
        </div>
      </form>
    </Dialog>
  )
}
