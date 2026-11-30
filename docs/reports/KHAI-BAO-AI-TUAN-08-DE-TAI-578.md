**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 08

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Thời gian báo cáo:** 25/11/2026 – 30/11/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo:** `develop` [`680ce83`](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83), `main` [`a1b1d8d`](https://github.com/GinNgo/hotel-saas-v2/commit/a1b1d8d) ([PR #31](https://github.com/GinNgo/hotel-saas-v2/pull/31) – [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44))  
**Báo cáo tiến độ:** [`BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md`](BAO-CAO-TUAN-08-DE-TAI-578-HCMUTE.md)

Trong Tuần 08, nhóm tuân thủ quy tắc tự chịu trách nhiệm theo tài khoản GitHub cá nhân: An hoàn tất bảo mật `BR-SEC03`, Gemini 2.5 Flash 3-Stage Grounding, Print Modal + Email PDF, SePay 2k và hỗ trợ `GAP-05`; Nguyên tự xây dựng và commit `public-search.k6.js` + runner; Tân tự triển khai và commit toàn trình Playwright E2E, Housekeeping SignalR, Ma trận RBAC `19 × 6`, Guest CRM và 3 bản sửa tích hợp.

---

## 1. Ngô Võ Tuấn An (`24TX810001`)

**Vai trò:** Nhóm trưởng, Bảo mật, Gemini AI Grounding, Thanh toán/Hóa đơn & CI/CD.

### Ô 1. Công cụ AI

Google Antigravity IDE.

### Ô 2. Phiên bản / model

Gemini (Antigravity Agent).

### Ô 3. Prompt đã dùng

1. **Khóa brute-force `BR-SEC03` & Security/CI (`6c095f5`, `74b3ac9`, `0d7ff14`, `a9777e6`):** Thêm `FailedLoginCount`, `LockoutEndUtc` (migration `AddUserLockoutFields`) và xử lý khóa 15 phút sau 5 lần sai trong `LoginCommandHandler`; tạo `PlatformLegalOptions` cho hợp đồng in; gắn RBAC `AUDIT_LOGS:Read` trên `AuditLogsController`, `authGuard` trên `/booking/profile`; bổ sung `dotnet list --vulnerable` và `npm audit` trong `ci.yml`, thu hẹp `.gitleaks.toml`.
2. **Gemini AI 2.5 Flash 3-Stage Grounding (`bcffca1`, `a9777e6`, `3909345`):** Thiết kế `IGeminiAiClient`/`GeminiAiClient` gọi REST v1beta qua header `x-goog-api-key`, `responseSchema` JSON, `thinkingBudget: 0`, PII scrubbing, latest-turn priority; nối DB availability (`Rooms - Reservations`) + `IPricingCalculator` sinh `RecommendedRooms[]` clickable cards trên `ai-concierge-chat` và `AiSmartSearchBar`; xóa AI proxy cổng `3099` và stub `ai-chat-handler.js`.
3. **Hóa đơn B2B, SePay `2.000 ₫`, Print Modal & Email PDF (`97a0bbd`, `cd7bf3d`, `9cedb62`, `901942a`):** Hoàn thiện `InvoicesController`, SQL `GroupBy` `GetRevenueSummaryQueryHandler`, `GET /api/reports/ai-summary`, `InvoiceLedgerComponent`; thêm `Payment:Sepay:OverrideAmountVnd` (`2.000 ₫` ở Dev/Staging); triển khai `SendInvoiceEmailAsync` đính kèm PDF và Global A4 Print Preview Modal (`<app-invoice-print-modal>`) trên 5 màn hình.
4. **Caddy 403 Enforcement & Tích hợp Tuần 08 (`62dbd29`, `4fe77be`):** Merge sạch nhánh Tuần 08 của Tân (`965439e`) vào `develop`, kiểm tra full test suite, và cập nhật `deploy/vps-rolling-update.sh` để `/metrics` và `/swagger*` trên VPS trả `HTTP 403`.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Trong `InvoiceLedgerComponent`, gọi `page.set(1); loadAll();` trực tiếp trong `effect()` làm kẹt phân trang khi người dùng chuyển trang hoặc lọc.
- `SendInvoiceEmailCommandHandler` ban đầu xử lý `inv.IssuedAtUtc ?? inv.CreatedAtUtc` trong khi `IssuedAtUtc` không nullable; và `InvoiceHandlersTests` dùng sai tên enum `TenantStaff` / `StaffRole.Manager` / `ForbiddenException` khiến build test lỗi ban đầu.
- Khi tích hợp `<app-invoice-print-modal>` vào 5 màn hình, `reservations.page.spec.ts` trên CI báo `NG0201: No provider found for _InvoicePrintModalService` vì test spec này khởi tạo `Injector.create` tối giản.
- Hàm vá Caddyfile ở PR #43 đặt `respond @blocked_internal 403` ngoài `handle` nên bị `handle { reverse_proxy frontend:80 }` chiếm trước; ngoài ra khi chạy song song `dotnet test` cùng `ng build` + `vitest` trên máy dev đã gây timeout giả ở 2 test PostgreSQL.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Bọc `untracked(...)` đúng chỗ trong `InvoiceLedgerComponent` và sửa toàn bộ test fixture DTO (`PagedResult.hasPreviousPage`/`hasNextPage`, `checkInPolicyText`, `ReservationCodeRegex`) qua build & Vitest thực tế.
- Đổi injection ở cả 5 màn hình sang `inject(InvoicePrintModalService, { optional: true })` kèm fallback (`901942a`), giúp toàn bộ **71/71 file, 849/849 Vitest tests** và CI PR #42 xanh 100%.
- Sửa Caddy rule thành `handle @blocked_internal { respond 403 }` ở [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) (`main @ a1b1d8d`, CD [`46390407914`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914)), kiểm tra trực tiếp `/metrics` & `/swagger*` trả `403`.
- Chạy kiểm chứng tuần tự lại 2 ca bị contention DB (`LocalDevDataSeederWebApiPipelineTests` 23s, `P2B02_BtreeGistLifecycleAndConcurrencyTests` 26s) đều **PASS 100%** (tổng backend **994/994 PASS**).

**Minh chứng:** [PR #41 (`d5c1080`)](https://github.com/GinNgo/hotel-saas-v2/pull/41), [PR #42 (`d0738a5`)](https://github.com/GinNgo/hotel-saas-v2/pull/42), [PR #44 (`a1b1d8d`)](https://github.com/GinNgo/hotel-saas-v2/pull/44).

---

## 2. Nguyễn Khôi Nguyên (`24TX810011`)

**Vai trò:** Danh mục, Hóa đơn, Báo cáo SQL & Kiểm thử hiệu năng k6.

### Ô 1. Công cụ AI

Kiro.

### Ô 2. Phiên bản / model

Claude.

### Ô 3. Prompt đã dùng

- **Đối chiếu & Thiết kế `public-search.k6.js` (`1380283`):** Đối chiếu kế hoạch Tuần 07/08 với các endpoint công khai trong mã nguồn (`PublicController`, `LocationsController`, `Program.cs`), viết kịch bản k6 tìm kiếm B2C ngẫu nhiên theo 34 tỉnh/thành hỗ trợ 3 mức tải `smoke`/`load`/`stress`, kèm ngưỡng latency `public_provinces_duration_ms` (`p95 < 200ms`) và `public_search_duration_ms` (`p95 < 800ms`, `p99 < 1500ms`).
- **Tích hợp Runner & Báo cáo (`1380283`, `680ce83`):** Thêm bước `[3/3]` vào `scripts/load-tests/run-load-tests.sh` và `scripts/load-tests/run-load-tests.ps1`, xuất file summary riêng và soạn báo cáo cá nhân `BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md` theo đúng chuẩn quy định commit SHA.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Ban đầu kịch bản k6 có nguy cơ tính các phản hồi `HTTP 429` từ policy `"public-api"` (`120 req/60s/IP` trong `Program.cs`) thành lỗi thất bại của chức năng tìm kiếm khi chạy tải từ một IP.
- Kịch bản `public-search.k6.js` hiện đang kiểm tra `r.headers['X-Total-Count']` phân biệt hoa thường, có thể không khớp khi chạy qua Caddy HTTPS HTTP/2 (trả key chữ thường `x-total-count`).
- Kịch bản mới kiểm tra cú pháp tĩnh, chưa có lượt chạy đo thực tế trên Local hoặc VPS Staging do máy làm việc của sinh viên chưa bật Docker/k6.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Cấu hình `http.setResponseCallback(http.expectedStatuses(200, 429))`, tách riêng `429` vào metric `public_search_rate_limited`, chỉ ghi latency tìm kiếm khi status là `200`, và kiểm tra cú pháp bằng `node --check scripts/load-tests/public-search.k6.js` (0 lỗi) + PowerShell parser trên `run-load-tests.ps1` (nhóm trưởng kiểm chứng thêm `bash -n run-load-tests.sh` exit `0` và đối chiếu shape JSON API live).
- Ghi nhận trung thực trong [`BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md`](BAO-CAO-TUAN-8-NGUYEN-KHOI-NGUYEN-24TX810011.md): phần `GAP-05` (`97a0bbd`) do Tuấn An commit, còn việc chạy thật k6 `load`/`stress` & đối soát DB Staging chuyển sang Tuần 09 cùng chỉnh check header `x-total-count`.

**Minh chứng:** Commits [`1380283`](https://github.com/GinNgo/hotel-saas-v2/commit/1380283), [`680ce83`](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83) trên nhánh `feature/nguyen-week8-invoices-reports-k6` (tác giả `khoinguyen1310`).

---

## 3. Trần Trọng Tân (`24TX810025`)

**Vai trò:** Vận hành PMS, Guest CRM, Realtime SignalR & Playwright E2E / Ma trận RBAC.

### Ô 1. Công cụ AI

OpenAI Codex & Google Antigravity IDE.

### Ô 2. Phiên bản / model

GPT-6 Astra & Gemini 4 Neon.

### Ô 3. Prompt đã dùng

1. **Rà soát & Kế thừa Tuần 07 (`T01`–`T04`):** Đối chiếu `ALLOWED FILES`, thiết kế Playwright E2E phủ 10+ luồng thật (không mock HTTP, Flow 04 theo VietQR-only & SePay HMAC-SHA256/Apikey), nối SignalR realtime cho `housekeeping.page.ts`, ma trận `19 × 6` trong `RbacPermissionMatrixE2ETests.cs` và Guest CRM không đụng DB migration.
2. **Triển khai & Gỡ lỗi Tích hợp (`965439e`):** Khắc phục lỗi P1 `HOUSEKEEPER` bị đẩy sang `/forbidden` (`Nhóm A`), đồng bộ phân quyền `ROLES` vs `STAFF` trên `StaffController.cs` (`Nhóm B`), khắc phục `GET /api/invoices` HTTP `500` trên EF Core 10/PostgreSQL 17 (`Nhóm C`), xây dựng regression tests và chụp 24 ảnh minh chứng UI (`Nhóm D`).

### Ô 4. Nội dung AI tạo ra còn sai sót

- Trong lượt chạy Playwright Baseline trước sửa (`Run #1` và `Run #3`), Flow 07 (`HOUSEKEEPER`) thất bại (`11/12 PASS, 1 FAIL`) vì `NotificationService` và `DashboardPage` vẫn tự gọi `/api/reservations` / `/api/payments` / `/api/dashboard` khi `HOUSEKEEPER` không có quyền, khiến interceptor điều hướng về `/forbidden`.
- `StaffController.cs` ban đầu gắn cứng `"STAFF"` lên toàn bộ 6 endpoint `/api/staff/roles*`, khiến ma trận `ROLES` bị lệch (ví dụ `MANAGER` vượt guard `POST /api/staff/roles`).
- `InvoiceLedgerScope.cs` dùng positional record `InvoiceLedgerRow(Invoice, Reservation)` khiến EF Core 10 không dịch được `.OrderByDescending(...)` và `.GroupBy(...)` sang SQL PostgreSQL 17, gây lỗi `HTTP 500` cho 3 ca kiểm thử RBAC `INVOICES`.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Thêm fail-closed permission-gating qua `TokenStorageService.hasPermission()` + stale-context guard ở `notification.service.ts` & `dashboard.page.ts` (không cấp thêm quyền cho `HOUSEKEEPER`), bổ sung 10 regression Vitest tests.
- Đồng bộ `StaffController.cs` sang `[RequirePermission("ROLES", ...)]` (giữ `RequireAnyPermission("ROLES", Read, "STAFF", Read)` cho dropdown `GET /api/staff/roles`).
- Viết lại `InvoiceLedgerRow` và `InvoiceCollectionRow` trong `InvoiceLedgerScope.cs` sang property-initializer để phân trang và `GROUP BY` dịch 100% sang SQL PostgreSQL 17.
- Kiểm chứng lại toàn bộ: **992/992** Backend tests, **70/70 file (846/846)** Frontend Vitest, **19/19 `PermissionFunction` × 6 = 114/114** ô RBAC HTTP, **12/12** Playwright Local PASS (`54.5s`) + **3/3 `@public`** Staging PASS, và 24 ảnh minh chứng không tràn ngang (`0px`).

**Minh chứng:** Commit [`965439e`](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) (merge vào `develop @ 62dbd29`), [`BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md`](BAO-CAO-TUAN-8-TRAN-TRONG-TAN-24TX810025.md), [`docs/reports/evidence/week8/`](evidence/week8/).

---

## 4. Tổng Hợp Minh Chứng GitHub Tuần 08

| PR / Commit | Tác giả | Nội dung chính | Link |
| :---: | :--- | :--- | :--- |
| **PR #31–#40** | `GinNgo` | Tự xoay `JWT_SECRET_KEY`, fix `deploy/vps-rolling-update.sh`, geolocation Caddy, Prometheus 401, CMS log masking | [#40](https://github.com/GinNgo/hotel-saas-v2/pull/40) |
| **PR #41 (`d5c1080`)** | `GinNgo` | `BR-SEC03` lockout, `PlatformLegalOptions`, Audit RBAC, CI CVE gates, Gemini 2.5 Flash 3-Stage Grounding | [#41](https://github.com/GinNgo/hotel-saas-v2/pull/41) |
| **PR #42 (`d0738a5`)** | `GinNgo` | `InvoicesController` + SQL Reports (`97a0bbd`), SePay 2k (`cd7bf3d`), Modal Print + Email PDF (`9cedb62`, `901942a`) | [#42](https://github.com/GinNgo/hotel-saas-v2/pull/42) |
| **PR #43–#44 (`a1b1d8d`)** | `GinNgo` | Chặn root `/metrics` & `/swagger*` trả `HTTP 403` bằng Caddy `handle @blocked_internal` (CD `46390407914`) | [#44](https://github.com/GinNgo/hotel-saas-v2/pull/44) |
| **Merge `62dbd29`** | `trantrongtan096` (`965439e`) | Playwright E2E `12/12`, Housekeeping SignalR, RBAC `19×6`, Guest CRM & 3 bản sửa tích hợp | [965439e](https://github.com/GinNgo/hotel-saas-v2/commit/965439e) |
| **Commits `1380283`, `680ce83`** | `khoinguyen1310` | `scripts/load-tests/public-search.k6.js` 34 tỉnh, cập nhật runner `.sh`/`.ps1` & Báo cáo cá nhân Tuần 08 | [680ce83](https://github.com/GinNgo/hotel-saas-v2/commit/680ce83) |
