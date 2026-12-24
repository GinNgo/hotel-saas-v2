# 35B. Kết quả kiểm thử trình duyệt theo phiên bản

## Bản K7 sau khi cập nhật máy chủ

Ngày 25/12/2026 lúc 02:33:05, [CD #257](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51652738778/job/159664753246) hoàn tất cập nhật VPS từ nhánh `main` tại [`f5653e52`](https://github.com/GinNgo/hotel-saas-v2/tree/f5653e525b3bf7eff302cb291cecebdb814178b3). Nhóm chạy lại cùng bốn ca trên Chromium, kết thúc lúc 02:33 ngày 25/12. Tệp giao diện đã được xác minh trong [mục 36](36-CI-CD.md).

| Kịch bản | Quan sát | Kết quả |
| --- | --- | --- |
| [Tìm kiếm](https://github.com/GinNgo/hotel-saas-v2/blob/f5653e525b3bf7eff302cb291cecebdb814178b3/frontend/e2e/core-flows.spec.ts#L5) | Danh mục 34 tỉnh, thành, thanh lọc và liên kết đến cơ sở khi lọc theo tỉnh. | Đạt |
| [Chi tiết](https://github.com/GinNgo/hotel-saas-v2/blob/f5653e525b3bf7eff302cb291cecebdb814178b3/frontend/e2e/core-flows.spec.ts#L19) | Mở cơ sở từ danh sách và xem phần chọn phòng. | Đạt |
| [Đổi ngôn ngữ trên màn hình rộng](https://github.com/GinNgo/hotel-saas-v2/blob/f5653e525b3bf7eff302cb291cecebdb814178b3/frontend/e2e/guest-language.spec.ts#L4) | Giữ điều kiện tìm kiếm với chiều rộng 1.440 px. | Đạt |
| [Đổi ngôn ngữ trên điện thoại](https://github.com/GinNgo/hotel-saas-v2/blob/f5653e525b3bf7eff302cb291cecebdb814178b3/frontend/e2e/guest-language.spec.ts#L4) | Giữ điều kiện tìm kiếm với chiều rộng 375 px. | Đạt |

Đợt này đạt **4/4**. Hai đợt ngày 25/12 dùng cùng bốn kịch bản. Nhóm thống kê riêng từng lần để tránh đếm trùng.

## Đợt trước tại 644f454e lúc 02:04

[CD #253](https://github.com/GinNgo/hotel-saas-v2/actions/runs/51618223246/job/159549478030) đã đưa [`644f454e`](https://github.com/GinNgo/hotel-saas-v2/tree/644f454ecff20f0572b20b04726fcfc0464a0b18) lên VPS. Lúc 02:04 ngày 25/12, tệp JavaScript chính trên trang đặt phòng trùng SHA-256 với bản dựng từ commit này. [Mục 36](36-CI-CD.md) ghi cách đối chiếu.

Nhóm chạy bốn ca công khai bằng Chromium từ 02:04 đến 02:06, mỗi ca chạy một lần. Các ca chỉ đọc dữ liệu, không tạo đơn hay thanh toán.

| Mã | Thao tác và kết quả quan sát | Kết quả |
| --- | --- | --- |
| [01](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/e2e/core-flows.spec.ts#L5-L17) | API trả 34 tỉnh, thành. Trang đặt phòng và kết quả lọc tỉnh có thanh lọc và liên kết đến cơ sở. | Đạt |
| [02](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/e2e/core-flows.spec.ts#L19-L26) | Mở cơ sở từ danh sách. Trình duyệt chuyển đến trang chi tiết và hiển thị khu vực chọn phòng. | Đạt |
| [1440 px](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/e2e/guest-language.spec.ts) | Đổi ngôn ngữ trên màn hình rộng và giữ điều kiện tìm kiếm. | Đạt |
| [375 px](https://github.com/GinNgo/hotel-saas-v2/blob/644f454ecff20f0572b20b04726fcfc0464a0b18/frontend/e2e/guest-language.spec.ts) | Đổi ngôn ngữ qua trình đơn trên điện thoại và giữ điều kiện tìm kiếm. | Đạt |

Kết quả **4/4** chỉ bao gồm các ca trên. Đợt này chưa chạy lại các luồng có tài khoản, hết hạn giữ phòng, thu tiền hay nhận và trả phòng. Bốn ca không được cộng vào tổng số của đợt ngày 17/12.

## Kết quả 19 kịch bản ngày 17/12/2026

Ngày 17/12/2026, 19/19 kịch bản đã đạt trên Staging tại [2db3912](https://github.com/GinNgo/hotel-saas-v2/commit/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c). Mã E2E mở kịch bản tự động ở đúng phiên bản kiểm thử. Liên kết UC mở ca nghiệp vụ tương ứng trong hồ sơ thiết kế. Một kịch bản có thể bao phủ một phần của nhiều ca sử dụng.

Thời gian ở cột cuối do công cụ đo, tính bằng mili giây. Dấu chấm phân cách hàng nghìn. Không dùng thời gian này để chấm chỉ số thao tác của người dùng.

| Mã và nguồn | Liên quan | Điều kiện | Thao tác | Kết quả mong đợi | Kết quả | Thời gian |
| --- | --- | --- | --- | --- | --- | --- |
| [E2E-01](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L5) | [UC-40](35A-Ca-nghiep-vu.md#tc-40) | Trang công khai có cơ sở tại TP.HCM | Mở danh mục và tìm với mã tỉnh 79 | Có 34 tỉnh, thành phố, thanh lọc và liên kết cơ sở trên cả hai trang | PASS | 4.197 ms |
| [E2E-02](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L19) | [UC-42](35A-Ca-nghiep-vu.md#tc-42) | Kết quả có ít nhất một cơ sở | Chọn kết quả đầu tiên | Đúng trang chi tiết, có tiêu đề và phần chọn phòng | PASS | 2.879 ms |
| [E2E-03](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L29) | [UC-44](35A-Ca-nghiep-vu.md#tc-44) | Khách đã xác thực, hạng còn trống, ưu đãi hợp lệ | Áp dụng ưu đãi rồi tạo đơn giữ | Hệ thống ghi nhận đơn giữ trong 15 phút | PASS | 4.082 ms |
| [E2E-04](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L80) | [UC-60](35A-Ca-nghiep-vu.md#tc-60) | Có đơn thử và chế độ thanh toán thử | Xem kênh thanh toán, kiểm tra liên kết trả về cũ và thông báo thử | Hiện VietQR, xử lý tương thích đường dẫn cũ và thông báo theo cấu hình thử | PASS | 2.755 ms |
| [E2E-05](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L171) | [UC-10](35A-Ca-nghiep-vu.md#tc-10) | Chủ doanh nghiệp có nhiều chi nhánh | Đăng nhập, tải lại ở cấp chuỗi rồi kiểm tra phiên không hợp lệ | Giữ phạm vi toàn chuỗi khi phiên hợp lệ và từ chối phiên không hợp lệ | PASS | 4.275 ms |
| [E2E-06](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L193) | [UC-27](35A-Ca-nghiep-vu.md#tc-27) · [UC-28](35A-Ca-nghiep-vu.md#tc-28) · [UC-29](35A-Ca-nghiep-vu.md#tc-29) | Lễ tân có phòng đủ điều kiện | Tạo đơn tại quầy, nhận rồi trả phòng | Trạng thái đơn chuyển lần lượt theo ba thao tác | PASS | 8.119 ms |
| [E2E-07](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L263) | [UC-32](35A-Ca-nghiep-vu.md#tc-32) · [UC-34](35A-Ca-nghiep-vu.md#tc-34) | Có phòng thử và việc dọn chưa được nhận | Tự nhận rồi hoàn tất việc | Ghi đúng người nhận và chuyển việc sang hoàn tất | PASS | 4.839 ms |
| [E2E-08](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L274) | [UC-65](35A-Ca-nghiep-vu.md#tc-65) · [UC-67](35A-Ca-nghiep-vu.md#tc-67) | Quản lý có yêu cầu hoàn tiền D23 | Duyệt rồi chi hoàn hai lần cho cùng yêu cầu | Chỉ phát sinh một lượt chi hợp lệ | PASS | 5.200 ms |
| [E2E-09](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L295) | [UC-19](35A-Ca-nghiep-vu.md#tc-19) | Có quản trị nền tảng và lễ tân | Đọc danh sách tài khoản và doanh nghiệp với từng vai trò | Chỉ quản trị nền tảng đọc được dữ liệu quản trị | PASS | 5.973 ms |
| [E2E-10](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/core-flows.spec.ts#L324) | [UC-19](35A-Ca-nghiep-vu.md#tc-19) | Lễ tân chỉ được giao một cơ sở | Kiểm tra thao tác ở chi nhánh khác | Từ chối truy cập ngoài phạm vi phân công | PASS | 3.032 ms |
| [E2E-11](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/housekeeping-crm.spec.ts#L4) | [UC-34](35A-Ca-nghiep-vu.md#tc-34) | Hai phiên của lễ tân và buồng phòng cùng cơ sở | Cập nhật việc ở một phiên, quan sát phiên kia | Đồng bộ sự kiện mà không cần tải lại | PASS | 9.587 ms |
| [E2E-12](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/housekeeping-crm.spec.ts#L53) | [UC-36](35A-Ca-nghiep-vu.md#tc-36) | Hồ sơ khách thiếu số điện thoại | Mở hồ sơ, thay nhãn VIP và danh sách cảnh báo rồi đọc lại | Đọc được hồ sơ và lưu đúng hai thay đổi | PASS | 5.822 ms |
| [E2E-13](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/platform-monitoring.spec.ts#L14) | [UC-06](35A-Ca-nghiep-vu.md#tc-06) | Quản trị nền tảng đã đăng nhập | Mở trang giám sát, quan sát giao diện và API | Đọc được trạng thái, không có 5xx hay lỗi chưa xử lý | PASS | 4.174 ms |
| [E2E-14](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/platform-monitoring.spec.ts#L73) | [UC-06](35A-Ca-nghiep-vu.md#tc-06) · [UC-19](35A-Ca-nghiep-vu.md#tc-19) | Phiên ẩn danh, chủ doanh nghiệp và lễ tân | Yêu cầu trang giám sát với từng phiên | API trả 401 khi chưa đăng nhập và 403 với tài khoản thiếu quyền | PASS | 2.786 ms |
| [E2E-15](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/week9-operations.spec.ts#L14) | [UC-71](35A-Ca-nghiep-vu.md#tc-71) · [UC-72](35A-Ca-nghiep-vu.md#tc-72) · [UC-73](35A-Ca-nghiep-vu.md#tc-73) | Quản lý có quyền mở ca và bộ dữ liệu thử | Mở ca, đối chiếu tiền mặt dự kiến, đóng ca | Thành công ở cả ba bước, số dự kiến phản ánh giao dịch thử | PASS | 4.018 ms |
| [E2E-16](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/week9-operations.spec.ts#L61) | [UC-36](35A-Ca-nghiep-vu.md#tc-36) | Có hồ sơ lưu trú thử | Cập nhật cảnh báo rồi truy vấn lại hồ sơ | Lưu nhãn và hiển thị cảnh báo | PASS | 3.961 ms |
| [E2E-17](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/week9-operations.spec.ts#L102) | [UC-37](35A-Ca-nghiep-vu.md#tc-37) | Thiết bị mô phỏng đã cấu hình | Lưu thiết bị, thử kết nối và xem nhật ký | Kết nối mô phỏng thành công, không lộ mã PIN trong nhật ký | PASS | 4.952 ms |
| [E2E-18](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/week9-operations.spec.ts#L148) | [UC-68](35A-Ca-nghiep-vu.md#tc-68) · [UC-70](35A-Ca-nghiep-vu.md#tc-70) | Có hóa đơn và chế độ SMTP thử | Xem bản in A4, gọi chức năng gửi thư | Mở được hộp xem trước và phản hồi đúng chế độ gửi đã cấu hình | PASS | 9.091 ms |
| [E2E-19](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e/week9-operations.spec.ts#L218) | [UC-25](35A-Ca-nghiep-vu.md#tc-25) · [UC-40](35A-Ca-nghiep-vu.md#tc-40) | Màn hình 375 × 812 và phiên quản lý | Duyệt các trang vận hành và đặt phòng trong kịch bản | Không tràn ngang hoặc có lỗi 403 ngoài dự kiến | PASS | 11.055 ms |

Nguồn đối chiếu gồm [biên bản Playwright ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md), [cấu hình Playwright](https://github.com/GinNgo/hotel-saas-v2/blob/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/playwright.config.ts) và [toàn bộ mã E2E](https://github.com/GinNgo/hotel-saas-v2/tree/2db3912d01c58ad1f900f17ccbf0bd8d68a9a67c/frontend/e2e). Xem [báo cáo kiểm thử](35-Kiem-thu.md) để biết phạm vi của các lần chạy khác.

---

[Danh mục báo cáo](README.md)
