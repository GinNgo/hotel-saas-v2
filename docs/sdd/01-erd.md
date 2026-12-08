# 📊 Entity Relationship Diagram (ERD)

> **Tài liệu:** SDD-01 | **Phiên bản:** 2.1 (Week 9 Baseline Sync) | **Cập nhật:** 2026-12-05
> **Git Baseline:** `develop @ f3ecf12` (PostgreSQL 17 + EF Core / .NET 10)
> **Trạng thái kiểm kê thực tế:**
> - **Đã triển khai trên `develop @ f3ecf12`:** **34** Domain Entities (`backend/src/HotelSaas.Domain/Entities/*.cs`, `34` `DbSet<T>` trong `ApplicationDbContext.cs`), **16** EF Core `IEntityTypeConfiguration<T>` classes, **16** EF Core Migrations (`20261006000000_InitialBaseline` → `20261128191212_AddUserLockoutFields`).
> - **Nền tảng Tuần 9 (`[Week 9 Step 0 Foundation]` — nhánh `chore/week9-foundation-db`):** **+4** Domain Entities (`GuestProfile`, `CashierShift`, `SmartLockDevice`, `SmartLockAccessLog`) + **+1** EF Migration (`AddGuestProfileCashierShiftAndSmartLock`).
> - **Tổng cộng sau khi hợp nhất Bước 0 Tuần 9:** **38** Domain Entities, **20** EF Core Configurations, **17** EF Core Migrations.
> **Rubric mapping:** TC2.1 Mức 5 (≥4 loại sơ đồ — ERD là loại thứ 1)

> **Ghi chú đối soát tên cột `SepayApiKey`:** Trong kế hoạch Tuần 9 có gọi gọn là `Property.SepayApiKey`; trên schema PostgreSQL thực tế (migration `20261123120000_AddPerPropertySepayApiKey`), cột `SepayApiKey` (`varchar(256) NULL`) được đặt trên bảng `PrintTemplateConfigs` (`PrintTemplateConfig.SepayApiKey`, gắn `TenantId` + `PropertyId` tùy chọn) để mỗi chi nhánh cấu hình khóa xác thực webhook SePay VietQR (`POST /api/webhooks/sepay/{propertyId}`) chung với thông tin tài khoản ngân hàng in mã QR.

---

## 1. Bảng Kiểm Kê Đầy Đủ 38 Domain Entities (34 Implemented + 4 Week 9 Step 0 Foundation)

| # | Entity | Phân hệ | Trạng thái | Kế thừa / Scoping | Global Query Filter |
|:---:|---|---|---|---|---|
| 1 | `User` | Identity & Auth | `[Implemented]` | `BaseEntity` | Global (Auth) |
| 2 | `RefreshToken` | Identity & Auth | `[Implemented]` | `BaseEntity` | Global (by `UserId`) |
| 3 | `SocialIdentity` | Identity & Auth | `[Implemented]` | `BaseEntity` | Global (by `UserId`) |
| 4 | `Tenant` | Tenant & Branch | `[Implemented]` | `BaseEntity` | Global |
| 5 | `Property` | Tenant & Branch | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 6 | `TenantStaff` | RBAC & Staff | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped (`PropertyId` nullable) |
| 7 | `AccessRole` | RBAC & Staff | `[Implemented]` | `BaseEntity` | Global / System + Tenant custom |
| 8 | `PermissionFunction` | RBAC & Staff | `[Implemented]` | `BaseEntity` | Global catalog |
| 9 | `RolePermission` | RBAC & Staff | `[Implemented]` | `BaseEntity` | Global (via `RoleId`) |
| 10 | `SupportAccessGrant` | Platform Support | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 11 | `SupportAuditLog` | Platform Support | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 12 | `RoomType` | Catalog & Pricing | `[Implemented]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 13 | `RoomTypeRate` | Catalog & Pricing | `[Implemented]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 14 | `RoomTypeRateAudit` | Catalog & Pricing | `[Implemented]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 15 | `PropertySurchargePolicy` | Catalog & Pricing | `[Implemented]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 16 | `Room` | Catalog & Pricing | `[Implemented]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 17 | `Reservation` | Booking & Billing | `[Implemented]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 18 | `Payment` | Booking & Billing | `[Implemented]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 19 | `Invoice` | Booking & Billing | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped (linked `Reservation`) |
| 20 | `InvoiceItem` | Booking & Billing | `[Implemented]` | `BaseEntity` | Via `Invoice` FK |
| 21 | `PrintTemplateConfig` | Booking & Billing | `[Implemented]` | `BaseEntity` | Filtered by `TenantId` / `PropertyId` |
| 22 | `Promotion` | Marketing & Loyalty | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 23 | `GuestLoyaltyMembership` | Marketing & Loyalty | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 24 | `LoyaltyPointTransaction` | Marketing & Loyalty | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 25 | `GuestReview` | Marketing & Loyalty | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 26 | `HousekeepingTask` | Operations | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped (via `Room`) |
| 27 | `Notification` | Operations | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 28 | `AuditLog` | Governance & AI | `[Implemented]` | `ITenantScopedEntity` (immutable, no `UpdatedAtUtc`) | Tenant-scoped (`PropertyId` nullable) |
| 29 | `AiUsageLog` | Governance & AI | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 30 | `SubscriptionPlan` | SaaS Platform | `[Implemented]` | `BaseEntity` | Global catalog |
| 31 | `Subscription` | SaaS Platform | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 32 | `SubscriptionPayment` | SaaS Platform | `[Implemented]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 33 | `TenantContract` | SaaS Platform | `[Implemented]` | `BaseEntity` | Filtered by `TenantId` |
| 34 | `SystemBanner` | SaaS Platform | `[Implemented]` | `BaseEntity` | Global platform |
| 35 | `GuestProfile` | CRM (Week 9) | `[Week 9 Step 0 Foundation]` | `BaseEntity`, `ITenantScopedEntity` | Tenant-scoped |
| 36 | `CashierShift` | Quầy thu ngân (Week 9) | `[Week 9 Step 0 Foundation]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 37 | `SmartLockDevice` | IoT SmartLock (Week 9) | `[Week 9 Step 0 Foundation]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |
| 38 | `SmartLockAccessLog` | IoT SmartLock (Week 9) | `[Week 9 Step 0 Foundation]` | `BaseEntity`, `IPropertyScopedEntity` | Tenant + Property fail-closed |

> Lưu ý: `IPropertyScopedEntity` kế thừa `ITenantScopedEntity` (`Guid TenantId` + `Guid PropertyId`). `BaseEntity` cung cấp `Id` (`Guid`), `CreatedAtUtc` (`DateTime`), `UpdatedAtUtc` (`DateTime`).

---

## 2. ERD Tổng Quan Hệ Thống (38 Entities)

```mermaid
erDiagram
    Tenant ||--o{ Property : "owns"
    Tenant ||--o{ TenantStaff : "employs"
    Tenant ||--o{ AccessRole : "defines custom"
    Tenant ||--o{ SupportAccessGrant : "grants"
    Tenant ||--o{ Subscription : "subscribes"
    Tenant ||--o{ TenantContract : "signs"
    Tenant ||--o{ PrintTemplateConfig : "configures"
    Tenant ||--o{ Promotion : "offers"
    Tenant ||--o{ GuestLoyaltyMembership : "enrolls"
    Tenant ||--o{ AuditLog : "audits"
    Tenant ||--o{ AiUsageLog : "tracks"
    Tenant ||--o{ GuestProfile : "maintains W9"

    Subscription ||--o{ SubscriptionPayment : "paid via"
    SupportAccessGrant ||--o{ SupportAuditLog : "records"

    User ||--o{ RefreshToken : "authenticates"
    User ||--o{ SocialIdentity : "links OAuth"
    User ||--o{ TenantStaff : "works as"
    User ||--o{ Reservation : "books as guest"
    User ||--o{ GuestLoyaltyMembership : "holds"
    User ||--o{ GuestReview : "writes"
    User ||--o{ HousekeepingTask : "assigned to"
    User ||--o{ Notification : "receives"
    User ||--o{ AiUsageLog : "triggers"

    AccessRole ||--o{ RolePermission : "has"
    PermissionFunction ||--o{ RolePermission : "grants"
    AccessRole ||--o{ TenantStaff : "assigned to"

    Property ||--o{ TenantStaff : "branch scope"
    Property ||--o{ PrintTemplateConfig : "branch template and SepayApiKey"
    Property ||--o{ PropertySurchargePolicy : "defines surcharges"
    Property ||--o{ RoomType : "defines"
    Property ||--o{ Room : "contains"
    Property ||--o{ Reservation : "hosts"
    Property ||--o{ Payment : "collects"
    Property ||--o{ CashierShift : "opens W9"
    Property ||--o{ SmartLockDevice : "installs W9"
    Property ||--o{ SmartLockAccessLog : "logs W9"

    RoomType ||--o{ Room : "categorizes"
    RoomType ||--o{ RoomTypeRate : "prices"
    RoomType ||--o{ RoomTypeRateAudit : "audits price"
    RoomTypeRate ||--o{ RoomTypeRateAudit : "version ref"

    Room ||--o{ Reservation : "booked for"
    Room ||--o{ HousekeepingTask : "cleaned by"
    Room ||--o| SmartLockDevice : "equipped with W9"
    Room ||--o{ SmartLockAccessLog : "access history W9"
    SmartLockDevice ||--o{ SmartLockAccessLog : "emits W9"

    Reservation ||--o{ Payment : "paid via"
    Reservation ||--o{ Invoice : "invoiced by"
    Reservation ||--o{ GuestReview : "reviewed"
    Reservation ||--o{ LoyaltyPointTransaction : "earns or redeems"
    Reservation ||--o{ SmartLockAccessLog : "PIN events W9"

    Invoice ||--o{ InvoiceItem : "contains"
    Invoice ||--o{ LoyaltyPointTransaction : "references"
    GuestLoyaltyMembership ||--o{ LoyaltyPointTransaction : "ledger"
```

*(Các thực thể danh mục cấp nền tảng không có khóa ngoại trực tiếp: `SubscriptionPlan`, `SystemBanner`.)*

---

## 3. ERD Module: Identity, Tenant, Branch, RBAC & Support Grants (11 Entities)

```mermaid
erDiagram
    User {
        uuid Id PK
        string Username UK
        string Email UK
        string PasswordHash
        int FailedLoginCount "BR-SEC03 lockout counter"
        datetime LockoutEndUtc "nullable - BR-SEC03 lock deadline"
        string FullName
        string PhoneNumber "nullable"
        datetime PhoneVerifiedAtUtc "nullable - Firebase Phone OTP"
        string AvatarUrl "nullable"
        datetime EmailVerifiedAtUtc "nullable"
        enum GlobalRole "SuperAdmin or Customer or TenantStaff"
        bool IsActive
        uuid TenantId FK "nullable"
        string CompanyName "nullable - VAT buyer profile"
        string CompanyTaxCode "nullable"
        string CompanyAddress "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    RefreshToken {
        uuid Id PK
        uuid UserId FK
        string Token UK
        datetime ExpiresAtUtc
        datetime RevokedAtUtc "nullable"
        string ReplacedByToken "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SocialIdentity {
        uuid Id PK
        uuid UserId FK
        string Provider "Google etc."
        string ProviderSubject "UK with Provider"
        string ProviderEmail
        string AvatarUrl "nullable"
        datetime LastLoginAtUtc
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Tenant {
        uuid Id PK
        string Name
        string Code UK
        string Slug UK
        string Description "nullable"
        string Address
        string City
        string PhoneNumber "nullable"
        string Email "nullable"
        string LogoUrl "nullable"
        enum PropertyType
        int StarRating
        time CheckInTime
        time CheckOutTime
        string CancellationPolicy "nullable"
        string ChildrenPolicy "nullable"
        string PetPolicy "nullable"
        string HouseRules "nullable"
        decimal TaxRatePercent
        decimal ServiceFeeRatePercent
        double Latitude "nullable"
        double Longitude "nullable"
        enum SubscriptionTier
        enum Status
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Property {
        uuid Id PK
        uuid TenantId FK
        string Name
        string Code "UK per Tenant"
        string Slug UK
        string Description "nullable"
        string Address
        string City
        string PhoneNumber "nullable"
        string Email "nullable"
        enum PropertyType
        int StarRating
        time CheckInTime
        time CheckOutTime
        int BufferMinutes
        int MaxHourlyHours
        decimal TaxRatePercent
        decimal ServiceFeeRatePercent
        double Latitude "nullable"
        double Longitude "nullable"
        string TouristZoneSlug "nullable"
        string TouristZoneName "nullable"
        string NearbyLandmarksJson "nullable"
        bool AllowHourlyBooking
        bool AllowOvernightBooking
        bool AllowDailyBooking
        bool IsPublished
        enum Status
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    TenantStaff {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK "nullable - null means tenant-wide"
        uuid UserId FK
        uuid RoleId FK
        enum StaffRole
        bool IsActive
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    AccessRole {
        uuid Id PK
        string Code
        string Name
        string Description "nullable"
        bool IsSystemRole
        uuid TenantId FK "nullable - null means system role"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    PermissionFunction {
        uuid Id PK
        string Code UK
        string Name
        string ModuleCode
        int SupportedActionMask
        bool IsActive
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    RolePermission {
        uuid Id PK
        uuid RoleId FK
        uuid FunctionId FK
        int ActionMask "bitmask Read=1 Create=2 Update=4 Delete=8 Approve=16 Export=32 Manage=64"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SupportAccessGrant {
        uuid Id PK
        uuid TenantId FK
        uuid GrantedByUserId "Tenant Owner or Admin"
        uuid TargetSupportUserId "Allowlisted Platform Support"
        string Scope "READ_ONLY or DIAGNOSTIC"
        string Reason
        datetime ExpiresAtUtc
        datetime RevokedAtUtc "nullable"
        uuid RevokedByUserId "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SupportAuditLog {
        uuid Id PK
        uuid TenantId FK
        uuid SupportAccessGrantId FK
        uuid ActorUserId
        string Action
        string ResourcePath
        string DetailsJson "nullable"
        string IpAddress "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Tenant ||--o{ Property : "owns"
    Tenant ||--o{ TenantStaff : "employs"
    Tenant ||--o{ AccessRole : "custom roles"
    Tenant ||--o{ SupportAccessGrant : "authorizes"
    SupportAccessGrant ||--o{ SupportAuditLog : "logs"
    Property ||--o{ TenantStaff : "branch membership"
    User ||--o{ TenantStaff : "memberships"
    User ||--o{ RefreshToken : "sessions"
    User ||--o{ SocialIdentity : "linked providers"
    AccessRole ||--o{ RolePermission : "permissions"
    PermissionFunction ||--o{ RolePermission : "function ref"
    AccessRole ||--o{ TenantStaff : "role ref"
```

---

## 4. ERD Module: Catalog, Pricing, Booking, Payment & Invoicing (10 Entities)

```mermaid
erDiagram
    RoomType {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK
        string Name
        string Code "UK per Property"
        string Description "nullable"
        decimal BasePrice
        int MaxOccupancy
        string BedType "nullable"
        decimal SquareMeters "nullable"
        string ImageUrl "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    RoomTypeRate {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK
        uuid RoomTypeId FK
        int FirstHours
        decimal FirstHoursPrice
        decimal AdditionalHourPrice
        decimal NightlyPrice
        string Currency
        date EffectiveFrom
        date EffectiveTo
        uuid CreatedByUserId
        string ChangeReason "nullable"
        bool IsActive
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    RoomTypeRateAudit {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK
        uuid RoomTypeId FK
        uuid RateId FK "nullable"
        date OldEffectiveFrom "nullable"
        date OldEffectiveTo "nullable"
        decimal OldNightlyPrice "nullable"
        date NewEffectiveFrom
        date NewEffectiveTo
        decimal NewNightlyPrice
        string ActionType
        uuid ChangedByUserId
        datetime ChangedAtUtc
        string ChangeReason "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    PropertySurchargePolicy {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK
        enum SurchargeType
        time FromTime
        time ToTime
        enum CalculationMethod
        decimal Percentage "nullable"
        decimal FlatAmount "nullable"
        bool IsActive
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Room {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK
        uuid RoomTypeId FK
        string RoomNumber "UK per Property"
        int Floor
        enum Status "Clean Dirty Cleaning Occupied OutOfService"
        string Notes "nullable"
        bool IsActive
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Reservation {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK
        uuid RoomId FK
        uuid GuestUserId FK "nullable"
        string GuestName
        string GuestEmail
        string GuestPhone "nullable"
        date CheckInDate
        date CheckOutDate
        int NumberOfGuests
        decimal TotalAmount
        enum PaymentMethodPreference
        enum Status
        string Notes "nullable"
        string ConfirmationCode "indexed lookup code"
        datetime CancelledAtUtc "nullable"
        string CancellationReason "nullable"
        int PointsRedeemed
        decimal PointsDiscountAmount
        int PointsEarned
        int PointsRefunded
        string BuyerCompanyName "nullable"
        string BuyerTaxCode "nullable"
        string BuyerAddress "nullable"
        string BuyerEmail "nullable"
        string SmartLockPin "nullable"
        string SmartLockStatus "nullable"
        datetime SmartLockActivatedAtUtc "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Payment {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK
        uuid ReservationId FK
        decimal Amount
        enum Method
        enum Status
        string TransactionRef "nullable"
        datetime PaidAtUtc "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Invoice {
        uuid Id PK
        uuid TenantId FK
        uuid ReservationId FK
        string InvoiceNumber
        datetime IssuedAtUtc
        string GuestName
        string GuestIdNumber "nullable"
        string GuestPhone "nullable"
        string GuestEmail "nullable"
        string PropertyName
        string PropertyAddress
        string PropertyPhone "nullable"
        string PropertyTaxCode "nullable"
        decimal Subtotal
        decimal TaxRate
        decimal TaxAmount
        decimal ServiceFeeRate
        decimal ServiceFeeAmount
        decimal DiscountAmount
        decimal GrandTotal
        decimal PaidAmount
        decimal Balance
        string Notes "nullable"
        enum Status
        int PointsRedeemed
        decimal PointsDiscountAmount
        int PointsEarned
        int PointsRefunded
        string BuyerCompanyName "nullable"
        string BuyerTaxCode "nullable"
        string BuyerAddress "nullable"
        string BuyerEmail "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    InvoiceItem {
        uuid Id PK
        uuid InvoiceId FK
        string ItemCode
        string Description
        int Quantity
        decimal UnitPrice
        decimal Amount
        int SortOrder
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    PrintTemplateConfig {
        uuid Id PK
        uuid TenantId FK
        uuid PropertyId FK "nullable - branch override"
        string HeaderCompanyName
        string HeaderAddress
        string TaxNumber
        string Hotline
        string LogoUrl "nullable"
        string BankName
        string BankAccountNumber
        string BankAccountHolder
        string FooterNote
        string CheckInPolicyText
        bool ShowVietQrCode
        string DefaultPaperSize
        string SepayApiKey "nullable - per-property SePay webhook key"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    RoomType ||--o{ Room : "categorizes"
    RoomType ||--o{ RoomTypeRate : "rate versions"
    RoomType ||--o{ RoomTypeRateAudit : "rate audit"
    RoomTypeRate ||--o{ RoomTypeRateAudit : "origin rate"
    Room ||--o{ Reservation : "booked"
    Reservation ||--o{ Payment : "paid via"
    Reservation ||--o{ Invoice : "invoiced"
    Invoice ||--o{ InvoiceItem : "line items"
```

---

## 5. ERD Module: Marketing, Loyalty, Operations, Governance & SaaS Platform (13 Entities)

```mermaid
erDiagram
    Promotion {
        uuid Id PK
        uuid TenantId FK
        string Code
        string Name
        string Description "nullable"
        enum Type
        decimal Value
        int MinNights
        int MaxUsage "nullable"
        int CurrentUsage
        datetime StartsAtUtc
        datetime EndsAtUtc
        bool IsActive
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    GuestLoyaltyMembership {
        uuid Id PK
        uuid UserId FK
        uuid TenantId FK
        uuid EnrolledPropertyId FK
        string MemberCode UK
        enum Tier
        int PointsBalance
        int LifetimePoints
        int CompletedStaysCount
        uint Version "PostgreSQL xmin concurrency"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    LoyaltyPointTransaction {
        uuid Id PK
        uuid MembershipId FK
        uuid TenantId FK
        uuid PropertyId FK "nullable"
        uuid ReservationId FK "nullable"
        uuid InvoiceId FK "nullable"
        enum TransactionType
        int PointsDelta
        int BalanceAfter
        string Description
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    GuestReview {
        uuid Id PK
        uuid TenantId FK
        uuid ReservationId FK
        uuid UserId FK
        int OverallRating
        int CleanlinessRating "nullable"
        int LocationRating "nullable"
        int ServiceRating "nullable"
        int ValueRating "nullable"
        string Comment "nullable"
        string OwnerReply "nullable"
        datetime RepliedAtUtc "nullable"
        bool IsPublished
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    HousekeepingTask {
        uuid Id PK
        uuid TenantId FK
        uuid RoomId FK
        uuid AssignedToUserId FK "nullable"
        enum Status
        enum Priority
        string Notes "nullable"
        datetime StartedAtUtc "nullable"
        datetime CompletedAtUtc "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Notification {
        uuid Id PK
        uuid TenantId FK
        uuid UserId FK
        enum Type
        string Title
        string Message
        bool IsRead
        datetime ReadAtUtc "nullable"
        string Data "nullable JSON"
        uuid RelatedEntityId "nullable"
        string RelatedEntityType "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    AuditLog {
        uuid Id PK
        uuid TenantId FK "Guid.Empty for platform scope"
        uuid PropertyId FK "nullable"
        uuid UserId FK "nullable"
        string Action "Create Update Delete ApproveRefund LoginFailed etc."
        string EntityName
        uuid EntityId
        jsonb OldValues "nullable"
        jsonb NewValues "nullable"
        string IpAddress "nullable"
        datetime CreatedAtUtc
    }

    AiUsageLog {
        uuid Id PK
        uuid TenantId FK
        uuid UserId FK "nullable"
        string Feature
        string Prompt
        string Response
        string ModelUsed "gemini-2.5-flash or rule-fallback"
        int InputTokens
        int OutputTokens
        int DurationMs
        bool IsSuccess
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SubscriptionPlan {
        uuid Id PK
        string Code
        string Name
        decimal MonthlyPrice
        decimal YearlyPrice
        string Description "nullable"
        int MaxRooms
        int MaxProperties
        int MaxStaff
        string FeaturesJson "nullable"
        bool IsPopular
        int SortOrder
        bool HasVnPay
        bool HasAdvancedReports
        bool IsActive
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    Subscription {
        uuid Id PK
        uuid TenantId FK
        enum Tier
        enum BillingCycle
        enum Status
        decimal PricePerCycle
        string Currency
        datetime TrialEndsAtUtc "nullable"
        datetime CurrentPeriodStartUtc
        datetime CurrentPeriodEndUtc
        bool AutoRenew
        datetime CancelledAtUtc "nullable"
        string CancelReason "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SubscriptionPayment {
        uuid Id PK
        uuid TenantId FK
        uuid SubscriptionId FK
        decimal Amount
        enum Method
        enum Status
        string TransactionRef "nullable"
        string InvoiceNumber "nullable"
        datetime PaidAtUtc "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    TenantContract {
        uuid Id PK
        uuid TenantId FK
        string ContractNumber
        string PlanCode
        string PlanName
        string ContractType
        string RepresentativeName
        string RepresentativeEmail
        string RepresentativePhone
        date StartDate
        date EndDate
        enum BillingCycle
        decimal ContractValue
        enum Status
        datetime SignedAtUtc "nullable"
        string DigitalSignatureHash "nullable"
        string TermsAndConditions "nullable"
        string Notes "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SystemBanner {
        uuid Id PK
        string Title
        string ImageUrl
        string TargetUrl "nullable"
        string TargetPlanCode "nullable"
        datetime ValidFromUtc "nullable"
        datetime ValidToUtc "nullable"
        bool IsActive
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    GuestLoyaltyMembership ||--o{ LoyaltyPointTransaction : "ledger"
    Subscription ||--o{ SubscriptionPayment : "paid via"
```

---

## 6. ERD Module: `[Week 9 Step 0 Foundation]` — CRM, Quầy Ca Thu Ngân & SmartLock (4 Entities)

> **Trạng thái:** `[Week 9 Step 0 Foundation]` — thiết kế & tạo mới qua 1 EF Migration duy nhất `AddGuestProfileCashierShiftAndSmartLock` trên nhánh nền tảng `chore/week9-foundation-db` (chưa có trên `develop @ f3ecf12` trước khi hợp nhất Bước 0). Các Controller nghiệp vụ tương ứng (`CashierShiftsController`, `SmartLocksController`) thuộc `[Planned - Week 9 Step 1]` (xem `SDD-06`).

```mermaid
erDiagram
    GuestProfile {
        uuid Id PK
        uuid TenantId FK "ITenantScopedEntity"
        string FullName
        string NormalizedPhone "nullable - filtered UK with TenantId"
        string NormalizedEmail "nullable"
        string IdNumber "nullable - CCCD or Passport"
        string IdType "nullable"
        string Nationality "nullable"
        date DateOfBirth "nullable"
        bool IsVip
        bool IsBlacklisted
        string Notes "nullable"
        int TotalStays
        decimal TotalSpentVnd
        datetime LastStayAtUtc "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    CashierShift {
        uuid Id PK
        uuid TenantId FK "IPropertyScopedEntity"
        uuid PropertyId FK
        uuid CashierUserId
        string CashierName
        string ShiftCode
        datetime OpenedAtUtc
        datetime ClosedAtUtc "nullable"
        decimal OpeningFloatVnd
        decimal ExpectedCashVnd
        decimal ActualCountedCashVnd "nullable"
        decimal VarianceVnd "nullable"
        decimal CashRevenueVnd
        decimal TransferRevenueVnd
        decimal RefundPayoutVnd
        enum Status "Open or Closed"
        string HandoverNotes "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SmartLockDevice {
        uuid Id PK
        uuid TenantId FK "IPropertyScopedEntity"
        uuid PropertyId FK
        uuid RoomId FK "UK per Property"
        string DeviceCode "UK per Property"
        string DeviceName
        enum Provider "MockVirtual TTLock Yale GenericWebhook"
        int BatteryPercent
        bool IsOnline
        string FirmwareVersion "nullable"
        datetime LastHeartbeatUtc "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SmartLockAccessLog {
        uuid Id PK
        uuid TenantId FK "IPropertyScopedEntity"
        uuid PropertyId FK
        uuid RoomId FK
        uuid SmartLockDeviceId FK "nullable"
        uuid ReservationId FK "nullable"
        enum Action "Issued Regenerated Revoked DoorUnlocked TestConnection"
        string MaskedPin "masked only - NEVER plaintext PIN"
        uuid ActorUserId "nullable"
        string ActorName
        string Reason "nullable"
        datetime CreatedAtUtc
        datetime UpdatedAtUtc
    }

    SmartLockDevice ||--o{ SmartLockAccessLog : "audit events"
```

---

## 7. Danh Sách EF Core Migrations (16 Implemented + 1 Week 9 Step 0 Foundation)

| # | Tên Migration (`backend/src/HotelSaas.Infrastructure/Migrations/`) | Trạng thái | Tóm tắt thay đổi |
|:---:|---|---|---|
| 1 | `20261006000000_InitialBaseline.cs` | `[Implemented]` | Lược đồ khởi tạo hệ thống |
| 2 | `20261006105053_P1B01B_MultiProperty_Foundation.cs` | `[Implemented]` | Đa chi nhánh (`Property`, `IPropertyScopedEntity`) |
| 3 | `20261008000000_P2B02_Rates_Policies_Quote.cs` | `[Implemented]` | `RoomTypeRate`, `RoomTypeRateAudit`, `PropertySurchargePolicy` |
| 4 | `20261014200209_P3_TouristZones_Landmarks.cs` | `[Implemented]` | Khu du lịch & địa danh gần cơ sở trên `Property` |
| 5 | `20261014221324_P4_Loyalty_And_Invoice_Vat.cs` | `[Implemented]` | `GuestLoyaltyMembership`, `LoyaltyPointTransaction`, trường VAT trên `Invoice` / `Reservation` / `User` |
| 6 | `20261017104348_P5_TenantContracts_And_PrintTemplateConfigs.cs` | `[Implemented]` | `TenantContract`, `PrintTemplateConfig` |
| 7 | `20261017144540_P6_SocialAuth_And_SmartLock.cs` | `[Implemented]` | `SocialIdentity` và 3 cột `SmartLock*` trên `Reservation` |
| 8 | `20261029030000_P7_AuditLogs.cs` | `[Implemented]` | Bảng `AuditLogs` bất biến + composite indexes |
| 9 | `20261108175101_AddPhoneVerifiedAtUtc.cs` | `[Implemented]` | `User.PhoneVerifiedAtUtc` (Firebase Phone OTP) |
| 10 | `20261109120000_AddPaymentMethodPreferenceToReservation.cs` | `[Implemented]` | `Reservation.PaymentMethodPreference` |
| 11 | `20261111163000_AutoVerifyPersonnelTestAccounts.cs` | `[Implemented]` | Chuẩn hóa xác thực tài khoản nhân sự kiểm thử |
| 12 | `20261113030000_FixReservationRoomDeleteBehaviorRestrict.cs` | `[Implemented]` | `DeleteBehavior.Restrict` cho `Reservation -> Room` |
| 13 | `20261119090000_AddSupportGrantsAndIndexes.cs` | `[Implemented]` | `SupportAccessGrant`, `SupportAuditLog` + indexes |
| 14 | `20261123000000_AllowPlatformScopeAuditLogs.cs` | `[Implemented]` | Hỗ trợ `AuditLog` phạm vi Platform (`SuperAdmin`) |
| 15 | `20261123120000_AddPerPropertySepayApiKey.cs` | `[Implemented]` | `PrintTemplateConfigs.SepayApiKey` (`varchar(256) NULL`) |
| 16 | `20261128191212_AddUserLockoutFields.cs` | `[Implemented]` | `Users.FailedLoginCount` & `Users.LockoutEndUtc` (`BR-SEC03`) |
| 17 | `*_AddGuestProfileCashierShiftAndSmartLock.cs` | `[Week 9 Step 0 Foundation]` | 4 bảng `GuestProfiles`, `CashierShifts`, `SmartLockDevices`, `SmartLockAccessLogs` |

---

## 8. Chiến Lược Index (Đối Soát `Persistence/Configurations/*.cs`)

### 8.1. Indexes Đã Triển Khai (`[Implemented]`)

| Table / Entity | Index Name | Columns | Type | Mục đích |
|---|---|---|---|---|
| `User` | `UX_User_Email` | `Email` | Unique | Đăng nhập & chống trùng email |
| `User` | `UX_User_Username` | `Username` | Unique | Chống trùng username |
| `SocialIdentity` | `UX_SocialIdentities_Provider_Subject` | `Provider, ProviderSubject` | Unique | Liên kết OAuth/GSI duy nhất |
| `SocialIdentity` | `UX_SocialIdentities_User_Provider` | `UserId, Provider` | Unique | Mỗi user tối đa 1 liên kết / provider |
| `Property` | `UX_Property_TenantId_Code` | `TenantId, Code` | Unique | Mã chi nhánh duy nhất trong Tenant |
| `Property` | `UX_Property_Slug` | `Slug` | Unique | Tra cứu URL B2C public |
| `TenantStaff` | `uq_tenant_staff_tenant_wide` | `TenantId, UserId` (`WHERE "PropertyId" IS NULL`) | Partial Unique | Tối đa 1 vai trò Tenant-wide / doanh nghiệp |
| `TenantStaff` | `uq_tenant_staff_property_scoped` | `TenantId, UserId, PropertyId` (`WHERE "PropertyId" IS NOT NULL`) | Partial Unique | Tối đa 1 vai trò / chi nhánh |
| `RoomType` | `UX_RoomType_PropertyId_Code` | `PropertyId, Code` | Unique | Mã hạng phòng duy nhất tại chi nhánh |
| `Room` | `UX_Room_PropertyId_RoomNumber` | `PropertyId, RoomNumber` | Unique | Số phòng duy nhất tại chi nhánh |
| `RoomTypeRate` | `IX_RoomTypeRates_Property_RoomType_Active` | `PropertyId, RoomTypeId, IsActive` | Composite | Tra cứu bảng giá đang hiệu lực |
| `RoomTypeRateAudit` | `IX_RoomTypeRateAudits_Property_RoomType_ChangedAt` | `PropertyId, RoomTypeId, ChangedAtUtc` | Composite | Lịch sử thay đổi giá |
| `PropertySurchargePolicy` | `IX_PropertySurchargePolicies_Property_Type_Active` | `PropertyId, SurchargeType, IsActive` | Composite | Tính phụ thu check-in sớm / out muộn |
| `Reservation` | `IX_Reservations_ConfirmationCode` | `ConfirmationCode` | B-tree | Tra cứu nhanh mã đặt phòng |
| `GuestLoyaltyMembership` | `UX_GuestLoyaltyMemberships_Tenant_User` | `TenantId, UserId` | Unique | 1 thẻ thành viên / chuỗi |
| `GuestLoyaltyMembership` | `UX_GuestLoyaltyMemberships_MemberCode` | `MemberCode` | Unique | Tra cứu mã thẻ thành viên |
| `LoyaltyPointTransaction` | `IX_LoyaltyPointTransactions_Membership_CreatedAt` | `MembershipId, CreatedAtUtc` | Composite | Sổ cái điểm theo thời gian |
| `LoyaltyPointTransaction` | `IX_LoyaltyPointTransactions_ReservationId` | `ReservationId` | B-tree | Đối soát điểm theo booking |
| `SupportAccessGrant` | `IX_SupportAccessGrants_Tenant_Expiry` | `TenantId, ExpiresAtUtc, RevokedAtUtc` | Composite | Thẩm định grant còn hiệu lực |
| `SupportAccessGrant` | `IX_SupportAccessGrants_TargetUser_Tenant` | `TargetSupportUserId, TenantId` | Composite | Danh sách grant theo kỹ thuật viên |
| `SupportAuditLog` | `IX_SupportAuditLogs_Tenant_CreatedAt` | `TenantId, CreatedAtUtc` | Composite | Truy vết hỗ trợ theo Tenant |
| `SupportAuditLog` | `IX_SupportAuditLogs_Grant_CreatedAt` | `SupportAccessGrantId, CreatedAtUtc` | Composite | Truy vết hỗ trợ theo Grant |
| `AuditLog` | `IX_AuditLogs_Tenant_CreatedAt` | `TenantId, CreatedAtUtc` | Composite | Tra cứu audit log theo thời gian |
| `AuditLog` | `IX_AuditLogs_Tenant_Property_CreatedAt` | `TenantId, PropertyId, CreatedAtUtc` | Composite | Lọc audit log theo chi nhánh |
| `AuditLog` | `IX_AuditLogs_Tenant_User_CreatedAt` | `TenantId, UserId, CreatedAtUtc` | Composite | Lọc audit log theo người thao tác |
| `AuditLog` | `IX_AuditLogs_Tenant_Entity` | `TenantId, EntityName, EntityId` | Composite | Lịch sử biến động theo bản ghi |

### 8.2. Indexes Nền Tảng Tuần 9 (`[Week 9 Step 0 Foundation]`)

| Entity | Columns | Type | Mục đích |
|---|---|---|---|
| `GuestProfile` | `TenantId, NormalizedPhone` (`WHERE "NormalizedPhone" IS NOT NULL`) | Partial Unique | Tránh trùng hồ sơ khách có SĐT trong cùng chuỗi; vẫn cho phép khách thiếu SĐT |
| `CashierShift` | `PropertyId, Status` | Composite | Tra cứu nhanh ca đang `Open` tại chi nhánh |
| `SmartLockDevice` | `PropertyId, RoomId` | Unique | Mỗi phòng gắn tối đa 1 khóa thông minh hoạt động |
| `SmartLockDevice` | `PropertyId, DeviceCode` | Unique | Chống trùng mã thiết bị trong cùng chi nhánh |
| `SmartLockAccessLog` | `PropertyId, RoomId, CreatedAtUtc` | Composite | Nhật ký thao tác PIN / mở cửa theo phòng và thời gian |

### 8.3. Quyết Định Partitioning

- Giai đoạn hiện tại (v2.0): **chưa partition**; kích thước dữ liệu chưa vượt ngưỡng cần bù chi phí vận hành constraint/migration.
- Ứng viên đánh giá lại khi tăng trưởng: `AuditLogs`, `SupportAuditLogs`, `AiUsageLogs`, `SmartLockAccessLogs`, `Notifications`, `Payments`.

---

*Tài liệu SDD-01 v2.1 gồm 5 sơ đồ Mermaid `erDiagram` (Tổng quan + 4 phân hệ), đối soát trực tiếp từ mã nguồn `develop @ f3ecf12` (**34** entities đã triển khai + **4** `[Week 9 Step 0 Foundation]` = **38** entities; **16** migrations đã triển khai + **1** `[Week 9 Step 0 Foundation]` = **17** migrations).*
