**TRƯỜNG ĐẠI HỌC CÔNG NGHỆ KỸ THUẬT THÀNH PHỐ HỒ CHÍ MINH**\
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO PHÂN CÔNG CÔNG VIỆC THEO TỪNG THÀNH VIÊN

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)\
**Tên sản phẩm:** LuxeStay Cloud\
**GVHD:** Huỳnh Xuân Phụng\
**Ngày cập nhật:** 24/12/2026\
**Hạn nộp:** 16:48 ngày 25/12/2026\
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)\
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Họ và tên | MSSV | GitHub |
| :-: | :- | :-: | :- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | 24TX810001 | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | 24TX810011 | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | 24TX810025 | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Bảng phân công công việc

| STT | Thành viên | Phạm vi phụ trách | Nội dung công việc |
| :-: | - | - | - |
| 1 | Ngô Võ Tuấn An | Kiến trúc hệ thống, xác thực và bảo mật | Thiết kế kiến trúc đa doanh nghiệp, đa chi nhánh; xác thực Firebase OTP, Google OAuth; phân quyền RBAC Bitmask; cách ly dữ liệu và nhật ký hoạt động. |
| 2 | Ngô Võ Tuấn An | Quản trị nền tảng SaaS | Quản lý doanh nghiệp, chi nhánh, gói dịch vụ và vòng đời đăng ký sử dụng hệ thống. |
| 3 | Ngô Võ Tuấn An | Tích hợp AI | Phát triển chức năng tìm kiếm thông minh, tư vấn lưu trú bằng Gemini API và cơ chế dự phòng. |
| 4 | Ngô Võ Tuấn An | Hạ tầng và triển khai | Xây dựng CI/CD bằng GitHub Actions; triển khai Docker, Caddy trên VPS; tích hợp Prometheus, Grafana và Loki; sao lưu, phục hồi và rollback. |
| 5 | Ngô Võ Tuấn An | Quản lý nhóm và tài liệu | Phân công công việc, tích hợp mã nguồn, rà soát bảo mật, tổng hợp SRS/SDD và báo cáo chung của nhóm. |
| 6 | Nguyễn Khôi Nguyên | Danh mục phòng và bảng giá | Phát triển chức năng quản lý phòng, hạng phòng, bảng giá và chính sách giá. |
| 7 | Nguyễn Khôi Nguyên | Thanh toán và hóa đơn | Xây dựng hóa đơn PDF có mã QR, gửi email hóa đơn, đối soát giao dịch SePay/VietQR và kiểm thử thanh toán. |
| 8 | Nguyễn Khôi Nguyên | Báo cáo và thống kê | Phát triển báo cáo doanh thu, thống kê giao dịch, biểu đồ và chức năng xuất báo cáo PDF/Excel. |
| 9 | Nguyễn Khôi Nguyên | Kiểm thử hiệu năng | Xây dựng kịch bản kiểm thử k6, đo tải API, SignalR và webhook thanh toán; tối ưu hiệu năng truy vấn. |
| 10 | Nguyễn Khôi Nguyên | Giao diện và khả năng sử dụng | Phụ trách giao diện giám sát hệ thống, rà soát WCAG 2.1 AA, độ phủ kiểm thử Frontend và chuẩn bị khảo sát SUS cho nhóm khách hàng, quản lý. |
| 11 | Trần Trọng Tân | Nghiệp vụ lễ tân và đặt phòng | Phát triển quy trình đặt phòng tại quầy, nhận phòng, trả phòng, theo dõi lịch phòng và trạng thái lưu trú. |
| 12 | Trần Trọng Tân | Quản lý buồng phòng | Phát triển quy trình điều phối dọn phòng, chuyển đổi trạng thái phòng và chính sách đệm dọn phòng 30 phút. |
| 13 | Trần Trọng Tân | Thu ngân và hoàn tiền | Phát triển chức năng quản lý ca thu ngân, ghi nhận giao dịch, đối chiếu tiền mặt, phê duyệt và xác nhận chi hoàn tiền D23. |
| 14 | Trần Trọng Tân | Thông báo và quản lý khách hàng | Phát triển thông báo thời gian thực bằng SignalR, hồ sơ khách hàng CRM, SmartLock mô phỏng và kiểm soát sự kiện theo chi nhánh. |
| 15 | Trần Trọng Tân | Kiểm thử và nghiệm thu nghiệp vụ | Xây dựng kiểm thử cách ly chi nhánh, kiểm thử API bằng Bruno, Playwright E2E, đối chiếu tồn phòng và chuẩn bị các kịch bản UAT/KPI/SUS cho nhóm vận hành. |

## 2. Kết quả công việc và sản phẩm bàn giao

### 2.1. Ngô Võ Tuấn An

| Hạng mục | Kết quả |
| - | - |
| Kiến trúc và bảo mật | Xây dựng nền tảng đa doanh nghiệp, xác thực người dùng, phân quyền và kiểm soát truy cập theo doanh nghiệp, chi nhánh. |
| Quản trị nền tảng | Phát triển chức năng quản lý doanh nghiệp, gói dịch vụ và Backend giám sát hệ thống. |
| AI | Kiểm chứng 8/8 truy vấn tìm kiếm và tư vấn lưu trú phù hợp với dữ liệu đối chiếu của hệ thống. |
| CI/CD | Xây dựng pipeline tích hợp, kiểm thử và triển khai hệ thống trên VPS. |
| Sao lưu và phục hồi | Diễn tập phục hồi cơ sở dữ liệu, đối chiếu số lượng bản ghi 8/8 bảng và rollback phiên bản trong 9,923 giây. |
| Quản lý nhóm | Điều phối tích hợp mã nguồn, rà soát tài liệu kỹ thuật, tổng hợp kết quả kiểm thử và báo cáo đề tài. |

**Minh chứng:**

- [Báo cáo cá nhân tuần 10](../BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md).

- [Biên bản kiểm chứng dữ liệu AI – M16](../M16-AI-GROUNDING-VERIFICATION-WEEK11.md).

- [Báo cáo kiểm tra bảo mật OWASP ZAP](../security/OWASP-ZAP-WEEK11.md).

- [Báo cáo diễn tập sao lưu, phục hồi và rollback](../dr/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md).

- [Báo cáo CI/CD](36-CI-CD.md).

### 2.2. Nguyễn Khôi Nguyên

| Hạng mục | Kết quả |
| - | - |
| Danh mục và bảng giá | Phát triển chức năng quản lý phòng, hạng phòng, bảng giá và chính sách giá. |
| Thanh toán và hóa đơn | Xây dựng chức năng hóa đơn PDF, mã QR, gửi email và đối soát giao dịch. |
| Báo cáo doanh thu | Phát triển chức năng thống kê doanh thu, biểu đồ và xuất báo cáo. |
| Tối ưu hiệu năng | Trong đợt stress test 100 người dùng ảo ngày 12/12/2026, p95 của API danh mục tỉnh giảm từ 265,52 ms xuống 54,09 ms, tương ứng 79,6%. |
| Giao diện giám sát | Phụ trách giao diện `/platform-monitoring` và phối hợp tích hợp trên nhánh chung. |
| Khả năng tiếp cận | Rà soát WCAG 2.1 AA, sửa lỗi nhãn liên kết giám sát và chạy kiểm thử hồi quy cục bộ đạt 11/11 ca. |
| Chuẩn bị thực nghiệm | Xây dựng phiếu SUS, công cụ tạo biểu mẫu khảo sát và bảng ghi nhận thời gian tìm kiếm, giữ phòng. |

**Minh chứng:**

- [Báo cáo cá nhân tuần 10](../BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md).

- [Báo cáo cá nhân tuần 11](../BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md).

- [Báo cáo kiểm thử tải trước và sau tối ưu](../load-tests/PUBLIC-SEARCH-BEFORE-AFTER-2026-12-12.md).

- [Báo cáo kiểm tra WCAG 2.1 AA](../a11y/WCAG-21-AA-RETEST-WEEK11.md).

- [Báo cáo độ phủ kiểm thử Frontend](../COVERAGE-M18-FRONTEND-WEEK11.md).

### 2.3. Trần Trọng Tân

| Hạng mục | Kết quả |
| - | - |
| Nghiệp vụ lễ tân | Phát triển các quy trình đặt phòng tại quầy, nhận phòng, trả phòng và quản lý trạng thái lưu trú. |
| Quản lý buồng phòng | Phát triển quy trình dọn phòng, cập nhật trạng thái và kiểm tra chính sách đệm dọn phòng 30 phút. |
| Thu ngân và hoàn tiền | Xây dựng chức năng quản lý ca thu ngân, phê duyệt, xác nhận chi hoàn tiền D23 và kiểm soát giao dịch chi trùng. |
| SignalR và thông báo | Phát triển thông báo thời gian thực và kiểm tra khả năng cách ly sự kiện giữa các chi nhánh. |
| Kiểm thử bảo mật | Xây dựng bộ kiểm thử Cross-Branch Security E2E, kiểm tra quyền truy cập và cập nhật bộ kiểm thử API Bruno. |
| Kiểm thử Playwright | Ngày 22/12/2026, kiểm thử độc lập đạt 19/19 kịch bản trên Local và 5/5 kịch bản trong phạm vi chỉ đọc trên Staging; 14 kịch bản Staging còn lại chưa chạy do điều kiện tài khoản và phân quyền. |
| Đối chiếu tồn phòng | Tái kiểm tra dữ liệu Staging ngày 22/12/2026, ghi nhận 0 trường hợp đặt trùng phòng đang hoạt động và 48/48 cơ sở có cấu hình đệm dọn phòng 30 phút. |
| Kiểm chứng nghiệp vụ | Thực hiện kiểm thử tự động 29/29 ca nghiệp vụ trên Local, gồm 9/9 ca lễ tân, 11/11 ca thu ngân và 9/9 ca buồng phòng. |
| Chuẩn bị thực nghiệm | Xây dựng kịch bản tác vụ, biểu mẫu đo KPI và khảo sát SUS cho nhóm vận hành. |

**Minh chứng:**

- [Báo cáo cá nhân tuần 10](../BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md).

- [Báo cáo cá nhân tuần 11](../BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md).

- [Biên bản kiểm thử Playwright Staging](../uat/PLAYWRIGHT-STAGING-WEEK11-MONITORING-RETEST.md).

- [Biên bản đối chiếu tồn phòng và đệm dọn phòng – M03](../M03-INVENTORY-BUFFER-VERIFICATION-WEEK11.md).

- [Biên bản kiểm chứng kỹ thuật và chuẩn bị UAT](../uat/HUMAN-UAT-KPI-SUS-WEEK11.md).

## 3. Phân công trách nhiệm đối với các chỉ số đánh giá

Căn cứ [Bản cam kết sản phẩm cuối cùng và bộ chỉ số đánh giá](../CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md), nhóm phân công trách nhiệm đối với 19 chỉ số như sau:

| Mã | Nội dung đánh giá | Thành viên phụ trách | Nội dung thực hiện |
| :-: | - | - | - |
| M01 | Thời gian tìm kiếm và giữ phòng | Tân, Nguyên phối hợp | Nguyên chuẩn bị phiên thử trên cổng khách; Tân tổng hợp thời gian từ lúc bắt đầu tìm phòng đến khi giữ phòng thành công. |
| M02 | Thời gian nhận phòng và trả phòng | Tân | Đo thời gian xử lý từng nghiệp vụ tại quầy lễ tân. |
| M03 | Độ chính xác tồn phòng và đệm dọn phòng | Tân | Đối chiếu dữ liệu đặt phòng với PostgreSQL và kiểm tra quy tắc đệm 30 phút. |
| M04 | Tỷ lệ hoàn thành tác vụ UAT | Tân | Tổng hợp kết quả thực hiện các tác vụ theo từng vai trò. |
| M05 | Điểm đánh giá khả năng sử dụng SUS | Nguyên, Tân | Nguyên phụ trách nhóm khách hàng và quản lý; Tân phụ trách nhóm vận hành. |
| M06 | Thời gian xử lý quy trình buồng phòng | Tân | Kiểm tra quy trình chuyển trạng thái Dirty → Cleaning → Clean. |
| M07 | Tỷ lệ hoàn tất đặt phòng | Tân, Nguyên phối hợp | Nguyên chuẩn bị phiên thử trên cổng khách; Tân tổng hợp số lượt đặt phòng được xác nhận trên tổng số phiên tìm kiếm hợp lệ. |
| M08 | Khả năng tiếp cận, đa thiết bị và đa ngôn ngữ | Nguyên, Tân | Nguyên rà soát WCAG; Tân kiểm tra giao diện và nghiệp vụ vận hành trên màn hình 375 × 812 px. |
| M09 | Hiệu năng API ở tải chuẩn 50 VUs | Nguyên, An hỗ trợ | Kiểm thử tải bằng k6 và theo dõi hạ tầng. |
| M10 | Độ ổn định ở mức stress 100 VUs | Nguyên | Đo thời gian phản hồi API và tỷ lệ lỗi dưới tải cao. |
| M11 | Hiệu năng SignalR | Nguyên, Tân phối hợp | Đo thời gian kết nối, tham gia nhóm và kiểm tra thông báo thời gian thực. |
| M11 | VNPay Sandbox/IPN | Nguyên | Kiểm thử kỹ thuật webhook, thời gian xử lý và khả năng chống giao dịch trùng. |
| M12 | Độ sẵn sàng và triển khai tự động | An | Kiểm tra CI/CD, trạng thái dịch vụ, sao lưu, phục hồi và rollback. |
| M13 | Cách ly dữ liệu đa doanh nghiệp và chi nhánh | An, Tân phối hợp | Kiểm soát truy cập và kiểm thử Cross-Branch Security. |
| M14 | Chống đặt trùng phòng và chi trùng hoàn tiền | Nguyên, Tân | Nguyên kiểm tra xử lý giao dịch lặp; Tân kiểm tra quy trình hoàn tiền D23; nhóm phối hợp kiểm thử đặt phòng đồng thời. |
| M15 | Kiểm soát lỗ hổng bảo mật và quét secret | An | Kiểm tra thư viện phụ thuộc, quét secret, OWASP ZAP và cấu hình bảo mật hệ thống. |
| M16 | Độ tin cậy dữ liệu AI | An | Đối chiếu thông tin AI trả về với cơ sở dữ liệu và kiểm tra cơ chế dự phòng. |
| M17 | Tỷ lệ đạt kiểm thử hồi quy tự động | An | Tổng hợp kết quả kiểm thử Backend, Frontend và pipeline CI. |
| M18 | Độ phủ kiểm thử các phân hệ lõi | An, Nguyên phối hợp | An tổng hợp độ phủ các phân hệ Backend; Nguyên phụ trách độ phủ Frontend. |
| M19 | Kiểm thử tự động End-to-End | Tân | Xây dựng, cập nhật và thực hiện các kịch bản Playwright E2E. |

M11 được trình bày thành hai nội dung kiểm thử riêng thuộc cùng một chỉ số. Kết quả kiểm thử kỹ thuật và kết quả thực nghiệm người dùng được ghi nhận riêng trong các báo cáo tương ứng.

## 4. Tài liệu phân công và theo dõi tiến độ

| Nội dung | Tài liệu |
| - | - |
| Phân công công việc và lộ trình phát triển | [ROADMAP-CHI-TIET-3-THANH-VIEN.md](../../team/ROADMAP-CHI-TIET-3-THANH-VIEN.md) |
| Cam kết sản phẩm và bộ chỉ số đánh giá | [CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md](../CAM-KET-SAN-PHAM-VA-METRIC-DE-TAI-578-HCMUTE.md) |
| Lịch sử phát triển mã nguồn | [GitHub Commits](https://github.com/GinNgo/hotel-saas-v2/commits/develop/) |

---

[Danh mục báo cáo ngày 25/12/2026](README.md)
