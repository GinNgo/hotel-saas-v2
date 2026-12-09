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

Các prompt dưới đây được tổng hợp theo từng nhiệm vụ thực tế từ bộ prompt thực thi Tuần 09, không phải bản chép nguyên văn toàn bộ cuộc trao đổi với AI.

---

## 1. Ngô Võ Tuấn An (`24TX810001`)

**Vai trò:** Nhóm trưởng — phụ trách ổn định kênh đặt phòng đầu tuần, nền tảng DB Bước 0, khung i18n cốt lõi, tích hợp đa ngôn ngữ trên layout/trang quản trị, bảo mật CI/CVE, kích hoạt Gemini live Staging và điều phối tích hợp toàn nhóm (có `Co-authored-by:`).

### Ô 1. Công cụ AI
Google Antigravity.

### Ô 2. Phiên bản / Model
Gemini 4 Neon.

### Ô 3. Prompt đã dùng
- **Prompt 1 – Ổn định B2C & làm sạch fixture k6 (`01–03/12`):** Lọc cơ sở dữ liệu kiểm thử k6 cũ khỏi kênh public B2C, bổ sung bộ lọc bán kính + bản đồ OpenStreetMap, xử lý lệch múi giờ Việt Nam trong test công nợ và tinh chỉnh giao diện mobile/facets.
- **Prompt 2 – Xây dựng DB Foundation Bước 0:** Tạo 4 thực thể Multi-Tenant (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`), 3 enum, cấu hình EF Core Fluent API, Global Query Filters trong `ApplicationDbContext` và tạo migration `AddGuestProfileCashierShiftAndSmartLock`.
- **Prompt 3 – Khung Đa ngôn ngữ VI/EN & Layout/Admin Shell:** Xây dựng `I18nService` bằng Angular Signals, `TranslatePipe`, `<app-language-switcher>`, bộ kiểm thử đối xứng khóa `i18n.service.spec.ts`; gắn bộ chuyển đổi ngôn ngữ vào `AdminLayout`, `GuestLayout`, `AuthLayout` và chuyển nhãn trên các trang `auth/**`, `platform-*`, `audit-logs`, `ops-readiness`, `admin-*` sang `| t` kèm semantic CSS tokens Sáng/Tối.
- **Prompt 4 – Playwright CI, SDD & Khắc phục CVE:** Tạo `.github/workflows/playwright-e2e.yml`, cập nhật `docs/sdd/{01-erd,06-api-design,08-deployment-diagram}.md` và xử lý lỗ hổng Critical `websocket-driver` (`GHSA-v36f-rjg3-3v46`) trong `frontend/package-lock.json`.
- **Prompt 5 – Tích hợp nhánh, phối hợp hoàn thiện Phase 2 (`Co-authored-by:`) & kích hoạt Gemini Live (`283ec09` / `82fd642`):** Bảo toàn nhánh giao diện thử nghiệm, hợp nhất `--no-ff` các nhánh Tuần 09 của Nguyên và Tân kèm trailer `Co-authored-by:`, hỗ trợ nối tiếp Phase 2 sau Bước 0 (`8f46375`, `1ab6aae`), cập nhật `GeminiAiClient.cs` và cấu hình mặc định sang `gemini-3.5-flash-lite` (bỏ `thinkingConfig` trên dòng `gemini-3.*`), kiểm chứng live Staging và tổng hợp báo cáo Tuần 09.

### Ô 4. Nội dung AI tạo ra
- Các bản vá UX đặt phòng, lọc fixture k6, 4 entity, 4 EF configuration và migration `20261205102429_AddGuestProfileCashierShiftAndSmartLock`.
- Khung `frontend/src/app/core/i18n/*`, `<app-language-switcher>` và bản cập nhật đa ngôn ngữ trên 20 file layout/auth/admin.
- Bản cập nhật `GeminiAiClient.cs` / `GeminiOptions.cs` / compose deploy hỗ trợ `gemini-3.5-flash-lite`, workflow `.github/workflows/playwright-e2e.yml`, tài liệu SDD cập nhật, mã nguồn nối Phase 2 (`8f46375`, `1ab6aae` gắn đồng tác giả) và bản nháp tổng hợp báo cáo Tuần 09.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng
- Kiểm tra chặt chẽ không để lọt khóa/mật khẩu bí mật vào nhánh sao lưu `feat/luxestay-ui-darkmode-and-bridge @ 593e83b` bằng quét diff trước khi commit.
- Dùng `npm --prefix frontend audit fix` (không dùng `--force`) để tránh hạ cấp phá vỡ thư viện `firebase`, xác nhận `npm audit --audit-level=critical` trả về exit code `0`.
- Trực tiếp cấu hình `GEMINI_API_KEY` trong GitHub Secrets, test thực tế API Google AI Studio phát hiện `gemini-2.5-flash` bị `404` và `gemini-3.5-flash-lite` cần bỏ `thinkingConfig`, xác nhận trực tiếp trên Staging (`main @ 82fd642`, kiểm tra lại ngày `09/12/2026`) cả 3 endpoint AI đều trả `modelUsed: "gemini-3.5-flash-lite"`, `isFallback: false`, đồng thời `/metrics`, `/swagger` trả `403`, `/api/metrics`, `/api/swagger` trả `401`, `/health` và `/health/ready` trả `200`.
- Kiểm chứng trực tiếp toàn bộ cổng chất lượng qua [CI Run 48111831452](https://github.com/GinNgo/hotel-saas-v2/actions/runs/48111831452) (`283ec09`): Backend build 0 warning/0 error, Backend tests **1.074/1.074 PASS** (`Domain`: 1, `Application`: 896, `WebApi`: 177), Frontend build PASS, Frontend Vitest **81/81 file (955/955 tests) PASS**.
- Đối chiếu minh bạch các hạng mục Staging còn chuyển tiếp sang Tuần 10 (`k6` SignalR/VNPay Staging, invoice fixture PDF/Email/VietQR), không báo cáo vượt quá kết quả thực đo.

**Minh chứng:** Commits `4e4f18d`, `114ba4b`, `a2707b2`, `e327407`, `e0459fe`, `a9ae747`, `994ee3f`, `3d00abb`, `10de337`, `796977c`, `b85500f`, `18a17ab`, `09fb24f`, `f3544ee`, `8f46375`, `1ab6aae`, `283ec09`, `82fd642`, `da7ae18`, `1d0ef89`, `0c7cf95`.

---

## 2. Nguyễn Khôi Nguyên (`24TX810011`)

**Vai trò:** Phụ trách kiểm thử hiệu năng k6 trên Staging, biểu đồ doanh thu Chart.js, AI Dynamic Pricing, accessibility và phối hợp hoàn thiện từ điển i18n Catalog/Reports.

### Ô 1. Công cụ AI
ChatGPT / Codex và Kiro *(đồng bộ với `ENTRY #005` trong `docs/ai-usage-log/ai-usage-log.md`)*.

### Ô 2. Phiên bản / Model
GPT-6 (Codex) và Claude Opus 5.5.

### Ô 3. Prompt đã dùng
- **Prompt 1 – k6 Staging Public Search (`e4c4d37`):** Mở rộng `scripts/load-tests/public-search.k6.js` và runner PowerShell/Bash để chạy mức `load` (50 VUs) và `stress` (100 VUs) trên Staging, thu thập số liệu thực tế và lưu báo cáo tải.
- **Prompt 2 – Biểu đồ doanh thu, AI Dynamic Pricing & Accessibility (`4f59ac5`, `eaaf722`, `6c9f1f8`):** Tạo `RevenueChartsComponent` dùng Chart.js tích hợp vào `Dashboard` và `Reports` kèm bảng dữ liệu thay thế cho trình đọc màn hình; bổ sung panel AI Dynamic Pricing trên `Rates` và cải thiện ARIA/focus trong phạm vi 5 màn hình.
- **Prompt 3 – Sửa lỗi tooltip & tổng hợp báo cáo cá nhân (`8c89a1d`):** Sửa lỗi TypeScript khi giá trị trục Y trong tooltip Chart.js mang kiểu `number | null`, đối chiếu truy vấn read-only PostgreSQL Staging và tổng hợp báo cáo cá nhân Tuần 09.
- **Phần phối hợp hoàn thiện sau Bước 0 Foundation (`8f46375` / `a7e8892`, đồng tác giả cùng nhóm trưởng `GinNgo`):** Điền đủ từ điển đối xứng `catalog-reports.{vi,en}.ts`, áp dụng `| t` cho `reports`, `dashboard`, `rates`, `room-types`, `promotions`, bổ sung hộp thoại xác nhận AI Pricing (`role="dialog"`, `Escape`, cảnh báo biên độ `>= 20%`) và kiểm tra header `x-total-count` không phân biệt hoa/thường.

### Ô 4. Nội dung AI tạo ra
- Kịch bản k6 cập nhật (`public-search.k6.js` + runner), `RevenueChartsComponent` + spec, panel AI Dynamic Pricing trên `rates.page.ts` + spec, sửa lỗi tooltip `null`, bản nháp báo cáo cá nhân Tuần 09 và phần cập nhật tích hợp `catalog-reports.{vi,en}.ts` + hộp thoại xác nhận AI Pricing sau Bước 0.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng
- Tự xử lý lỗi biên dịch TypeScript khi giá trị trục Y trong tooltip Chart.js mang kiểu `number | null` bằng nhánh hiển thị dấu gạch ngang an toàn (`8c89a1d`).
- Đối chiếu số liệu k6 thực tế trên Staging (`load` 50 VUs đạt threshold; `stress` 100 VUs API tỉnh `p99 = 488,31 ms` không đạt ngưỡng `400 ms`), kiểm tra read-only DB Staging (`15` reservations, `6` payments, `0` invoices) và ghi nhận trung thực tình trạng thiếu invoice fixture & các phần chưa hoàn tất trong báo cáo cá nhân ngày `05/12/2026`.
- Kiểm chứng trên nhánh cá nhân `dotnet build` (`0` lỗi/cảnh báo) và `npm --prefix frontend run build` PASS (ghi rõ backend tests local fail 265 test do không bật PostgreSQL `127.0.0.1:5435`). Sau khi phối hợp hoàn thiện Phase 2 (`8f46375`, `Co-authored-by: Nguyễn Khôi Nguyên`), toàn bộ `node --check scripts/load-tests/public-search.k6.js` và `67/67` Vitest trong phạm vi (`i18n`, `revenue-charts`, `rates`, `reports`, `dashboard`, `invoice-ledger`) đều đạt PASS.

**Minh chứng:** Nhánh cá nhân `e4c4d37`, `4f59ac5`, `eaaf722`, `6c9f1f8`, `8c89a1d` (merge `79ce34e`); phần đồng hoàn thiện sau Bước 0 `8f46375` (merge `a7e8892`, `Co-authored-by: Nguyễn Khôi Nguyên`).

---

## 3. Trần Trọng Tân (`24TX810025`)

**Vai trò:** Phụ trách phân hệ vận hành PMS (`CashierShift`, `GuestProfile` DB CRM, `SmartLockDevice`/`SmartLockAccessLog`), kiểm toán chuỗi UI/Mobile `375px`, Playwright E2E Tuần 09 và chuẩn hóa tài liệu đối soát.

### Ô 1. Công cụ AI
Google Antigravity và OpenAI Codex *(đồng bộ với Mục 14 của `BAO-CAO-TUAN-9-TRAN-TRONG-TAN-24TX810025.md`)*.

### Ô 2. Phiên bản / Model
Gemini 4 Neon và GPT-6 Astra.

### Ô 3. Prompt đã dùng
- **Prompt 1 – Rà soát phạm vi & phương án chuẩn bị độc lập Foundation (OpenAI Codex / GPT-6 Astra):** Đối chiếu tài liệu phân công Tuần 09, tiêu chuẩn `ALLOWED FILES` / `FORBIDDEN FILES` và cấu trúc danh mục kiểm định khi Bước 0 Foundation chưa merge.
- **Prompt 2 – Phase 1 Preparation độc lập Foundation (`0791dbb`, Google Antigravity / Gemini 4 Neon):** Xây dựng `CashierShiftReconciliationCalculator`, `CashierShiftValidationRules`, `GuestProfileValidationRules` (hỗ trợ khách không SĐT, che CCCD/Passport `********1234`), `SmartLockPinMasker` + `SmartLockDeviceValidationRules` (`64` xUnit tests), 3 presentational OnPush components (`CashierShiftPanel`, `GuestProfileForm`, `SmartLockDrawer` — `12` Vitest), kiểm toán `1.143` chuỗi UI + draft `353` cặp khóa i18n, đo Mobile `375×812` trên `6/6` tuyến và viết `week9-operations.spec.ts` (`W9-04`, `W9-05`).
- **Phần phối hợp hoàn thiện Phase 2 sau Bước 0 Foundation (`1ab6aae` / `7feaa16`, đồng tác giả cùng nhóm trưởng `GinNgo`):** Nối CQRS Command/Query/Validator và Thin Controllers (`CashierShiftsController`, `GuestsController` đọc/ghi bảng `GuestProfiles`, `SmartLocksController`), tự động ghi `SmartLockAccessLogs` khi cấp lại/thu hồi PIN, tích hợp UI vào `/payments`, `/guests`, `/rooms`, đưa từ điển vào `operations.{vi,en}.ts` và kích hoạt bổ sung `W9-01`, `W9-02`, `W9-03`.

### Ô 4. Nội dung AI tạo ra
- Mã nguồn pure calculators/validators, 3 presentational Angular OnPush components, `76` unit tests mới (`64` BE + `12` FE), kiểm toán `1.143` chuỗi UI + draft `353` cặp khóa i18n, kịch bản Playwright `W9-04`/`W9-05` và bản thảo báo cáo cá nhân Phase 1 (`0791dbb`); sau Bước 0 bổ sung mã nguồn CQRS/Controllers/Services/UI Phase 2, `operations.{vi,en}.ts` và `W9-01..03` (`1ab6aae`, gắn đồng tác giả).

### Ô 5. Phần sinh viên đã sửa và kiểm chứng
- Kiểm soát chặt nguyên tắc bảo vệ PII và bảo mật PIN: không trả số CCCD/Passport nguyên bản ra danh sách khách hàng và tuyệt đối chỉ trả `MaskedPin` trong `SmartLockPinMasker` / `GetSmartLockAccessLogsQuery` / `SmartLockDrawer`.
- Trên nhánh cá nhân Phase 1 (`0791dbb`): kiểm soát đúng `17` file trong `ALLOWED FILES`, đối chiếu trung thực 2 giới hạn (`Flow 06` hardcode `14:00` và `W9-04` SMTP `sent: false`), xác minh đạt `1.065/1.065` Backend regression, `922/922` Frontend Vitest (`78/78` file), `6/6` Mobile `375×812` `0px` overflow và `2/2` active Playwright W9 (`W9-04`, `W9-05`).
- Sau khi phối hợp hoàn thiện Phase 2 (`1ab6aae`, `Co-authored-by: Trần Trọng Tân`): kiểm soát cơ chế Multi-Tenant Fail-Closed (`ICurrentTenantService`) và `[RequirePermission]` trên mọi endpoint mới, xác minh bộ kiểm thử mở rộng đạt **206/206** (`Application.Tests` bộ lọc CashierShift/Guest/SmartLock), **8/8** (`WebApi.Tests`) và **102/102** Vitest trên 8 file spec (`i18n`, `payments`, `guests`, `rooms`).

**Minh chứng:** Nhánh cá nhân `0791dbb` (merge `352ec1f`) cùng `23` commit chuẩn hóa báo cáo Tuần 07–08 (`01–04/12`); phần đồng hoàn thiện Phase 2 sau Bước 0 `1ab6aae` (merge `7feaa16`, `Co-authored-by: Trần Trọng Tân`).
