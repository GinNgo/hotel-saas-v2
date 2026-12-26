# Cập nhật hồ sơ nộp ngày 26/12

## Bằng chứng bản triển khai

[Ảnh giao diện mới](giao-dien-moi.html) · [23 bước trên bản cuối](ban-giao-ed4342b0.json) · [Bằng chứng triển khai](trien-khai.json)

> Nhóm rút gọn biểu mẫu đặt phòng, nhận phòng và thu ngân. Hộp trả phòng hiển thị một số tiền cần thu và yêu cầu xác nhận phương thức khi còn dư nợ. Trên máy kiểm thử, 1.897 ca .NET và 1.555 ca Angular đạt. Một ca âm thanh bị bỏ qua trong lượt chung đã đạt khi chạy riêng. Trên máy chủ thử nghiệm, ba bài kiểm tra công khai đạt. Kịch bản 23 bước của nhân viên dùng dữ liệu mô phỏng. Việc đối soát giao dịch thực tế vẫn cần xác nhận.

Ba tệp Word và ba PDF ngày 25/12 đã qua kiểm tra cấu trúc sơ bộ. Cần duyệt lại nội dung và dàn trang sau khi xuất bản cuối.

## Đoạn đề xuất sau khi sửa

> Ngày 26/12/2026, nhóm chạy lại kịch bản bàn giao giữa lễ tân, thu ngân và buồng phòng bằng Chromium trên máy kiểm thử. Bản dựng Angular dùng cấu hình production với API và SignalR mô phỏng. Cả 23 bước đều đạt. Ở bước REC-07, cảnh báo hồ sơ khách xuất hiện tại dòng đặt phòng và hộp thoại nhận phòng. Lượt đối chứng lúc 00:07 có 22 bước và chưa kiểm tra REC-07. Một lượt sau đó đã dừng khi chụp ảnh REC-07 quá 5 giây. Lượt chạy lại trên cùng bản dựng đã đạt. Kết quả này chỉ phản ánh hành vi giao diện với dữ liệu thử. Nhóm còn phải đối chiếu trên staging với API và quyền truy cập thực tế.

> Qua bốn phiên đăng nhập mô phỏng, người được cấp quyền tại cơ sở chính đều vào MAIN khi đổi thứ tự danh sách. Người chỉ được cấp quyền Quận 3 vào đúng Quận 3. Việc có quyền tại hai chi nhánh không tự cấp quyền xem toàn chuỗi.

[Kết quả từng lượt và giới hạn](ket-qua.md) · [23 bước](ban-giao-production.json) · [18 mốc quan sát chi nhánh](chi-nhanh.json)

> Khi mở hai thẻ dùng chung phiên, nhóm phát hiện thẻ đang hiển thị Quận 1 có thể gửi yêu cầu đọc danh sách cơ sở theo Quận 3 sau khi thẻ khác chuyển cơ sở. Chưa ghi nhận trường hợp ghi sai giao dịch. Sau khi sửa và chạy lại trên Chrome với API mô phỏng, thẻ cũ hiển thị cảnh báo, chặn thao tác và chỉ tiếp tục sau khi tải lại. Trong kịch bản bàn giao, một lượt quá hạn ở bước chọn tiền mặt, lượt chạy lại đạt 23 bước. Trong hai lượt thử đơn đang nhập trên máy ở 390 và 1.366 px, tên khách không chuyển sang cơ sở mới và không phát sinh yêu cầu tạo đơn. Cần đối chiếu trên staging với phân quyền thực tế.

[Xem kết quả hai thẻ và từng bước bàn giao](kiem-tra-hai-the.json)

### Đối chiếu tám vấn đề sau khi sửa

- **D01–D02** còn chờ thử lại hết hạn giữ phòng và tồn phòng với đồng hồ máy chủ.
- **D03–D04** chưa đo lại tải. Giữ nguyên số liệu, cấu hình, ngày đo và kết luận cũ.
- **D05** đã kiểm tra hiển thị bằng Chromium và kiểm tra truy vấn hồ sơ ở backend. Chưa xác nhận trọn luồng với API staging.
- **D06** đã kiểm tra bộ lọc tìm theo giờ giữ lựa chọn qua các lần cập nhật. Chưa xác nhận giá và thời gian tới bước giữ phòng trên staging.
- **D07–D08** đã kiểm tra khóa QR vượt công nợ và xóa bảng kê cũ khi đổi mã. Chưa có bằng chứng thu tiền trùng. Cần kiểm tra trên bản triển khai với hai đơn khác nhau và phản hồi đến chậm.

[Quy trình](README.md) · [Mục 35](../../reports/2026-12-25/35-Kiem-thu.md) · [Mục 37](../../reports/2026-12-25/37-Thuc-nghiem.md) · [Mục 39](../../reports/2026-12-25/39-Minh-chung.md) · [Mục 55](../../reports/2026-12-25/55-Bao-cao-cuoi.md)

## Lượt đối chứng lúc 00:07

> Lúc 00:07 ngày 26/12/2026, nhóm chạy một kịch bản Chromium trên giao diện của bản f2cfb1cb với API và thông báo thời gian thực mô phỏng. Cả 22 bước trong kịch bản bàn giao từ lễ tân qua thu ngân đến buồng phòng đều hoàn tất. Lượt chạy không bao gồm REC-07 và chưa xác nhận kết quả với máy chủ triển khai.

[Bằng chứng tối giản](ban-giao.json). Đây là một kịch bản. Giữ số liệu lịch sử 28/29 ở lượt cũ. Không cộng 22 bước vào mẫu số này. Không ghi 73/73 hoặc 175/175 đạt khi chỉ đối chiếu danh mục.

| Hồ sơ | Cần đối chiếu | Điều kiện cập nhật |
|---|---|---|
| 29, 31–33 và 33A | Mã nguồn, phân quyền chi nhánh, thời hạn giữ phòng, luồng thu tiền, số thứ tự UC | Mô tả theo bản thực sự dùng demo. Cơ sở chính đã qua thử nghiệm cục bộ và còn chờ xác nhận trên staging. |
| 34, 35, 35A, 35B và 36 | Build, CI, ca tự động, phiên bản máy thử và triển khai | Ghi riêng lượt chạy, tổng, đạt, lỗi, bỏ qua và nguyên nhân. Không sửa ngược số của lần chạy cũ. |
| 37 | REC-07, KH03, nhắc cọc, ngày giờ, lịch lọc, giao diện thu ngân | Chỉ thay trạng thái khi chạy đúng tình huống, kèm thời gian và môi trường. Không suy diễn kết quả người dùng từ mô phỏng. |
| 38, 39 | Tham khảo, đường dẫn, ảnh, đầu ra và giới hạn | Kiểm tra quyền mở. Che giấy tờ, dữ liệu khách, mã khóa và mã tra cứu. |
| 55 | Bản Word và PDF | Đối chiếu mục lục, hình, số trang, trích dẫn, kết luận và tên file sau xuất. Giữ các chỉnh sửa người dùng đang làm. |

## Tám vấn đề đã ghi ở mục 35

Trạng thái dưới đây là trích dẫn mốc cũ, cần thử lại trên bản mới.

| Mã | Hiện tượng | Trạng thái cũ | Việc | Kiểm tra lại |
|---|---|---|---|---|
| D01 | UC-54: lượt giữ phòng hết hạn vẫn tính vào công suất gợi ý giá; 4/5 phòng (80%), giá 1.150.000 đồng thay vì 3/5 (60%), giá 1.000.000 đồng. | Đã sửa mã, chờ thử lại Staging | T18 | Lượt hết hạn không chặn tồn và không làm tăng giá; đối chiếu đơn xác nhận, còn hạn, hết hạn và đã hủy. |
| D02 | UC-28, UC-48: API chuyển đơn giữ sang Expired, tồn tăng 1/2 lên 2/2 nhưng giao diện chủ cơ sở vẫn mời nhận phòng. Chưa xác nhận có nhận phòng sai. | Đã sửa mã, chờ thử lại Staging | T14 | Thống nhất trạng thái trước, đúng và sau hạn trên trang khách, chủ cơ sở, lễ tân. |
| D03 | API danh mục tỉnh p99 đạt 446,82 ms ở 100 VUs, vượt 400 ms; tỷ lệ 429 cao. | Mở – chờ đo lại | T20 | Đo trên Linux/CI, giữ cấu hình tương đương; tách thời gian phản hồi và mã HTTP. |
| D04 | Độ trễ Negotiate và Join Group của SignalR vượt ngưỡng ở 50 và 100 VUs. | Mở – chờ đo lại | T20 | Kiểm tra cả độ trễ và cách ly thông báo theo chi nhánh. |
| D05 (REC-07) | Cảnh báo khách đã đánh dấu trong CRM không xuất hiện tại danh sách đặt phòng và bước nhận phòng; chỉ thấy cảnh báo thu cọc. | Mở | T05 | Hiển thị cảnh báo đúng khách kể cả khi có nhắc thu cọc; thử đổi khách và chi nhánh. |
| D06 | Hai lần tìm phòng theo giờ dùng sai ngày/giờ so với lựa chọn của khách. | Mở | T12 | Đối chiếu lịch đã chọn với tham số tìm kiếm, kết quả phòng trống. |
| D07 | Đơn đã tất toán vẫn chuẩn bị yêu cầu tạo VietQR 650.000 đồng. Yêu cầu bị chặn trước khi gửi; chưa có căn cứ kết luận tạo QR hoặc thu trùng. | Mở | T08 | Không tạo VietQR khi dư nợ bằng 0; kiểm tra số tiền không vượt khoản còn phải thu. |
| D08 | Đổi mã đơn tại màn hình thu ngân nhưng bảng kê cũ còn hiển thị đến khi nhấn Enter. | Mở | T08 | Cập nhật đúng bảng kê theo mã mới; khóa thao tác thu/in khi chưa tải đúng dữ liệu. |

## Mười lăm mục đã có bản sửa trong lịch sử

Đã kiểm tra commit `6565019d` là tổ tiên của `f2cfb1cb`. Thử lại từng mục trước khi kết luận trên bản dùng demo.

| Mã | Phạm vi | Commit trước | Việc |
|---|---|---|---|
| R02 | Đối soát từng két | `2e5729df89` | T11 |
| R01 | Xuất báo cáo theo hạng phòng | `e815e55c80` | T16 |
| D01 | Giá đề xuất sau khi hết hạn giữ | `d9662d1ef0` | T18 |
| E45 | Đổi lịch và tra cứu đơn cũ | `a489a1e7e4` | T14 |
| A03 | Duyệt công bố cơ sở | `2bfddde5d8` | T03 |
| A12 | Tạo cơ sở khi đang chọn chi nhánh | `2bfddde5d8` | T03 |
| D02 | Nhận phòng khi hết hạn giữ | `d9662d1ef0` | T14 |
| K75 | Công suất và RevPAR | `e815e55c80` | T16 |
| C67 | Tách người duyệt và người chi | `144c226f6b` | T11 |
| C51 | Gửi lại yêu cầu hủy | `144c226f6b` | T11 |
| S10 | Giữ thời hạn đăng nhập | `7b8911eb1d` | T01 |
| G41 | Giới hạn gợi ý GPS | `d9662d1ef0` | T13 |
| T20 | Mã hạng phòng | `4d09db99fd` | T18 |
| H69 | Tải hóa đơn | `e815e55c80` | T16 |
| Q05 | Phiên trình duyệt | `6565019ddd` | T19 |

## Mẫu dòng ghi sau mỗi lần thử

| Giờ Việt Nam | Bản và môi trường | Mã việc, ca | Vai trò, nơi làm việc | Mong đợi | Thực tế | Kết quả | Ảnh hoặc log đã che dữ liệu |
|---|---|---|---|---|---|---|---|
| 00:07 ngày 26/12 | f2cfb1cb, Chromium, API mô phỏng | T00, bàn giao cơ bản | Lễ tân, thu ngân, buồng phòng | Hoàn tất luồng theo bộ thử | 22 bước hoàn tất | Đạt trong phạm vi trên | [Kết quả](ban-giao.json) |
