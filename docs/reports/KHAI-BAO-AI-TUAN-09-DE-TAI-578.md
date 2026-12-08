**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 09

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** Huỳnh Xuân Phụng (phunghx@hcmute.edu.vn)  
**Thời gian báo cáo:** 01/12/2026 – 09/12/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt mã nguồn:** `develop` [`283ec09`](https://github.com/GinNgo/hotel-saas-v2/commit/283ec09), `main` [`82fd642`](https://github.com/GinNgo/hotel-saas-v2/commit/82fd642)  
**Báo cáo tiến độ:** [BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md](BAO-CAO-TUAN-09-DE-TAI-578-HCMUTE.md)

Trong Tuần 09, các thành viên sử dụng công cụ AI để hỗ trợ thiết kế thực thể/migration, xây dựng khung đa ngôn ngữ VI/EN, triển khai CQRS/UI cho các phân hệ vận hành, bổ sung kiểm thử tự động và rà soát bảo mật. Mọi thay đổi đều được sinh viên trực tiếp kiểm tra, chỉnh sửa và xác minh bằng kết quả build/test thực tế.

---

## 1. Ngô Võ Tuấn An (`24TX810001`)

**Vai trò:** Nhóm trưởng — phụ trách nền tảng DB Bước 0, khung i18n cốt lõi, tích hợp đa ngôn ngữ trên các layout/trang quản trị, bảo mật CI/CVE và hợp nhất mã nguồn toàn nhóm.

### Ô 1. Công cụ AI
Google Antigravity.

### Ô 2. Phiên bản / Model
Gemini 2.5 Pro.

### Ô 3. Prompt đã dùng
- **Prompt 1 – Xây dựng DB Foundation Bước 0:** Tạo 4 thực thể Multi-Tenant (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`), 3 enum, cấu hình EF Core Fluent API, Global Query Filters trong `ApplicationDbContext` và tạo migration `AddGuestProfileCashierShiftAndSmartLock`.
- **Prompt 2 – Khung Đa ngôn ngữ VI/EN & Layout/Admin Shell:** Xây dựng `I18nService` bằng Angular Signals, `TranslatePipe`, `<app-language-switcher>`, bộ kiểm thử đối xứng khóa `i18n.service.spec.ts`; gắn bộ chuyển đổi ngôn ngữ vào `AdminLayout`, `GuestLayout`, `AuthLayout` và chuyển nhãn trên các trang `auth/**`, `platform-*`, `audit-logs`, `ops-readiness`, `admin-*` sang `| t` kèm semantic CSS tokens Sáng/Tối.
- **Prompt 3 – Playwright CI, SDD & Khắc phục CVE:** Tạo `.github/workflows/playwright-e2e.yml`, cập nhật `docs/sdd/{01-erd,06-api-design,08-deployment-diagram}.md` và xử lý lỗ hổng Critical `websocket-driver` (`GHSA-v36f-rjg3-3v46`) trong `frontend/package-lock.json`.
- **Prompt 4 – Tích hợp nhánh, chuẩn hóa Git & kích hoạt Gemini Live (`283ec09` / `82fd642`):** Bảo toàn nhánh giao diện thử nghiệm, hợp nhất `--no-ff` các nhánh Tuần 9 của Nguyên và Tân kèm trailer `Co-authored-by:`, cập nhật `GeminiAiClient.cs` và cấu hình mặc định sang `gemini-3.5-flash-lite` (bỏ `thinkingConfig` trên dòng `gemini-3.*`), kiểm chứng live Staging và tổng hợp báo cáo Tuần 09.

### Ô 4. Nội dung AI tạo ra
- Mã nguồn 4 entity, 4 EF configuration, migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
- Khung `frontend/src/app/core/i18n/*`, `<app-language-switcher>` và bản cập nhật đa ngôn ngữ trên 20 file layout/auth/admin.
- Bản cập nhật `GeminiAiClient.cs` / `GeminiOptions.cs` / compose deploy hỗ trợ `gemini-3.5-flash-lite`, workflow `.github/workflows/playwright-e2e.yml`, tài liệu SDD cập nhật và bản nháp tổng hợp báo cáo Tuần 09.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng
- Kiểm tra chặt chẽ không để lọt khóa/mật khẩu bí mật vào nhánh sao lưu `feat/luxestay-ui-darkmode-and-bridge @ 593e83b` bằng quét diff trước khi commit.
- Dùng `npm --prefix frontend audit fix` (không dùng `--force`) để tránh hạ cấp phá vỡ thư viện `firebase`, xác nhận `npm audit --audit-level=critical` trả về exit code `0`.
- Trực tiếp cấu hình `GEMINI_API_KEY` trong GitHub Secrets, test thực tế API Google AI Studio phát hiện `gemini-2.5-flash` bị `404` và `gemini-3.5-flash-lite` cần bỏ `thinkingConfig`, xác nhận lại trên Staging (`main @ 82fd642`) cả 3 endpoint AI đều trả `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`.
- Kiểm chứng trực tiếp toàn bộ cổng chất lượng qua [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) (`283ec09`): Backend build 0 warning/0 error, Backend tests **1.074/1.074 PASS** (`Domain`: 1, `Application`: 896, `WebApi`: 177), Frontend build PASS, Frontend Vitest **81/81 file (955/955 tests) PASS**.
- Đối chiếu minh bạch các hạng mục Staging còn chuyển tiếp sang Tuần 10 (`k6` SignalR/VNPay Staging, invoice fixture PDF/Email/VietQR), không báo cáo vượt quá kết quả thực đo.

**Minh chứng:** Commits `10de337`, `796977c`, `b85500f`, `18a17ab`, `09fb24f`, `f3544ee`, `da7ae18`, `283ec09`, `82fd642`.

---

## 2. Nguyễn Khôi Nguyên (`24TX810011`)

**Vai trò:** Phụ trách kiểm thử hiệu năng k6 trên Staging, biểu đồ doanh thu Chart.js, AI Dynamic Pricing, accessibility và từ điển i18n Catalog/Reports.

### Ô 1. Công cụ AI
Kiro và ChatGPT Codex.

### Ô 2. Phiên bản / Model
Claude Sonnet 4 / OpenAI Codex (o3 / GPT-4.1).

### Ô 3. Prompt đã dùng
- **Prompt 1 – k6 Staging Public Search:** Mở rộng `scripts/load-tests/public-search.k6.js` và runner PowerShell/Bash để chạy mức `load` (50 VUs) và `stress` (100 VUs) trên Staging, bổ sung kiểm tra header `x-total-count` không phân biệt chữ hoa/thường.
- **Prompt 2 – Biểu đồ doanh thu & AI Dynamic Pricing:** Tạo `RevenueChartsComponent` dùng Chart.js tích hợp vào `Dashboard` và `Reports`, bổ sung bảng dữ liệu thay thế cho trình đọc màn hình; bổ sung panel AI Dynamic Pricing trên `Rates` kèm hộp thoại xác nhận truy cập được (`role="dialog"`, `Escape`) và cảnh báo khi biên độ giá đề xuất `>= 20%`.
- **Prompt 3 – Catalog/Reports i18n & Báo cáo Tuần 09:** Điền đầy đủ từ điển đối xứng `catalog-reports.{vi,en}.ts`, áp dụng `| t` cho `reports`, `dashboard`, `rates`, `room-types`, `promotions` và tổng hợp báo cáo cá nhân từ số liệu k6 thực tế.

### Ô 4. Nội dung AI tạo ra
- Kịch bản k6 cập nhật, `RevenueChartsComponent` + spec, giao diện xác nhận và cảnh báo biên giá trên `rates.page.ts` + spec, bộ từ điển `catalog-reports.{vi,en}.ts` và bản nháp báo cáo cá nhân Tuần 09.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng
- Tự xử lý lỗi biên dịch TypeScript khi giá trị trục Y trong tooltip Chart.js mang kiểu `number | null` bằng nhánh hiển thị dấu gạch ngang an toàn.
- Đối chiếu số liệu k6 thực tế trên Staging (`load` 50 VUs đạt threshold; `stress` 100 VUs API tỉnh p99 = `488,31 ms` không đạt ngưỡng 400 ms) và ghi nhận trung thực tình trạng thiếu invoice fixture trên Staging.
- Kiểm chứng `node --check scripts/load-tests/public-search.k6.js`, `npm --prefix frontend run build` và 67/67 bài kiểm thử Vitest thuộc phạm vi (`i18n`, `revenue-charts`, `rates`, `reports`, `dashboard`, `invoice-ledger`).

**Minh chứng:** Commits `e4c4d37`, `4f59ac5`, `eaaf722`, `6c9f1f8`, `8c89a1d`, `79ce34e`, `8f46375`, `a7e8892`.

---

## 3. Trần Trọng Tân (`24TX810025`)

**Vai trò:** Phụ trách phân hệ vận hành PMS (`CashierShift`, `GuestProfile` DB CRM, `SmartLockDevice`/`SmartLockAccessLog`), từ điển Operations i18n và Playwright E2E Tuần 09.

### Ô 1. Công cụ AI
Google Antigravity.

### Ô 2. Phiên bản / Model
Gemini 2.5 Pro.

### Ô 3. Prompt đã dùng
- **Prompt 1 – Phase 1 Preparation độc lập Foundation:** Xây dựng bộ tính toán đối soát ca thu ngân `CashierShiftReconciliationCalculator`, quy tắc kiểm tra và che PII `GuestProfileValidationRules`, bộ che mã PIN `SmartLockPinMasker`, các presentational component (`CashierShiftPanel`, `GuestProfileForm`, `SmartLockDrawer`) và kiểm thử đơn vị độc lập.
- **Prompt 2 – Phase 2 Nối luồng đầu-cuối (CQRS, Controller, Angular Services):** Triển khai các CQRS Command/Query/Validator và thin Controllers (`CashierShiftsController`, `GuestsController` đọc/ghi bảng `GuestProfiles`, `SmartLocksController`), tự động ghi nhật ký `SmartLockAccessLogs` khi cấp lại/thu hồi PIN, và kết nối UI trực tiếp vào `/payments`, `/guests`, `/rooms`.
- **Prompt 3 – Operations i18n & Playwright W9-01..05:** Hoàn thiện từ điển `operations.{vi,en}.ts` đối xứng 100% khóa và bổ sung 3 kịch bản Playwright `W9-01`, `W9-02`, `W9-03` vào `frontend/e2e/week9-operations.spec.ts`.

### Ô 4. Nội dung AI tạo ra
- Mã nguồn pure calculators/validators, CQRS handlers, controllers, Angular services/components cho 3 phân hệ vận hành, bộ unit tests Backend/Frontend, từ điển `operations.{vi,en}.ts` và bộ kịch bản Playwright Tuần 09.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng
- Kiểm soát chặt nguyên tắc bảo vệ PII và bảo mật PIN: không trả số CCCD/Passport nguyên bản ra danh sách khách hàng và tuyệt đối chỉ trả `MaskedPin` trong `GetSmartLockAccessLogsQuery` và giao diện `SmartLockDrawer`.
- Kiểm soát cơ chế Multi-Tenant Fail-Closed (`ICurrentTenantService`) và quyền `[RequirePermission]` trên mọi endpoint mới, không nhận `TenantId`/`PropertyId` từ payload người dùng.
- Xác minh trực tiếp bằng kiểm thử: Backend đạt **206/206** (`Application.Tests` bộ lọc CashierShift/Guest/SmartLock) và **8/8** (`WebApi.Tests`); Frontend đạt **102/102** tests trên 8 file spec (`i18n`, `payments`, `guests`, `rooms`).

**Minh chứng:** Commits `0791dbb`, `352ec1f`, `1ab6aae`, `7feaa16`.
