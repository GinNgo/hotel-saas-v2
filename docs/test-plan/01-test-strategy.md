# Chiến lược & Kiến trúc Kiểm thử Phần mềm Đa Tầng (Test Strategy)

> **Tài liệu:** `TEST-01` (`docs/test-plan/01-test-strategy.md`) | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ số liệu kiểm thử thực tế tại `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.5` Mức 5 (Chiến lược kiểm thử tự động `>= 4` tầng, tích hợp CI/CD và mục tiêu độ bao phủ mã nguồn `>= 70%` trên phân hệ lõi)

---

## 1. Mô hình Năm Tầng Kiểm thử Tự động & Hiệu năng

Hệ thống **Hotel SaaS Platform v2 (LuxeStay Cloud)** áp dụng kiến trúc kiểm thử **5 tầng** kết hợp cơ sở dữ liệu **PostgreSQL 17 thật** (thay vì giả lập ORM trong bộ nhớ) để phát hiện sớm lỗi ràng buộc dữ liệu, phân quyền và tranh chấp đồng thời:

```mermaid
flowchart TD
    subgraph Pyramid["Mô hình 5 Tầng Kiểm thử Thực tế (origin/main @ d88ed2b)"]
        L5["Tầng 5: Kiểm thử Chịu tải, Thời gian thực & Tiếp cận<br/>k6 (3 kịch bản: Public Search 50/100 VUs, SignalR Hub, Webhook IPN)<br/>+ Bruno API Collection + axe-core WCAG 2.1 AA"]
        L4["Tầng 4: Kiểm thử Đầu cuối Trình duyệt Thực (E2E)<br/>Playwright Chromium — 17 kịch bản trên 3 tệp .spec.ts<br/>(17/17 PASS trên Local Stack + workflow playwright-e2e.yml)"]
        L3["Tầng 3: Kiểm thử Đơn vị & Thành phần Giao diện (Frontend)<br/>Vitest — 1.186 bài kiểm thử trên 91 tệp kiểm thử (85 .spec.ts + 6 .test.ts, 100% PASS)<br/>(Angular 22 Signals, Guards, TokenStorageService, I18n VI/EN, WCAG)"]
        L2["Tầng 2: Kiểm thử Tích hợp HTTP Pipeline & Cô lập Bảo mật<br/>xUnit + WebApplicationFactory trên PostgreSQL 17 thật<br/>(Multi-Tenant/Cross-Branch, 114 RBAC tests, pg_advisory_xact_lock, D23, D24)"]
        L1["Tầng 1: Kiểm thử Đơn vị Miền Nghiệp vụ & CQRS (Backend)<br/>xUnit — Tổng cộng Tầng 1 + Tầng 2 đạt 1.119 / 1.119 bài PASS<br/>(Pricing 4 chế độ, Buffer 30 phút, Hold 15 phút, Firebase JWKS, PDF/QR)"]
    end

    L5 --- L4 --- L3 --- L2 --- L1

    style L5 fill:#fdf2f8,stroke:#be185d
    style L4 fill:#fffbeb,stroke:#b45309
    style L3 fill:#eff6ff,stroke:#1d4ed8
    style L2 fill:#ecfdf5,stroke:#047857
    style L1 fill:#f0fdf4,stroke:#15803d
```

---

## 2. Bảng Thống kê Quy mô Bộ Kiểm thử Xác thực tại `origin/main @ d88ed2b`

| Tầng kiểm thử | Công cụ & Môi trường thực thi | Quy mô thực tế trên `main @ d88ed2b` | Kết quả xác thực trên CI / Local |
| :--- | :--- | :--- | :--- |
| **Backend Unit & Integration Tests** | `xUnit` + `WebApplicationFactory<Program>` + **`postgres:17-alpine` thật** (`ci.yml` & `cd-vps.yml`) | **`1.119` bài kiểm thử** | **`1.119 / 1.119` PASS (`100%`)** · Build `0` errors, `0` warnings ([CI Run 49604583041](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49604583041) trên `main @ d88ed2b`) |
| **Frontend Component & Service Specs** | `Vitest` + `@angular/core/testing` (Node 22 trên `ci.yml`) | **`1.186` bài kiểm thử** trên **`91` tệp kiểm thử** (`85` `.spec.ts` + `6` `.test.ts`) | **`1.186 / 1.186` PASS (`100%`)** · `ng build` `0` errors ([CI Run 49604583041](https://github.com/GinNgo/hotel-saas-v2/actions/runs/49604583041) trên `main @ d88ed2b`) |
| **End-to-End Browser Regression** | `Playwright` (Chromium Desktop & Mobile `375x812`) | **`17` kịch bản E2E** trên **`3` tệp spec** (`core-flows.spec.ts`, `housekeeping-crm.spec.ts`, `week9-operations.spec.ts`) | **`17 / 17` PASS (`100%`)** trên Local Stack; Staging đợt 1 (`11/12`, trước bản vá PR #53/#54) đạt `10/17` và đã vá xong các lỗi chặn kỹ thuật để chạy nghiệm thu đợt chốt |
| **Load, Stress & Realtime (`k6`)** | `Grafana k6` hướng trực tiếp vào Staging `https://luxustay.duckdns.org` | **`3` kịch bản** (`public-search.k6.js`, `signalr-hub.k6.js`, `vnpay-checkout-ipn.k6.js`) | Load `50 VUs` Search `p95 = 106,47 ms <= 300 ms`; Stress `100 VUs` Province **`p99 = 213,66 ms < 400 ms`** (sau cache `d2bec82`); SignalR smoke `303/303` WS & chặn `100%` cross-tenant |
| **API Contract & Accessibility** | Bộ sưu tập **Bruno API** + trình quét **`axe-core`** | Các luồng Auth, Multi-Branch, SePay/VNPay & 6 tuyến giao diện trọng tâm | Đã phát hiện và vá toàn bộ lỗi tương phản WCAG 2.1 AA (`3,76:1 -> 5,48:1`), `aria-label` và tràn bố cục `375px` tại PR #54 (`4752e4b`) |

---

## 3. Nội dung Trọng tâm của Từng Tầng Kiểm thử

### 3.1. Tầng 1 & Tầng 2 — Backend `xUnit` trên PostgreSQL 17 Thật (`1.119` bài kiểm thử)
- **Cô lập Đa doanh nghiệp, Đa chi nhánh & Zero-Trust `D24`:** `CrossBranchSecurityE2ETests` (`7/7`), ma trận Bitmask RBAC `19x7` (`114/114`), cổng `isolation-gate` trên workflow CD (`35/35`), kiểm chứng `SuperAdmin` bị chặn đọc dữ liệu vận hành khi không có `SupportAccessGrant`.
- **Đồng thời & Toàn vẹn Tài chính (`Concurrency & Idempotency`):** Gửi yêu cầu đồng thời (`Task.WhenAll`) kiểm chứng khóa `pg_advisory_xact_lock` chống đặt trùng phòng, chống duyệt chi hoàn tiền kép theo quy tắc `D23` (`15/15`), và chống cộng tiền lặp trên SePay Webhook / VNPay IPN (`75/75`).
- **Xác thực Gói A & Hạ tầng Tích hợp:** `FirebaseAuthServiceTests` (xác minh chữ ký RS256 JWKS fallback và ánh xạ `503`), `AuthGoiAUpgradeTests` (đăng nhập 1 ô `identifier`, `rememberMe`, chống lỗi `23505` Google Sign-In, đặt lại mật khẩu qua SMS OTP), `CreateGuestHoldPhoneVerificationTests` và `Week10BackendP0RegressionTests` (mã QR & fallback MST cho hóa đơn Walk-in).

### 3.2. Tầng 3 — Frontend `Vitest` cho Angular 22 Signals (`1.186` bài / `91` tệp)
- Kiểm thử toàn bộ dịch vụ lõi (`AuthService`, `TokenStorageService`, `PermissionService`, `I18nService` đối xứng `100%` khóa dịch `VI/EN` qua `22/22` bài test, `SignalRService`).
- Kiểm thử thành phần và trang tính năng Standalone (`OnPush`): `booking-hold.page.spec.ts` (thẻ khách đã đăng nhập, công tắc đặt hộ người khác, khôi phục bản nháp theo ngữ cảnh), `login.page.spec.ts` (bảo toàn query params `returnUrl` qua `navigateByUrl`), `rooms.page.spec.ts` (bố cục nút SmartLock `44x44px`), `admin-layout.spec.ts` (`375px` topbar), `app.routes.spec.ts` (tiêu đề trang WCAG 2.4.2), `brand-logo.component.spec.ts`.

### 3.3. Tầng 4 — Kiểm thử Đầu cuối Trình duyệt `Playwright` (`17` kịch bản / `3` tệp spec)
1. **`frontend/e2e/core-flows.spec.ts`:** Tìm kiếm B2C 34 tỉnh/thành, chi tiết chi nhánh, giữ chỗ B2C, VietQR checkout, đăng nhập ngữ cảnh PMS, đặt phòng nội bộ / Walk-in với bộ tính giờ động theo múi giờ `Asia/Ho_Chi_Minh`, nhận/trả phòng và kiểm tra chặn truy cập trái quyền (`SEC-01..04`).
2. **`frontend/e2e/housekeeping-crm.spec.ts`:** Phân quyền nhân viên buồng phòng, tự nhận việc & hoàn tất `Dirty -> Cleaning -> Clean`, đồng bộ thời gian thực 2 phiên trình duyệt qua `NotificationHub`, hồ sơ khách CRM (`GuestProfile` VIP/Blacklist & khách thiếu SĐT) và kiểm tra `0px` tràn ngang trên khung nhìn di động `375x812`.
3. **`frontend/e2e/week9-operations.spec.ts`:** Mở/đóng và đối soát ca thu ngân (`CashierShift`), thao tác ngăn khóa thông minh mô phỏng (`SmartLockDrawer`), phát hành hóa đơn PDF gắn mã QR / gửi email SMTP (`E2E_INVOICE_EMAIL`, `E2E_EXPECT_SMTP_DELIVERY`) và chuyển đổi ngôn ngữ `VI/EN`.

### 3.4. Tầng 5 — Kiểm thử Hiệu năng `k6` (`3` kịch bản tại `scripts/load-tests/`)
- **`public-search.k6.js`:** Đánh giá tải chuẩn `load` (`50 VUs`, ~6 phút) và tải cao `stress` (`100 VUs`, ~5 phút) cho `GET /api/locations/provinces` và `GET /api/public/properties` (kèm chế độ `AI_SMART_SEARCH=true`), thống kê tách bạch rõ tỷ lệ thành công `HTTP 200` và tỷ lệ bị giới hạn tần suất `HTTP 429` (`120 req/phút/IP`).
- **`signalr-hub.k6.js`:** Đo độ trễ `negotiate` (`P95 < 100 ms`), `JoinProperty` (`P95 < 200 ms`) và kiểm chứng từ chối `100%` yêu cầu tham gia nhóm khác Tenant trên WebSocket.
- **`vnpay-checkout-ipn.k6.js`:** Đo tốc độ xử lý và tính bất biến (idempotency) của luồng callback IPN thanh toán dưới tải đồng thời.

---

## 4. Quy chuẩn Ghi nhận Bằng chứng Kiểm thử & Quản lý Lỗi (`Defect Tracking`)

### 4.1. Bộ 6 Trường Định danh Bắt buộc cho Mọi Báo cáo Kết quả Kiểm thử
Theo quy chế chuẩn hóa với GVHD, mọi số liệu kiểm thử báo cáo hàng tuần và trong Khóa luận phải ghi rõ đủ **6 thông tin**:
1. **Commit SHA & Nhánh** được kiểm thử (đã tồn tại trên kho GitHub chính thức).
2. **Thời điểm thực hiện** theo múi giờ **`UTC+7`**.
3. **Môi trường chạy** (`Local` / `GitHub Actions CI` / `Staging VPS` — tuyệt đối không trộn hay cộng gộp số bài test giữa các môi trường).
4. **Câu lệnh thực thi** chính xác.
5. **Thống kê kết quả** tách rõ `Passed / Failed / Skipped / Blocked` (và mã thoát `exit code` nếu trượt ngưỡng).
6. **Liên kết đối chứng** tới `GitHub Actions Run ID` hoặc tệp biên bản / JSON summary đã lọc sạch secret và PII.

### 4.2. Phân loại Mức độ Nghiêm trọng của Lỗi (`Defect Severity`)

| Mức độ | Định nghĩa kỹ thuật | Quy trình xử lý bắt buộc |
| :--- | :--- | :--- |
| **`Critical / P0`** | Lộ dữ liệu chéo Tenant/Chi nhánh, đặt trùng phòng, cộng tiền/hoàn tiền kép, lỗi xác thực chặn luồng chính (như lỗi thiếu mount secret Firebase `AC1.2` hoặc `23505` Google login) | Khắc phục ngay trên nhánh `fix/*`, bổ sung bài test hồi quy tự động và triển khai qua PR `--no-ff` có CI/CD xanh |
| **`High / P1`** | Thiếu mã QR hoặc MST trên hóa đơn PDF Walk-in, cảnh báo lỗ hổng thư viện mức High (`NU1903`), tràn nút thao tác chặn click E2E (`BUG-W10-05`), trượt ngưỡng `p99` k6 | Vá dứt điểm trong kỳ, đo kiểm chứng Trước / Sau trên cùng kịch bản |
| **`Medium / P2`** | Vi phạm độ tương phản màu WCAG 2.1 AA (`3,76:1`), va chạm nhẹ bố cục ở màn hình `375px` (`BUG-W10-03`), lệch `aria-label` | Khắc phục theo biên bản audit và khóa bằng Vitest spec |

---

## 5. Phương pháp Đo & Mục tiêu Độ Bao phủ Mã nguồn (`Code Coverage — Metric M18`)

| Phạm vi Phân hệ Cốt lõi (`Core Modules`) | Công cụ Thu thập Coverage | Ngưỡng Cam kết Nghiệm thu |
| :--- | :--- | :---: |
| **1. Đặt phòng & Tồn kho (`Booking & Availability`):** Giữ chỗ 15 phút, kiểm tra trùng lịch, đệm 30 phút | **Coverlet** (`dotnet test --collect:"XPlat Code Coverage"` xuất Cobertura trên `ci.yml`) & **Vitest V8 Coverage** | **`>= 70%`** Line Coverage |
| **2. Định giá & Phụ thu (`Pricing & Quotes`):** Tính giá giờ/đêm, phiên bản bảng giá, báo giá 5 phút | Coverlet & Vitest V8 Coverage | **`>= 70%`** Line Coverage |
| **3. Thanh toán, Hóa đơn & Hoàn tiền (`Payments, Invoices & Refunds D23`):** VietQR/SePay, VNPay Sandbox, PDF/QR, Ca thu ngân | Coverlet & Vitest V8 Coverage | **`>= 70%`** Line Coverage |
| **4. Cô lập Đa doanh nghiệp & Phân quyền (`Multi-Tenant Isolation, Auth & Bitmask RBAC / D24`):** Middleware, Interceptors, Guards | Coverlet & Vitest V8 Coverage | **`>= 70%`** Line Coverage |

*(Nguyên tắc trung thực số liệu: Báo cáo tỷ lệ `%` độ bao phủ cụ thể của từng phân hệ chỉ được trích xuất trực tiếp từ tệp báo cáo Cobertura/V8 thực chạy trên mốc commit chốt cuối kỳ, không sử dụng con số ước lượng).*

---

*Tài liệu này phục vụ trực tiếp Tiêu chí Rubric `TC2.5` Mức 5 và làm cơ sở đối chiếu cho Chương 6 Báo cáo Tốt nghiệp.*
