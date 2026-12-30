# Thiết kế kiến trúc

[Mục lục tài liệu](../README.md) · [Bảng truy vết](../truy-vet.md)

## 1. Yêu cầu chi phối kiến trúc

| Yêu cầu | Ảnh hưởng |
| --- | --- |
| Nhiều nhân viên đặt tiệc cùng lúc, không được trùng sảnh, ngày, ca (QĐ2, NFR-06) | Khóa dòng sảnh khi lưu, kiểm tra khoảng giờ và ràng buộc duy nhất ở CSDL |
| Quyền theo vai trò (NFR-04) | Kiểm tra tập trung một cửa, không để giao diện quyết định |
| Hóa đơn giữ giá lúc đặt (QĐ4), quy định mới không hồi tố (C08) | Chép giá vào chi tiết phiếu và hóa đơn |
| Ứng dụng desktop, máy trạm Windows (NFR-10) | Electron, một bộ cài |

## 2. Sơ đồ ngữ cảnh và triển khai

```mermaid
flowchart LR
    subgraph PC1[Máy trạm tiếp nhận]
        A1[Ứng dụng Electron]
    end
    subgraph PC2[Máy trạm thanh toán]
        A2[Ứng dụng Electron]
    end
    subgraph PC3[Máy trạm quản lý]
        A3[Ứng dụng Electron]
    end
    subgraph SV[Máy chủ trong mạng nội bộ]
        DB[(PostgreSQL 17<br/>Docker)]
        BK[Thư mục backups]
        DB -->|pg_dump hằng ngày| BK
    end
    A1 -->|TCP 5433| DB
    A2 -->|TCP 5433| DB
    A3 -->|TCP 5433| DB
```

## 3. Các tầng bên trong ứng dụng

```mermaid
flowchart TD
    subgraph R[Renderer, sandbox]
        V[Màn hình React] --> H[useQuery, useAction]
    end
    P[Preload: 5 hàm của window.api]
    subgraph M[Main process]
        I[index.ts: IPC, PDF, CSV]
        D[dispatch.ts: phiên, quyền, Zod, đổi lỗi]
        S[modules: nghiệp vụ F01-F06]
        L[lib: Prisma, mật khẩu, kết nối]
        I --> D --> S --> L
    end
    K[shared: quy tắc tính, schema, kiểu dữ liệu]
    H --> P --> I
    L --> DB[(PostgreSQL)]
    V -.-> K
    S -.-> K
    D -.-> K
```

Ba tầng của SRS mục 2.1 tương ứng với: giao diện là renderer, xử lý nghiệp vụ là main process, lưu trữ dữ liệu là PostgreSQL.

Một lời gọi đi qua đúng một cửa là `dispatch.ts`, theo thứ tự: kênh có tồn tại, đã đăng nhập, đúng vai trò, dữ liệu đúng schema, rồi mới tới nghiệp vụ. `dispatch.ts` không phụ thuộc Electron nên test tích hợp gọi đúng đường mà ứng dụng dùng.

## 4. Quyết định kiến trúc

### ADR-01: Nghiệp vụ nằm trong main process của Electron, không dùng Spring Boot

- Báo cáo hiện thực trước đề xuất Spring Boot. [Tài liệu công nghệ](cong-nghe.md) của nhóm chọn Electron với Node.js.
- Nhóm dùng TypeScript cho cả giao diện và nghiệp vụ để chia sẻ schema và công thức tính trong một bộ cài.
- **Đánh đổi:** không có API cho web hoặc điện thoại. Báo cáo cũ không còn khớp ở mục tech stack.

### ADR-02: Máy trạm kết nối thẳng tới PostgreSQL trong mạng nội bộ

- **Bối cảnh:** vài máy trạm trong cùng nhà hàng, không truy cập từ Internet.
- **Quyết định:** không làm API server.
- **Đánh đổi, cũng là giới hạn bảo mật cần biết:** phân quyền nằm trong ứng dụng. Người có thông tin kết nối và một công cụ SQL sẽ đọc, ghi được CSDL mà không qua phân quyền. Giảm rủi ro bằng cách mã hóa thông tin kết nối trên máy trạm (NFR-05), chỉ mở cổng cho mạng nội bộ và đặt ràng buộc toàn vẹn ngay trong CSDL. Khi cần dùng ngoài mạng nội bộ thì phải thêm API server; `dispatch.ts` có thể chuyển sang chạy sau HTTP mà không sửa nghiệp vụ.

### ADR-03. Chống trùng lịch khi nhiều máy cùng đặt tiệc

PostgreSQL giữ ràng buộc `UNIQUE (hall_id, shift_id, event_date)`. Hai mã ca khác nhau vẫn có thể giao giờ sau khi sửa danh mục. Khi lưu, ứng dụng khóa dòng sảnh bằng `FOR UPDATE` rồi đọc lịch trong ngày ở mức cô lập `ReadCommitted`. Máy đến sau sẽ thấy phiếu máy trước vừa ghi. Tra sảnh và lưu phiếu cùng đối chiếu mã ca và khoảng giờ trên phiếu đã đặt.

Khi sửa danh mục ca, giao dịch khóa bảng `shifts` ở chế độ `SHARE ROW EXCLUSIVE` trước khi kiểm tra các ca đang dùng. Khi đặt tiệc, `FOR SHARE` giữ nguyên dữ liệu ca, món ăn và dịch vụ đã chọn trong lúc đối chiếu thông tin nhân viên đã xem và lưu phiếu.

### ADR-04: Tiền là số nguyên VND

- **Quyết định:** cột BIGINT, không dùng số thực. Đơn giá tối đa 1 tỷ để mọi phép tính nằm trong số nguyên an toàn của JavaScript.

### ADR-05: Báo cáo tính từ hóa đơn, lưu bản chụp

- **Quyết định:** mỗi lần lập báo cáo đều tính lại từ `invoices`, rồi ghi vào `monthly_reports`, `monthly_report_details` theo ERD. Lập lại thì thay bản cũ.

### ADR-06: Ít thư viện

- **Quyết định:** dùng tính năng có sẵn của trình duyệt và Node khi đủ (thẻ `dialog`, ô chọn ngày, `Intl`, `crypto.scrypt`, `printToPDF`). Lúc chạy chỉ cần React, React Router, Zod, Prisma và driver `pg`.

## 5. Kiểm chứng kiến trúc đáp ứng yêu cầu

| Yêu cầu | Cách đáp ứng | Bằng chứng |
| --- | --- | --- |
| NFR-01, 02 | Chỉ mục `event_date`, `paid_at`; giới hạn 200 dòng | TC-P-01, TC-P-02 |
| NFR-03 | Mỗi máy trạm giữ tối đa 5 kết nối | TC-P-03 |
| NFR-04 | Một cửa `dispatch.ts`, scrypt có salt | TC-A-01 đến 08, TC-S-01 đến 06 |
| NFR-05 | `safeStorage` (DPAPI của Windows) | TC-E-01 |
| NFR-06 | ADR-03 | TC-F02-10, TC-F04-05 |
| NFR-07 | Phiếu và chi tiết ghi trong một transaction | TC-R-03 |
| NFR-08 | Pool tự nối lại, đổi mã lỗi thành thông báo | TC-R-01, TC-R-02 |
| NFR-09 | `pg_dump`, `pg_restore` | Job "Cài đặt, sao lưu và khôi phục CSDL" của CI |
| NFR-10 | electron-builder, Docker Compose | Job "Đóng gói Windows", thử cài trên máy thật |

Số đo cụ thể nằm trong [tài liệu kiểm thử](../05-kiem-thu/kiem-thu.md).

## 6. Bảo mật ứng dụng

- `contextIsolation` và `sandbox` bật, `nodeIntegration` tắt, giao diện chỉ thấy 5 hàm trong `window.api`.
- CSP chỉ cho chạy mã của chính ứng dụng; chặn mở cửa sổ mới và điều hướng ra ngoài.
- Main process từ chối lời gọi IPC không đến từ trang của ứng dụng.
- Bản cài tắt `runAsNode`, `NODE_OPTIONS` và tham số gỡ lỗi của Electron.
- Truy vấn đi qua Prisma có tham số; ô CSV bắt đầu bằng `=`, `+`, `-`, `@` được vô hiệu hóa.
- Log chỉ có thời gian, tên kênh và lỗi kỹ thuật.
