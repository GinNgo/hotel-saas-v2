**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 08 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Thời gian báo cáo:** 25/11/2026 – 30/11/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo Tuần 08:** `develop` [`680ce83`](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83), `main` [`a1b1d8d`](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d) ([PR #31](https://github.com/GinNgo/hotel-saas-v2/pull/31) – [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) đã merge hết, `0` PR mở)

| STT | Họ và tên | MSSV | GitHub | Nhánh Tuần 08 |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) | `develop` / `main` ([PR #31](https://github.com/GinNgo/hotel-saas-v2/pull/31)–[#44](https://github.com/GinNgo/hotel-saas-v2/pull/44)) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) | `feature/nguyen-week8-invoices-reports-k6` ([`1380283`](https://github.com/GinNgo/hotel-saas-v2/commit/1380283), [`680ce83`](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83)) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) | `feature/tan-week8-playwright-housekeeping-crm` ([`965439e`](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) → [`62dbd29`](https://github.com/GinNgo/hotel-saas-v2/commit/62dbd29)) |

---

## 1. Kết Quả Công Việc Tuần 08 (`25/11/2026 – 30/11/2026`)

### 1.1. Ngô Võ Tuấn An (`24TX810001` — `GinNgo`)

- **Ổn định hóa Staging VPS & Observability ([PR #31](https://github.com/GinNgo/hotel-saas-v2/pull/31)–[#40](https://github.com/GinNgo/hotel-saas-v2/pull/40), [#43](https://github.com/GinNgo/hotel-saas-v2/pull/43)–[#44](https://github.com/GinNgo/hotel-saas-v2/pull/44)):**
  - Tự xoay khóa `JWT_SECRET_KEY` placeholder trên VPS và đồng bộ biến SePay/SMTP không làm ghi đè cấu hình thực tế (`deploy/vps-rolling-update.sh`).
  - Vá lỗi Prometheus scrape 401 (`metrics_api_key`), bổ sung CMS observability & runtime HTTP payload logging masking; vá tự động `Permissions-Policy: geolocation=(self)` và khối **`handle @blocked_internal { respond 403 }`** để root `/metrics` và `/swagger*` trên VPS Staging trả đúng `HTTP 403` (`PR #44`, `4fe77be` → `main @ a1b1d8d`, CD run `46390407914`).
- **Bảo mật `BR-SEC03`, Legal Config, Audit RBAC & CI CVE Gates ([`74b3ac9`](https://github.com/GinNgo/hotel-saas-v2/commit/74b3ac9), [`0d7ff14`](https://github.com/GinNgo/hotel-saas-v2/commit/0d7ff14), [`6c095f5`](https://github.com/GinNgo/hotel-saas-v2/commit/6c095f5), [PR #41](https://github.com/GinNgo/hotel-saas-v2/pull/41)):**
  - Bổ sung `FailedLoginCount` / `LockoutEndUtc` vào `User` (migration `20261128191212_AddUserLockoutFields`), khóa tạm 15 phút sau 5 lần đăng nhập sai liên tiếp (`LoginCommandHandler`).
  - Tạo `PlatformLegalOptions` cho `GetPrintableContractQueryHandler` (kèm unit test); gắn `[RequirePermission("AUDIT_LOGS", Read)]` lên `AuditLogsController`; gắn `canActivate: [authGuard]` cho `/booking/profile`; căn chỉnh RBAC sidebar theo JWT bitmask.
  - Bổ sung quét CVE trong `.github/workflows/ci.yml` (`dotnet list --vulnerable`, `npm audit`) và thu hẹp `.gitleaks.toml` (gỡ allowlist rộng nguyên thư mục).
- **Gemini AI 2.5 Flash 3-Stage Grounding & Dọn Proxy ([`bcffca1`](https://github.com/GinNgo/hotel-saas-v2/commit/bcffca1), [`a9777e6`](https://github.com/GinNgo/hotel-saas-v2/commit/a9777e6), [PR #41](https://github.com/GinNgo/hotel-saas-v2/pull/41)):**
  - Xây dựng `GeminiOptions`, `IGeminiAiClient`, `GeminiAiClient` gọi REST v1beta `gemini-2.5-flash` qua header `x-goog-api-key`, `responseMimeType: "application/json"`, `thinkingBudget: 0`, PII scrubbing, prompt cap `500` ký tự, latest-turn priority và fallback an toàn `"rule-fallback"`.
  - Grounding trực tiếp tồn phòng PostgreSQL (`Rooms - Reservations`) + `IPricingCalculator`, trả `RecommendedRooms[]` xác thực trên `ai-concierge-chat` và `AiSmartSearchBar` tại `/booking`. Xóa proxy AI giả ở cổng `3099` (`proxy.conf.js`), xóa stub `ai-chat-handler.js`, gộp `ai-concierge.service.ts` vào `ai.service.ts` và sửa metadata `docs/README.md`.
- **Hỗ trợ hoàn thiện `GAP-05` & Nâng cấp SePay 2k / In Hóa đơn Modal + Gửi Email PDF (`97a0bbd`, `cd7bf3d`, `9cedb62`, `901942a`, [PR #42](https://github.com/GinNgo/hotel-saas-v2/pull/42)):**
  - *(Minh bạch quyền tác giả theo yêu cầu GVHD):* Do tiến độ gấp khi nghiệm thu PR #42, **Tuấn An đã trực tiếp triển khai và commit `97a0bbd`** phần `GAP-05` (`InvoicesController`, `Application/Invoices/**`, SQL `GroupBy` trong `GetRevenueSummaryQueryHandler`, `GET /api/reports/ai-summary`, `InvoiceLedgerComponent`), cùng các nâng cấp:
    - Cấu hình `Payment:Sepay:OverrideAmountVnd` (`2.000 ₫` tại Dev/Staging) để test chuyển khoản VietQR thật dễ dàng.
    - Bổ sung `SendInvoiceEmailAsync` đính kèm PDF hóa đơn (`IEmailService`/`GmailSmtpEmailService`, `POST /api/invoices/send-email` + tự động gửi mail an toàn khi phát hành hóa đơn).
    - Xây dựng Global A4 Print Preview Modal (`<app-invoice-print-modal>`, `InvoicePrintSheetComponent`, `InvoicePrintModalService` với `{ optional: true }`) trên 5 màn hình (`payments`, `reservations`, `rooms`, `invoice-ledger`, `guest-profile`).

### 1.2. Nguyễn Khôi Nguyên (`24TX810011` — `khoinguyen1310`)

- **Báo cáo cá nhân:** [`BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md`](BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md) (commits riêng [`1380283`](https://github.com/GinNgo/hotel-saas-v2/commit/1380283) & [`680ce83`](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83) trên nhánh `feature/nguyen-week8-invoices-reports-k6`, đứng tên tác giả `KhoiNguyen` / `khoinguyen1310`).
- **Xây dựng kịch bản tải Public OTA Search (`scripts/load-tests/public-search.k6.js` — `1380283`):**
  - Mô phỏng khách tìm kiếm ngẫu nhiên 34 tỉnh/thành (`GET /api/locations/provinces`, `GET /api/public/properties` với ngày nhận/trả phòng, số khách, lọc giá `maxPrice`, `pageSize=12`) ở 3 tier `smoke` (5 VUs), `load` (10 → 50 VUs), `stress` (10 → 100 VUs).
  - Xử lý riêng giới hạn rate-limit `"public-api"` (`120 req/60s/IP`): tách metric đếm `HTTP 429` (`public_search_rate_limited`), không tính `429` là lỗi server và chỉ đo latency trên phản hồi `200`. *(Ghi nhận kỹ thuật cần chỉnh ở Tuần 9: bổ sung check header chữ thường `x-total-count` khi chạy qua HTTP/2 Caddy HTTPS).*
  - Tích hợp bước `[3/3]` vào `run-load-tests.sh` (đã kiểm `bash -n` exit `0`) và `run-load-tests.ps1`.
- **Ghi nhận trung thực phần còn chuyển sang Tuần 09:** Nguyên ghi rõ `GAP-05` (`97a0bbd`) là commit do An thực hiện; `public-search.k6.js` đã kiểm tra cú pháp (`node --check`, `bash -n`) nhưng **chưa chạy thực tế `load`/`stress` lên Staging** và chưa lập biên bản đối soát PDF QR / Email PDF / VietQR `2.000 ₫` trên DB Staging (chuyển sang Tuần 09).

### 1.3. Trần Trọng Tân (`24TX810025` — `trantrongtan096`)

- **Báo cáo cá nhân:** [`BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md`](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md) (commit riêng [`965439e`](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) trên `feature/tan-week8-playwright-housekeeping-crm`, đã merge sạch `0` conflict vào `develop @ 62dbd29`, 59 files).
- **Playwright E2E (`frontend/playwright.config.ts`, `core-flows.spec.ts`, `housekeeping-crm.spec.ts`):** Tự động hóa **12 luồng thật** không mock HTTP (bao gồm Flow 04 VietQR-only + SePay `HMAC-SHA256` `X-SePay-Signature` / `Apikey`, invalid JWT `401`, chặn chi trùng D23, 2-browser SignalR, Guest CRM), đạt **12/12 PASS (`54.5s`)** trên Local Stack và **3/3 `@public` PASS (`6.5s`)** trên Staging.
- **Housekeeping SignalR Realtime & Permission-Gating (`housekeeping.page.ts`, `notification.service.ts`, `dashboard.page.ts`):** Lắng nghe trực tiếp `ReceiveHousekeepingAlert` và `ReceiveReservationStatusUpdated` kèm lọc `tenantId`/`propertyId`, chống trùng, reconnect sync, fallback polling 10s khi mất kết nối; đồng thời khắc phục triệt để lỗi P1 `HOUSEKEEPER` bị đẩy `/forbidden` khi gọi API ngoài quyền (`RESERVATIONS:Read`, `PAYMENTS:Read`, `ROOMS:Read`, `DASHBOARD:Read`, `AUDIT_LOGS:Read`).
- **Ma trận RBAC HTTP E2E `19 × 6` & Fix Invoice SQL (`RbacPermissionMatrixE2ETests.cs`, `StaffController.cs`, `InvoiceLedgerScope.cs`):** Phủ đủ **19 / 19 `PermissionFunction` × 6 vai trò = 114/114 ô PASS** qua HTTP + PostgreSQL thật; đồng bộ `ROLES` vs `STAFF` trên `StaffController`; sửa lỗi EF Core 10 không dịch được positional record `InvoiceLedgerRow` sang SQL PostgreSQL (`HTTP 500` → `200 OK`).
- **Guest CRM không đụng DB Migration (`GuestIdentity.cs`, `GetGuestDirectoryQuery.cs`, `UpdateGuestNotesCommand.cs`, `guests.page.ts`):** Hỗ trợ đầy đủ khách thiếu SĐT, lưu `IsVip` override & `IsBlacklisted` bền vững qua `ReservationSnapshot` JSON, kèm **24 ảnh minh chứng UI** tại `docs/reports/evidence/week8/`.

---

## 2. Tổng Hợp Kiểm Chứng & Triển Khai Tuần 08

| Hạng mục kiểm chứng | Mốc Commit SHA | Kết quả thực tế | Bằng chứng |
|---|---|---|---|
| **Backend Build & Full Suite** | `develop @ 62dbd29` / `680ce83` | `0 Warning / 0 Error`; **994/994 PASS** *(1 Domain + 177 WebApi + 816 Application — 2 ca contention chạy tuần tự PASS 23s & 26s)* | Local Docker PostgreSQL 17 & CI PR #41–#44 |
| **Frontend Build & Vitest** | `develop @ 62dbd29` / `680ce83` | `ng build` PASS (`83/83 OnPush`, `0 any`); **71/71 files, 849/849 tests PASS** | CI & Local Vitest `30/11/2026` |
| **RBAC HTTP E2E Matrix** | `965439e` → `62dbd29` | **19/19 `PermissionFunction` × 6 vai trò = 114/114 ô PASS**; `RbacPermissionMatrixE2ETests` `15/15 PASS`; `CrossBranchSecurity` `7/7 PASS` | `RbacPermissionMatrixE2ETests.cs` |
| **Playwright E2E** | `965439e` → `62dbd29` | Local Stack: **12/12 PASS (`54.5s`, 0 Fail)**; Staging `@public`: **3/3 PASS (`6.5s`)** | `TEST-02-playwright-final-summary.png` |
| **k6 Public Search Syntax** | `1380283` / `680ce83` | `node --check public-search.k6.js` OK; `bash -n run-load-tests.sh` exit `0` | Chưa chạy tải thực tế (chuyển W9) |
| **Production/Staging Live Deploy** | `main @ a1b1d8d` | [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) merged; CD [`46390407914`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914) SUCCESS; `/health` & `/health/ready` `200`; `/metrics` & `/swagger*` `403`; VietQR `2.000 ₫`; `<app-invoice-print-modal>` live | Kiểm chứng HTTP trực tiếp `30/11/2026` |

---

## 3. Khai Báo Sử Dụng AI & Kế Hoạch Tuần 09

Chi tiết 5 ô khai báo AI và danh mục prompt từng thành viên Tuần 08 lưu tại:
- [`KHAI-BAO-AI-TUAN-08-DE-TAI-578.md`](KHAI-BAO-AI-TUAN-08-DE-TAI-578.md)

**Kế hoạch Tuần 09 đã chốt & ban hành** tại [`KE-HOACH-CHI-TIET-TUAN-9.md`](../team/KE-HOACH-CHI-TIET-TUAN-9.md) và [`GIAO-VIEC-VA-PROMPT-TUAN-9.txt`](../team/GIAO-VIEC-VA-PROMPT-TUAN-9.txt):
- **Ngô Võ Tuấn An (Bước 0B + Bước 1):** Cấu hình `GEMINI_API_KEY` thật & ẩn dữ liệu test k6 cũ trên Staging; tạo 1 EF Migration duy nhất (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`); hoàn thiện song ngữ VI/EN (`core/i18n/`, `<app-language-switcher>`), CI Playwright gate, Dark/Light tokens & đồng bộ `docs/sdd/`.
- **Nguyễn Khôi Nguyên:** Hoàn thiện `x-total-count` lowercase check và chạy thật k6 `load`/`stress` lên Staging + nghiệm thu PDF QR / Email PDF / VietQR `2.000 ₫`; nâng cấp biểu đồ `Chart.js` thật (`revenue-charts`), UI 1 chạm AI Dynamic Pricing ở `/rates`, kiểm toán WCAG 2.1 AA & `catalog-reports.{vi,en}.ts`.
- **Trần Trọng Tân:** Xây dựng `CashierShiftsController` + UI đóng/mở ca thu ngân, chuyển Guest CRM lên bảng `GuestProfile` DB (CCCD/Passport), xây dựng `SmartLocksController` + UI SmartLock cấp phòng che `MaskedPin`, mở rộng +5 Playwright E2E Tuần 09 (gồm Modal Print + Email & Mobile `375px`) và `operations.{vi,en}.ts`.
