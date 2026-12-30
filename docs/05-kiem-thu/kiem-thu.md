# Tài liệu kiểm thử: Quản lý tiệc cưới

[Mục lục tài liệu](../README.md) · [Bảng truy vết](../truy-vet.md)

Phiên bản ứng dụng 1.0.0, số liệu cập nhật ngày 30/12/2026. Bản đã nộp giữ số liệu lúc nộp (82 test case, 132 lượt): xem [báo cáo kiểm thử và triển khai đã nộp (PDF)](../nop-bai/25521650_LeMinhNhutTan_KiemthuTrienkhai.pdf).

## 1. Kế hoạch kiểm thử

### 1.1. Mục tiêu và phạm vi

Kiểm tra ứng dụng làm đúng SRS v1.4: sáu chức năng F01 đến F06, các quy định QĐ1, QĐ2, QĐ4, QĐ6 và các yêu cầu phi chức năng NFR-01 đến NFR-11. Ưu tiên cao nhất dành cho hai chỗ sai là gây thiệt hại trực tiếp: đặt trùng sảnh và tính sai tiền.

Không kiểm thử: đổi hoặc hủy tiệc, quản lý tài khoản, cổng thanh toán, vì nằm ngoài phạm vi SRS.

### 1.2. Mức kiểm thử và chiến lược

| Mức | Đối tượng | Cách làm | Mã test case |
| --- | --- | --- | --- |
| Đơn vị | Hàm tính tiền, ngày trễ, báo cáo, giờ ca; schema đầu vào; hàm tải bản xem trước hóa đơn | Vitest, không cần CSDL | TC-U |
| Tích hợp | Kênh IPC, phân quyền, nghiệp vụ, PostgreSQL thật | Vitest gọi đúng cửa `dispatch.ts` mà ứng dụng dùng | TC-A, TC-F, TC-D |
| Hệ thống | Hiệu năng, tải đồng thời, phục hồi, bảo mật; toàn bộ ứng dụng qua giao diện | Vitest với 10.000 tiệc; Playwright điều khiển bản build Electron | TC-P, TC-R, TC-S, TC-E |
| Chấp nhận | Người dùng thực hiện công việc hằng ngày | Chạy theo kịch bản ở mục 6.3 | UAT |

Tích hợp theo hướng từ dưới lên: quy tắc thuần, rồi service với CSDL, rồi giao diện. Không dùng CSDL giả lập, vì các quy định quan trọng nhất (chống trùng lịch, mỗi tiệc một hóa đơn) do ràng buộc của PostgreSQL bảo đảm.

Kiểm thử hồi quy: toàn bộ test tự động chạy lại ở mỗi lần đẩy mã lên GitHub.

### 1.3. Môi trường

| Môi trường | Cấu hình |
| --- | --- |
| Máy phát triển | Windows 11, Node.js 24, PostgreSQL 17 bản nhúng |
| CI | GitHub Actions: Ubuntu với PostgreSQL 17 trong Docker, và Windows để đóng gói |
| Công cụ | Vitest 5.1.2, Playwright 1.66.1, Electron 45.8.2, ESLint 10, TypeScript 6.0.3 |

Dữ liệu kiểm thử nằm trong CSDL riêng (`wedding_test`, `wedding_e2e`), được tạo lại trước mỗi lần chạy. Ngày hệ thống trong test tích hợp được cố định là 10/12/2026 để kết quả không phụ thuộc ngày chạy.

### 1.4. Tiêu chí bắt đầu và kết thúc

| Tiêu chí | Điều kiện |
| --- | --- |
| Bắt đầu | Mã nguồn qua lint và kiểm tra kiểu; migration áp dụng được trên CSDL trống |
| Kết thúc | 100% test case ưu tiên Cao đạt; không còn lỗi nghiêm trọng chưa sửa; độ phủ câu lệnh của phần nghiệp vụ từ 80% |
| Tạm dừng | Không áp dụng được migration hoặc không đăng nhập được |

### 1.5. Rủi ro

| Rủi ro | Cách giảm |
| --- | --- |
| Test và mã nguồn cùng hiểu sai yêu cầu | Kết quả mong đợi lấy từ công thức trong SRS và tính tay |
| Kết quả phụ thuộc máy phát triển | Chạy lại toàn bộ trên CI |
| Lỗi chỉ xuất hiện khi nhiều máy cùng thao tác | Có test gửi yêu cầu đồng thời (TC-F02-10, TC-F04-05, TC-P-03) |

## 2. Thiết kế test case

Danh sách đầy đủ nằm ở [test-cases.md](test-cases.md), gồm 100 test case. Chương này trình bày cách chọn chúng.

### 2.1. Phân lớp tương đương

Ví dụ với phiếu đặt tiệc (BM2):

| Dữ liệu | Lớp hợp lệ | Lớp không hợp lệ | Test case |
| --- | --- | --- | --- |
| Tên chú rể, cô dâu | 1 đến 100 ký tự | Trống hoặc chỉ có khoảng trắng; 101 ký tự | TC-U-13, 14, 15 |
| Điện thoại | Số di động 10 số; dạng +84 | Có chữ; thiếu số | TC-U-14, 15 |
| Ngày tổ chức | Từ hôm nay trở đi | Đã qua; không tồn tại (30/02) | TC-F02-04, TC-U-14 |
| Số lượng bàn | Số nguyên từ 1 | 0; số lẻ; không phải số | TC-U-14, 15 |
| Món ăn | Từ 1 món, không trùng | Không có món; món trùng; món ngừng phục vụ | TC-U-14, TC-F02-08 |
| Sảnh, ngày, ca | Còn trống | Đã có tiệc | TC-F02-02, 03 |

### 2.2. Phân tích giá trị biên

| Quy tắc | Dưới biên | Tại biên | Trên biên | Test case |
| --- | --- | --- | --- | --- |
| Sức chứa sảnh 20 bàn (đặt + dự trữ) | 19: nhận | 20: nhận | 21: từ chối | TC-F02-05 |
| Giá bàn tối thiểu loại A, 1.000.000 đồng | 999.999: từ chối | 1.000.000: nhận | 1.000.001: nhận | TC-F02-06 |
| Tiền cọc với tổng 10.000.000 đồng | 0: nhận | 10.000.000: nhận | 10.000.001: từ chối | TC-F02-07 |
| Ngày tổ chức | Hôm qua: từ chối | Hôm nay: nhận | Ngày mai: nhận | TC-F02-04 |
| Ngày thanh toán | Trước ngày đặt: từ chối | Ngày đặt, hôm nay: nhận | Ngày mai: từ chối | TC-F04-06 |
| Tỷ lệ phạt | -0,01%: từ chối | 0% và 100%: nhận | 100,01%: từ chối | TC-U-17 |
| Làm tròn tiền phạt | 10.000,49: thành 10.000 | 10.000,50: thành 10.001 | | TC-U-10 |

### 2.3. Đồ thị nhân quả và bảng quyết định cho tiền phạt

Nguyên nhân: C1 là thanh toán sau ngày tiệc, C2 là quy định phạt đang bật. Hệ quả: E1 là có tiền phạt, E2 là tiền phạt bằng 0. Tiền cọc không phải nguyên nhân, vì phạt tính trên tổng hóa đơn; TC-U-09 kiểm tra riêng điều này.

```mermaid
flowchart LR
    C1((C1: trễ hạn)) --> A{VÀ}
    C2((C2: bật phạt)) --> A
    A --> E1((E1: có tiền phạt))
    A -->|phủ định| E2((E2: phạt bằng 0))
```

| Luật | C1 | C2 | Hệ quả | Test case |
| --- | --- | --- | --- | --- |
| R1 | Có | Có | E1 | TC-U-07, TC-U-09, TC-F04-02 |
| R2 | Không | Có | E2 | TC-U-06, TC-F04-01 |
| R3 | Có | Không | E2 | TC-U-08, TC-F04-03 |
| R4 | Không | Không | E2 | Không lập riêng, suy ra từ R2 và R3 |

### 2.4. Kiểm thử hộp trắng cho hàm lập phiếu đặt tiệc

Đối tượng là hàm `createBooking` trong `src/main/modules/bookings/bookings.service.ts`, nơi tập trung nhiều quy định nhất.

```mermaid
flowchart LR
    S((Bắt đầu)) --> N1((1)) --> N2((2)) --> N3((3)) --> N4((4)) --> N5((5)) --> N6((6)) --> N7((7)) --> N8((8)) --> N9((9)) --> N10((10)) --> N11((11)) --> N12((12)) --> K((Lưu))
    N1 --> X((Từ chối))
    N2 --> X
    N3 --> X
    N4 --> X
    N5 --> X
    N6 --> X
    N7 --> X
    N8 --> X
    N9 --> X
    N10 --> X
    N11 --> X
    N12 --> X
```

Mỗi nút số là một điều kiện kiểm tra theo thứ tự trong mã nguồn: 1 ngày đã qua, 2 sảnh hoặc loại sảnh ngừng dùng, 3 ca ngừng dùng hoặc giờ ca không hợp lệ, 4 tên sảnh hoặc thông tin ca khác lúc nhân viên xem, 5 vượt sức chứa, 6 trùng sảnh, ngày và giao giờ ca, 7 món ngừng phục vụ, 8 tên hoặc giá món vừa đổi, 9 dịch vụ ngừng cung cấp, 10 tên hoặc giá dịch vụ vừa đổi, 11 giá bàn dưới mức tối thiểu, 12 cọc vượt tổng dự kiến.

Độ phức tạp chu trình tính theo số nút quyết định: V(G) = 12 + 1 = 13, nên cần 13 đường cơ sở:

| Đường | Rẽ tại nút | Kết quả | Test case |
| --- | --- | --- | --- |
| P1 | 1 | Từ chối vì ngày đã qua | TC-F02-04 |
| P2 | 2 | Từ chối vì sảnh hoặc loại sảnh | TC-F02-08, TC-F06-11 |
| P3 | 3 | Từ chối vì ca | TC-F02-08 |
| P4 | 4 | Từ chối vì sảnh hoặc ca vừa đổi | TC-F02-11 |
| P5 | 5 | Từ chối vì sức chứa | TC-F02-05 |
| P6 | 6 | Từ chối vì trùng lịch | TC-F02-02, 10, 11, 12 |
| P7 | 7 | Từ chối vì món ăn | TC-F02-08 |
| P8 | 8 | Từ chối vì món vừa đổi | TC-F02-14 |
| P9 | 9 | Từ chối vì dịch vụ | TC-F02-08 |
| P10 | 10 | Từ chối vì dịch vụ vừa đổi | TC-F02-13 |
| P11 | 11 | Từ chối vì giá bàn | TC-F02-06 |
| P12 | 12 | Từ chối vì tiền cọc | TC-F02-07 |
| P13 | Không rẽ | Lưu phiếu | TC-F02-01 |

Khi đối chiếu với bộ test ban đầu, đường từ chối vì dịch vụ ngừng cung cấp (nay là P9) chưa có test nào đi qua. TC-F02-08 đã được bổ sung trường hợp này.

## 3. Hiện thực và tự động hóa

### 3.1. Mã nguồn kiểm thử

| Thư mục | Nội dung | Số lượt kiểm tra |
| --- | --- | --- |
| `tests/unit` | Quy tắc tính toán, giờ ca, schema, tải bản xem trước hóa đơn | 65 |
| `tests/integration` | Đăng nhập, phân quyền, F01 đến F06, bảo mật, hiệu năng, phục hồi, đối chiếu script CSDL | 88 |
| `tests/e2e` | Ứng dụng Electron qua giao diện | 8 |

Một test case có nhiều bộ dữ liệu được tính là nhiều lượt kiểm tra, nên 100 test case tương ứng 161 lượt.

### 3.2. Cách chạy lại

```bash
pnpm install
cp .env.example .env
pnpm db:start          # cửa sổ riêng, giữ mở
pnpm test              # đơn vị và tích hợp
pnpm test --coverage   # kèm độ phủ
pnpm build
pnpm test:e2e          # giao diện, tự chụp ảnh vào docs/images
```

### 3.3. Kiểm thử trong CI/CD

Mỗi lần đẩy mã, GitHub Actions chạy ba job:

| Job | Nội dung |
| --- | --- |
| Kiểm thử | Lint, kiểm tra kiểu, test đơn vị, tích hợp, E2E |
| Cài đặt, sao lưu và khôi phục CSDL | Cài CSDL theo đúng tài liệu triển khai, sao lưu, xóa dữ liệu, khôi phục, đối chiếu số liệu |
| Đóng gói Windows | Tạo bộ cài trên máy Windows sạch |

## 4. Kết quả

### 4.1. Tổng hợp

| Nhóm | Test case | Lượt kiểm tra | Đạt | Không đạt |
| --- | --- | --- | --- | --- |
| Đơn vị (TC-U) | 23 | 65 | 65 | 0 |
| Tích hợp và hệ thống (TC-A, F, D, S, P, R) | 69 | 88 | 88 | 0 |
| Giao diện (TC-E) | 8 | 8 | 8 | 0 |
| **Tổng** | **100** | **161** | **161** | **0** |

Đây là kết quả của lần chạy ngày 30/12/2026, sau khi đã sửa các lỗi ở chương 5. Lần chạy đầu tiên của từng nhóm không đạt hoàn toàn: đơn vị 50/51, tích hợp 64/72 (2 không đạt, 6 bị bỏ qua), giao diện 5/6.

Trên CI, cả ba job đều đạt: [lần chạy 52704560908](https://github.com/osmanuan/QuanLyNhaHangTiecCuoi/actions/runs/52704560908).

Giới hạn: phần cuối của TC-E-01 (mã hóa kết nối và mở lại ứng dụng) chỉ chạy trên Windows, vì máy Linux của CI không có kho khóa.

### 4.2. Độ phủ mã nguồn

| Chỉ số | Đã chạy | Tỷ lệ |
| --- | --- | --- |
| Câu lệnh | 343/354 | 96,89% |
| Nhánh | 150/163 | 92,02% |
| Hàm | 128/130 | 98,46% |
| Dòng | 301/305 | 98,68% |

Đo bằng test đơn vị và tích hợp. Không tính mã do Prisma sinh, phần khởi động Electron (`index.ts`, `connection.ts`) và giao diện; các phần này được kiểm qua E2E nhưng không đo độ phủ.

### 4.3. Hiệu năng và tải

Đo với 10.000 tiệc và 5.000 hóa đơn, trên CI (Ubuntu, PostgreSQL trong Docker cùng máy):

| Test case | Chỉ tiêu | Kết quả |
| --- | --- | --- |
| TC-P-01 Tra cứu theo tên, 40 lần | p95 dưới 1.000 ms | 15,3 ms |
| TC-P-02 Báo cáo tháng, 20 lần | p95 dưới 3.000 ms | 68,3 ms |
| TC-P-03 10 máy trạm, 500 yêu cầu trộn | Không lỗi hệ thống | 0 lỗi, xong trong 2.581 ms |

Trong TC-P-03 có 10 yêu cầu bị từ chối vì trùng lịch, đúng như thiết kế của test. Thời gian trên chưa gồm độ trễ của mạng nội bộ và thời gian vẽ giao diện. Mười máy trạm được giả lập trong cùng một tiến trình, mỗi máy có nhóm kết nối riêng và gửi 5 yêu cầu một lúc; chưa thử với mười máy thật.

### 4.4. Phục hồi và bảo mật

| Tình huống | Kết quả | Test case |
| --- | --- | --- |
| Máy chủ CSDL cắt mọi kết nối | Báo mất kết nối, thao tác sau tự nối lại | TC-R-01 |
| Không có máy chủ CSDL | Báo lỗi trong 6 giây, không treo, không lộ chi tiết kỹ thuật | TC-R-02 |
| Lỗi giữa lúc lưu phiếu | Không còn dữ liệu dở dang | TC-R-03 |
| Xóa dữ liệu rồi khôi phục từ bản sao lưu | Số món, số tiệc, tổng doanh thu khớp trước khi xóa | Job CSDL của CI |
| Gọi kênh khi chưa đăng nhập hoặc sai vai trò | Bị từ chối ở mọi kênh | TC-S-01, TC-S-02 |
| Chuỗi SQL injection trong ô tìm kiếm và phiếu | Chỉ được xem là dữ liệu | TC-S-04 |
| Giao diện gửi kèm giá hoặc người lập giả | Bị bỏ qua, giá lấy từ CSDL | TC-S-06 |
| Đoán mật khẩu liên tục | Khóa 1 phút sau 5 lần sai | TC-A-03 |

### 4.5. Minh chứng thực thi

Các ảnh dưới đây do test E2E tự chụp khi chạy trên bản build.

![Đặt tiệc: hệ thống tính giá bàn, sức chứa và tổng dự kiến (TC-E-03)](../images/05-nhan-dat-tiec.png)

![Hóa đơn trả trễ 4 ngày, tiền phạt tính theo QĐ4 (TC-E-04)](../images/08-hoa-don.png)

![Báo cáo doanh thu tháng theo BM5 (TC-E-05)](../images/10-bao-cao.png)

![Từ chối kết nối khi thông tin máy chủ sai (TC-E-01)](../images/01-ket-noi-csdl.png)

## 5. Lỗi phát hiện

### 5.1. Lỗi của sản phẩm

| Mã | Mức | Mô tả | Nguyên nhân | Cách sửa | Phát hiện bởi |
| --- | --- | --- | --- | --- | --- |
| BUG-01 | Cao | Tổng tiền có thể sai khi đơn giá rất lớn | Giới hạn đơn giá 100 tỷ làm tổng vượt số nguyên an toàn của JavaScript | Đơn giá tối đa 1 tỷ | TC-U-16 |
| BUG-02 | Trung bình | Tìm ký tự `%` trả về mọi tiệc | Ký tự đại diện của LIKE không được thoát | Thoát `%`, `_`, `\` | TC-F03-01 |
| BUG-03 | Trung bình | Không thêm lại được món đã ngừng dùng | Tên vẫn bị giữ bởi dòng đã ẩn | Khôi phục dòng cũ và cập nhật giá | TC-F06-05 |
| BUG-04 | Trung bình | Mất kết nối CSDL nhưng báo "lỗi hệ thống" | Thiếu mã lỗi ngắt kết nối của PostgreSQL | Nhận diện thêm mã lỗi, báo mất kết nối | TC-R-01 |
| BUG-05 | Thấp | Trình đọc màn hình đọc cả câu gợi ý vào tên ô nhập | Gợi ý đặt bên trong nhãn | Tách gợi ý khỏi nhãn | TC-E-03 |
| BUG-06 | Trung bình | Kết nối được CSDL nhưng vẫn kẹt ở màn hình kết nối | Máy không có kho khóa nên bước lưu kết nối gây lỗi | Tiếp tục làm việc, không lưu mật khẩu dạng rõ | TC-E-01 trên CI |
| BUG-07 | Cao | Tiền phạt của ứng dụng thấp hơn script thiết kế CSDL: 300.000 so với 330.000 đồng | SRS để ngỏ cơ sở tính phạt (C04); ứng dụng trừ cọc trước khi tính, script tính trên tổng hóa đơn | Tính trên tổng hóa đơn theo script, ghi rõ trong SRS | TC-D-01 |
| BUG-08 | Trung bình | Excel vùng Mỹ đọc ngày 08/12 trong CSV báo cáo thành 12 tháng 8 | CSV ghi ngày dạng ngày/tháng/năm, Excel đọc theo vùng của Windows | Ghi ngày dạng năm-tháng-ngày | TC-E-05 |

Cả tám lỗi đã sửa và có test giữ lại để chống tái phát.

### 5.2. Phân tích

- Ba trong tám lỗi (BUG-01, 02, 03) nằm ở dữ liệu biên hoặc trạng thái ít gặp. Dùng thử theo luồng chính sẽ không thấy.
- BUG-04 và BUG-06 chỉ lộ ra khi môi trường khác bình thường. Vì vậy test phục hồi và CI trên hệ điều hành khác vẫn có ích dù sản phẩm chỉ chạy trên Windows.
- BUG-07 không phải lỗi lập trình mà là hai tài liệu hiểu khác nhau một yêu cầu còn để ngỏ. TC-D-01 giữ cho script CSDL và ứng dụng luôn tính giống nhau.
- BUG-08 lộ ra khi mở file bằng Excel thật ở UAT-05. Bản PDF nộp lần 5 ghi đây là lỗi còn lại; mã được sửa sau khi nộp. Test tự động trước đó chỉ kiểm tra dòng tiêu đề của CSV.
- Lỗi của chính mã kiểm thử cũng xuất hiện: sai tên cột, hai phiên đăng nhập tạo dữ liệu chồng nhau, thiếu bước mở lại ứng dụng ở TC-E-01. Các lỗi này đã sửa và không tính vào bảng trên.
- TC-P-03 từng đạt rồi hỏng ở một lần chạy CI trên máy chậm hơn khoảng 5 lần: test cho cả mười máy trạm dùng chung 5 kết nối nên 120 yêu cầu chờ quá 5 giây. Nay mỗi máy có nhóm kết nối riêng như khi chạy thật.

## 6. Đánh giá

### 6.1. Sử dụng AI trong kiểm thử

| Mục | Nội dung |
| --- | --- |
| Công cụ | Claude Code (Claude Opus 5.6) |
| Việc AI làm | Đề xuất test case, viết mã kiểm thử, chạy, phân tích lỗi, soạn thảo tài liệu này |
| Cách kiểm chứng | Kết quả mong đợi tính tay từ công thức trong SRS; chạy lại trên CI; đối chiếu đường cơ sở với mã nguồn |
| Hạn chế quan sát được | Bộ test đầu bỏ sót đường từ chối vì dịch vụ ngừng cung cấp; test do AI viết có lỗi riêng; AI không thay được người dùng thật trong kiểm thử chấp nhận |

Ví dụ kiểm chứng bằng tay: phiếu 10 bàn, giá bàn 1.000.000 đồng, 2 dịch vụ giá 500.000 đồng, cọc 1.000.000 đồng, trả trễ 3 ngày với mức 1%/ngày.

```text
tổng hóa đơn = 10 x 1.000.000 + 2 x 500.000 = 11.000.000
tiền phạt    = 11.000.000 x 1% x 3 = 330.000
còn lại      = 11.000.000 - 1.000.000 + 330.000 = 10.330.000
```

Kết quả này trùng với TC-U-07, TC-F04-02 và với trigger trong script CSDL (TC-D-01). Nhật ký dùng AI đầy đủ: [nhat-ky-ai.md](../04-hien-thuc/nhat-ky-ai.md).

### 6.2. Chất lượng sản phẩm

| Tiêu chí kết thúc | Kết quả |
| --- | --- |
| Test case ưu tiên Cao đạt 100% | Đạt |
| Không còn lỗi nghiêm trọng đã biết | Đạt |
| Độ phủ câu lệnh từ 80% | Đạt |
| Kiểm thử chấp nhận | 6/6 kịch bản đạt khi chạy bằng công cụ; thành viên nhóm chưa tự thao tác lại |

Phần kiểm thử tự động đã đạt tiêu chí. Sản phẩm chưa nên coi là được nghiệm thu cho đến khi thành viên nhóm tự thao tác lại các kịch bản ở mục 6.3.

Những điều chưa kiểm thử:

- Nhiều máy trạm thật qua mạng nội bộ.
- Cài đặt trên Windows 10; bộ cài mới thử trên Windows 11.
- Mất điện máy chủ khi đang ghi.
- Độ dễ dùng với nhân viên nhà hàng.

Đề xuất: tổ chức một buổi thử với hai máy trạm và một máy chủ, dùng kịch bản ở mục 6.3, trước khi dùng thật.

### 6.3. Kiểm thử chấp nhận

Kiểm thử chấp nhận chỉ thực hiện trong nội bộ nhóm. Kết quả dưới đây là của lần chạy ngày 29/12/2026 trên máy phát triển: Claude Code điều khiển bản build của ứng dụng qua Playwright, bấm và nhập theo đúng từng kịch bản, rồi so với số tính tay. Các bước cụ thể: [huong-dan-uat.md](huong-dan-uat.md).

| Mã | Vai trò | Kịch bản | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- | --- |
| UAT-01 | Tiếp nhận | Thêm một sảnh rồi sửa số bàn | Danh sách hiện đúng thông tin mới | Đạt, sảnh mới hiện 25 bàn |
| UAT-02 | Tiếp nhận | Nhận một tiệc có 6 món và 2 dịch vụ | Phiếu được lưu, in được PDF | Đạt, tổng 17.300.000 đồng, có file PDF |
| UAT-03 | Tiếp nhận | Đặt lại đúng sảnh, ngày, ca đó | Không đặt được và hiểu vì sao | Đạt, sảnh ghi "đã đặt" và không chọn được |
| UAT-04 | Thanh toán | Tìm tiệc theo số điện thoại rồi lập hóa đơn trễ hạn | Tiền phạt đúng với tính tay | Đạt, phạt 2.732.000 đồng, còn lại 61.032.000 đồng |
| UAT-05 | Quản lý | Tắt phạt, lập báo cáo tháng, mở file CSV bằng Excel | Chữ tiếng Việt và số liệu hiển thị đúng | Lần đầu đạt một phần do BUG-08; đạt sau khi sửa. Tắt phạt thì tiền phạt bằng 0; báo cáo 4 dòng, tổng 248.400.000 đồng |
| UAT-06 | Quản lý | Đổi mật khẩu rồi đăng nhập lại | Mật khẩu cũ không dùng được nữa | Đạt, mật khẩu cũ bị từ chối |
