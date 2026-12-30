# Danh sách test case

[Mục lục tài liệu](../README.md) · [Bảng truy vết](../truy-vet.md)

Mã test case trùng với tên test trong thư mục `tests/`. Cột Kết quả ghi theo lần chạy toàn bộ ngày 30/12/2026.

Ưu tiên: Cao là sai thì mất tiền, trùng lịch, lộ dữ liệu hoặc không dùng được; TB là ảnh hưởng một thao tác, có cách làm khác.

## 1. Kiểm thử đơn vị

Điều kiện trước: không cần CSDL. Bước thực hiện: gọi hàm hoặc schema với dữ liệu ở cột thứ tư. Phiếu chuẩn để tính hóa đơn: 10 bàn, giá bàn 1.000.000 đồng, 2 dịch vụ giá 500.000 đồng, cọc 1.000.000 đồng, tiệc ngày 20/12/2026, phạt 1%/ngày.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-U-01 | F02, F04 | Ngày theo giờ Việt Nam | 16:59:59 và 17:00:00 UTC ngày 28/12 | 28/12 và 29/12 | Đạt | Cao |
| TC-U-02 | QĐ4 | Đếm số ngày trễ | Trả ngày 19, 20, 21/12 và 02/01 | 0, 0, 1, 13 | Đạt | Cao |
| TC-U-03 | QĐ4 | Đếm qua năm nhuận | 28/02/2028 đến 01/03/2028 | 2 ngày | Đạt | TB |
| TC-U-04 | C05 | Giá bàn và tiền dịch vụ | Món 300.000 và 700.000; dịch vụ nhân số lượng | Giá bàn 1.000.000; đúng tổng dịch vụ | Đạt | Cao |
| TC-U-05 | C03 | Sức chứa gồm bàn dự trữ | Sảnh 20 bàn: 17+2, 18+2, 18+3, 21+0 | Nhận, nhận, từ chối, từ chối | Đạt | Cao |
| TC-U-06 | QĐ4 | Trả đúng hạn | Trả ngày 20/12 | Phạt 0, còn lại 10.000.000 | Đạt | Cao |
| TC-U-07 | QĐ4, C04 | Trả trễ, bật phạt | Trả ngày 23/12 | Phạt 330.000, còn lại 10.330.000 | Đạt | Cao |
| TC-U-08 | QĐ4, QĐ6 | Trả trễ, tắt phạt | Trả ngày 23/12, tắt phạt | Phạt 0, còn lại 10.000.000 | Đạt | Cao |
| TC-U-09 | C04 | Đã cọc đủ | Cọc bằng tổng hóa đơn, trả trễ | Phạt 330.000, còn lại 330.000 | Đạt | TB |
| TC-U-10 | C04 | Làm tròn đến đồng | Phạt lẻ 10.000,49 và 10.000,50 | 10.000 và 10.001 | Đạt | TB |
| TC-U-11 | F05 | Gộp doanh thu theo ngày | Nhiều hóa đơn, có ngày trùng | Sắp theo ngày, tổng và tỉ lệ đúng | Đạt | Cao |
| TC-U-12 | C07 | Doanh thu bằng 0 | Tháng trống; hóa đơn 0 đồng | Tỉ lệ 0, không lỗi chia cho 0 | Đạt | TB |
| TC-U-13 | F02 | Chuẩn hóa dữ liệu | Tên có khoảng trắng hai đầu | Khoảng trắng bị cắt | Đạt | TB |
| TC-U-14 | F02 | Từ chối dữ liệu sai | 13 bộ: tên trống, tên 101 ký tự, điện thoại có chữ hoặc 9 số, 30/02, 0 bàn, 1,5 bàn, không phải số, dự trữ âm, cọc âm, không có món, món trùng, dịch vụ số lượng 0 | Từ chối cả 13 | Đạt | Cao |
| TC-U-15 | F02 | Nhận giá trị biên | 1 bàn; tên 100 ký tự; số +84; cọc 0 | Nhận cả 4 | Đạt | TB |
| TC-U-16 | F04 | Tiền lớn không mất chính xác | Đơn giá, số món, số bàn lớn nhất | Tổng nằm trong số nguyên an toàn | Đạt | Cao |
| TC-U-17 | QĐ6 | Tỷ lệ phạt | -0,01; 0; 1,25; 100; 100,01; 1,005 | Từ chối, nhận, nhận, nhận, từ chối, từ chối | Đạt | TB |
| TC-U-18 | F05 | Tháng báo cáo | 0, 1, 12, 13 | Từ chối, nhận, nhận, từ chối | Đạt | TB |
| TC-U-19 | F01 | Sức chứa sảnh | 0 và 1 bàn | Từ chối, nhận | Đạt | TB |
| TC-U-20 | NFR-04 | Độ dài mật khẩu mới | 7 và 8 ký tự | Từ chối, nhận | Đạt | TB |
| TC-U-21 | F06 | Kiểm tra giờ ca | Giờ sai, ca rỗng hoặc qua ngày | Từ chối | Đạt | Cao |
| TC-U-22 | QĐ2 | Biên giờ ca | Ca liền nhau, giao một phút, lồng nhau, dữ liệu cũ không rõ giờ | Chỉ ca liền nhau được coi là không giao | Đạt | Cao |
| TC-U-23 | F04 | Bản xem trước khớp ngày đang chọn | Đổi ngày, quay lại ngày cũ, xóa ngày; kết quả của ngày trước về muộn | Nút lưu khóa cho đến khi tải xong bản xem trước của đúng ngày | Đạt | Cao |

## 2. Đăng nhập

Điều kiện trước: CSDL đã nạp dữ liệu ban đầu, có ba tài khoản mẫu.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-A-01 | CR-01 | Đúng vai trò | Đăng nhập lần lượt ba tài khoản | Mỗi tài khoản nhận đúng vai trò | Đạt | Cao |
| TC-A-02 | NFR-04 | Không lộ tên tài khoản | Sai mật khẩu; tên không tồn tại | Cùng một thông báo | Đạt | TB |
| TC-A-03 | NFR-04 | Chống dò mật khẩu | Sai 5 lần, nhập đúng, chờ 1 phút, nhập đúng | Bị khóa, sau đó vào được | Đạt | Cao |
| TC-A-04 | NFR-04 | Tài khoản ngừng hoạt động | Đăng nhập tài khoản đã khóa | Từ chối | Đạt | Cao |
| TC-A-05 | NFR-04 | Đăng xuất | Đăng xuất rồi gọi chức năng | Phiên bị xóa | Đạt | Cao |
| TC-A-06 | NFR-04 | Đổi mật khẩu | Sai mật khẩu cũ; đúng mật khẩu cũ | Từ chối; mật khẩu mới có hiệu lực ngay | Đạt | Cao |
| TC-A-07 | NFR-04 | Mật khẩu khởi tạo | Nạp dữ liệu với mật khẩu trùng nhau; với mật khẩu 4 ký tự | Từ chối cả hai | Đạt | Cao |
| TC-A-08 | NFR-04 | Mật khẩu riêng từng tài khoản | Đăng nhập `quanly` bằng mật khẩu của `tiepnhan`, rồi bằng mật khẩu đúng | Từ chối, nhận | Đạt | Cao |

## 3. F01 Quản lý sảnh

Điều kiện trước: đã đăng nhập vai trò tiếp nhận; có 8 sảnh mẫu.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-F01-01 | BM1, QĐ1 | Danh sách sảnh | Mở danh sách | 8 sảnh; Hoàng Gia loại E, tối thiểu 1.600.000, 80 bàn | Đạt | TB |
| TC-F01-02 | F01 | Thêm, sửa, xóa | Thêm Thiên Nga loại B, sửa thành 18 bàn, xóa | Lưu đúng; sảnh chưa dùng bị xóa hẳn | Đạt | Cao |
| TC-F01-03 | C01 | Trùng tên | Thêm sảnh Hướng Dương | Từ chối, nêu tên bị trùng | Đạt | TB |
| TC-F01-04 | C01 | Xóa sảnh đã có tiệc | Đặt tiệc ở Cẩm Tú rồi xóa sảnh | Sảnh ngừng dùng, phiếu cũ vẫn xem được | Đạt | Cao |

## 4. F02 Nhận đặt tiệc

Điều kiện trước: đã đăng nhập vai trò tiếp nhận; hôm nay là 10/12/2026. Phiếu chuẩn: sảnh Hướng Dương (loại A, 20 bàn), ca Trưa, 20/12/2026, 10 bàn, giá bàn 1.000.000 đồng, cọc 1.000.000 đồng.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-F02-01 | BM2 | Lưu phiếu | Phiếu chuẩn thêm 2 dịch vụ và ghi chú | Đọc lại đúng mọi trường, kể cả giá lúc đặt | Đạt | Cao |
| TC-F02-02 | QĐ2 | Trùng lịch | Lưu hai phiếu cùng sảnh, ngày, ca | Phiếu thứ hai bị từ chối | Đạt | Cao |
| TC-F02-03 | QĐ2 | Không chặn nhầm | Đổi riêng ca, ngày, sảnh | Cả ba đều lưu được | Đạt | Cao |
| TC-F02-04 | F02 | Ngày tổ chức | 09/12, 10/12, 11/12 | Từ chối, nhận, nhận | Đạt | Cao |
| TC-F02-05 | C03 | Sức chứa | 17+2, 18+2, 19+2 bàn | Nhận, nhận, từ chối | Đạt | Cao |
| TC-F02-06 | QĐ1 | Giá bàn tối thiểu | 999.999; 1.000.000; 1.000.001 | Từ chối, nhận, nhận | Đạt | Cao |
| TC-F02-07 | C03 | Tiền cọc | 0; 10.000.000; 10.000.001 | Nhận, nhận, từ chối | Đạt | Cao |
| TC-F02-08 | F02 | Danh mục ngừng dùng | Món, dịch vụ, ca, sảnh không còn dùng | Từ chối từng trường hợp | Đạt | Cao |
| TC-F02-09 | F02 | Tra sảnh trống | Tra, lưu phiếu, tra lại | Còn trống, rồi đã đặt | Đạt | TB |
| TC-F02-10 | NFR-06 | Hai máy cùng lưu | 10 lượt, mỗi lượt hai máy gửi cùng một suất | Mỗi lượt đúng một phiếu được lưu | Đạt | Cao |
| TC-F02-11 | QĐ2 | Đổi giờ sau khi đặt | Dời ca Trưa và thêm ca khác giao với giờ cũ | Lịch và thao tác lưu đều chặn, ngày khác vẫn trống | Đạt | Cao |
| TC-F02-12 | NFR-06 | Hai máy chọn hai mã ca giao giờ | Gửi đồng thời hai phiếu cùng sảnh, ngày | Chỉ một phiếu được lưu | Đạt | Cao |
| TC-F02-13 | BM2 | Dịch vụ đổi giá | Đổi 500.000 thành 900.000 đồng trước khi lưu | Từ chối lần đầu, sau xác nhận tổng là 11.800.000 đồng | Đạt | Cao |
| TC-F02-14 | BM2 | Hai giá thay đổi, tổng không đổi | Tăng giá món và giảm giá dịch vụ tương ứng | Phải kiểm tra lại phiếu | Đạt | Cao |

## 5. F03 Tra cứu tiệc

Điều kiện trước: có hai tiệc, ngày 20/12 ca Trưa và 25/12 ca Tối.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-F03-01 | F03 | Tìm theo từ khóa | Tên chú rể, cô dâu, chữ hoa, một phần số điện thoại, trống, không có, ký tự % | 1, 1, 1, 1, 2, 0, 0 dòng | Đạt | Cao |
| TC-F03-02 | F03 | Lọc kết hợp | Khoảng ngày, sảnh, ca | Đúng số dòng, gồm cả hai ngày đầu và cuối | Đạt | TB |
| TC-F03-03 | F03 | Khoảng ngày ngược | Từ ngày sau đến ngày | Báo lỗi | Đạt | TB |
| TC-F03-04 | BM3 | Đủ cột BM3 | Tìm không điều kiện | Đủ cột, tiệc mới nhất đứng trước | Đạt | TB |
| TC-F03-05 | F03 | Phiếu không tồn tại | Mở mã phiếu lạ | Báo không tìm thấy | Đạt | TB |

## 6. F04 Lập hóa đơn

Điều kiện trước: có phiếu ngày 20/12/2026 trị giá 11.000.000 đồng, cọc 1.000.000 đồng; hôm nay là 15/01/2027; phạt 1%/ngày.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-F04-01 | BM4 | Đúng hạn | Trả ngày 20/12: xem trước rồi lưu | Hóa đơn lưu khớp bản xem trước, phạt 0 | Đạt | Cao |
| TC-F04-02 | QĐ4 | Trễ 3 ngày | Trả ngày 23/12 | Phạt 330.000, còn lại 10.330.000 | Đạt | Cao |
| TC-F04-03 | QĐ6 | Tắt phạt | Tắt phạt, trả ngày 23/12 | Phạt 0 | Đạt | Cao |
| TC-F04-04 | QĐ4 | Giá lúc đặt | Đổi giá dịch vụ từ 500.000 thành 900.000 rồi lập hóa đơn | Tiền dịch vụ vẫn 1.000.000 | Đạt | Cao |
| TC-F04-05 | F04 | Một tiệc một hóa đơn | Hai máy lưu cùng lúc, rồi lưu lần nữa | Chỉ một hóa đơn | Đạt | Cao |
| TC-F04-06 | F04 | Ngày thanh toán | 09/12, 10/12, 15/01, 16/01 | Từ chối, nhận, nhận, từ chối | Đạt | Cao |
| TC-F04-07 | F04 | Lọc tiệc chưa trả | Một tiệc đã trả, một tiệc chưa | Chỉ hiện tiệc chưa trả | Đạt | TB |
| TC-F04-08 | QĐ4, QĐ6 | Quy định đổi sau khi xem trước | Xem trước với 1%, đổi thành 2%, lưu; xem trước lại rồi lưu | Lần đầu bị từ chối, chưa có hóa đơn; lần sau lưu đúng tiền phạt mới | Đạt | Cao |

## 7. F05 Báo cáo tháng

Điều kiện trước: đã đăng nhập vai trò quản lý; mỗi tiệc trị giá 11.000.000 đồng.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-F05-01 | BM5, C06 | Gộp theo ngày thanh toán | Trả ngày 20/12, 23/12 (hai tiệc, trễ), 01/01 | Tháng 12: 33.000.000, tỉ lệ 33,33% và 66,67%, không gồm phạt | Đạt | Cao |
| TC-F05-02 | C07 | Tháng trống | Tháng 6/2026 | Tổng 0, không có dòng | Đạt | TB |
| TC-F05-03 | F05 | Lập lại báo cáo | Lập hai lần cùng tháng | Chỉ lưu một bản | Đạt | TB |

## 8. F06 Thay đổi quy định

Điều kiện trước: đã đăng nhập vai trò quản lý.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-F06-01 | QĐ6, C08 | Đổi giá tối thiểu | Loại A lên 1.050.000, đặt bàn giá 1.000.000 | Phiếu mới bị từ chối, phiếu cũ giữ giá | Đạt | Cao |
| TC-F06-02 | QĐ6, C08 | Đổi tỷ lệ phạt | Lập hóa đơn, đổi thành 2,5%, lập hóa đơn khác | Hóa đơn cũ không đổi, hóa đơn mới tính 2,5% | Đạt | Cao |
| TC-F06-03 | QĐ6 | Thêm và xóa danh mục | Thêm ca, món, dịch vụ, loại sảnh rồi xóa | Thêm được; chưa dùng thì xóa hẳn | Đạt | TB |
| TC-F06-04 | C01 | Xóa món đã dùng | Xóa món có trong phiếu | Ngừng dùng, phiếu cũ giữ tên và giá | Đạt | Cao |
| TC-F06-05 | QĐ6 | Thêm lại món đã ngừng dùng | Xóa rồi thêm cùng tên | Món dùng lại được, không bị trùng dòng | Đạt | TB |
| TC-F06-06 | QĐ6 | Ràng buộc trong CSDL | Ghi thẳng tỷ lệ phạt 101, sảnh 0 bàn | CSDL từ chối | Đạt | TB |
| TC-F06-07 | QĐ2 | Quản lý ca giao giờ | Thêm, sửa, dùng lại ca | Từ chối giao giờ, nhận ca nối tiếp | Đạt | Cao |
| TC-F06-08 | QĐ2 | Hai quản lý cùng tạo ca | Tạo hai ca mới giao giờ | Chỉ lưu một ca | Đạt | Cao |
| TC-F06-09 | C08 | Đổi tên sau khi đặt | Đổi tên sảnh, ca, món và dịch vụ rồi lập hóa đơn | Tra cứu, phiếu và hóa đơn giữ thông tin cũ | Đạt | Cao |
| TC-F06-10 | QĐ6, C01 | Ngừng loại sảnh còn dùng | Xóa loại còn sảnh; chuyển sảnh sang loại B rồi xóa lại | Từ chối, sau đó nhận; phiếu cũ giữ tên loại lúc đặt | Đạt | Cao |
| TC-F06-11 | QĐ1, QĐ6 | Sảnh thuộc loại đã ngừng | Ngừng loại A thẳng trong CSDL rồi đặt tiệc, tra sảnh trống | Từ chối đặt; sảnh không có trong danh sách | Đạt | Cao |
| TC-F06-12 | QĐ6, C08 | Đổi giờ ca | Đổi giờ ca Trưa thành 11:00 - 15:00 sau khi có phiếu | Phiếu cũ giữ giờ cũ, phiếu mới dùng giờ mới | Đạt | Cao |

## 9. Script thiết kế CSDL

Điều kiện trước: chạy [`Database_ERD.sql`](../03-thiet-ke/Database_ERD.sql) trong một schema trống; có một sảnh loại A, 20 bàn.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-D-01 | QĐ4, C04 | Script và ứng dụng tính giống nhau | Hóa đơn 11.000.000, cọc 1.000.000, trễ 3 ngày | Cả hai: phạt 330.000, còn lại 10.330.000 | Đạt | Cao |
| TC-D-02 | QĐ1, QĐ2 | Ràng buộc của script | 19+2 bàn; giá bàn 999.999; trùng sảnh, ngày, ca | Từ chối cả ba | Đạt | TB |
| TC-D-03 | QĐ4 | Giá dịch vụ lúc đặt | Đổi giá thành 900.000 rồi ghi chi tiết hóa đơn | Đơn giá vẫn 500.000 | Đạt | TB |

## 10. Bảo mật

Điều kiện trước: gọi thẳng tầng xử lý nghiệp vụ, bỏ qua giao diện.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-S-01 | NFR-04 | Chưa đăng nhập | Gọi mọi kênh | Từ chối tất cả | Đạt | Cao |
| TC-S-02 | NFR-04 | Ma trận quyền | Mỗi vai trò gọi từng kênh | Sai vai trò thì từ chối | Đạt | Cao |
| TC-S-03 | NFR-04 | Tên kênh lạ | Kênh không có; tên thuộc tính có sẵn của object | Từ chối | Đạt | TB |
| TC-S-04 | NFR-04 | SQL injection | Chuỗi tấn công trong tên và từ khóa | Lưu và tìm như chữ thường | Đạt | Cao |
| TC-S-05 | NFR-04 | Lưu mật khẩu | Đọc bảng tài khoản | Đã băm, mỗi tài khoản một salt | Đạt | Cao |
| TC-S-06 | NFR-04 | Giao diện bị sửa | Gửi kèm giá và người lập | Bị bỏ qua | Đạt | Cao |

## 11. Hiệu năng và phục hồi

Điều kiện trước: 10.000 tiệc, 5.000 hóa đơn.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-P-01 | NFR-01 | Tra cứu | 40 lần với từ khóa khác nhau | p95 dưới 1 giây | Đạt | TB |
| TC-P-02 | NFR-02 | Báo cáo tháng | 20 lần | p95 dưới 3 giây | Đạt | TB |
| TC-P-03 | NFR-03 | Tải đồng thời | 10 máy, mỗi máy 50 yêu cầu trộn, 5 yêu cầu một lúc | Không lỗi hệ thống, đúng 10 yêu cầu trùng bị từ chối | Đạt | Cao |
| TC-R-01 | NFR-08 | Máy chủ cắt kết nối | Ngắt mọi kết nối rồi thao tác hai lần | Báo mất kết nối, lần sau hoạt động lại | Đạt | Cao |
| TC-R-02 | NFR-08 | Không có máy chủ | Đăng nhập khi máy chủ tắt | Báo mất kết nối trong 6 giây | Đạt | TB |
| TC-R-03 | NFR-07 | Lỗi giữa chừng | Tạo lỗi ở bước ghi dịch vụ | Không có phiếu nào được lưu | Đạt | Cao |

## 12. Giao diện

Điều kiện trước: ứng dụng đã build; CSDL có dữ liệu mẫu.

| Mã | Yêu cầu | Mục tiêu | Dữ liệu và các bước | Kết quả mong đợi | Kết quả | Ưu tiên |
| --- | --- | --- | --- | --- | --- | --- |
| TC-E-01 | NFR-05, NFR-10 | Cấu hình lần đầu | Nhập sai cổng, nhập đúng, đóng và mở lại | Báo lỗi, vào được, không hỏi lại; file cấu hình đã mã hóa | Đạt | Cao |
| TC-E-02 | CR-01 | Menu theo vai trò | Đăng nhập sai rồi đúng bằng tài khoản tiếp nhận | Báo lỗi; không thấy báo cáo và quy định | Đạt | Cao |
| TC-E-03 | F01, F02 | Luồng tiếp nhận | Thêm sảnh, đặt tiệc 20 bàn, đặt lại cùng suất | Tổng 24.100.000; sảnh bị khóa vì đã đặt | Đạt | Cao |
| TC-E-04 | F03, F04 | Luồng thanh toán | Tìm tiệc, lập hóa đơn trễ 4 ngày, lưu PDF | Phạt đúng 4%; file PDF hợp lệ | Đạt | Cao |
| TC-E-05 | F05, F06 | Luồng quản lý | Đổi tỷ lệ phạt, thêm ca, lập báo cáo, xuất CSV | Lưu được; CSV đúng định dạng, ngày dạng năm-tháng-ngày | Đạt | Cao |
| TC-E-06 | NFR-04 | Cô lập giao diện | Kiểm tra quyền của trang, mở cửa sổ ngoài | Không có Node, không mở được | Đạt | Cao |
| TC-E-07 | F02 | Đổi giá khi đang lập phiếu | Đổi giá MC trước khi lưu | Cập nhật tổng, giữ số lượng và ghi chú, chỉ lưu sau xác nhận lại | Đạt | Cao |
| TC-E-08 | F05 | Lập lại cùng kỳ | Thêm hóa đơn khi đang xem báo cáo rồi bấm lập lại | Màn hình và CSV cùng tăng đúng số tiền | Đạt | Cao |
