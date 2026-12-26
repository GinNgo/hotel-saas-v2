# LuxeStay · Kế hoạch kiểm tra và sửa trước 09:00 ngày 26/12/2026

## Các lượt thử sau khi sửa

[Ảnh giao diện mới](giao-dien-moi.html) · [23 bước trên bản cuối](ban-giao-ed4342b0.json) · [Bằng chứng triển khai](trien-khai.json)

[Bảng theo dõi ngoại tuyến](index.html) · [Kết quả và phần còn mở](ket-qua.md) · [Đoạn dùng cho báo cáo](bao-cao.md) · [Tải 175 tiêu chí](tieu-chi.csv)

Mỗi mục T00–T24 bên dưới giữ nguyên hiện tượng khi lập kế hoạch. Trước khi thử lại, xem tiến độ mới nhất trong bảng HTML. Có 14 việc P0 và 11 việc P1. Chỉ đánh dấu “Đã đạt” khi đủ điều kiện của cả việc. Lượt đầu 22 bước và lượt sau có thêm REC-07 là hai lần chạy cùng một kịch bản. Không cộng dồn.

1. Bắt đầu ở T01–T03. Kiểm tra tài khoản chỉ có một cơ sở, có nhiều cơ sở và được cấp quyền toàn chuỗi. Luôn nhìn lại cơ sở đang chọn trước khi ghi dữ liệu.
2. Đi qua T04–T12 với một đơn thử từ tạo đến trả phòng. Tách các ca giấy tờ, phụ thu, hủy phí, chuyển đơn và hoàn tiền để dễ đối chiếu.
3. Tiếp tục T13–T21 theo từng màn hình. Ghi cả ca chưa thử, lỗi còn tái hiện và các điều kiện chưa thể mô phỏng. Chuyển sang T22–T24 để chạy lại demo và chốt hồ sơ.

[Bảng việc của nhóm](../task-board.md) · [Theo dõi tương tác](index.html) · [Danh sách từng màn](giao-dien.md) · [175 tiêu chí](tieu-chi.csv) · [Đối chiếu báo cáo](bao-cao.md)

**Bắt đầu từ T01.** Trước khi đặt hoặc thu tiền, xác nhận đúng nơi làm việc. Nếu không đủ thời gian, ưu tiên P0 và ghi rõ các tiêu chí còn mở. Mốc 09:00 giờ Việt Nam do nhóm đặt sớm hơn mốc 09:54 trong mục 55. Các khoảng giờ là dự kiến, không phải kết quả kiểm thử.

## Thứ tự thực hiện

| Giờ Việt Nam | Việc | Phạm vi | Đầu ra |
|---|---|---|---|
| 00:00–00:25 | T00 | Chốt bản và dữ liệu thử | Khóa mốc mã, lập danh sách, chạy kịch bản bàn giao. Không sửa bản báo cáo đang mở. |
| 00:25–01:05 | T01, T02, T03 | Đăng nhập và phạm vi chi nhánh | Trước khi ghi đơn, xác nhận đúng tài khoản, cơ sở và giới hạn quyền. |
| 01:05–01:55 | T04, T05, T06, T07 | Tạo đơn và nhận phòng | Kiểm tra giấy tờ giả, cảnh báo khách và khoản phí nhận sớm. |
| 01:55–03:10 | T08, T09, T10, T11 | Thu tiền và trả phòng | Giải quyết số tiền, khoản thu và chứng từ theo cùng mã đơn. |
| 03:10–04:00 | T12, T13, T14 | Đặt phòng trực tuyến | Giữ đúng ngày giờ từ tìm kiếm tới giữ chỗ. Thử hết hạn và hủy. |
| 04:00–04:40 | T15, T16 | Buồng phòng và báo cáo | Chạy lại luồng bàn giao, nhật ký theo cơ sở, hóa đơn và số cuối ca. |
| 04:40–05:25 | T17, T18, T19, T20, T21 | Các màn hình còn lại | Đi nhanh qua từng màn theo vai trò. Ghi riêng các ca cần dữ liệu hoặc tích hợp thật. |
| 05:25–06:30 | T22 | Chạy lại và chốt bản demo | Dừng mở rộng tính năng. Chỉ sửa lỗi chặn luồng trong thời gian còn lại. |
| 06:30–08:00 | T23 | Đối chiếu hồ sơ | Cập nhật minh chứng, ảnh và giới hạn ở mục 35, 37, 39, 55. |
| 08:00–09:00 | T24 | Kiểm tra bản nộp | Mở lại PDF, kiểm tra đường dẫn, chuẩn bị tệp trước 08:30. Dành 30 phút dự phòng. |

## Quy trình cho từng việc

1. Mở đúng trang từ [danh sách](giao-dien.md). Ghi bản mã, môi trường, tài khoản thử theo vai trò, chi nhánh, dữ liệu ban đầu và mã ca. Chỉ dùng thông tin giả trên máy thử.
2. Đi qua trường hợp bình thường, dữ liệu sai, thiếu quyền và lỗi mạng. Thử cả bàn phím, điện thoại 390 px và máy tính 1366 px. Kiểm tra tải, rỗng, lỗi, lưu lại, mở lại và đổi chi nhánh.
3. Đối chiếu màn hình, yêu cầu API và dữ liệu đã lưu. Nếu có sai lệch, ghi bước lặp, mong đợi, thực tế, ảnh đã che dữ liệu và tác động đến báo cáo. Phân biệt lỗi cũ cần thử lại với lỗi còn tái hiện.
4. Thêm ca chống tái phát, sửa nơi phát sinh và chạy lại trên cùng dữ liệu. Kiểm tra vai trò có quyền, vai trò thiếu quyền và trang liền trước, liền sau. Với tiền, thử bấm lại và lỗi sau khi ghi.
5. Lưu kết quả có thời gian, phiên bản, phạm vi và bằng chứng. Chỉ đóng khi đạt tiêu chí, hoặc ghi rõ giới hạn và để mở. Mỗi lần xong một việc, đối chiếu ngay mục báo cáo liên quan. Xuất tiến độ từ bảng HTML trước khi đổi trình duyệt.

**P0** gồm rủi ro dữ liệu, tiền, sai phạm vi, chặn demo và bản nộp. **P1** gồm phần còn lại cần rà và sửa theo thời gian. Nếu tác vụ lệ thuộc môi trường chưa sẵn sàng, ghi rõ điều kiện thiếu, chuyển sang việc độc lập kế tiếp. Sau 06:30 giữ bản demo ổn định, ghi các hạn chế còn lại.

## Danh sách công việc

### T00 · Chốt mã nguồn và phạm vi

- [x] P0 · Mốc thử · 00:00–00:25 · Mục 31, 35, 36, 55
- **Màn hình** `/auth/login` · `/dashboard` · `/properties` · `/reservations` · `/payments` · `/housekeeping`
- **Căn cứ** Thư mục chính có sửa dở, báo cáo ngày 25/12 dẫn một phiên bản khác.
- **Thực hiện** Tách nhánh tại f2cfb1cb, kiểm kê màn, đối chiếu 35A và chạy bàn giao cơ bản bằng dữ liệu giả.
- **Đạt khi** Có đủ 53 đường dẫn, 73 ca và 175 tiêu chí. Lưu riêng kết quả chạy cơ bản.
- **Ca liên quan** Đối chiếu toàn bộ hồ sơ

### T01 · Đăng nhập đúng cơ sở chính

- [ ] P0 · Đã thấy · 00:25–01:05 · Mục 33, 35, 55
- **Màn hình** `/auth/login` · `/dashboard` · `/properties`
- **Căn cứ** Cùng chủ chuỗi nhưng thứ tự MAIN và CN-Q3 quyết định nơi mở. Người có hai quyền trực tiếp phải chọn dù có MAIN.
- **Thực hiện** Đăng nhập mới với hai thứ tự, một cơ sở, nhiều cơ sở và chủ chuỗi. Xác định cơ sở chính ổn định theo chuỗi, kiểm quyền trước khi tải dữ liệu. Giữ lựa chọn khi tải lại.
- **Đạt khi** Cả hai thứ tự đều vào Quận 1 nếu được quyền. Người chỉ có Quận 3 vào Quận 3. Thay cơ sở chính không đổi quyền toàn chuỗi.
- **Ca liên quan** TC-10, TC-12, TC-18, TC-19

### T02 · Cô lập dữ liệu sau khi đổi cơ sở

- [ ] P0 · Cần thử · 00:25–01:05 · Mục 33, 35, 55
- **Màn hình** `/auth/login` · `/properties` · `/staff` · `/roles` · `/dashboard` · `/forbidden`
- **Căn cứ** Đã phát hiện yêu cầu đọc sai cơ sở khi hai thẻ dùng chung phiên. Bản sửa đã qua [kiểm tra với đơn đang nhập](ket-qua.md) trên máy ở 390 và 1.366 px. Còn xác nhận trên staging và thử thu hồi quyền.
- **Thực hiện** Tạo hai cơ sở A, B trùng số phòng và một chuỗi C. Thử chủ chuỗi, quản lý hai nơi, lễ tân một nơi. Chuyển khi đang nhập và khi bị thu hồi quyền.
- **Đạt khi** Chặn ghi nhầm cơ sở. Xóa dữ liệu cũ khỏi màn sau chuyển. Quản lý hai nơi không tự có Toàn chuỗi. Nếu MAIN bị khóa, chỉ chọn nơi còn quyền. Không còn nơi thì chặn nghiệp vụ phòng.
- **Ca liên quan** TC-17, TC-18, TC-19

### T03 · Quản lý chính, phụ và quyền tạo

- [ ] P1 · Đã thấy · 00:25–01:05 · Mục 33, 35, 55
- **Màn hình** `/properties` · `/dashboard` · `/platform-tenants`
- **Căn cứ** Cộng doanh thu đúng con số của một cơ sở nhưng ghi toàn chuỗi. Cơ sở ngừng vẫn có nút vào. Quản lý thiếu quyền vẫn mở được form thêm.
- **Thực hiện** Tách nhãn cơ sở chính, đang làm việc, đang hoạt động và công khai. Kiểm tra quyền tạo, hạn mức, popup đổi chính và quyền trên máy chủ.
- **Đạt khi** Mẫu Quận 3 hiển thị 3 triệu, hai cơ sở 4,2 triệu. Đếm 2 đang mở trên 3. Người thiếu quyền không mở được form. Tài khoản một nơi không bị mời chọn nhiều nơi.
- **Ca liên quan** TC-01, TC-03, TC-12

### T04 · Ngăn lộ giấy tờ trong đơn và nhật ký

- [ ] P0 · Đã thấy · 01:05–01:55 · Mục 33, 35, 39, 55
- **Màn hình** `/reservations` · `/guests` · `/audit-logs` · `/print/invoice/:id` · `/print/voucher/:token`
- **Căn cứ** Số giấy tờ giả được ghép vào ghi chú đơn và xuất hiện trong chi tiết nhật ký.
- **Thực hiện** Tạo đơn với chuỗi nhận biết giả. Loại việc nối số giấy tờ vào ghi chú, che giá trị nhạy cảm ở đầu ra và thử bản ghi cũ. Giữ ghi chú nghiệp vụ khác.
- **Đạt khi** Chuỗi giả vắng khỏi yêu cầu ghi chú, đơn, lịch sử chung, bản in và dữ liệu xuất. Có thể xác nhận đã đối chiếu. Không xóa dữ liệu cũ tùy tiện.
- **Ca liên quan** TC-26, TC-27, TC-28, TC-35, TC-36

### T05 · Hiện cảnh báo khách lúc giao phòng

- [ ] P0 · Hồ sơ 25/12 · 01:05–01:55 · Mục 35, 37, 55
- **Màn hình** `/guests` · `/reservations` · `/rooms`
- **Căn cứ** D05 · REC-07. Có cảnh báo trong hồ sơ nhưng không thấy ở danh sách đơn và bước nhận phòng.
- **Thực hiện** Gắn cờ khách A trong dữ liệu thử. Mở đơn có nhắc thu cọc, vào nhận phòng rồi đổi sang khách B và cơ sở khác.
- **Đạt khi** Cảnh báo đúng khách, đúng cơ sở, cùng hiện với nhắc cọc. Đổi khách không sót cờ cũ. Không tự đặt quy tắc cấm đặt phòng.
- **Ca liên quan** TC-28, TC-35, TC-36

### T06 · Kiểm tra lịch, giá và điều kiện nhận phòng

- [ ] P1 · Đã thấy · 01:05–01:55 · Mục 35, 37, 55
- **Màn hình** `/rooms` · `/reservations` · `/policies` · `/rates`
- **Căn cứ** Khung Trong ngày điền 08–18 giờ dù giới hạn mẫu là 5 giờ. Lý do khóa nút nhận khó thấy. NV01 phải bấm tính lại.
- **Thực hiện** Thử đơn tại quầy, đặt trước, đổi một đêm thành hai, không đến, chuyển phòng và hai quầy chọn phòng cuối. Dùng giới hạn thật của chi nhánh.
- **Đạt khi** Khung vượt giới hạn bị chặn trước khi tính. Giá cũ không được dùng. Nêu lý do khóa cạnh nút. Chỉ một yêu cầu giữ được phòng cuối.
- **Ca liên quan** TC-13, TC-22, TC-25, TC-26, TC-27

### T07 · Giữ phụ thu sớm và ghi chú bàn giao

- [ ] P0 · Đã thấy · 01:05–01:55 · Mục 33, 35, 55
- **Màn hình** `/reservations` · `/policies` · `/payments`
- **Căn cứ** Đóng hộp thoại xóa lựa chọn và ghi chú trước lúc gửi. Yêu cầu nhận phòng chưa có chỗ cho ghi chú.
- **Thực hiện** So sánh bật và tắt, sửa thứ tự lấy dữ liệu, kiểm tra nơi lưu ghi chú theo quyền. Thử lỗi mạng và mở lại.
- **Đạt khi** Mẫu 500.000 + 100.000 thành 600.000 khi bật và 500.000 khi tắt. Ghi chú đọc lại đúng quyền, lỗi vẫn giữ nội dung, thử lại không cộng đôi.
- **Ca liên quan** TC-13, TC-28, TC-63

### T08 · Chặn thu hoặc in nhầm đơn

- [ ] P0 · Hồ sơ 25/12 · 01:55–03:10 · Mục 35, 37, 55
- **Màn hình** `/payments` · `/reservations` · `/print/invoice/:id`
- **Căn cứ** D08 · Đổi mã A sang B nhưng còn bảng kê A. D07 · Đơn đã tất toán vẫn chuẩn bị yêu cầu QR, lần thử chặn trước khi gửi.
- **Thực hiện** Chuyển A sang B, xóa mã, trả kết quả A chậm. Kiểm tra QR với dư nợ 0 và số trả một phần. Kiểm tra cả API.
- **Đạt khi** Ẩn bảng kê cũ và khóa thu, QR, in khi mã chưa khớp. Không gửi QR nếu dư nợ bằng 0. Số tiền không vượt dư nợ. Chưa có căn cứ kết luận đã thu trùng.
- **Ca liên quan** TC-64, TC-68, TC-69

### T09 · Tính lại tiền sau khi thêm hoặc hủy dịch vụ

- [ ] P0 · Đã thấy · 01:55–03:10 · Mục 33, 35, 55
- **Màn hình** `/reservations` · `/payments` · `/service-catalog`
- **Căn cứ** Ô trả đủ giữ số cũ khi thêm món. Nơi thêm nhanh không dẫn đến hủy. Phí nhập tay không có mã điều chỉnh.
- **Thực hiện** Thêm nước, thêm phí tay, hủy có lý do theo quyền, thử hủy lặp. Phân biệt số gợi ý trả đủ với khoản trả một phần người dùng tự nhập.
- **Đạt khi** 500.000 → 520.000 → 540.000. Hủy nước còn 520.000, kho 10 → 9 → 10. Giữ số nhập tay hợp lệ. Có đường xử lý sai phí rõ ràng và truy vết được.
- **Ca liên quan** TC-63, TC-64

### T10 · Chốt tổng, phương thức và phụ thu trả muộn

- [ ] P0 · Đã thấy · 01:55–03:10 · Mục 33, 35, 39, 55
- **Màn hình** `/reservations` · `/payments` · `/policies` · `/print/invoice/:id` · `/housekeeping`
- **Căn cứ** Ứng dụng thu 500.000 tiền mặt trước, trả phòng báo thiếu 100.000, mở lại lại hiện đủ tiền.
- **Thực hiện** Tính số cuối trước xác nhận. Hiện rõ phương thức. Thử đã cọc, miễn có quyền, trả muộn, đứt mạng sau khi thu và gửi lại.
- **Đạt khi** Đơn mẫu tổng 600.000. Nếu đã thu 500.000 chỉ còn 100.000. Bảng kê và hóa đơn khớp, có một lần trả và một nhiệm vụ dọn. Không tự chuyển sang tiền mặt.
- **Ca liên quan** TC-29, TC-64, TC-68

### T11 · Đối chiếu két và hoàn tiền

- [ ] P1 · Thử lại · 01:55–03:10 · Mục 35, 39, 55
- **Màn hình** `/payments` · `/reservations` · `/reports`
- **Căn cứ** R02, C51, C67 đã có bản sửa trong lịch sử. Chưa rõ kết quả khi ghép các thay đổi mới.
- **Thực hiện** Mở hai ca giao nhau, thu tiền mặt và chuyển khoản. Hủy, từ chối, duyệt và chi hoàn. Đóng theo hai thứ tự và qua nửa đêm.
- **Đạt khi** Một giao dịch thuộc đúng ca, người duyệt và người chi tra được riêng. Gửi lại không phát sinh khoản hoàn thứ hai. Chênh lệch quỹ có lý do.
- **Ca liên quan** TC-65, TC-66, TC-67, TC-71, TC-72, TC-73

### T12 · Giữ đúng ngày giờ tìm phòng theo giờ

- [ ] P0 · Hồ sơ 25/12 · 03:10–04:00 · Mục 35, 37, 55
- **Màn hình** `/booking` · `/booking/explore` · `/booking/properties/:slug` · `/booking/hold` · `/booking/hold/:token`
- **Căn cứ** D06 · KH03 chọn 14 giờ ngày 13/01 hoặc 16/01 nhưng kết quả về 12 giờ ngày 25/12.
- **Thực hiện** Chọn TP.HCM và Hà Nội, 14–16 giờ hai ngày khác nhau. Theo dõi bộ chọn → URL → API → báo giá → giữ chỗ → quay lại. Thử qua đêm làm đối chứng.
- **Đạt khi** Ngày và giờ Việt Nam khớp ở mọi bước. Đổi thời lượng cập nhật giá và phòng trống. Cả hai địa điểm giữ đúng lựa chọn sau tải lại.
- **Ca liên quan** TC-40, TC-42, TC-43

### T13 · Tìm kiếm, bản đồ, ưu đãi và trợ lý

- [ ] P1 · Cần thử · 03:10–04:00 · Mục 35, 37, 55
- **Màn hình** `/booking` · `/booking/explore` · `/booking/destinations` · `/booking/destinations/:slug` · `/booking/brands` · `/booking/brands/:tenantSlug` · `/booking/properties/:slug` · `/booking/deals` · `/promotions`
- **Căn cứ** KH04 gặp phân trang tiếng Việt ở giao diện Anh và giờ qua đêm chưa nhất quán. KH02 và KH05 bị giới hạn sức chứa hoặc ngân sách.
- **Thực hiện** Đổi điểm đến, lọc 3 khách, tắt GPS, thử liên kết trực tiếp, đổi ngôn ngữ, mã hết hạn, hỏi AI khi thiếu dữ liệu, mở ảnh và lưu yêu thích.
- **Đạt khi** Kết quả, giá, chính sách và ngôn ngữ khớp. Nêu rõ khi hết phòng hoặc vượt ngân sách. Trợ lý không tự tạo giá và không lộ lịch sử tài khoản khác.
- **Ca liên quan** TC-40, TC-41, TC-42, TC-43, TC-52, TC-53

### T14 · Giữ phòng, thanh toán và tra cứu

- [ ] P0 · Cần thử · 03:10–04:00 · Mục 33, 35, 39, 55
- **Màn hình** `/booking/hold` · `/booking/hold/:token` · `/booking/lookup` · `/booking/status/:token` · `/booking/vnpay-return` · `/booking/profile` · `/print/voucher/:token`
- **Căn cứ** Cần thử giữ 15 phút, tiền đến muộn, đổi lịch và hủy. Kịch bản cũ và giao diện B2C mô tả cổng khác nhau.
- **Thực hiện** Dùng tài khoản thử, mô phỏng SMS và thông báo thanh toán. Thử tranh phòng cuối với lễ tân, gia hạn, hết hạn, trả một phần, gọi lại, hủy và đổi lịch.
- **Đạt khi** Cấp một chỗ. Hết hạn trả tồn. Tiền đến muộn được gắn cờ. Tra cứu và phiếu đúng đơn. Ghi riêng VietQR, SePay và nhánh VNPay tương thích, chưa có sandbox thì để chờ.
- **Ca liên quan** TC-44, TC-45, TC-46, TC-47, TC-48, TC-49, TC-50, TC-51, TC-60, TC-61, TC-62

### T15 · Đúng người dọn và chi nhánh trong nhật ký

- [ ] P1 · Đã thấy · 04:00–04:40 · Mục 35, 37, 39, 55
- **Màn hình** `/housekeeping` · `/rooms` · `/audit-logs` · `/reservations`
- **Căn cứ** Tạo, bắt đầu và hoàn tất nhiệm vụ bị thiếu chi nhánh. Người xem phải mở So sánh để hiểu hành động.
- **Thực hiện** Hai nhân viên khác nhau nhận, trả. Tạo nhiệm vụ, phân công lại, tự nhận, bắt đầu và hoàn tất. Lọc chi nhánh và thử hai máy.
- **Đạt khi** Đúng người bấm, người được giao và cơ sở. Dirty → Cleaning → Clean. Trả 12:00, chặn 12:29 và chỉ cho nhận từ 12:30 khi sạch nếu đệm 30 phút.
- **Ca liên quan** TC-30, TC-31, TC-32, TC-33, TC-34

### T16 · Khớp chứng từ và số liệu báo cáo

- [ ] P1 · Thử lại · 04:00–04:40 · Mục 35, 39, 55
- **Màn hình** `/print/invoice/:id` · `/print/voucher/:token` · `/payments` · `/reports` · `/dashboard` · `/properties`
- **Căn cứ** R01, K75, H69 có bản sửa trước. NV02 ghi nhận lịch lọc che hóa đơn.
- **Thực hiện** Đối chiếu đơn, mã QR, PDF A4, sổ tháng, khoản hoàn, công suất, RevPAR, bộ lọc ngày và hạng phòng. Dùng hộp thư giả để thử gửi.
- **Đạt khi** Tổng tiền đúng ở bảng, CSV, Excel và PDF. Tách cơ sở, chuỗi và kỳ. Không cho xem chứng từ ngoài quyền. Có trạng thái rõ khi chưa phát hành.
- **Ca liên quan** TC-68, TC-69, TC-70, TC-74, TC-75, TC-76, TC-77

### T17 · Tài khoản, xác minh và hồ sơ khách

- [ ] P1 · Cần thử · 04:40–05:25 · Mục 35, 55
- **Màn hình** `/auth/login` · `/auth/register` · `/auth/confirm-email` · `/auth/partner-register` · `/auth/forgot-password` · `/auth/reset-password` · `/booking/profile` · `/guests`
- **Căn cứ** Các luồng xác minh và hồ sơ thay đổi theo phiên bản. Không dùng SMS hay email thật khi thử cục bộ.
- **Thực hiện** Đăng ký đối tác và khách, Google, OTP, quên và đặt lại mật khẩu, liên kết hết hạn, quay về trang cũ, khách VIP, điểm và lịch sử đặt.
- **Đạt khi** Đúng cổng sau đăng nhập, chỉ tạo một doanh nghiệp và MAIN, dữ liệu riêng từng tài khoản. Báo đúng hạn liên kết và phân biệt nhà cung cấp mô phỏng.
- **Ca liên quan** TC-01, TC-08, TC-09, TC-10, TC-11, TC-15, TC-16, TC-35, TC-36

### T18 · Cấu hình phòng, giá, khóa và chính sách

- [ ] P1 · Cần thử · 04:40–05:25 · Mục 33, 35, 55
- **Màn hình** `/room-types` · `/rooms` · `/policies` · `/rates` · `/service-catalog` · `/promotions` · `/reviews`
- **Căn cứ** Kiểm tra cấu hình là đầu vào của giá bán, số phòng và hóa đơn.
- **Thực hiện** Tạo hạng, tải ảnh, tạo và ngừng phòng, cập nhật chính sách và giá có hiệu lực. Kiểm gợi ý giá, khuyến mãi, dịch vụ, đánh giá và khóa giả lập.
- **Đạt khi** Đơn cũ giữ giá. Hết giữ không tăng công suất. Danh mục công khai đúng nơi. Cấp lại và thu hồi mã khóa đúng thời gian, ẩn mã ở nhật ký.
- **Ca liên quan** TC-13, TC-14, TC-20, TC-21, TC-22, TC-23, TC-24, TC-37, TC-38, TC-39, TC-54, TC-55

### T19 · Quản trị nền tảng, hỗ trợ và thuê bao

- [ ] P1 · Cần thử · 04:40–05:25 · Mục 35, 37, 55
- **Màn hình** `/subscriptions` · `/plans` · `/contracts` · `/platform-tenants` · `/platform-users` · `/admin-banners` · `/support-inbox` · `/support-grants` · `/print/contract/:id`
- **Căn cứ** NV04 thấy lịch sử thiếu số tiền QR thử. Cần đối chiếu số trên phiên bản thử và gói thực tế.
- **Thực hiện** Duyệt công bố, đình chỉ, người dùng, gói và hạn mức, hợp đồng, banner, chuyển người hỗ trợ, cấp và thu hồi ủy quyền. Thử mất kết nối.
- **Đạt khi** Quản trị chỉ mở đúng chức năng. Quyền hỗ trợ hết hạn mất hiệu lực. Tách phí thuê bao khỏi thanh toán phòng. Không ghi nâng gói thật.
- **Ca liên quan** TC-02, TC-03, TC-04, TC-05, TC-07

### T20 · Giám sát, thông báo và tác vụ nền

- [ ] P1 · Cần thử · 04:40–05:25 · Mục 34, 35, 36, 55
- **Màn hình** `/ops-readiness` · `/platform-monitoring` · `/dashboard` · `/support-inbox` · `/housekeeping`
- **Căn cứ** D03 và D04 cần đo lại thời gian phản hồi danh mục tỉnh và kết nối SignalR.
- **Thực hiện** Kiểm tra bảng giám sát, mất mạng, đăng nhập lại, thông báo theo cơ sở, quét giữ chỗ, chốt ngày và dọn hội thoại. Đo tải ở môi trường thử riêng nếu có.
- **Đạt khi** Không phát thông báo sai nơi, không nhân đôi công việc. Báo riêng p99, mã 429, nhóm tải và môi trường. Chưa đo được thì ghi rõ.
- **Ca liên quan** TC-06

### T21 · Điện thoại, bàn phím và đường dẫn cũ

- [ ] P1 · Đã thấy · 04:40–05:25 · Mục 35, 37, 55
- **Màn hình** `/reservations` · `/payments` · `/housekeeping` · `/properties` · `/booking/**` · `/forbidden` · `/**`
- **Căn cứ** Tám trường thiếu tên truy cập, 14 lượt cảnh báo tương phản. Thông báo che tiêu đề, NV05 thiếu nhãn khi phóng chữ.
- **Thực hiện** Lặp ở mỗi trang. Thử 375, 390 và 1366 px, chữ 125%, sáng tối, Việt và Anh, Tab, Esc, popup, thông báo, 43 chuyển hướng và 403, 404.
- **Đạt khi** Không che nút, trường có nhãn, chữ thường đạt 4,5∶1. Quay lại đúng chỗ, không mất nội dung. Báo lỗi rõ và có đường trở về.
- **Ca liên quan** TC-19

### T22 · Chạy lại toàn bộ luồng demo

- [ ] P0 · Cần thử · 05:25–06:30 · Mục 34, 35, 36, 39, 55
- **Màn hình** `/auth/login` · `/booking` · `/booking/properties/:slug` · `/booking/hold` · `/reservations` · `/payments` · `/print/invoice/:id` · `/housekeeping` · `/audit-logs` · `/reports` · `/properties`
- **Căn cứ** Ca cơ bản dùng API mô phỏng chỉ kiểm tra một phần. Chưa chạy trên bản sửa cuối.
- **Thực hiện** Build sạch, chạy .NET, Angular và các bộ Playwright phù hợp. Chạy lại từng lỗi, một đơn trực tuyến và một đơn tại quầy qua đủ vai trò.
- **Đạt khi** Ghi phiên bản và môi trường, số đạt, trượt, bỏ qua. So tiền, tồn, nhiệm vụ và nhật ký sau tải lại. Liệt kê rõ ca chặn demo chưa khắc phục.
- **Ca liên quan** TC-28, TC-29, TC-34, TC-43, TC-45, TC-64, TC-69, TC-74

### T23 · Đối chiếu báo cáo và bằng chứng

- [ ] P0 · Hồ sơ · 06:30–08:00 · Mục 29, 31, 32, 33, 34, 35, 36, 37, 38, 39, 55
- **Màn hình** `/reports` · `/audit-logs` · `/platform-monitoring`
- **Căn cứ** Mốc lịch sử f5653e52 khác bản dùng lập kế hoạch. Mục 37 đang có hồ sơ mô phỏng.
- **Thực hiện** So lại 29, 31–39 và 55. Cập nhật riêng 35, 37, 39, 55 từ kết quả đã xác minh. Tách lịch sử, ca mới, mô phỏng và người dùng thật.
- **Đạt khi** Mỗi kết luận có mã, thời điểm, môi trường và ảnh hoặc kết quả đã che dữ liệu. Không tính ca chưa chạy, không tự tạo phiếu SUS hoặc xác nhận giảng viên.
- **Ca liên quan** Đối chiếu toàn bộ hồ sơ

### T24 · Mở lại và kiểm tra bộ nộp

- [ ] P0 · Hồ sơ · 08:00–09:00 · Mục 39, 55
- **Màn hình** Bản Word, PDF và tệp đính kèm
- **Căn cứ** Tệp Word và PDF cuối kỳ đang có thay đổi riêng trong thư mục develop.
- **Thực hiện** Kiểm tra bản sao cuối, mã đề tài và sinh viên, mục lục, ngắt trang, chú thích ảnh, số liệu và đường dẫn. Rà tệp đính kèm và bản sao dự phòng.
- **Đạt khi** Đọc được PDF sau xuất, tên tệp đúng, có danh sách phần thiếu. Chuẩn bị trước 08:30, dành 30 phút dự phòng tới 09:00 giờ Việt Nam.
- **Ca liên quan** Đối chiếu toàn bộ hồ sơ

## Mốc thử ban đầu

Nhánh riêng `feature/578-uat-2612` từ `origin/develop` tại `f2cfb1cb`. Kết quả [Chromium cơ bản](ban-giao.json) lúc 00:07 ngày 26/12 bằng ứng dụng Angular và API mô phỏng trên máy. Một kịch bản gồm 22 bước đạt. Không có REC-07 trong lượt này. Bộ 73 ca trong [35A](../../reports/2026-12-25/35A-Ca-nghiep-vu.md) có 175 tiêu chí đã lập danh mục, chưa lấy kết quả cũ làm kết quả mới.

**Quy tắc đã chốt cho chi nhánh** · Mỗi chuỗi có một cơ sở chính làm mặc định khi đăng nhập nếu người dùng có quyền. Chọn cơ sở chính không cấp thêm quyền. Toàn chuỗi cần quyền riêng. Đề xuất khi cơ sở chính không khả dụng là tự vào nếu còn đúng một nơi, cho chọn khi còn nhiều nơi, chặn nghiệp vụ phòng nếu hết nơi hợp lệ. Tải lại trong phiên giữ lựa chọn còn hợp lệ.

**Kịch bản demo ngắn** · Chủ chuỗi vào cơ sở chính, chọn chi nhánh phụ. Lễ tân tạo đơn 500.000đ. Thêm nước 20.000đ, quản lý hủy có lý do, tồn kho trở lại ban đầu. Khách trả muộn có phụ thu mẫu 100.000đ. Thu đúng 600.000đ một lần, đối chiếu hóa đơn, giao dọn, xác nhận sạch và kiểm tra nhật ký. Chạy riêng ca nhận sớm để không cộng lẫn hai khoản phụ thu. Nếu gặp lỗi thì ghi kết quả thật và dùng đơn giả mới cho kịch bản kế tiếp.
