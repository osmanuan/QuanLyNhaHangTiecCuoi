// Bản chạy thử: cùng giao diện React của ứng dụng, dữ liệu giả lập thay cho main process.
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { App } from '../renderer/src/App'
import '../renderer/src/styles.css'
import './demo.css'
import { DEMO_PASSWORD, mockBridge, resetDemo } from './mock-api'

window.api = mockBridge

function DemoNote() {
  const [open, setOpen] = useState(true)
  const reset = () => {
    if (!window.confirm('Xóa mọi thay đổi và nạp lại dữ liệu mẫu?')) return
    resetDemo()
    window.location.hash = ''
    window.location.reload()
  }
  if (!open)
    return (
      <button type="button" className="demo-chip no-print" onClick={() => setOpen(true)}>
        Bản chạy thử
      </button>
    )
  return (
    <aside className="demo-note no-print" aria-label="Thông tin bản chạy thử">
      <strong>Bản chạy thử</strong>
      <span>
        Dữ liệu giả lập, chỉ lưu trong trình duyệt này. Tài khoản <code>tiepnhan</code>, <code>thanhtoan</code>,{' '}
        <code>quanly</code>; mật khẩu <code>{DEMO_PASSWORD}</code>.
      </span>
      <div>
        <button type="button" onClick={reset}>
          Đặt lại dữ liệu
        </button>
        <button type="button" onClick={() => setOpen(false)}>
          Thu gọn
        </button>
      </div>
    </aside>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
    <DemoNote />
  </StrictMode>
)
