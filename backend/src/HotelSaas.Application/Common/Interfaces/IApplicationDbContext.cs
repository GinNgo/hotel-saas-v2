using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Common.Interfaces;

/// <summary>
/// Abstraction over the application's database context for use in the Application layer.
/// </summary>
public interface IApplicationDbContext
{
    /// <summary>Platform user accounts.</summary>
    DbSet<User> Users { get; }

    /// <summary>JWT refresh tokens.</summary>
    DbSet<RefreshToken> RefreshTokens { get; }

    /// <summary>Hotel/property tenants.</summary>
    DbSet<Tenant> Tenants { get; }

    /// <summary>Physical branches/properties belonging to tenants.</summary>
    DbSet<Property> Properties { get; }
    DbSet<ServiceCatalogItem> ServiceCatalogItems => throw new NotSupportedException();
    DbSet<ServiceStockMovement> ServiceStockMovements => throw new NotSupportedException();

    /// <summary>RBAC access roles.</summary>
    DbSet<AccessRole> AccessRoles { get; }

    /// <summary>Available permission functions.</summary>
    DbSet<PermissionFunction> PermissionFunctions { get; }

    /// <summary>Role-permission junction with bitmask.</summary>
    DbSet<RolePermission> RolePermissions { get; }

    /// <summary>Staff assignments to tenants.</summary>
    DbSet<TenantStaff> TenantStaffMembers { get; }

    /// <summary>Room type definitions.</summary>
    DbSet<RoomType> RoomTypes { get; }
    DbSet<RoomTypePhoto> RoomTypePhotos => throw new NotSupportedException();

    /// <summary>Physical rooms.</summary>
    DbSet<Room> Rooms { get; }

    /// <summary>Guest reservations.</summary>
    DbSet<Reservation> Reservations { get; }

    /// <summary>Payments.</summary>
    DbSet<Payment> Payments { get; }

    /// <summary>Tenant subscriptions.</summary>
    DbSet<Subscription> Subscriptions { get; }

    /// <summary>SaaS subscription billing payment records.</summary>
    DbSet<SubscriptionPayment> SubscriptionPayments => throw new NotImplementedException();

    /// <summary>Cấu hình gói dịch vụ hệ thống.</summary>
    DbSet<SubscriptionPlan> SubscriptionPlans { get; }

    /// <summary>Banner thông báo và quảng cáo hệ thống.</summary>
    DbSet<SystemBanner> SystemBanners { get; }

    /// <summary>In-app notifications stored for users within a tenant.</summary>
    DbSet<Notification> Notifications => throw new NotImplementedException();

    /// <summary>Time-boxed platform support access grants authorized by tenant owners.</summary>
    DbSet<SupportAccessGrant> SupportAccessGrants => throw new NotImplementedException();

    /// <summary>Audit trail of platform support access actions under grants.</summary>
    DbSet<SupportAuditLog> SupportAuditLogs => throw new NotImplementedException();

    /// <summary>Branch-specific early check-in and late check-out surcharge policies.</summary>
    DbSet<PropertySurchargePolicy> PropertySurchargePolicies { get; }

    /// <summary>Versioned room type pricing schedules.</summary>
    DbSet<RoomTypeRate> RoomTypeRates { get; }

    /// <summary>Audit trail for room type rate modifications and interval splittings.</summary>
    DbSet<RoomTypeRateAudit> RoomTypeRateAudits { get; }

    /// <summary>Immutable system-wide audit logs for critical mutations.</summary>
    DbSet<AuditLog> AuditLogs => throw new NotImplementedException();

    /// <summary>Invoices issued for reservations.</summary>
    DbSet<Invoice> Invoices { get; }

    /// <summary>Line items on invoices.</summary>
    DbSet<InvoiceItem> InvoiceItems { get; }

    /// <summary>Thẻ thành viên tích điểm chuỗi/cơ sở của khách hàng.</summary>
    DbSet<GuestLoyaltyMembership> GuestLoyaltyMemberships { get; }

    /// <summary>Sổ cái giao dịch điểm thưởng bất biến.</summary>
    DbSet<LoyaltyPointTransaction> LoyaltyPointTransactions { get; }

    /// <summary>Hợp đồng cung cấp dịch vụ phần mềm SaaS ký kết với đối tác.</summary>
    DbSet<TenantContract> TenantContracts { get; }

    /// <summary>Cấu hình và mẫu in ấn tài liệu pháp lý / hóa đơn / phiếu xác nhận.</summary>
    DbSet<PrintTemplateConfig> PrintTemplateConfigs { get; }

    /// <summary>Liên kết tài khoản mạng xã hội (Google, Facebook).</summary>
    DbSet<SocialIdentity> SocialIdentities { get; }

    /// <summary>Đánh giá và nhận xét của khách lưu trú (Guest Reviews).</summary>
    DbSet<GuestReview> GuestReviews { get; }

    /// <summary>Hàng đợi công việc dọn phòng (Housekeeping Tasks).</summary>
    DbSet<HousekeepingTask> HousekeepingTasks => throw new NotImplementedException();

    /// <summary>Mã khuyến mãi và ưu đãi giảm giá.</summary>
    DbSet<Promotion> Promotions => throw new NotImplementedException();

    /// <summary>Nhật ký sử dụng các tính năng AI (AI Usage Logs).</summary>
    DbSet<AiUsageLog> AiUsageLogs { get; }

    /// <summary>Tenant-scoped CRM guest profiles (CCCD/Passport, VIP/Blacklist flags, stay metrics).</summary>
    DbSet<GuestProfile> GuestProfiles => throw new NotImplementedException();

    /// <summary>Property-scoped front-desk cashier shifts and cash drawer reconciliation records.</summary>
    DbSet<CashierShift> CashierShifts => throw new NotImplementedException();

    /// <summary>Property-scoped smart lock hardware/virtual devices paired with rooms.</summary>
    DbSet<SmartLockDevice> SmartLockDevices => throw new NotImplementedException();

    /// <summary>Property-scoped smart lock access and PIN lifecycle audit logs (masked PIN only).</summary>
    DbSet<SmartLockAccessLog> SmartLockAccessLogs => throw new NotImplementedException();

    /// <summary>
    /// Starts a database transaction asynchronously.
    /// </summary>
    Task<Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Acquires an exclusive row-level lock on the specified user row using SELECT ... FOR UPDATE.
    /// Acts as root synchronization mutex across rotation, switch-context, and family revocation.
    /// </summary>
    Task LockUserRowAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Acquires an exclusive row-level lock on the parent room type row using SELECT ... FOR UPDATE
    /// with strict TenantId and PropertyId scoping to prevent concurrent rate overlaps.
    /// </summary>
    Task LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Acquires an exclusive row-level lock on the room row using SELECT ... FOR UPDATE
    /// with strict TenantId and PropertyId scoping to prevent concurrent overlapping bookings.
    /// </summary>
    Task LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Acquires an exclusive row-level lock on the reservation row using SELECT ... FOR UPDATE
    /// with strict TenantId and PropertyId scoping to prevent concurrent payment races or state transitions.
    /// </summary>
    Task LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default);

    /// <summary>Serialize claims and returns of one voucher across all properties of its tenant.</summary>
    Task LockPromotionRowAsync(Guid promotionId, Guid tenantId, CancellationToken cancellationToken = default)
        => Task.CompletedTask; // In-memory application test contexts have no database locks.

    /// <summary>
    /// Acquires an exclusive advisory transaction-scoped lock for a specific idempotency key within a property scope.
    /// Serializes concurrent booking requests sharing the same idempotency key across different rooms.
    /// </summary>
    Task LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken = default);

    /// <summary>
    /// Atomically updates a room's status using parameterized Raw SQL containing ExpectedOldStatus,
    /// TenantId, and PropertyId in the WHERE predicate. Returns the number of rows affected.
    /// </summary>
    Task<int> UpdateRoomStatusAtomicAsync(
        Guid roomId,
        Guid tenantId,
        Guid propertyId,
        HotelSaas.Domain.Enums.RoomStatus expectedOldStatus,
        HotelSaas.Domain.Enums.RoomStatus newStatus,
        DateTime updatedAtUtc,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Persists all pending changes to the database.
    /// </summary>
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
