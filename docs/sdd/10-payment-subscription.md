# Thiết kế Kiến trúc Thanh toán Đa Kênh, Hóa đơn PDF/QR & Thuê bao SaaS

> **Tài liệu:** `SDD-10` | **Phiên bản:** `2.1` | **Cập nhật:** `17/12/2026` (Đồng bộ **VietQR Cọc 30% / Toàn bộ 100% + SePay Webhook** đa chi nhánh, `OverrideAmountVnd=2000` Staging, phạm vi **VNPay Sandbox**, hóa đơn PDF gắn **Mã QR / Gmail SMTP** và API `/api/subscriptions/*` tại `origin/main @ 433d1ba`, `origin/develop @ 8544de46`)  
> **Ánh xạ Rubric:** `TC2.1` (Thiết kế giải pháp tài chính, đối soát tự động idempotent và quản lý gói thuê bao SaaS)

---

## Tổng quan Hai Luồng Giao dịch Tài chính trong Hệ thống

```mermaid
flowchart LR
    subgraph Flow1["Luồng 1: Khách đặt phòng -> Chi nhánh Khách sạn"]
        Guest["Khách đặt phòng (B2C / Tại quầy)"] -->|"Cọc 30% (DATCOC) / 100% (THANHTOAN) VietQR<br/>Tiền mặt / CK quầy (CashierShift)<br/>VNPay (chỉ Sandbox kỹ thuật)"| Branch["Chi nhánh (Property)<br/>Tài khoản ngân hàng riêng"]
    end

    subgraph Flow2["Luồng 2: Doanh nghiệp Khách sạn -> Nền tảng SaaS"]
        Tenant["Chủ Doanh nghiệp (Tenant)"] -->|"Phí nâng cấp gói Starter / Pro / Enterprise<br/>VietQR Nền tảng / Xác nhận SuperAdmin"| Platform["LuxeStay Cloud Platform"]
    end

    style Flow1 fill:#ecfdf5,stroke:#047857
    style Flow2 fill:#eff6ff,stroke:#1d4ed8
```

---

# PHẦN A: THANH TOÁN ĐẶT PHÒNG, CA THU NGÂN & HÓA ĐƠN (`GUEST -> PROPERTY`)

## A1. Phân vai Phương thức Thanh toán & Kiến trúc Đối soát

| # | Phương thức | Vai trò trong Hệ thống (`origin/main @ 433d1ba`) | Quy trình xử lý kỹ thuật |
| :---: | :--- | :--- | :--- |
| 1 | **VietQR + SePay Webhook** | **Luồng thanh toán chuyển khoản trực tuyến B2C chính**: cho phép chọn **Đặt cọc `30%` (`DATCOC`)** hoặc **Thanh toán toàn bộ `100%` (`THANHTOAN`, `PreferFullPayment`)** trong **15 phút** giữ chỗ (`PR #66-#67`) | Sinh `VietQrResult` (`Amount`, `TargetAmount`, `IsDemoOverride`, `Description`) theo tài khoản ngân hàng chi nhánh (`PrintTemplateConfig`) -> Khách quét ứng dụng ngân hàng -> SePay gọi `POST /api/webhooks/sepay/{propertyId}` xác nhận tự động trong vài giây. |
| 2 | **Tiền mặt (`Cash`) & Thu tại quầy** | Đặt phòng nội bộ, khách Walk-in, thu tất toán phụ phí khi `Check-out` | Lễ tân / Thu ngân ghi nhận qua `POST /api/payments`, tự động cộng dồn vào ca thu ngân đang mở (`CashierShift`). |
| 3 | **VNPay (`Sandbox`)** | **Giới hạn rõ trong phạm vi Sandbox và kiểm thử kỹ thuật** (không mở làm cổng thu thương mại trực tiếp trên B2C) | Tạo URL ký số `HMAC-SHA512` (`POST /api/payments/vnpay/create-url`) và kiểm chứng callback idempotent tại `GET /api/payments/vnpay-ipn`. |

### A1.1. Kiến trúc VietQR & Đối soát Tự động SePay Webhook Đa Chi nhánh (Luồng Chính)

Mỗi chi nhánh (`Property`) cấu hình độc lập thông tin ngân hàng thụ hưởng (`BankName`, `BankAccountNumber`, `BankAccountHolder`) và khóa xác thực webhook riêng (`PrintTemplateConfig.SepayApiKey`, thêm từ migration `20261123120000_AddPerPropertySepayApiKey`):

```mermaid
sequenceDiagram
    actor G as Khách đặt phòng (Guest)
    participant SPA as Angular 22 SPA (/booking/status/:token)
    participant API as Payments / WebhooksController
    participant DB as PostgreSQL 17
    participant SePay as SePay Cloud
    participant Hub as NotificationHub (/hubs/notifications)

    G->>SPA: Chọn mức thanh toán: Đặt cọc 30% (DATCOC) hoặc Thanh toán 100% (THANHTOAN / PreferFullPayment)
    SPA->>API: POST /api/payments/vietqr/generate { lookupToken, amount, description }
    API->>DB: Nạp Reservation (PendingPayment, TTL 15 phút) & PrintTemplateConfig của Property
    API-->>SPA: 200 OK VietQrResult { qrImageUrl, bankName, accountNo, amount, targetAmount, isDemoOverride, description }

    G->>SePay: Mở ứng dụng ngân hàng quét mã VietQR chuyển khoản
    SePay->>API: POST /api/webhooks/sepay/{propertyId} (Header Authorization: Apikey <key> / HMAC-SHA256)
    API->>API: Đối chiếu khóa SepayApiKey hằng thời gian (CryptographicOperations.FixedTimeEquals)
    alt Thiếu hoặc sai khóa xác thực
        API-->>SePay: 401 Unauthorized (Ghi cảnh báo chẩn đoán an toàn, không lộ khóa)
    else Khóa hợp lệ
        API->>DB: Kiểm tra chống ghi trùng theo mã tham chiếu giao dịch SePay / Idempotency
        alt Giao dịch đã được xử lý trước đó
            API-->>SePay: 200 OK (Idempotent — không cộng tiền lần 2)
        else Giao dịch mới & đạt ngưỡng yêu cầu
            API->>DB: INSERT Payment (Production: Amount = TransferAmount 1:1; Staging OverrideAmountVnd=2000: quy đổi đúng phạm vi 30%/100% kèm hậu tố [DEMO_OVERRIDE:{actual}->{credited}] trong TransactionRef)
            API->>DB: UPDATE Reservation.Status -> Confirmed (nếu chuyển thiếu dưới ngưỡng giữ PendingPayment / "partial")
            API->>Hub: Phát ReceiveBookingPaymentConfirmed tới màn hình Khách & Thu ngân chi nhánh
            API-->>SePay: 200 OK
            Hub-->>SPA: Tự động đổi giao diện sang "Đã xác nhận (Confirmed)" (Zero-PIN B2C, không trả SmartLockPin)
        end
    end
```

*(Ghi chú chế độ Staging Demo `Payment:Sepay:OverrideAmountVnd=2000` vs Production: Trong `ProcessSepayWebhookCommandHandler`, khi `OverrideRequiredAmountVnd > 0` ở Staging, giao dịch chuyển khoản thật `2.000 ₫` qua ngân hàng `ACB` (như đơn `RES-FZETVH` ngày `16/12/2026`) sẽ đối soát tròn phạm vi khách chọn (`DATCOC` / `DATPHONG` -> cọc 30%, hoặc `THANHTOAN` / `PreferFullPayment` -> 100%) và gắn hậu tố kiểm toán `[DEMO_OVERRIDE:{actual}->{credited}]` trên `Payment.TransactionRef`; các khoản chuyển thiếu dưới ngưỡng vẫn bị giữ ở trạng thái `"partial"`. Trên Production khi `OverrideAmountVnd` không đặt hoặc `<= 0`, nhánh quy đổi tự động tắt 100% để hạch toán `1:1` theo số tiền ngân hàng thực nhận. Endpoint giả lập `POST /api/webhooks/sepay/simulate` khóa cứng trả `404 Not Found` trên Staging/Production).*

### A1.2. Kiến trúc Cổng VNPay trong Phạm vi Sandbox Kỹ thuật

```mermaid
sequenceDiagram
    participant Client as Trình duyệt / Kịch bản k6
    participant API as PaymentsController
    participant DB as PostgreSQL 17
    participant VNPay as VNPay Sandbox

    Client->>API: POST /api/payments/vnpay/create-url
    API->>DB: INSERT Payment (Status = Pending, IdempotencyKey)
    API-->>Client: URL chuyển hướng ký HMAC-SHA512 (vnp_Amount = Amount * 100)
    VNPay->>API: GET /api/payments/vnpay-ipn?vnp_TxnRef=...&vnp_ResponseCode=00&vnp_SecureHash=...
    API->>API: Xác minh chữ ký HMAC-SHA512 & đối chiếu khớp vnp_Amount / 100 == Payment.Amount
    API->>DB: Kiểm tra Idempotency (gọi lặp trả RspCode = "02", không cộng tiền trùng)
    API->>DB: UPDATE Payment -> Completed, Reservation -> Confirmed
    API-->>VNPay: { RspCode: "00", Message: "Confirm Success" }
```

---

## A2. Công thức Tính tiền, Ca Thu ngân (`CashierShift`) & Quy tắc Hoàn tiền `D23`

### A2.1. Cấu trúc Bảng tính Giá & Tiền tệ `VND` (`D11`)
- Mọi đơn giá, phụ thu (`PropertySurchargePolicy`), thuế GTGT (`TaxRatePercent`), phí dịch vụ (`ServiceFeeRatePercent`) và chiết khấu khuyến mãi/điểm thành viên đều tính bằng **`VND`** làm tròn đến `1 đồng` và chụp cứng vào đơn tại thời điểm đặt.
- Tổng thanh toán trên hóa đơn:
  `GrandTotal = Subtotal + TaxAmount + ServiceFeeAmount - DiscountAmount - PointsDiscountAmount`
  `Balance = GrandTotal - PaidAmount` (yêu cầu `Balance == 0` trước khi hoàn tất `Check-out`).

### A2.2. Đối soát Ca Thu ngân tại Quầy (`CashierShift`)
- Nhân viên thu ngân mở ca qua `POST /api/cashier-shifts/open` với quỹ tiền mặt đầu ca `OpeningFloatVnd` (chặn mở 2 ca `Open` trùng nhau).
- Khi đóng ca qua `POST /api/cashier-shifts/{id:guid}/close`, hệ thống tổng hợp toàn bộ giao dịch trong ca (`CashRevenueVnd`, `TransferRevenueVnd`, `RefundPayoutVnd`), so sánh `ExpectedCashVnd` với số tiền kiểm đếm thực tế `ActualCountedCashVnd` để chốt độ lệch `VarianceVnd` và ghi `AuditLog`.

### A2.3. Phân tách Thẩm quyền Duyệt Hoàn tiền (`D23`)
- Lễ tân / Thu ngân có thể tiếp nhận yêu cầu hủy đơn theo chính sách; nhân sự vai trò **Kế toán (`Accountant`) không có quyền phê duyệt hoàn tiền** (`PAYMENTS:Approve` = bit `16`).
- Chỉ **`Tenant Owner / Admin`** hoặc **`Property Manager`** mới được gọi `POST /api/payments/refunds/{id:guid}/approve` và `confirm-payout`, được bảo vệ bởi khóa giao dịch `pg_advisory_xact_lock` chống chi hoàn tiền kép (`15/15` bài test đồng thời PASS).

---

## A3. Kiến trúc Hóa đơn Lưu trú PDF gắn Mã QR (`QRCoder`) & Gửi Email Gmail SMTP

### A3.1. Lược đồ Thực thể `Invoice` & `InvoiceItem`
- `Invoice` lưu thông tin đơn vị bán (`PropertyName`, `PropertyAddress`, `PropertyTaxCode`), thông tin người mua / doanh nghiệp nhận hóa đơn VAT (`GuestName`, `BuyerCompanyName`, `BuyerTaxCode`, `BuyerAddress`, `BuyerEmail`), các cột số tiền (`Subtotal`, `TaxAmount`, `ServiceFeeAmount`, `DiscountAmount`, `GrandTotal`, `PaidAmount`, `Balance`) và trạng thái chứng từ.

### A3.2. Kết xuất PDF A4 Nhúng Mã QR cho cả Đơn B2C lẫn Đơn Walk-in (`ReportExportService.cs`)
1. **Nhúng Mã QR Tra cứu (`QRCoder`):**
   - Với đơn đặt phòng B2C: mã hóa đường dẫn tra cứu chứa `Reservation.LookupToken` (`https://<domain>/booking/lookup?token=...`) thành ảnh PNG nhúng ở góc dưới bên phải trang PDF A4.
   - Với đơn khách vãng lai nhận phòng trực tiếp tại quầy (`Walk-in`): hệ thống chủ đích giữ `Reservation.LookupToken = null` (theo quyết định `D21` và `GetGuestBookingByTokenQuery` để tra cứu bằng mã đơn không bao giờ làm lộ `SmartLockPin`); `CheckOutReservationCommandHandler` và `IssueOfficialInvoiceCommandHandler` tự động điền `PropertyTaxCode` từ `PrintTemplateConfig.TaxNumber`, còn `ReportExportService` kết xuất đường dẫn mã QR dự phòng `?code=RES-...` khi `LookupToken` là `null` để mọi hóa đơn xuất ra đều có mã QR quét đọc được (`commit 1c9364e`).
2. **Đảm bảo Đầy đủ Mã số thuế (`TaxNumber Fallback`):**
   - Khi phát hành hóa đơn mới, `Invoice.PropertyTaxCode` được gán từ `PrintTemplateConfig.TaxNumber` của chi nhánh/doanh nghiệp. Đối với các bản ghi hóa đơn phát hành trước khi cập nhật cấu hình mẫu in, `ReportExportService` tự động tra cứu fallback sang `PrintTemplateConfig.TaxNumber` để bản PDF không bị hiển thị trống mã số thuế.
3. **Gửi Hóa đơn PDF qua Email Thực tế (`POST /api/invoices/send-email`):**
   - Dịch vụ `GmailSmtpEmailService` kết xuất tệp PDF từ `ReportExportService` trong bộ nhớ và gửi đính kèm qua `smtp.gmail.com:587` (`STARTTLS`), trả kết quả `{ sent: true, hasPdfAttachment: true }` đồng thời ghi nhật ký cấu trúc kèm `CorrelationId` lên Grafana Loki.

---

# PHẦN B: QUẢN LÝ GÓI THUÊ BAO SAAS (`TENANT -> PLATFORM`)

## B1. Cơ cấu Ba Hạng Gói Thuê bao (`SubscriptionPlan` & `Subscription`)

| Hạng mục giới hạn & Tính năng | Gói `Starter / Basic` | Gói `Pro` | Gói `Enterprise` |
| :--- | :---: | :---: | :---: |
| **Số chi nhánh tối đa (`MaxProperties`)** | `1` chi nhánh | Nhiều chi nhánh theo gói | Không giới hạn |
| **Số phòng & Nhân sự (`MaxRooms` / `MaxStaff`)** | Giới hạn cơ sở nhỏ (VD: `3` nhân sự) | Mở rộng quy mô khách sạn vừa | Không giới hạn |
| **Vận hành PMS, Buồng phòng & Cổng B2C VietQR** | Có | Có | Có |
| **Vai trò Bitmask RBAC tùy biến & Báo cáo nâng cao** | Cơ bản | Đầy đủ | Đầy đủ + Phân tích chuỗi HQ |
| **Trợ lý AI (`gemini-3.5-flash-lite`) & Gợi ý Giá** | Giới hạn / Cơ bản | Mở rộng theo gói | Hạn mức cao nhất toàn chuỗi |

- Khi doanh nghiệp thêm chi nhánh, phòng hoặc nhân viên vượt trần gói hiện tại, Backend từ chối thao tác với mã lỗi `ERR_QUOTA_EXCEEDED` cho đến khi doanh nghiệp nâng cấp gói.

---

## B2. Quy trình Nâng cấp Gói & Đối soát Phí Thuê bao

```mermaid
flowchart TD
    Req["Chủ doanh nghiệp chọn nâng cấp gói<br/>POST /api/subscriptions/upgrade"] --> CreateSubPay["Tạo bản ghi SubscriptionPayment (Status = Pending)<br/>Sinh mã hóa đơn INV-SUB-..."]
    CreateSubPay --> PayWay{"Kênh xác nhận thanh toán?"}

    PayWay -->|"Quét mã VietQR Nền tảng"| GetQr["GET /api/subscriptions/payments/{paymentId}/vietqr<br/>Đối soát qua SePay / POST .../confirm"]
    PayWay -->|"Quản trị Nền tảng đối soát & duyệt"| AdminConfirm["SuperAdmin gọi<br/>POST /api/platform/subscriptions/payments/{paymentId}/confirm"]
    PayWay -->|"Kiểm thử tích hợp Sandbox"| SubVnPay["/api/subscriptions/vnpay-return & vnpay-ipn"]

    GetQr --> Unlock["Cập nhật SubscriptionPayment -> Completed<br/>Nâng Tenant.SubscriptionTier & mở hạn ngạch tức thì"]
    AdminConfirm --> Unlock
    SubVnPay --> Unlock
```

---

## B3. Danh mục API Quản lý Gói Thuê bao Thực tế (`SubscriptionsController` & `PlatformTenantsController`)

> **Lưu ý đồng bộ đường dẫn:** Toàn bộ API thuê bao trong mã nguồn thực tế sử dụng tiền tố **`/api/subscriptions/*`** (không dùng tiền tố `/api/v1/subscription/*` của bản phác thảo đầu kỳ).

| HTTP Method | Đường dẫn Endpoint thực tế | Quyền truy cập | Chức năng |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/subscriptions/current` | `SUBSCRIPTIONS:Read` | Xem thông tin gói thuê bao hiện tại, hạn dùng và mức sử dụng hạn ngạch của Tenant |
| `GET` | `/api/subscriptions/plans` | `AllowAnonymous` | Lấy danh sách các gói dịch vụ SaaS đang mở đăng ký |
| `POST` | `/api/subscriptions/upgrade` | `SUBSCRIPTIONS:Update` | Tạo yêu cầu nâng cấp hoặc gia hạn gói thuê bao mới |
| `GET` | `/api/subscriptions/payments/{paymentId:guid}/vietqr` | `SUBSCRIPTIONS:Read` | Sinh thông tin mã VietQR thanh toán phí thuê bao cho nền tảng |
| `POST` | `/api/subscriptions/payments/{paymentId:guid}/confirm` | `SUBSCRIPTIONS:Update` | Xác nhận giao dịch thanh toán gói từ phía doanh nghiệp |
| `POST` | `/api/subscriptions/vnpay-return` | `SUBSCRIPTIONS:Update` | Xác minh tham số quay về từ cổng VNPay Sandbox cho gói SaaS |
| `GET / POST` | `/api/subscriptions/vnpay-ipn` | `AllowAnonymous` | Tiếp nhận callback IPN VNPay Sandbox cho giao dịch thuê bao |
| `POST` | `/api/platform/subscriptions/payments/{paymentId:guid}/confirm` | `SuperAdmin` | Quản trị viên nền tảng xác nhận phiếu thanh toán và kích hoạt gói ngay lập tức |

---

*Tài liệu này thuộc bộ Thiết kế Kiến trúc Hệ thống (SDD), đồng bộ 100% với `SDD-01`, `SDD-06` và mã nguồn `origin/main @ 433d1ba` (`origin/develop @ 8544de46`).*
