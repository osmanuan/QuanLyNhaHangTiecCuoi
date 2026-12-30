<!-- Banner -->
<p align="center">
  <a href="https://www.uit.edu.vn/" title="Trường Đại học Công nghệ Thông tin">
    <img src="https://i.imgur.com/WmMnSRt.png" alt="Trường Đại học Công nghệ Thông tin | University of Information Technology">
  </a>
</p>

<h1 align="center"><b>NHẬP MÔN CÔNG NGHỆ PHẦN MỀM</b></h1>

<h2 align="center">QUẢN LÝ NHÀ HÀNG TIỆC CƯỚI </h2>

<p align="center">
- Mã lớp: SE104.R12<br>
- Năm học: HK1 (2026 - 2027)<br>
- Giảng viên: TS. Huỳnh Ngọc Tín<br>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Electron-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License: MIT"></a>
</p>

<p align="center">
  <a href="#thành-viên-nhóm">Thành viên</a> · <a href="#chức-năng">Chức năng</a> · <a href="docs/README.md">Tài liệu</a> · <a href="docs/nop-bai/README.md">Bản đã nộp</a> · <a href="#chạy-thử-trên-máy-phát-triển">Chạy thử</a>
</p>

## Thành viên nhóm

| STT | MSSV | Họ và Tên | Chức vụ | Github | Email |
| ---: | :---: | --- | --- | --- | --- |
| 1 | 25521650 | Lê Minh Nhựt Tân | Thành viên | [Acceleratorer](https://github.com/Acceleratorer) | 25521650@gm.uit.edu.vn |
| 2 | 25520097 | Phùng Thế Tuấn Anh | Thành viên | [osmanuan](https://github.com/osmanuan) | 25520097@gm.uit.edu.vn |
| 3 | 25520077 | Nguyễn Hữu Tuấn Anh | Thành viên | [RomeoDiTimJuliet](https://github.com/RomeoDiTimJuliet) | 25520077@gm.uit.edu.vn |

## Giới thiệu

Ứng dụng desktop giúp nhà hàng tiệc cưới quản lý sảnh, nhận đặt tiệc, lập hóa đơn và theo dõi doanh số.

Một luồng sử dụng tiêu biểu:

1. Nhân viên tiếp nhận xem sảnh còn trống theo ngày và ca.
2. Lập phiếu đặt tiệc: cô dâu, chú rể, sảnh, số bàn, món ăn, dịch vụ, tiền cọc.
3. Tra cứu lại phiếu khi khách cần.
4. Nhân viên thanh toán lập hóa đơn, tính tiền phạt nếu trả trễ.
5. Quản lý xem báo cáo doanh số tháng và cập nhật quy định.

## Chức năng

| Mã | Chức năng | Biểu mẫu | Ảnh giao diện |
| :---: | --- | :---: | --- |
| [F01](docs/01-dac-ta/SRS.md#f01-tiếp-nhận-và-quản-lý-sảnh) | Tiếp nhận và quản lý sảnh | BM1 | [Danh sách sảnh](docs/images/04-danh-sach-sanh.png) |
| [F02](docs/01-dac-ta/SRS.md#f02-nhận-đặt-tiệc-cưới) | Nhận đặt tiệc cưới | BM2 | [Đặt tiệc](docs/images/05-nhan-dat-tiec.png) · [Chi tiết phiếu](docs/images/06-chi-tiet-phieu.png) |
| [F03](docs/01-dac-ta/SRS.md#f03-tra-cứu-tiệc-cưới) | Tra cứu tiệc cưới | BM3 | [Tra cứu](docs/images/07-tra-cuu.png) |
| [F04](docs/01-dac-ta/SRS.md#f04-lập-hóa-đơn-thanh-toán) | Lập hóa đơn thanh toán | BM4 | [Hóa đơn](docs/images/08-hoa-don.png) |
| [F05](docs/01-dac-ta/SRS.md#f05-lập-báo-cáo-tháng) | Lập báo cáo doanh số tháng | BM5 | [Báo cáo](docs/images/10-bao-cao.png) |
| [F06](docs/01-dac-ta/SRS.md#f06-thay-đổi-quy-định) | Thay đổi quy định | — | [Quy định](docs/images/09-quy-dinh.png) |

### Quy định chính

- **5 loại sảnh A–E**, giá bàn tối thiểu từ 1.000.000 đến 1.600.000 ₫.
- **Không đặt trùng** sảnh trong cùng ngày và ca (Trưa hoặc Tối).
- Dịch vụ tính theo **giá lúc đặt tiệc**, đổi bảng giá không ảnh hưởng phiếu cũ.
- Thanh toán trễ **phạt 1%/ngày** (bật/tắt được).

## Trạng thái repository

Đã hiện thực đủ F01-F06, có đăng nhập ba vai trò, kiểm thử tự động và bộ cài Windows.

## Tài liệu

- [Cấu hình và lệnh chạy](docs/03-thiet-ke/cau-truc.md#cấu-hình-và-đường-dẫn) cho [ứng dụng và kiểm thử](config/), [Docker](docker/) và [Prisma](prisma/).
- [Mục lục theo 6 giai đoạn](docs/README.md) gồm đặc tả, mô hình hóa, thiết kế, hiện thực, kiểm thử và triển khai.
- [Bảng truy vết F01–F06](docs/truy-vet.md) liên kết từng yêu cầu với màn hình, mã nguồn và test case.
- [Bản đã nộp](docs/nop-bai/README.md) gồm đặc tả v1.3, mô hình UML, sơ đồ ERD và báo cáo kiểm thử, triển khai.

![Màn hình nhận đặt tiệc](docs/images/05-nhan-dat-tiec.png)

## Chạy thử trên máy phát triển

Cần Node.js 22.18 trở lên. Không cần Docker.

```bash
corepack enable
pnpm install
cp .env.example .env      # rồi đổi mật khẩu trong file này
pnpm db:start             # PostgreSQL nhúng, giữ cửa sổ này mở
```

Mở cửa sổ thứ hai:

```bash
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Tài khoản mẫu: `tiepnhan`, `thanhtoan`, `quanly`. Mỗi tài khoản có mật khẩu khởi tạo riêng trong `.env`: `SEED_PASSWORD_RECEPTION`, `SEED_PASSWORD_CASHIER`, `SEED_PASSWORD_MANAGER`. Trước khi bàn giao, quản trị viên đăng nhập từng tài khoản và đổi mật khẩu riêng, rồi cung cấp an toàn cho người dùng.

Kiểm thử: `pnpm test` (cần CSDL đang chạy), `pnpm build` rồi `pnpm test:e2e`. Đóng gói: `pnpm dist`. Bản xem giao diện trên trình duyệt, dữ liệu giả lập: `pnpm demo:html`, mở `dist/demo/index.html`.

## Kiến trúc

```mermaid
flowchart LR
    U[Nhân viên / Quản lý] --> R[Renderer: React]
    R -->|IPC qua preload| M[Main process: Node.js]
    M -->|Prisma| D[(PostgreSQL)]
    M --> X[Xuất CSV / PDF]
```

Giao diện không truy cập trực tiếp cơ sở dữ liệu. Main process kiểm tra dữ liệu và quyền. Xem [kiến trúc](docs/03-thiet-ke/kien-truc.md), [cấu trúc ứng dụng](docs/03-thiet-ke/cau-truc.md) và [thiết kế dữ liệu](docs/03-thiet-ke/du-lieu.md).

## Đóng góp

Tạo feature branch từ `main`, commit, rồi mở pull request để nhóm review.
