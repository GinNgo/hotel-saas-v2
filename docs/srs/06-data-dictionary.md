# Từ điển Dữ liệu Hệ thống (Data Dictionary)

> **Tài liệu:** `SRS-06` | **Phiên bản:** `2.1` | **Cập nhật:** `16/12/2026` (Đồng bộ `1:1` với **38 Domain Entities** tại `SDD-01` và `origin/main @ d88ed2b`)  
> **Ánh xạ Rubric:** `TC2.1` Mức 5 (Từ điển dữ liệu chuẩn hóa kiểu dữ liệu, ràng buộc và phạm vi cô lập Multi-Tenant)

---

## 0. Ma trận Phân loại Phạm vi 38 Thực thể (`Entity Scope Classification`)

Hệ thống phân tách toàn bộ **38 thực thể Domain** (`backend/src/HotelSaas.Domain/Entities/*.cs`) vào các tầng phạm vi độc lập nhằm thực thi cơ chế **Fail-Closed**, **Zero-Trust `D24`** và bảo vệ dữ liệu nhạy cảm:

| Phạm vi (`Scope`) | Nguyên tắc Cách ly tại `ApplicationDbContext` & Middleware | Danh sách Thực thể (`38 Entities`) |
| :--- | :--- | :--- |
| **`[Platform / Global]`** (`6`) | Danh mục nền tảng hoặc tài khoản định danh gốc; các thao tác quản trị yêu cầu `GlobalRole = SuperAdmin`. | `User`, `AccessRole` *(vai trò hệ thống khi `TenantId IS NULL`)*, `PermissionFunction` (`19` mã), `RolePermission`, `SubscriptionPlan`, `SystemBanner` |
| **`[Protected Auth]`** (`2`) | Dữ liệu xác thực phiên và liên kết OAuth riêng của từng người dùng (`UserId`). | `RefreshToken`, `SocialIdentity` |
| **`[Tenant-wide]`** (`15`) | Cấp Doanh nghiệp (`ITenantScopedEntity` - lọc theo `TenantId`); bao gồm hồ sơ chuỗi, gói thuê bao, CRM và nhật ký kiểm toán. | `Tenant`, `TenantStaff` *(khi `PropertyId IS NULL`)*, `SupportAccessGrant`, `SupportAuditLog`, `PrintTemplateConfig` *(mẫu chung hoặc ghi đè theo `PropertyId`)*, `Invoice`, `InvoiceItem` *(qua FK `Invoice`)*, `Promotion`, `GuestLoyaltyMembership`, `LoyaltyPointTransaction`, `GuestReview`, `Notification`, `AuditLog`, `AiUsageLog`, `GuestProfile` |
| **`[SaaS Billing]`** (`3`) | Hồ sơ hợp đồng và thanh toán thuê bao giữa Doanh nghiệp với Nền tảng (`TenantId`). | `Subscription`, `SubscriptionPayment`, `TenantContract` |
| **`[Property-scoped]`** (`12`) | Cấp Chi nhánh khách sạn vật lý (`IPropertyScopedEntity` hoặc gắn trực tiếp `Property` / `Room`); thiếu `X-Property-Id` hợp lệ -> từ chối Fail-Closed (`401`/`403`). | `Property`, `TenantStaff` *(khi `PropertyId IS NOT NULL`)*, `RoomType`, `RoomTypeRate`, `RoomTypeRateAudit`, `PropertySurchargePolicy`, `Room`, `Reservation`, `Payment`, `HousekeepingTask` *(qua `Room`)*, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog` |

*(Ghi chú kiểm đếm: `TenantStaff` xuất hiện theo 2 chế độ phạm vi tùy giá trị `PropertyId`; tổng số lớp thực thể độc lập trong Domain đúng bằng **38**).*

---

## 1. `Tenant` (Doanh nghiệp / Pháp nhân Kinh doanh) `[Tenant-wide]`

| Trường (`Field`) | Kiểu dữ liệu | Null | Mặc định | Ràng buộc | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `Id` | `uuid` | Không | `gen_random_uuid()` | `PK` | Mã định danh duy nhất của doanh nghiệp trên nền tảng |
| `Name` | `varchar(200)` | Không | - | - | Tên thương hiệu / pháp nhân sở hữu chuỗi lưu trú |
| `Code` | `varchar(50)` | Không | - | `UNIQUE` | Mã định danh nội bộ của doanh nghiệp |
| `Slug` | `varchar(200)` | Không | - | `UNIQUE` | Đường dẫn định danh thương hiệu trên cổng công khai |
| `Address` / `City` | `varchar(500)` / `varchar(100)` | Không | - | - | Địa chỉ trụ sở và tỉnh/thành phố chính |
| `PhoneNumber` / `Email` | `varchar(20)` / `varchar(200)` | Có | `null` | - | Thông tin liên hệ đại diện doanh nghiệp |
| `CheckInTime` / `CheckOutTime` | `time` | Không | `12:00` | Quyết định `D06` | Khung giờ nhận/trả phòng mặc định cấp chuỗi |
| `TaxRatePercent` / `ServiceFeeRatePercent` | `numeric(5,2)` | Không | `10.00` / `5.00` | `>= 0` | Tỷ lệ thuế GTGT và phí dịch vụ mặc định |
| `SubscriptionTier` | `enum` | Không | `Starter` | - | Cấp gói thuê bao hiện tại (`Starter`, `Pro`, `Enterprise`) |
| `Status` | `enum` | Không | `Active` | - | Trạng thái hoạt động (`PendingApproval`, `Active`, `Suspended`) |
| `CreatedAtUtc` / `UpdatedAtUtc` | `timestamptz` | Không | `now()` | `UTC` | Dấu thời gian khởi tạo và cập nhật bản ghi |

---

## 2. `Property` (Chi nhánh / Cơ sở Lưu trú Vật lý) `[Property-scoped]`

| Trường (`Field`) | Kiểu dữ liệu | Null | Mặc định | Ràng buộc | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `Id` | `uuid` | Không | `gen_random_uuid()` | `PK` | Mã định danh chi nhánh khách sạn |
| `TenantId` | `uuid` | Không | - | `FK -> Tenant` | Doanh nghiệp chủ quản của chi nhánh |
| `Name` | `varchar(200)` | Không | - | - | Tên hiển thị của chi nhánh (ví dụ: `Anantara Hoi An Resort`) |
| `Code` | `varchar(50)` | Không | - | `UNIQUE(TenantId, Code)` | Mã chi nhánh duy nhất trong phạm vi một doanh nghiệp |
| `Slug` | `varchar(200)` | Không | - | `UNIQUE` | Đường dẫn chi tiết chi nhánh trên cổng đặt phòng B2C |
| `Address` / `City` | `varchar(500)` / `varchar(100)` | Không | - | 34 tỉnh/thành 2 cấp | Địa chỉ chi tiết và tên tỉnh/thành phố trực thuộc Trung ương |
| `PropertyType` | `enum` | Không | `Hotel` | - | Loại hình lưu trú (`Hotel`, `Resort`, `Hostel`, `Villa`, `Homestay`...) |
| `StarRating` | `int` | Không | `0` | `0..5` | Xếp hạng sao của cơ sở |
| `CheckInTime` / `CheckOutTime` | `time` | Không | `12:00` | Quyết định `D06` | Giờ nhận phòng và trả phòng tiêu chuẩn của chi nhánh |
| `BufferMinutes` | `int` | Không | `30` | `>= 30` (`BR-TURN01`) | Khoảng đệm dọn phòng tối thiểu giữa 2 lượt khách (tối thiểu 30 phút) |
| `MaxHourlyHours` | `int` | Không | `12` | `1..24` (`D14`) | Thời lượng tối đa cho một đơn thuê phòng theo giờ tại chi nhánh |
| `AllowHourlyBooking` / `AllowOvernightBooking` / `AllowDailyBooking` | `boolean` | Không | `true` | - | Cờ cho phép các chế độ đặt phòng theo giờ, qua đêm, nhiều ngày |
| `Latitude` / `Longitude` | `double precision` | Có | `null` | Hệ tọa độ WGS84 | Tọa độ hiển thị ghim trên bản đồ Leaflet/OpenStreetMap |
| `TouristZoneSlug` / `TouristZoneName` | `varchar(150)` | Có | `null` | - | Khu vực du lịch trọng điểm phục vụ bộ lọc khám phá B2C |
| `IsPublished` | `boolean` | Không | `false` | - | Trạng thái xuất bản lên sàn tìm kiếm công khai B2C |
| `Status` | `enum` | Không | `Active` | - | Trạng thái vận hành của chi nhánh |

---

## 3. `User` & `SocialIdentity` (Định danh Người dùng & Xác thực Gói A) `[Platform / Protected Auth]`

| Trường trên `User` | Kiểu dữ liệu | Null | Mặc định | Ràng buộc | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `Id` | `uuid` | Không | `gen_random_uuid()` | `PK` | Mã định danh người dùng toàn hệ thống |
| `Username` | `varchar(100)` | Không | - | `UNIQUE` | Tên đăng nhập (hỗ trợ nhập vào ô `identifier` hợp nhất) |
| `Email` | `varchar(200)` | Không | - | `UNIQUE` | Địa chỉ email đăng nhập và nhận thông báo / hóa đơn |
| `PasswordHash` | `varchar(500)` | Không | - | `BCrypt` | Chuỗi băm mật khẩu |
| `PhoneNumber` | `varchar(20)` | Có | `null` | Chuẩn hóa E.164 | Số điện thoại đăng nhập / liên hệ (`PhoneNumberNormalizer`) |
| `PhoneVerifiedAtUtc` | `timestamptz` | Có | `null` | Firebase SMS OTP | Thời điểm xác thực số điện thoại thành công qua Firebase |
| `EmailVerifiedAtUtc` | `timestamptz` | Có | `null` | - | Thời điểm xác thực địa chỉ email |
| `FailedLoginCount` / `LockoutEndUtc` | `int` / `timestamptz` | Không / Có | `0` / `null` | `BR-SEC03` | Bộ đếm đăng nhập sai và thời hạn khóa tạm 15 phút sau 5 lần sai |
| `FullName` | `varchar(200)` | Không | - | `>= 2` ký tự | Họ tên hiển thị (cập nhật qua `PATCH /api/auth/me/display-name`) |
| `GlobalRole` | `enum` | Không | `Customer` | - | Vai trò gốc (`SuperAdmin = 1`, `Customer = 2`, `TenantStaff = 3`) |
| `CompanyName` / `CompanyTaxCode` / `CompanyAddress` | `varchar` | Có | `null` | - | Thông tin xuất hóa đơn VAT mặc định của khách hàng |

- **Thực thể liên kết `SocialIdentity`:** Lưu `(UserId, Provider, ProviderSubject, ProviderEmail, LastLoginAtUtc)` với chỉ mục duy nhất `UX_SocialIdentities_Provider_Subject` và `UX_SocialIdentities_User_Provider` phục vụ đăng nhập Google Identity Services (`POST /api/auth/google-login`).

---

## 4. `TenantStaff` & `SupportAccessGrant` (Nhân sự RBAC & Ủy quyền Hỗ trợ `D24`)

### 4.1. `TenantStaff`
- Khóa chính `Id`, khóa ngoại `TenantId` (`NOT NULL`), `PropertyId` (`NULL` = quyền toàn chuỗi doanh nghiệp; `NOT NULL` = quyền giới hạn tại 1 chi nhánh), `UserId`, `RoleId` (`FK -> AccessRole`), `StaffRole`, `IsActive`.
- Cặp chỉ mục duy nhất bộ phận (`uq_tenant_staff_tenant_wide` và `uq_tenant_staff_property_scoped`) ngăn gán trùng vai trò trong cùng phạm vi.

### 4.2. `SupportAccessGrant` (Zero-Trust `D24`)
| Trường (`Field`) | Kiểu dữ liệu | Null | Ràng buộc | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `uuid` | Không | `PK` | Mã đợt cấp quyền hỗ trợ kỹ thuật |
| `TenantId` | `uuid` | Không | `FK -> Tenant` | Doanh nghiệp chủ động cấp quyền |
| `GrantedByUserId` | `uuid` | Không | `Tenant Owner / Admin` | Người đại diện doanh nghiệp phê duyệt cấp quyền |
| `TargetSupportUserId` | `uuid` | Không | `Support Allowlist` | Kỹ thuật viên nền tảng được nhận quyền truy cập tạm thời |
| `Scope` | `varchar(30)` | Không | `READ_ONLY` / `DIAGNOSTIC` | Giới hạn chế độ thao tác được phép |
| `Reason` | `text` | Không | Bắt buộc nêu rõ lý do | Lý do nghiệp vụ yêu cầu hỗ trợ |
| `ExpiresAtUtc` / `RevokedAtUtc` | `timestamptz` | Không / Có | Tối đa `8 giờ` | Thời điểm hết hạn tự động hoặc bị thu hồi khẩn cấp |

---

## 5. `RoomType`, `RoomTypeRate`, `PropertySurchargePolicy` & `Room` `[Property-scoped]`

- **`RoomType`:** `Id`, `TenantId`, `PropertyId`, `Name`, `Code` (`UNIQUE(PropertyId, Code)`), `BasePrice`, `MaxOccupancy`, `BedType`, `SquareMeters`, `ImageUrl`.
- **`RoomTypeRate`:** Phiên bản giá theo khoảng ngày `[EffectiveFrom, EffectiveTo)` gồm `FirstHours` (mặc định 2h), `FirstHoursPrice`, `AdditionalHourPrice`, `NightlyPrice`, `Currency = 'VND'`, `CreatedByUserId`, `ChangeReason`, `IsActive`. Mọi biến động được ghi vào **`RoomTypeRateAudit`**.
- **`PropertySurchargePolicy`:** Cấu hình phụ thu nhận sớm / trả trễ theo chi nhánh (`SurchargeType`, `FromTime`, `ToTime`, `CalculationMethod`, `Percentage`, `FlatAmount`, `IsActive`).
- **`Room`:** Phòng vật lý thực tế gồm `Id`, `TenantId`, `PropertyId`, `RoomTypeId`, `RoomNumber` (`UNIQUE(PropertyId, RoomNumber)`), `Floor`, `Status` (`Clean`, `Dirty`, `Cleaning`, `Occupied`, `OutOfService`), `Notes`, `IsActive`.

---

## 6. `Reservation`, `Payment`, `Invoice` & `PrintTemplateConfig` `[Booking & Billing]`

### 6.1. `Reservation` (Đơn đặt phòng & Giữ chỗ 15 phút)
| Trường trọng tâm | Kiểu dữ liệu | Null | Ràng buộc | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `Id` / `TenantId` / `PropertyId` / `RoomId` | `uuid` | Không | `PK`, `FK` (`Restrict` xóa phòng) | Định danh đơn và phòng vật lý được phân bổ |
| `GuestUserId` | `uuid` | Có | `FK -> User` | Tài khoản khách đặt (rỗng nếu khách vãng lai OTP hoặc Walk-in) |
| `GuestName` / `GuestEmail` / `GuestPhone` | `varchar` | Không / Không / Có | - | Thông tin người nhận phòng thực tế (hỗ trợ cả chế độ đặt hộ) |
| `CheckInDate` / `CheckOutDate` | `date` | Không | `Asia/Ho_Chi_Minh` | Ngày lưu trú nghiệp vụ kết hợp khung giờ chuẩn UTC |
| `NumberOfGuests` / `TotalAmount` | `int` / `numeric(18,2)` | Không | `VND` | Số lượng khách và tổng giá trị đơn đã khóa theo báo giá |
| `Status` | `enum` | Không | `1..6` | `PendingPayment` (giữ chỗ **15 phút**), `Confirmed`, `CheckedIn`, `CheckedOut`, `Cancelled`, `NoShow` |
| `ConfirmationCode` | `varchar(20)` | Không | `IX_Reservations_ConfirmationCode` | Mã đặt phòng tra cứu nhanh (ví dụ `RES-R6NF7V`) |
| `BuyerCompanyName` / `BuyerTaxCode` / `BuyerAddress` / `BuyerEmail` | `varchar` | Có | - | Thông tin người mua phục vụ xuất hóa đơn thuế GTGT |
| `SmartLockPin` / `SmartLockStatus` / `SmartLockActivatedAtUtc` | `varchar` / `timestamptz` | Có | Mô phỏng phần mềm | Trạng thái và mã khóa phòng mô phỏng trong thời gian khách đang lưu trú |

### 6.2. `Payment` (Giao dịch thu tiền & Hoàn tiền `D23`)
- Gồm `Id`, `TenantId`, `PropertyId`, `ReservationId`, `Amount` (`VND`), `Method` (`VNPay = 1` Sandbox, `Cash = 2`, `BankTransfer = 3` VietQR/SePay, `CreditCard = 4`), `Status` (`Pending`, `Completed`, `Failed`, `Refunded`, `Expired`), `TransactionRef`, khóa chống trùng và thông tin phê duyệt hoàn tiền theo quy tắc `D23`.

### 6.3. `Invoice` & `InvoiceItem` (Hóa đơn Lưu trú PDF/QR)
| Trường trên `Invoice` | Kiểu dữ liệu | Null | Ý nghĩa nghiệp vụ (khớp `SDD-01`) |
| :--- | :--- | :---: | :--- |
| `Id` / `TenantId` / `ReservationId` | `uuid` | Không | Khóa chính và liên kết tới đơn đặt phòng gốc |
| `InvoiceNumber` / `IssuedAtUtc` | `varchar(50)` / `timestamptz` | Không | Số chứng từ hóa đơn (ví dụ `INV-20261211-RES-65KMN7`) và thời điểm phát hành |
| `PropertyName` / `PropertyAddress` / `PropertyTaxCode` | `varchar` | Không / Không / Có | Thông tin đơn vị bán hàng in trên PDF (nếu `PropertyTaxCode` rỗng, `ReportExportService` lấy fallback từ `PrintTemplateConfig.TaxNumber`) |
| `Subtotal` / `TaxAmount` / `ServiceFeeAmount` / `DiscountAmount` | `numeric(18,2)` | Không | Các thành phần tiền phòng, thuế GTGT, phí dịch vụ và chiết khấu |
| `GrandTotal` / `PaidAmount` / `Balance` | `numeric(18,2)` | Không | Tổng thanh toán cuối cùng (`GrandTotal`), số đã thu và dư nợ còn lại (`Balance`) |
| `Status` | `enum` | Không | Trạng thái hóa đơn (`Issued`, `Paid`, `Void`, `Refunded`) |

### 6.4. `PrintTemplateConfig` (Cấu hình Mẫu in, Tài khoản VietQR & `SepayApiKey` theo Chi nhánh)
| Trường (`Field`) | Kiểu dữ liệu | Null | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :--- |
| `Id` / `TenantId` / `PropertyId` | `uuid` | Không / Không / Có | Mẫu cấu hình chung của doanh nghiệp hoặc ghi đè riêng cho từng chi nhánh (`PropertyId`) |
| `HeaderCompanyName` / `HeaderAddress` / `TaxNumber` / `Hotline` | `varchar` | Không | Tên đơn vị, địa chỉ, **Mã số thuế (`TaxNumber`)** và đường dây nóng in trên hóa đơn A4 |
| `BankName` / `BankAccountNumber` / `BankAccountHolder` | `varchar` | Không | Ngân hàng và tài khoản thụ hưởng dùng để sinh mã **VietQR** |
| `ShowVietQrCode` / `DefaultPaperSize` | `boolean` / `varchar` | Không | Cờ bật in mã QR thanh toán/tra cứu và khổ giấy mặc định (`A4` / `K80`) |
| `SepayApiKey` | `varchar(256)` | Có | Khóa bí mật xác thực webhook đối soát tự động `POST /api/webhooks/sepay/{propertyId}` riêng cho từng chi nhánh |

---

## 7. Nhóm Thực thể Vận hành Mở rộng: Buồng phòng, Ca Thu ngân, CRM & SmartLock

### 7.1. `HousekeepingTask` `[Operations]`
- `Id`, `TenantId`, `RoomId` (`FK -> Room`), `AssignedToUserId` (`nullable FK -> User`), `Status` (`Pending`, `Claimed`, `InProgress`, `Completed`), `Priority`, `Notes`, `StartedAtUtc`, `CompletedAtUtc`, `CreatedAtUtc`, `UpdatedAtUtc`.

### 7.2. `CashierShift` (Ca Thu ngân Quầy) `[Property-scoped]`
| Trường (`Field`) | Kiểu dữ liệu | Null | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :--- |
| `Id` / `TenantId` / `PropertyId` | `uuid` | Không | Định danh ca trực thu ngân tại một chi nhánh cụ thể |
| `CashierUserId` / `CashierName` / `ShiftCode` | `uuid` / `varchar` | Không | Nhân viên đứng ca và mã ca trực |
| `OpenedAtUtc` / `ClosedAtUtc` | `timestamptz` | Không / Có | Thời điểm mở ca và đóng ca |
| `OpeningFloatVnd` / `ExpectedCashVnd` | `numeric(18,2)` | Không | Tiền mặt đầu ca và tổng tiền mặt lý thuyết phải có trong két |
| `ActualCountedCashVnd` / `VarianceVnd` | `numeric(18,2)` | Có | Tiền mặt kiểm đếm thực tế cuối ca và độ lệch thừa/thiếu |
| `CashRevenueVnd` / `TransferRevenueVnd` / `RefundPayoutVnd` | `numeric(18,2)` | Không | Tổng thu tiền mặt, thu chuyển khoản và chi hoàn tiền phát sinh trong ca |
| `Status` / `HandoverNotes` | `enum` / `text` | Không / Có | Trạng thái ca (`Open`, `Closed`) và ghi chú bàn giao ca |

### 7.3. `GuestProfile` (Hồ sơ Khách hàng CRM Chuỗi) `[Tenant-wide]`
| Trường (`Field`) | Kiểu dữ liệu | Null | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :--- |
| `Id` / `TenantId` | `uuid` | Không | Hồ sơ khách hàng dùng chung giữa các chi nhánh trong cùng một `Tenant` |
| `FullName` / `NormalizedPhone` / `NormalizedEmail` | `varchar` | Không / Có / Có | Họ tên và SĐT chuẩn hóa (chỉ mục duy nhất có điều kiện `WHERE NormalizedPhone IS NOT NULL`) |
| `IdNumber` / `IdType` / `Nationality` | `varchar` | Có | Số CCCD/Hộ chiếu (che hiển thị trên giao diện danh sách), loại giấy tờ và quốc tịch |
| `IsVip` / `IsBlacklisted` / `Notes` | `boolean` / `text` | Không / Không / Có | Cờ đánh dấu khách ưu tiên (`VIP`) hoặc cảnh báo từ chối phục vụ (`Blacklist`) |
| `TotalStays` / `TotalSpentVnd` / `LastStayAtUtc` | `int` / `numeric` / `timestamptz` | Không / Không / Có | Thống kê tích lũy số lần lưu trú và tổng chi tiêu (`VND`) |

### 7.4. `SmartLockDevice` & `SmartLockAccessLog` (Khóa phòng Thông minh Mô phỏng) `[Property-scoped]`
- **`SmartLockDevice`:** `Id`, `TenantId`, `PropertyId`, `RoomId` (`UNIQUE(PropertyId, RoomId)`), `DeviceCode` (`UNIQUE(PropertyId, DeviceCode)`), `DeviceName`, `Provider` (`MockVirtual` cho môi trường mô phỏng phần mềm đồ án; cấu trúc mở rộng sẵn cho `TTLock`, `Yale`, `GenericWebhook`), `BatteryPercent`, `IsOnline`, `FirmwareVersion`, `LastHeartbeatUtc`.
- **`SmartLockAccessLog`:** Nhật ký sự kiện khóa phòng gồm `Id`, `TenantId`, `PropertyId`, `RoomId`, `SmartLockDeviceId`, `ReservationId`, `Action` (`Issued`, `Regenerated`, `Revoked`, `DoorUnlocked`, `TestConnection`), **`MaskedPin`** (chỉ lưu chuỗi đã che như `******`, tuyệt đối không lưu PIN rõ), `ActorUserId`, `ActorName`, `Reason`, `CreatedAtUtc`.

### 7.5. `AuditLog` & `AiUsageLog` `[Governance & AI]`
- **`AuditLog`:** Bảng nhật ký kiểm toán bất biến (không có `UpdatedAtUtc`), lưu `TenantId` (`Guid.Empty` cho thao tác cấp Platform), `PropertyId`, `UserId`, `Action`, `EntityName`, `EntityId`, `OldValues` (`jsonb`), `NewValues` (`jsonb`), `IpAddress`, `CreatedAtUtc`.
- **`AiUsageLog`:** Lưu vết sử dụng AI theo doanh nghiệp gồm `Feature`, `Prompt`, `Response`, `ModelUsed` (**`gemini-3.5-flash-lite`** hoặc **`rule-fallback`**), `InputTokens`, `OutputTokens`, `DurationMs`, `IsSuccess`, `CreatedAtUtc`.

---

*Tài liệu này đồng bộ trực tiếp với lược đồ cơ sở dữ liệu PostgreSQL 17 tại [`../sdd/01-erd.md`](../sdd/01-erd.md), phục vụ Tiêu chí Rubric `TC2.1` Mức 5.*
