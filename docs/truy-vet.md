# Bảng truy vết yêu cầu

[Mục lục tài liệu](README.md) · [Đặc tả v1.4](01-dac-ta/SRS.md) · [Lược đồ dữ liệu](../prisma/schema.prisma) · [Danh sách test case](05-kiem-thu/test-cases.md)

## Chức năng

Chọn mã F01–F06 để xem yêu cầu trong SRS. Cột cuối dẫn đến các tình huống kiểm thử tương ứng.

| Yêu cầu | Mô hình UML | Bảng dữ liệu | Test case |
| --- | --- | --- | --- |
| [F01 · Quản lý sảnh](01-dac-ta/SRS.md#f01-tiếp-nhận-và-quản-lý-sảnh) · BM1, QĐ1 | [Use case F01](02-mo-hinh/mo-hinh-uml.md#1-use-case) · [Lớp Sanh, LoaiSanh](02-mo-hinh/mo-hinh-uml.md#3-lớp) | `halls`, `hall_types` | [TC-F01](05-kiem-thu/test-cases.md#3-f01-quản-lý-sảnh), TC-E-03 |
| [F02 · Đặt tiệc](01-dac-ta/SRS.md#f02-nhận-đặt-tiệc-cưới) · BM2, QĐ2 | [Hoạt động 2.1](02-mo-hinh/mo-hinh-uml.md#21-đặt-tiệc-f02) · [Tuần tự 4.1](02-mo-hinh/mo-hinh-uml.md#41-đặt-tiệc-f02) | `bookings`, `booking_dishes`, `booking_services` | [TC-F02](05-kiem-thu/test-cases.md#4-f02-nhận-đặt-tiệc), TC-U-13 đến 16, TC-U-21, TC-U-22, TC-E-03, TC-E-07 |
| [F03 · Tra cứu](01-dac-ta/SRS.md#f03-tra-cứu-tiệc-cưới) · BM3 | [Hoạt động 2.2](02-mo-hinh/mo-hinh-uml.md#22-tra-cứu-và-lập-hóa-đơn-f03-f04) | `bookings`, `halls`, `shifts` | [TC-F03](05-kiem-thu/test-cases.md#5-f03-tra-cứu-tiệc), TC-E-04 |
| [F04 · Hóa đơn](01-dac-ta/SRS.md#f04-lập-hóa-đơn-thanh-toán) · BM4, QĐ4 | [Hoạt động 2.2](02-mo-hinh/mo-hinh-uml.md#22-tra-cứu-và-lập-hóa-đơn-f03-f04) · [Tuần tự 4.2](02-mo-hinh/mo-hinh-uml.md#42-lập-hóa-đơn-f04) | `invoices`, `invoice_details` | [TC-F04](05-kiem-thu/test-cases.md#6-f04-lập-hóa-đơn), TC-U-02 đến 10, TC-U-23, [TC-D](05-kiem-thu/test-cases.md#9-script-thiết-kế-csdl), TC-E-04 |
| [F05 · Báo cáo](01-dac-ta/SRS.md#f05-lập-báo-cáo-tháng) · BM5 | [Hoạt động 2.3](02-mo-hinh/mo-hinh-uml.md#23-quy-định-sảnh-và-báo-cáo-f06-f01-f05) | `invoices`, `monthly_reports`, `monthly_report_details` | [TC-F05](05-kiem-thu/test-cases.md#7-f05-báo-cáo-tháng), TC-U-11, TC-U-12, TC-E-05, TC-E-08 |
| [F06 · Quy định](01-dac-ta/SRS.md#f06-thay-đổi-quy-định) · QĐ6 | [Hoạt động 2.3](02-mo-hinh/mo-hinh-uml.md#23-quy-định-sảnh-và-báo-cáo-f06-f01-f05) · [Trạng thái 5.2](02-mo-hinh/mo-hinh-uml.md#52-cấu-hình-và-truy-vấn) | `regulations`, `hall_types`, `shifts`, `dishes`, `services` | [TC-F06](05-kiem-thu/test-cases.md#8-f06-thay-đổi-quy-định), TC-U-17, TC-U-21, TC-U-22, TC-E-05 |

## Mã nguồn và kiểm thử

Các màn hình gọi [kênh IPC](03-thiet-ke/cau-truc.md#kênh-ipc) qua [preload](../src/preload/index.ts). [Dispatcher](../src/main/dispatch.ts) kiểm tra quyền và dữ liệu theo [bảng định tuyến](../src/main/routes.ts) trước khi gọi service.

| Mã | Màn hình | Xử lý nghiệp vụ | Mã kiểm thử |
| --- | --- | --- | --- |
| F01 | [Danh sách sảnh](../src/renderer/src/features/Halls.tsx) | [Sảnh](../src/main/modules/halls/halls.service.ts) | [Sảnh và đặt tiệc](../tests/integration/booking.test.ts) |
| F02 | [Nhận đặt tiệc](../src/renderer/src/features/BookingForm.tsx) | [Lập phiếu](../src/main/modules/bookings/bookings.service.ts) · [Sức chứa và tạm tính](../src/shared/rules.ts) | [Đặt tiệc](../tests/integration/booking.test.ts) · [Dữ liệu đầu vào](../tests/unit/schemas.test.ts) · [Lịch và giá thay đổi](../tests/integration/booking-changes.test.ts) |
| F03 | [Tra cứu](../src/renderer/src/features/BookingSearch.tsx) · [Chi tiết phiếu](../src/renderer/src/features/BookingDetail.tsx) | [Tìm và đọc phiếu](../src/main/modules/bookings/bookings.service.ts) | [Tra cứu](../tests/integration/booking.test.ts) · [Tên trên phiếu](../tests/integration/booking-changes.test.ts) |
| F04 | [Hóa đơn](../src/renderer/src/features/Invoices.tsx) | [Lập hóa đơn](../src/main/modules/invoices/invoices.service.ts) · [Tính tiền](../src/shared/rules.ts) | [Xác nhận quy định](../tests/integration/billing.test.ts) · [Tên trên hóa đơn](../tests/integration/booking-changes.test.ts) · [Xem trước](../tests/unit/query.test.ts) · [Đối chiếu SQL](../tests/integration/erd-script.test.ts) |
| F05 | [Báo cáo tháng](../src/renderer/src/features/Reports.tsx) | [Báo cáo](../src/main/modules/reports/reports.service.ts) · [Tổng hợp doanh thu](../src/shared/rules.ts) | [Báo cáo](../tests/integration/billing.test.ts) · [Công thức](../tests/unit/rules.test.ts) · [Lập lại cùng kỳ](../tests/e2e/app.spec.ts) |
| F06 | [Quy định](../src/renderer/src/features/Regulations.tsx) | [Phạt trễ](../src/main/modules/regulations/regulations.service.ts) · [Danh mục](../src/main/modules/catalog/catalog.service.ts) · [Giờ ca](../src/shared/shifts.ts) | [Giao giờ](../tests/unit/shifts.test.ts) · [Đổi danh mục](../tests/integration/booking-changes.test.ts) · [Loại sảnh và giờ ca khi đặt](../tests/integration/billing.test.ts) · [Tỷ lệ phạt](../tests/unit/schemas.test.ts) |
| [CR-01](01-dac-ta/CR-01.md) | [Đăng nhập](../src/renderer/src/features/Access.tsx) | [Xác thực](../src/main/modules/auth/auth.service.ts) · [Phân quyền](../src/main/dispatch.ts) | [Tài khoản và quyền truy cập](../tests/integration/access.test.ts) |

## Yêu cầu phi chức năng

[SRS mục 3.2](01-dac-ta/SRS.md#32-yêu-cầu-phi-chức-năng) mô tả tiêu chí NFR-01 đến NFR-11. Đăng nhập bằng tài khoản trong bảng `users` là điều kiện trước của F01–F06.

| Mã | Nội dung và nơi xử lý | Kiểm chứng |
| --- | --- | --- |
| NFR-01, 02, 03 | Hiệu năng, tải đồng thời và [chỉ mục](../prisma/schema.prisma) trên `event_date`, `paid_at` | [TC-P](../tests/integration/system.test.ts) |
| NFR-04 | [Đăng nhập](../src/main/modules/auth/auth.service.ts) và [phân quyền](../src/main/dispatch.ts) | [TC-A](05-kiem-thu/test-cases.md#2-đăng-nhập), [TC-S](05-kiem-thu/test-cases.md#10-bảo-mật), TC-E-02, TC-E-06 |
| NFR-05 | [Màn hình kết nối](../src/renderer/src/features/Access.tsx) và [lưu cấu hình](../src/main/lib/connection.ts) | [TC-E-01](../tests/e2e/app.spec.ts) |
| NFR-06 | [Khóa duy nhất của bookings](../prisma/schema.prisma) và [xử lý lỗi trùng lịch](../src/main/lib/errors.ts) | [TC-F02-10](../tests/integration/booking.test.ts) |
| NFR-07, 08 | [Kết nối CSDL](../src/main/lib/db.ts) và [xử lý lỗi](../src/main/dispatch.ts) | [TC-R](../tests/integration/system.test.ts) |
| NFR-09 | [Docker Compose](../docker/docker-compose.yml) · [Sao lưu và khôi phục](06-trien-khai/trien-khai.md#4-sao-lưu-và-khôi-phục) | [Job CSDL](../.github/workflows/ci.yml) |
| NFR-10 | [Cấu hình bộ cài](../config/electron-builder.config.cjs) | [Job đóng gói Windows](../.github/workflows/ci.yml) |
| NFR-11 | [Định dạng tiền và ngày](../src/renderer/src/lib/format.ts) trên các màn hình | [TC-E](05-kiem-thu/test-cases.md#12-giao-diện) · [UAT](05-kiem-thu/huong-dan-uat.md) |
