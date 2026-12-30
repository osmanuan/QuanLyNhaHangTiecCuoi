# Công nghệ sử dụng

[Mục lục tài liệu](../README.md) · [Bảng truy vết](../truy-vet.md)

Đồ án: **Quản lý nhà hàng tiệc cưới**. Sản phẩm là **ứng dụng desktop**, không làm web và app Android.

Cập nhật ngày 29/12/2026. Xem [các quyết định kiến trúc](kien-truc.md#4-quyết-định-kiến-trúc) và [cấu trúc ứng dụng](cau-truc.md).

## Tổng quan

| Lớp | Lựa chọn |
| --- | --- |
| Ứng dụng desktop | Electron |
| Giao diện (renderer) | ReactJS + TypeScript |
| Xử lý nghiệp vụ (main process) | NodeJS + TypeScript |
| Cơ sở dữ liệu | PostgreSQL |
| ORM / migration | Prisma |
| Package manager | pnpm |

## Giao diện

- ReactJS + TypeScript, build bằng Vite (`electron-vite`)
- Điều hướng: React Router
- Dữ liệu từ main process: hook `useQuery`, `useAction` tự viết trong [`api.ts`](../../src/renderer/src/lib/api.ts)
- UI: CSS thuần, một file `styles.css`. Bố cục theo bản CoffeeChain Admin của nhóm: thanh bên tối, khối nội dung chỉ dùng viền, bo góc 14px, màu nhấn đỏ rượu
- Chữ Be Vietnam Pro (giấy phép SIL OFL 1.1) đóng gói sẵn trong `renderer/src/assets/fonts`, không tải từ Internet; biểu tượng là SVG tự vẽ trong `components/Icon.tsx`
- Form: ô nhập HTML gốc, kiểm tra bằng Zod ở main process
- Ngôn ngữ giao diện: tiếng Việt
- Ngày giờ: `Intl`, múi giờ `Asia/Ho_Chi_Minh`

Chưa dùng Tailwind, shadcn/ui, TanStack Query/Table, React Hook Form, Recharts, FullCalendar, date-fns như bản nháp trước: sáu màn hình hiện tại không cần đến, bớt được phần phải cập nhật và kiểm tra bảo mật.

## Xử lý nghiệp vụ

- Giao diện gọi main process qua IPC (khai báo trong `preload`), không truy cập trực tiếp cơ sở dữ liệu
- Schema Zod dùng chung cho giao diện và main process
- Đăng nhập bằng tài khoản nội bộ, mật khẩu băm bằng `scrypt` có sẵn trong Node
- Phân quyền theo ba vai trò của SRS: tiếp nhận, thanh toán, quản lý
- Xuất báo cáo (CSV mở bằng Excel, PDF), hóa đơn và phiếu đặt tiệc (PDF)

## Cơ sở dữ liệu

- PostgreSQL, migration bằng Prisma Migrate và lưu trong git
- Chống đặt trùng: ràng buộc unique trên sảnh + ngày + ca
- Tiền lưu bằng số nguyên VND, không dùng số thực
- Dữ liệu mẫu cho môi trường phát triển
- Sao lưu bằng `pg_dump`

## Chức năng chính

| Module | Nội dung |
| --- | --- |
| Sảnh | loại sảnh, sảnh, số bàn tối đa, giá bàn tối thiểu |
| Đặt tiệc | cô dâu, chú rể, điện thoại, ngày, ca, số bàn, tiền cọc |
| Món ăn và dịch vụ | danh mục món ăn, dịch vụ, chọn cho từng tiệc |
| Hóa đơn và thanh toán | lập hóa đơn, tính tiền phạt, in hóa đơn |
| Báo cáo | doanh số theo tháng, chi tiết theo ngày |
| Quy định | cập nhật quy định theo QĐ6 |
| Tài khoản | đăng nhập, phân quyền |

## Bảo mật

- Electron: bật `contextIsolation` và `sandbox`, tắt `nodeIntegration`
- Kiểm tra dữ liệu và quyền trong main process, không chỉ ở giao diện
- Chuỗi kết nối cơ sở dữ liệu không commit lên git, chỉ commit `.env.example`

## Công cụ

- Git + GitHub, nhánh `main`, làm việc qua feature branch và pull request
- ESLint + Prettier
- Kiểm thử: Vitest, Playwright (kiểm thử đầu cuối cho Electron)
- PostgreSQL local bằng `pnpm db:start` (bản nhúng, không cần Docker) hoặc Docker Compose
- CI/CD: GitHub Actions (lint, typecheck, unit, integration, E2E, thử cài và khôi phục CSDL, đóng gói, phát hành theo tag)
- Đóng gói bộ cài: `electron-builder`

## Các câu hỏi đã chốt

1. Nhiều máy dùng chung một PostgreSQL trong mạng nội bộ, ứng dụng kết nối thẳng. Giới hạn của cách này ghi ở ADR-02.
2. Hỗ trợ Windows 10 trở lên.
3. Không dùng Python và Bun.
