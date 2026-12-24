# 37. Thực nghiệm với người dùng và đánh giá khả năng sử dụng

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 22:35 ngày 25/12/2026 (giờ Việt Nam) · Đối chiếu hồ sơ ngày 25/12/2026

[Bốn ca kiểm thử trình duyệt](35B-Playwright.md) đạt ngày 25/12 chỉ kiểm tra chức năng tự động. Khi bắt đầu từng phiên với người dùng, người quan sát cần ghi lại mã phiên bản thực tế. [Biên bản tuần 11](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md) ghi tình trạng thu mẫu ngày 22/12.

**Biên bản ngày 22/12 ghi nhận 0 người tham gia trực tiếp, 0 lượt đo với người dùng và 0 phiếu SUS.** Theo [biên bản UAT ngày 22/12](https://github.com/GinNgo/hotel-saas-v2/blob/273a19c5862f8adba3fd4302158fd0cbec8c301b/docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md), nhóm đã diễn tập tự động để kiểm tra quy trình. Chưa có cơ sở tính điểm khả năng sử dụng, tỷ lệ hoàn thành, tỷ lệ chuyển đổi hoặc thời gian thao tác thực tế. Các chỉ số này hiện chưa xác định.

[Phụ lục 37A](37A-Phieu-thu.md) gồm 30 kịch bản, mẫu danh sách ẩn danh, nhật ký quan sát, phiếu SUS và bảng theo dõi cải tiến.

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Lúc 02:33 ngày 25/12, tệp `main-DHYURTMA.js` trên [Staging](https://luxustay.duckdns.org/booking) có cùng mã SHA-256 với bản dựng cục bộ. Bốn ca Playwright công khai đều đạt trên Chromium. Xem [nhật ký triển khai](36-CI-CD.md) và [kết quả trình duyệt](35B-Playwright.md).

## 1. Câu hỏi và mẫu dự kiến

Thử nghiệm tập trung vào ba câu hỏi. Khách có tự giữ đúng phòng theo ngày và ngân sách đã giao không? Lễ tân và thu ngân có đối chiếu được số tiền khi khách trả phòng không? Nhân viên buồng phòng có thể nhận việc và báo phòng sạch trên điện thoại không?

| Người tham gia | Kế hoạch | Biên bản 22/12 |
|---|---|---:|
| Khách đặt phòng | Ít nhất 5 người, mỗi người thực hiện hai yêu cầu khác nhau. Ghi tối thiểu 10 phiên tìm kiếm. | 0 |
| Nhân viên | Ít nhất 5 người, có đủ lễ tân, thu ngân và buồng phòng. Ghi ít nhất 5 lượt nhận và 5 lượt trả phòng. | 0 |
| Khảo sát sau thao tác | Ít nhất 10 người riêng biệt, mỗi người một phiếu SUS gồm 10 câu. | 0 |

[Hướng dẫn khảo sát khách và quản lý](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/SUS-Nguyen-Week11/SUS-B2C-MANAGEMENT-WEEK11.md) yêu cầu ít nhất 5 người riêng biệt, không trùng với nhóm vận hành và không thuộc nhóm phát triển. Nhóm vận hành cần ít nhất 5 phiếu. Trải nghiệm của quản lý phục vụ M05. Các tệp mẫu chưa chứng minh số phiếu đã thu. Kịch bản khách được bổ sung cho 29 ca vận hành, gồm 9 ca lễ tân, 11 ca thu ngân và 9 ca buồng phòng. Một người có thể thực hiện nhiều lượt. Khi báo cáo kết quả cần ghi riêng số người, số lượt và số kịch bản đã thử.

## 2. Quy trình quan sát

1. Xác nhận phiên bản, chuẩn bị tài khoản đúng vai trò, đơn và phòng thử độc lập. Dùng thanh toán mô phỏng. Giới thiệu mục đích, quyền dừng và cách lưu dữ liệu trước khi xin đồng ý.
2. Giao mục tiêu và điều kiện đầu vào. Người điều phối quan sát, bấm giờ, ghi số lần gợi ý và đối chiếu kết quả cuối. Nếu gặp trở ngại, ghi lý do trước khi chạy lại với mã lượt mới.
3. Thu phiếu riêng trước khi thảo luận. Chỉ tổng hợp phiếu đủ 10 câu hợp lệ. Đối chiếu số liệu với mã minh chứng và ghi lý do loại dữ liệu nếu có. Lưu riêng các phiên bản để tránh gộp kết quả trước và sau thay đổi.

## 3. Cách tính và ngưỡng đánh giá

| Chỉ số | Cách ghi nhận | Mục tiêu |
|---|---|---|
| M01, tìm và giữ chỗ | Từ lúc khách nhập điều kiện tìm kiếm đầu tiên ở B2C-01 đến khi hiện mã giữ chỗ và trạng thái `PendingPayment`. Dừng đồng hồ trước bước xác nhận đơn. | Tối đa 180 giây mỗi lượt. |
| M02, nhận và trả phòng | REC-05 từ lúc giao mã đơn đến khi khách ở trạng thái đang lưu trú. REC-08 từ yêu cầu trả đến khi hoàn tất và kiểm tra hóa đơn. | Tối đa 120 giây cho từng nghiệp vụ. |
| M04, hoàn thành | Số lượt đạt chia cho tổng lượt đã giao thuộc bốn vai trò. Giữ cả lượt bị chặn và chưa chạy trong mẫu số. Báo thêm tỷ lệ đạt không cần gợi ý. | Ít nhất 85%. |
| M05, khả năng sử dụng | Với mỗi phiếu, câu lẻ lấy điểm trừ 1, câu chẵn lấy 5 trừ điểm. Cộng mười giá trị và nhân 2,5. Lấy trung bình điểm các phiếu hợp lệ. | Ít nhất 68/100, hướng tới 80/100. |
| M06, xử lý buồng phòng | Từ lúc tạo việc sau trả phòng đến khi phòng sạch ở HK-05, gồm cả thời gian đợi nhận việc. | Tối đa 1.800 giây trong mô phỏng. |
| M07, chuyển đổi | Số phiên đã xác nhận đơn chia cho tổng số phiên tìm kiếm hợp lệ đã bắt đầu. Mỗi phiên tính một lần. | Ít nhất 60%. |

Biên bản tuần 11 theo dõi riêng 29 ca của ba vai trò vận hành. Khi tính M04 cho cả bốn vai trò, nhóm cần cộng các lượt đã giao cho khách vào mẫu số và các lượt khách hoàn thành đúng vào tử số. Chỉ tính M07 trên các phiên hợp lệ được giao mục tiêu xác nhận đơn. Phiên khảo sát chỉ yêu cầu giữ chỗ phải được phân loại ngay từ đầu và báo riêng.

Theo [cam kết 19 chỉ số](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md), M03 đo độ chính xác tồn phòng bằng dữ liệu kỹ thuật riêng. Với các ca có giới hạn thời gian, nhóm ghi đúng hoặc sai nghiệp vụ trước, sau đó báo thêm tỷ lệ đúng hạn trên các lượt đã bắt đầu. Điểm SUS là điểm trên thang 100. Không diễn giải thành tỷ lệ phần trăm người hài lòng.

## 4. Dữ liệu diễn tập tự động

Ngày 22/12, trên bản cục bộ `4ac78fa`, lần diễn tập thứ hai đạt 29/29 ca vận hành. Kịch bản tìm phòng ban đầu đạt 8/10 lượt. Một lượt bị giới hạn tần suất và một lượt quá thời gian. Khi chạy lại với khoảng nghỉ 62 giây sau lượt thứ năm, công cụ hoàn thành 10/10 lượt, trung bình 1,47 giây. Hai đợt có cách chạy khác nhau.

Cùng biên bản ghi 5/5 lượt nhận phòng, trung bình 1,17 giây và 5/5 lượt trả phòng kèm hóa đơn, trung bình 1,32 giây. Những thời lượng trên không bao gồm thời gian người dùng đọc, cân nhắc và quyết định. Nhóm chưa sử dụng các số liệu diễn tập để chấm M01, M02 hoặc M04–M07.

## 5. Cải tiến đã có trong mã và cách kiểm tra lại

| Thay đổi | Tác vụ dùng để đánh giá | Dữ liệu cần thu |
|---|---|---|
| [Ảnh bìa và liên kết cơ sở](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/src/app/features/public-booking/public-booking.page.spec.ts) | Giao tên một cơ sở nổi bật có ảnh tương tự một thẻ khác. Đề nghị khách mở trang chi tiết rồi đối chiếu tên. | Cơ sở mở đầu tiên, số lần mở nhầm và số lần cần gợi ý. |
| [Lưu và so sánh tối đa ba cơ sở](https://github.com/GinNgo/hotel-saas-v2/blob/2da218d67a10d17537abf6cf5b62b19b8d3043a5/frontend/src/app/features/public-booking/saved-properties.service.spec.ts) | Chọn hai cơ sở cùng điều kiện và tìm phòng đáp ứng ngân sách. | Giá chọn đúng, thời gian, số lần quay lại kết quả và số lần cần hỗ trợ. |
| [Tìm và lọc phòng trước khi phân trang](https://github.com/GinNgo/hotel-saas-v2/blob/2da218d67a10d17537abf6cf5b62b19b8d3043a5/frontend/src/app/features/housekeeping/housekeeping.page.spec.ts) | Tìm phòng ở tầng khác nằm ngoài trang đầu. | Số lần đổi trang, số lần chọn nhầm và kết quả cuối. |
| [Tính lại ưu đãi khi đổi lịch](https://github.com/GinNgo/hotel-saas-v2/commit/9dc57ab927f411676327dc1dba55ceaad1aa8657) và [hiển thị chi tiết giảm giá](https://github.com/GinNgo/hotel-saas-v2/commit/b0cad3e9c1863c2f74122034436988ec396909f8) | Đổi lịch qua ngày hết hạn, đối chiếu từng khoản với hóa đơn. | Chênh lệch số tiền, loại sai sót và khả năng tự giải thích của thu ngân. |

Các thay đổi xuất phát từ quá trình phát triển và kiểm thử. Chưa có phản hồi trực tiếp để quy kết nguyên nhân hoặc xác nhận mức cải thiện. Trước khi đo, cần đối chiếu bản đang phục vụ với [lịch sử triển khai](36-CI-CD.md).

---

[Danh mục báo cáo ngày 25/12](README.md)
