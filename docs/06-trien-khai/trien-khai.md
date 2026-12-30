# Tài liệu triển khai hệ thống: Quản lý tiệc cưới

[Mục lục tài liệu](../README.md) · [Bảng truy vết](../truy-vet.md)

Phiên bản ứng dụng 1.0.0, ngày 29/12/2026. Xem [báo cáo kiểm thử và triển khai đã nộp (PDF)](../nop-bai/25521650_LeMinhNhutTan_KiemthuTrienkhai.pdf).

## 1. Mô hình triển khai

### 1.1. Thành phần

```mermaid
flowchart LR
    subgraph LAN[Mạng nội bộ nhà hàng]
        A1[Máy tiếp nhận<br/>Windows]
        A2[Máy thanh toán<br/>Windows]
        A3[Máy quản lý<br/>Windows]
        subgraph SV[Máy chủ]
            DB[(PostgreSQL 17<br/>trong Docker)]
            BK[Thư mục backups]
        end
    end
    EX[Ổ đĩa ngoài hoặc máy khác]
    A1 -->|TCP 5433| DB
    A2 -->|TCP 5433| DB
    A3 -->|TCP 5433| DB
    DB -->|sao lưu hằng ngày| BK
    BK -->|chép ra ngoài| EX
```

| Thành phần | Nơi chạy | Vai trò |
| --- | --- | --- |
| Ứng dụng Quản lý tiệc cưới | Từng máy trạm | Giao diện và xử lý nghiệp vụ |
| PostgreSQL 17 | Một máy chủ | Lưu dữ liệu dùng chung |
| Ảnh Docker `migrate` | Máy chủ, chạy một lần khi cài hoặc cập nhật | Tạo bảng, nạp dữ liệu ban đầu |

Với một máy duy nhất, máy chủ và máy trạm có thể là cùng một máy.

### 1.2. Yêu cầu

| Máy | Yêu cầu |
| --- | --- |
| Máy trạm | Windows 10 trở lên, 64 bit; trống 500 MB; cùng mạng với máy chủ |
| Máy chủ | Docker có Docker Compose v2; Git; địa chỉ IP cố định trong mạng nội bộ; bật liên tục trong giờ làm việc |

Máy trạm không cần cài Node.js hay Docker. Bản cài chiếm khoảng 364 MB sau khi cài.

## 2. Cài đặt máy chủ

### 2.1. Lấy mã nguồn và cấu hình

```bash
git clone https://github.com/osmanuan/QuanLyNhaHangTiecCuoi.git
cd QuanLyNhaHangTiecCuoi
cp .env.example .env
```

Mở `.env` và sửa:

| Biến | Ý nghĩa | Giá trị khi dùng thật |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | Mật khẩu CSDL | Mật khẩu mạnh, chỉ gồm chữ và số |
| `POSTGRES_BIND` | Địa chỉ nhận kết nối | IP nội bộ của máy chủ, ví dụ `192.168.1.10` |
| `POSTGRES_PORT` | Cổng | `5433` |
| `SEED_PASSWORD_RECEPTION`, `SEED_PASSWORD_CASHIER`, `SEED_PASSWORD_MANAGER` | Mật khẩu khởi tạo riêng cho từng tài khoản | Ba mật khẩu khác nhau, tối thiểu 8 ký tự |
| `SEED_DEMO` | Nạp tiệc mẫu | `false` |

Các biến `DATABASE_URL`, `TEST_DATABASE_URL`, `E2E_DATABASE_URL` chỉ dùng khi phát triển. Không gửi hoặc commit file `.env`.

Khi nâng cấp từ bản dùng chung `SEED_PASSWORD`, thêm ba biến mới vào `.env`. Lệnh seed không ghi đè tài khoản đã tồn tại: quản trị viên phải đăng nhập từng tài khoản bằng mật khẩu cũ và đổi sang mật khẩu riêng trước khi bàn giao.

### 2.2. Tạo CSDL

Chạy các lệnh bên dưới từ thư mục gốc của repo. Tùy chọn `-f` trỏ đến [cấu hình Compose](../../docker/docker-compose.yml). Giữ `--project-directory .` để Compose dùng đúng thư mục dự án, tệp `.env` và thư mục `backups/` như trước. Khi nâng cấp, giữ nguyên tên thư mục dự án hoặc tên dự án Compose đã đặt để dùng lại volume PostgreSQL hiện có.

```bash
docker compose --project-directory . -f docker/docker-compose.yml --profile setup up --build --exit-code-from migrate migrate
docker compose --project-directory . -f docker/docker-compose.yml up -d db
```

Lệnh đầu khởi động PostgreSQL, tạo bảng và nạp dữ liệu: 5 loại sảnh, 8 sảnh mẫu, 2 ca, 100 món ăn, 20 dịch vụ, 3 tài khoản. Chạy đúng thì có dòng:

```text
Đã nạp dữ liệu: 100 món ăn, 20 dịch vụ
```

Lệnh thứ hai giữ CSDL chạy nền và tự khởi động lại cùng Docker. Chạy lại lệnh đầu không làm mất hay nhân đôi dữ liệu.

### 2.3. Tường lửa

Chỉ mở cổng 5433 cho mạng nội bộ, không mở ra Internet. Ví dụ trên Windows, chạy PowerShell bằng quyền quản trị:

```powershell
New-NetFirewallRule -DisplayName "QuanLyTiecCuoi DB" -Direction Inbound -Protocol TCP -LocalPort 5433 -RemoteAddress LocalSubnet -Action Allow
```

### 2.4. Kiểm tra

```bash
docker compose --project-directory . -f docker/docker-compose.yml ps
docker compose --project-directory . -f docker/docker-compose.yml exec db psql -U wedding -d wedding -c "SELECT count(*) FROM dishes"
```

Dịch vụ `db` phải ở trạng thái `healthy`, câu truy vấn trả về 100.

## 3. Cài đặt máy trạm

### 3.1. Lấy bộ cài

- Bản phát hành: trang GitHub Releases của kho mã, file `QuanLyTiecCuoi-Setup-1.0.0.exe`. Trang này chỉ có file sau khi nhóm đẩy tag phiên bản.
- Bản thử: mục Artifacts của lần chạy CI, tên `bo-cai-windows`.
- Tự tạo: `pnpm install` rồi `pnpm dist`, kết quả nằm trong `dist/`.
- Xem giao diện không cần cài: `pnpm demo:html` tạo `dist/demo/index.html`, mở bằng trình duyệt. Đây là cùng giao diện React nhưng dữ liệu giả lập lưu trong trình duyệt, không có CSDL và không thay được bộ cài khi nghiệm thu.

### 3.2. Cài và kết nối

1. Chạy bộ cài, chọn thư mục, hoàn tất.
2. Bộ cài chưa có chữ ký số nên Windows SmartScreen có thể cảnh báo. Chỉ tiếp tục khi file lấy từ đúng kho của nhóm: chọn More info, rồi Run anyway.
3. Mở ứng dụng. Lần đầu có màn hình kết nối: nhập IP máy chủ, cổng, tên CSDL, tài khoản và mật khẩu CSDL trong `.env`.
4. Trước khi bàn giao, quản trị viên lần lượt đăng nhập từng tài khoản bằng mật khẩu khởi tạo tương ứng và đổi thành mật khẩu riêng; chỉ cung cấp mật khẩu của từng tài khoản cho người được phân quyền.

![Màn hình kết nối cơ sở dữ liệu ở lần mở đầu tiên](../images/01-ket-noi-csdl.png)

| Tài khoản | Vai trò | Chức năng |
| --- | --- | --- |
| `tiepnhan` | Nhân viên tiếp nhận | Sảnh, đặt tiệc, tra cứu |
| `thanhtoan` | Nhân viên thanh toán | Tra cứu, hóa đơn |
| `quanly` | Quản lý | Tất cả, báo cáo, quy định |

Thông tin kết nối được mã hóa bằng tài khoản Windows đang dùng và lưu tại `%APPDATA%\Quan Ly Tiec Cuoi\connection.bin`. Chép file sang máy khác không dùng được.

### 3.3. Kiểm tra sau cài đặt

1. Trang chủ hiện danh sách sảnh và tình trạng theo ngày, ca.
2. Đặt thử một tiệc, lập hóa đơn, lưu PDF.
3. Mở máy trạm thứ hai, tra cứu thấy tiệc vừa đặt.
4. Trước khi dùng thật, xóa dữ liệu thử bằng cách khôi phục bản sao lưu lấy ngay sau khi cài (mục 4).

![Trang chủ sau khi đăng nhập](../images/03-trang-chu.png)

## 4. Sao lưu và khôi phục

### 4.1. Sao lưu

```bash
docker compose --project-directory . -f docker/docker-compose.yml exec -T db pg_dump -U wedding -d wedding -Fc -f /backups/wedding-2026-12-29.dump
```

File nằm trong thư mục `backups` của máy chủ. Nên chạy hằng ngày sau giờ làm việc bằng Task Scheduler hoặc cron, giữ 30 bản gần nhất và chép một bản ra ổ đĩa ngoài hoặc máy khác. Bản sao lưu chứa tên và số điện thoại khách hàng nên phải giữ như dữ liệu thật.

### 4.2. Khôi phục

Đóng ứng dụng trên mọi máy trạm. Lệnh này thay toàn bộ dữ liệu hiện tại bằng dữ liệu trong bản sao lưu, vì vậy sao lưu trạng thái hiện tại trước.

```bash
docker compose --project-directory . -f docker/docker-compose.yml exec -T db pg_restore -U wedding -d wedding --clean --if-exists --single-transaction /backups/wedding-2026-12-29.dump
```

Nhờ `--single-transaction`, nếu khôi phục lỗi giữa chừng thì dữ liệu cũ còn nguyên.

### 4.3. Diễn tập

Mỗi lần đẩy mã, CI cài CSDL theo mục 2, sao lưu, xóa dữ liệu, khôi phục rồi đối chiếu. Kết quả ở [lần chạy 52527756544](https://github.com/Acceleratorer/QuanLyNhaHangTiecCuoi/actions/runs/52527756544): trước khi xóa và sau khi khôi phục đều có 100 món ăn, 8 tiệc, tổng doanh thu 279.470.000 đồng.

## 5. Vận hành

### 5.1. Nhật ký

| Nhật ký | Vị trí |
| --- | --- |
| Lỗi của ứng dụng | `%APPDATA%\Quan Ly Tiec Cuoi\logs\main.log` trên máy trạm |
| CSDL | `docker compose --project-directory . -f docker/docker-compose.yml logs db` trên máy chủ |

`main.log` chỉ ghi thời gian, tên thao tác và lỗi kỹ thuật. Khi báo lỗi, gửi kèm thời điểm xảy ra và các dòng cuối của file này. Lỗi SQL trong log có thể chứa giá trị dữ liệu, nên xem lại trước khi gửi ra ngoài.

### 5.2. Sự cố thường gặp

| Hiện tượng | Nguyên nhân | Cách xử lý |
| --- | --- | --- |
| Không kết nối được khi cấu hình | Sai IP, cổng, mật khẩu; tường lửa; chưa tạo bảng | Kiểm tra mục 2.3, 2.4 rồi nhập lại |
| Mất kết nối cơ sở dữ liệu khi đang dùng | Máy chủ tắt hoặc mất mạng | Chạy `docker compose --project-directory . -f docker/docker-compose.yml ps`; khi có mạng lại thì thao tác tiếp, không cần mở lại ứng dụng |
| Tài khoản bị khóa | Sai mật khẩu 5 lần | Chờ 1 phút |
| Ứng dụng hỏi lại thông tin kết nối | Đổi tài khoản Windows hoặc file cấu hình hỏng | Nhập lại |
| Cổng 5433 đã bị dùng | Có dịch vụ khác | Đổi `POSTGRES_PORT`, chạy lại `docker compose --project-directory . -f docker/docker-compose.yml up -d db`, cấu hình lại máy trạm |

Quên mật khẩu tài khoản: phiên bản này chưa có màn hình đặt lại, người quản trị CSDL phải xử lý trực tiếp.

## 6. Cập nhật, quay lui và gỡ bỏ

### 6.1. Cập nhật

1. Sao lưu CSDL (mục 4.1) và đóng ứng dụng trên các máy trạm.
2. Trên máy chủ:

```bash
git pull
docker compose --project-directory . -f docker/docker-compose.yml --profile setup up --build --exit-code-from migrate migrate
docker compose --project-directory . -f docker/docker-compose.yml up -d db
```

3. Chạy bộ cài mới trên từng máy trạm. Thông tin kết nối được giữ lại.

### 6.2. Quay lui

1. Đóng ứng dụng trên các máy trạm.
2. Khôi phục bản sao lưu lấy trước khi cập nhật.
3. Cài lại bộ cài của phiên bản cũ.

Dữ liệu nhập sau thời điểm sao lưu sẽ mất, nên quyết định quay lui cần đưa ra sớm.

### 6.3. Gỡ bỏ

Máy trạm: gỡ trong Settings, Apps. Máy chủ: `docker compose --project-directory . -f docker/docker-compose.yml down` dừng CSDL và giữ dữ liệu. Thêm `-v` sẽ xóa vĩnh viễn dữ liệu.

## 7. Tích hợp và triển khai liên tục

```mermaid
flowchart LR
    P[Đẩy mã hoặc mở pull request] --> T[Kiểm thử:<br/>lint, kiểu, unit,<br/>integration, E2E]
    P --> D[Cài CSDL,<br/>sao lưu, khôi phục]
    P --> W[Đóng gói<br/>Windows]
    T --> G{Có tag v*?}
    D --> G
    W --> G
    G -->|Có| R[GitHub Releases]
    G -->|Không| A[Bộ cài thử<br/>trong Artifacts]
```

Quy trình phát hành: tăng `version` trong `package.json`, gộp vào `main` khi CI xanh, rồi đẩy tag, ví dụ `v1.0.0`. Bước phát hành chỉ chạy khi cả ba job đều đạt. Cấu hình nằm ở `.github/workflows/ci.yml`.

## 8. Bảo trì

| Loại | Việc cần làm |
| --- | --- |
| Sửa lỗi | Ghi issue kèm log, viết test tái hiện, sửa trên nhánh `hotfix/...`, phát hành bản vá |
| Thích nghi | Cập nhật Electron, PostgreSQL và thư viện khi có bản vá bảo mật; chạy lại toàn bộ test |
| Hoàn thiện | Yêu cầu mới đi qua phiếu thay đổi như [CR-01](../01-dac-ta/CR-01.md), cập nhật SRS trước khi viết mã |
| Phòng ngừa | Sao lưu hằng ngày, diễn tập khôi phục hằng tháng, theo dõi dung lượng đĩa và `main.log` |

Đề xuất cho phiên bản sau: màn hình quản lý tài khoản, đổi và hủy tiệc, ký số bộ cài, API server nếu cần dùng ngoài mạng nội bộ.

## 9. Kết quả triển khai thử

| Nội dung | Kết quả | Nơi thực hiện |
| --- | --- | --- |
| Cài CSDL bằng Docker Compose | Đạt | CI, Ubuntu |
| Sao lưu và khôi phục | Đạt, số liệu khớp | CI, Ubuntu |
| Tạo bộ cài | Đạt, 122,9 MB | CI, Windows và máy phát triển |
| Cài đặt im lặng | Đạt, 22 giây | Máy phát triển, Windows 11 |
| Mở ứng dụng đã cài và kết nối CSDL | Đạt, cửa sổ hiện sau khoảng 1,5 giây | Máy phát triển, Windows 11 |
| Gỡ cài đặt | Đạt, không còn file trong thư mục cài | Máy phát triển, Windows 11 |

Chưa thử: máy chủ và máy trạm trên hai máy khác nhau, Windows 10, tường lửa ở mục 2.3, bước phát hành bằng tag, cập nhật từ phiên bản cũ (chưa có phiên bản cũ).

Giới hạn đã biết: máy trạm kết nối thẳng tới CSDL, nên người biết mật khẩu CSDL có thể truy cập dữ liệu mà không qua phân quyền của ứng dụng. Chỉ người quản trị nên giữ mật khẩu này và là người cấu hình máy trạm. Kết nối trong mạng nội bộ chưa dùng TLS.
