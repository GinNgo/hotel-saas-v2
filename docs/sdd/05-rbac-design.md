# 🔐 RBAC Design (Phân quyền chi tiết: Doanh nghiệp – Chi nhánh – Hỗ trợ)

> **Tài liệu:** SDD-05 | **Phiên bản:** 2.1 (Đồng bộ Tuần 10 — `origin/main @ d88ed2b`, 2026-12-16)  
> **Quy chuẩn:** Phân tầng Doanh nghiệp (Tenant) – Chi nhánh (Property), Membership đa phạm vi, Bitmask RBAC `19 x 7`, Fail-closed & Zero-Trust Platform Support Grant (`D24`) đã triển khai và kiểm chứng E2E.

---

## 1. Mô hình Phân quyền Đa tầng (3 Levels & Scopes)

```mermaid
flowchart TD
    subgraph PlatformLevel["🌍 Tầng 1: Platform Level"]
        PSA["Platform SuperAdmin<br/>(Quản trị hệ thống SaaS, Subscription, Tenant lifecycle)"]
        PSS["Platform Support Staff<br/>(Hỗ trợ kỹ thuật — KHÔNG mặc định đọc data khách hàng)"]
    end

    subgraph TenantLevel["🏢 Tầng 2: Tenant Level (Doanh nghiệp / Chuỗi)"]
        TO["Tenant Owner / Admin<br/>(Toàn quyền trên mọi chi nhánh & cấu hình pháp nhân)"]
        TAc["Tenant Accountant<br/>(Kế toán tổng công ty — xem báo cáo toàn chuỗi)"]
        SAG["SupportAccessGrant<br/>(Doanh nghiệp cấp quyền hỗ trợ có thời hạn & audit)"]
    end

    subgraph PropertyLevel["🏨 Tầng 3: Property Level (Chi nhánh cụ thể)"]
        PM["Property Manager<br/>(Quản lý vận hành chi nhánh được giao)"]
        REC["Receptionist<br/>(Lễ tân chi nhánh)"]
        HK["Housekeeper<br/>(Buồng phòng chi nhánh)"]
    end

    subgraph PermissionCore["🔑 Permission Core"]
        Func["19 Permission Functions (SeedData)"]
        Act["7 Actions (Bitmask: Read=1, Create=2, Update=4, Delete=8, Approve=16, Export=32, Manage=64)"]
        Func --- Act
    end

    PSA -->|"Quản lý gói & tenant"| TenantLevel
    PSS -->|"Chỉ truy cập khi có"| SAG
    SAG -->|"Cấp quyền có hạn"| TenantLevel
    TO -->|"Quản trị tất cả chi nhánh"| PropertyLevel
    TO -->|"Gán quyền theo scope"| PropertyLevel
    PropertyLevel -->|"Enforce scope & bitmask"| PermissionCore

    style PlatformLevel fill:#f1f5f9,stroke:#64748b
    style TenantLevel fill:#e0f2fe,stroke:#0284c7
    style PropertyLevel fill:#ecfdf5,stroke:#059669
    style PermissionCore fill:#fffbeb,stroke:#d97706
```

---

## 2. Class Diagram — Thực thể RBAC & Membership

```mermaid
classDiagram
    class User {
        +Guid Id
        +string Email
        +string PasswordHash
        +string FullName
        +GlobalUserRole GlobalRole
        +bool IsActive
        +ICollection~TenantStaff~ Memberships
    }

    class Tenant {
        +Guid Id
        +string Name
        +string Code
        +string TaxId
        +TenantStatus Status
        +ICollection~Property~ Properties
        +ICollection~TenantStaff~ StaffMembers
    }

    class Property {
        +Guid Id
        +Guid TenantId
        +string Name
        +string Code
        +string Address
        +string City
        +PropertyStatus Status
    }

    class TenantStaff {
        +Guid Id
        +Guid TenantId
        +Guid? PropertyId
        +Guid UserId
        +Guid RoleId
        +StaffRole StaffRole
        +bool IsActive
        +bool IsTenantWide()
    }

    class SupportAccessGrant {
        +Guid Id
        +Guid TenantId
        +Guid GrantedByUserId
        +Guid TargetSupportUserId
        +string Scope
        +string Reason
        +DateTime ExpiresAtUtc
        +DateTime? RevokedAtUtc
        +Guid? RevokedByUserId
    }

    class AccessRole {
        +Guid Id
        +Guid? TenantId
        +string Code
        +string Name
        +RoleScope ScopeType
        +bool IsSystemRole
        +ICollection~RolePermission~ Permissions
    }

    class RolePermission {
        +Guid Id
        +Guid RoleId
        +Guid FunctionId
        +int ActionMask
        +bool HasAction(int action)
    }

    class PermissionFunction {
        +Guid Id
        +string Code
        +string Name
        +string ModuleCode
        +int SupportedActionMask
    }

    User "1" --> "*" TenantStaff : memberships
    Tenant "1" --> "*" Property : has branches
    Tenant "1" --> "*" TenantStaff : employs
    Property "1" --> "*" TenantStaff : assigned branch (optional)
    TenantStaff "*" --> "1" AccessRole : assigned role
    AccessRole "1" --> "*" RolePermission : permissions
    RolePermission "*" --> "1" PermissionFunction : function
    Tenant "1" --> "*" SupportAccessGrant : grants
    User "1" --> "*" SupportAccessGrant : granted support staff
```

---

## 3. Hệ thống Hành động (Bitmask Actions) & Khớp nối C# Code

### 3.1. Định nghĩa Bitmask Actions (Khớp 1:1 với `PermissionAction.cs`)
Bảng giá trị bitmask chuẩn hóa theo mã nguồn thực tế tại `HotelSaas.WebApi.Authorization.PermissionAction`:

| Bit | Giá trị (`int`) | Hằng số C# | Ý nghĩa nghiệp vụ |
|:---:|:---:|------------|-------------------|
| 0 | **1** | `PermissionAction.Read` | Xem danh sách, tra cứu chi tiết, đọc dữ liệu |
| 1 | **2** | `PermissionAction.Create` | Tạo mới bản ghi, thêm mới tài nguyên |
| 2 | **4** | `PermissionAction.Update` | Sửa đổi, cập nhật thông tin, Check-in/Check-out |
| 3 | **8** | `PermissionAction.Delete` | Xóa dữ liệu (xóa cứng hoặc đánh dấu xóa mềm) |
| 4 | **16** | `PermissionAction.Approve` | Phê duyệt yêu cầu (Duyệt hoàn tiền, duyệt cọc, duyệt giảm giá) |
| 5 | **32** | `PermissionAction.Export` | Xuất dữ liệu ra file (Excel, CSV, PDF), in hóa đơn |
| 6 | **64** | `PermissionAction.Manage` | Cấu hình nâng cao, gán vai trò, quản lý thiết lập hệ thống |
| — | **127** | *All Actions (1+2+4+8+16+32+64)* | Toàn quyền thao tác trên chức năng |

> **Lưu ý đối chiếu:** Trước đây tài liệu nhầm lẫn giữa Bit 4 (Export) và Bit 5 (Approve), đồng thời định nghĩa action `Execute` (64) không tồn tại trong code. Nay đã chuẩn hóa 100% khớp với `PermissionAction.cs`: Bit 4 (16) là `Approve`, Bit 5 (32) là `Export`, Bit 6 (64) là `Manage`.

---

### 3.2. Danh mục 19 Mã chức năng (`PermissionFunction.Code`) chuẩn hóa
Khớp `1:1` với `19` bản ghi khởi tạo thực tế tại `HotelSaas.Infrastructure.Persistence.SeedData.cs`:

| # | Mã Function (`Code`) | Module (`ModuleCode`) | Tên chức năng | Phạm vi áp dụng mặc định |
|:---:|---|---|---|---|
| 1 | `DASHBOARD` | `DASHBOARD` | Bảng điều khiển vận hành & chỉ số KPI | `[T]`, `[P]` |
| 2 | `PROPERTIES` | `PROPERTIES` | Quản lý danh sách & cấu hình chi nhánh | `[T]`, `[P]` |
| 3 | `ROOMS` | `ROOMS` | Quản lý phòng vật lý, sơ đồ trạng thái & khóa SmartLock mô phỏng | `[P]` |
| 4 | `ROOM_TYPES` | `ROOMS` | Quản lý danh mục hạng phòng, bảng giá giờ/đêm & tiện ích | `[P]` |
| 5 | `RESERVATIONS` | `RESERVATIONS` | Quản lý đơn đặt phòng, giữ chỗ & lịch lưu trú | `[P]` |
| 6 | `GUESTS` | `GUESTS` | Quản lý hồ sơ khách hàng CRM (`GuestProfile`, VIP, Blacklist) | `[T]`, `[P]` |
| 7 | `CHECK_IN_OUT` | `RESERVATIONS` | Nghiệp vụ nhận phòng (`Check-in`) & trả phòng (`Check-out`) | `[P]` |
| 8 | `HOUSEKEEPING` | `HOUSEKEEPING` | Điều phối nhiệm vụ buồng phòng (`Dirty -> Cleaning -> Clean`) | `[P]` |
| 9 | `PAYMENTS` | `PAYMENTS` | Thu tiền, ca thu ngân (`CashierShift`) & duyệt hoàn tiền (`Approve` theo `D23`) | `[P]` |
| 10 | `INVOICES` | `PAYMENTS` | Phát hành hóa đơn, xuất PDF gắn mã QR & gửi email SMTP | `[P]` |
| 11 | `REPORTS` | `REPORTS` | Báo cáo doanh thu, công suất ADR/RevPAR & sổ cái công nợ | `[T]`, `[P]` |
| 12 | `STAFF` | `STAFF` | Quản lý nhân sự và phân công phạm vi chi nhánh | `[T]`, `[P]` |
| 13 | `ROLES` | `STAFF` | Quản lý vai trò tùy biến và mặt nạ phân quyền Bitmask | `[T]` |
| 14 | `SETTINGS` | `SETTINGS` | Cấu hình mẫu in VietQR, `SepayApiKey`, giờ chuẩn 12:00 & đệm 30 phút | `[T]`, `[P]` |
| 15 | `SUBSCRIPTIONS` | `SUBSCRIPTIONS` | Quản lý gói thuê bao SaaS và lịch sử thanh toán phí nền tảng | `[T]`, `[PL]` |
| 16 | `PROMOTIONS` | `PROMOTIONS` | Quản lý chương trình khuyến mãi và mã giảm giá | `[T]`, `[P]` |
| 17 | `REVIEWS` | `REVIEWS` | Quản lý đánh giá lưu trú và phản hồi của cơ sở | `[T]`, `[P]` |
| 18 | `AI_FEATURES` | `AI_FEATURES` | Sử dụng gợi ý giá AI (`gemini-3.5-flash-lite`) và trợ lý tư vấn | `[T]`, `[P]` |
| 19 | `AUDIT_LOGS` | `STAFF` | Tra cứu nhật ký kiểm toán hệ thống & cấp quyền hỗ trợ (`SupportAccessGrant`) | `[T]`, `[PL]` |

---

### 3.3. Ma trận Quyền chi tiết theo Vai trò (Actor × Function × Bitmask)

*Quy ước Scope:*
- `[T]` **Tenant-wide:** Toàn quyền kiểm soát trên mọi chi nhánh của Tenant.
- `[P]` **Property-scoped:** Bắt buộc có ngữ cảnh chi nhánh (`PropertyId`), chỉ thao tác trong chi nhánh được phân công.
- `[PL]` **Platform-level:** Quản trị SaaS, không được mặc định đọc dữ liệu vận hành nếu không có `SupportAccessGrant`.

| Mã Function | Tenant Owner `[T]` | Property Manager `[P]` | Receptionist `[P]` | Housekeeper `[P]` | Tenant Accountant `[T]` | Platform Support `[Grant]` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| `DASHBOARD` | 127 (All) | 1 (R) | 1 (R) | 1 (R) | 1 (R) | 1 (R) |
| `PROPERTIES` | 127 (All) | 5 (R,U) | — | — | 1 (R) | 1 (R) |
| `ROOMS` | 127 (All) | 127 (All) | 1 (R) | 1 (R) | — | 1 (R) |
| `ROOM_TYPES` | 127 (All) | 127 (All) | 1 (R) | — | — | 1 (R) |
| `RESERVATIONS` | 127 (All) | 127 (All) | 7 (R,C,U) | — | 1 (R) | 1 (R) |
| `GUESTS` | 127 (All) | 127 (All) | 7 (R,C,U) | — | 1 (R) | 1 (R) |
| `CHECK_IN_OUT` | 127 (All) | 127 (All) | 7 (R,C,U) | — | — | — |
| `HOUSEKEEPING` | 127 (All) | 127 (All) | 7 (R,C,U) | 7 (R,C,U) | — | 1 (R) |
| `PAYMENTS` | 127 (All) | 127 (All)* | 3 (R,C) | — | 33 (R,Exp)* | 1 (R) |
| `INVOICES` | 127 (All) | 127 (All) | 33 (R,Exp) | — | 33 (R,Exp) | 1 (R) |
| `REPORTS` | 127 (All) | 127 (All) | — | — | 33 (R,Exp) | — |
| `STAFF` | 127 (All) | 3 (R,C) | — | — | — | — |
| `ROLES` | 127 (All) | 1 (R) | — | — | — | — |
| `SETTINGS` | 127 (All) | 1 (R) | — | — | — | — |
| `SUBSCRIPTIONS` | 127 (All) | — | — | — | 33 (R,Exp) | 1 (R)* |
| `PROMOTIONS` | 127 (All) | 127 (All) | — | — | 1 (R) | — |
| `REVIEWS` | 127 (All) | 127 (All) | — | — | — | — |
| `AI_FEATURES` | 127 (All) | 127 (All) | — | — | 1 (R) | — |
| `AUDIT_LOGS` | 1 (R) | 1 (R) | — | — | — | 1 (R, `DIAGNOSTIC`) |

*Ghi chú Nghiệp vụ Phân quyền Tài chính & Hoàn tiền (Theo Quyết định D23):*
- **Quy tắc D23:** Lễ tân (`Receptionist`) chỉ được tạo yêu cầu hoàn tiền (`PAYMENTS:Create`, bitmask 2).
- **Thẩm quyền duyệt hoàn tiền (`PAYMENTS:Approve`, bitmask 16):** CHỈ DUY NHẤT **Tenant Owner / Admin** và **Property Manager** (cả hai đều có bit `Approve = 16` trong mặt nạ `127` tại `SeedData.cs`) có quyền duyệt.
- **Tenant Accountant (Kế toán doanh nghiệp):** Theo đúng quyết định D23, Accountant **KHÔNG CÓ QUYỀN DUYỆT HOÀN TIỀN** (chỉ có quyền `Read=1 + Export=32 = 33` để đối soát và xuất báo cáo).

---

## 4. Thiết kế Membership Đa Chi nhánh & Ràng buộc Duy nhất (Uniqueness)

### 4.1. Cấu trúc Thực thể `TenantStaff`
Một người dùng (`User`) sở hữu một tài khoản danh tính toàn cầu. Khi tham gia vào một Tenant, mối quan hệ được quản lý qua thực thể `TenantStaff`:
- `TenantId` (UUID, NOT NULL): Định danh doanh nghiệp.
- `UserId` (UUID, NOT NULL): Định danh tài khoản người dùng.
- `PropertyId` (UUID, NULLABLE):
  - `PropertyId IS NULL`: Phân quyền cấp **Doanh nghiệp (Tenant-wide)**. Áp dụng cho: `Owner`, `Admin`, `Tenant Accountant`. Có hiệu lực xuyên suốt tất cả các chi nhánh trực thuộc Tenant.
  - `PropertyId IS NOT NULL`: Phân quyền cấp **Chi nhánh cụ thể (Property-scoped)**. Áp dụng cho: `Property Manager`, `Receptionist`, `Housekeeper`. Chỉ có hiệu lực trên chi nhánh được chỉ định.
- `RoleId` (UUID, NOT NULL): Vai trò RBAC tương ứng.
- `IsActive` (bool): Trạng thái hoạt động của liên kết nhân sự.

### 4.2. Quy tắc Uniqueness & Thiết kế Chỉ mục Cơ sở dữ liệu (PostgreSQL DDL)
Để vừa hỗ trợ nhân viên làm việc tại nhiều chi nhánh, vừa ngăn ngừa xung đột dữ liệu (đã gỡ bỏ ràng buộc unique cũ `(TenantId, UserId)`):
1. **Một người dùng chỉ có tối đa 1 vai trò Tenant-wide trong cùng một Tenant:**
   ```sql
   CREATE UNIQUE INDEX uq_tenant_staff_tenant_wide
   ON "TenantStaffMembers" ("TenantId", "UserId")
   WHERE "PropertyId" IS NULL;
   ```
2. **Một người dùng chỉ có tối đa 1 vai trò trên mỗi Chi nhánh cụ thể:**
   ```sql
   CREATE UNIQUE INDEX uq_tenant_staff_property_scoped
   ON "TenantStaffMembers" ("TenantId", "UserId", "PropertyId")
   WHERE "PropertyId" IS NOT NULL;
   ```
3. **Quy tắc Nghiệp vụ (Business Rule):**
   - Nếu một `User` đã có bản ghi Tenant-wide (`PropertyId IS NULL`), người đó mặc định quản trị tất cả các chi nhánh thuộc Tenant. Không cho phép tạo thêm bản ghi chi nhánh lẻ (`PropertyId != NULL`) cho cùng một vai trò để tránh mâu thuẫn quyền.
   - Khi gán nhân viên vào một `PropertyId`, hệ thống bắt buộc kiểm tra `Property.TenantId == TenantStaff.TenantId`. Nếu sai lệch, ném lỗi `ERR_PROPERTY_NOT_IN_TENANT`.

---

## 5. Quy chế Ngữ cảnh: Headers vs JWT Claims & Nguyên tắc Fail-Closed

### 5.1. Cấu trúc Claims trong JWT Token
- `sub`: UserId (UUID)
- `email`: Email người dùng
- `fullName`: Họ tên
- `globalRole`: `Customer` | `SuperAdmin`
- `tenantId` (hoặc `tid`): Tenant hiện tại đang chọn làm việc (UUID, optional)
- `propertyId` (hoặc `pid`): Chi nhánh hiện tại đang chọn làm việc (UUID, optional)
- `permissions`: Danh sách chuỗi quyền dạng `FUNCTION:ACTION_BITMASK` tính toán theo context hiện tại.

### 5.2. Thứ tự Ưu tiên & Xử lý Xung đột giữa Header và JWT
Khi client gửi request:
1. **Trường hợp Token đã chứa `propertyId`:**
   - Nếu client gửi kèm header `X-Property-Id`:
     - Nếu `header.X-Property-Id == jwt.propertyId`: Hợp lệ, xử lý bình thường.
     - Nếu `header.X-Property-Id != jwt.propertyId`: **FAIL-CLOSED NGAY LẬP TỨC**, trả HTTP 400 với mã lỗi `ERR_CONTEXT_MISMATCH`. Tuyệt đối không tự ý ghi đè hay chọn một trong hai.
2. **Trường hợp Token là Tenant-wide (`propertyId` trong JWT là NULL):**
   - Áp dụng khi Tenant Owner hoặc Tenant Admin đang đăng nhập và gọi API thuộc Property-scoped:
   - Client **BẮT BUỘC** phải truyền header `X-Property-Id: <Guid>`.
   - Backend kiểm tra `X-Property-Id` có thuộc về `tenantId` trong Token hay không:
     - Nếu thuộc: Thiết lập `ICurrentPropertyService.PropertyId = X-Property-Id`.
     - Nếu không thuộc: Trả HTTP 403 với mã lỗi `ERR_PROPERTY_NOT_IN_TENANT`.
3. **Trường hợp API Property-scoped nhưng thiếu cả Claim lẫn Header:**
   - Trả HTTP 400 Bad Request với mã lỗi `ERR_MISSING_PROPERTY_CONTEXT`.

---

## 6. Cơ chế Platform Support: Allowlist Người nhận, Allowlist Hành động & Thu hồi tức thì (Real-time Revoke)

### 6.1. Nguyên tắc Zero-Trust đối với Platform Staff (`D24` — `[Implemented & Verified E2E]`)
- **Nguyên tắc cốt lõi (`D24`):** Mặc định, `Platform SuperAdmin` và nhân sự hỗ trợ kỹ thuật của nền tảng SaaS bị chặn hoàn toàn khỏi việc đọc hoặc sửa dữ liệu vận hành của khách sạn (danh sách phòng, đơn đặt phòng, hóa đơn, hồ sơ khách lưu trú).
- **Trạng thái thực thi trên `origin/main @ d88ed2b`:** Đã **triển khai hoàn chỉnh và kiểm chứng tự động** (`114/114` bài test ma trận RBAC, `CrossBranchSecurityE2ETests` và kịch bản Playwright `SEC-01`). Quyền bypass mặc định của `SuperAdmin` đã được loại bỏ khỏi tầng thẩm định quyền vận hành; mọi phiên hỗ trợ kỹ thuật bắt buộc phải đi qua thực thể `SupportAccessGrant` còn hiệu lực và được ghi vết bất biến vào bảng `SupportAuditLogs`.

### 6.2. Allowlist Người nhận Hỗ trợ (Support Recipient Allowlist)
Hệ thống phân định độc lập giữa **Ai được nhận quyền** (`SupportRecipientAllowlist`) và **Được làm những gì** (`SupportActionAllowlist`):

1. **Khái niệm:** Hệ thống duy trì danh mục nhân viên kỹ thuật / CSKH của Platform đã qua xác minh an ninh (`PlatformSupportRecipientAllowlist`):
   - `UserId`: UUID của nhân viên kỹ thuật (FK -> `User`).
   - `StaffEmail`: Email nội bộ @hotelplatform.com.
   - `Department`: Bộ phận kỹ thuật / CSKH (`L2_Support`, `L3_CoreEngineering`).
   - `SecurityClearedAtUtc`: Thời điểm hoàn thành xác minh lý lịch an ninh.
   - `IsActive`: Trạng thái sẵn sàng tiếp nhận hỗ trợ.
2. **Quy tắc Kiểm tra khi Tạo Grant:**
   - Khi `Tenant Owner` gửi yêu cầu cấp quyền hỗ trợ (`POST /api/tenants/current/support-grants`), trường `TargetSupportUserId` **BẮT BUỘC** phải tồn tại trong `PlatformSupportRecipientAllowlist` và có `IsActive = true`.
   - Nếu `TargetSupportUserId` không có trong danh sách hoặc bị khóa, hệ thống từ chối ngay lập tức với lỗi `400 Bad Request` (`ERR_SUPPORT_USER_NOT_IN_ALLOWLIST`).

### 6.3. Allowlist Hành động Hỗ trợ (Support Action Allowlist) & Danh mục Hành vi Bị cấm
Nhân viên hỗ trợ dù có grant hợp lệ cũng chỉ được thao tác trong phạm vi các hành động cho phép (Action Allowlist). Mọi hành động nằm ngoài danh mục đều bị chặn đứng:

| Phạm vi Cấp quyền (`Scope`) | Các Hành động ĐƯỢC PHÉP (Action Allowlist) | Mục đích Kỹ thuật |
|---|---|---|
| **`READ_ONLY`** | • `GET /room-types`, `GET /room-types/{id}`<br/>• `GET /rooms`, `GET /rooms/{id}`<br/>• `GET /housekeeping`<br/>• `GET /reservations/{id}` (chỉ đọc thông tin đơn cần hỗ trợ) | Đọc cấu hình buồng phòng và thông tin booking cụ thể để giải thích thắc mắc hoặc hỗ trợ khách vận hành. |
| **`DIAGNOSTIC`** | • Toàn bộ quyền của `READ_ONLY`<br/>• `GET /telemetry/sync-logs` (nhật ký đồng bộ)<br/>• `GET /payments/{id}/metadata` (chỉ log mã phản hồi gateway, không có PII/thẻ)<br/>• `GET /audit-logs/system` | Chẩn đoán lỗi kỹ thuật, lỗi kết nối webhook cổng thanh toán hoặc xung đột dữ liệu. |

#### Danh mục Hành vi BỊ CẤM TUYỆT ĐỐI (Blacklisted Operations — Mọi Scope):
Nhân viên Platform Support **KHÔNG BAO GIỜ** được thực hiện các thao tác sau, kể cả khi đang có Support Grant hiệu lực:
1. ❌ **CẤM ĐỘT BIẾN NGHIỆP VỤ (No Mutation):** Nghiêm cấm tất cả các lệnh HTTP `POST`, `PUT`, `PATCH`, `DELETE` trên dữ liệu kinh doanh của khách: không tạo/sửa/hủy phòng, không tạo/hủy booking, không tạo hóa đơn.
2. ❌ **CẤM DUYỆT TÀI CHÍNH / HOÀN TIỀN (No Financial Actions):** Tuyệt đối cấm thao tác duyệt hoàn tiền (`POST /payments/{id}/refund`), xuất phiếu chi hoặc thay đổi trạng thái thanh toán.
3. ❌ **CẤM XUẤT DỮ LIỆU HÀNG LOẠT (No Bulk Export):** Bị chặn toàn bộ các API có bitmask `Export` (32) (VD: `/reports/export-excel`, `/invoices/monthly-summary`, `/customers/export`) để ngăn ngừa rò rỉ dữ liệu (data exfiltration).
4. ❌ **CẤM TRUY CẬP DỮ LIỆU BẢO MẬT & PII NHẠY CẢM:** Không được truy cập bảng `RefreshToken`, trường mật khẩu `PasswordHash`, mã cấu hình Secret Key cổng thanh toán hoặc danh sách nhân sự nội bộ (`/staff`).
5. ❌ **CẤM THAY ĐỔI CẤU HÌNH BẢO MẬT & TÀI KHOẢN:** Không được đổi thông tin chủ sở hữu, số tài khoản ngân hàng thụ hưởng hoặc thay đổi phân quyền nhân viên.

> **Cơ chế cưỡng chế (Enforcement):** Nếu nhân sự Support cố tình gọi endpoint ngoài Action Allowlist hoặc thuộc danh mục cấm, `SupportAuthorizationMiddleware` trả về **`403 Forbidden`** với mã lỗi `ERR_SUPPORT_ACTION_NOT_PERMITTED` và kích hoạt cảnh báo an ninh nội bộ.

### 6.4. Vòng đời Support Grant & Thẩm quyền
1. **Thẩm quyền cấp (Grant):** Duy nhất `Tenant Owner` (Role `OWNER`) của Tenant mới có quyền tạo `SupportAccessGrant`.
2. **Thông tin cấp phép:**
   - `TenantId`: Doanh nghiệp được hỗ trợ.
   - `PropertyId`: Chi nhánh được hỗ trợ (hoặc null nếu hỗ trợ toàn doanh nghiệp).
   - `GrantedToUserId`: ID nhân viên kỹ thuật thuộc Support Recipient Allowlist.
   - `Reason`: Lý do cấp quyền (bắt buộc, tối thiểu 20 ký tự).
   - `ExpiresAtUtc`: Thời điểm hết hạn (tối đa 480 phút = 8 giờ).
   - `Scope`: `READ_ONLY` hoặc `DIAGNOSTIC`.
3. **Thẩm quyền thu hồi (Revoke):**
   - `Tenant Owner`: Có thể thu hồi bất cứ lúc nào qua portal quản trị.
   - `Platform SuperAdmin`: Có quyền khẩn cấp thu hồi grant (Emergency Kill-Switch) nếu phát hiện nhân viên vi phạm quy chế an ninh.

### 6.5. Cơ chế Thu hồi Tức thì (Real-time Revocation Enforcement)
- Do JWT là stateless, request hỗ trợ kỹ thuật truyền kèm ngữ cảnh `X-Support-Grant-Id: <Guid>`.
- Tầng kiểm soát ủy quyền đối chiếu trực tiếp trạng thái `SupportAccessGrant` trên PostgreSQL 17 ở **từng request** (tối ưu qua chỉ mục `IX_SupportAccessGrants_Tenant_Expiry`):
  - Nếu `RevokedAtUtc != null`: Chặn ngay lập tức với HTTP `403 ERR_SUPPORT_GRANT_REVOKED`.
  - Nếu `ExpiresAtUtc < DateTime.UtcNow`: Chặn với HTTP `403 ERR_SUPPORT_GRANT_EXPIRED`.
- Mọi request thực hiện dưới `SupportAccessGrant` đều được ghi vết bất biến vào bảng `SupportAuditLogs` (`SupportAccessGrantId`, `ActorUserId`, `Action`, `ResourcePath`, `DetailsJson`, `IpAddress`, `CreatedAtUtc`).

