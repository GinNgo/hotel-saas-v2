**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# KHAI BÁO SỬ DỤNG AI VÀ PROMPT THỰC HIỆN TUẦN 07

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Thời gian báo cáo:** 19/11/2026 – 24/11/2026  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo:** `develop` [`369537f`](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), `main` [`0ef301d`](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d) ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29), [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30))  
**Báo cáo tiến độ:** [`BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md`](BAO-CAO-TUAN-07-DE-TAI-578-HCMUTE.md)

Trong Tuần 07, nhóm sử dụng AI hỗ trợ hoàn thiện Waves 1–12 (SePay VietQR webhook, bảo mật Refresh Token/Print/NotificationHub, Structured Logging & Grafana Ops, Google GIS, rà soát k6 và chuẩn bị đặc tả E2E/RBAC Tuần 08).

---

## 1. Ngô Võ Tuấn An (`24TX810001`)

**Vai trò:** Nhóm trưởng, Kiến trúc, Bảo mật, Thanh toán SePay, Observability & CI/CD.

### Ô 1. Công cụ AI

Google Antigravity IDE.

### Ô 2. Phiên bản / model

Gemini (Antigravity Agent).

### Ô 3. Prompt đã dùng

1. **Bảo mật đa tầng (`55da312`, `0125249`, `a035261`, `67210a5`):** Băm `RefreshToken` bằng SHA-256; xóa SuperAdmin bypass trong `PermissionAuthorizationHandler.cs`; sửa IDOR `PublicController.CreateHold` chỉ lấy `GuestUserId` từ JWT claims; đóng bypass in hóa đơn qua mã xác nhận 6 ký tự; cấu hình `AddRateLimiter`/`UseRateLimiter`; chặn seed dev ở Production và chặn `dev-mock-token` trên `Release`; bật `gitleaks` blocking và cấu hình allowlist hẹp cho Firebase web client config công khai.
2. **Thanh toán SePay VietQR & Per-Property Webhook (`672dc28`, `d561630`, `9837b7e`):** Xây dựng `WebhooksController` (`POST /api/webhooks/sepay`), `ProcessSepayWebhookCommand` và `GetSubscriptionVietQrQuery`; thêm `SepayApiKey` riêng theo từng chi nhánh (`20261123120000_AddPerPropertySepayApiKey`), xác thực kép `HMAC-SHA256` (`X-SePay-Signature`) + `Apikey`, chuyển B2C checkout sang chuẩn VietQR-only và đồng bộ SignalR làm mới trang thu ngân.
3. **Observability Wave 11 (`d1fefe1`, `aadf7aa`):** Cấu hình Structured JSON Logging (`RenderedJsonFormatter`), migration `AllowPlatformScopeAuditLogs`, `Wave11AuditCompletenessTests`, Grafana Ops Dashboard tiếng Việt (`hotelsaas-ops-logs-vn.json`) và tự động deploy PLG stack trên VPS trong `cd-vps.yml`.
4. **Hợp nhất Tuần 06 & Khắc phục góp ý GVHD:** Lập bảng giải trình commit Tuần 5–6 (`GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md`) và sửa `deploy/vps-rolling-update.sh` để Caddy trên VPS chặn `/metrics` và `/swagger*` trả đúng `HTTP 403`.

### Ô 4. Nội dung AI tạo ra còn sai sót

- `GetPrintableInvoiceQueryHandler` ban đầu vẫn cho phép mở toàn bộ PII chỉ với `ConfirmationCode` 6 ký tự trên endpoint công khai.
- Trong Wave 12, `copySepayWebhookUrl` cập nhật trạng thái bất đồng bộ gây flake microtask trong bộ test Vitest của `policies.page.spec.ts`.
- Khi bật `gitleaks` ở chế độ chặn lỗi (`continue-on-error: false`), CI báo chặn nhầm `apiKey` công khai của Firebase Web Client và key `sessionStorage` UI trong `environment*.ts`.
- Khi mới viết hàm vá Caddyfile trong `deploy/vps-rolling-update.sh`, lệnh `respond @blocked_internal 403` đứng ngoài block `handle` nên trong Caddy v2 vẫn bị khối `handle { reverse_proxy frontend:80 }` bắt trước và trả `HTTP 200`.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Chỉnh sửa `GetPrintableInvoiceQueryHandler.cs` yêu cầu xác thực phiên hợp lệ hoặc `LookupToken` đầy đủ chưa thu hồi, bổ sung test `GetPrintableInvoiceTests.cs`.
- Sửa `copySepayWebhookUrl` về cập nhật đồng bộ tại commit [`369537f`](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), toàn bộ Vitest chạy ổn định không flake.
- Tinh chỉnh rule allowlist hẹp theo đường dẫn cụ thể trong `.gitleaks.toml` (`67210a5`) giúp `gitleaks` đạt chuẩn fail-closed trên cả PR và push.
- Bọc rule chặn `/metrics` và `/swagger*` trong `handle @blocked_internal { respond 403 }` ở đầu site block `luxustay.duckdns.org` (`4fe77be`, [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44)), deploy qua CD run [`46390407914`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914) và kiểm chứng trực tiếp `/metrics`, `/swagger`, `/swagger/index.html` trả `HTTP 403`.

**Minh chứng:** [PR #30 (`0ef301d`)](https://github.com/GinNgo/hotel-saas-v2/pull/30), [PR #44 (`a1b1d8d`)](https://github.com/GinNgo/hotel-saas-v2/pull/44), [CD Run `46390407914`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914).

---

## 2. Nguyễn Khôi Nguyên (`24TX810011`)

**Vai trò:** Danh mục, Hóa đơn, Báo cáo SQL & Kiểm thử hiệu năng k6.

### Ô 1. Công cụ AI

OpenAI Codex CLI.

### Ô 2. Phiên bản / model

GPT-6 Astra.

### Ô 3. Prompt đã dùng

- **Kiểm toán bộ test tải k6 (`d86b069`):** Rà soát `scripts/load-tests/vnpay-checkout-ipn.k6.js`, `signalr-hub.k6.js` và runner; loại bỏ toàn bộ giá trị secret mặc định và `dev-mock-token`, chuẩn hóa tham số theo 3 tier `smoke`/`load`/`stress`.
- **Siết cô lập báo cáo chuỗi (`d86b069`):** Kiểm tra `GetGroupAnalyticsQueryHandler.cs` đảm bảo từ chối truy vấn khi thiếu ngữ cảnh property hoặc thiếu cờ `IsTenantWide`.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Trong các phiên bản k6 trước đó còn giữ chuỗi fallback secret và token giả để tiện chạy nhanh ở máy cục bộ, không an toàn khi quét `gitleaks` hoặc chạy trên Staging.
- `GetGroupAnalyticsQueryHandler` cần kiểm tra rẽ nhánh rõ hơn giữa quyền toàn chuỗi `IsTenantWide` và giới hạn chi nhánh đơn lẻ.
- Phần việc mở rộng `InvoicesController`, tối ưu `GetRevenueSummaryQueryHandler` và `public-search.k6.js` chưa kịp triển khai và kiểm chứng chạy tải thực tế trên VPS Staging trong Tuần 07.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Đã tự xóa secret VNPay mặc định và `dev-mock-token` khỏi script k6, đồng bộ phân tầng `smoke`/`load`/`stress` và siết guard trong `GetGroupAnalyticsQueryHandler.cs` tại commit [`d86b069`](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29)).
- Ghi nhận trung thực các phần chưa kịp làm (`InvoicesController`, tối ưu SQL `GroupBy`, `public-search.k6.js`, chạy k6 Staging) để chuyển tiếp sang Tuần 08 (`KE-HOACH-CHI-TIET-TUAN-8.md`).

**Minh chứng:** [PR #29 (`b19f66c`)](https://github.com/GinNgo/hotel-saas-v2/pull/29), commit [`d86b069`](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069).

---

## 3. Trần Trọng Tân (`24TX810025`)

**Vai trò:** Vận hành PMS (Buồng phòng, Thu ngân), Guest CRM, Kiểm thử E2E & RBAC.

### Ô 1. Công cụ AI

OpenAI Codex CLI & Google Antigravity IDE.

### Ô 2. Phiên bản / model

GPT-6 Astra & Gemini (Antigravity).

### Ô 3. Prompt đã dùng

1. **Rà soát tồn đọng sau Waves 1–12:** Kiểm tra mã nguồn `housekeeping.page.ts`, `GetGuestDirectoryQuery.cs`, `UpdateGuestNotesCommand.cs`, `SeedData.cs` và các luồng Checkout/Thanh toán mới (chuyển từ VNPay sang VietQR-only & SePay) để thiết kế bộ kiểm thử Playwright E2E và ma trận RBAC `19 × 6`.
2. **Khởi tạo nhánh Tuần 07 (`dea8bb8`):** Soạn cấu hình Playwright (`frontend/playwright.config.ts`), khung các kịch bản E2E, nối `NotificationService` cho `housekeeping.page.ts`, ma trận `RbacPermissionMatrixE2ETests.cs` và thiết kế lưu VIP/Blacklist qua `ReservationSnapshot` JSON không cần migration DB.

### Ô 4. Nội dung AI tạo ra còn sai sót

- Trong kịch bản E2E ban đầu còn mô tả luồng 04 theo VNPay cũ, trong khi Wave 12 vừa chuẩn hóa B2C checkout sang **VietQR-only + SePay HMAC-SHA256/Apikey**.
- Cách kiểm thử `RbacPermissionMatrixE2ETests` ban đầu chưa tách rõ ranh giới giữa tài khoản `HOUSEKEEPER` không có quyền đọc `/api/reservations` ở UI với backend RBAC; và `GetGuestDirectoryQuery` có rủi ro gộp nhầm hai khách khác tài khoản nhưng trùng tên nếu không tách khóa `GuestIdentity`.

### Ô 5. Phần sinh viên đã sửa và kiểm chứng

- Cập nhật đặc tả và nhánh chuẩn bị `dea8bb8` khớp với baseline Wave 12 (`369537f`), chuyển kịch bản Flow 04 sang kiểm chứng **VietQR-only + SePay `X-SePay-Signature`/`Apikey`**, giữ nguyên 0 thay đổi trên `ApplicationDbContext` hay `SeedData`, để hoàn thiện nghiệm thu toàn diện ở Tuần 08.

**Minh chứng:** Nhánh [`feature/tan-week7-playwright-housekeeping-crm` (`dea8bb8`)](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8), tài liệu [`KE-HOACH-CHI-TIET-TUAN-8.md`](../team/KE-HOACH-CHI-TIET-TUAN-8.md).

---

## 4. Tổng Hợp Minh Chứng GitHub Tuần 07

| PR / Commit | Tác giả | Nội dung chính | Link |
| :---: | :--- | :--- | :--- |
| **PR #29 (`b19f66c`)** | `khoinguyen1310` (`d86b069`) | Gỡ secret/mock khỏi k6 & siết guard `GetGroupAnalyticsQueryHandler` | [#29](https://github.com/GinNgo/hotel-saas-v2/pull/29) |
| **PR #30 (`0ef301d`)** | `GinNgo` (`55da312..369537f`) | Waves 1–12: Bảo mật đa tầng, SePay Per-Property & HMAC, Grafana Ops, 34 Tỉnh/Thành | [#30](https://github.com/GinNgo/hotel-saas-v2/pull/30) |
| **Nhánh W7 (`dea8bb8`)** | `trantrongtan096` | Bản khởi tạo Playwright E2E, Housekeeping SignalR, RBAC Matrix & Guest CRM | [dea8bb8](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8) |
| **PR #44 (`a1b1d8d`)** | `GinNgo` (`4fe77be`) | Sửa Caddy live VPS trả `HTTP 403` cho `/metrics` & `/swagger*` (góp ý W6) | [#44](https://github.com/GinNgo/hotel-saas-v2/pull/44) |
