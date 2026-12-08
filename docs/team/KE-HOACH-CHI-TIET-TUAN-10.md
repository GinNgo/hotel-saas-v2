# KẾ HOẠCH CHI TIẾT TUẦN 10 - HOTEL SAAS PLATFORM V2
## Nghiệm Thu Tài Chính & k6 Đầy Đủ Trên Staging, OWASP ZAP Baseline, Diễn Tập DR PostgreSQL 17, Khảo Sát SUS & Đóng Gói Bảo Vệ v2.0

- **Đề tài:** `578` - Nền tảng Quản lý Khách sạn Đa chi nhánh theo mô hình SaaS (**Hotel SaaS Platform v2**)
- **Đơn vị:** Khoa Công nghệ Thông tin - Bộ môn Công nghệ Phần mềm - Trường ĐH Sư phạm Kỹ thuật TP.HCM (HCMUTE)
- **Giảng viên hướng dẫn:** `ThS. Huỳnh Xuân Phụng` (`phunghx@hcmute.edu.vn`)
- **Kho lưu trữ GitHub:** `https://github.com/GinNgo/hotel-saas-v2`
- **Môi trường Staging VPS:** `https://luxustay.duckdns.org/`
- **Baseline Git hiện tại đã xác minh:**
  - `origin/develop @ 283ec09` và `origin/main @ 82fd642` (**PR #48 ĐÃ MERGE**, đồng bộ 100% mã nguồn Tuần 09, [CI Pipeline Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) PASS **1.074/1.074** Backend tests & **955/955** Frontend tests trên `81` file, `0` critical npm CVE, [CD Run 48126592681](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48126592681) xanh 3/3 jobs).
  - Gemini AI trên Staging **ĐÃ CHẠY LIVE** với `GEMINI_API_KEY` trong GitHub Secrets: `POST /api/ai/{smart-search,concierge,chat}` trả `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`.
  - Nhánh bảo toàn giao diện thử nghiệm cục bộ: `feat/luxestay-ui-darkmode-and-bridge @ 593e83b` (chưa gộp vào `develop`).

### Danh Sách Thành Viên Nhóm

| STT | Họ và Tên | MSSV | GitHub | Vai Trò Chuẩn Tuần 10 | Nhánh Làm Việc Tuần 10 |
|:---:|---|---|---|---|:---|
| 1 | **Ngô Võ Tuấn An** | `24TX810001` | `GinNgo` | Nhóm trưởng, Fixture/Tài khoản Staging, Playwright CI Gate, Vá CVE High, OWASP ZAP, DR PostgreSQL 17 & Code Freeze v2.0 | `feature/an-week10-security-dr-demo` |
| 2 | **Nguyễn Khôi Nguyên** | `24TX810011` | `khoinguyen1310` | Tối ưu `provinces` p99 < 400ms, k6 `load`/`stress` SignalR/VNPay/AI Staging, Đối soát PDF QR/Email/VietQR `2.000 ₫`, WCAG 2.1 AA & SUS | `feature/nguyen-week10-k6-invoice-wcag-sus` |
| 3 | **Trần Trọng Tân** | `24TX810025` | `trantrongtan096` | Sửa `core-flows.spec.ts:177`, Playwright E2E Staging có xác thực, UAT 3 vai trò vận hành, Đo KPI-01/02 & SUS | `feature/tan-week10-e2e-staging-uat-sus` |

---

## 1. Đối Soát Các Hạng Mục ĐÃ HOÀN THÀNH Tại Tuần 09 (`develop @ 283ec09`, `main @ 82fd642`) — Không Làm Lặp Lại

| Hạng Mục Đã Xong | Bằng Chứng Mã Nguồn Thực Tế | Lưu Ý Cho Tuần 10 |
|---|---|---|
| **DB Foundation Tuần 09 (`10de337`)** | 4 Entities (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`), 3 Enums, 4 EF Configurations, Global Query Filters, Migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`. | Không tạo thêm migration mới trừ khi phát hiện lỗi schema nghiêm trọng. |
| **Hệ thống Song ngữ VI/EN (`796977c`, `09fb24f`, `f3544ee`, `8f46375`, `1ab6aae`)** | `I18nService`, `TranslatePipe` (`| t`), `<app-language-switcher>`, 3 cặp từ điển `core`, `catalog-reports`, `operations` (`100%` key & placeholder parity trong `i18n.service.spec.ts`), gắn trên layouts/auth/admin/catalog/operations. | Chỉ rà soát lỗi dịch nhỏ phát sinh khi chạy UAT/E2E. |
| **3 Phân hệ Vận hành Đầu-Cuối (`0791dbb`, `1ab6aae`, `7feaa16`)** | `CashierShiftsController` + `/payments`, `GuestsController` nối `GuestProfiles` + `/guests` + cảnh báo Blacklist, `SmartLocksController` (`MaskedPin`) + `/rooms`, `week9-operations.spec.ts` (`W9-01..W9-05`). | Nghiệm thu UAT thực tế và chạy E2E xác thực trên Staging. |
| **Chart.js, AI Pricing Guard & Public Search `load` (`4f59ac5`, `eaaf722`, `8f46375`)** | `RevenueChartsComponent` trên Dashboard & Reports, confirm dialog + cảnh báo biên `>= 20%` trên `/rates`, k6 `public-search` `load` 50 VUs PASS + `x-total-count` fallback. | Bổ sung `load`/`stress` SignalR, VNPay, `AI_SMART_SEARCH=true` và tối ưu `provinces` stress `p99`. |
| **CI Critical CVE Fix, Gemini `3.5-flash-lite` Live & SDD (`18a17ab`, `b85500f`, `283ec09`, `82fd642`)** | `websocket-driver >= 0.8.3` (`0` critical CVE), `.github/workflows/playwright-e2e.yml`, đồng bộ `docs/sdd/`, Gemini live trên Staging (`modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`). | Kích hoạt chạy thực tế `playwright-e2e.yml`, vá các CVE `high` còn lại và đo bảo mật OWASP ZAP. |

---

## 2. Các Khoảng Trống & Mục Tiêu Nghiệm Thu Tuần 10

| Mã Gap | Mức Độ | Mô Tả Khoảng Trống & Yêu Cầu Nghiệm Thu | Người Phụ Trách |
|---|:---:|---|---|
| **GAP-W10-01** | P0 | **Fixture Hóa đơn, Tài khoản Test Staging & CI Playwright E2E Xanh:** Staging hiện chưa có dữ liệu invoice fixture và bộ tài khoản test sạch cho E2E/đối soát; `.github/workflows/playwright-e2e.yml` chưa có run log xanh trên GitHub Actions làm minh chứng cho `QA-01` / `KPI-05`. | **Ngô Võ Tuấn An** |
| **GAP-W10-02** | P0 | **k6 SignalR, VNPay, `AI_SMART_SEARCH=true` & Tối ưu `provinces` `p99 < 400 ms`:** Ở `stress` 100 VUs, `GET /api/locations/provinces` đạt `p99 = 488,31 ms > 400 ms`; chưa chạy `load`/`stress` trên Staging cho SignalR & VNPay (`BENCHMARK-SIGNALR-VNPAY-REPORT.md` vẫn là `smoke` local) và chưa đo `AI_SMART_SEARCH=true`. Cần chốt `Q-03` (`KPI-04 <= 300 ms` gắn với tải chuẩn `load` 50 VUs). | **Nguyễn Khôi Nguyên** |
| **GAP-W10-03** | P0 | **Đối soát Tài chính Staging (PDF QR + Email PDF SMTP + VietQR `2.000 ₫` / SePay):** Chưa có minh chứng chạy thực tế trên Staging cho xuất PDF có QR (`QRCoder`), gửi email PDF (`sent === true`) và đối soát 1 giao dịch VietQR `2.000 ₫` qua webhook SePay khớp `Payments` / `Reservations` (chốt `Q-02`). | **Nguyễn Khôi Nguyên** |
| **GAP-W10-04** | P0 | **Sửa `core-flows.spec.ts:177` & Chạy Playwright E2E Có Xác Thực Trên Staging + UAT/KPI:** Flow 06 ở `core-flows.spec.ts:177` fail nếu chạy sau 14:30 do hardcode `checkInTime = '14:00'`; chưa chạy bộ Playwright có đăng nhập lên `https://luxustay.duckdns.org` và chưa lưu biên bản đo thời gian thao tác `KPI-01` (`<= 3 phút`), `KPI-02` (`<= 2 phút`). | **Trần Trọng Tân** |
| **GAP-W10-05** | P1 | **Vá CVE `high`, OWASP ZAP Baseline & Diễn tập DR PostgreSQL 17:** `npm audit` còn 5 advisory mức `high` (`ws`, `vite`, `@grpc/grpc-js`); chưa có biên bản quét OWASP ZAP Baseline lên Staging và chưa diễn tập `pg_dump` / `pg_restore` đo RTO/RPO thực tế. | **Ngô Võ Tuấn An** |
| **GAP-W10-06** | P1 | **Biên bản WCAG 2.1 AA, Khảo sát SUS ($\ge 10$ người dùng, $\text{SUS} \ge 80$), Quyết định nhánh `593e83b` & Đóng gói Bảo vệ v2.0:** Cần hoàn tất bảng đo WCAG 2.1 AA, thu thập phiếu khảo sát SUS từ hai nhóm người dùng (khách/quản lý + nhân viên vận hành), quyết định gộp/lưu nhánh `feat/luxestay-ui-darkmode-and-bridge @ 593e83b`, chuẩn hóa Demo Seed Data 1 chạm và hoàn thiện báo cáo tổng kết + slide bảo vệ. | **Cả 3 thành viên** |

> **Quy tắc tách file Tuần 10 (Zero-Conflict):**
> - **An** phụ trách `.github/workflows/**`, `frontend/package*.json`, `deploy/**`, `scripts/demo/**`, `docs/reports/security/**`, `docs/reports/ops/**`, và khung báo cáo tổng kết.
> - **Nguyên** phụ trách `LocationsController` / cache `LocationLookupService` (tối ưu `provinces` `p99`), `scripts/load-tests/**`, `docs/reports/load-tests/**`, `docs/reports/a11y/**` và báo cáo cá nhân Nguyên.
> - **Tân** phụ trách `frontend/e2e/**`, `docs/reports/evidence/week10/**`, `docs/reports/uat/**` và báo cáo cá nhân Tân.

---

## 3. Phân Công Chi Tiết, Ranh Giới File & Tiêu Chí Nghiệm Thu Từng Thành Viên

### 3.1. Ngô Võ Tuấn An (`24TX810001` - `GinNgo`)

- **Nhánh Git:** `feature/an-week10-security-dr-demo` (cắt từ `origin/develop @ 283ec09`)
- **Nhiệm vụ chi tiết:**
  1. **Cấp Fixture Hóa Đơn, Tài Khoản Test Staging & Kích Hoạt CI Playwright (`GAP-W10-01`):**
     - Khởi tạo/xác minh trên Staging bộ tài khoản test chuẩn (Guest, Receptionist, Housekeeper, Manager, Owner) và tạo ít nhất 1 booking đã check-out + hóa đơn mẫu sạch để Nguyên và Tân nghiệm thu (tuyệt đối không đưa mật khẩu thật vào Git; lưu trong GitHub Secrets `E2E_*` hoặc trao đổi nội bộ an toàn).
     - Kích hoạt chạy thực tế `.github/workflows/playwright-e2e.yml` lên `https://luxustay.duckdns.org/` và lưu run URL xanh làm bằng chứng `QA-01` / `KPI-05`.
  2. **Vá Advisory `high` & Quét Bảo Mật OWASP ZAP Baseline (`GAP-W10-05`):**
     - Cập nhật `frontend/package-lock.json` xử lý nhóm CVE `high` (`ws`, `vite`, `@grpc/grpc-js`) sao cho `npm --prefix frontend audit --audit-level=high` đạt mức tối ưu không breaking change, chạy lại build + Vitest full suite.
     - Chạy OWASP ZAP Baseline scan (`zap-baseline.py`) nhắm vào `https://luxustay.duckdns.org/`, xử lý triệt để các cảnh báo Medium/High (security headers, cookies, CORS) và lưu báo cáo tại `docs/reports/security/OWASP-ZAP-WEEK10.md` *(tạo mới)*.
  3. **Diễn Tập Backup & Restore PostgreSQL 17 (DR Drill — `GAP-W10-05`):**
     - Thực hiện diễn tập `pg_dump` (nén custom format `.dump`) và `pg_restore` vào database kiểm thử độc lập, kiểm tra toàn vẹn số bản ghi (`Properties`, `Rooms`, `Reservations`, `Payments`, `Invoices`, `GuestProfiles`, `CashierShifts`), đo thực tế **RTO** và **RPO**, lưu biên bản tại `docs/reports/ops/DR-BACKUP-RESTORE-WEEK10.md` *(tạo mới)*.
  4. **Xử Lý Nhánh Bảo Toàn `593e83b`, Demo Seed Data 1 Chạm & Đóng Gói Bảo Vệ v2.0 (`GAP-W10-06`):**
     - Rà soát các file nâng cấp UX từ `feat/luxestay-ui-darkmode-and-bridge @ 593e83b`, thống nhất với nhóm quyết định tích hợp có chọn lọc hay lưu trữ thành nhánh tham khảo riêng (không làm vỡ `i18n` và Playwright E2E).
     - Chuẩn hóa kịch bản **Demo Seed Data 1 Chạm** trong `scripts/demo/` *(tạo mới)* (dữ liệu sạch 34 tỉnh, không còn rác k6), chuẩn hóa khung Báo cáo Tổng kết Đồ án & Slide bảo vệ Hội đồng, và lập `docs/reports/BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md` *(tạo mới)*.

- **`ALLOWED FILES` (An):**
  - `.github/workflows/**`
  - `frontend/package.json`, `frontend/package-lock.json`
  - `deploy/**`
  - `scripts/demo/**` *(tạo mới)*
  - `docs/reports/security/**` *(tạo mới)*
  - `docs/reports/ops/**` *(tạo mới)*
  - `docs/reports/BAO-CAO-TUAN-10-NGO-VO-TUAN-AN-24TX810001.md` *(tạo mới)*
  - `docs/reports/BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md` *(tạo mới)*

- **`FORBIDDEN FILES` (An):**
  - Không sửa `scripts/load-tests/**`, `docs/reports/load-tests/**`, `frontend/e2e/**`, `backend/src/HotelSaas.Application/Locations/**`, `backend/src/HotelSaas.Infrastructure/Services/LocationLookupService.cs`, `docs/reports/a11y/**`, `docs/reports/uat/**`, và file báo cáo cá nhân của Nguyên/Tân.

- **Lệnh kiểm chứng (An):**
  ```powershell
  dotnet build backend/HotelSaas.slnx --verbosity minimal
  dotnet test backend/HotelSaas.slnx --no-build
  npm --prefix frontend run build
  npm --prefix frontend test -- --watch=false
  npm --prefix frontend audit --audit-level=high
  ```

---

### 3.2. Nguyễn Khôi Nguyên (`24TX810011` - `khoinguyen1310`)

- **Nhánh Git:** `feature/nguyen-week10-k6-invoice-wcag-sus` (cắt từ `origin/develop @ 283ec09`)
- **Nhiệm vụ chi tiết:**
  1. **Tối Ưu `GET /api/locations/provinces` & Chạy Full k6 Staging (`GAP-W10-02`):**
     - Rà soát `LocationsController.cs` / `LocationLookupService.cs` (bổ sung `IMemoryCache` / static immutable list hoặc `ResponseCache` nếu chưa cache) để đưa `GET /api/locations/provinces` đạt **`p99 < 400 ms`** ở `stress` 100 VUs.
     - Chạy thực tế trên `https://luxustay.duckdns.org/`:
       * `public-search.k6.js` mức `stress` (100 VUs) sau tối ưu và 1 lượt `AI_SMART_SEARCH=true` đo độ trễ live `gemini-3.5-flash-lite`.
       * `signalr-hub.k6.js` và `vnpay-checkout-ipn.k6.js` mức `load` và `stress` lên Staging (dùng token an toàn từ biến môi trường, che sạch token thành `"<redacted>"` trước khi lưu JSON).
     - Cập nhật `docs/reports/load-tests/BENCHMARK-SIGNALR-VNPAY-REPORT.md` với bảng Before/After đầy đủ và ghi rõ mốc chốt **`Q-03`**: `KPI-04 (P95 <= 300 ms)` đo trên kịch bản tải chuẩn `load` (50 VUs).
  2. **Đối Soát Tài Chính Thực Tế Trên Staging (`GAP-W10-03`):**
     - Dùng fixture & tài khoản test từ An để chạy và chụp/lưu minh chứng thực tế trên `https://luxustay.duckdns.org/`:
       * Xuất **PDF hóa đơn có mã QR** (`QRCoder`) khớp số tiền/mã đơn trên DB Staging.
       * Bấm **Gửi Email hóa đơn PDF** (`POST /api/invoices/send-email`) xác nhận `sent === true` và nhận được email đính kèm PDF hợp lệ.
       * Tạo giao dịch **VietQR `2.000 ₫`** (`OverrideAmountVnd`) và đối soát webhook SePay hợp lệ (`HMAC-SHA256` / `Apikey`) cập nhật trạng thái `Payments` / `Reservations` (ghi chú chốt phạm vi `Q-02`).
  3. **Biên Bản Kiểm Toán WCAG 2.1 AA & Khảo Sát SUS (`GAP-W10-06`):**
     - Lập biên bản đo kiểm WCAG 2.1 AA cho nhóm màn hình `Dashboard`, `Reports`, `Rates`, `RoomTypes`, `Promotions`, `B2C Booking` tại `docs/reports/a11y/WCAG-21-AA-AUDIT-WEEK10.md` *(tạo mới)* (contrast `>= 4.5:1`, thứ tự Tab, `aria-label`, trạng thái lỗi).
     - Thu thập tối thiểu `5` phiếu khảo sát SUS từ người thử nghiệm đóng vai Khách B2C & Quản lý doanh thu (gộp cùng `>= 5` phiếu của Tân đạt $\ge 10$ phiếu, mục tiêu $\text{SUS} \ge 80$), lưu tổng hợp vào `docs/reports/BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md` *(tạo mới)*.

- **`ALLOWED FILES` (Nguyên):**
  - `backend/src/HotelSaas.WebApi/Controllers/LocationsController.cs`
  - `backend/src/HotelSaas.Infrastructure/Services/LocationLookupService.cs`
  - `backend/tests/HotelSaas.WebApi.Tests/Controllers/LocationsAndAiChatTests.cs`
  - `scripts/load-tests/**`
  - `docs/reports/load-tests/**`
  - `docs/reports/a11y/**` *(tạo mới)*
  - `docs/reports/evidence/week10/finance-*.png` *(tạo mới)*
  - `docs/reports/BAO-CAO-TUAN-10-NGUYEN-KHOI-NGUYEN-24TX810011.md` *(tạo mới)*

- **`FORBIDDEN FILES` (Nguyên):**
  - Không sửa `.github/workflows/**`, `frontend/package*.json`, `frontend/e2e/**`, `deploy/**`, `scripts/demo/**`, `docs/reports/{security,ops,uat}/**`, hay file báo cáo cá nhân của An/Tân.

- **Lệnh kiểm chứng (Nguyên):**
  ```powershell
  dotnet build backend/HotelSaas.slnx --verbosity minimal
  dotnet test backend/HotelSaas.slnx --no-build --filter "FullyQualifiedName~LocationsAndAiChat|FullyQualifiedName~Invoice|FullyQualifiedName~SepayWebhook|FullyQualifiedName~VnpayIntegration"
  node --check scripts/load-tests/public-search.k6.js
  ```

---

### 3.3. Trần Trọng Tân (`24TX810025` - `trantrongtan096`)

- **Nhánh Git:** `feature/tan-week10-e2e-staging-uat-sus` (cắt từ `origin/develop @ 283ec09`)
- **Nhiệm vụ chi tiết:**
  1. **Sửa `core-flows.spec.ts:177` & Chạy Playwright E2E Xác Thực Trên Staging (`GAP-W10-04`):**
     - Khắc phục lỗi hardcode `checkInTime = '14:00'` tại `frontend/e2e/core-flows.spec.ts:177` (tính giờ nhận phòng động theo thời gian hiện tại hoặc dùng khung hợp lệ trong tương lai để test luôn pass bất kể giờ chạy trong ngày).
     - Chạy pass **100%** trọn bộ `12` kịch bản Tuần 08 + `5` kịch bản Tuần 09 (`W9-01..W9-05`) trên Local.
     - Dùng bộ tài khoản & dữ liệu sạch trên Staging (do An cung cấp) để chạy bộ Playwright E2E có xác thực (`@public` + authenticated smoke/operations) nhắm vào `https://luxustay.duckdns.org/`, lưu screenshot minh chứng tại `docs/reports/evidence/week10/` *(tạo mới)*.
  2. **Nghiệm Thu UAT 3 Vai Trò Vận Hành & Đo `KPI-01` / `KPI-02` (`GAP-W10-04`):**
     - Thực hiện và ghi biên bản UAT trực tiếp trên Staging tại `docs/reports/uat/UAT-OPERATIONS-KPI-WEEK10.md` *(tạo mới)* cho:
       * **Lễ tân:** Đặt phòng tại quầy, nhận phòng, trả phòng, đổi mã PIN SmartLock, kiểm tra cảnh báo khách Blacklist.
       * **Thu ngân:** Mở ca (`OpeningFloatVnd`), thu tiền / hoàn tiền không trùng (`pg_advisory_xact_lock`), đóng ca chốt két (`VarianceVnd`), xuất & in hóa đơn khổ A4.
       * **Buồng phòng (Mobile `375×812`):** Nhận thông báo SignalR real-time, nhận việc `Dirty -> Cleaning -> Clean`, kiểm tra khoảng đệm dọn phòng `30` phút (`BR-HK01`).
     - Đo thời gian thao tác thực tế xác nhận đạt **`KPI-01 <= 3 phút`** (tìm phòng -> giữ chỗ) và **`KPI-02 <= 2 phút`** (check-in / check-out tại quầy).
  3. **Thu Thập Khảo Sát SUS & Rà Soát Báo Cáo (`GAP-W10-06`):**
     - Thu thập tối thiểu `5` phiếu khảo sát SUS từ người dùng đóng vai Lễ tân / Thu ngân / Buồng phòng, ghi kết quả chi tiết và bảng tổng hợp vào `docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md` *(tạo mới)* (sử dụng đúng tên model AI thực tế, không dùng tên model giả định).

- **`ALLOWED FILES` (Tân):**
  - `frontend/e2e/**`
  - `docs/reports/evidence/week10/e2e-*.png` *(tạo mới)*
  - `docs/reports/evidence/week10/uat-*.png` *(tạo mới)*
  - `docs/reports/uat/**` *(tạo mới)*
  - `docs/reports/BAO-CAO-TUAN-10-TRAN-TRONG-TAN-24TX810025.md` *(tạo mới)*

- **`FORBIDDEN FILES` (Tân):**
  - Không sửa `.github/workflows/**`, `frontend/package*.json`, `backend/src/**`, `scripts/load-tests/**`, `scripts/demo/**`, `docs/reports/{security,ops,a11y,load-tests}/**`, hay file báo cáo cá nhân của An/Nguyên.

- **Lệnh kiểm chứng (Tân):**
  ```powershell
  npm --prefix frontend run build
  npx --prefix frontend playwright test frontend/e2e/core-flows.spec.ts frontend/e2e/housekeeping-crm.spec.ts frontend/e2e/week9-operations.spec.ts
  ```

---

## 4. Trình Tự Tích Hợp, Chuẩn Git & Checklist Đóng Gói Bảo Vệ v2.0

1. **Quy tắc Git bắt buộc (từ phản hồi GVHD):**
   - Mỗi thành viên làm việc trên nhánh cá nhân, push bằng đúng tài khoản GitHub đăng ký (`GinNgo`, `khoinguyen1310`, `trantrongtan096`).
   - Tuyệt đối không commit mật khẩu, API key hay thông tin đăng nhập tài khoản test vào Git.
   - Mọi commit tích hợp (`--no-ff`) hoặc chỉnh sửa phối hợp trên `develop` **bắt buộc phải gắn trailer `Co-authored-by:`** tương ứng của thành viên tham gia.
2. **Thứ tự hợp nhất cuối tuần:**
   - Merge An (Fixture/Playwright CI/ZAP/DR) → Merge Nguyên (`provinces` cache + k6 Staging + Tài chính + WCAG) → Merge Tân (E2E fix + Staging E2E + UAT/KPI) → Lập `BAO-CAO-TUAN-10-DE-TAI-578-HCMUTE.md`, `KHAI-BAO-AI-TUAN-10-DE-TAI-578.md`, và `BAO-CAO-TONG-KET-DE-TAI-578-HCMUTE.md`.
3. **Checklist Code Freeze v2.0 (trước khi nộp hội đồng):**
   - `dotnet build backend/HotelSaas.slnx --verbosity minimal` (`0` warnings, `0` errors).
   - `dotnet test backend/HotelSaas.slnx --no-build` (`100%` PASS).
   - `npm --prefix frontend run build` & `npm --prefix frontend test -- --watch=false` (`100%` PASS).
   - `npm --prefix frontend audit --audit-level=critical` (và kiểm tra `high` ở mức sạch nhất có thể).
   - `npx --prefix frontend playwright test` (`100%` PASS cả Local và Staging smoke/auth).
   - Toàn bộ bảng truy vết `FR-01..08`, `NFR-01..04`, `QA-01`, `OPS-01`, `KPI-01..05` và các mục mở `Q-01..03` trong `YEU-CAU-DE-TAI-578-HCMUTE.md` đều có bằng chứng đối chiếu hoàn chỉnh.
