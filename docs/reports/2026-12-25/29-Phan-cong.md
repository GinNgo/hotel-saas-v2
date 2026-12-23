# 29. Phân công và kết quả của từng thành viên

Đề tài 578 · Xây dựng Hệ thống Quản lý Khách sạn sử dụng công nghệ Web

Hạn nộp 16:48 ngày 25/12/2026 (giờ Việt Nam) · Số liệu đến 23/12/2026

Ba thành viên cùng phụ trách quy trình từ lúc khách tìm phòng đến khi cơ sở lưu trú chốt doanh thu. Theo [cam kết 19 chỉ số](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md), An phụ trách nền tảng và hạ tầng, Nguyên phụ trách phòng, giá và đối soát, Tân phụ trách vận hành tại cơ sở và kiểm thử đầu cuối. Bảng dưới đây phân biệt phần mỗi người bàn giao với kết quả đo chung của nhóm.

## Công việc và sản phẩm bàn giao

| Thành viên | Công việc chính | Kết quả có thể kiểm tra |
|---|---|---|
| **Ngô Võ Tuấn An** (24TX810001), trưởng nhóm | Xác thực, phân quyền theo doanh nghiệp và chi nhánh, nhật ký hoạt động, tìm kiếm có AI hỗ trợ, triển khai và tài liệu thiết kế | Bổ sung kiểm tra quyền xem trang giám sát. Điều chỉnh bán kính tìm kiếm và lựa chọn thanh toán mô phỏng trong [ccedbb9](https://github.com/GinNgo/hotel-saas-v2/commit/ccedbb99a96e36a97254b9259399adf28b11ae99). Xem [Báo cáo cá nhân tuần 10](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md) và [Biên bản Playwright ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md). |
| **Nguyễn Khôi Nguyên** (24TX810011) | Danh mục phòng, bảng giá, hóa đơn PDF có mã QR, email, đối soát thanh toán, báo cáo doanh thu, đo tải và khả năng tiếp cận | Bổ sung biểu đồ doanh thu và bộ nhớ đệm danh mục tỉnh. Ở tải 100 người dùng ảo, thời gian phản hồi p95 của danh mục tỉnh giảm từ 265,52 xuống 54,09 ms trong đợt ngày 12/12. Xem [Báo cáo cá nhân tuần 10](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md), [d2bec82](https://github.com/GinNgo/hotel-saas-v2/commit/d2bec821d5eaedef2a4f9833951ddde2e0ccc93c) và [báo cáo k6 ngày 12/12](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md). |
| **Trần Trọng Tân** (24TX810025) | Nhận và trả phòng, điều phối buồng phòng, ca thu ngân, hoàn tiền, hồ sơ khách, khóa phòng mô phỏng, thông báo tức thời và kiểm thử | Hoàn thiện quy trình nghiệp vụ và bộ tình huống cho ba vai trò nhân viên. Đợt diễn tập ngày 22/12 chạy thành công 9 ca lễ tân, 11 ca thu ngân và 9 ca buồng phòng. Xem [Báo cáo cá nhân tuần 10](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md), [6d5a80b](https://github.com/GinNgo/hotel-saas-v2/commit/6d5a80bf543830ff4854b780088d5d050574886f) và [báo cáo cá nhân tuần 11](https://github.com/GinNgo/hotel-saas-v2/blob/273a19c5862f8adba3fd4302158fd0cbec8c301b/docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md). |

## Trách nhiệm đối với 19 chỉ số

| Chỉ số | Người phụ trách | Bằng chứng và phạm vi cần đối chiếu |
|---|---|---|
| M01, M02, M04, M06, M07 | Tân | Thời gian giữ chỗ, nhận phòng, trả phòng và dọn phòng. Ghi riêng tỷ lệ hoàn thành tác vụ và tỷ lệ xác nhận đặt phòng trong [thực nghiệm người dùng](37-Thuc-nghiem.md). |
| M03 | Tân | [Đối chiếu tồn phòng và đệm dọn phòng](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md). Kiểm tra thêm trường hợp giữ chỗ vừa hết hạn. |
| M05 | Nguyên và Tân | Nguyên tổng hợp phiếu của khách và tính điểm SUS. Tân tổ chức phần vận hành. [Biên bản UAT ngày 22/12](https://github.com/GinNgo/hotel-saas-v2/blob/273a19c5862f8adba3fd4302158fd0cbec8c301b/docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md) chưa có phiếu người dùng thật. |
| M08 | Nguyên và Tân | Nguyên đối chiếu [tiêu chí WCAG 2.1 AA](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/a11y/WCAG-21-AA-RETEST-WEEK11.md). Tân kiểm tra thao tác trên màn hình 375 × 812 px. |
| M09, M10, M11 | Nguyên, An hỗ trợ hạ tầng M09 | Đo thời gian phản hồi khi tăng tải, kết nối SignalR và thông báo giao dịch. [Mục 35](35-Kiem-thu.md) nêu các ngưỡng còn vượt trong lượt ngày 17/12. |
| M12, M13, M15 | An | [Triển khai](36-CI-CD.md), [diễn tập phục hồi](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md), kiểm tra quyền và [quét thông tin xác thực](34-Chat-luong-ma.md). |
| M14 | Nguyên và Tân | Nguyên kiểm tra xử lý thông báo thanh toán lặp. Tân kiểm tra phê duyệt hoàn tiền D23. Nhóm đối chiếu thêm [kiểm thử đặt phòng đồng thời](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/backend/tests/HotelSaas.Application.Tests/Payments/ConcurrencyBookingStressTests.cs). |
| M16, M17, M18 | An | [Đối chiếu kết quả AI với dữ liệu gốc](https://github.com/GinNgo/hotel-saas-v2/blob/5f643a45bb1ffd46dade6d656b00e4db12775978/docs/reports/M16-AI-GROUNDING-VERIFICATION-WEEK11.md), tổng hợp hồi quy và độ phủ theo từng phiên bản. |
| M19 | Tân | [Biên bản Playwright ngày 17/12](https://github.com/GinNgo/hotel-saas-v2/blob/a34081760d94127e8b67a767656341c4404c7356/docs/reports/uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md) ghi nhận 19/19 ca đạt. Khi đổi phiên bản, cần ghi lại kết quả trên đúng bản trình diễn. |

## Phần việc giao nhau

Khi khách đổi lịch đã áp dụng ưu đãi, nhóm cần kiểm tra cùng một mã đơn ở ba nơi. An đối chiếu quyền truy cập và nhật ký. Nguyên so lại giá từng đêm với tổng hóa đơn. Tân theo dõi trạng thái phòng, thu tiền và hoàn tiền nếu phát sinh. Nhóm dùng cùng phiên bản và giờ giao dịch để tránh đối chiếu hai lần thử khác nhau.

---

[Danh mục báo cáo ngày 25/12](README.md)
