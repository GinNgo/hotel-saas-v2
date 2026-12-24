using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reports.Queries.GetAiRevenueSummary;
using HotelSaas.Application.Reports.Queries.GetRevenueSummary;
using HotelSaas.Application.Reports.Queries.GetPmsKpi;
using HotelSaas.Application.Reports.Queries.GetGroupAnalytics;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;
using Xunit;

namespace HotelSaas.Application.Tests.Reports;

/// <summary>
/// Verifies SQL-grouped revenue summary calculations and deterministic AI revenue comparison insights.
/// </summary>
public sealed class RevenueSummaryAndAiSummaryTests
{
    #region In-Memory EF & Context Test Stubs

    private interface IRootDbSet
    {
        Expression RootExpression { get; }
    }

    private interface IWrappedQueryable
    {
        Expression InnerExpression { get; }
    }

    private sealed class FakeAsyncQueryProvider<TEntity> : IAsyncQueryProvider
    {
        private readonly IQueryable _source;

        public FakeAsyncQueryProvider(IQueryable source) => _source = source;

        public IQueryable CreateQuery(Expression expression)
        {
            var elementType = expression.Type.GetGenericArguments().FirstOrDefault() ?? typeof(TEntity);
            var queryableType = typeof(FakeAsyncQueryable<>).MakeGenericType(elementType);
            return (IQueryable)Activator.CreateInstance(queryableType, expression, this)!;
        }

        public IQueryable<TElement> CreateQuery<TElement>(Expression expression) =>
            new FakeAsyncQueryable<TElement>(expression, this);

        public object? Execute(Expression expression) =>
            _source.Provider.Execute(EfExpressionStripper.Rewrite(expression));

        public TResult Execute<TResult>(Expression expression) =>
            _source.Provider.Execute<TResult>(EfExpressionStripper.Rewrite(expression));

        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var rewritten = EfExpressionStripper.Rewrite(expression);
            var resultType = typeof(TResult);
            if (resultType.IsGenericType && resultType.GetGenericTypeDefinition() == typeof(Task<>))
            {
                var innerType = resultType.GetGenericArguments()[0];
                var executionResult = typeof(IQueryProvider)
                    .GetMethod(nameof(IQueryProvider.Execute), 1, new[] { typeof(Expression) })!
                    .MakeGenericMethod(innerType)
                    .Invoke(_source.Provider, new object[] { rewritten });

                return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                    .MakeGenericMethod(innerType)
                    .Invoke(null, new[] { executionResult })!;
            }

            return _source.Provider.Execute<TResult>(rewritten);
        }
    }

    private sealed class FakeAsyncQueryable<T> : IOrderedQueryable<T>, IAsyncEnumerable<T>, IWrappedQueryable
    {
        private readonly Expression _expression;
        private readonly IQueryProvider _provider;

        public FakeAsyncQueryable(Expression expression, IQueryProvider provider)
        {
            _expression = expression;
            _provider = provider;
        }

        public Expression InnerExpression => _expression;
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;

        public IEnumerator<T> GetEnumerator() =>
            _provider.Execute<IEnumerable<T>>(_expression).GetEnumerator();

        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        public IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return new FakeAsyncEnumerator<T>(GetEnumerator());
        }
    }

    private sealed class EfExpressionStripper : ExpressionVisitor
    {
        public static Expression Rewrite(Expression expression) => new EfExpressionStripper().Visit(expression);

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
            if (node.Value is IRootDbSet dbSet)
            {
                return dbSet.RootExpression;
            }

            if (node.Value is IWrappedQueryable wrapped)
            {
                return Visit(wrapped.InnerExpression);
            }

            return base.VisitConstant(node);
        }
    }

    private sealed class FakeAsyncEnumerator<T> : IAsyncEnumerator<T>
    {
        private readonly IEnumerator<T> _inner;
        public FakeAsyncEnumerator(IEnumerator<T> inner) => _inner = inner;
        public T Current => _inner.Current;
        public ValueTask DisposeAsync() { _inner.Dispose(); return ValueTask.CompletedTask; }
        public ValueTask<bool> MoveNextAsync() => new(_inner.MoveNext());
    }

    private sealed class FakeDbSet<T> : DbSet<T>, IOrderedQueryable<T>, IAsyncEnumerable<T>, IRootDbSet where T : class
    {
        public List<T> Items { get; }
        private readonly IQueryable<T> _queryable;
        private readonly FakeAsyncQueryProvider<T> _provider;

        public FakeDbSet(IEnumerable<T>? seed = null)
        {
            Items = seed != null ? seed.ToList() : new List<T>();
            _queryable = Items.AsQueryable();
            _provider = new FakeAsyncQueryProvider<T>(_queryable);
        }

        public Expression RootExpression => _queryable.Expression;
        public override IEntityType EntityType => null!;
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _queryable.Expression;
        IQueryProvider IQueryable.Provider => _provider;

        public override EntityEntry<T> Add(T entity)
        {
            Items.Add(entity);
            return null!;
        }

        public override void AddRange(params T[] entities) => Items.AddRange(entities);
        public override void AddRange(IEnumerable<T> entities) => Items.AddRange(entities);

        public override IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return new FakeAsyncEnumerator<T>(Items.GetEnumerator());
        }

        IEnumerator<T> IEnumerable<T>.GetEnumerator() => Items.GetEnumerator();
        IEnumerator IEnumerable.GetEnumerator() => Items.GetEnumerator();
    }

    private sealed class FakeReportsDbContext : IApplicationDbContext
    {
        public FakeDbSet<Property> PropertiesSet { get; } = new();
        public FakeDbSet<RoomType> RoomTypesSet { get; } = new();
        public FakeDbSet<Room> RoomsSet { get; } = new();
        public FakeDbSet<Reservation> ReservationsSet { get; } = new();
        public FakeDbSet<Payment> PaymentsSet { get; } = new();
        public FakeDbSet<Invoice> InvoicesSet { get; } = new();
        public FakeDbSet<InvoiceItem> InvoiceItemsSet { get; } = new();

        public DbSet<AuditLog> AuditLogs { get; } = new FakeDbSet<AuditLog>();
        public DbSet<Property> Properties => PropertiesSet;
        public DbSet<RoomType> RoomTypes => RoomTypesSet;
        public DbSet<Room> Rooms => RoomsSet;
        public DbSet<Reservation> Reservations => ReservationsSet;
        public DbSet<Payment> Payments => PaymentsSet;
        public DbSet<Invoice> Invoices => InvoicesSet;
        public DbSet<InvoiceItem> InvoiceItems => InvoiceItemsSet;

        public DbSet<User> Users => throw new NotImplementedException();
        public DbSet<RefreshToken> RefreshTokens => throw new NotImplementedException();
        public DbSet<Tenant> Tenants => throw new NotImplementedException();
        public DbSet<AccessRole> AccessRoles => throw new NotImplementedException();
        public DbSet<PermissionFunction> PermissionFunctions => throw new NotImplementedException();
        public DbSet<RolePermission> RolePermissions => throw new NotImplementedException();
        public DbSet<TenantStaff> TenantStaffMembers => throw new NotImplementedException();
        public DbSet<Subscription> Subscriptions => throw new NotImplementedException();
        public DbSet<SubscriptionPlan> SubscriptionPlans => throw new NotImplementedException();
        public DbSet<SystemBanner> SystemBanners => throw new NotImplementedException();
        public DbSet<PropertySurchargePolicy> PropertySurchargePolicies => throw new NotImplementedException();
        public DbSet<RoomTypeRate> RoomTypeRates => throw new NotImplementedException();
        public DbSet<RoomTypeRateAudit> RoomTypeRateAudits => throw new NotImplementedException();
        public DbSet<GuestLoyaltyMembership> GuestLoyaltyMemberships => throw new NotImplementedException();
        public DbSet<LoyaltyPointTransaction> LoyaltyPointTransactions => throw new NotImplementedException();
        public DbSet<TenantContract> TenantContracts => throw new NotImplementedException();
        public DbSet<PrintTemplateConfig> PrintTemplateConfigs => throw new NotImplementedException();
        public DbSet<SocialIdentity> SocialIdentities => throw new NotImplementedException();
        public DbSet<GuestReview> GuestReviews => throw new NotImplementedException();
        public DbSet<AiUsageLog> AiUsageLogs => throw new NotImplementedException();

        public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default) =>
            throw new NotImplementedException();
        public Task LockUserRowAsync(Guid userId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<int> UpdateRoomStatusAtomicAsync(
            Guid roomId, Guid tenantId, Guid propertyId, RoomStatus expectedOldStatus, RoomStatus newStatus, DateTime updatedAtUtc, CancellationToken cancellationToken = default) =>
            Task.FromResult(1);
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(1);
    }

    private sealed class FakeCurrentUserContext : ICurrentUserContext
    {
        public Guid UserId { get; init; } = Guid.NewGuid();
        public string Email { get; init; } = "gm@hotel.test";
        public GlobalUserRole GlobalRole { get; init; } = GlobalUserRole.TenantStaff;
        public Guid? TenantId { get; init; }
        public TenantStatus? TenantStatus { get; init; } = Domain.Enums.TenantStatus.Active;
        public Guid? PropertyId { get; init; }
        public PropertyStatus? PropertyStatus { get; init; } = Domain.Enums.PropertyStatus.Active;
        public StaffRole? StaffRole { get; init; } = Domain.Enums.StaffRole.Manager;
        public Guid? RoleId { get; init; } = Guid.NewGuid();
        public bool IsTenantWide { get; init; }
        public bool IsAuthenticated { get; init; } = true;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; init; } = Array.Empty<Guid>();

        public void EnsureTenantContext()
        {
            if (TenantId is null)
            {
                throw new ForbiddenException("ERR_TENANT_REQUIRED", "Missing tenant context.");
            }
        }

        public void EnsurePropertyContext()
        {
            EnsureTenantContext();
            if (PropertyId is null)
            {
                throw new ForbiddenException("ERR_PROPERTY_REQUIRED", "Missing property context.");
            }
        }

        public void SetUser(Guid userId, string email, GlobalUserRole globalRole) { }
        public void SetMembershipContext(
            Guid tenantId, TenantStatus tenantStatus, Guid? propertyId, PropertyStatus? propertyStatus, StaffRole? staffRole, Guid? roleId, bool isTenantWide) { }
    }

    #endregion

    private sealed class GroupScope(Guid tenantId) : ICurrentTenantService, ICurrentPropertyService
    {
        public Guid? TenantId { get; set; } = tenantId;
        public Guid? PropertyId { get; set; }
        public Guid? HeaderPropertyId { get; set; }
        public Guid? TokenPropertyId { get; set; }
        public bool IsTenantWide { get; set; } = true;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = [];
    }

    [Fact]
    public async Task RevenueSummary_AllocatesOverlappingNightsAndSameDayStaysOnly()
    {
        var tenant = Guid.NewGuid();
        var branch = Guid.NewGuid();
        var start = new DateOnly(2026, 11, 10);
        var db = new FakeReportsDbContext();
        Reservation Stay(int arrival, int departure, decimal amount) => new()
        {
            Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch, Status = ReservationStatus.CheckedOut,
            CheckInDate = start.AddDays(arrival), CheckOutDate = start.AddDays(departure), TotalAmount = amount
        };
        db.ReservationsSet.AddRange(Stay(-2, 0, 900m), Stay(-1, 2, 100m), Stay(1, 3, 200m), Stay(0, 0, 40m));
        var user = new FakeCurrentUserContext { TenantId = tenant, PropertyId = branch };
        var result = await new GetRevenueSummaryQueryHandler(db, user)
            .Handle(new GetRevenueSummaryQuery(start, start.AddDays(1)), CancellationToken.None);

        Assert.Equal(207m, result.TotalRevenue);
        Assert.Equal(3, result.TotalBookings);
        Assert.Equal(69m, result.AverageBookingValue);
        Assert.Equal(new[] { 73m, 134m }, result.DailySeries.Select(day => day.Revenue));
        Assert.Equal(new[] { 2, 2 }, result.DailySeries.Select(day => day.BookingsCount));
    }

    [Fact]
    public async Task GroupAnalytics_CurrentOccupancyIsIndependentOfReportingDates()
    {
        var tenant = Guid.NewGuid();
        var branch = Guid.NewGuid();
        var room = Guid.NewGuid();
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
        var db = new FakeReportsDbContext();
        db.PropertiesSet.Add(new Property { Id = branch, TenantId = tenant, Name = "Branch" });
        db.RoomsSet.AddRange(
            new Room { Id = room, PropertyId = branch, TenantId = tenant, Status = RoomStatus.Occupied },
            new Room { Id = Guid.NewGuid(), PropertyId = branch, TenantId = tenant });
        db.ReservationsSet.Add(new Reservation
        {
            TenantId = tenant, PropertyId = branch, RoomId = room, Status = ReservationStatus.CheckedIn,
            CheckInDate = today, CheckOutDate = today.AddDays(1), TotalAmount = 500m
        });
        var scope = new GroupScope(tenant);
        var handler = new GetGroupAnalyticsQueryHandler(db, scope, scope);
        foreach (var day in new[] { today.AddDays(-60), today })
        {
            var report = await handler.Handle(new GetGroupAnalyticsQuery(day, day), CancellationToken.None);
            var property = Assert.Single(report.Data!.Properties);
            Assert.Equal(1, property.OccupiedRooms);
            Assert.Equal(1, property.AvailableRooms);
            Assert.Equal(day == today ? 1 : 0, property.TotalSoldNights);
            Assert.Equal(day == today ? 500m : 0m, property.Revenue);
        }
    }

    [Fact]
    public async Task BothReports_PaymentsIncludeVietnamMidnightAndExcludeNextMidnight()
    {
        var tenant = Guid.NewGuid();
        var branch = Guid.NewGuid();
        var day = new DateOnly(2026, 11, 10);
        var start = new DateTime(2026, 11, 9, 17, 0, 0, DateTimeKind.Utc);
        var db = new FakeReportsDbContext();
        db.PropertiesSet.Add(new Property { Id = branch, TenantId = tenant, Name = "Branch" });
        Payment Cash(DateTime time, decimal amount) => new()
        {
            Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch, Status = PaymentStatus.Completed,
            Method = PaymentMethod.Cash, Amount = amount, PaidAtUtc = time
        };
        db.PaymentsSet.AddRange(Cash(start.AddSeconds(-1), 10), Cash(start, 20),
            Cash(start.AddDays(1).AddSeconds(-1), 40), Cash(start.AddDays(1), 80));
        var user = new FakeCurrentUserContext { TenantId = tenant, PropertyId = branch };
        var summary = await new GetRevenueSummaryQueryHandler(db, user)
            .Handle(new GetRevenueSummaryQuery(day, day), CancellationToken.None);
        var scope = new GroupScope(tenant);
        var group = await new GetGroupAnalyticsQueryHandler(db, scope, scope)
            .Handle(new GetGroupAnalyticsQuery(day, day), CancellationToken.None);

        Assert.Equal(2, summary.PaymentBreakdown.Sum(p => p.Count));
        Assert.Equal(60m, summary.PaymentBreakdown.Sum(p => p.Amount));
        Assert.Equal(2, group.Data!.PaymentDistribution.Sum(p => p.Count));
        Assert.Equal(60m, group.Data!.PaymentDistribution.Sum(p => p.Amount));
    }

    [Fact]
    public async Task GetRevenueSummary_GroupedQueriesComputeTotalsPaymentBreakdownAndDailySeries()
    {
        var tenantId = Guid.NewGuid();
        var branchAId = Guid.NewGuid();
        var branchBId = Guid.NewGuid();
        var rtStandardId = Guid.NewGuid();
        var rtSuiteId = Guid.NewGuid();
        var room1Id = Guid.NewGuid();
        var room2Id = Guid.NewGuid();

        var db = new FakeReportsDbContext();
        db.RoomsSet.AddRange(
            new Room { Id = room1Id, TenantId = tenantId, PropertyId = branchAId, RoomTypeId = rtStandardId, RoomNumber = "101" },
            new Room { Id = room2Id, TenantId = tenantId, PropertyId = branchAId, RoomTypeId = rtSuiteId, RoomNumber = "201" });

        var res1Id = Guid.NewGuid();
        var res2Id = Guid.NewGuid();
        var resCancelledId = Guid.NewGuid();
        var resOtherBranchId = Guid.NewGuid();

        db.ReservationsSet.AddRange(
            new Reservation
            {
                Id = res1Id,
                TenantId = tenantId,
                PropertyId = branchAId,
                RoomId = room1Id,
                CheckInDate = new DateOnly(2026, 11, 10),
                CheckOutDate = new DateOnly(2026, 11, 12),
                TotalAmount = 1_200_000m,
                Status = ReservationStatus.CheckedOut,
                CreatedAtUtc = new DateTime(2026, 11, 10, 4, 0, 0, DateTimeKind.Utc)
            },
            new Reservation
            {
                Id = res2Id,
                TenantId = tenantId,
                PropertyId = branchAId,
                RoomId = room2Id,
                CheckInDate = new DateOnly(2026, 11, 11),
                CheckOutDate = new DateOnly(2026, 11, 12),
                TotalAmount = 1_000_000m,
                Status = ReservationStatus.Confirmed,
                CreatedAtUtc = new DateTime(2026, 11, 11, 6, 0, 0, DateTimeKind.Utc)
            },
            new Reservation
            {
                Id = resCancelledId,
                TenantId = tenantId,
                PropertyId = branchAId,
                RoomId = room1Id,
                CheckInDate = new DateOnly(2026, 11, 10),
                CheckOutDate = new DateOnly(2026, 11, 11),
                TotalAmount = 999_000m,
                Status = ReservationStatus.Cancelled,
                CreatedAtUtc = new DateTime(2026, 11, 10, 8, 0, 0, DateTimeKind.Utc)
            },
            new Reservation
            {
                Id = resOtherBranchId,
                TenantId = tenantId,
                PropertyId = branchBId,
                RoomId = Guid.NewGuid(),
                CheckInDate = new DateOnly(2026, 11, 10),
                CheckOutDate = new DateOnly(2026, 11, 11),
                TotalAmount = 5_000_000m,
                Status = ReservationStatus.CheckedOut,
                CreatedAtUtc = new DateTime(2026, 11, 10, 5, 0, 0, DateTimeKind.Utc)
            });

        db.PaymentsSet.AddRange(
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchAId, ReservationId = res1Id, Amount = 1_200_000m, Method = PaymentMethod.VNPay, Status = PaymentStatus.Completed, PaidAtUtc = new DateTime(2026, 11, 10, 5, 0, 0, DateTimeKind.Utc) },
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchAId, ReservationId = res2Id, Amount = 500_000m, Method = PaymentMethod.Cash, Status = PaymentStatus.Completed, PaidAtUtc = new DateTime(2026, 11, 11, 7, 0, 0, DateTimeKind.Utc) },
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchAId, ReservationId = resCancelledId, Amount = 500_000m, Method = PaymentMethod.Cash, Status = PaymentStatus.Refunded, PaidAtUtc = new DateTime(2026, 11, 10, 9, 0, 0, DateTimeKind.Utc) });

        var handler = new GetRevenueSummaryQueryHandler(
            db,
            new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchAId, IsTenantWide = false });

        var result = await handler.Handle(
            new GetRevenueSummaryQuery(
                FromDate: new DateOnly(2026, 11, 10),
                ToDate: new DateOnly(2026, 11, 11)),
            CancellationToken.None);

        Assert.Equal(2_200_000m, result.TotalRevenue);
        Assert.Equal(2, result.TotalBookings);
        Assert.Equal(1_100_000m, result.AverageBookingValue);
        Assert.Equal(2, result.PaymentBreakdown.Count(p => p.Count > 0));
        Assert.Equal(1_700_000m, result.PaymentBreakdown.Sum(p => p.Amount));
        Assert.Contains(result.PaymentBreakdown, p => p.Method == nameof(PaymentMethod.VNPay) && p.Amount == 1_200_000m);
        Assert.Contains(result.PaymentBreakdown, p => p.Method == "Tiền mặt (Cash)" && p.Amount == 500_000m);
        Assert.Equal(2, result.DailySeries.Count);
        Assert.Equal(600_000m, result.DailySeries[0].Revenue); // 1.2M / 2 nights -> 600k on 10 Nov
        Assert.Equal(1_600_000m, result.DailySeries[1].Revenue); // 600k (10->12) + 1.0M (11->12) on 11 Nov
    }

    [Fact]
    public async Task GetAiRevenueSummary_ComparesAgainstPreviousPeriod_AndHandlesZeroBookingsGracefully()
    {
        var tenantId = Guid.NewGuid();
        var branchAId = Guid.NewGuid();
        var branchBId = Guid.NewGuid();
        var room1Id = Guid.NewGuid();

        var db = new FakeReportsDbContext();
        db.RoomsSet.Add(new Room { Id = room1Id, TenantId = tenantId, PropertyId = branchAId, RoomTypeId = Guid.NewGuid(), RoomNumber = "101" });

        // Previous period: Nov 8 - Nov 9 (1 night = 1,000,000 VND)
        // Current period:  Nov 10 - Nov 11 (2 nights = 3,000,000 VND -> +200% revenue, +100% bookings)
        db.ReservationsSet.AddRange(
            new Reservation
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                PropertyId = branchAId,
                RoomId = room1Id,
                CheckInDate = new DateOnly(2026, 11, 8),
                CheckOutDate = new DateOnly(2026, 11, 9),
                TotalAmount = 1_000_000m,
                Status = ReservationStatus.CheckedOut
            },
            new Reservation
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                PropertyId = branchAId,
                RoomId = room1Id,
                CheckInDate = new DateOnly(2026, 11, 10),
                CheckOutDate = new DateOnly(2026, 11, 12),
                TotalAmount = 3_000_000m,
                Status = ReservationStatus.CheckedOut
            },
            // Branch B reservation MUST be excluded for branch-scoped user
            new Reservation
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                PropertyId = branchBId,
                RoomId = Guid.NewGuid(),
                CheckInDate = new DateOnly(2026, 11, 10),
                CheckOutDate = new DateOnly(2026, 11, 11),
                TotalAmount = 8_000_000m,
                Status = ReservationStatus.CheckedOut
            });

        var branchHandler = new GetAiRevenueSummaryQueryHandler(
            db,
            new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchAId, IsTenantWide = false });

        var compared = await branchHandler.Handle(
            new GetAiRevenueSummaryQuery(new DateOnly(2026, 11, 10), new DateOnly(2026, 11, 11)),
            CancellationToken.None);

        Assert.Equal(3_000_000m, compared.Metrics.Revenue);
        Assert.Equal(1_000_000m, compared.Comparison.PreviousPeriod.Revenue);
        Assert.Equal(200.0m, compared.Comparison.PercentageChange.Revenue);
        Assert.True(compared.IsFallback);
        Assert.NotEmpty(compared.Summary);
        Assert.NotEmpty(compared.Highlights);
        Assert.NotEmpty(compared.Recommendations);

        // Zero-booking window should not divide by zero or fail
        var emptyPeriod = await branchHandler.Handle(
            new GetAiRevenueSummaryQuery(new DateOnly(2026, 12, 1), new DateOnly(2026, 12, 3)),
            CancellationToken.None);

        Assert.Equal(0m, emptyPeriod.Metrics.Revenue);
        Assert.Equal(0, emptyPeriod.Metrics.Bookings);
        Assert.Null(emptyPeriod.Comparison.PercentageChange.Revenue);

        // Unauthorized cross-branch access MUST fail closed
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            branchHandler.Handle(
                new GetAiRevenueSummaryQuery(new DateOnly(2026, 11, 10), new DateOnly(2026, 11, 11), PropertyId: branchBId),
                CancellationToken.None));
    }

    /// <summary>Only eligible priority codes can reorder scoped actions, without altering financial metrics.</summary>
    [Theory]
    [InlineData("monitor_revpar", true)]
    [InlineData("review_cancellations", false)]
    [InlineData(null, false)]
    public async Task PriorityIsExplicitScopedAndAllowListed(string? priority, bool valid)
    {
        var tenantId = Guid.NewGuid();
        var branch = Guid.NewGuid();
        var room = new Room { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branch, RoomNumber = "101" };
        var db = new FakeReportsDbContext();
        db.RoomsSet.Add(room);
        var start = new DateOnly(2026, 11, 10);
        db.ReservationsSet.AddRange(new Reservation
        {
            Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branch, RoomId = room.Id,
            CheckInDate = start, CheckOutDate = start.AddDays(1),
            Status = ReservationStatus.CheckedOut, TotalAmount = 968_000m
        });
        var client = new PriorityClient(priority);
        var handler = new GetAiRevenueSummaryQueryHandler(db,
            new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branch, IsTenantWide = false }, client);
        var query = new GetAiRevenueSummaryQuery(start, start);
        var baseline = await handler.Handle(query, default);
        await Assert.ThrowsAsync<ForbiddenException>(() => handler.Handle(
            query with { Prioritize = true, PropertyId = Guid.NewGuid() }, default));
        var empty = await handler.Handle(new(start.AddDays(3), start.AddDays(3), Prioritize: true), default);
        Assert.True(empty.IsFallback);
        Assert.Null(client.Request);

        var result = await handler.Handle(query with { Prioritize = true }, default);
        var request = Assert.IsType<GeminiStructuredRequest>(client.Request);
        using var trends = JsonDocument.Parse(request.Prompt);
        Assert.Equal(6, trends.RootElement.EnumerateObject().Count());
        Assert.All(trends.RootElement.EnumerateObject(), field => Assert.Contains(field.Value.GetString(), new[] { "up", "flat", "down" }));
        Assert.DoesNotContain("review_cancellations", request.ResponseSchema.ToString());
        Assert.Equal(baseline.Metrics, result.Metrics);
        Assert.Equal(baseline.Comparison, result.Comparison);
        Assert.Equal(baseline.Summary, result.Summary);
        Assert.Equal(!valid, result.IsFallback);
        Assert.Equal(valid ? "gemini-test" : "deterministic", result.ModelUsed);
        Assert.Equal(valid ? baseline.Recommendations.Reverse().ToArray() : baseline.Recommendations.ToArray(),
            result.Recommendations.ToArray());
    }

    [Theory]
    [InlineData(7)]
    [InlineData(30)]
    public async Task NewRoomsAndHourlySalesHaveIdenticalPmsAndComparisonMetrics(int days)
    {
        var tenant = Guid.NewGuid();
        var branch = Guid.NewGuid();
        var day = new DateOnly(2026, 12, 24);
        var db = new FakeReportsDbContext();
        var user = new FakeCurrentUserContext { TenantId = tenant, PropertyId = branch, IsTenantWide = false };
        for (var i = 0; i < 3; i++)
        {
            var room = new Room { Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch, IsActive = true };
            db.RoomsSet.Add(room);
            db.AuditLogs.Add(new AuditLog
            {
                TenantId = tenant, PropertyId = branch, EntityName = nameof(Room), EntityId = room.Id,
                Action = AuditActions.Create, CreatedAtUtc = day.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc)
            });
            if (i == 2) continue;
            db.ReservationsSet.Add(new Reservation
            {
                Id = Guid.NewGuid(), TenantId = tenant, PropertyId = branch, RoomId = room.Id,
                Status = ReservationStatus.CheckedOut, CheckInDate = day, CheckOutDate = day.AddDays(1 - i),
                TotalAmount = i == 0 ? 640_000m : 150_000m,
                Notes = i == 0
                    ? """{"Breakdown":[{"Category":"Room","Amount":500000},{"Category":"Service","Amount":35000},{"Category":"Minibar","Amount":80000},{"Category":"Surcharge","Amount":25000}]}"""
                    : """{"RentalType":1}"""
            });
        }

        var from = day.AddDays(1 - days);
        var pms = await new GetPmsKpiQueryHandler(db, user).Handle(new(from, day), default);
        var ai = await new GetAiRevenueSummaryQueryHandler(db, user).Handle(new(from, day), default);
        Assert.Equal(3, pms.TotalAvailableNights);
        Assert.Equal(2, pms.TotalSoldNights);
        Assert.Equal(1, pms.HourlyBookings);
        Assert.Equal(150_000m, pms.HourlyRoomRevenue);
        Assert.Equal(650_000m, pms.RoomRevenue);
        Assert.Equal(140_000m, pms.NonRoomRevenue);
        Assert.Equal(790_000m, pms.TotalRevenue);
        Assert.Equal(325_000m, pms.AverageDailyRate);
        Assert.Equal(216_667m, pms.RevPAR);
        Assert.Equal(66.7m, ai.Metrics.Occupancy);
        Assert.Equal(pms.TotalRevenue, ai.Metrics.Revenue);
        Assert.Equal(pms.AverageDailyRate, ai.Metrics.Adr);
        Assert.Equal(pms.RevPAR, ai.Metrics.RevPar);
        Assert.Equal(0m, ai.Comparison.PreviousPeriod.Occupancy);
    }

    private sealed class PriorityClient(string? priority) : IGeminiAiClient
    {
        public bool IsAvailable => true;
        public GeminiStructuredRequest? Request { get; private set; }

        public Task<GeminiCallResult<T>> GenerateStructuredJsonAsync<T>(
            GeminiStructuredRequest request, CancellationToken cancellationToken = default)
        {
            Request = request;
            return Task.FromResult(new GeminiCallResult<T>
            {
                ModelUsed = "gemini-test",
                Success = priority != null,
                Value = JsonSerializer.Deserialize<T>(JsonSerializer.Serialize(new { priority }), JsonSerializerOptions.Web)
            });
        }

        public Task<GeminiCallResult> GenerateGroundedReplyAsync(
            GeminiReplyRequest request, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("A financial report must never accept free-form model output.");
    }
}
