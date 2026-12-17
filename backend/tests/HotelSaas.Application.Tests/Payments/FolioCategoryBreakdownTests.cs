using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Payments.Queries.GetFolio;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;
using Xunit;

namespace HotelSaas.Application.Tests.Payments;

/// <summary>
/// Fast in-memory tests verifying GetFolioQueryHandler category classification for
/// BaseRoomAmount, SurchargesAmount, and ServicesAmount without requiring Postgres.
/// </summary>
public sealed class FolioCategoryBreakdownTests
{
    [Fact]
    public async Task Handle_ClassifiesRoomChargeSurchargeAndServiceCategories_WhileExcludingAdjustments()
    {
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var roomTypeId = Guid.NewGuid();
        var roomId = Guid.NewGuid();
        var reservationId = Guid.NewGuid();

        var tenantService = new StubTenantService { TenantId = tenantId };
        var db = new InMemoryApplicationDbContext(tenantService);

        db.RoomTypeList.Add(new RoomType
        {
            Id = roomTypeId,
            TenantId = tenantId,
            PropertyId = propertyId,
            Name = "Deluxe King",
            Code = "DLX",
            BasePrice = 1_000_000m,
            CreatedAtUtc = DateTime.UtcNow
        });

        db.RoomList.Add(new Room
        {
            Id = roomId,
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomTypeId = roomTypeId,
            RoomNumber = "202",
            Status = RoomStatus.Occupied,
            CreatedAtUtc = DateTime.UtcNow
        });

        var snapshot = new ReservationSnapshot
        {
            RentalType = RentalType.Daily,
            StartAtUtc = DateTime.UtcNow,
            EndAtUtc = DateTime.UtcNow.AddDays(2),
            RoomTypeId = roomTypeId,
            RoomTypeName = "Deluxe King",
            TotalAmount = 2_440_000m,
            Breakdown =
            [
                new QuoteBreakdownItemDto { Description = "Tiền phòng 2 đêm", Quantity = 2, UnitPrice = 1_000_000m, Amount = 2_000_000m, Category = "Room" },
                new QuoteBreakdownItemDto { Description = "Phí gia hạn giờ phòng", Quantity = 1, UnitPrice = 100_000m, Amount = 100_000m, Category = "RoomCharge" },
                new QuoteBreakdownItemDto { Description = "Phụ thu trả muộn", Quantity = 1, UnitPrice = 200_000m, Amount = 200_000m, Category = "Surcharge" },
                new QuoteBreakdownItemDto { Description = "Dịch vụ đón tiễn", Quantity = 1, UnitPrice = 50_000m, Amount = 50_000m, Category = "Service" },
                new QuoteBreakdownItemDto { Description = "Nước suối (x2)", Quantity = 2, UnitPrice = 15_000m, Amount = 30_000m, Category = "Minibar" },
                new QuoteBreakdownItemDto { Description = "Buffet sáng", Quantity = 1, UnitPrice = 120_000m, Amount = 120_000m, Category = "FoodBeverage" },
                new QuoteBreakdownItemDto { Description = "Giặt ủi", Quantity = 1, UnitPrice = 40_000m, Amount = 40_000m, Category = "Laundry" },
                new QuoteBreakdownItemDto { Description = "Giảm giá thành viên", Quantity = 1, UnitPrice = -100_000m, Amount = -100_000m, Category = "Discount" }
            ]
        };

        db.ReservationList.Add(new Reservation
        {
            Id = reservationId,
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomId = roomId,
            ConfirmationCode = "RES-CAT01",
            GuestName = "Nguyễn Văn Test",
            GuestEmail = "test@example.com",
            Status = ReservationStatus.CheckedIn,
            CheckInDate = DateOnly.FromDateTime(DateTime.UtcNow),
            CheckOutDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(2)),
            TotalAmount = 2_440_000m,
            Notes = ReservationSnapshotHelper.Serialize(snapshot),
            CreatedAtUtc = DateTime.UtcNow
        });

        var handler = new GetFolioQueryHandler(
            db,
            tenantService,
            new StubUserContext { UserId = userId, TenantId = tenantId, PropertyId = propertyId },
            new StubMembershipLookupService());

        var result = await handler.Handle(new GetFolioQuery(reservationId, propertyId), CancellationToken.None);

        Assert.Equal(2_100_000m, result.BaseRoomAmount);
        Assert.Equal(200_000m, result.SurchargesAmount);
        Assert.Equal(240_000m, result.ServicesAmount);
    }

    [Fact]
    public async Task Handle_ClassifiesAllServiceAliasesCaseInsensitively_AndExcludesTaxDepositAndPoints()
    {
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var reservationId = Guid.NewGuid();

        var tenantService = new StubTenantService { TenantId = tenantId };
        var db = new InMemoryApplicationDbContext(tenantService);

        var snapshot = new ReservationSnapshot
        {
            RentalType = RentalType.Overnight,
            StartAtUtc = DateTime.UtcNow,
            EndAtUtc = DateTime.UtcNow.AddDays(1),
            TotalAmount = 1_500_000m,
            Breakdown =
            [
                new QuoteBreakdownItemDto { Description = "Room", Quantity = 1, UnitPrice = 900_000m, Amount = 900_000m, Category = "room" },
                new QuoteBreakdownItemDto { Description = "RoomCharge", Quantity = 1, UnitPrice = 100_000m, Amount = 100_000m, Category = "roomcharge" },
                new QuoteBreakdownItemDto { Description = "Surcharge", Quantity = 1, UnitPrice = 150_000m, Amount = 150_000m, Category = "surcharge" },
                new QuoteBreakdownItemDto { Description = "Restaurant", Quantity = 1, UnitPrice = 50_000m, Amount = 50_000m, Category = "restaurant" },
                new QuoteBreakdownItemDto { Description = "ServiceCharge", Quantity = 1, UnitPrice = 20_000m, Amount = 20_000m, Category = "ServiceCharge" },
                new QuoteBreakdownItemDto { Description = "ExtraBed", Quantity = 1, UnitPrice = 100_000m, Amount = 100_000m, Category = "ExtraBed" },
                new QuoteBreakdownItemDto { Description = "Incidental", Quantity = 1, UnitPrice = 30_000m, Amount = 30_000m, Category = "Incidental" },
                new QuoteBreakdownItemDto { Description = "Other", Quantity = 1, UnitPrice = 10_000m, Amount = 10_000m, Category = "Other" },
                new QuoteBreakdownItemDto { Description = "VAT", Quantity = 1, UnitPrice = 80_000m, Amount = 80_000m, Category = "Tax" },
                new QuoteBreakdownItemDto { Description = "Deposit", Quantity = 1, UnitPrice = -200_000m, Amount = -200_000m, Category = "DepositPayment" },
                new QuoteBreakdownItemDto { Description = "Points", Quantity = 1, UnitPrice = -50_000m, Amount = -50_000m, Category = "PointsRedemption" }
            ]
        };

        db.ReservationList.Add(new Reservation
        {
            Id = reservationId,
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomId = Guid.Empty,
            ConfirmationCode = "RES-CAT02",
            GuestName = "Trần Thị Case",
            GuestEmail = "case@example.com",
            Status = ReservationStatus.Confirmed,
            CheckInDate = DateOnly.FromDateTime(DateTime.UtcNow),
            CheckOutDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1)),
            TotalAmount = 1_500_000m,
            Notes = ReservationSnapshotHelper.Serialize(snapshot),
            CreatedAtUtc = DateTime.UtcNow
        });

        var handler = new GetFolioQueryHandler(
            db,
            tenantService,
            new StubUserContext { UserId = userId, TenantId = tenantId, PropertyId = propertyId },
            new StubMembershipLookupService());

        var result = await handler.Handle(new GetFolioQuery(reservationId, propertyId), CancellationToken.None);

        Assert.Equal(1_000_000m, result.BaseRoomAmount);
        Assert.Equal(150_000m, result.SurchargesAmount);
        Assert.Equal(210_000m, result.ServicesAmount);
    }

    private sealed class StubTenantService : ICurrentTenantService
    {
        public Guid? TenantId { get; set; }
    }

    private sealed class StubUserContext : ICurrentUserContext
    {
        public Guid UserId { get; set; }
        public string Email { get; set; } = "cashier@example.com";
        public GlobalUserRole GlobalRole { get; set; } = GlobalUserRole.TenantStaff;
        public Guid? TenantId { get; set; }
        public TenantStatus? TenantStatus { get; set; } = Domain.Enums.TenantStatus.Active;
        public Guid? PropertyId { get; set; }
        public PropertyStatus? PropertyStatus { get; set; } = Domain.Enums.PropertyStatus.Active;
        public StaffRole? StaffRole { get; set; } = Domain.Enums.StaffRole.Receptionist;
        public Guid? RoleId { get; set; } = Guid.NewGuid();
        public bool IsTenantWide { get; set; } = true;
        public bool IsAuthenticated => true;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();

        public void EnsureTenantContext() { }
        public void EnsurePropertyContext() { }
        public void SetUser(Guid userId, string email, GlobalUserRole globalRole) { }
        public void SetMembershipContext(Guid tenantId, TenantStatus tenantStatus, Guid? propertyId, PropertyStatus? propertyStatus, StaffRole? staffRole, Guid? roleId, bool isTenantWide) { }
    }

    private sealed class StubMembershipLookupService : IMembershipLookupService
    {
        public Task<MembershipLookupResult> ResolveMembershipAsync(
            Guid tenantId,
            Guid userId,
            Guid? targetPropertyId,
            CancellationToken cancellationToken = default)
        {
            return Task.FromResult(MembershipLookupResult.Succeeded(
                Guid.NewGuid(),
                StaffRole.Receptionist,
                targetPropertyId,
                isTenantWide: true,
                Array.Empty<Guid>()));
        }
    }

    private sealed class NoopTransaction : IDbContextTransaction
    {
        public Guid TransactionId { get; } = Guid.NewGuid();
        public void Commit() { }
        public Task CommitAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;
        public void Dispose() { }
        public ValueTask DisposeAsync() => ValueTask.CompletedTask;
        public void Rollback() { }
        public Task RollbackAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private sealed class EfExpressionRewriter : ExpressionVisitor
    {
        private readonly IQueryable _effectiveRoot;

        private EfExpressionRewriter(IQueryable effectiveRoot) => _effectiveRoot = effectiveRoot;

        public static Expression Rewrite(Expression expression, IQueryable effectiveRoot)
            => new EfExpressionRewriter(effectiveRoot).Visit(expression);

        public static bool HasIgnoreQueryFilters(Expression expression)
        {
            var finder = new MethodFinder("IgnoreQueryFilters");
            finder.Visit(expression);
            return finder.Found;
        }

        protected override Expression VisitMethodCall(MethodCallExpression node)
        {
            if (node.Method.Name is "IgnoreQueryFilters" or "AsNoTracking" or "Include" or "ThenInclude" or "AsSplitQuery")
            {
                return Visit(node.Arguments[0]);
            }

            return base.VisitMethodCall(node);
        }

        protected override Expression VisitConstant(ConstantExpression node)
        {
            if (node.Value != null && node.Value.GetType().IsGenericType)
            {
                var genDef = node.Value.GetType().GetGenericTypeDefinition();
                if (genDef == typeof(InMemoryAsyncDbSet<>) || genDef == typeof(InMemoryAsyncQueryable<>))
                {
                    return _effectiveRoot.Expression;
                }
            }

            return base.VisitConstant(node);
        }

        private sealed class MethodFinder(string methodName) : ExpressionVisitor
        {
            public bool Found { get; private set; }

            protected override Expression VisitMethodCall(MethodCallExpression node)
            {
                if (node.Method.Name == methodName)
                {
                    Found = true;
                }
                return base.VisitMethodCall(node);
            }
        }
    }

    private sealed class InMemoryAsyncEnumerator<T>(IEnumerator<T> inner) : IAsyncEnumerator<T>
    {
        public T Current => inner.Current;
        public ValueTask<bool> MoveNextAsync() => ValueTask.FromResult(inner.MoveNext());
        public ValueTask DisposeAsync()
        {
            inner.Dispose();
            return ValueTask.CompletedTask;
        }
    }

    private sealed class InMemoryAsyncQueryProvider<TEntity>(
        List<TEntity> backingData,
        ICurrentTenantService tenantService) : IAsyncQueryProvider where TEntity : class
    {
        public IQueryable<TEntity> ResolveEffectiveQueryable(Expression expression)
        {
            var isScoped = typeof(ITenantScopedEntity).IsAssignableFrom(typeof(TEntity)) ||
                           typeof(IPropertyScopedEntity).IsAssignableFrom(typeof(TEntity));

            if (!isScoped || EfExpressionRewriter.HasIgnoreQueryFilters(expression))
            {
                return backingData.AsQueryable();
            }

            if (!tenantService.TenantId.HasValue)
            {
                return Array.Empty<TEntity>().AsQueryable();
            }

            var tenantId = tenantService.TenantId.Value;
            return backingData
                .Where(e => ((ITenantScopedEntity)e).TenantId == tenantId)
                .AsQueryable();
        }

        public IQueryable CreateQuery(Expression expression)
        {
            var elementType = expression.Type.GetGenericArguments().First();
            return (IQueryable)Activator.CreateInstance(
                typeof(InMemoryAsyncQueryable<>).MakeGenericType(elementType),
                expression, this)!;
        }

        public IQueryable<TElement> CreateQuery<TElement>(Expression expression)
            => new InMemoryAsyncQueryable<TElement>(expression, this);

        public object? Execute(Expression expression)
        {
            var effective = ResolveEffectiveQueryable(expression);
            var rewritten = EfExpressionRewriter.Rewrite(expression, effective);
            return effective.Provider.Execute(rewritten);
        }

        public TResult Execute<TResult>(Expression expression)
        {
            var effective = ResolveEffectiveQueryable(expression);
            var rewritten = EfExpressionRewriter.Rewrite(expression, effective);
            return effective.Provider.Execute<TResult>(rewritten);
        }

        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var expectedResultType = typeof(TResult).GetGenericArguments()[0];
            var effective = ResolveEffectiveQueryable(expression);
            var rewritten = EfExpressionRewriter.Rewrite(expression, effective);
            var executionResult = typeof(IQueryProvider)
                .GetMethod(nameof(IQueryProvider.Execute), 1, new[] { typeof(Expression) })!
                .MakeGenericMethod(expectedResultType)
                .Invoke(effective.Provider, new object[] { rewritten });

            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(expectedResultType)
                .Invoke(null, new[] { executionResult })!;
        }
    }

    private sealed class InMemoryAsyncQueryable<TElement>(Expression expression, IAsyncQueryProvider provider)
        : IOrderedQueryable<TElement>, IAsyncEnumerable<TElement>
    {
        Type IQueryable.ElementType => typeof(TElement);
        Expression IQueryable.Expression => expression;
        IQueryProvider IQueryable.Provider => provider;

        public IEnumerator<TElement> GetEnumerator()
            => provider.Execute<IEnumerable<TElement>>(expression).GetEnumerator();

        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        public IAsyncEnumerator<TElement> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => new InMemoryAsyncEnumerator<TElement>(GetEnumerator());
    }

    private sealed class InMemoryAsyncDbSet<TEntity> : DbSet<TEntity>, IQueryable<TEntity>, IAsyncEnumerable<TEntity>
        where TEntity : class
    {
        private readonly List<TEntity> _backingData;
        private readonly InMemoryAsyncQueryProvider<TEntity> _provider;
        private readonly Expression _expression;

        public InMemoryAsyncDbSet(List<TEntity> backingData, ICurrentTenantService tenantService)
        {
            _backingData = backingData;
            _provider = new InMemoryAsyncQueryProvider<TEntity>(backingData, tenantService);
            _expression = Expression.Constant(this);
        }

        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => null!;
        Type IQueryable.ElementType => typeof(TEntity);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;

        public IEnumerator<TEntity> GetEnumerator()
            => _provider.ResolveEffectiveQueryable(_expression).GetEnumerator();

        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        public override IAsyncEnumerator<TEntity> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => new InMemoryAsyncEnumerator<TEntity>(GetEnumerator());

        public override EntityEntry<TEntity> Add(TEntity entity)
        {
            _backingData.Add(entity);
            return null!;
        }
    }

    private sealed class InMemoryApplicationDbContext(ICurrentTenantService tenantService) : IApplicationDbContext
    {
        public List<User> UserList { get; } = [];
        public List<RefreshToken> RefreshTokenList { get; } = [];
        public List<Tenant> TenantList { get; } = [];
        public List<Property> PropertyList { get; } = [];
        public List<AccessRole> AccessRoleList { get; } = [];
        public List<PermissionFunction> PermissionFunctionList { get; } = [];
        public List<RolePermission> RolePermissionList { get; } = [];
        public List<TenantStaff> TenantStaffList { get; } = [];
        public List<RoomType> RoomTypeList { get; } = [];
        public List<Room> RoomList { get; } = [];
        public List<Reservation> ReservationList { get; } = [];
        public List<Payment> PaymentList { get; } = [];
        public List<Subscription> SubscriptionList { get; } = [];
        public List<SubscriptionPlan> SubscriptionPlanList { get; } = [];
        public List<SystemBanner> SystemBannerList { get; } = [];
        public List<PropertySurchargePolicy> SurchargePolicyList { get; } = [];
        public List<RoomTypeRate> RoomTypeRateList { get; } = [];
        public List<RoomTypeRateAudit> RoomTypeRateAuditList { get; } = [];
        public List<Invoice> InvoiceList { get; } = [];
        public List<InvoiceItem> InvoiceItemList { get; } = [];
        public List<GuestLoyaltyMembership> MembershipList { get; } = [];
        public List<LoyaltyPointTransaction> LoyaltyTxList { get; } = [];
        public List<TenantContract> TenantContractList { get; } = [];
        public List<PrintTemplateConfig> PrintTemplateList { get; } = [];
        public List<SocialIdentity> SocialIdentityList { get; } = [];
        public List<GuestReview> GuestReviewList { get; } = [];
        public List<AiUsageLog> AiUsageLogList { get; } = [];

        public DbSet<User> Users => new InMemoryAsyncDbSet<User>(UserList, tenantService);
        public DbSet<RefreshToken> RefreshTokens => new InMemoryAsyncDbSet<RefreshToken>(RefreshTokenList, tenantService);
        public DbSet<Tenant> Tenants => new InMemoryAsyncDbSet<Tenant>(TenantList, tenantService);
        public DbSet<Property> Properties => new InMemoryAsyncDbSet<Property>(PropertyList, tenantService);
        public DbSet<AccessRole> AccessRoles => new InMemoryAsyncDbSet<AccessRole>(AccessRoleList, tenantService);
        public DbSet<PermissionFunction> PermissionFunctions => new InMemoryAsyncDbSet<PermissionFunction>(PermissionFunctionList, tenantService);
        public DbSet<RolePermission> RolePermissions => new InMemoryAsyncDbSet<RolePermission>(RolePermissionList, tenantService);
        public DbSet<TenantStaff> TenantStaffMembers => new InMemoryAsyncDbSet<TenantStaff>(TenantStaffList, tenantService);
        public DbSet<RoomType> RoomTypes => new InMemoryAsyncDbSet<RoomType>(RoomTypeList, tenantService);
        public DbSet<Room> Rooms => new InMemoryAsyncDbSet<Room>(RoomList, tenantService);
        public DbSet<Reservation> Reservations => new InMemoryAsyncDbSet<Reservation>(ReservationList, tenantService);
        public DbSet<Payment> Payments => new InMemoryAsyncDbSet<Payment>(PaymentList, tenantService);
        public DbSet<Subscription> Subscriptions => new InMemoryAsyncDbSet<Subscription>(SubscriptionList, tenantService);
        public DbSet<SubscriptionPlan> SubscriptionPlans => new InMemoryAsyncDbSet<SubscriptionPlan>(SubscriptionPlanList, tenantService);
        public DbSet<SystemBanner> SystemBanners => new InMemoryAsyncDbSet<SystemBanner>(SystemBannerList, tenantService);
        public DbSet<PropertySurchargePolicy> PropertySurchargePolicies => new InMemoryAsyncDbSet<PropertySurchargePolicy>(SurchargePolicyList, tenantService);
        public DbSet<RoomTypeRate> RoomTypeRates => new InMemoryAsyncDbSet<RoomTypeRate>(RoomTypeRateList, tenantService);
        public DbSet<RoomTypeRateAudit> RoomTypeRateAudits => new InMemoryAsyncDbSet<RoomTypeRateAudit>(RoomTypeRateAuditList, tenantService);
        public DbSet<Invoice> Invoices => new InMemoryAsyncDbSet<Invoice>(InvoiceList, tenantService);
        public DbSet<InvoiceItem> InvoiceItems => new InMemoryAsyncDbSet<InvoiceItem>(InvoiceItemList, tenantService);
        public DbSet<GuestLoyaltyMembership> GuestLoyaltyMemberships => new InMemoryAsyncDbSet<GuestLoyaltyMembership>(MembershipList, tenantService);
        public DbSet<LoyaltyPointTransaction> LoyaltyPointTransactions => new InMemoryAsyncDbSet<LoyaltyPointTransaction>(LoyaltyTxList, tenantService);
        public DbSet<TenantContract> TenantContracts => new InMemoryAsyncDbSet<TenantContract>(TenantContractList, tenantService);
        public DbSet<PrintTemplateConfig> PrintTemplateConfigs => new InMemoryAsyncDbSet<PrintTemplateConfig>(PrintTemplateList, tenantService);
        public DbSet<SocialIdentity> SocialIdentities => new InMemoryAsyncDbSet<SocialIdentity>(SocialIdentityList, tenantService);
        public DbSet<GuestReview> GuestReviews => new InMemoryAsyncDbSet<GuestReview>(GuestReviewList, tenantService);
        public DbSet<AiUsageLog> AiUsageLogs => new InMemoryAsyncDbSet<AiUsageLog>(AiUsageLogList, tenantService);

        public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
            => Task.FromResult<IDbContextTransaction>(new NoopTransaction());
        public Task LockUserRowAsync(Guid userId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<int> UpdateRoomStatusAtomicAsync(Guid roomId, Guid tenantId, Guid propertyId, RoomStatus expectedOldStatus, RoomStatus newStatus, DateTime updatedAtUtc, CancellationToken cancellationToken = default) => Task.FromResult(1);
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(1);
    }
}
