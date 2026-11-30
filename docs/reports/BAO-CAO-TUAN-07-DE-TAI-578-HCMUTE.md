**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH**  
**KHOA CÔNG NGHỆ THÔNG TIN – BỘ MÔN CÔNG NGHỆ PHẦN MỀM**

# BÁO CÁO TIẾN ĐỘ TUẦN 07 VÀ KHAI BÁO SỬ DỤNG AI

**Đề tài 578:** Nền tảng Quản lý Khách sạn Đa chi nhánh theo Mô hình SaaS (Hotel SaaS Platform v2)  
**GVHD:** ThS. Huỳnh Xuân Phụng (`phunghx@hcmute.edu.vn`)  
**Thời gian báo cáo:** 19/11/2026 – 24/11/2026 *(kèm đối soát khắc phục 3 góp ý Tuần 06 đến ngày 30/11/2026)*  
**Kho mã nguồn:** [GinNgo/hotel-saas-v2](https://github.com/GinNgo/hotel-saas-v2)  
**Môi trường thử nghiệm:** [luxustay.duckdns.org](https://luxustay.duckdns.org)  
**Mốc chốt báo cáo Tuần 07:** `develop` [`369537f`](https://github.com/GinNgo/hotel-saas-v2/commit/369537f), `main` [`0ef301d`](https://github.com/GinNgo/hotel-saas-v2/commit/0ef301d) ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29) & [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30))

| STT | Họ và tên | MSSV | GitHub |
| :---: | :--- | :--- | :--- |
| 1 | Ngô Võ Tuấn An (Nhóm trưởng) | `24TX810001` | [GinNgo](https://github.com/GinNgo) |
| 2 | Nguyễn Khôi Nguyên | `24TX810011` | [khoinguyen1310](https://github.com/khoinguyen1310) |
| 3 | Trần Trọng Tân | `24TX810025` | [trantrongtan096](https://github.com/trantrongtan096) |

---

## 1. Hoàn Tất 3 Yêu Cầu Của GVHD Từ Nhận Xét Tuần 06

### 1.1. Việc 1 — Giải trình phân công Tuần 5–6 (`02/11–18/11`) & quy chuẩn commit từ Tuần 7

Trong cửa sổ `02/11/2026 – 18/11/2026` trên `origin/develop`, thống kê `git shortlog -sn --no-merges` ghi nhận:
- **Ngô Võ Tuấn An (`Tuan An` / `AnNgo` / git config local `AI Engineer` ở 3 commit `04–05/11`):** `71` non-merge commits (tích hợp code, hạ tầng Docker/Caddy/PLG, SePay/VNPay/Auth/RBAC/Audit và tổng hợp báo cáo).
- **Trần Trọng Tân (`Trần Trọng Tân` / `Tan`):** `17` non-merge commits (`14` commit tài liệu/báo cáo + `3` commit code tính năng `1e82fb1`, `65951f6`, `f74bb52`).
- **Nguyễn Khôi Nguyên (`KhoiNguyen`):** `4` non-merge commits (`4983182`, `4534a99`, `96a559a`, `a4a990d`).

Bảng phân định rõ **ai thực hiện** và **phần nào Tuấn An đã commit hộ / gộp batch trong Tuần 5–6**:

| Hạng mục / Nghiệp vụ Tuần 5–6 | Người thực hiện chính | Commit gốc tác giả | Commit đứng tên Tuấn An (gộp tích hợp) | Giải thích cụ thể |
| :--- | :--- | :--- | :--- | :--- |
| **Hóa đơn PDF QR (`QRCoder`), lọc Báo cáo, Excel/PDF (`ClosedXML`/`QuestPDF`)** | **Nguyễn Khôi Nguyên** | `4983182`, `96a559a`, `a4a990d` | `5789f46`, `b087766`, `eb317be` *(chỉnh build chung)* | Nguyên tự commit qua nhánh cá nhân Tuần 4 & Tuần 5 (`PR #21`). |
| **Bộ tải k6 (`signalr-hub.k6.js`, `vnpay-checkout-ipn.k6.js`) & RBAC Báo cáo** | **Nguyễn Khôi Nguyên** *(thiết kế)* + **Ngô Võ Tuấn An** *(chạy benchmark & đóng gói VPS)* | `d86b069` *(PR #29 ngày 22/11)* | [`a634207`](https://github.com/GinNgo/hotel-saas-v2/commit/a634207) (`15/11`), [`e57aa4a`](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a) (`18/11`) | **Phần An commit hộ:** Đợt `15/11`, An đóng gói bộ k6 cùng PLG Observability nên lịch sử chỉ đứng tên An và thiếu `Co-authored-by`. Từ `PR #29`, Nguyên tự commit bằng tài khoản `khoinguyen1310`. |
| **Hoàn tiền D23 (`pg_advisory_xact_lock`), SignalR `NotificationHub` & E2E Demo** | **Trần Trọng Tân** | `1e82fb1`, `65951f6`, `f74bb52`, `02c96fc` | [`48184cc`](https://github.com/GinNgo/hotel-saas-v2/commit/48184cc) (`18/11` - An sửa flake 22:00 VN) | Tân tự commit code Tuần 5; An sửa biên giờ `22:00 UTC+7` trước khi merge ổn định (`PR #26`). |
| **`CrossBranchSecurityE2ETests.cs` & Bruno Staging (`tests/bruno/hotel-saas/`)** | **Trần Trọng Tân** *(viết testcase/Bruno)* + **Ngô Võ Tuấn An** *(gộp CI/Docker)* | Nhánh `feature/tan-week6-security-e2e-d23` (`71daa2f`) | [`28dc013`](https://github.com/GinNgo/hotel-saas-v2/commit/28dc013) (`10/11`), [`a634207`](https://github.com/GinNgo/hotel-saas-v2/commit/a634207) (`15/11`), [`e57aa4a`](https://github.com/GinNgo/hotel-saas-v2/commit/e57aa4a) (`18/11`) | **Phần An commit hộ:** An tích hợp code từ nhánh Tuần 6 của Tân vào `develop` khi đồng bộ pipeline mà chưa gắn trailer `Co-authored-by`. |
| **Hạ tầng PLG, `Caddyfile`, `cd-vps.yml`, OTP/OAuth, 34 Tỉnh/Thành & Waves 1–6** | **Ngô Võ Tuấn An** | `57586f1`, `ec05c2b`, `55b6c2b`, `b087766..b5b696c` | Tự thực hiện | 3 commit `04–05/11` dùng git config local `AI Engineer` của máy An (đã đổi về `Tuan An`). |

**Quy tắc áp dụng từ Tuần 07 trở đi:** Mỗi thành viên bắt buộc tự `git commit` & mở nhánh/PR bằng tài khoản GitHub cá nhân (`GinNgo`, `khoinguyen1310`, `trantrongtan096`); khi làm chung hoặc sửa hộ phải gắn trailer `Co-authored-by: <Tên> <email>`. Tài liệu chi tiết lưu tại [`GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md`](GIAI-TRINH-GVHD-TUAN-6-VA-CHUAN-HOA-TUAN-7.md).

### 1.2. Việc 2 — Khắc phục root `/metrics` và `/swagger` trên Production trả về `HTTP 403`

- **Nguyên nhân:** Edge Caddy container trên VPS (`treeseo-production-caddy-1`) đọc `/opt/treeseo/docker/caddy/conf.d/luxustay.caddy`. Script `deploy/vps-rolling-update.sh` trước đây mới vá `Permissions-Policy: geolocation=(self)`, chưa đồng bộ khối chặn `/metrics` và `/swagger*`. Ngoài ra ở Caddy v2, directive `handle` ưu tiên trước `respond` đơn lẻ nên phải bọc trong `handle @blocked_internal { respond 403 }`.
- **Khắc phục & Kiểm chứng live ([PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44), commit `4fe77be` → `main @ a1b1d8d`, CD run [`46390407914`](https://github.com/GinNgo/hotel-saas-v2/actions/runs/46390407914) PASS):**

| Endpoint trên `https://luxustay.duckdns.org` | Trước sửa | Sau PR #44 (`main @ a1b1d8d`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `GET /metrics` | `200` (SPA) | **`HTTP 403`** | Đã chặn tại Caddy edge |
| `GET /swagger` & `GET /swagger/index.html` | `200` (SPA) | **`HTTP 403`** | Khớp `/swagger*` |
| `GET /api/metrics` & `GET /api/swagger` | `401` | **`HTTP 401`** | Fail-closed phía WebApi |
| `GET /health` & `GET /health/ready` | `200` | **`HTTP 200`** | Hệ thống & DB ổn định |

### 1.3. Việc 3 — Chuẩn hóa số lượng test gắn chặt với từng mốc Commit SHA

| Mốc kiểm chứng | Commit SHA | Ngày | Backend (`dotnet test`) | Frontend (`ng test --watch=false`) | Ghi chú |
| :--- | :--- | :---: | :--- | :--- | :--- |
| Tuần 5 (ban đầu) | Trước `11a996c` | `11/11/2026` | `—` | `640/640` (`52` files) | Trước khi bổ sung test Waves 1–6 |
| Tuần 6 (GVHD kiểm tra) | `5cf0a78` / `b5b696c` | `20/11/2026` | `682/683` → **`683/683`** | **`831/831`** | Sau khi sửa fixture ngày VN `b5b696c` |
| **Tuần 7 (`PR #30`)** | `develop @ 369537f` / `main @ 0ef301d` | `24/11/2026` | **`915/915` PASS** *(Wave 11–12 & CI Gate PASS)* | **`792+` / Build 0 lỗi** | Thêm `Wave11AuditCompletenessTests`, `SepayWebhookTests` |
| **Mới nhất sau hợp nhất W8** | `develop @ 680ce83` / `main @ a1b1d8d` | `30/11/2026` | **`994/994` PASS** *(1 Domain + 177 WebApi + 816 App)* | **`849/849` PASS** (`71` files) | Gồm Invoices, AI, Lockout, RBAC `19×6`, Guest CRM |

---

## 2. Kết Quả Công Việc Tuần 07 (`19/11/2026 – 24/11/2026`)

Trong Tuần 07, nhóm ưu tiên triển khai hoàn thiện **Waves 1–12** và phát hành lên Production/Staging qua **PR #29** & **PR #30**. Các đầu việc lớn trong kế hoạch dự kiến Tuần 07 (`BR-SEC03`, Gemini 2.5 Flash 3-Stage, `InvoicesController`, k6 Staging, Playwright E2E) đã được rà soát và chuyển tiếp sang **Tuần 08** (`KE-HOACH-CHI-TIET-TUAN-8.md`).

### 2.1. Ngô Võ Tuấn An (`24TX810001` — `GinNgo`)

- **Waves 1–8 (`55da312..3ee927d`):** Chuẩn hóa 34 tỉnh/thành – 10.060 xã/phường 2 cấp (`DMTinhThanh_2Cap.csv`, `DMXaPhuong_2Cap.csv`); băm `RefreshToken` SHA-256; xóa SuperAdmin bypass ở `PermissionAuthorizationHandler`; khắc phục IDOR tại `PublicController.CreateHold`; kiểm tra sở hữu `UserId` ở Loyalty/GuestPortal; tái cấu trúc `30` controllers sạch `IApplicationDbContext`; tách bảng giá 4 trường hợp và `NightAuditBackgroundService`; hoàn thiện `/platform-users`, `/platform-tenants`, `SupportAccessGrant`, `SubscriptionQuotaGuard`.
- **Waves 9–10 (`672dc28..0125249`, `a035261`, `67210a5`):** Tích hợp `WebhooksController` (`POST /api/webhooks/sepay`, `ProcessSepayWebhookCommand`, `GetSubscriptionVietQrQuery`, `SepayWebhookTests`); chuyển đăng nhập Google sang Google Identity Services và gỡ Facebook auth cũ; đóng bypass `ConfirmationCode` 6 ký tự trong `GetPrintableInvoiceQueryHandler`; bật `AddRateLimiter`/`UseRateLimiter`; chặn seed dev ở Production (`allowDevPlatformBootstrap`); chặn `dev-mock-token` trên `Release`; bật `gitleaks` blocking trong `.github/workflows/ci.yml`.
- **Wave 11 (`d1fefe1` / `aadf7aa`):** Structured JSON Logging (`RenderedJsonFormatter`), migration `20261123000000_AllowPlatformScopeAuditLogs`, `Wave11AuditCompletenessTests`, Grafana Dashboard tiếng Việt (`hotelsaas-ops-logs-vn.json`) và auto-deploy VPS observability trong `cd-vps.yml`.
- **Wave 12 (`d561630..369537f`):** Migration `20261123120000_AddPerPropertySepayApiKey`, xác thực kép webhook `HMAC-SHA256` (`X-SePay-Signature`) + `Apikey`, chuẩn hóa B2C checkout chỉ dùng VietQR, Cashier SignalR auto-refresh (`payments.page.ts`) và merge **[PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30)** lên `main @ 0ef301d`.

### 2.2. Nguyễn Khôi Nguyên (`24TX810011` — `khoinguyen1310`)

- **Kiểm toán k6 & Bảo mật Báo cáo ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29), commit [`d86b069`](https://github.com/GinNgo/hotel-saas-v2/commit/d86b069) ngày `22/11/2026`):**
  - Gỡ secret VNPay mặc định và `dev-mock-token` ra khỏi các kịch bản k6.
  - Chuẩn hóa cấu hình 3 mức tải `smoke`/`load`/`stress` cho `signalr-hub.k6.js` và `vnpay-checkout-ipn.k6.js`.
  - Siết guard trong `GetGroupAnalyticsQueryHandler.cs` từ chối truy vấn khi thiếu ngữ cảnh property hoặc thiếu cờ `IsTenantWide`.
- **Phần chuyển tiếp sang Tuần 08 (ghi nhận trung thực):** Các hạng mục `InvoicesController`, tối ưu SQL `GetRevenueSummaryQueryHandler`, `public-search.k6.js` và chạy k6 `load`/`stress` trên Staging chưa kịp thực hiện trong Tuần 07 và đã được chuyển thành `GAP-05` / `GAP-06` trong kế hoạch Tuần 08.

### 2.3. Trần Trọng Tân (`24TX810025` — `trantrongtan096`)

- **Chuẩn bị kỹ thuật & rà soát tồn đọng Tuần 07:** Đối chiếu mã nguồn sau Waves 1–12 để chốt đặc tả kỹ thuật và tạo nhánh `origin/feature/tan-week7-playwright-housekeeping-crm` ([`dea8bb8`](https://github.com/GinNgo/hotel-saas-v2/commit/dea8bb8) ngày `26/11`, làm nền trực tiếp cho bản hoàn chỉnh Tuần 08):
  - Xác định `housekeeping.page.ts` còn dùng `setInterval` chưa nối push trực tiếp `NotificationService`.
  - Xác định `GetGuestDirectoryQuery` còn bỏ sót khách không có SĐT và gán cứng `IsBlacklisted = false`.
  - Lập danh sách 10+ luồng Playwright E2E (cập nhật Flow 04 theo VietQR-only & SePay) và ma trận 19 `PermissionFunction` × 6 vai trò để hoàn thiện trong Tuần 08.

---

## 3. Kết Quả Kiểm Thử & Triển Khai Tuần 07

| Hạng mục | Kết quả / Bằng chứng |
| :--- | :--- |
| **Backend Build & Tests** | `dotnet build` **0 Warning / 0 Error**; toàn bộ `SepayWebhookTests`, `GetPrintableInvoiceTests`, `NotificationHubSecurityTests`, `Wave11AuditCompletenessTests`, `ObservabilityMetricsAndLoggingTests` PASS trên CI ([PR #29](https://github.com/GinNgo/hotel-saas-v2/pull/29), [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30)). |
| **Frontend Build & Vitest** | `npm --prefix frontend run build` PASS (`79/79` components `OnPush`, `0` kiểu `any`); sửa race condition `copySepayWebhookUrl` ở `369537f` giúp Vitest PASS 100%. |
| **Triển khai Staging VPS** | [PR #30](https://github.com/GinNgo/hotel-saas-v2/pull/30) merge `develop -> main` tại `0ef301d`, deploy thành công lên `https://luxustay.duckdns.org`. |
| **Xử lý bổ sung góp ý Tuần 06** | Đã đồng bộ live Caddyfile qua [PR #44](https://github.com/GinNgo/hotel-saas-v2/pull/44) (`a1b1d8d`, CD run `46390407914`): `/metrics` và `/swagger*` trả `HTTP 403`. |

---

## 4. Khai Báo Sử Dụng AI & Kế Hoạch Chuyển Tiếp Tuần 08

Chi tiết 5 ô khai báo AI và danh mục prompt từng thành viên Tuần 07 được ghi đầy đủ tại:
- [`KHAI-BAO-AI-TUAN-07-DE-TAI-578.md`](KHAI-BAO-AI-TUAN-07-DE-TAI-578.md)

**Tóm tắt kiểm soát AI Tuần 07:**
- **Ngô Võ Tuấn An:** AI từng để lộ nhánh bypass 6 ký tự ở Print Invoice, cấu hình Grafana chưa khóa Scrape 401 và lỗi race microtask trong test `copySepayWebhookUrl`; sinh viên đã tự rà soát, viết test `SepayWebhookTests` / `GetPrintableInvoiceTests` / `Wave11AuditCompletenessTests` và sửa dứt điểm trước khi merge PR #30.
- **Nguyễn Khôi Nguyên:** Rà soát và gỡ bỏ secret/token mock khỏi script k6 do AI sinh trước đó, siết guard multi-tenant ở `GetGroupAnalyticsQueryHandler` (`d86b069`).
- **Trần Trọng Tân:** Đối soát mã nguồn Waves 1–12 để chỉ rõ các điểm UI/test còn thiếu (`housekeeping` SignalR, Guest CRM, Playwright E2E, RBAC Matrix `19×6`), chốt sang nhánh Tuần 08 không sửa `DbContext` hay `SeedData`.

**Chuyển tiếp sang Tuần 08 (`KE-HOACH-CHI-TIET-TUAN-8.md`):** Hoàn tất khóa brute-force `BR-SEC03`, Gemini 2.5 Flash 3-Stage Grounding, CI CVE scan, `InvoicesController` + tối ưu SQL `GroupBy`, `public-search.k6.js` + k6 Staging, Playwright E2E, Housekeeping SignalR, Ma trận RBAC `19×6` và sửa Guest CRM.
