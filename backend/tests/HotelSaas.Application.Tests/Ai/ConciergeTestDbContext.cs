using System.Collections;
using System.Linq.Expressions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Tests.Public;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;

namespace HotelSaas.Application.Tests.Ai;

/// <summary>Supplies the database sets used by the concierge without a database or network connection.</summary>
internal sealed class ConciergeTestDbContext : IApplicationDbContext
{
    private readonly UsageSet _usage = new();

    /// <summary>Seeds the inventory and versioned rates available to a test request.</summary>
    /// <param name="properties">The candidate properties.</param>
    /// <param name="roomTypes">The configured room types.</param>
    /// <param name="rooms">The physical inventory.</param>
    /// <param name="reservations">The reservations to evaluate.</param>
    /// <param name="rates">The effective prices for the stay.</param>
    internal ConciergeTestDbContext(
        IEnumerable<Property>? properties = null,
        IEnumerable<RoomType>? roomTypes = null,
        IEnumerable<Room>? rooms = null,
        IEnumerable<Reservation>? reservations = null,
        IEnumerable<RoomTypeRate>? rates = null)
    {
        Properties = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Property>(properties ?? []);
        Tenants = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Tenant>((properties ?? []).Select(p => p.Tenant).OfType<Tenant>());
        RoomTypes = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<RoomType>(roomTypes ?? []);
        Rooms = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Room>(rooms ?? []);
        Reservations = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Reservation>(reservations ?? []);
        RoomTypeRates = new RateSet(rates ?? []);
    }

    /// <summary>Gets the most recent telemetry entity written by a test request.</summary>
    public AiUsageLog? UsageLog => _usage.Item;

    /// <inheritdoc />
    public DbSet<Property> Properties { get; }
    /// <inheritdoc />
    public DbSet<RoomType> RoomTypes { get; }
    /// <inheritdoc />
    public DbSet<Room> Rooms { get; }
    /// <inheritdoc />
    public DbSet<Reservation> Reservations { get; }
    /// <inheritdoc />
    public DbSet<RoomTypeRate> RoomTypeRates { get; }
    /// <inheritdoc />
    public DbSet<AiUsageLog> AiUsageLogs => _usage;

    /// <inheritdoc />
    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return Task.FromResult(_usage.Item == null ? 0 : 1);
    }

    /// <inheritdoc />
    DbSet<User> IApplicationDbContext.Users => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<RefreshToken> IApplicationDbContext.RefreshTokens => throw new NotSupportedException();
    /// <inheritdoc />
    public DbSet<Tenant> Tenants { get; }
    /// <inheritdoc />
    DbSet<AccessRole> IApplicationDbContext.AccessRoles => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<PermissionFunction> IApplicationDbContext.PermissionFunctions => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<RolePermission> IApplicationDbContext.RolePermissions => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<TenantStaff> IApplicationDbContext.TenantStaffMembers => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<Payment> IApplicationDbContext.Payments => throw new NotSupportedException();
    /// <inheritdoc />
    public DbSet<Subscription> Subscriptions { get; } = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Subscription>([]);
    /// <inheritdoc />
    DbSet<SubscriptionPlan> IApplicationDbContext.SubscriptionPlans => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<SystemBanner> IApplicationDbContext.SystemBanners => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<PropertySurchargePolicy> IApplicationDbContext.PropertySurchargePolicies => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<RoomTypeRateAudit> IApplicationDbContext.RoomTypeRateAudits => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<Invoice> IApplicationDbContext.Invoices => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<InvoiceItem> IApplicationDbContext.InvoiceItems => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<GuestLoyaltyMembership> IApplicationDbContext.GuestLoyaltyMemberships => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<LoyaltyPointTransaction> IApplicationDbContext.LoyaltyPointTransactions => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<TenantContract> IApplicationDbContext.TenantContracts => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<PrintTemplateConfig> IApplicationDbContext.PrintTemplateConfigs => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<SocialIdentity> IApplicationDbContext.SocialIdentities => throw new NotSupportedException();
    /// <inheritdoc />
    DbSet<GuestReview> IApplicationDbContext.GuestReviews => throw new NotSupportedException();

    /// <inheritdoc />
    Task<IDbContextTransaction> IApplicationDbContext.BeginTransactionAsync(CancellationToken cancellationToken) =>
        throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockUserRowAsync(Guid userId, CancellationToken cancellationToken) =>
        throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken) =>
        throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken) =>
        throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken) =>
        throw new NotSupportedException();
    /// <inheritdoc />
    Task IApplicationDbContext.LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken) =>
        throw new NotSupportedException();
    /// <inheritdoc />
    Task<int> IApplicationDbContext.UpdateRoomStatusAtomicAsync(Guid roomId, Guid tenantId, Guid propertyId,
        RoomStatus expectedOldStatus, RoomStatus newStatus, DateTime updatedAtUtc, CancellationToken cancellationToken) =>
        throw new NotSupportedException();

    /// <summary>Captures the usage log staged by the handler.</summary>
    private sealed class UsageSet : DbSet<AiUsageLog>
    {
        /// <summary>Gets the most recent staged entry.</summary>
        public AiUsageLog? Item { get; private set; }
        /// <inheritdoc />
        public override IEntityType EntityType => throw new NotSupportedException();
        /// <inheritdoc />
        public override EntityEntry<AiUsageLog> Add(AiUsageLog entity)
        {
            Item = entity;
            return null!;
        }
    }

    /// <summary>Supplies the asynchronous single-rate lookup used by the real pricing calculator.</summary>
    /// <param name="rates">The versioned rate fixtures.</param>
    private sealed class RateSet(IEnumerable<RoomTypeRate> rates) : DbSet<RoomTypeRate>, IQueryable<RoomTypeRate>
    {
        private readonly IQueryable<RoomTypeRate> _query = rates.AsQueryable();

        /// <inheritdoc />
        public override IEntityType EntityType => throw new NotSupportedException();
        /// <inheritdoc />
        Type IQueryable.ElementType => typeof(RoomTypeRate);
        /// <inheritdoc />
        Expression IQueryable.Expression => _query.Expression;
        /// <inheritdoc />
        IQueryProvider IQueryable.Provider => new RateQueryProvider(_query.Provider);
        /// <inheritdoc />
        IEnumerator<RoomTypeRate> IEnumerable<RoomTypeRate>.GetEnumerator() => _query.GetEnumerator();
        /// <inheritdoc />
        IEnumerator IEnumerable.GetEnumerator() => _query.GetEnumerator();
    }

    /// <summary>Executes a rate filter and adapts its scalar result to EF's asynchronous contract.</summary>
    /// <param name="source">The LINQ to Objects query provider.</param>
    private sealed class RateQueryProvider(IQueryProvider source) : IAsyncQueryProvider
    {
        /// <inheritdoc />
        public IQueryable CreateQuery(Expression expression) => CreateQuery<RoomTypeRate>(expression);
        /// <inheritdoc />
        public IQueryable<T> CreateQuery<T>(Expression expression) => new RateQuery<T>(expression, this);
        /// <inheritdoc />
        public object? Execute(Expression expression) => source.Execute(expression);
        /// <inheritdoc />
        public T Execute<T>(Expression expression) => source.Execute<T>(expression);

        /// <inheritdoc />
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return (TResult)(object)Task.FromResult(source.Execute<RoomTypeRate?>(expression));
        }
    }

    /// <summary>Preserves the async provider after composing a rate filter.</summary>
    /// <typeparam name="T">The rate query's element type.</typeparam>
    /// <param name="expression">The composed rate filter.</param>
    /// <param name="provider">The provider for scalar rate selection.</param>
    private sealed class RateQuery<T>(Expression expression, IQueryProvider provider)
        : EnumerableQuery<T>(expression), IQueryable<T>, IAsyncEnumerable<T>
    {
        /// <inheritdoc />
        IQueryProvider IQueryable.Provider => provider;

        /// <inheritdoc />
        public IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return new GetPublicPropertiesSyntheticTests.TestAsyncEnumerator<T>(((IEnumerable<T>)this).GetEnumerator());
        }
    }
}
