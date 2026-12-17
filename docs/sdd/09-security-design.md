# Thiết kế An toàn Bảo mật & Cô lập Dữ liệu (Security Design)

> **Tài liệu:** `SDD-09` | **Phiên bản:** `2.1` | **Cập nhật:** `17/12/2026` (Đồng bộ Gói A Auth, Zero-Trust `D24`, Firebase JWKS RS256, SePay Constant-time Auth, SmartLock B2C Zero-PIN & `origin/main @ 433d1ba`, `origin/develop @ 8544de46`)  
> **Ánh xạ Rubric:** `TC2.1` (Yêu cầu phi chức năng về bảo mật), `TC2.4` (`0` lộ lọt secret trên Git) và `TC2.5` (Kiểm thử bảo mật tự động)

---

## 1. Luồng Xác thực Gói A: Đăng nhập Hợp nhất, `TokenStorageService` & Xoay vòng Refresh Token

```mermaid
sequenceDiagram
    actor U as Người dùng (Guest / Staff / Owner)
    participant SPA as Angular 22 SPA (TokenStorageService)
    participant API as AuthController (.NET 10)
    participant DB as PostgreSQL 17

    U->>SPA: Nhập identifier (Email / Username / SĐT) + mật khẩu + tùy chọn rememberMe
    SPA->>API: POST /api/auth/login { identifier, password, rememberMe }
    API->>DB: Tra cứu tài khoản (chuẩn hóa SĐT E.164 qua PhoneNumberNormalizer)
    API->>API: Kiểm tra LockoutEndUtc (khóa 15 phút nếu sai mật khẩu 5 lần liên tiếp)
    API->>API: Xác minh mật khẩu BCrypt & kiểm tra Dual-Verification (đối với nhân sự PMS)
    API->>API: Ký JWT Access Token (HMAC-SHA256) + sinh Refresh Token ngẫu nhiên mật mã học
    API->>DB: Lưu RefreshToken với thời hạn theo chế độ rememberMe
    API-->>SPA: 200 OK { accessToken, refreshToken, expiresAtUtc }
    SPA->>SPA: TokenStorageService lưu token vào localStorage (nếu rememberMe=true)<br/>hoặc sessionStorage (nếu rememberMe=false)

    Note over SPA,API: Các yêu cầu nghiệp vụ tiếp theo
    SPA->>API: Header Authorization: Bearer <accessToken> + X-Tenant-Id + X-Property-Id

    Note over SPA,API: Làm mới phiên bằng Refresh Token Rotation
    SPA->>API: POST /api/auth/refresh-token { refreshToken }
    API->>DB: Kiểm tra RefreshToken còn hạn, chưa bị thu hồi & Tenant.IsActive == true
    API->>DB: Thu hồi token cũ (RevokedAtUtc, ReplacedByToken) & lưu cặp token mới
    API-->>SPA: 200 OK { newAccessToken, newRefreshToken }

    Note over SPA,API: Đăng xuất hoặc Đổi / Đặt lại mật khẩu
    SPA->>API: POST /api/auth/revoke-token (hoặc /api/auth/reset-password / /api/auth/reset-password-phone)
    API->>DB: Thu hồi ngay lập tức RefreshToken để chấm dứt phiên cũ
```

> **Lưu ý chuẩn xác kỹ thuật Web:** Bộ nhớ trình duyệt (`localStorage` / `sessionStorage`) không tồn tại thuộc tính `httpOnly` (vốn chỉ dành cho HTTP Cookie). Do kiến trúc SPA truyền Bearer JWT tường minh kèm header ngữ cảnh đa chi nhánh (`X-Tenant-Id`, `X-Property-Id`), hệ thống sử dụng dịch vụ tập trung **`TokenStorageService`** phân tách kho lưu trữ theo cờ `rememberMe`, kết hợp chính sách `Content-Security-Policy` tại Caddy 2, cơ chế tự động lọc XSS của Angular 22 và xoay vòng `RefreshToken` một lần dùng để giảm thiểu rủi ro đánh cắp phiên.

---

## 2. Các Lớp Kiểm soát Bảo mật Thực tế Đang Vận hành

### 2.1. Bảo mật Mật khẩu, Định danh Xã hội & Firebase SMS OTP
| Cơ chế bảo vệ | Hiện thực kỹ thuật trên `origin/main @ 433d1ba` |
| :--- | :--- |
| **Băm mật khẩu & Chống vét cạn** | `BCrypt` (cost factor `>= 10`); nhập sai `5` lần liên tiếp tăng `FailedLoginCount` và khóa tài khoản `15 phút` qua `LockoutEndUtc` (`BR-SEC03`). |
| **Xác minh kép & Firebase RS256 JWKS (`a458469`)** | Nhân sự PMS bắt buộc xác thực cả Email và Số điện thoại; `FirebaseAuthService.cs` ưu tiên xác minh qua Firebase Admin SDK (file khóa mount chỉ đọc `:ro`) và tự động chuyển sang xác minh chữ ký số **RS256 qua bộ khóa công khai Google JWKS** (`issuer`, `audience`, `exp`, `phone_number`) khi chạy không có tệp khóa dịch vụ; ánh xạ rõ mã `503` nếu thiếu cấu hình. |
| **Đăng nhập Google GIS an toàn đồng thời (`7663f97`)** | `POST /api/auth/google-login` xác thực Google ID Token phía máy chủ, xử lý an toàn tình huống hai callback đến đồng thời (chống lỗi trùng khóa `23505` gây HTTP `500`); cổng Facebook cũ `/api/auth/social-login` đã khóa vĩnh viễn (`503 SOCIAL_LOGIN_DISABLED`). |
| **Chống chuyển hướng mở (`Open Redirect`)** | Tham số `returnUrl` trên trang đăng nhập được kiểm tra chỉ chấp nhận đường dẫn nội bộ bắt đầu bằng `/` và không bắt đầu bằng `//` trước khi gọi `router.navigateByUrl` (`419e822`). |

### 2.2. Cô lập Đa Doanh nghiệp, Đa Chi nhánh & Zero-Trust `D24`
```text
Lớp 1 (Middleware Fail-Closed): TenantPropertyContextMiddleware đối chiếu JWT claims với X-Tenant-Id và X-Property-Id.
                                Mọi xung đột hoặc thiếu ngữ cảnh chi nhánh trên API Property-scoped bị từ chối ngay (400/403).
Lớp 2 (Zero-Trust D24):         Tài khoản Platform SuperAdmin KHÔNG được miễn trừ bộ lọc dữ liệu vận hành khách sạn.
                                Chỉ khi chủ doanh nghiệp cấp SupportAccessGrant còn hạn (<= 8 giờ, chưa thu hồi, đúng Scope
                                READ_ONLY / DIAGNOSTIC), truy cập chẩn đoán mới được mở kèm ghi vết bất biến vào SupportAuditLogs.
Lớp 3 (Bitmask RBAC & D23):     PermissionAuthorizationHandler kiểm tra mặt nạ bit O(1) trên 19 PermissionFunction;
                                cưỡng chế quy tắc D23 (chỉ Owner / Property Manager được duyệt hoàn tiền, chặn Accountant).
Lớp 4 (ORM & DB Interceptors):  EF Core Global Query Filters tự động gắn điều kiện TenantId/PropertyId vào câu lệnh SQL;
                                TenantPropertySaveChangesInterceptor kiểm tra chéo quyền sở hữu trước khi ghi xuống PostgreSQL 17.
Lớp 5 (SignalR Isolation):      NotificationHub (/hubs/notifications) bắt buộc xác thực JWT và kiểm tra quyền thành viên
                                trước khi cho phép kết nối tham gia nhóm property:{propertyId} (chặn 100% cross-tenant).
```

### 2.3. Bảo mật Đối soát Thanh toán Webhook & Chống Tranh chấp Đồng thời
- **SePay VietQR Webhook (`WebhooksController`):** Xác thực khóa `SepayApiKey` riêng của từng chi nhánh (`PrintTemplateConfig.SepayApiKey`) hoặc khóa nền tảng bằng phép so sánh hằng thời gian (`CryptographicOperations.FixedTimeEquals`) / chữ ký `HMAC-SHA256` để chống tấn công đo thời gian (timing attack); endpoint giả lập `/api/webhooks/sepay/simulate` bị khóa cứng trả `404 Not Found` trên Staging/Production.
- **VNPay Sandbox IPN:** Xác minh chữ ký `HMAC-SHA512`, đối chiếu khớp số tiền `vnp_Amount / 100 == Payment.Amount` và kiểm tra khóa chống trùng `IdempotencyKey`.
- **Khóa giao dịch cấp cơ sở dữ liệu:** Sử dụng `pg_advisory_xact_lock` trên PostgreSQL 17 để triệt tiêu đặt trùng phòng và chi hoàn tiền kép khi phát sinh nhiều yêu cầu song song.

### 2.4. Bảo mật Biên Hạ tầng (`Caddy 2`), Giới hạn Tần suất & Che Dữ liệu Nhạy cảm (`Zero-PII`)
- **Đóng cổng nội bộ tại biên (`deploy/Caddyfile`):** Mọi truy cập từ Internet vào `/metrics`, `/metrics/*` và `/swagger*` bị chặn trực tiếp tại Caddy 2 với mã **`HTTP 403 Forbidden`**. Ở mạng Docker nội bộ, endpoint `/metrics` còn yêu cầu lớp khóa thứ hai là header `X-Metrics-Key`.
- **Giới hạn tần suất (`Rate Limiting`):** Áp dụng ngưỡng **`120 req/phút/IP`** cho nhóm API tìm kiếm công khai, trả mã `HTTP 429` chuẩn để bảo vệ PostgreSQL khỏi lưu lượng quét tự động.
- **Container không chạy quyền `root`:** Container Backend `.NET 10` vận hành dưới tài khoản thường `USER app` (`UID 1654`), tệp khóa Firebase trên máy chủ đặt quyền `chmod 0400` và mount chỉ đọc (`:ro`).
- **Che giấu thông tin nhạy cảm (`Masking`) & SmartLock B2C Zero-PIN (`PR #68-#69`):**
  * Số CCCD/Hộ chiếu khách hàng được che hiển thị dạng `********1234`.
  * **Chính sách SmartLock B2C Zero-PIN & PMS CheckedIn-Only (`ISmartLockLifecycleService`):** Trang tra cứu công khai `/booking/status/:token` và `GetGuestBookingByTokenQuery` luôn trả `SmartLockPin = null` (`0` lần lộ mã cửa qua liên kết công khai). Hệ thống chỉ sinh mã PIN 6 số cho phòng có thiết bị ghép đôi (`HasSmartLock == true`) ngay tại bước Lễ tân xác nhận `CheckedIn` (`IssuePinOnCheckInAsync`), hiển thị tạm 15 giây tại `/reservations` để bàn giao trực tiếp và tự động thu hồi khi `CheckedOut` / `Cancelled` / `NoShow`.
  * Bảng nhật ký khóa phòng `SmartLockAccessLog` chỉ lưu trường **`MaskedPin` (`******`)**, đảm bảo `0` lần lộ mã PIN dạng rõ trên giao diện danh sách và tệp log.
  * Nhật ký cấu trúc đẩy về Grafana Loki không ghi mật khẩu thô, JWT, API Key hay `LookupToken` đầy đủ.

---

## 3. Ánh xạ Phòng thủ theo OWASP Top 10 & Cổng Quét CI/CD

| Mã OWASP | Nhóm rủi ro bảo mật | Biện pháp phòng vệ đã kiểm chứng trong dự án | Trạng thái |
| :---: | :--- | :--- | :---: |
| **A01** | Broken Access Control | Bitmask RBAC `19x7`, Global Query Filters, Fail-Closed Middleware, Zero-Trust `D24`, hoàn tiền `D23` (`114/114` RBAC tests & `7/7` Cross-Branch tests PASS) | Đạt |
| **A02** | Cryptographic Failures | TLS tự động qua Caddy 2 + HSTS, mật khẩu `BCrypt`, chữ ký RS256 JWKS, HMAC-SHA512/SHA256, so sánh khóa hằng thời gian | Đạt |
| **A03** | Injection | Truy vấn tham số hóa hoàn toàn qua EF Core 10 kết hợp kiểm tra đầu vào bằng FluentValidation 12 | Đạt |
| **A04** | Insecure Design | Thiết kế khóa giao dịch `pg_advisory_xact_lock`, xác thực OTP chống giữ phòng ảo, tách quyền duyệt hoàn tiền `D23` | Đạt |
| **A05** | Security Misconfiguration | Chặn `/swagger*` và `/metrics` trả `403`, tắt seeding dev trên Cloud (`AllowStagingDevSeed=false`), bắt buộc mật khẩu Grafana qua biến môi trường | Đạt |
| **A06** | Vulnerable Components | Cổng CI chạy `npm audit --audit-level=critical` (`0` lỗi npm sau bản vá `vite@8.3.8` tại `7940c80`) và `dotnet list --vulnerable --include-transitive` (`0` lỗ hổng NuGet sau vá `NU1903` tại `1c9364e`) | Đạt |
| **A07** | Identification & Auth Failures | Khóa tạm 15 phút sau 5 lần đăng nhập sai, xoay vòng `RefreshToken`, kiểm tra `Tenant.IsActive` khi làm mới phiên | Đạt |
| **A08** | Software & Data Integrity | Quét `gitleaks` fail-closed trên mọi PR (`0` secret), đóng gói Docker image gắn nhãn bất biến `sha-<12>` trên GHCR | Đạt |
| **A09** | Security Logging & Monitoring | Bảng `AuditLogs` và `SupportAuditLogs` bất biến + cụm `Prometheus + Loki + Promtail + Grafana` có quy tắc cảnh báo | Đạt |
| **A10** | Server-Side Request Forgery | Không nhận URL đích tùy ý từ người dùng để máy chủ gọi ra ngoài; các client tích hợp ngoài khóa cứng tên miền đích | Đạt |

---

## 4. Quản lý Bí mật Đa Môi trường (`Zero-Secrets Policy`)

```mermaid
flowchart LR
    subgraph LocalDev["Máy Phát triển Cục bộ"]
        LocalEnv[".env.local / appsettings.Local.json<br/>& dotnet user-secrets (ngoài Git)"]
    end

    subgraph GitHubCI["GitHub Actions (ci.yml / cd-vps.yml)"]
        Gitleaks["Cổng quét Gitleaks<br/>(Chặn PR nếu lộ khóa)"]
        GHSecrets["GitHub Encrypted Secrets"]
    end

    subgraph StagingVPS["VPS Staging (/opt/hotel-saas)"]
        HostEnv["/opt/hotel-saas/.env (chmod 600)"]
        HostMount["/opt/hotel-saas/secrets/firebase-adminsdk.json<br/>(chmod 0400 -> mount :ro vào UID 1654)"]
    end

    LocalDev -->|"git push / PR"| Gitleaks
    GHSecrets -->|"Bơm biến qua SSH CD"| HostEnv
    HostMount -.->|"Chỉ đọc runtime"| StagingVPS
```

### Danh mục Bí mật Hệ thống Thực tế (Tuyệt đối không lưu trong Git)

| Tên biến / Tệp bí mật | Nguồn cấp phát trên Staging / CI | Mục đích bảo vệ |
| :--- | :--- | :--- |
| `STAGING_DB_CONNECTION` | GitHub Secrets -> `/opt/hotel-saas/.env` | Chuỗi kết nối PostgreSQL 17 có xác thực |
| `JWT_SECRET_KEY` | `/opt/hotel-saas/.env` (script triển khai kiểm tra chống khóa mẫu) | Khóa ký số JWT Access Token |
| `SEPAY_API_KEY` & `PrintTemplateConfig.SepayApiKey` | GitHub Secrets / Cấu hình bảo mật từng chi nhánh | Xác thực webhook biến động số dư VietQR từ SePay |
| `/opt/hotel-saas/secrets/firebase-adminsdk.json` | Tệp khóa ngoài Git trên máy chủ (`chmod 0400`, mount `:ro`) | Khóa dịch vụ xác thực Firebase Admin SDK |
| `GEMINI_API_KEY` | GitHub Secrets -> `/opt/hotel-saas/.env` | Khóa gọi mô hình `gemini-3.5-flash-lite` phía máy chủ |
| `SMTP_USERNAME` / `SMTP_PASSWORD` | GitHub Secrets -> `/opt/hotel-saas/.env` | Mật khẩu ứng dụng Gmail SMTP gửi hóa đơn PDF/QR |
| `METRICS_API_KEY` & `GRAFANA_ADMIN_PASSWORD` | `/etc/hotelsaas/metrics_api_key` & `.env` | Bảo vệ luồng thu thập Prometheus `/metrics` và trang quản trị Grafana |
| `VNPAY_HASH_SECRET` | Biến môi trường cấu hình Sandbox | Ký kiểm tra `HMAC-SHA512` cho môi trường thử nghiệm VNPay Sandbox |

---

*Tài liệu này thuộc bộ Thiết kế Kiến trúc Hệ thống (SDD), phục vụ Tiêu chí Rubric `TC2.1`, `TC2.4` và `TC2.5`.*
