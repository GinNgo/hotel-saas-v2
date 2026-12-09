**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ CÂU LỆNH THỰC HIỆN TUẦN 09

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Software as a Service – phần mềm cung cấp dạng dịch vụ) — Hotel SaaS Platform v2  
**GVHD (Giảng viên hướng dẫn):** ThS. Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 01/12/2026 – 09/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm (Staging):** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc mã nguồn:** `develop` [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), `main` [`82fd642`](https://github.com/GinNgo/hotel-saas-v2/commit/82fd642) (tài liệu cập nhật tới `develop` [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9), `main` [`a711ddf`](https://github.com/GinNgo/hotel-saas-v2/commit/a711ddf))  
**Báo cáo tiến độ:** [BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md](BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md)

Các câu lệnh trong tài liệu này được tổng hợp theo từng nhiệm vụ thực tế từ quá trình làm việc Tuần 09, không phải bản chép nguyên văn toàn bộ cuộc trao đổi với AI (Artificial Intelligence – trí tuệ nhân tạo). Tên công cụ và mô hình được ghi theo khai báo của từng thành viên. Các số liệu kiểm thử là kết quả nhóm ghi nhận tại từng mốc thực hiện, không gộp kết quả kiểm thử cục bộ vào tổng số kiểm thử tự động CI (Continuous Integration).

---

## 1. Ngô Võ Tuấn An (`24TX810001`)

**Vai trò:** Nhóm trưởng, chuẩn bị cơ sở dữ liệu nền tảng, giao diện đa ngôn ngữ, bảo mật thư viện, cấu hình AI trên Staging và tích hợp mã nguồn toàn nhóm.

### Ô 1. Công cụ AI

Google Antigravity.

### Ô 2. Phiên bản / mô hình

Gemini 4 Neon.

### Ô 3. Câu lệnh đã sử dụng (prompt)

1. **Ổn định giao diện đặt phòng và làm sạch dữ liệu kiểm thử k6 (01–03/12):**
   - Rà soát các cơ sở lưu trú giả lập phục vụ kiểm thử tải k6 còn hiển thị trên trang đặt phòng công khai và lọc bỏ khỏi kết quả tìm kiếm.
   - Bổ sung bộ lọc theo bán kính, hiển thị bản đồ OpenStreetMap, sửa lỗi tràn thanh tiêu đề trên màn hình điện thoại và sửa lỗi lệch tháng theo múi giờ Việt Nam trong bài kiểm thử tổng hợp công nợ.
2. **Chuẩn bị cơ sở dữ liệu nền tảng – Bước 0:**
   - Tạo bốn thực thể đa doanh nghiệp gồm `GuestProfile` (hồ sơ khách hàng), `CashierShift` (ca thu ngân), `SmartLockDevice` (thiết bị khóa phòng thông minh) và `SmartLockAccessLog` (nhật ký mã PIN khóa phòng).
   - Bổ sung ba kiểu liệt kê (enum), bốn tệp cấu hình EF Core (Entity Framework Core), bộ lọc truy vấn theo doanh nghiệp trong `ApplicationDbContext` và tạo bản cập nhật cấu trúc cơ sở dữ liệu (migration) `AddGuestProfileCashierShiftAndSmartLock`.
3. **Xây dựng chức năng đa ngôn ngữ Tiếng Việt/Tiếng Anh và chế độ sáng/tối:**
   - Xây dựng `I18nService` (i18n – đa ngôn ngữ hóa giao diện) bằng Angular Signals, `TranslatePipe` (`| t`), thành phần chọn ngôn ngữ `LanguageSwitcherComponent` và bài kiểm thử đối chiếu khóa dịch `i18n.service.spec.ts`.
   - Gắn nút chuyển ngôn ngữ vào `AdminLayout`, `GuestLayout`, `AuthLayout`; chuyển nhãn hiển thị trên các màn hình đăng nhập, quản trị tài khoản nền tảng, doanh nghiệp, nhật ký kiểm toán, trạng thái sẵn sàng và quản trị hệ thống sang từ điển dịch; dùng biến CSS theo ngữ nghĩa cho chế độ Sáng/Tối.
4. **Quy trình Playwright tự động, cập nhật tài liệu thiết kế và sửa lỗ hổng thư viện:**
   - Tạo tệp `.github/workflows/playwright-e2e.yml` để chạy kiểm thử đầu cuối (E2E – End-to-End) trên GitHub Actions, cập nhật ba tài liệu thiết kế phần mềm (SDD – Software Design Document) `01-erd`, `06-api-design`, `08-deployment-diagram`.
   - Rà soát cách cập nhật `websocket-driver` trong `frontend/package-lock.json` để xử lý cảnh báo bảo mật mức nghiêm trọng `GHSA-v36f-rjg3-3v46` mà không làm lỗi các thư viện phụ thuộc khác.
5. **Tích hợp mã nguồn, cấu hình Gemini trên Staging và tổng hợp báo cáo:**
   - Hợp nhất các nhánh cá nhân bằng `--no-ff`, giữ nguyên thông tin tác giả gốc và gắn `Co-authored-by:` cho các phần phối hợp giai đoạn 2 (`8f46375`, `1ab6aae`).
   - Cập nhật `GeminiAiClient.cs`, `GeminiOptions.cs` và tệp cấu hình triển khai sang mô hình mặc định `gemini-3.5-flash-lite`, giới hạn tham số `thinkingConfig` chỉ gửi cho dòng `gemini-2.5-*`, kiểm tra trực tiếp trên Staging và tổng hợp báo cáo Tuần 09.

### Ô 4. Nội dung AI tạo ra

- Mã nguồn lọc dữ liệu kiểm thử k6 trên cổng đặt phòng, bộ lọc bán kính/OpenStreetMap, sửa lỗi múi giờ bài kiểm thử công nợ.
- Bốn thực thể, bốn tệp cấu hình EF Core và bản cập nhật cấu trúc cơ sở dữ liệu `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
- Khung đa ngôn ngữ `frontend/src/app/core/i18n`, nút chuyển ngôn ngữ và phần áp dụng bản dịch trên 20 tệp thuộc khung giao diện, xác thực và quản trị.
- Tệp quy trình `.github/workflows/playwright-e2e.yml`, phần cập nhật tài liệu SDD, phần chỉnh sửa `GeminiAiClient.cs`, `GeminiOptions.cs`, các tệp Docker Compose triển khai mô hình mới, mã nguồn phối hợp giai đoạn 2 (`8f46375`, `1ab6aae`) và bản nháp báo cáo Tuần 09.

### Ô 5. Phần sinh viên đã sửa / hoàn thiện

- Kiểm tra toàn bộ thay đổi trên nhánh sao lưu `feat/luxestay-ui-darkmode-and-bridge @ 593e83b`, bảo đảm không để lộ khóa bí mật vào mã nguồn (phương án xử lý dứt điểm nhánh này để sang Tuần 10).
- Chạy `npm audit fix` không kèm `--force` để giữ tương thích với thư viện Firebase; kiểm tra `npm audit --audit-level=critical` trả mã thoát `0` (xác nhận hết cảnh báo mức nghiêm trọng; các cảnh báo mức cao `high` còn lại được đưa vào kế hoạch Tuần 10).
- Cấu hình `GEMINI_API_KEY` trong GitHub Secrets và tự kiểm tra trực tiếp API Google AI Studio: phát hiện `gemini-2.5-flash` trả `HTTP 404` và `gemini-3.5-flash-lite` báo lỗi nếu gửi kèm `thinkingConfig`, từ đó sửa mã nguồn và triển khai lên Staging tại `main @ 82fd642` ([PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48), [CD 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681)). Kiểm tra ngày `09/12/2026` xác nhận cả 3 API AI trả `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`; đồng thời kiểm tra lại `/health`, `/health/ready` (`200`), `/metrics`, `/swagger` (`403`), `/api/metrics`, `/api/swagger` (`401`).
- Đối chiếu kết quả CI [48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) tại `283ec09` đạt `1.074/1.074` bài kiểm thử máy chủ và `955/955` bài kiểm thử giao diện; ghi nhận rõ các phần chưa hoàn tất trên Staging (k6 SignalR, dữ liệu hóa đơn mẫu cho PDF/email/VietQR và chạy Playwright có đăng nhập) để chuyển sang Tuần 10.

**Minh chứng GitHub:**
- Giao diện đặt phòng và làm sạch dữ liệu thử nghiệm: [`4e4f18d`](https://github.com/GinNgo/hotel-saas-v2/commit/4e4f18d), [`114ba4b`](https://github.com/GinNgo/hotel-saas-v2/commit/114ba4b), [`a2707b2`](https://github.com/GinNgo/hotel-saas-v2/commit/a2707b2), [`e327407`](https://github.com/GinNgo/hotel-saas-v2/commit/e327407), [`e0459fe`](https://github.com/GinNgo/hotel-saas-v2/commit/e0459fe), [`a9ae747`](https://github.com/GinNgo/hotel-saas-v2/commit/a9ae747), [`994ee3f`](https://github.com/GinNgo/hotel-saas-v2/commit/994ee3f), [`3d00abb`](https://github.com/GinNgo/hotel-saas-v2/commit/3d00abb).
- Bước 0, đa ngôn ngữ, Playwright CI và bảo mật: [`10de337`](https://github.com/GinNgo/hotel-saas-v2/commit/10de337), [`796977c`](https://github.com/GinNgo/hotel-saas-v2/commit/796977c), [`b85500f`](https://github.com/GinNgo/hotel-saas-v2/commit/b85500f), [`18a17ab`](https://github.com/GinNgo/hotel-saas-v2/commit/18a17ab), [`09fb24f`](https://github.com/GinNgo/hotel-saas-v2/commit/09fb24f), [`f3544ee`](https://github.com/GinNgo/hotel-saas-v2/commit/f3544ee).
- Phối hợp giai đoạn 2, triển khai và báo cáo: [`8f46375`](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375), [`1ab6aae`](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae), [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), [`82fd642`](https://github.com/GinNgo/hotel-saas-v2/commit/82fd642), [`da7ae18`](https://github.com/GinNgo/hotel-saas-v2/commit/da7ae18), [`1d0ef89`](https://github.com/GinNgo/hotel-saas-v2/commit/1d0ef89), [`0c7cf95`](https://github.com/GinNgo/hotel-saas-v2/commit/0c7cf95), [`94e6fc9`](https://github.com/GinNgo/hotel-saas-v2/commit/94e6fc9).

---

## 2. Nguyễn Khôi Nguyên (`24TX810011`)

**Vai trò:** Kiểm thử tải bằng k6, biểu đồ doanh thu, khu vực gợi ý giá phòng và khả năng tiếp cận giao diện.

### Ô 1. Công cụ AI

ChatGPT / Codex và Kiro.

### Ô 2. Phiên bản / mô hình

GPT-6 (Codex) và Claude Opus 5.5.

### Ô 3. Câu lệnh đã sử dụng (prompt)

1. **Kiểm thử tải chức năng tìm kiếm phòng công khai (nhánh cá nhân `e4c4d37`):**
   - Cập nhật kịch bản `scripts/load-tests/public-search.k6.js` và tập lệnh chạy trên PowerShell/Bash để đo tải trực tiếp trên Staging ở hai mức: tải thường (`load`, 50 người dùng ảo) và tải cao (`stress`, 100 người dùng ảo).
   - Thống kê số liệu thời gian phản hồi (`p95`, `p99`), số yêu cầu bị giới hạn tốc độ (`HTTP 429`) và xuất báo cáo kiểm thử.
2. **Biểu đồ doanh thu, gợi ý giá và khả năng tiếp cận giao diện (nhánh cá nhân `4f59ac5`, `eaaf722`, `6c9f1f8`):**
   - Xây dựng thành phần `RevenueChartsComponent` bằng Chart.js cho trang tổng quan (`Dashboard`) và báo cáo (`Reports`), bổ sung bảng số liệu thay thế hỗ trợ trình đọc màn hình.
   - Bổ sung khu vực gợi ý điều chỉnh giá phòng bằng AI trên trang quản lý giá (`Rates`), rà soát nhãn ARIA (thuộc tính hỗ trợ trình đọc màn hình) và thứ tự điều hướng bàn phím.
3. **Sửa lỗi chú thích biểu đồ và đối soát cơ sở dữ liệu (nhánh cá nhân `8c89a1d`):**
   - Xử lý lỗi TypeScript khi giá trị trục Y trong chú thích biểu đồ Chart.js có thể là `null` (`number | null`).
   - Đối chiếu dữ liệu thực tế trên Staging ở chế độ chỉ đọc và tổng hợp báo cáo cá nhân Tuần 09.
4. **Phối hợp hoàn thiện với An sau Bước 0 (`8f46375`, hợp nhất tại `a7e8892`):**
   - Hoàn thiện bộ từ điển `catalog-reports.{vi,en}.ts`, áp dụng bản dịch cho 5 màn hình (`reports`, `dashboard`, `rates`, `room-types`, `promotions`).
   - Bổ sung hộp thoại xác nhận áp dụng giá đề xuất (hỗ trợ `role="dialog"`, đóng bằng phím `Escape`, cảnh báo khi mức thay đổi giá `>= 20%`) và chỉnh cách kiểm tra tiêu đề `x-total-count` không phân biệt hoa/thường trong kịch bản k6.

### Ô 4. Nội dung AI tạo ra

- Kịch bản k6 cập nhật, thành phần `RevenueChartsComponent` kèm bài kiểm thử đơn vị và khu vực gợi ý giá trên `rates.page.ts`.
- Phương án xử lý chú thích biểu đồ khi giá trị là `null` và bản nháp báo cáo cá nhân Tuần 09.
- Sau Bước 0, AI hỗ trợ phần từ điển `catalog-reports.{vi,en}.ts`, hộp thoại xác nhận áp dụng giá và cảnh báo mức chênh lệch `>= 20%` (phần này thực hiện phối hợp cùng nhóm trưởng, có ghi `Co-authored-by:`).

### Ô 5. Phần sinh viên đã sửa / hoàn thiện

- Trực tiếp sửa lỗi TypeScript khi chú thích biểu đồ Chart.js nhận giá trị `null` bằng cách hiển thị dấu gạch ngang (`8c89a1d`), sau đó biên dịch và chạy lại kiểm thử trên nhánh cá nhân.
- Tự đối chiếu số liệu k6 trên Staging: mức tải thường (50 người dùng ảo) đạt ngưỡng với `p95` API danh mục tỉnh `79,86 ms` và `p95` tìm kiếm thành công `114,79 ms`, nhưng ghi nhận rõ 3.860 phản hồi `HTTP 429` do giới hạn tốc độ (nên chỉ số `0% lỗi HTTP` của k6 không có nghĩa mọi yêu cầu đều trả `HTTP 200`). Mức tải cao (100 người dùng ảo) có `p99` API danh mục tỉnh là `488,31 ms`, vượt ngưỡng `400 ms` và chưa đạt.
- Kiểm tra cơ sở dữ liệu Staging ở chế độ chỉ đọc ngày `05/12/2026`, xác nhận có 15 đơn đặt phòng, 6 giao dịch thanh toán và `0` hóa đơn nên ghi rõ chưa thể nghiệm thu xuất PDF có mã QR, gửi thư điện tử qua SMTP và đối soát VietQR qua SePay; chưa xong biên bản WCAG 2.1 AA (chuẩn khả năng tiếp cận giao diện web mức AA) — toàn bộ chuyển sang Tuần 10.
- Sau khi phối hợp tại `8f46375`, kiểm tra lại cú pháp `node --check scripts/load-tests/public-search.k6.js` và `67/67` bài kiểm thử Vitest trong phạm vi các màn hình liên quan (không cộng vào tổng số CI).

**Minh chứng GitHub:**
- Nhánh cá nhân: [`e4c4d37`](https://github.com/GinNgo/hotel-saas-v2/commit/e4c4d37), [`4f59ac5`](https://github.com/GinNgo/hotel-saas-v2/commit/4f59ac5), [`eaaf722`](https://github.com/GinNgo/hotel-saas-v2/commit/eaaf722), [`6c9f1f8`](https://github.com/GinNgo/hotel-saas-v2/commit/6c9f1f8), [`8c89a1d`](https://github.com/GinNgo/hotel-saas-v2/commit/8c89a1d); hợp nhất qua [`79ce34e`](https://github.com/GinNgo/hotel-saas-v2/commit/79ce34e).
- Phối hợp sau Bước 0: [`8f46375`](https://github.com/GinNgo/hotel-saas-v2/commit/8f46375), hợp nhất tại [`a7e8892`](https://github.com/GinNgo/hotel-saas-v2/commit/a7e8892) (`Co-authored-by: Nguyễn Khôi Nguyên`).
- [Báo cáo cá nhân Tuần 09](BAO-CAO-TUAN-9-NGUYEN-KHOI-NGUYEN-24TX810011.md), [Báo cáo kiểm thử tải thường](load-tests/PUBLIC-SEARCH-LOAD-2026-12-05.md), [Báo cáo kiểm thử tải cao](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md).

---

## 3. Trần Trọng Tân (`24TX810025`)

**Vai trò:** Nghiệp vụ vận hành (ca thu ngân, hồ sơ khách hàng, khóa phòng thông minh), đa ngôn ngữ vận hành và kiểm thử đầu cuối bằng Playwright.

### Ô 1. Công cụ AI

Google Antigravity và OpenAI Codex.

### Ô 2. Phiên bản / mô hình

Gemini 4 Neon và GPT-6 Astra.

### Ô 3. Câu lệnh đã sử dụng (prompt)

1. **Rà soát phạm vi công việc khi chưa có Bước 0 (OpenAI Codex / GPT-6 Astra):**
   - Đối chiếu kế hoạch Tuần 09, tách rõ các tệp được phép sửa để chuẩn bị trước phần xử lý độc lập và các phần phải chờ nhóm trưởng hợp nhất cơ sở dữ liệu, khung đa ngôn ngữ.
2. **Giai đoạn 1 – Chuẩn bị nghiệp vụ ca thu ngân, hồ sơ khách hàng và khóa phòng thông minh (Google Antigravity / Gemini 4 Neon, `0791dbb`):**
   - Viết `CashierShiftReconciliationCalculator`, `CashierShiftValidationRules`, `GuestProfileValidationRules`, `SmartLockPinMasker`, `SmartLockDeviceValidationRules` kèm 64 bài kiểm thử xUnit (hỗ trợ khách không có số điện thoại, che số căn cước công dân/hộ chiếu dạng `********1234`, không hiển thị mã PIN nguyên bản).
   - Viết 3 thành phần giao diện Angular (`CashierShiftPanel`, `GuestProfileForm`, `SmartLockDrawer`) kèm 12 bài kiểm thử Vitest; rà soát 1.143 chuỗi văn bản, chuẩn bị 353 cặp khóa dịch Việt/Anh; kiểm tra 6 trang vận hành trên khổ điện thoại `375×812` và viết 2 kịch bản Playwright `W9-04`, `W9-05` trong `week9-operations.spec.ts`.
3. **Giai đoạn 2 – Phối hợp kết nối đầu cuối sau Bước 0 (`1ab6aae`, hợp nhất tại `7feaa16`):**
   - Kết nối phần chuẩn bị với máy chủ qua các lệnh ghi và truy vấn đọc theo mô hình CQRS (Command Query Responsibility Segregation) và 3 bộ điều khiển API `CashierShiftsController`, `GuestsController`, `SmartLocksController` (đọc/ghi `GuestProfiles`, ghi `SmartLockAccessLogs` khi cấp lại/thu hồi PIN).
   - Nối dịch vụ và giao diện vào `/payments`, `/guests`, `/rooms`, hoàn thiện từ điển `operations.{vi,en}.ts` và bổ sung 3 kịch bản Playwright `W9-01`, `W9-02`, `W9-03` (có ghi `Co-authored-by:`).

### Ô 4. Nội dung AI tạo ra

- Các lớp tính toán và kiểm tra dữ liệu độc lập, 3 thành phần giao diện Angular, 76 bài kiểm thử đơn vị mới (64 máy chủ + 12 giao diện), bảng rà soát 1.143 chuỗi văn bản, bản nháp 353 cặp khóa dịch, 2 kịch bản Playwright `W9-04`, `W9-05` và bản nháp báo cáo cá nhân giai đoạn 1 (`0791dbb`).
- Sau Bước 0, AI hỗ trợ viết các lớp xử lý CQRS, bộ điều khiển API, dịch vụ và giao diện kết nối đầu cuối, từ điển `operations.{vi,en}.ts` và 3 kịch bản `W9-01..03` (ghi rõ đồng tác giả tại `1ab6aae`).

### Ô 5. Phần sinh viên đã sửa / hoàn thiện

- Rà soát cơ chế bảo vệ dữ liệu cá nhân và mã PIN trong phạm vi công việc: danh sách khách không hiển thị số căn cước công dân/hộ chiếu nguyên bản; `SmartLockPinMasker`, `GetSmartLockAccessLogsQuery` và `SmartLockDrawer` chỉ trả `MaskedPin` đã che (không thay thế bước kiểm tra bảo mật toàn hệ thống ở Tuần 10).
- Kiểm tra 17 tệp thay đổi trên nhánh giai đoạn 1 (`0791dbb`), ghi nhận `1.065/1.065` bài kiểm thử máy chủ, `922/922` bài giao diện Vitest (`78/78` tệp), 6 trang giao diện điện thoại `375×812` không tràn ngang (`0 px`) và 2 kịch bản `W9-04`, `W9-05` đạt ở môi trường cục bộ.
- Ghi nhận rõ hai giới hạn còn tồn tại: Luồng 06 (`core-flows.spec.ts:177`) bị phụ thuộc mốc giờ cố định `14:00` và `W9-04` trả kết quả gửi email `sent: false`, do đó chưa khẳng định toàn bộ 17 kịch bản hay luồng gửi email đã đạt trên Staging.
- Sau khi phối hợp giai đoạn 2 (`1ab6aae`), kiểm tra lại cơ chế tách dữ liệu giữa các doanh nghiệp (`ICurrentTenantService`) và phân quyền `[RequirePermission]` trên các API mới; chạy kiểm thử trong phạm vi thay đổi đạt `206/206` bài `Application.Tests`, `8/8` bài `WebApi.Tests` và `102/102` bài Vitest trên 8 tệp (không cộng vào tổng số CI).
- Từ `01–04/12`, rà soát và chuẩn hóa bộ báo cáo, khai báo AI Tuần 07–08 (`23` commit tài liệu, tách biệt với commit lập trình giai đoạn 1).

**Minh chứng GitHub:**
- Giai đoạn 1: [`0791dbb`](https://github.com/GinNgo/hotel-saas-v2/commit/0791dbb), hợp nhất qua [`352ec1f`](https://github.com/GinNgo/hotel-saas-v2/commit/352ec1f).
- Phối hợp giai đoạn 2: [`1ab6aae`](https://github.com/GinNgo/hotel-saas-v2/commit/1ab6aae), hợp nhất qua [`7feaa16`](https://github.com/GinNgo/hotel-saas-v2/commit/7feaa16) (`Co-authored-by: Trần Trọng Tân`).
- [Báo cáo cá nhân Tuần 09](BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md).

---

## 4. Đối chiếu kết quả chung

| Hạng mục | Kết quả nhóm ghi nhận | Mốc minh chứng |
| :--- | :--- | :--- |
| Kiểm thử máy chủ sau tích hợp | `1.074/1.074` đạt | [Lần chạy CI 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) |
| Kiểm thử giao diện sau tích hợp | `955/955` đạt trên `81` tệp | [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09) |
| Triển khai và AI trong ứng dụng | `gemini-3.5-flash-lite`, không dùng chế độ dự phòng trên 3 API đã kiểm tra | [PR #48](https://github.com/GinNgo/hotel-saas-v2/pull/48), [Lần triển khai CD 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) |
| Kiểm thử tải k6 trên Staging | Tìm kiếm phòng mức tải thường đạt ngưỡng; API danh mục tỉnh mức tải cao chưa đạt ngưỡng `p99`; kiểm thử tải SignalR chưa hoàn tất | [Báo cáo kiểm thử tải cao](load-tests/PUBLIC-SEARCH-STRESS-2026-12-05.md) |
| Nghiệm thu còn thiếu | Xuất hóa đơn PDF có mã QR, gửi thư điện tử qua SMTP, đối soát VietQR qua SePay và chạy Playwright có đăng nhập trên Staging | Chuyển sang ưu tiên P0 Tuần 10 |

**Ghi chú:** `gemini-3.5-flash-lite` là mô hình tích hợp bên trong ứng dụng; các mô hình ở Ô 2 là công cụ AI hỗ trợ làm đồ án do từng thành viên khai báo. Nhóm tách rõ phần AI hỗ trợ, phần sinh viên tự chỉnh sửa, phần phối hợp có đồng tác giả và các phần chưa nghiệm thu.
