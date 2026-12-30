// Khung ứng dụng: kết nối CSDL, đăng nhập, menu theo vai trò và định tuyến màn hình.
import { useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import type { SessionUser } from '../../shared/api'
import { Icon, Logo, type IconName } from './components/Icon'
import { ErrorMessage } from './components/ui'
import { ChangePassword, DbSetup, Login } from './features/Access'
import { BookingDetail } from './features/BookingDetail'
import { BookingForm } from './features/BookingForm'
import { BookingSearch } from './features/BookingSearch'
import { Halls } from './features/Halls'
import { Home } from './features/Home'
import { InvoiceForm, InvoiceView } from './features/Invoices'
import { Regulations } from './features/Regulations'
import { Reports } from './features/Reports'
import { call } from './lib/api'
import { ROLE_LABEL } from './lib/format'

type Role = SessionUser['role']

/** Menu chỉ ẩn bớt cho gọn; quyền thật được main process kiểm tra ở từng kênh. */
const MENU: { to: string; label: string; icon: IconName; roles: Role[] }[] = [
  { to: '/', icon: 'home', label: 'Trang chủ', roles: ['RECEPTIONIST', 'CASHIER', 'MANAGER'] },
  { to: '/dat-tiec', icon: 'calendar', label: 'Nhận đặt tiệc', roles: ['RECEPTIONIST', 'MANAGER'] },
  { to: '/tra-cuu', icon: 'search', label: 'Tra cứu tiệc', roles: ['RECEPTIONIST', 'CASHIER', 'MANAGER'] },
  { to: '/hoa-don', icon: 'receipt', label: 'Lập hóa đơn', roles: ['CASHIER', 'MANAGER'] },
  { to: '/sanh', icon: 'hall', label: 'Danh sách sảnh', roles: ['RECEPTIONIST', 'MANAGER'] },
  { to: '/bao-cao', icon: 'chart', label: 'Báo cáo tháng', roles: ['MANAGER'] },
  { to: '/quy-dinh', icon: 'sliders', label: 'Thay đổi quy định', roles: ['MANAGER'] }
]

/** Tên mục menu ứng với trang đang mở, dùng cho dòng vị trí ở đầu trang. */
function sectionOf(pathname: string): string {
  if (pathname.startsWith('/tiec/')) return 'Tra cứu tiệc'
  const item = MENU.find((entry) => entry.to !== '/' && pathname.startsWith(entry.to))
  return item?.label ?? 'Trang chủ'
}

export function App() {
  const { pathname } = useLocation()
  const [connection, setConnection] = useState<'checking' | 'ready' | { error: string }>('checking')
  const [user, setUser] = useState<SessionUser | null>(null)
  const [changingPassword, setChangingPassword] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    void window.api.dbStatus().then((result) => setConnection(result.ok ? 'ready' : { error: result.error }))
  }, [])

  if (connection === 'checking') return <p className="center muted">Đang kết nối cơ sở dữ liệu…</p>
  if (typeof connection === 'object')
    return <DbSetup reason={connection.error} onConnected={() => setConnection('ready')} />
  if (!user) return <Login onLogin={setUser} />

  const menu = MENU.filter((item) => item.roles.includes(user.role))
  const allow = (path: string, element: React.ReactNode) =>
    menu.some((item) => item.to === path) ? element : <Navigate to="/" replace />

  const logout = () => {
    call('auth:logout', undefined)
      .then(() => setUser(null))
      .catch((reason: Error) => setError(reason.message))
  }

  return (
    <div className="shell">
      <aside className="no-print">
        <p className="brand">
          <Logo />
          <span>
            Tiệc cưới
            <small>Quản lý nhà hàng</small>
          </span>
        </p>
        <p className="nav-title">Chức năng</p>
        <nav aria-label="Chức năng">
          {menu.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'}>
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="account">
          <div className="profile">
            <span className="avatar" aria-hidden="true">
              {user.fullName.trim().charAt(0).toUpperCase()}
            </span>
            <span>
              <strong>{user.fullName}</strong>
              {user.fullName !== ROLE_LABEL[user.role] && <small>{ROLE_LABEL[user.role]}</small>}
            </span>
          </div>
          <button type="button" className="side-action" onClick={() => setChangingPassword(true)}>
            <Icon name="key" />
            Đổi mật khẩu
          </button>
          <button type="button" className="side-action" onClick={logout}>
            <Icon name="logout" />
            Đăng xuất
          </button>
        </div>
      </aside>
      <main>
        <div className="topbar no-print">
          <p className="crumbs">
            <span>Quản lý tiệc cưới</span>
            <Icon name="chevron" size={14} />
            <span>{sectionOf(pathname)}</span>
          </p>
          <span className="pill">{ROLE_LABEL[user.role]}</span>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        <Routes>
          <Route path="/" element={<Home role={user.role} />} />
          <Route path="/dat-tiec" element={allow('/dat-tiec', <BookingForm />)} />
          <Route path="/tra-cuu" element={<BookingSearch />} />
          <Route path="/tiec/:id" element={<BookingDetail role={user.role} />} />
          <Route path="/hoa-don" element={allow('/hoa-don', <BookingSearch forInvoice />)} />
          <Route path="/hoa-don/lap/:bookingId" element={allow('/hoa-don', <InvoiceForm />)} />
          <Route path="/hoa-don/:id" element={allow('/hoa-don', <InvoiceView />)} />
          <Route path="/sanh" element={allow('/sanh', <Halls />)} />
          <Route path="/bao-cao" element={allow('/bao-cao', <Reports />)} />
          <Route path="/quy-dinh" element={allow('/quy-dinh', <Regulations />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {changingPassword && <ChangePassword onClose={() => setChangingPassword(false)} />}
    </div>
  )
}
