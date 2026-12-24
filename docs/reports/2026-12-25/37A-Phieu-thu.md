# 37A. Kịch bản, phiếu quan sát và khảo sát SUS

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Người quan sát ghi giờ, phiên bản thực tế, cơ sở và vai trò trên từng phiếu. Với tình huống hết hạn giữ phòng, ghi riêng mốc hết hạn và lúc mỗi giao diện cập nhật. Không ghi thông tin thanh toán hoặc mã mở cửa.

Đây là **mẫu trống dành cho người điều phối**. Dùng bản sao riêng cho từng phiên bản phần mềm và giữ dữ liệu gốc ở nơi giới hạn quyền truy cập. Trên kho công khai chỉ chia sẻ biểu mẫu trống và kết quả tổng hợp đã rà soát. Đọc [quy trình và chỉ số](37-Thuc-nghiem.md) trước buổi thử.

## Lời giới thiệu cho người tham gia

Nhóm đang đánh giá cách sử dụng hệ thống quản lý khách sạn. Bạn sẽ thực hiện một số nhiệm vụ với dữ liệu mô phỏng. Bạn có thể dừng bất cứ lúc nào và có thể nói khi gặp khó khăn. Nhóm muốn ghi thời gian, kết quả từng nhiệm vụ, số lần cần gợi ý và câu trả lời khảo sát dưới một mã ẩn danh để phân tích trong khóa luận. Bạn có đồng ý tham gia và cho phép nhóm sử dụng các số liệu này không?

Chỉ bắt đầu sau khi người tham gia đồng ý và được thông báo cách lưu, thời hạn lưu dữ liệu. Nếu cần ghi hình, xin phép riêng. Đọc mục tiêu nhiệm vụ cho người tham gia và giữ cột hướng dẫn quan sát cho người điều phối.

## Khách đặt phòng

**Bản đối chiếu ngày 25/12/2026.** [CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) đã triển khai [`644f454e`](https://github.com/GinNgo/hotel-saas-v2/commit/644f454ecff20f0572b20b04726fcfc0464a0b18) lên [Staging](https://luxustay.duckdns.org/) lúc 22:55:18 ngày 24/12/2026 (giờ Việt Nam). Ghi lại bản đang chạy trước khi giao nhiệm vụ.

Chọn trước mục tiêu cho mỗi phiên B2C-01. Với [phiên khảo sát khách](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/SUS-Nguyen-Week11/SUS-B2C-MANAGEMENT-WEEK11.md), bắt đầu bấm giờ khi khách nhập điều kiện tìm kiếm đầu tiên và dừng khi thấy mã giữ chỗ kèm `PendingPayment`. Nếu khách chưa giữ được phòng, ghi nguyên nhân và để trống thời gian hoàn thành. Với phiên đo thêm M07, tiếp tục sau khi dừng đồng hồ M01 và ghi kết quả xác nhận đơn. Phiên dừng theo thiết kế tại bước giữ chỗ không dùng để đo M07.

Khi có hai ảnh tương tự, ghi nhận khách mở cơ sở nào trước tiên, số lần mở nhầm và số lần cần hỗ trợ. Đối chiếu tên tại trang chi tiết với tên khách đã chọn. Nếu cần kiểm tra lỗi tải ảnh, dùng [ca thử kỹ thuật](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/public-booking.page.spec.ts) riêng, tránh chủ động làm gián đoạn phiên bấm giờ.

| Mã và nhiệm vụ | Điều kiện | Cách quan sát | Kết quả mong đợi |
| --- | --- | --- | --- |
| **UAT-B2C-01** Tìm, giữ rồi xác nhận đặt phòng | Phiên mới có phòng phù hợp, địa điểm, ngày hợp lệ, số người và ngân sách định trước. Chỉ dùng tài khoản, số điện thoại và phương thức thanh toán mô phỏng được cấp. | Tìm phòng theo yêu cầu, chọn cơ sở, kiểm tra giá, tạo giữ chỗ. Chỉ với phiên đo M07, tiếp tục quy trình thử đến khi trạng thái xác nhận được đối chiếu hoặc người dùng dừng. | Người dùng chọn đúng phòng và thấy trạng thái giữ chỗ hợp lệ. Ghi nhận riêng việc đơn có được xác nhận hay không để tính M07. |

## Lễ tân

| Mã và nhiệm vụ | Điều kiện | Cách quan sát | Kết quả mong đợi |
| --- | --- | --- | --- |
| **UAT-REC-01** Đăng nhập lễ tân và kiểm tra quyền | Tài khoản RECEPTIONIST gán 1 chi nhánh (chi nhánh thử). | Đăng nhập tại /auth/login?portal=admin, quan sát menu và chi nhánh hoạt động. | Vào thẳng /dashboard, đúng chi nhánh được cấp, chỉ hiện chức năng được cấp quyền. |
| **UAT-REC-02** Tìm kiếm phòng còn trống | Ít nhất 1 hạng phòng có phòng Available. | Mở /reservations → bấm Tạo đặt phòng mới → chọn hạng phòng, ngày giờ hôm nay → bấm Kiểm tra & Tính giá. | Hiển thị báo giá chính xác và danh sách phòng trống khả dụng theo tầng. |
| **UAT-REC-03** Tạo đặt phòng tại quầy (Walk-in) | Đã chọn phòng trống hợp lệ trong UAT-REC-02. | Nhập tên khách, email (và SĐT tùy chọn) → bấm Xác nhận tạo đặt phòng. | Tạo đơn thành công (HTTP 201), sinh mã RES-, hiện trên danh sách đặt phòng. |
| **UAT-REC-04** Kiểm tra hồ sơ khách (GuestProfile) | Có khách đã đặt phòng (gồm cả khách không SĐT). | Mở /guests → tìm khách → mở Lịch sử hoặc Chi tiết → kiểm tra thông tin CCCD/Passport, VIP, ghi chú. | Hiển thị đầy đủ lịch sử lưu trú, thông tin khách không SĐT vẫn rõ ràng, che PII theo quyền. |
| **UAT-REC-05** Nhận phòng (Check-in) | Đơn đặt phòng Confirmed ở UAT-REC-03, phòng sạch Available. | Tìm mã đơn → bấm Nhận phòng → tick xác nhận đối chiếu giấy tờ → bấm Xác nhận nhận phòng. | Trạng thái đơn chuyển CheckedIn (Đang lưu trú), phòng chuyển Occupied. |
| **UAT-REC-06** Cấp hoặc đổi mã PIN khóa phòng (Mô phỏng) | Đơn đang CheckedIn tại phòng có SmartLockDevice mô phỏng. | Mở chi tiết đơn hoặc /rooms → mở panel SmartLock → kiểm tra đổi/thu hồi PIN hoặc Test Connection. | Sinh/thu hồi PIN thành công trong chế độ SIMULATED. nhật ký SmartLockAccessLog chỉ hiển thị MaskedPin, không lộ plaintext PIN. |
| **UAT-REC-07** Cảnh báo khách thuộc danh sách đen (Blacklist) | Khách có IsBlacklisted = true trong GuestProfiles. | Tra cứu khách trên /guests và mở màn hình đặt phòng/nhận phòng. | Hiển thị rõ huy hiệu/banner cảnh báo Blacklist để lễ tân lưu ý phục vụ. |
| **UAT-REC-08** Trả phòng (Check-out) | Đơn đang CheckedIn ở UAT-REC-05. | Bấm Trả phòng → thu đủ tiền nếu còn công nợ → bấm Hoàn tất trả phòng. Mở hóa đơn A4 và đối chiếu mã đơn cùng tổng tiền. | Đơn chuyển CheckedOut (Đã trả phòng), phòng chuyển Dirty và tạo công việc buồng phòng. Hóa đơn khớp đơn vừa trả. |
| **UAT-REC-09** Kiểm tra quyền truy cập bị giới hạn | Đăng nhập tài khoản RECEPTIONIST 1 chi nhánh. | Quan sát quyền hiển thị trong menu. Dùng đường dẫn trang quản trị nền tảng trong môi trường thử do nhóm cấp. | Trang từ chối truy cập và không hiện dữ liệu ngoài quyền. |

## Thu ngân

| Mã và nhiệm vụ | Điều kiện | Cách quan sát | Kết quả mong đợi |
| --- | --- | --- | --- |
| **UAT-CS-01** Đăng nhập và kiểm tra quyền thu ngân | Tài khoản có PAYMENTS:Read + PAYMENTS:Update. | Đăng nhập → vào /payments. | Truy cập thành công /payments, không lỗi 403, panel Ca Thu ngân hiển thị live (không có banner prototype). |
| **UAT-CS-02** Mở ca thu ngân với tiền đầu ca (OpeningFloatVnd) | Chưa có ca Open đang mở. | Nhập OpeningFloatVnd (VD: 1.500.000 ₫) + ghi chú → bấm Mở ca thu ngân. | POST /api/cashier-shifts/open trả 201, trạng thái chuyển Đang mở ca, hiển thị quỹ đầu ca chính xác. |
| **UAT-CS-03** Thu tiền mặt tại quầy | Có ca đang mở và đơn cần thanh toán thử nghiệm. | Ghi nhận thanh toán Cash thử nghiệm cho đơn đặt phòng. | Giao dịch Completed, doanh thu tiền mặt trong ca tăng đúng số tiền thu. |
| **UAT-CS-04** Ghi nhận chuyển khoản (nếu phù hợp) | Có ca đang mở và đơn thanh toán VietQR/Chuyển khoản thử nghiệm. | Quan sát giao dịch chuyển khoản hoàn tất. | Doanh thu chuyển khoản ghi nhận riêng, không cộng sai vào quỹ tiền mặt dự kiến trong két. |
| **UAT-CS-05** Phê duyệt và chi trả hoàn tiền (D23) | Có yêu cầu hoàn tiền Pending thử nghiệm. | Nhờ tài khoản quản lý được phân quyền duyệt yêu cầu mô phỏng, sau đó dùng quyền thu ngân xác nhận chi thử đúng một lần. | Hoàn tiền chuyển Đã hoàn tiền/Đã chi trả, ghi nhận đúng số tiền hoàn. |
| **UAT-CS-06** Chống thao tác / chi hoàn trùng lặp | Đã hoàn tất chi trả ở UAT-CS-05 hoặc thử mở ca thứ 2 khi đang mở ca. | Kiểm tra trạng thái nút chi trả của yêu cầu vừa hoàn tất và nút mở ca khi đã có ca mở. | Nút chi trả trùng bị ẩn/chặn. Máy chủ chặn mở 2 ca trùng nhau. |
| **UAT-CS-07** Đối chiếu tiền mặt dự kiến (ExpectedCashVnd) | Ca đang mở có phát sinh giao dịch. | Bấm Đóng ca hoặc Chốt két → kiểm tra công thức hiển thị. | ExpectedCashVnd = OpeningFloatVnd + CashRevenueVnd - CashRefundPayoutVnd khớp dữ liệu. |
| **UAT-CS-08** Kiểm đếm tiền thực tế (ActualCountedCashVnd) | Modal đóng ca đang mở. | Nhập số tiền kiểm đếm thực tế vào ô ActualCountedCashVnd. | Ô nhập nhận đúng định dạng VND, không chấp nhận số âm. |
| **UAT-CS-09** Kiểm tra chênh lệch cuối ca (VarianceVnd) | Đã nhập ActualCountedCashVnd. | Quan sát giá trị VarianceVnd hiển thị realtime. | VarianceVnd = ActualCountedCashVnd - ExpectedCashVnd hiển thị đúng dấu dương/âm/bằng 0. |
| **UAT-CS-10** Đóng ca và kiểm tra lưu lịch sử | Đã xác nhận kiểm đếm. | Bấm Xác nhận Đóng ca → reload trang /payments. | POST /api/cashier-shifts/{id}/close trả 200, ca chuyển Closed và xuất hiện trong bảng Lịch sử Ca Thu ngân sau reload. |
| **UAT-CS-11** Xem trước và in hóa đơn A4 (không thay thế phần nghiệm thu tài chính của Nguyên) | Có đơn CheckedOut đã phát hành bản ghi Invoices. | Mở bản in A4, kiểm tra dòng giảm giá, tổng tiền và sự hiện diện của nút gửi email. Dừng trước khi gửi. | Hộp thoại in hóa đơn hiển thị đủ thông tin hóa đơn, tổng tiền, sẵn sàng in/gửi PDF. |

## Buồng phòng

| Mã và nhiệm vụ | Điều kiện | Cách quan sát | Kết quả mong đợi |
| --- | --- | --- | --- |
| **UAT-HK-01** Đăng nhập HOUSEKEEPER không bị /forbidden | Tài khoản HOUSEKEEPER gắn chi nhánh chi nhánh thử. | Đăng nhập trên màn hình 375×812 → vào /housekeeping. | Vào thẳng /housekeeping, không bị chuyển hướng /forbidden, không phát sinh lỗi HTTP 403. |
| **UAT-HK-02** Nhận thông báo SignalR realtime | Mở song song phiên Lễ tân & phiên Buồng phòng. | Lễ tân check-out 1 phòng CheckedIn. quan sát màn hình Buồng phòng (không F5). | Buồng phòng tự động cập nhật danh sách công việc mới qua SignalR trong vài giây, chuông báo hiển thị trạng thái Trực tiếp. |
| **UAT-HK-03** Tự tiếp nhận công việc (Claim) | Có task dọn phòng Pending chưa gán người. | Bấm Tự nhận việc phòng đã chọn. | Gọi /claim thành công (200), task gắn tên nhân viên hiện tại. |
| **UAT-HK-04** Chuyển trạng thái Dirty → Cleaning (Start) | Đã nhận việc ở UAT-HK-03. | Bấm Bắt đầu dọn phòng đã chọn. | Gọi /start thành công (200), trạng thái chuyển Đang dọn (Cleaning). |
| **UAT-HK-05** Chuyển trạng thái Cleaning → Clean (Complete) | Công việc đang ở trạng thái Cleaning. | Bấm Hoàn tất sạch phòng đã chọn. | Gọi /complete thành công (200), công việc hoàn tất, phòng chuyển Available (Sẵn sàng). |
| **UAT-HK-06** Đồng bộ trạng thái giữa các màn hình | Hoàn tất UAT-HK-05. | Lễ tân mở /rooms hoặc /reservations kiểm tra phòng vừa dọn. | Phòng hiển thị trạng thái Sẵn sàng đồng nhất, có thể check-in. |
| **UAT-HK-07** Kiểm tra quy tắc BR-HK01 (khoảng đệm 30 phút) | Phòng vừa check-out hoặc đặt sát giờ. | Kiểm tra hai tình huống riêng trên dữ liệu thử. Thử nhận phòng bẩn. Đối chiếu lịch phòng sạch có khoảng cách 29 phút và 30 phút giữa hai lượt khách. | Chặn nhận phòng bẩn. Khoảng 29 phút không hợp lệ. Khoảng 30 phút hợp lệ nếu đủ mọi điều kiện khác. |
| **UAT-HK-08** Khả năng thao tác trên Mobile 375×812 | Viewport 375×812 trên Chrome/Mobile. | Cuộn trang, mở bộ lọc, bấm các nút nhận/bắt đầu/hoàn tất việc trên /housekeeping. | Trang không tràn ngang, nút dễ bấm, không bị cắt chữ. |
| **UAT-HK-09** Kiểm tra phân quyền HOUSEKEEPER | Đăng nhập HOUSEKEEPER. | Kiểm tra không truy cập được dữ liệu tài chính/đặt phòng trái quyền. | Không gửi request 403 trái quyền ở nền, chặn truy cập chức năng ngoài phạm vi. |

## Phiếu ghi nhận dùng trong bản sao riêng

Gán một mã ngẫu nhiên cho mỗi người và một mã khác cho từng lượt thử. Mỗi vai trò có thể thực hiện nhiều nhiệm vụ. Mã phiên bản lấy từ bản dựng thực tế. Không đưa tên, số điện thoại, địa chỉ thư điện tử, mã đặt phòng thực hoặc thông tin thanh toán vào phiếu.

| Mã người | Vai trò | Đã đồng ý | Ngày đo | Phiên bản | Thiết bị |
|---|---|---|---|---|---|
| | | | | | |

| Mã lượt | Mã người | Mã ca | Kết quả | Giây | Lần gợi ý | Đơn xác nhận | Trở ngại | Mã minh chứng |
|---|---|---|---|---:|---:|---|---|---|
| | | | | | | | | |

Ghi kết quả theo bốn trạng thái **đã giao**, **đạt**, **không đạt** hoặc **bị chặn**. Giữ nguyên lần thử đầu nếu người dùng thử lại. Với B2C-01, ghi số giây đến khi giữ chỗ và ghi riêng trạng thái xác nhận đơn ở cuối phiên. Với HK-05, tính cả thời gian từ lúc công việc phát sinh đến khi hoàn tất. Ô thiếu phép đo để trống.

## Phiếu đánh giá SUS

Với người quản lý, thực hiện [tình huống quản lý tuần 11](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/SUS-Nguyen-Week11/SUS-B2C-MANAGEMENT-WEEK11.md) trước khi thu phiếu. Yêu cầu người tham gia tra doanh thu trên bảng điều khiển, đối chiếu công suất và doanh thu cùng kỳ trong báo cáo, rồi xem gợi ý giá và hủy thao tác để giữ nguyên giá. Dùng mã P-MGR riêng và kiểm tra trùng người trước khi tổng hợp M05. Tình huống này nằm ngoài 29 ca vận hành.

Mỗi người trả lời một lần sau khi thao tác, trước khi thảo luận chung. Chọn một số nguyên từ 1 đến 5 cho mỗi phát biểu. **1** là hoàn toàn không đồng ý, **3** là trung lập và **5** là hoàn toàn đồng ý.

| Câu | Phát biểu | Điểm 1–5 |
| --- | --- | --- |
| Q1 | Tôi nghĩ rằng tôi sẽ muốn sử dụng hệ thống này thường xuyên trong công việc. |  |
| Q2 | Tôi thấy hệ thống này phức tạp một cách không cần thiết. |  |
| Q3 | Tôi thấy hệ thống này dễ sử dụng. |  |
| Q4 | Tôi nghĩ rằng tôi cần sự hỗ trợ của nhân viên kỹ thuật mới có thể sử dụng được hệ thống này. |  |
| Q5 | Tôi thấy các chức năng trong hệ thống được tích hợp với nhau rất tốt. |  |
| Q6 | Tôi thấy hệ thống có quá nhiều điểm không nhất quán. |  |
| Q7 | Tôi cho rằng hầu hết mọi người sẽ học cách sử dụng hệ thống này rất nhanh. |  |
| Q8 | Tôi thấy hệ thống này rất cồng kềnh / rườm rà khi sử dụng. |  |
| Q9 | Tôi cảm thấy rất tự tin khi sử dụng hệ thống này. |  |
| Q10 | Tôi cần phải học rất nhiều thứ trước khi có thể bắt đầu làm việc với hệ thống này. |  |

Mã người tham gia trên phiếu phải trùng mã đã cấp trong buổi thử. Người điều phối kiểm tra đủ mười câu và không tự điền thay người tham gia. Xem [mẫu khảo sát vận hành của nhóm](https://github.com/GinNgo/hotel-saas-v2/blob/273a19c5862f8adba3fd4302158fd0cbec8c301b/docs/reports/uat/SUS-OPERATIONS-WEEK10.md).

## Theo dõi thay đổi sau thử nghiệm

| Mã ca | Khó khăn quan sát được | Số lượt gặp / số lượt đã thử | Thay đổi | Phiên bản mới | Kết quả thử lại |
|---|---|---|---|---|---|
| | | | | | |

Chỉ kết luận có cải thiện khi đối chiếu được cùng nhiệm vụ và điều kiện thử. Ghi riêng mọi thay đổi về mẫu người tham gia, thiết bị hoặc mức hỗ trợ.

---

[Danh mục báo cáo](README.md)
