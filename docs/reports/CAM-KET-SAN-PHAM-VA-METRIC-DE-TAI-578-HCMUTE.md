# BẢN CAM KẾT SẢN PHẨM CUỐI CÙNG VÀ BỘ METRIC ĐÁNH GIÁ

**Trường:** Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh - Khoa Công nghệ Thông tin - Bộ môn Công nghệ Phần mềm  
**Mã đề tài:** 578  
**Tên đề tài:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2 - LuxeStay Cloud)  
**Giảng viên hướng dẫn:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Ngày cam kết:** 12/12/2026  
**Kho mã nguồn GitHub:** [https://github.com/GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [https://luxustay.duckdns.org](https://luxustay.duckdns.org)

| STT | Thành viên | MSSV | GitHub | Vai trò chính |
| :---: | :--- | :---: | :---: | :--- |
| 1 | **Ngô Võ Tuấn An** | `24TX810001` | [`GinNgo`](https://github.com/GinNgo) | Nhóm trưởng: Kiến trúc hệ thống, đa doanh nghiệp, bảo mật, AI, hạ tầng CI/CD và giám sát |
| 2 | **Nguyễn Khôi Nguyên** | `24TX810011` | [`khoinguyen1310`](https://github.com/khoinguyen1310) | Thanh toán, hóa đơn PDF QR, báo cáo doanh thu, kiểm thử tải k6, WCAG và khảo sát SUS |
| 3 | **Trần Trọng Tân** | `24TX810025` | [`trantrongtan096`](https://github.com/trantrongtan096) | Vận hành lễ tân/buồng phòng, hoàn tiền D23, SignalR realtime, ca thu ngân, CRM, SmartLock và Playwright E2E |

---

## 1. Cam kết sản phẩm cuối cùng bàn giao

Đề tài bàn giao hệ thống **Hotel SaaS Platform v2 (LuxeStay Cloud)** kết hợp phần mềm quản lý khách sạn đa chi nhánh (PMS) và cổng đặt phòng trực tuyến (B2C) dùng chung dữ liệu tồn phòng thực tế trên nền tảng **.NET 10** (Clean Architecture + CQRS), **Angular 22**, **PostgreSQL 17** và **SignalR**. Quy mô mã nguồn đã kiểm chứng tại mốc `develop @ ac73798` gồm **38** Domain Entities, **17** EF Core Migrations và **34** WebApi Controllers.

### 1.1. Sản phẩm phần mềm (15 nhóm chức năng cốt lõi)

| STT | Nhóm chức năng | Phạm vi bàn giao cuối cùng | Trạng thái (12/12/2026) |
| :---: | :--- | :--- | :--- |
| 1 | Nền tảng SaaS | Quản trị nhiều doanh nghiệp (`Tenant`) và chi nhánh (`Property`), quản lý gói dịch vụ, hợp đồng và trạng thái hoạt động | Đã triển khai trên Staging |
| 2 | Quản lý khách sạn | Quản lý hạng phòng, phòng vật lý, bảng giá theo khoảng ngày hiệu lực, phụ thu và chính sách lưu trú | Đã triển khai trên Staging |
| 3 | Đặt phòng trực tuyến | Cổng B2C tìm phòng theo 34 tỉnh/thành, khoảng cách GPS/OSM, giữ chỗ 15 phút và tự động giải phóng phòng quá hạn | Đã triển khai trên Staging |
| 4 | Vận hành lễ tân | Nghiệp vụ đặt phòng tại quầy, nhận phòng (Check-in), trả phòng (Check-out) và theo dõi tình trạng lưu trú | Đã triển khai trên Staging |
| 5 | Quản lý buồng phòng | Quy trình `Dirty -> Cleaning -> Clean`, phân công nhân viên, kiểm soát khoảng đệm dọn phòng tối thiểu 30 phút | Đã triển khai trên Staging |
| 6 | Quản lý ca thu ngân | Mở ca, đóng ca (`CashierShift`), ghi nhận thu chi theo ca và đối soát số tiền cuối ca | Đã triển khai trên Staging |
| 7 | Quản lý khách hàng | Hồ sơ khách hàng (`GuestProfile`), lịch sử lưu trú, đánh dấu VIP và cảnh báo danh sách đen khi Check-in | Đã triển khai trên Staging |
| 8 | Thanh toán và hóa đơn | Tiền mặt, chuyển khoản, VietQR/SePay webhook, hóa đơn PDF gắn QR `LookupToken`, gửi email và duyệt/chi hoàn tiền D23 | Đang hoàn tất nghiệm thu hóa đơn PDF/email & đối soát SePay Tuần 10 |
| 9 | Khóa phòng thông minh | Quản lý thiết bị (`SmartLockDevice`), cấp lại và thu hồi mã PIN (`SmartLockAccessLog`) trong phạm vi mô phỏng phần mềm | Đã triển khai mô phỏng & unit test |
| 10 | Dashboard và báo cáo | Dashboard tổng quan, biểu đồ doanh thu và báo cáo xuất file PDF/Excel lọc theo chi nhánh, kỳ hạn và loại phòng | Đã triển khai trên Staging |
| 11 | Ứng dụng AI | AI Smart Search tiếng Việt, AI Concierge và AI Dynamic Pricing (chỉ đề xuất để quản lý duyệt) lấy dữ liệu trực tiếp từ DB | Đang chạy live với `gemini-3.5-flash-lite` |
| 12 | Bảo mật và phân quyền | Cách ly dữ liệu theo `TenantId` và `PropertyId` từ Middleware đến EF Core, Bitmask RBAC tùy chỉnh và `Audit Log` | Đã kiểm thử cô lập & phân quyền |
| 13 | Giao diện người dùng | Giao diện Responsive trên máy tính, máy tính bảng và điện thoại (`375x812`), đa ngôn ngữ Việt/Anh và chế độ sáng/tối | Đang hoàn tất rà soát WCAG 2.1 AA Tuần 10 |
| 14 | Thông báo thời gian thực | Đẩy sự kiện qua `NotificationHub` (SignalR) phân luồng theo đúng phạm vi `TenantId` và `PropertyId` | Đã chạy local; đang đo k6 trên Staging Tuần 10 |
| 15 | Kiểm thử và triển khai | Bộ kiểm thử tự động xUnit, Vitest, Playwright E2E, kịch bản tải k6, GitHub Actions CI/CD, Docker và cụm giám sát PLG | Đang hoàn tất Playwright Staging & k6 stress Tuần 10 |

### 1.2. Hồ sơ tài liệu và minh chứng bàn giao

1. **Tài liệu đặc tả yêu cầu phần mềm (SRS):** Phân tích tác nhân, quy tắc nghiệp vụ, yêu cầu chức năng và phi chức năng.
2. **Tài liệu thiết kế hệ thống (SDD):** Kiến trúc Clean Architecture, sơ đồ ERD (`38` thực thể), đặc tả REST API (`34` controller) và sơ đồ triển khai Docker/VPS.
3. **Tài liệu hướng dẫn cài đặt và vận hành:** Cấu hình môi trường, migration PostgreSQL 17, Docker Compose, GitHub Actions và quy trình rollback VPS.
4. **Báo cáo kiểm thử chức năng, bảo mật và hiệu năng:** Nhật ký chạy xUnit, Vitest, Playwright E2E, kiểm thử cô lập chéo chi nhánh và kịch bản k6.
5. **Biên bản kiểm thử chấp nhận người dùng (UAT):** Kịch bản kiểm thử thực tế trên 4 nhóm vai trò (Khách đặt phòng, Lễ tân, Thu ngân, Buồng phòng).
6. **Báo cáo đo KPI nghiệp vụ và khảo sát SUS:** Bảng bấm giờ thao tác thực tế (`M01`, `M02`), độ chính xác tồn phòng (`M03`) và tối thiểu 10 phiếu khảo sát SUS (`M05`).
7. **Báo cáo tổng kết đồ án:** Đánh giá mức độ đạt mục tiêu theo bộ 19 metric, các hạn chế còn tồn tại và hướng phát triển tiếp theo.

### 1.3. Ranh giới cam kết (Ngoài phạm vi đồ án)

* Không xây dựng đồng bộ tồn phòng hai chiều với các sàn OTA bên ngoài (Booking.com, Agoda, Traveloka).
* Không phát triển ứng dụng di động gốc riêng cho iOS/Android; thiết bị di động thao tác qua giao diện Web Responsive.
* Không hỗ trợ vận hành ngoại tuyến (offline mode) khi thiết bị mất kết nối Internet.
* Chức năng khóa phòng thông minh (`SmartLock`) chỉ dừng ở phạm vi mô phỏng phần mềm, chưa kết nối phần cứng khóa cửa vật lý.
* Đối soát chuyển khoản ngân hàng thực hiện qua SePay webhook khi được cấu hình, không kết nối API trực tiếp với từng ngân hàng.
* Cổng thanh toán VNPay giới hạn trong môi trường Sandbox và kiểm thử kỹ thuật, không bật trực tiếp trên luồng thanh toán thương mại B2C.
* Các chức năng AI chỉ hỗ trợ tìm kiếm, tư vấn và đề xuất giá tham khảo; AI không tự động sửa bảng giá hay xác nhận giao dịch tài chính.

---

## 2. Bộ Metric đánh giá định lượng (19 chỉ số đo lường được)

Tất cả các chỉ số cam kết dưới đây đều gắn với phương pháp đo lường cụ thể, ngưỡng đạt định lượng rõ ràng và minh chứng kiểm chứng thực tế trước khi bảo vệ.

### 2.1. Nhóm A - Nghiệp vụ và trải nghiệm người dùng (M01 - M08)

| Mã | Chỉ số đánh giá | Cách đo và công cụ | Ngưỡng cam kết đạt | Thực trạng hiện tại (12/12/2026) | Minh chứng nghiệm thu |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **M01** | Thời gian tìm kiếm và giữ phòng trực tuyến | Bấm giờ thực tế trên Staging từ lúc bắt đầu tìm phòng đến khi tạo giữ chỗ thành công (>= 10 lượt thử) | `<= 3 phút` / lượt | Đang tiến hành đo UAT Tuần 10 | Bảng ghi thời gian UAT + ảnh chụp màn hình giữ chỗ |
| **M02** | Thời gian thao tác Check-in / Check-out tại quầy | Bấm giờ thực tế từng nghiệp vụ trên màn hình lễ tân tại Staging | `<= 2 phút` / nghiệp vụ | Đang tiến hành đo UAT Tuần 10 | Bảng ghi thời gian UAT vai trò Lễ tân |
| **M03** | Độ chính xác tồn phòng và đệm dọn phòng 30 phút | Đối chiếu dữ liệu phòng trống, đơn đặt phòng và trạng thái phòng với truy vấn PostgreSQL đối chứng | `>= 99%` khớp chính xác | Logic đã kiểm thử tự động qua xUnit | Biên bản đối chiếu UAT + log truy vấn DB |
| **M04** | Tỷ lệ hoàn thành tác vụ trong kiểm thử UAT | Số tác vụ hoàn thành đúng / tổng số tác vụ giao cho 4 vai trò (Khách, Lễ tân, Thu ngân, Buồng phòng) | `>= 85%` | Đang tổng hợp biên bản UAT Tuần 10 | Bảng tổng hợp kết quả UAT từng vai trò |
| **M05** | Điểm đánh giá khả năng sử dụng (SUS) | Khảo sát thang đo chuẩn System Usability Scale (10 câu hỏi) với người dùng trực tiếp trải nghiệm hệ thống | `>= 68 điểm` (mục tiêu `>= 80`), tối thiểu `10` phiếu | Đang thu thập phiếu khảo sát Tuần 10 | Bộ phiếu khảo sát SUS + bảng tính điểm trung bình |
| **M06** | Thời gian xử lý quy trình buồng phòng mô phỏng | Đo từ lúc tạo nhiệm vụ dọn phòng sau trả phòng đến khi nhân viên chuyển `Dirty -> Cleaning -> Clean` | `<= 30 phút` theo quy trình thử nghiệm | Giao diện & SignalR đã xong; đang đo UAT Tuần 10 | Biên bản UAT vai trò Buồng phòng trên màn hình `375x812` |
| **M07** | Tỷ lệ chuyển đổi hoàn tất đặt phòng trong UAT | Số lượt đặt phòng được xác nhận / tổng số phiên tìm kiếm phòng hợp lệ trong kịch bản UAT | `>= 60%` | Đang đo đồng thời với phiên UAT Tuần 10 | Nhật ký phiên thử nghiệm + thống kê đơn phòng Staging |
| **M08** | Khả năng tiếp cận, đa thiết bị và đa ngôn ngữ | Kiểm tra tràn ngang tại `375x812`, rà soát tiêu chí WCAG 2.1 AA trong phạm vi kiểm tra và chạy `i18n.service.spec.ts` | `0` lỗi tràn ngang; đạt tiêu chí WCAG trong phạm vi kiểm tra; `100%` test i18n PASS | `6/6` màn hình vận hành đạt `375x812`; `22/22` test i18n PASS; đang chốt biên bản WCAG Tuần 10 | Kết quả `vitest`, ảnh chụp `375x812` và biên bản WCAG |

### 2.2. Nhóm B - Hiệu năng và độ sẵn sàng hệ thống (M09 - M12)

| Mã | Chỉ số đánh giá | Cách đo và công cụ | Ngưỡng cam kết đạt | Thực trạng hiện tại (12/12/2026) | Minh chứng nghiệm thu |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **M09** | Thời gian phản hồi API mức tải chuẩn 50 VUs | Chạy kịch bản k6 (`load`, ramp lên 50 VUs trong 6 phút) trực tiếp trên Staging | `P95 <= 300 ms`; lỗi HTTP 5xx `= 0%`; k6 checks `= 100%` | Đạt: Province `p95 = 79.86 ms`, Property search `p95 = 114.79 ms`, `15.900/15.900` checks PASS, `0%` 5xx (trong giới hạn `120 req/phút/IP`) | `PUBLIC-SEARCH-LOAD-2026-12-05.md` + JSON k6 |
| **M10** | Độ ổn định mức stress 100 VUs | Chạy kịch bản k6 (`stress`, 100 VUs trong 5 phút) đối chiếu ngưỡng P95/P99 trên Staging | Province `P95 < 200 ms`, `P99 < 400 ms`; Property `P95 < 800 ms`; lỗi 5xx `= 0%` | `P95 = 108.91 ms` đạt, `0%` 5xx; riêng `P99` province `488.31 ms` (> 400 ms) đang tối ưu cache tại commit `d2bec82` để đo lại Tuần 10 | `PUBLIC-SEARCH-STRESS-2026-12-05.md` + báo cáo chạy lại sau tối ưu |
| **M11** | Hiệu năng SignalR Realtime và webhook thanh toán | Chạy `signalr-hub.k6.js` và `vnpay-checkout-ipn.k6.js` đo P95 negotiate/join/IPN và checks bảo mật | `P95` negotiate `< 100 ms`, join `< 200 ms`, IPN `< 300 ms`; checks `= 100%`; lỗi 5xx `= 0%` | Smoke local đạt: SignalR `1.530/1.530` checks (`4.02 ms` / `33.00 ms`), VNPay `300/300` checks (`19.75 ms`), `0` 5xx; đang chạy SignalR lên Staging Tuần 10 | `signalr-summary-smoke.json`, `vnpay-summary-smoke.json` và log Staging |
| **M12** | Độ sẵn sàng dịch vụ và triển khai tự động VPS | Kiểm tra HTTP status qua Caddy và log workflow `.github/workflows/cd-vps.yml` sau mỗi lần deploy | `/health`, `/health/ready`, `/grafana/api/health` trả `HTTP 200`; deploy + `--rollback` hoạt động đúng | Đã vận hành ổn định trên `https://luxustay.duckdns.org` | Log GitHub Actions CD + ảnh chụp Grafana/Prometheus |

### 2.3. Nhóm C - Bảo mật, toàn vẹn dữ liệu và trí tuệ nhân tạo (M13 - M16)

| Mã | Chỉ số đánh giá | Cách đo và công cụ | Ngưỡng cam kết đạt | Thực trạng hiện tại (12/12/2026) | Minh chứng nghiệm thu |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **M13** | Cách ly dữ liệu đa doanh nghiệp và đa chi nhánh | Chạy bộ kiểm thử `CrossBranchSecurityE2ETests.cs` qua HTTP, JWT thật và PostgreSQL thật | `100%` truy cập trái quyền Cross-Tenant / Cross-Branch bị từ chối (`401`/`403`/`404`) | Đạt `7/7` `[Fact]` PASS | Kết quả `dotnet test` + mã nguồn test E2E |
| **M14** | Chống đặt trùng phòng và chi trùng hoàn tiền đồng thời | Kiểm thử đa luồng (`Task.WhenAll`) với khóa giao dịch `pg_advisory_xact_lock` / `FOR UPDATE` và chống trùng IPN | `0` giao dịch ghi trùng hoặc đặt trùng phòng khi nhiều luồng chạy đồng thời | Đạt: `15/15` test hoàn tiền D23 PASS; `75/75` chống trùng IPN và chặn giả `vnp_Amount` PASS | Kết quả `RefundApprovalManagementTests` + k6 summary |
| **M15** | Kiểm soát bề mặt lộ lọt và lỗ hổng thư viện | Quét phụ thuộc (`npm audit --audit-level=critical`), kiểm tra cổng Caddy, gitleaks/secret scan và hiển thị PIN | `0` lỗ hổng `Critical` npm; `/metrics` và `/swagger` trả `403` từ Internet; `0` secret trong Git; `0` hiển thị PIN rõ trên UI | Đạt `0` Critical npm (sau fix `GHSA-v36f-rjg3-3v46`), `/metrics` & `/swagger` đã chặn `403`; đang rà soát các cảnh báo High Tuần 10 | Output `npm audit`, log kiểm tra Caddy và kết quả SmartLock test |
| **M16** | Độ tin cậy dữ liệu AI Smart Search và fallback | Kiểm chứng phản hồi của 3 API AI trên Staging đối chiếu trực tiếp dữ liệu tồn phòng và bảng giá trong DB | `100%` phòng và giá do AI gợi ý khớp DB Backend; có cơ chế fallback khi AI lỗi | Đạt: 3 API AI đang chạy với `gemini-3.5-flash-lite` trên Staging và bám dữ liệu Backend | Báo cáo kiểm thử API AI trên Staging + unit test fallback |

### 2.4. Nhóm D - Chất lượng mã nguồn và kiểm thử tự động (M17 - M19)

| Mã | Chỉ số đánh giá | Cách đo và công cụ | Ngưỡng cam kết đạt | Thực trạng hiện tại (12/12/2026) | Minh chứng nghiệm thu |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **M17** | Tỷ lệ đạt kiểm thử hồi quy tự động | Chạy toàn bộ test Backend (`dotnet test`), Frontend (`vitest`) và build trên GitHub Actions CI | `100%` bài kiểm thử thuộc phạm vi nghiệm thu PASS; `0` lỗi build | Ghi nhận `1.074/1.074` Backend và `955/955` Frontend (`283ec09`) PASS; đang đồng bộ CI sau các chỉnh sửa mới nhất trên `develop` | Log `CI Pipeline` xanh trên nhánh chốt bàn giao |
| **M18** | Độ bao phủ kiểm thử các phân hệ lõi | Đo code coverage bằng Coverlet (`dotnet test --collect:"XPlat Code Coverage"`) và Vitest coverage trên nhóm lõi | `>= 70%` trên nhóm Booking, Pricing, Payments/Refunds, Isolation/RBAC | Đang chạy thống kê bảng coverage tổng hợp Tuần 10 | Báo cáo HTML/XML từ Coverlet và Vitest |
| **M19** | Kiểm thử tự động đầu cuối Playwright E2E | Chạy 3 file spec (17 kịch bản) Playwright (`playwright-e2e.yml`) kiểm tra toàn trình B2C và PMS trên Staging | `100%` kịch bản thuộc phạm vi nghiệm thu PASS | Đạt `13/14` PASS ở mốc Tuần 09; đang chạy đầy đủ luồng có xác thực trên Staging ở Tuần 10 | Log GitHub Actions `playwright-e2e.yml` + ảnh/video trace |

---

## 3. Phân công trách nhiệm hoàn thiện và nghiệm thu theo thành viên

| Thành viên | Sản phẩm cuối cùng phụ trách chính | Metric sở hữu và nghiệm thu |
| :--- | :--- | :--- |
| **Ngô Võ Tuấn An** (`24TX810001`) | Kiến trúc đa doanh nghiệp, xác thực OTP/OAuth, Bitmask RBAC, Audit Log, AI Smart Search/Dynamic Pricing, hạ tầng Docker/Caddy/PLG, CI/CD và hồ sơ SRS/SDD | `M09` (hạ tầng), `M12`, `M13`, `M15`, `M16`, `M17`, `M18` |
| **Nguyễn Khôi Nguyên** (`24TX810011`) | Hóa đơn PDF gắn mã QR, gửi email hóa đơn, đối soát SePay/VietQR, báo cáo doanh thu PDF/Excel, kịch bản tải k6, rà soát WCAG 2.1 AA và khảo sát SUS | `M05`, `M08` (WCAG), `M09`, `M10`, `M11`, `M14` (IPN) |
| **Trần Trọng Tân** (`24TX810025`) | Quy trình lễ tân, buồng phòng (`Dirty -> Cleaning -> Clean` & buffer 30 phút), ca thu ngân, hoàn tiền D23, CRM khách hàng, SmartLock mô phỏng, SignalR, Playwright E2E và UAT vận hành | `M01`, `M02`, `M03`, `M04`, `M05` (phiếu vận hành), `M06`, `M07`, `M08` (`375x812`), `M14` (D23), `M19` |

---

## 4. Điều kiện nghiệm thu bàn giao và cam kết thực hiện

Nhóm cam kết sản phẩm chỉ được xem là hoàn tất bàn giao khi đồng thời thỏa mãn bốn điều kiện sau:

1. Nhánh phát hành (`main`) và nhánh phát triển (`develop`) vượt qua toàn bộ cổng kiểm thử tự động trên CI/CD (`M17`, `M19`) với trạng thái triển khai hoạt động ổn định trên VPS Staging ([https://luxustay.duckdns.org](https://luxustay.duckdns.org)).
2. Đạt 100% các ngưỡng cam kết bảo mật, chống trùng giao dịch và độ tin cậy dữ liệu AI (`M13`, `M14`, `M15`, `M16`).
3. Hoàn tất đo đạc thực nghiệm đầy đủ cho hiệu năng Staging (`M09` - `M11`), bộ KPI nghiệp vụ (`M01` - `M04`, `M06` - `M08`) và tối thiểu 10 phiếu khảo sát SUS (`M05 >= 68`, hướng đến `>= 80`).
4. Nộp đầy đủ 7 nhóm tài liệu bàn giao cùng nhật ký minh chứng thực tế không chứa thông tin nhạy cảm hay dữ liệu giả lập.

**Đại diện nhóm thực hiện**  
*(Ký và ghi rõ họ tên)*  
Ngô Võ Tuấn An  

**Xác nhận của Giảng viên hướng dẫn**  
*(Ký và ghi rõ họ tên)*  
ThS. Huỳnh Xuân Phụng
