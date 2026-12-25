# Kết quả rà soát ngày 26/12/2026

[Theo dõi từng việc](index.html) · [Quy trình](README.md) · [Từng giao diện](giao-dien.md) · [Đối chiếu hồ sơ](bao-cao.md) · [Số liệu từ nhật ký](kiem-thu.json)

## Bản chạy ngày 26/12/2026

**Đã triển khai thành công lên [LuxeStay](https://luxustay.duckdns.org/auth/login?portal=admin) lúc 06:57 ngày 26/12/2026.** Ba tệp JavaScript của ứng dụng, đặt phòng và thu ngân trên staging khớp SHA-256 với bản dựng đã thử. Hai đường dẫn kiểm tra sức khỏe trả 200. Máy chủ chặn /metrics và /swagger công khai với mã 403.

[Ảnh giao diện mới](giao-dien-moi.html) · [23 bước trên bản cuối](ban-giao-ed4342b0.json) · [Bằng chứng triển khai](trien-khai.json)

Mã ứng dụng `ed4342b0` trên nhánh `feature/578-uat-2612` được tạo từ `f2cfb1cb`. Bản `2dfaad01` chỉ điều chỉnh cách kiểm tra VietQR khi triển khai. Các giờ bên dưới dùng giờ Việt Nam. Trường timeUtc trong JSON dùng UTC.

| Phạm vi | Kết quả | Điều đã kiểm tra |
|---|---|---|
| .NET trên máy | 1.897 đạt, 0 lỗi, 1 bỏ qua | 4 Domain, 1.602 Application, 291 WebApi. Ca âm thanh bị bỏ qua đã đạt trong lượt riêng với Chromium và PostgreSQL thử. |
| Angular trên máy | 1.555 đạt trong 113 tệp | Đã dựng bản production. |
| Bàn giao trên máy | 23/23 bước | Chromium dùng API và SignalR mô phỏng. Lễ tân → thu ngân → trả phòng → buồng phòng. |
| Giao diện | 375, 390 và 1.366 px | Mẫu nhận phòng, trả phòng và thu ngân vừa chiều ngang. Đổi phụ thu buộc chọn lại phương thức. Đã kiểm tra cảnh báo giữa hai thẻ và tải lại vào CN-Q3. |
| Staging | 3/3 bài công khai | Danh sách 34 tỉnh thành, tìm phòng, mở chi tiết, trang trả về và từ chối webhook không hợp lệ. Chưa thử giao dịch tiền thật. |
| VietQR | HTTP 200 và 404 | Cấu hình cơ sở trả đường dẫn ảnh QR. Mã đơn không tồn tại bị từ chối. Bước kiểm tra cũ dùng mã giả nên [lượt đầu](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51866010817) báo lỗi sau khi cập nhật. [Lượt tiếp theo](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51866865832) thử theo cơ sở, không tạo đơn. |

Chưa có kết quả toàn bộ luồng nhân viên trên staging. Giữ các tiêu chí đánh giá theo vai trò, đối soát tiền và kiểm tra đồng thời ở trạng thái mở.

## Lịch sử thử trước khi chốt bản

| Lượt | Kết quả | Phạm vi |
|---|---|---|
| .NET toàn bộ, bản đang sửa | 1.894 đạt, 1 bỏ qua, 0 lỗi | 4 Domain, 1.599 Application và 291 WebApi đạt. Bỏ qua ca trao đổi âm thanh hỗ trợ trong Chromium. Có thay đổi mã sau lượt này. |
| Hỗ trợ qua âm thanh, chạy riêng | 1 đạt | Ca bị bỏ qua ở lượt toàn bộ đã chạy riêng bằng Chromium, API thử và PostgreSQL cục bộ với bản Angular production. |
| .NET chọn lọc ở lượt trước | 230 đạt, 0 lỗi | 28 WebApi và 202 Application. Chạy theo nhóm liên quan, có kiểm tra từ chối thu thẻ tại quầy. |
| Angular sau khi sửa xử lý hai thẻ | 1.555 đạt trong 113 tệp | Gồm giao diện đặt phòng, thu ngân, chi nhánh và tìm phòng. Bản dựng production hoàn tất. |
| [Bàn giao ban đầu](ban-giao.json) | 22 bước đạt | Một kịch bản, chưa có REC-07. |
| [Bàn giao sau sửa](ban-giao-sau-sua.json) và [bản dựng production](ban-giao-production.json) | 23 bước đạt mỗi lượt thành công | Một kịch bản chạy lại, có REC-07. Chromium với API và SignalR mô phỏng. |
| [Đổi chi nhánh](chi-nhanh.json) | 4 phiên và 18 mốc quan sát | Chrome, dữ liệu giả, kiểm tra cả 390 px. |
| T01 · [Đăng nhập quản trị](https://luxustay.duckdns.org/auth/login?portal=admin) | 390 và 1.366 px | Staging lúc 01:08. Trang trả HTTP 200, không tràn ngang. Phím Tab chuyển từ tài khoản sang mật khẩu. Trên máy tính, mở đường dẫn quản lý cơ sở khi chưa đăng nhập dẫn về trang đăng nhập. Tệp chính trên staging là `main-CL2RTSWH.js`, khác với bản sửa cục bộ `main-7FPWR7PK.js`. |
| T02 · [Hai thẻ trình duyệt](kiem-tra-hai-the.json) | Đã tái hiện và thử lại trên máy | Thẻ đang ở MAIN gửi GET /api/properties với mã CN-Q3 sau khi thẻ thứ hai chuyển cơ sở. Bản sửa khóa thẻ cũ và yêu cầu tải lại. Không ghi nhận giao dịch sai chi nhánh. |
| T03 · Doanh thu và chọn cơ sở | 320, 360, 390, 768, 1.024 và 1.366 px | Không tràn ngang với dữ liệu thử. Số tiền 4.200.000 ₫ hiển thị trên cùng dòng ở 390 px. Escape đóng hộp chọn cơ sở ở 390, 768 và 1.366 px. |
| [Bàn giao sau thay đổi phiên](kiem-tra-hai-the.json) | Lần chạy lại đạt 23/23 bước | Lượt trước đạt 9 bước, quá hạn khi bấm Tiền mặt ở CS-03 sau 15 giây và 13 bước bị chặn. Chưa xác định nguyên nhân quá hạn. |
| Bảng theo dõi | 375 và 1.440 px | Đã mở 306 dòng thuộc 5 nhóm, thử lọc, lưu, tải lại, xuất và nhập tiến độ. |

Hai lượt trước gặp ngưỡng chờ 5 giây ở kiểm thử đặt phòng theo giờ và thao tác chụp ảnh REC-07. Lượt bàn giao đó dừng sau 5 bước đạt, 1 bước lỗi và 17 bước chưa chạy. Chạy lại theo cùng tiêu chí đã đạt. Giữ các lượt riêng để theo dõi độ ổn định.

Các lượt chạy có ca trùng nhau. Không cộng gộp. Danh mục 73 ca nghiệp vụ và 175 tiêu chí trong mục 35A dùng để lập kế hoạch. Các tiêu chí chưa thực hiện giữ nguyên trạng thái chờ.

## T02 · Kiểm tra đổi chi nhánh giữa hai thẻ

1. Trên máy thử, bật Ghi nhớ đăng nhập, mở hai thẻ cùng tài khoản ở MAIN. Giữ thẻ thứ nhất ở màn hình tổng quan, dùng thẻ thứ hai chuyển sang Quận 3.
2. Thẻ cũ phải báo phiên đã thay đổi. Nhấn Escape không được phép tiếp tục ở màn cũ. Trước khi tải lại, thẻ này không gửi yêu cầu của Quận 3 trong lượt thử. Kiểm thử đơn vị xác nhận chặn đọc, ghi, làm mới phiên và xử lý phản hồi lỗi đến muộn.
3. Chọn **Tải lại trang**. Kiểm tra mã CN-Q3 trên thanh đầu trang trước khi tiếp tục. Cảnh báo nêu rõ dữ liệu chưa lưu sẽ mất. Phép kiểm tra hiện tại dùng thay đổi mã truy cập làm dấu hiệu đổi phiên, nên thẻ khác tự làm mới mã cũng có thể yêu cầu tải lại.
4. **Còn mở** · Trên staging, dùng dữ liệu thử đối chiếu quyền bị thu hồi, hai doanh nghiệp, đơn đang nhập và việc kết nối lại sau khi mất mạng. Giao diện mới đã lên staging. Chưa thử lại hai thẻ với tài khoản được cấp quyền trên máy chủ. Chưa đủ điều kiện đóng T02.

## Đơn đang nhập trên hai thẻ

**Bản cục bộ main-UXDKJL5P.js** · Đã thử trên Chrome ở 390 và 1.366 px với API mô phỏng. Mở Đặt phòng tại MAIN, nhập tên khách giả rồi chuyển thẻ thứ hai sang CN-Q3. Trong lượt đầu, Escape đóng mẫu phía sau cảnh báo. Sau khi sửa, Escape giữ nguyên mẫu, tiêu điểm ở trong cảnh báo và ô nhập phía sau bị khóa. Không có yêu cầu API từ thẻ cũ trong khoảng chuyển đến trước khi tải lại.

Sau khi chủ động tải lại, màn hình hiển thị CN-Q3. Mở mẫu mới cho thấy ô tên khách trống. Không có yêu cầu tạo đặt phòng trong cả hai lượt đối chứng. Không nhấn nút xác nhận tạo đơn. Dữ liệu chưa lưu sẽ mất khi tải lại.

**Đối chứng** · Bản tại lượt này đạt 23/23 bước bàn giao. Một lượt trước đó quá hạn khi bấm Tiền mặt sau 15 giây. Hai bộ giả lập kiểm thử cơ sở và ảnh đánh giá đã được bổ sung hàm kiểm tra phiên. Bản tại lượt này đạt 1.555/1.555 ca Angular. Kết quả theo lần chạy nằm trong [nhật ký kiểm thử](kiem-thu.json) và [bằng chứng hai thẻ](kiem-tra-hai-the.json).

## Những thay đổi cần đối chiếu

| Việc | Đã làm trên nhánh riêng | Còn kiểm tra trên bản triển khai |
|---|---|---|
| T01–T03 | Ưu tiên mã MAIN khi có quyền, tách quyền toàn chuỗi, giữ lựa chọn hợp lệ khi tải lại. Ẩn thêm cơ sở khi thiếu quyền, khóa nút vào nơi đã ngừng hoạt động, ghi rõ phạm vi số liệu. | Thử thu hồi quyền, nhiều thẻ khi đang lập đơn, hạn mức, tài khoản thuộc nhiều doanh nghiệp và chuỗi thiếu MAIN. Chưa có chức năng đổi cơ sở chính tùy ý. |
| T04–T05 | Giảm ghi số giấy tờ vào ghi chú và che giá trị theo nhãn cũ. Đối chiếu cảnh báo CRM theo doanh nghiệp, hiển thị ở danh sách và hộp thoại nhận phòng cùng nhắc cọc. | Dùng hồ sơ giả, đổi khách, đổi chi nhánh, kiểm tra quyền đọc và nhật ký. Chưa xóa dữ liệu lịch sử. |
| T06–T07 | Kiểm tra giới hạn thuê theo giờ. Giữ lựa chọn phụ thu và ghi chú khi nhận phòng lỗi. | Xác nhận ghi chú được lưu và đọc lại từ máy chủ. Thử sát giờ, nhận sớm, đổi lịch và mất mạng. |
| T08–T09 | Xóa bảng kê cũ khi đổi mã, bỏ phản hồi trễ, chặn QR vượt dư nợ. Tính lại tiền gợi ý, kiểm tra hủy dòng phí và tồn kho. | Thử hai đơn khác nhau, đổi mã khi mạng chậm, đối chiếu hóa đơn in, hủy phí lần thứ hai và kiểm tra số cuối ca. |
| T10–T11 | Chọn tiền mặt hoặc chuyển khoản khi còn nợ. Kiểm tra tổng và dư nợ sau phụ thu. Ghi khoản thu cùng giao dịch trả phòng, yêu cầu cả quyền thu và quyền trả. | Đối chiếu hai quầy đồng thời, tiền cọc, mất mạng, hóa đơn, bàn giao dọn, két và hoàn tiền. |
| T12 | Giữ ngày giờ do khách chọn qua các lần cập nhật bộ lọc. | So sánh yêu cầu tìm kiếm, kết quả và giữ chỗ theo giờ trên cùng múi giờ. |
| T15 | Gắn cơ sở vào nhật ký buồng phòng. | Xác nhận người thực hiện và nơi làm việc từ lúc tạo đến hoàn thành. |
| T13–T14, T16–T21 | Đã lập danh sách từng tuyến, vai trò, tiêu chí và tệp liên quan. Ca trao đổi âm thanh ở T19 đã đạt khi chạy riêng. | Chưa nghiệm thu toàn bộ. Ưu tiên hết hạn giữ chỗ, chứng từ, tích hợp, kiểm tra quyền và đo tải. |
| T22–T24 | Đã lưu bằng chứng thử cục bộ và soạn đoạn dùng cho báo cáo. | Chạy lại bản demo với máy chủ, duyệt Word, PDF và tệp đính kèm trước khi nộp. |

## Thử tiếp trước khi chốt báo cáo

1. Xác nhận mã bản triển khai và dữ liệu thử. Đăng nhập hai vai trò trên hai trình duyệt. Mở [T01–T03](README.md) rồi chuyển MAIN → Quận 3 → MAIN. So sánh mã cơ sở trên màn hình, trong yêu cầu và dữ liệu trả về.
2. Dùng khách giả có cảnh báo và cần cọc. Kiểm tra danh sách, nhận phòng, sửa dịch vụ và thử chuyển mã sang đơn đã trả đủ. Bảng kê cũ phải biến mất ngay. Không phát sinh QR cho đơn đã tất toán.
3. Đối chiếu tổng 500.000 đồng tiền phòng và 100.000 đồng phụ thu. Nếu đã thu 500.000 đồng thì chỉ thu thêm 100.000 đồng. Xác nhận một hóa đơn, một nhiệm vụ dọn và đúng chi nhánh.
4. Thử giữ chỗ hết hạn và tìm theo giờ. Ghi kết quả riêng vào [từng tiêu chí](tieu-chi.csv). Chỉ cập nhật kết luận đạt khi có bản mã, môi trường, thời gian, kết quả và minh chứng phù hợp. Giữ riêng các kết quả đo tải chưa chạy lại.
