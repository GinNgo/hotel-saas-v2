**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN - BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KẾ HOẠCH CHI TIẾT TUẦN 11 - HOTEL SAAS PLATFORM V2

## Nghiệm thu người dùng thật (UAT/KPI/SUS), Giám sát vận hành 4 tầng `/platform-monitoring`, OWASP ZAP, Diễn tập DR/Rollback và Kiểm tra Đạo văn Báo cáo Hội đồng (`17/12 - 25/12/2026`)

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**Tên hệ thống:** LuxeStay Cloud  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Khung thời gian thực hiện:** `17/12/2026 - 25/12/2026`  
**Tài liệu tham chiếu:**
- [Báo cáo tiến độ Tuần 10](../reports/BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md)
- [Báo cáo độ bao phủ Backend M18](../reports/COVERAGE-M18-BACKEND-WEEK10.md)
- [Biên bản Playwright Staging 17/17 & Kiểm chứng kỹ thuật 29/29 ca](../reports/uat/PLAYWRIGHT-STAGING-17OF17-RETEST-2026-12-17.md)
- [Báo cáo benchmark SignalR 50/100 VUs & Public Search cuối kỳ](../reports/load-tests/SIGNALR-AND-FINAL-SHA-K6-2026-12-17.md)
- [Bộ giao việc và prompt thực hiện Tuần 11](GIAO-VIEC-VA-PROMPT-TUAN-11.txt)

Trong Tuần 11 (`17/12 - 25/12/2026`), nhóm chuyển sang chặng hoàn tất thực nghiệm người dùng thật, bổ sung bảng điều khiển giám sát vận hành tiếng Việt 4 tầng `/platform-monitoring`, đóng hai biên bản kiểm định bảo mật/vận hành cuối kỳ (`OWASP ZAP Baseline` và diễn tập `--rollback` + `pg_dump`/`pg_restore`), đồng thời hoàn chỉnh quyển Báo cáo Hội đồng 9 chương đạt tỷ lệ trùng lặp `<= 20%`.

---

## 1. Mốc mã nguồn và kết quả bàn giao từ Tuần 10

### 1.1. Mốc mã nguồn tham chiếu đầu Tuần 11

| Hạng mục | Thông tin xác nhận cuối Tuần 10 |
| :--- | :--- |
| Mốc ứng dụng đang chạy trên VPS Staging | `main` tại [`776a480`](https://github.com/GinNgo/hotel-saas-v2/commit/776a48088e28cdd31687cdd55a3233ce903654a9) ([PR #69](https://github.com/GinNgo/hotel-saas-v2/pull/69), image `sha-776a48088e28`, [CD Run 49806602780](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49806602780)) |
| Mốc tích hợp kiểm thử & benchmark trên `develop` | [`26a9307`](https://github.com/GinNgo/hotel-saas-v2/commit/26a9307f7051fde269c0e86d241d6e1ea720e9ae) ([PR #70](https://github.com/GinNgo/hotel-saas-v2/pull/70), [PR #71](https://github.com/GinNgo/hotel-saas-v2/pull/71), [CI Run 49899001523](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49899001523) `4/4` PASS; đóng sổ báo cáo qua `PR #72 -> develop` và `PR #73 -> main`) |
| Backend Build, Tests & NuGet Security (.NET 10) | `0` lỗi, `0` cảnh báo, `0` lỗ hổng NuGet; **`1.135 / 1.135` PASS** (`952` Application + `1` Domain + `182` WebApi) |
| Độ bao phủ tự động Backend (`M18`) | **Line Coverage `81,18%`** (`4/4` phân hệ cốt lõi `>= 70%`) · Branch Coverage `60,19%` |
| Frontend Build, Vitest & npm Security (Angular 22) | `0` lỗi, `0` cảnh báo, **`0` lỗ hổng npm** (`vite@8.3.8` tại [`7940c80`](https://github.com/GinNgo/hotel-saas-v2/commit/7940c80ea7046a609ec438563ceb132446e1531b)); **`1.195 / 1.195` PASS** trên `91` file |
| Playwright E2E (`17` kịch bản) | **Local `17/17` PASS** · **Staging `17/17` (`100%`) PASS (`111,98s`)** + GitHub Actions [Run 49879749018](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49879749018) (`success`) |
| Kiểm chứng kỹ thuật 3 vai trò & Tài chính Staging | **`29/29` ca kỹ thuật PASS**; hóa đơn `INV-20261216-RES-X3YB5P` (MST `0318928374`, VAT 8%, PDF/QR `360x360`), Gmail SMTP `sent: true`, SePay thật `2.000 ₫` HTTP `200`, ca `SH-20261216-01` lệch `0 ₫`, `AC1.2` `RES-Q366VG` (`***9786`) PASS |
| Hiệu năng k6 Public Search & SignalR Staging | `d2bec82`: `provinces p99 = 213,66 ms` (`-56,24%`); Windows WAN `17/12`: `p95 = 185,44 ms` PASS, `p99 = 446,82 ms`; SignalR **`25.544` phiên WS, `100,00%` chặn chéo chi nhánh** |
| Trạng thái UAT / KPI-01 / KPI-02 / SUS người thật | **`0` lượt người tham gia thật** (đã chuẩn hóa toàn bộ biểu mẫu, chuyển sang thu thập thực tế trong Tuần 11) |

Trước khi bắt đầu bất kỳ công việc nào của Tuần 11, mỗi thành viên bắt buộc chạy `git status`, `git fetch origin`, kiểm tra commit mới nhất trên `origin/develop` và tạo nhánh làm việc từ mốc đã đồng bộ.

### 1.2. Danh sách thành viên và nhánh làm việc Tuần 11

| STT | Họ và tên | MSSV | GitHub | Nhánh làm việc Tuần 11 | Trọng tâm phân công |
| :---: | :--- | :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An | `24TX810001` | `GinNgo` | `feature/an-week11-monitoring-zap-dr-thesis` | Bảng giám sát 4 tầng `/platform-monitoring`, quét `OWASP ZAP Baseline`, diễn tập `--rollback` + `pg_dump`/`pg_restore`, tổng hợp Báo cáo Hội đồng & kiểm tra đạo văn `<= 20%`. |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | `khoinguyen1310` | `feature/nguyen-week11-sus-a11y-retest-thesis` | Thu thập `>= 5` phiếu `SUS` nhóm B2C/Quản lý, phối hợp đo `KPI-01`, tái kiểm tra WCAG 2.1 AA sau bản vá `4752e4b` và biên soạn chương Hiệu năng/AI/A11y (`<= 20%` trùng lặp). |
| 3 | Trần Trọng Tân | `24TX810025` | `trantrongtan096` | `feature/tan-week11-human-uat-kpi-sus-thesis` | Tổ chức phiên UAT người thật `29` ca 3 vai trò, bấm giờ `KPI-01` & `KPI-02`, thu `>= 5` phiếu `SUS` nhóm Vận hành (tổng hợp `>= 10` phiếu toàn nhóm), hồi quy Playwright và biên soạn chương Kiểm thử/Vận hành (`<= 20%` trùng lặp). |

---

## 2. Danh mục mục tiêu và nhiệm vụ trọng tâm Tuần 11 (`17/12 - 25/12/2026`)

| Mã nhiệm vụ | Ưu tiên | Nội dung cần hoàn thành | Chỉ tiêu liên kết | Người phụ trách |
| :--- | :---: | :--- | :---: | :--- |
| `GAP-W11-01` | **P0** | Xây dựng và triển khai trang giám sát vận hành tiếng Việt 4 tầng `/platform-monitoring` dành cho `SuperAdmin` (kèm kiểm thử đơn vị & RBAC fail-closed). | `OPS-01` | An |
| `GAP-W11-02` | **P0** | Thực hiện quét bảo mật động `OWASP ZAP Baseline` trên Staging và diễn tập khôi phục thảm họa `pg_dump`/`pg_restore` kết hợp `deploy/vps-rolling-update.sh --rollback` đo `RTO/RPO`. | `M15`, `M12` | An |
| `GAP-W11-03` | **P0** | Tổ chức phiên trải nghiệm với người tham gia thật để hoàn thành biên bản `29` ca UAT 3 vai trò, đo đồng hồ bấm giờ `KPI-01` (`<= 3 phút`), `KPI-02` (`<= 2 phút`) và thu đủ `>= 10` phiếu khảo sát `SUS` hợp lệ. | `KPI-01`, `KPI-02`, `SUS >= 68..80` | Tân & Nguyên (An hỗ trợ môi trường) |
| `GAP-W11-04` | **P1** | Chạy tái kiểm định `axe-core` WCAG 2.1 AA sau bản vá [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501) và chạy hồi quy `17/17` kịch bản Playwright E2E sau khi tích hợp `/platform-monitoring`. | `NFR-04`, `QA-01` | Nguyên & Tân |
| `GAP-W11-05` | **P0** | Hoàn thiện quyển Báo cáo Hội đồng 9 chương theo Mẫu 5 Khoa CNTT, kiểm soát văn phong học thuật tự nhiên và nộp kiểm tra đạo văn đạt tỷ lệ trùng lặp `<= 20%` trong khung `17/12 - 25/12/2026`. | Quy định Khoa CNTT (`<= 20%`) | Cả nhóm (An chủ trì tích hợp) |

---

## 3. Lịch trình phối hợp từ `17/12/2026` đến `25/12/2026`

Để các hoạt động quét bảo mật tự động hoặc diễn tập khôi phục không làm gián đoạn phiên trải nghiệm của người tham gia thật trên `https://luxustay.duckdns.org`, nhóm phân tách khung giờ thực hiện như sau:

1. **Chặng 1 (`17/12 - 19/12/2026`) - Phát triển độc lập & Thu thập người dùng đợt 1:**
   - **Khung giờ ban ngày (`08:00 - 21:00 UTC+7`):** Giữ ổn định môi trường Staging `sha-776a48088e28` để Tân và Nguyên mời người tham gia thật thực hiện UAT 3 vai trò, bấm giờ `KPI-01`, `KPI-02` và điền phiếu `SUS`.
   - **Song song trên nhánh riêng:** An phát triển trang `/platform-monitoring` 4 tầng và API tổng hợp chỉ số cho `SuperAdmin`; Nguyên chạy tái kiểm tra `axe-core` WCAG 2.1 AA ở chế độ chỉ đọc.
2. **Chặng 2 (`20/12 - 21/12/2026`) - Kiểm định bảo mật, Diễn tập DR/Rollback & Triển khai `/platform-monitoring`:**
   - **Khung giờ thấp điểm (`22:00 - 02:00 UTC+7`):** An chạy `OWASP ZAP Baseline` trên Staging, thực hiện diễn tập `pg_dump` -> `pg_restore` sang cơ sở dữ liệu kiểm thử độc lập (tuyệt đối không ghi đè DB Staging đang chạy) và diễn tập `deploy/vps-rolling-update.sh --rollback` đo thời gian `RTO/RPO`.
   - Hợp nhất nhánh `/platform-monitoring` qua CI 4 chặng lên Staging; Tân chạy hồi quy `17/17` kịch bản Playwright E2E xác nhận không phát sinh lỗi hồi quy; chốt sổ đủ `>= 10` phiếu `SUS` và toàn bộ bảng đo `KPI-01`, `KPI-02`.
3. **Chặng 3 (`22/12 - 25/12/2026`) - Khóa số liệu Báo cáo Hội đồng, Kiểm tra Đạo văn (`<= 20%`) & Chuẩn bị Bảo vệ:**
   - Đồng bộ toàn bộ số liệu thực nghiệm đã xác minh vào quyển Báo cáo tổng kết 9 chương và bộ slide trình chiếu.
   - Rà soát từng chương để loại bỏ câu chữ sáo rỗng, trích dẫn đúng nguồn cho mọi chuẩn/thư viện, chạy kiểm tra trùng lặp chính thức đạt ngưỡng **`<= 20%`** trước hạn `25/12/2026` và chốt thẻ phát hành `v2.0.0`.

---

## 4. Phân công chi tiết Ngô Võ Tuấn An (`24TX810001`)

**GitHub:** `GinNgo` · **Nhánh:** `feature/an-week11-monitoring-zap-dr-thesis`

### 4.1. `GAP-W11-01` (P0) - Bảng điều khiển giám sát vận hành tiếng Việt 4 tầng `/platform-monitoring`

Xây dựng tuyến quản trị nền tảng `/platform-monitoring` (chỉ cho phép `GlobalRole == SuperAdmin`, các vai trò khác truy cập phải bị từ chối `HTTP 403` và điều hướng về `/forbidden`) gồm **4 tầng thông tin tiếng Việt trực quan** (hỗ trợ chuyển ngữ EN qua `TranslatePipe` và tương thích Sáng/Tối):

1. **Tầng 1 - Tình trạng sống còn & Kết nối hạ tầng (`Infrastructure & Dependency Health`):** Thẻ trạng thái tức thời của Backend API, PostgreSQL 17 (độ trễ truy vấn `SELECT 1`), bộ nhớ tiến trình/GC, cấu hình Firebase Admin, Gmail SMTP và Gemini AI (`gemini-3.5-flash-lite`), kèm thời gian hoạt động (`uptime`) và phiên bản image (`COMMIT_SHA`).
2. **Tầng 2 - Lưu lượng HTTP, Độ trễ & Tỷ lệ lỗi (`Traffic, Latency & Rate-Limit Tier`):** Tổng hợp từ bộ đếm telemetry nội bộ các chỉ số yêu cầu/phút, độ trễ phân vị `p50 / p95 / p99` theo nhóm phân hệ (`Public Search`, `Auth`, `Booking/Payments`, `SignalR`), tách bạch rõ phản hồi giới hạn tần suất `HTTP 429` với lỗi máy chủ `HTTP 5xx`.
3. **Tầng 3 - Nhịp đập Nghiệp vụ Đa thuê bao thời gian thực (`Real-Time SaaS Operations Tier`):** Số doanh nghiệp/chi nhánh đang hoạt động, số đơn giữ chỗ `PendingPayment` đang đếm ngược, số giao dịch SePay Webhook thành công/bị từ chối trong 24 giờ, số ca thu ngân đang mở (`CashierShifts.Status == Open`) và số tác vụ buồng phòng đang chờ.
4. **Tầng 4 - Nhật ký Cảnh báo Bảo mật, Kiểm toán & Hạn mức AI (`Security, Audit & AI Quota Tier`):** Bảng sự kiện gần nhất đã che PII (đăng nhập thất bại, từ chối truy cập chéo chi nhánh `ERR_PROPERTY_FORBIDDEN`, lỗi webhook `401`, lượt sử dụng `AiUsageLogs` và trạng thái fallback) kèm bộ lọc nhanh và giải thích tiếng Việt rõ ràng cho người vận hành.

**Tiêu chí nghiệm thu:**
- 100% Standalone Component dùng Angular 22 Signals + `ChangeDetectionStrategy.OnPush`, tái sử dụng `<app-page-header>`, `<app-stat-card>`, `<app-status-badge>`, `<app-empty-state>` và pipe `businessDate`.
- Có bài kiểm thử xUnit cho endpoint `/api/platform/monitoring/**` (xác nhận `SuperAdmin` nhận `HTTP 200`, `Owner`/`Manager`/`Receptionist`/ẩn danh bị chặn `HTTP 401/403`, không rò rỉ khóa bí mật hay chuỗi kết nối) và bài kiểm thử Vitest cho giao diện 4 tầng.

### 4.2. `GAP-W11-02` (P0) - Quét `OWASP ZAP Baseline` (`M15`) và Diễn tập `--rollback` + `pg_dump`/`pg_restore` (`M12`)

1. **Quét bảo mật động `OWASP ZAP Baseline` (`docs/reports/security/OWASP-ZAP-WEEK11.md`):**
   - Thực thi container chính thức `ghcr.io/zaproxy/zaproxy:stable` (`zap-baseline.py`) hướng vào `https://luxustay.duckdns.org` trong khung giờ thấp điểm.
   - Thống kê đầy đủ số lượng quy tắc `PASS`, `WARN-NEW` (`Informational / Low / Medium / High`) và `FAIL-NEW`.
   - Rà soát các header bảo mật tại `deploy/Caddyfile` và `frontend/nginx.conf` (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, cờ cookie `HttpOnly`/`Secure`/`SameSite`). Nếu phát hiện cảnh báo `Medium/High` có thể khắc phục an toàn, thực hiện bản vá và quét lại trước/sau; ghi nhận trung thực giới hạn của Baseline Scan thụ động.
2. **Diễn tập khôi phục cơ sở dữ liệu và lùi phiên bản ứng dụng (`docs/reports/ops/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md`):**
   - **Phần A - Sao lưu & Khôi phục PostgreSQL 17:** Chạy `pg_dump -Fc` xuất bản sao lưu nhị phân (lưu ngoài Git, kiểm tra quyền `0600`), dùng `pg_restore` nạp vào cơ sở dữ liệu kiểm thử độc lập `hotel_saas_dr_verify` (không chạm vào `hotel_saas_staging`), đối chiếu khớp `100%` số dòng trên tối thiểu 8 bảng cốt lõi (`Tenants`, `Properties`, `Rooms`, `Reservations`, `Payments`, `Invoices`, `GuestProfiles`, `CashierShifts`) và đo thời gian khôi phục thực tế.
   - **Phần B - Diễn tập Rollback container trên VPS:** Thực thi `deploy/vps-rolling-update.sh --rollback` lùi về thẻ ảnh liền trước rồi tiến lại thẻ ảnh hiện hành, ghi dấu mốc thời gian từng bước và xác nhận `/health` + `/health/ready` trả `HTTP 200` trong suốt quá trình để tính `RTO` (mục tiêu `<= 15 phút`) và `RPO` thực tế.

### 4.3. `GAP-W11-05` (P0) - Tổng hợp Báo cáo Hội đồng 9 chương và Kiểm tra Đạo văn (`<= 20%`)

- Chủ trì hợp nhất nội dung Báo cáo tổng kết Đề tài 578 (`docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md` và bản nộp Hội đồng 9 chương theo Mẫu 5 Khoa CNTT).
- Kiểm tra chéo mọi con số trong báo cáo khớp `1:1` với các biên bản thực nghiệm trong `docs/reports/**`.
- Thực hiện kiểm tra tỷ lệ trùng lặp trên hệ thống kiểm tra đạo văn theo quy định của Khoa trong khung `17/12 - 25/12/2026`, chỉnh sửa câu chữ học thuật tự nhiên đảm bảo tỷ lệ trùng lặp chung **`<= 20%`**.

### 4.4. Phạm vi file của Ngô Võ Tuấn An

- **`ALLOWED FILES`:**
  - `backend/src/HotelSaas.Application/Platform/**` (hoặc thư mục query giám sát nền tảng tương ứng)
  - `backend/src/HotelSaas.Infrastructure/Services/*Monitoring*`
  - `backend/src/HotelSaas.WebApi/Controllers/Platform*Controller.cs`
  - `backend/tests/HotelSaas.WebApi.Tests/**` & `backend/tests/HotelSaas.Application.Tests/**` (chỉ các file test mới của `/platform-monitoring`)
  - `frontend/src/app/features/platform-monitoring/**`
  - `frontend/src/app/core/services/platform-monitoring*`
  - `frontend/src/app/app.routes.ts`, `frontend/src/app/layouts/admin-layout/**`, `frontend/src/app/core/i18n/core.{vi,en}.ts`
  - `deploy/**`, `.github/workflows/**`
  - `docs/reports/security/OWASP-ZAP-WEEK11.md`
  - `docs/reports/ops/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md`
  - `docs/reports/BAO-CAO-TUAN-11-NGO-VO-TUAN-AN-24TX810001.md`
  - `docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md`
- **`FORBIDDEN FILES`:**
  - `docs/reports/uat/**`, `docs/reports/a11y/**`, `docs/reports/load-tests/**`
  - Báo cáo cá nhân của Nguyên và Tân.

---

## 5. Phân công chi tiết Nguyễn Khôi Nguyên (`24TX810011`)

**GitHub:** `khoinguyen1310` · **Nhánh:** `feature/nguyen-week11-sus-a11y-retest-thesis`

### 5.1. `GAP-W11-03` (P0) - Thu thập `>= 5` phiếu khảo sát `SUS` thực tế (Nhóm B2C & Quản lý) và phối hợp đo `KPI-01`

1. Mời tối thiểu **5 người tham gia thật** (không trùng với 3 thành viên nhóm phát triển và không trùng với danh sách 5 người nhóm vận hành của Tân) trực tiếp thao tác trên `https://luxustay.duckdns.org` ở hai nhóm vai trò:
   - **Khách hàng đặt phòng trực tuyến (B2C):** Tìm kiếm cơ sở lưu trú, lọc theo tỉnh/thành hoặc AI Smart Search, xem chi tiết hạng phòng, báo giá và giữ phòng tạm 15 phút (dừng trước bước chuyển tiền thật).
   - **Quản lý khách sạn / Quản lý doanh thu:** Xem Dashboard biểu đồ doanh thu, báo cáo công suất/doanh thu, cấu hình bảng giá và xem xét hộp thoại xác nhận mức giá do AI đề xuất.
2. Phối hợp cùng Tân ghi nhận thời gian thao tác thực tế cho **`KPI-01` (Tìm kiếm và giữ phòng trực tuyến `<= 3 phút`)** từ lúc người dùng bắt đầu nhập điều kiện tìm kiếm trên trang chủ đến khi màn hình hiển thị mã giữ chỗ `RES-XXXXXX` ở trạng thái `PendingPayment`.
3. Thu phiếu `SUS` 10 câu hỏi tiếng Việt (thang đo Likert `1 - 5`), mã hóa ẩn danh người tham gia (`P-B2C-01..`, `P-MGR-01..` - không ghi họ tên thật, email hay số điện thoại vào Git), chấm điểm theo đúng công thức Brooke (1996) và chuyển dữ liệu thô đã ẩn danh để đối chiếu tổng hợp cùng Tân.

### 5.2. `GAP-W11-04` (P1) - Tái kiểm tra WCAG 2.1 AA sau bản vá [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501)

- Chạy lại bộ quét `axe-core` cùng kiểm tra điều hướng bàn phím thủ công (`Tab`, `Shift+Tab`, `Enter`, `Escape`, bẫy tiêu điểm trên hộp thoại xác nhận giá AI và modal hóa đơn) trên 6 màn hình: `Dashboard`, `Reports`, `Rates`, `Room Types`, `Promotions` và `B2C Booking` trên bản Staging hiện hành.
- Lập biên bản so sánh Trước (`12/12/2026`, tại [WCAG-21-AA-AUDIT-WEEK10.md](../reports/a11y/WCAG-21-AA-AUDIT-WEEK10.md)) và Sau bản vá [`4752e4b`](https://github.com/GinNgo/hotel-saas-v2/commit/4752e4bf7e8778a1e60ba26b29970d3621590501) tại `docs/reports/a11y/WCAG-21-AA-RETEST-WEEK11.md`: xác nhận các lỗi tương phản `3,76:1` / `4,42:1`, tiêu đề trang quản trị và `aria-label` đã được xử lý hay còn điểm tồn đọng nào cần ghi nhận trung thực.

### 5.3. `GAP-W11-05` (P0) - Biên soạn các mục Báo cáo Hội đồng và kiểm soát trùng lặp `<= 20%`

- Soạn thảo và chuẩn hóa văn phong tự nhiên cho các phần thuộc phạm vi phụ trách trong Báo cáo Hội đồng: Thiết kế & Tối ưu hiệu năng tìm kiếm 34 tỉnh/thành, Kết quả thực nghiệm k6 (`Public Search`, `AI Smart Search`, `SignalR 25.544 phiên WS`), Biểu đồ doanh thu & AI Dynamic Pricing có kiểm soát con người, và Đánh giá khả năng tiếp cận giao diện WCAG 2.1 AA.
- Tự rà soát trích dẫn và diễn đạt lại các định nghĩa kỹ thuật (như công thức tính điểm SUS, chuẩn WCAG 2.1, giao thức SignalR) bằng lời văn học thuật rõ ràng, không sao chép nguyên văn tài liệu mạng để giữ tỷ lệ trùng lặp `<= 20%`.

### 5.4. Phạm vi file của Nguyễn Khôi Nguyên

- **`ALLOWED FILES`:**
  - `docs/reports/a11y/WCAG-21-AA-RETEST-WEEK11.md`
  - `docs/reports/load-tests/**` (nếu bổ sung biểu đồ/bảng tổng hợp phục vụ báo cáo tổng kết)
  - `docs/reports/evidence/week11/a11y-*.png`, `docs/reports/evidence/week11/sus-nguyen-*.png`
  - `docs/reports/BAO-CAO-TUAN-11-NGUYEN-KHOI-NGUYEN-24TX810011.md`
- **`FORBIDDEN FILES`:**
  - `backend/**`, `frontend/src/**`, `frontend/e2e/**`, `deploy/**`, `.github/workflows/**`
  - `docs/reports/security/**`, `docs/reports/ops/**`
  - Báo cáo cá nhân của An và Tân.

---

## 6. Phân công chi tiết Trần Trọng Tân (`24TX810025`)

**GitHub:** `trantrongtan096` · **Nhánh:** `feature/tan-week11-human-uat-kpi-sus-thesis`

### 6.1. `GAP-W11-03` (P0) - Nghiệm thu UAT người dùng thật `29` ca, đo `KPI-01`/`KPI-02` và tổng hợp `>= 10` phiếu `SUS`

1. **Tổ chức phiên UAT người dùng thật cho 3 vai trò vận hành trên Staging (`29` ca nghiệp vụ):**
   - Sử dụng bộ kịch bản đã khóa tại [UAT-OPERATIONS-KPI-WEEK10.md](../reports/uat/UAT-OPERATIONS-KPI-WEEK10.md) trên doanh nghiệp thử nghiệm cô lập `Khach San Sai Gon Central Luxury` (không chạm dữ liệu khách hàng thật):
     - **Lễ tân (`UAT-REC-01..09`, `9` ca):** Đặt phòng tại quầy, tra cứu CRM & cảnh báo Blacklist/VIP, nhận phòng, bàn giao mã PIN khóa phòng mô phỏng sau khi `CheckedIn`, trả phòng và kiểm tra chặn truy cập trái quyền.
     - **Thu ngân (`UAT-CS-01..11`, `11` ca):** Mở ca thu ngân, thu tiền mặt, đối chiếu giao dịch chuyển khoản VietQR tách riêng khỏi tiền mặt trong két, duyệt/chi hoàn tiền `D23`, kiểm đếm cuối ca, đóng ca và xem/gửi hóa đơn PDF A4.
     - **Nhân viên buồng phòng trên khung nhìn di động `375x812` (`UAT-HK-01..09`, `9` ca):** Nhận thông báo công việc qua SignalR, tự nhận việc và chuyển trạng thái `Dirty -> Cleaning -> Clean`, kiểm tra quy tắc chặn nhận phòng bẩn `BR-HK01` và thao tác một tay trên màn hình di động.
   - Ghi nhận trung thực từng ca do người tham gia thực hiện (`PASS`, `FAIL` hoặc `BLOCKED`), nhận xét định tính của người dùng và các điểm còn gây lúng túng.
2. **Đo thời gian hoàn thành tác vụ người thật `KPI-01` và `KPI-02`:**
   - **`KPI-01` (`<= 180 giây` / `3 phút`):** Tổng hợp tối thiểu `5` lượt người dùng thật thực hiện tìm kiếm và giữ phòng trực tuyến (phối hợp cùng nhóm người tham gia B2C của Nguyên).
   - **`KPI-02` (`<= 120 giây` / `2 phút` cho từng nghiệp vụ):** Đo tối thiểu `5` lượt thao tác **Nhận phòng tại quầy (`Check-in`)** và `5` lượt thao tác **Trả phòng & xuất hóa đơn tại quầy (`Check-out`)** của người tham gia đóng vai lễ tân/thu ngân.
   - Bảng ghi nhận phải có mã ẩn danh người tham gia, thời điểm bắt đầu, thời điểm kết thúc, tổng số giây, trạng thái hoàn thành, giá trị trung bình, trung vị (`median`) và tỷ lệ đạt ngưỡng (`% <= mục tiêu`). Tuyệt đối không lấy thời gian chạy tự động của Playwright làm số đo KPI người dùng.
3. **Thu `>= 5` phiếu `SUS` nhóm Vận hành và tổng hợp bảng `SUS` toàn nhóm (`>= 10` phiếu hợp lệ):**
   - Thu tối thiểu `5` phiếu từ người tham gia đã trực tiếp đóng vai Lễ tân, Thu ngân và Nhân viên buồng phòng.
   - Phối hợp với Nguyễn Khôi Nguyên hợp nhất toàn bộ `>= 10` phiếu hợp lệ vào biên bản chính thức `docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md`, tính điểm từng phiếu, điểm trung bình toàn nhóm, độ lệch chuẩn và phân tích các câu hỏi có điểm điều chỉnh thấp nhất. Nếu điểm thực tế thấp hơn mục tiêu `80/100` (hoặc ngưỡng chấp nhận `68/100`), báo cáo nguyên trạng con số thật và phân tích nguyên nhân UX.

### 6.2. `GAP-W11-04` (P1) - Hồi quy `17/17` kịch bản Playwright E2E sau tích hợp `/platform-monitoring`

- Sau khi An triển khai nhánh `/platform-monitoring` lên Staging, chạy lại trọn bộ `17` kịch bản Playwright (`core-flows.spec.ts`, `housekeeping-crm.spec.ts`, `week9-operations.spec.ts`) và bổ sung `1` kịch bản kiểm tra nhanh quyền truy cập `/platform-monitoring` (`SuperAdmin` mở được 4 tầng giám sát, `Receptionist` bị chặn về `/forbidden`) nếu thời gian cho phép.
- Bảo đảm tắt `E2E_ALLOW_MUTATIONS=false` ngay sau lượt chạy và khôi phục trạng thái phòng thử nghiệm về `Clean`.

### 6.3. `GAP-W11-05` (P0) - Biên soạn các mục Báo cáo Hội đồng và kiểm soát trùng lặp `<= 20%`

- Biên soạn các mục thuộc phạm vi phụ trách trong Báo cáo Hội đồng: Phân hệ Vận hành nội bộ (`CashierShift`, `GuestProfile`, `SmartLock` chỉ cấp PIN khi `CheckedIn`), Chiến lược & Kết quả kiểm thử đầu cuối Playwright E2E `17/17`, Kết quả thực nghiệm người dùng thật (`UAT 29 ca`, `KPI-01`, `KPI-02`, `SUS >= 10 phiếu`), đồng thời rà soát toàn bộ danh mục hình vẽ, bảng biểu và liên kết minh chứng không gãy (`100%` hợp lệ) phục vụ kiểm tra đạo văn `<= 20%`.

### 6.4. Phạm vi file của Trần Trọng Tân

- **`ALLOWED FILES`:**
  - `frontend/e2e/**`
  - `docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md`
  - `docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md` & `docs/reports/uat/SUS-OPERATIONS-WEEK10.md` (chỉ cập nhật liên kết trỏ sang biên bản kết quả Tuần 11 nếu cần, bảo toàn lịch sử Tuần 10)
  - `docs/reports/evidence/week11/uat-*.png`, `docs/reports/evidence/week11/e2e-*.png`
  - `docs/reports/BAO-CAO-TUAN-11-TRAN-TRONG-TAN-24TX810025.md`
- **`FORBIDDEN FILES`:**
  - `backend/**`, `frontend/src/**`, `deploy/**`, `.github/workflows/**`
  - `docs/reports/security/**`, `docs/reports/ops/**`, `docs/reports/a11y/**`, `docs/reports/load-tests/**`
  - Báo cáo cá nhân của An và Nguyên.

---

## 7. Quy định Kiểm tra Đạo văn Báo cáo Hội đồng (`17/12 - 25/12/2026`, Ngưỡng `<= 20%`)

1. **Ngưỡng bắt buộc:** Tỷ lệ trùng lặp tổng thể của quyển Báo cáo Hội đồng Đề tài 578 phải đạt **`<= 20%`** theo quy định của Khoa Công nghệ Thông tin - HCMUTE trong đợt kiểm tra từ `17/12/2026` đến `25/12/2026`.
2. **Nguyên tắc viết học thuật tự nhiên (Tránh văn mẫu và trùng lặp chéo):**
   - Viết trực diện vào kiến trúc thực tế của `Hotel SaaS Platform v2` (tên lớp, thực thể, quy tắc `D23/D24`, `BR-HK01`, số liệu thực nghiệm của chính đề tài), hạn chế chép dài các đoạn lý thuyết tổng quan phổ biến về Cloud Computing, Clean Architecture, Angular hay PostgreSQL từ giáo trình/trang web bên ngoài.
   - Mọi định nghĩa chuẩn quốc tế (Brooke 1996 cho SUS, W3C WCAG 2.1 AA, OWASP ASVS/Top 10, RFC 7807) phải được tóm lược ngắn gọn bằng lời văn riêng và gắn trích dẫn tài liệu tham khảo IEEE/APA chuẩn xác.
   - Không dán nguyên khối mã nguồn dài hàng trăm dòng hoặc tệp JSON/log thô vào thân chương báo cáo chính (chỉ trích đoạn thuật toán ngắn `10 - 20` dòng tiêu biểu hoặc trình bày bằng bảng/lưu đồ thiết kế).
   - Tránh các lối diễn đạt khuếch đại ý nghĩa, cấu trúc đối xứng sáo rỗng hoặc lời dẫn chung chung kiểu văn mẫu sinh tự động; ưu tiên câu văn ngắn gọn, dùng động từ trực tiếp và nêu đúng số liệu thực tế.
3. **Quy trình kiểm soát nội bộ trước khi nộp quét chính thức:**
   - Ngày `22/12/2026`: Khóa bản ghép 9 chương lần 1, cả 3 thành viên đọc chéo từng chương để kiểm tra tính thống nhất thuật ngữ, số liệu, hình chụp đã che PII và trích dẫn.
   - Ngày `23 - 24/12/2026`: Chạy kiểm tra trùng lặp lần 1, biên tập lại bất kỳ đoạn lý thuyết nào có chỉ số trùng cục bộ cao để đưa tỷ lệ tổng về mức an toàn (mục tiêu nội bộ `<= 15%`, cam kết đạt chuẩn Khoa `<= 20%`).
   - Ngày `25/12/2026`: Hoàn tất nộp bản kiểm tra đạo văn chính thức kèm biên nhận/kết quả kiểm tra.

---

## 8. Quy tắc Bảo mật, Trung thực Học thuật và Hợp nhất Git

1. **Zero-Secrets & Ẩn danh dữ liệu người tham gia (`AGENTS.md` §6):**
   - Không lưu họ tên đầy đủ, email cá nhân, số điện thoại, chữ ký tay hoặc khuôn mặt của người tham gia khảo sát UAT/SUS trong bất kỳ tệp nào đưa lên GitHub (chỉ sử dụng mã ẩn danh `P-01..P-10` và nhóm vai trò trải nghiệm).
   - Không đưa mật khẩu, API Key, JWT, `lookupToken`, `SmartLockPin` nguyên bản hoặc tệp sao lưu `.dump`/`.sql` của cơ sở dữ liệu vào kho mã nguồn.
2. **Trung thực học thuật tuyệt đối:**
   - Mọi phiếu `SUS`, dòng bấm giờ `KPI-01`/`KPI-02` và nhận xét UAT phải đến từ người tham gia thật trực tiếp thao tác trên hệ thống. Nghiêm cấm tự điền phiếu hoặc chỉnh sửa điểm số.
   - Giữ phân biệt rõ ràng giữa kiểm chứng tự động (`Playwright`, `xUnit`, `Vitest`, `k6`, `axe-core`, `OWASP ZAP`) với đánh giá của con người thật.
3. **Kỷ luật Git & Cổng chất lượng CI/CD:**
   - Mọi thay đổi được thực hiện trên nhánh cá nhân của từng thành viên, commit bằng đúng tài khoản GitHub cá nhân, gắn `Co-authored-by:` cho các hạng mục phối hợp, vượt qua đủ 4 cổng CI (`0` lỗi build, `0` cảnh báo, `100%` unit/integration test PASS, `0` lỗ hổng bảo mật, `100%` liên kết tài liệu hợp lệ) và hợp nhất vào `develop` rồi `main` bằng `--no-ff`.

---

## 9. Danh mục sản phẩm bàn giao cuối Tuần 11

| STT | Sản phẩm / Biên bản bàn giao | Đường dẫn dự kiến trong kho mã nguồn | Người phụ trách |
| :---: | :--- | :--- | :--- |
| 1 | Trang giám sát vận hành tiếng Việt 4 tầng `/platform-monitoring` + Unit/API Tests | `frontend/src/app/features/platform-monitoring/**` & `backend/**` | An |
| 2 | Biên bản quét bảo mật động `OWASP ZAP Baseline` trên Staging (`M15`) | `docs/reports/security/OWASP-ZAP-WEEK11.md` | An |
| 3 | Biên bản diễn tập `pg_dump`/`pg_restore` & `--rollback` đo `RTO/RPO` (`M12`) | `docs/reports/ops/DR-ROLLBACK-BACKUP-RESTORE-WEEK11.md` | An |
| 4 | Biên bản tái kiểm định WCAG 2.1 AA sau bản vá `4752e4b` | `docs/reports/a11y/WCAG-21-AA-RETEST-WEEK11.md` | Nguyên |
| 5 | Biên bản UAT người dùng thật `29` ca, kết quả đo `KPI-01`/`KPI-02` & tổng hợp `>= 10` phiếu `SUS` | `docs/reports/uat/HUMAN-UAT-KPI-SUS-WEEK11.md` | Tân & Nguyên |
| 6 | Báo cáo cá nhân Tuần 11 của ba thành viên | `docs/reports/BAO-CAO-TUAN-11-{NGO-VO-TUAN-AN-24TX810001,NGUYEN-KHOI-NGUYEN-24TX810011,TRAN-TRONG-TAN-24TX810025}.md` | Cả 3 thành viên |
| 7 | Báo cáo tiến độ & Khai báo sử dụng AI Tuần 11 | `docs/reports/BAO-CAO-TUAN-11-DE-TAI-578-HCMUTE.md` & `docs/reports/KHAI-BAO-AI-TUAN-11-DE-TAI-578.md` | Cả nhóm |
| 8 | Báo cáo Tổng kết Đề tài 578 (Hội đồng 9 chương) đã kiểm tra đạo văn `<= 20%` | `docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md` *(kèm hồ sơ nộp kiểm tra trùng lặp)* | Cả nhóm (An chủ trì) |
