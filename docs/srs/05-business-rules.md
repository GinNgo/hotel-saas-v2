# Quy tắc Nghiệp vụ & Chính sách Vận hành (Business Rules)

> **Tài liệu:** `SRS-05` | **Phiên bản:** `2.0` | **Cập nhật:** `16/12/2026` (Đồng bộ hoàn chỉnh bộ quyết định `D01-D25` và mã nguồn `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.1` Mức 5 (Đặc tả ràng buộc nghiệp vụ nhất quán, không mâu thuẫn nội tại)

---

## 0. Tóm tắt Bộ Quyết định Nghiệp vụ Nền tảng (`D01 - D25`)

Toàn bộ quy tắc trong tài liệu này đã được hợp nhất theo bộ quyết định kiến trúc `D01 - D25` đang thực thi trong mã nguồn:
- **Múi giờ & Tiền tệ (`D11`):** Lưu trữ thời gian chuẩn `UTC` trong PostgreSQL; tính ngày nhận/trả và ca trực theo múi giờ cơ sở `Asia/Ho_Chi_Minh`; đơn vị tiền tệ duy nhất là **`VND`** (làm tròn đến `1 đồng`, không tự cộng thuế/phí ngoài cấu hình).
- **Kho tồn phòng hợp nhất & Phân phòng sớm (`D01 - D05`):** Thuê theo giờ (`Hourly`) và thuê qua đêm (`Overnight`) dùng chung một lịch phòng vật lý. Khi khách giữ chỗ trực tuyến, máy chủ khóa giao dịch và phân bổ phòng cụ thể ngay tại bước giữ chỗ.
- **Thời lượng báo giá & Giữ chỗ (`D03, D18`):** Báo giá công khai (`Quote`) có hiệu lực **5 phút**; đơn giữ phòng trực tuyến (`PendingPayment`) có hiệu lực đúng **15 phút** (`900 giây`), quá hạn tự động thu hồi tồn phòng; tra cứu đơn qua token bảo mật hiệu lực đến `7 ngày` sau khi trả phòng.
- **Giờ nhận/trả chuẩn & Đệm dọn phòng (`D06, D07, D14`):** Giờ nhận/trả qua đêm mặc định **`12:00 - 12:00`** ngày kế tiếp; gói thuê giờ đầu mặc định `2 giờ`, giờ lẻ làm tròn lên `60 phút`, trần thuê giờ mỗi chi nhánh từ `1 - 24 giờ` (mặc định `12 giờ`); khoảng đệm dọn phòng (`BufferMinutes`) tối thiểu **30 phút** (chi nhánh chỉ được cấu hình tăng, không được giảm dưới 30 phút).
- **Đặt cọc, Đối soát & Hoàn tiền (`D15 - D23`):** Đơn đặt trực tuyến B2C yêu cầu cọc **`30%`** tổng tiền qua **VietQR + SePay Webhook** (cổng **VNPay** giới hạn trong phạm vi Sandbox kiểm thử kỹ thuật); đơn tạo nội bộ tại quầy không bắt buộc thu cọc trước; phê duyệt hoàn tiền (`D23`) chỉ thuộc thẩm quyền `Tenant Owner` hoặc `Property Manager` (nhân sự Kế toán/Thu ngân không được duyệt).
- **Zero-Trust Quản trị Nền tảng (`D24`):** `Platform SuperAdmin` không được vượt qua bộ lọc `TenantId` / `PropertyId` trên dữ liệu vận hành khách sạn; mọi phiên hỗ trợ kỹ thuật phải có `SupportAccessGrant` có thời hạn do chủ doanh nghiệp cấp.

---

## 1. Quy tắc Đặt phòng, Tồn kho & Đệm Dọn phòng (`Reservation Rules`)

### `BR-TURN01`: Khoảng đệm dọn phòng tối thiểu 30 phút giữa hai lượt khách
- Áp dụng đồng nhất cho thuê theo giờ, thuê qua đêm và chuyển tiếp giữa hai hình thức trên cùng một phòng vật lý.
- Ràng buộc cấu hình: `Property.BufferMinutes >= 30` (cấu hình `< 30` bị từ chối ngay tại tầng kiểm tra dữ liệu).
- Ràng buộc xếp lịch: `StartAtUtc(lượt sau) >= EndAtUtc(lượt trước) + BufferMinutes`; khóa giao dịch chống trùng lịch bao gồm toàn bộ khoảng đệm này.
- Ràng buộc nhận phòng thực tế: phòng chỉ được `Check-in` khi đã qua đủ `BufferMinutes` sau thời điểm trả phòng thực tế của lượt trước **và** trạng thái phòng đã được xác nhận `Clean` (hệ thống không tự động chuyển phòng sang `Clean` theo đồng hồ đếm ngược). Ví dụ: trả phòng lúc `12:00` thì `12:29` bị chặn; đến `12:30` vẫn bị chặn nếu phòng còn ở trạng thái `Dirty` hoặc `Cleaning`.

### `BR-R01`: Chống đặt trùng phòng đồng thời (`Concurrency & Overlap Check`)
```text
Quy tắc: Một phòng vật lý không thể có hai đơn đang hiệu lực giao nhau về thời gian (kể cả khoảng đệm BufferMinutes).
         Trạng thái hiệu lực = Status IN (PendingPayment, Confirmed, CheckedIn)
Cơ chế:  Sử dụng khóa tư vấn mức giao dịch PostgreSQL (pg_advisory_xact_lock) theo khóa phòng/chi nhánh
         trước khi kiểm tra giao thoa [StartAtUtc, EndAtUtc + BufferMinutes) và ghi bản ghi Reservation.
```

### `BR-R02`: Quy tắc thời lượng thuê theo Giờ (`Hourly`) và Qua đêm (`Overnight`)
- **Thuê qua đêm (`Overnight`):** Tối thiểu `1 đêm` (`CheckOutDate > CheckInDate`), tính theo khung giờ chuẩn của chi nhánh (mặc định `12:00` ngày nhận đến `12:00` ngày trả).
- **Thuê theo giờ (`Hourly`):** Tính gói giờ đầu (`FirstHours`, mặc định `2 giờ` với mức giá `FirstHoursPrice`), phần thời gian vượt quá gói đầu được làm tròn lên từng bước `60 phút` nhân với `AdditionalHourPrice`.
- **Giới hạn trần thuê giờ (`D14`):** Mỗi chi nhánh cấu hình `MaxHourlyHours` trong khoảng `1..24` giờ (mặc định `12 giờ`). Nếu yêu cầu thuê giờ vượt quá `MaxHourlyHours`, hệ thống từ chối với mã lỗi `ERR_HOURLY_LIMIT_EXCEEDED` và không tự ý chuyển đổi sang đơn qua đêm.

### `BR-R03` - `BR-R05`: Giới hạn thời gian đặt trước, sức chứa & mã đặt phòng
- **`BR-R03`:** Ngày nhận phòng không nằm trong quá khứ và không vượt quá `365 ngày` kể từ ngày hiện tại.
- **`BR-R04`:** `1 <= NumberOfGuests <= RoomType.MaxOccupancy`.
- **`BR-R05`:** Mỗi đơn sinh mã xác nhận `ConfirmationCode` định dạng dễ đọc (ví dụ `RES-R6NF7V`); đơn đặt trực tuyến B2C được cấp thêm `LookupToken` ngẫu nhiên mật mã học phục vụ tra cứu đầy đủ, trong khi đơn Walk-in tại quầy chủ đích giữ `LookupToken = null` theo quyết định `D21` để tra cứu qua `?code=RES-...` không làm lộ `SmartLockPin`.

### `BR-R06`: Tự động thu hồi đơn giữ phòng quá hạn 15 phút
```text
Quy tắc: Đơn đặt phòng trực tuyến ở trạng thái PendingPayment có thời hạn giữ chỗ đúng 15 phút (900 giây).
         Nếu hết 15 phút chưa ghi nhận giao dịch thanh toán cọc hợp lệ:
         -> Tiến trình nền ExpiredHoldSweepBackgroundService tự động hủy giữ chỗ và trả phòng về kho trống.
         -> Khoản chuyển khoản đến muộn sau khi đơn đã hết hạn không tự động khôi phục giữ chỗ (chuyển sang quy trình đối soát/hoàn trả của thu ngân).
```

### `BR-PRICE01` & `BR-PRICE02`: Phiên bản lịch sử giá và bản chụp giá bất biến
- Mỗi bản ghi `RoomTypeRate` có khoảng hiệu lực `[EffectiveFrom, EffectiveTo)` không chồng lấn trên cùng hạng phòng; mọi thao tác chỉnh sửa giá sinh bản ghi kiểm toán `RoomTypeRateAudit` lưu giá cũ, giá mới, người thực hiện và thời điểm `UTC`.
- Khi tạo đơn đặt phòng, hệ thống chụp cứng bảng tính giá vào đơn; việc thay đổi bảng giá về sau không làm thay đổi tổng tiền của các đơn đã tạo.
- Đề xuất giá từ AI (`AI Dynamic Pricing`) chỉ mang tính tham khảo; hệ thống không tự động sửa giá khi chưa có xác nhận của `Tenant Owner` hoặc `Property Manager`.

---

## 2. Chính sách Hủy phòng & Xử lý Không đến (`Cancellation & No-Show Policy`)

### `POL-C01`: Khung phí hủy chuẩn cấu hình theo chi nhánh (`D16, D17`)

| Hình thức / Thời điểm hủy so với giờ nhận phòng | Mức phí hủy áp dụng | Số tiền hoàn lại từ khoản đã thu |
| :--- | :--- | :--- |
| **Thuê theo giờ (`Hourly`):** Hủy trước `>= 2 giờ` | `0%` (Miễn phí) | Hoàn `100%` khoản đã thanh toán |
| **Thuê qua đêm (`Overnight`):** Hủy trước `>= 24 giờ` | `0%` (Miễn phí) | Hoàn `100%` khoản đã thanh toán |
| **Hủy muộn** (`< 2 giờ` với Hourly hoặc `< 24 giờ` với Overnight) | **`30%` tổng giá trị đơn** (tương ứng tiền cọc chuẩn) | Hoàn phần đã thu vượt quá `30%` (nếu có) |
| **Không đến nhận phòng (`No-Show`)** | Xác nhận thủ công bởi Lễ tân/Quản lý; thu phí theo chính sách đã chụp trên đơn | Hoàn phần chênh lệch còn dư (nếu khách đã trả trước nhiều hơn phí No-Show) |

```mermaid
flowchart TD
    Req["Yêu cầu hủy đơn đặt phòng"] --> CalcWindow{"Kiểm tra mốc thời gian<br/>so với StartAtUtc & StayType"}
    CalcWindow -->|"Đủ thời hạn miễn phí<br/>(>= 2h Hourly / >= 24h Overnight)"| FreeCancel["Phí hủy = 0 ₫<br/>Đủ điều kiện hoàn 100% tiền đã thu"]
    CalcWindow -->|"Hủy muộn trong ngưỡng tính phí"| LateCancel["Phí hủy = 30% tổng đơn theo snapshot<br/>Tính số tiền hoàn chênh lệch (nếu có)"]

    FreeCancel --> HasPaid{"Đơn đã có khoản thu<br/>Completed?"}
    LateCancel --> HasPaid

    HasPaid -->|Chưa thu tiền| CloseNow["Chuyển trạng thái Reservation -> Cancelled<br/>Giải phóng tồn phòng ngay"]
    HasPaid -->|Có tiền cần hoàn| WaitD23["Tạo yêu cầu hoàn tiền chờ Owner / Manager<br/>phê duyệt theo quy tắc D23"]
```

---

## 3. Chính sách Thanh toán, Ca Thu ngân & Hoàn tiền (`Payment & Cashier Rules`)

### `POL-P01`: Phân vai các phương thức thanh toán

| Phương thức | Phạm vi sử dụng thực tế | Cơ chế ghi nhận & Đối soát |
| :--- | :--- | :--- |
| **VietQR + SePay Webhook** | **Luồng thanh toán trực tuyến B2C chính** (cọc `30%`) và chuyển khoản tại quầy / gói thuê bao SaaS | Sinh mã VietQR từ `PrintTemplateConfig` của từng chi nhánh; SePay gọi `POST /api/webhooks/sepay/{propertyId}` xác thực `SepayApiKey` hằng thời gian và tự động chuyển đơn sang `Confirmed`. |
| **Tiền mặt (`Cash`) & Chuyển khoản quầy** | Đặt phòng nội bộ, Walk-in, tất toán phụ phí khi `Check-out` | Lễ tân/Thu ngân ghi nhận trực tiếp vào đơn và cộng dồn tự động vào ca thu ngân (`CashierShift`) đang mở. |
| **VNPay (`Sandbox`)** | **Giới hạn trong môi trường Sandbox và kiểm thử kỹ thuật** | Ký số `HMAC-SHA512` và kiểm tra callback idempotent tại `GET /api/payments/vnpay/ipn`; không mở làm cổng thanh toán thương mại trực tiếp trên B2C. |

### `POL-P02`: Quy tắc giao dịch tài chính, hóa đơn & hoàn tiền `D23`
- **`BR-P01` (Chống ghi trùng):** Mọi giao dịch `Payment` kiểm tra khóa chống trùng (`IdempotencyKey` / mã tham chiếu giao dịch); webhook hoặc IPN gọi lặp không bao giờ cộng tiền hai lần.
- **`BR-P02` (Tỷ lệ đặt cọc):** Đơn đặt trực tuyến B2C yêu cầu thanh toán cọc **`30%`** trong vòng **15 phút** giữ chỗ; đơn nội bộ/Walk-in cho phép tất toán toàn bộ trước khi hoàn tất `Check-out`.
- **`BR-P03` (Phân tách thẩm quyền hoàn tiền `D23`):** Chỉ tài khoản có vai trò `Tenant Owner / Admin` hoặc `Property Manager` mới được phê duyệt hoàn tiền; nhân viên vai trò Kế toán/Thu ngân/Lễ tân bị chặn `403 Forbidden`. Thao tác duyệt hoàn tiền sử dụng khóa giao dịch chống chi hoàn tiền kép khi có nhiều yêu cầu đồng thời.
- **`BR-P04` (Hóa đơn PDF gắn mã QR):** Hóa đơn phát hành lưu đơn vị `VND`, điền sẵn `PropertyTaxCode` từ `PrintTemplateConfig.TaxNumber` ngay khi `Check-out` hoặc phát hành hóa đơn (kèm fallback khi kết xuất PDF cho hóa đơn cũ), nhúng mã QR tra cứu từ `LookupToken` cho đơn B2C hoặc đường dẫn QR dự phòng `?code=RES-...` khi `LookupToken` là `null` ở đơn Walk-in (bảo toàn quy tắc `D21` không lộ `SmartLockPin`), và hỗ trợ gửi tệp PDF qua `GmailSmtpEmailService`.

### `BR-SHIFT01`: Quy tắc quản lý Ca thu ngân (`CashierShift`)
- Mỗi thu ngân tại một chi nhánh chỉ mở tối đa `1` ca ở trạng thái `Open` tại một thời điểm, khai báo rõ quỹ tiền mặt đầu ca (`OpeningFloatVnd`).
- Khi đóng ca, hệ thống đối chiếu `ExpectedCashVnd = OpeningFloatVnd + CashRevenueVnd - CashRefundPayoutVnd` với số tiền kiểm đếm thực tế `ActualCountedCashVnd` để tính và lưu cố định chênh lệch `VarianceVnd`.

---

## 4. Chính sách Nhận/Trả phòng & Phụ thu (`Check-in / Check-out & Surcharges`)

### `POL-IO01`: Khung giờ tiêu chuẩn & Chính sách phụ thu chi nhánh
- Giờ nhận phòng tiêu chuẩn mặc định: **`12:00`**; giờ trả phòng tiêu chuẩn mặc định: **`12:00`** ngày kế tiếp (cấu hình riêng được trên từng `Property`).
- Mỗi chi nhánh thiết lập bảng phụ thu nhận phòng sớm / trả phòng muộn thông qua thực thể `PropertySurchargePolicy` (hỗ trợ tính theo tỷ lệ `%` giá đêm hoặc số tiền cố định `FlatAmount` theo từng khung giờ như `12:00 - 15:00`, `15:00 - 18:00`, sau `18:00`).

---

## 5. Chính sách Gói Thuê bao SaaS (`Subscription Tiers`)

### `POL-SUB01`: Kiểm soát hạn ngạch theo Gói thuê bao
- Mỗi doanh nghiệp (`Tenant`) gắn với một gói thuê bao (`SubscriptionPlan`: `Starter` / `Basic`, `Pro`, `Enterprise`) quy định rõ giới hạn `MaxProperties`, `MaxRooms` và `MaxStaff`.
- Khi doanh nghiệp tạo thêm chi nhánh, phòng hoặc nhân sự vượt hạn ngạch gói hiện hành, Backend chặn thao tác với mã lỗi `ERR_QUOTA_EXCEEDED`.
- Khi doanh nghiệp thanh toán nâng cấp gói (qua đối soát hoặc xác nhận thanh toán cấp Platform `POST /api/platform/subscriptions/payments/{id}/confirm`), hạn ngạch mới được mở khóa ngay lập tức.

---

## 6. Quy tắc Phân quyền RBAC, Buồng phòng, SmartLock, AI & Bảo mật

### `BR-AUTH01` & `BR-AUTH02`: Bitmask RBAC 3 tầng & Zero-Trust `D24`
- Danh mục phân quyền gồm **`19` `PermissionFunction`** kết hợp **`7` cờ bit `PermissionAction`**: `Read = 1`, `Create = 2`, `Update = 4`, `Delete = 8`, `Approve = 16`, `Export = 32`, `Manage = 64`.
- Quyền hạn được thẩm định trực tiếp trên cơ sở dữ liệu theo từng request (`(grantedMask & requiredMask) == requiredMask`) kết hợp phạm vi `TenantId` và `PropertyId` từ `TenantPropertyContextMiddleware`.
- **`BR-ROLE06` (Zero-Trust `D24` - Đã hiện thực và kiểm chứng E2E):** Tài khoản `SuperAdmin` hoàn toàn không có quyền bypass bộ lọc `TenantId` / `PropertyId` trên dữ liệu vận hành khách sạn. Mọi truy cập hỗ trợ kỹ thuật vào dữ liệu doanh nghiệp bắt buộc phải có bản ghi `SupportAccessGrant` chưa hết hạn (tối đa `8 giờ`), chưa bị thu hồi, người nhận nằm trong danh sách cho phép và mọi thao tác đều ghi vào `SupportAuditLog`.

### `BR-HK01`: Quy tắc điều phối Buồng phòng
- Hoàn tất `Check-out` tự động chuyển phòng sang `Dirty` và khởi tạo `HousekeepingTask` (`Status = Pending`, `Priority = Normal`).
- Máy trạng thái phòng tuân thủ các chuyển đổi hợp lệ giữa `Clean`, `Dirty`, `Cleaning`, `Occupied` và `OutOfService` (bao gồm chiều khôi phục `OutOfService -> Clean` sau bảo trì).

### `BR-LOCK01`: Quy tắc Khóa phòng Thông minh Mô phỏng (`SmartLock`)
- Chức năng khóa thông minh vận hành trong phạm vi **mô phỏng phần mềm** (`SmartLockDevice` với `Provider = MockVirtual`), mỗi phòng gắn tối đa một thiết bị hoạt động (`UNIQUE(PropertyId, RoomId)`).
- Mọi sự kiện cấp mới, cấp lại, thu hồi mã PIN hoặc kiểm tra kết nối đều ghi vào `SmartLockAccessLog` với trường `MaskedPin` đã che (`******`); tuyệt đối không lưu mã PIN dạng rõ trong bảng nhật ký hay xuất ra giao diện danh sách.

### `BR-AI01`: Quy tắc Trợ lý AI (`gemini-3.5-flash-lite`)
- Mọi lệnh gọi AI qua `GeminiAiClient` đều ghi nhật ký `AiUsageLog` (`ModelUsed = "gemini-3.5-flash-lite"` hoặc `"rule-fallback"`, số token vào/ra, thời gian xử lý).
- Kết quả tìm kiếm phòng và báo giá của AI luôn lấy từ truy vấn dữ liệu thật của Backend; khi Gemini lỗi hoặc quá hạn thời gian chờ, hệ thống tự động chuyển về `rule-fallback`.

### `BR-SEC01`: Quy tắc Bảo mật Dữ liệu & Phiên Đăng nhập
- Mật khẩu băm bằng `BCrypt`; đăng nhập sai `5` lần liên tiếp khóa tài khoản `15 phút` (`FailedLoginCount`, `LockoutEndUtc`).
- `RefreshToken` xoay vòng mỗi lần cấp mới (thu hồi token cũ ngay khi dùng); phía trình duyệt quản lý lưu trữ token qua `TokenStorageService` theo lựa chọn `rememberMe`.
- Dữ liệu định danh nhạy cảm như số CCCD/Hộ chiếu được che hiển thị dạng `********1234`; nhật ký ứng dụng (Loki) và kho Git (`gitleaks`) tuân thủ nguyên tắc `0` lộ lọt mật khẩu, API Key, mã OTP hay `LookupToken`.

---

*Tài liệu này quy định hệ thống quy tắc nghiệp vụ thống nhất xuyên suốt dự án, phục vụ Tiêu chí Rubric `TC2.1` Mức 5.*
