# Cấu trúc ứng dụng desktop

[Mục lục tài liệu](../README.md) · [Bảng truy vết](../truy-vet.md)

Electron + React + TypeScript. Thư mục nghiệp vụ được nhóm theo chức năng.

## Thư mục

```text
src/
├── main/
│   ├── index.ts          # cửa sổ, IPC, xuất PDF/CSV
│   ├── dispatch.ts       # kiểm tra phiên, quyền, dữ liệu rồi gọi service
│   ├── routes.ts         # bảng kênh IPC: vai trò, schema, hàm xử lý
│   ├── modules/          # auth, halls, catalog, bookings, invoices, reports, regulations
│   └── lib/              # Prisma client, băm mật khẩu, lưu kết nối, lỗi
├── preload/              # API mà giao diện được phép gọi
├── renderer/src/
│   ├── App.tsx           # menu theo vai trò, định tuyến
│   ├── features/         # mỗi màn hình một file
│   ├── components/       # UI dùng chung, biểu tượng SVG
│   ├── assets/fonts/     # chữ Be Vietnam Pro và giấy phép
│   └── lib/              # gọi API, định dạng VND và ngày
├── shared/               # quy tắc tính toán, schema Zod, kiểu của cầu nối IPC
└── demo/                 # bản chạy thử trên trình duyệt, thay main process bằng dữ liệu giả lập
config/                   # Electron, ESLint, Prettier, Vitest và Playwright
docker/                   # Docker Compose và ảnh chạy migration
prisma/                   # prisma.config.ts, schema.prisma, migrations/ và dữ liệu ban đầu
scripts/                  # chạy PostgreSQL nhúng
tests/                    # unit, integration (Vitest), e2e (Playwright)
docs/                     # tài liệu theo từng bước của quy trình
```

## Cấu hình và đường dẫn

Chạy các lệnh `pnpm` trong [package.json](../../package.json) từ thư mục gốc của repo.

| Công việc | Cấu hình | Lệnh |
| --- | --- | --- |
| Chạy và build Electron | [Electron Vite](../../config/electron.vite.config.ts) | `pnpm dev`, `pnpm build`, `pnpm start` |
| Đóng gói Windows | [Electron Builder](../../config/electron-builder.config.cjs) | `pnpm dist` |
| Bản chạy thử một file HTML, dữ liệu giả lập ([src/demo](../../src/demo)) | [Vite](../../config/demo.vite.config.ts) | `pnpm demo:html` |
| Kiểm tra và định dạng mã | [ESLint](../../config/eslint.config.mjs), [Prettier](../../config/.prettierrc.json) | `pnpm lint`, `pnpm format` |
| Kiểm thử đơn vị và tích hợp | [Vitest](../../config/vitest.config.mts) | `pnpm test`, `pnpm test:unit`, `pnpm test:integration` |
| Kiểm thử giao diện trên bản build | [Playwright](../../config/playwright.config.ts) | `pnpm test:e2e` |
| Áp dụng migration | [Prisma](../../prisma/prisma.config.ts) | `pnpm db:migrate` |
| Chạy PostgreSQL bằng Docker | [Compose](../../docker/docker-compose.yml), [Dockerfile](../../docker/Dockerfile.migrate) | `pnpm db:up` hoặc [lệnh cho máy chủ](../06-trien-khai/trien-khai.md#22-tạo-csdl) |

Nếu dùng Prisma CLI trực tiếp, thêm `--config prisma/prisma.config.ts`, ví dụ `pnpm exec prisma validate --config prisma/prisma.config.ts`. Với trình soạn thảo cần đường dẫn ESLint, chọn `config/eslint.config.mjs`. Prettier tìm cấu hình qua trường `prettier` trong `package.json`.

## Màn hình

| Màn hình | Nội dung | Vai trò |
| --- | --- | --- |
| [Kết nối CSDL](../images/01-ket-noi-csdl.png) | nhập máy chủ lần đầu | mọi người |
| [Đăng nhập](../images/02-dang-nhap.png) | tài khoản nội bộ | mọi người |
| [Trang chủ](../images/03-trang-chu.png) | tiệc hôm nay, tiệc chưa có hóa đơn, tình trạng sảnh theo ngày và ca | tất cả (sảnh: tiếp nhận, quản lý) |
| [Nhận đặt tiệc](../images/05-nhan-dat-tiec.png) | BM2 | tiếp nhận, quản lý |
| [Tra cứu tiệc](../images/07-tra-cuu.png) | BM3, [chi tiết phiếu](../images/06-chi-tiet-phieu.png) | tất cả |
| [Lập hóa đơn](../images/08-hoa-don.png) | BM4 | thanh toán, quản lý |
| [Danh sách sảnh](../images/04-danh-sach-sanh.png) | BM1 | tiếp nhận, quản lý |
| [Báo cáo tháng](../images/10-bao-cao.png) | BM5, xuất CSV và PDF | quản lý |
| [Thay đổi quy định](../images/09-quy-dinh.png) | QĐ6 | quản lý |

## Hành vi chung

- Tiền hiển thị dạng `1.250.000 ₫` (VND, số nguyên).
- Màn hình đặt tiệc chặn cả ca trùng mã lẫn ca giao giờ trong cùng sảnh và ngày. Khi đơn giá thay đổi, nhân viên xem lại tổng dự kiến trước khi lưu.
- Xóa dữ liệu phải có hộp thoại xác nhận.
- Có bản in cho hóa đơn và phiếu đặt tiệc (A4).

## Cơ sở dữ liệu

Prisma Migrate quản lý [lược đồ PostgreSQL](../../prisma/schema.prisma). Xem [thiết kế dữ liệu](du-lieu.md) để đối chiếu với ERD đã nộp.

### Quan hệ

```mermaid
erDiagram
    HALL_TYPES ||--o{ HALLS : classifies
    HALLS ||--o{ BOOKINGS : hosts
    SHIFTS ||--o{ BOOKINGS : "time slot"
    USERS ||--o{ BOOKINGS : creates
    BOOKINGS ||--o{ BOOKING_DISHES : includes
    DISHES ||--o{ BOOKING_DISHES : "ordered in"
    BOOKINGS ||--o{ BOOKING_SERVICES : includes
    SERVICES ||--o{ BOOKING_SERVICES : "used in"
    BOOKINGS ||--o| INVOICES : "billed by"
    INVOICES ||--o{ INVOICE_DETAILS : contains
    SERVICES ||--o{ INVOICE_DETAILS : "billed in"
    MONTHLY_REPORTS ||--o{ MONTHLY_REPORT_DETAILS : contains
```

`REGULATIONS` là bảng tham số, không có quan hệ với bảng khác.

### Bảng

| Bảng | Sơ đồ CSDL | Cột chính |
| --- | --- | --- |
| `hall_types` | `LoaiSanh` | **id**, name, min_price_per_table, is_active |
| `halls` | `Sanh` | **id**, hall_type_id, name, max_tables, note, is_active |
| `shifts` | `Ca` | **id**, name, time, is_active |
| `bookings` | `TiecCuoi` | **id**, hall_id, hall_name, hall_type_name, shift_id, shift_name, shift_time, booked_at, event_date, groom_name, bride_name, phone, table_count, spare_tables, table_price, deposit_amount, note, created_by |
| `dishes` | `MonAn` | **id**, name, unit_price, note, is_active |
| `booking_dishes` | `CTDatMonAn` | **booking_id, dish_id**, dish_name, unit_price, note |
| `services` | `DichVu` | **id**, name, unit_price, is_active |
| `booking_services` | `CTDatDichVu` | **booking_id, service_id**, service_name, quantity, unit_price |
| `invoices` | `HoaDon` | **id**, booking_id (unique), paid_at, table_count, table_price, table_total, service_total, penalty, total, deposit_amount, remaining_amount |
| `invoice_details` | `CTHD` | **invoice_id, service_id**, service_name, quantity, unit_price, amount |
| `regulations` | `QuyDinh` | **id**, penalty_enabled, penalty_rate |
| `monthly_reports` | `BaoCaoDoanhSo` | **id**, month, year, total_revenue; unique (month, year) |
| `monthly_report_details` | `CTBaoCaoDoanhSo` | **report_id, day**, booking_count, revenue, revenue_ratio |
| `users` | [CR-01](../01-dac-ta/CR-01.md) | **id**, username (unique), password_hash, full_name, role, is_active |

Cột in đậm là khóa chính. Các bảng chi tiết dùng khóa ghép.

### Quy định và ràng buộc (theo SRS)

- **QĐ1:** có 5 loại sảnh A, B, C, D, E. Giá bàn của tiệc không thấp hơn giá bàn tối thiểu của loại sảnh.
- **QĐ2:** kiểm tra cả mã ca và giờ trên phiếu cùng sảnh, cùng ngày. Có 2 ca (Trưa, Tối), 100 món ăn và 20 dịch vụ.
- **QĐ4:** dịch vụ tính theo giá tại thời điểm đặt tiệc. Ngày thanh toán chuẩn là ngày tổ chức tiệc; nếu bật phạt, thanh toán trễ bị phạt 1% mỗi ngày.
- **QĐ6:** cho phép cập nhật loại sảnh, giá bàn tối thiểu, ca, món ăn, dịch vụ và bật/tắt phạt.
- Số bàn không vượt quá `max_tables` của sảnh.
- Cột tiền là số nguyên VND.

### Mở rộng (SRS chưa quy định, chưa làm)

- Hủy tiệc và trạng thái tiệc.
- Ghi nhận nhiều lần thanh toán (bảng `payments` liên kết với `invoices`, làm rõ cách tính tiền cọc). Hiện tại thanh toán thể hiện qua `invoices` và `invoice_details`.
- Bảng `customers` (sơ đồ lưu tên cô dâu, chú rể và điện thoại ngay trong `TiecCuoi`).
- Phân công nhân viên cho tiệc, nhật ký thao tác (audit log).

### Dữ liệu mẫu

- Mỗi vai trò 1 tài khoản.
- 5 loại sảnh A–E và một số sảnh.
- 2 ca: Trưa, Tối.
- 100 món ăn, 20 dịch vụ.
- Một số tiệc và hóa đơn mẫu.

## Kênh IPC

[Bảng định tuyến](../../src/main/routes.ts) khai báo quyền và schema của từng kênh nghiệp vụ. [Dispatcher](../../src/main/dispatch.ts) xử lý riêng kênh `auth:login`.

| Nhóm | Kênh |
| --- | --- |
| Tài khoản | `auth:login`, `auth:me`, `auth:logout`, `auth:changePassword` |
| Sảnh | `halls:list/save/remove/availability` |
| Danh mục | `hallTypes`, `shifts`, `dishes`, `services`: mỗi nhóm có `list/save/remove` |
| Đặt tiệc | `bookings:create/search/get` |
| Hóa đơn | `invoices:preview/create/get` |
| Báo cáo | `reports:monthly` |
| Quy định | `regulations:get/save` |
