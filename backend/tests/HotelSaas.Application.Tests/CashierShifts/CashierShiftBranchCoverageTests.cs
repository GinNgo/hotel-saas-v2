using System.Linq.Expressions;
using System.Reflection;
using HotelSaas.Application.CashierShifts;
using HotelSaas.Application.CashierShifts.Commands.CloseCashierShift;
using HotelSaas.Application.CashierShifts.Commands.OpenCashierShift;
using HotelSaas.Application.CashierShifts.Queries.GetCashierShiftHistory;
using HotelSaas.Application.CashierShifts.Queries.GetCurrentCashierShift;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Query;

namespace HotelSaas.Application.Tests.CashierShifts;

/// <summary>
/// High-value branch coverage tests for CashierShift guards, fallback naming,
/// shift-code collision resolution, sorting/search filters, authorization boundaries,
/// and reconciliation input validation edge cases.
/// </summary>
public sealed class CashierShiftBranchCoverageTests
{
    private readonly Guid _tenantId = Guid.NewGuid();
    private readonly Guid _propertyId = Guid.NewGuid();
    private readonly Guid _cashierId = Guid.NewGuid();
    private readonly CurrentTenantService _tenant = new();
    private readonly CurrentPropertyService _property = new();
    private readonly CurrentUserContext _user;
    private readonly IApplicationDbContext _db = DispatchProxy.Create<IApplicationDbContext, ShiftDbProxy>();

    private ShiftDbProxy Data => (ShiftDbProxy)_db;

    public CashierShiftBranchCoverageTests()
    {
        _tenant.TenantId = _tenantId;
        _property.PropertyId = _propertyId;
        _user = new CurrentUserContext(_tenant, _property);
        _user.SetUser(_cashierId, "cashier.a@luxestay.test", GlobalUserRole.TenantStaff);
        _user.SetMembershipContext(_tenantId, TenantStatus.Active, _propertyId, PropertyStatus.Active,
            StaffRole.Receptionist, Guid.NewGuid(), isTenantWide: false);
        Data.Properties.Add(new Property { Id = _propertyId, TenantId = _tenantId, Name = "LuxeStay Central" });
    }

    // ── OpenCashierShiftCommandHandler guards & fallbacks ────────────────────

    [Theory]
    [InlineData("missing-tenant")]
    [InlineData("missing-property")]
    [InlineData("missing-user")]
    public async Task OpenShift_MissingContext_ThrowsFailClosedException(string fault)
    {
        switch (fault)
        {
            case "missing-tenant":
                _tenant.TenantId = null;
                _user.TenantId = null;
                break;
            case "missing-property":
                _property.PropertyId = null;
                _user.PropertyId = null;
                break;
            case "missing-user":
                _user.UserId = Guid.Empty;
                break;
        }

        var handler = new OpenCashierShiftCommandHandler(_db, _tenant, _property, _user);
        if (fault == "missing-property")
        {
            var ex = await Assert.ThrowsAsync<BadRequestException>(() =>
                handler.Handle(new OpenCashierShiftCommand { OpeningFloatVnd = 500_000m }, default));
            Assert.Equal("ERR_PROPERTY_REQUIRED", ex.ErrorCode);
        }
        else
        {
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                handler.Handle(new OpenCashierShiftCommand { OpeningFloatVnd = 500_000m }, default));
        }
    }

    [Fact]
    public async Task OpenShift_PropertyNotFound_ThrowsNotFoundException()
    {
        Data.Properties.Clear();
        var handler = new OpenCashierShiftCommandHandler(_db, _tenant, _property, _user);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            handler.Handle(new OpenCashierShiftCommand { OpeningFloatVnd = 100_000m }, default));
    }

    [Fact]
    public async Task OpenShift_ResolvesCashierNameFallbacks_AndHandlesSameDayShiftCodeCollision()
    {
        var todayCode = $"SH-{DateTime.UtcNow:yyyyMMdd}-02";
        // Seed 1 closed shift today whose ShiftCode already collides with todayCount + 1 = 02
        Data.CashierShifts.Add(new CashierShift
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            CashierUserId = Guid.NewGuid(),
            CashierName = "Earlier Shift",
            ShiftCode = todayCode,
            OpenedAtUtc = DateTime.UtcNow.Date.AddMinutes(5),
            Status = CashierShiftStatus.Closed
        });

        // 1. User row absent -> falls back to _userContext.Email; blank notes trimmed to null
        var handler = new OpenCashierShiftCommandHandler(_db, _tenant, _property, _user, auditLogService: null);
        var first = await handler.Handle(new OpenCashierShiftCommand
        {
            OpeningFloatVnd = 500_000m,
            HandoverNotes = "   "
        }, default);

        Assert.Equal("cashier.a@luxestay.test", first.CashierName);
        Assert.Null(first.HandoverNotes);
        Assert.NotEqual(todayCode, first.ShiftCode);
        Assert.StartsWith($"SH-{DateTime.UtcNow:yyyyMMdd}-", first.ShiftCode);

        // 2. Both FullName and Email blank -> falls back to "Thu ngân"
        var otherCashierId = Guid.NewGuid();
        _user.SetUser(otherCashierId, "   ", GlobalUserRole.TenantStaff);
        var second = await handler.Handle(new OpenCashierShiftCommand { OpeningFloatVnd = 0m }, default);
        Assert.Equal("Thu ngân", second.CashierName);
    }

    // ── CloseCashierShiftCommandHandler guards & authorization ───────────────

    [Theory]
    [InlineData("missing-tenant")]
    [InlineData("missing-property")]
    [InlineData("missing-user")]
    public async Task CloseShift_MissingContext_ThrowsFailClosedException(string fault)
    {
        switch (fault)
        {
            case "missing-tenant":
                _tenant.TenantId = null;
                _user.TenantId = null;
                break;
            case "missing-property":
                _property.PropertyId = null;
                _user.PropertyId = null;
                break;
            case "missing-user":
                _user.UserId = Guid.Empty;
                break;
        }

        var handler = new CloseCashierShiftCommandHandler(_db, _tenant, _property, _user);
        if (fault == "missing-property")
        {
            var ex = await Assert.ThrowsAsync<BadRequestException>(() =>
                handler.Handle(new CloseCashierShiftCommand { ShiftId = Guid.NewGuid(), ActualCountedCashVnd = 0m }, default));
            Assert.Equal("ERR_PROPERTY_REQUIRED", ex.ErrorCode);
        }
        else
        {
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
                handler.Handle(new CloseCashierShiftCommand { ShiftId = Guid.NewGuid(), ActualCountedCashVnd = 0m }, default));
        }
    }

    [Fact]
    public async Task CloseShift_NotFoundOrAnotherCashierWithoutManagerPrivilege_ThrowsExpectedErrors()
    {
        var handler = new CloseCashierShiftCommandHandler(_db, _tenant, _property, _user);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            handler.Handle(new CloseCashierShiftCommand { ShiftId = Guid.NewGuid(), ActualCountedCashVnd = 0m }, default));

        var foreignShift = new CashierShift
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            CashierUserId = Guid.NewGuid(), // different cashier
            CashierName = "Other Receptionist",
            ShiftCode = "SH-OTHER-01",
            OpenedAtUtc = DateTime.UtcNow.AddMinutes(30), // future timestamp tests utcNow < OpenedAtUtc clamp
            OpeningFloatVnd = 300_000m,
            HandoverNotes = "Ghi chú gốc",
            Status = CashierShiftStatus.Open
        };
        Data.CashierShifts.Add(foreignShift);

        // Receptionist cannot close someone else's shift
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            handler.Handle(new CloseCashierShiftCommand { ShiftId = foreignShift.Id, ActualCountedCashVnd = 300_000m }, default));

        // Tenant-wide Owner CAN close another cashier's shift, and blank HandoverNotes preserves original notes
        _user.IsTenantWide = true;
        var closed = await handler.Handle(new CloseCashierShiftCommand
        {
            ShiftId = foreignShift.Id,
            ActualCountedCashVnd = 300_000m,
            HandoverNotes = "  "
        }, default);

        Assert.Equal("Closed", closed.Status);
        Assert.Equal("Ghi chú gốc", closed.HandoverNotes);
        Assert.Equal(foreignShift.OpenedAtUtc, closed.ClosedAtUtc);
    }

    // ── GetCurrentCashierShiftQueryHandler & GetCashierShiftHistoryQueryHandler ─

    [Fact]
    public async Task CurrentShift_AndHistory_MissingContextAndEmptyState_HandledCorrectly()
    {
        var currentHandler = new GetCurrentCashierShiftQueryHandler(_db, _tenant, _property, _user);
        var historyHandler = new GetCashierShiftHistoryQueryHandler(_db, _tenant, _property, _user);

        // No open shift returns HasActiveShift = false
        var empty = await currentHandler.Handle(new GetCurrentCashierShiftQuery(), default);
        Assert.False(empty.HasActiveShift);
        Assert.Null(empty.Shift);

        // Future OpenedAtUtc clamps effectiveNowUtc safely
        Data.CashierShifts.Add(new CashierShift
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            CashierUserId = _cashierId,
            CashierName = "Trần Trọng Tân",
            ShiftCode = "SH-FUT-01",
            OpenedAtUtc = DateTime.UtcNow.AddMinutes(10),
            OpeningFloatVnd = 400_000m,
            Status = CashierShiftStatus.Open
        });
        var active = await currentHandler.Handle(new GetCurrentCashierShiftQuery(), default);
        Assert.True(active.HasActiveShift);
        Assert.Equal(400_000m, active.Shift!.ExpectedCashVnd);

        // Missing property -> BadRequestException ERR_PROPERTY_REQUIRED
        _property.PropertyId = null;
        _user.PropertyId = null;
        Assert.Equal("ERR_PROPERTY_REQUIRED", (await Assert.ThrowsAsync<BadRequestException>(() =>
            currentHandler.Handle(new GetCurrentCashierShiftQuery(), default))).ErrorCode);
        Assert.Equal("ERR_PROPERTY_REQUIRED", (await Assert.ThrowsAsync<BadRequestException>(() =>
            historyHandler.Handle(new GetCashierShiftHistoryQuery(), default))).ErrorCode);

        // Missing tenant -> UnauthorizedAccessException
        _tenant.TenantId = null;
        _user.TenantId = null;
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            currentHandler.Handle(new GetCurrentCashierShiftQuery(), default));
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            historyHandler.Handle(new GetCashierShiftHistoryQuery(), default));
    }

    [Theory]
    [InlineData("cashiername", "asc", "An Nguyen")]
    [InlineData("shiftcode", "desc", "Zed Tran")]
    [InlineData("openedatutc", "asc", "An Nguyen")]
    [InlineData("variancevnd", "desc", "Zed Tran")]
    public async Task ShiftHistory_SupportsSearchAndAllSortFields(string sortBy, string direction, string expectedFirstName)
    {
        var t0 = new DateTime(2026, 12, 20, 8, 0, 0, DateTimeKind.Utc);
        Data.CashierShifts.AddRange([
            new CashierShift
            {
                Id = Guid.NewGuid(), TenantId = _tenantId, PropertyId = _propertyId,
                CashierUserId = _cashierId, CashierName = "An Nguyen", ShiftCode = "SH-20261220-01",
                OpenedAtUtc = t0, VarianceVnd = -20_000m, Status = CashierShiftStatus.Closed
            },
            new CashierShift
            {
                Id = Guid.NewGuid(), TenantId = _tenantId, PropertyId = _propertyId,
                CashierUserId = _cashierId, CashierName = "Zed Tran", ShiftCode = "SH-20261220-02",
                OpenedAtUtc = t0.AddHours(4), VarianceVnd = 50_000m, Status = CashierShiftStatus.Closed
            }
        ]);

        var handler = new GetCashierShiftHistoryQueryHandler(_db, _tenant, _property, _user);
        var sorted = await handler.Handle(new GetCashierShiftHistoryQuery
        {
            PageNumber = 0, // clamped to 1
            PageSize = 10,
            SortBy = sortBy,
            SortDirection = direction
        }, default);

        Assert.Equal(1, sorted.PageNumber);
        Assert.Equal(2, sorted.TotalCount);
        Assert.Equal(expectedFirstName, sorted.Items[0].CashierName);

        var searched = await handler.Handle(new GetCashierShiftHistoryQuery { Search = "20261220-02" }, default);
        Assert.Equal("Zed Tran", Assert.Single(searched.Items).CashierName);
    }

    // ── CashierShiftReconciliationCalculator guards & edge branches ──────────

    [Fact]
    public void Reconcile_GuardsInvalidInputs_AndHandlesEdgeTransactionSamples()
    {
        var t0 = new DateTime(2026, 12, 20, 1, 0, 0, DateTimeKind.Utc);
        var t1 = t0.AddHours(8);

        Assert.Throws<ArgumentNullException>(() => CashierShiftReconciliationCalculator.Reconcile(null!));
        Assert.Throws<ArgumentException>(() => CashierShiftReconciliationCalculator.Reconcile(
            new CashierShiftReconciliationInput(Guid.Empty, _propertyId, t0, t1, 0m, 0m, [])));
        Assert.Throws<ArgumentException>(() => CashierShiftReconciliationCalculator.Reconcile(
            new CashierShiftReconciliationInput(_tenantId, Guid.Empty, t0, t1, 0m, 0m, [])));
        Assert.Throws<ArgumentException>(() => CashierShiftReconciliationCalculator.Reconcile(
            new CashierShiftReconciliationInput(_tenantId, _propertyId, t1, t0, 0m, 0m, [])));
        Assert.Throws<ArgumentOutOfRangeException>(() => CashierShiftReconciliationCalculator.Reconcile(
            new CashierShiftReconciliationInput(_tenantId, _propertyId, t0, t1, -1m, 0m, [])));
        Assert.Throws<ArgumentOutOfRangeException>(() => CashierShiftReconciliationCalculator.Reconcile(
            new CashierShiftReconciliationInput(_tenantId, _propertyId, t0, t1, 0m, 100.5m, [])));
        Assert.Throws<ArgumentException>(() => CashierShiftReconciliationCalculator.Reconcile(
            new CashierShiftReconciliationInput(_tenantId, _propertyId, t0, t1, 0m, 0m, [],
                CashierUserId: null, AttributionScope: CashierShiftAttributionScope.CashierActorStrict)));

        Assert.Null(CashierShiftReconciliationCalculator.ExtractActorUserId(null));
        Assert.Null(CashierShiftReconciliationCalculator.ExtractActorUserId($"[BY:{Guid.Empty}]"));
        Assert.Null(CashierShiftReconciliationCalculator.ExtractActorUserId("REFUND-COMPLETED-1|PaidBy:not-a-guid"));

        // Null item, unknown PaymentMethod enum, and CashierOrSoleDrawer fallback
        var samples = new CashierShiftTransactionSample[]
        {
            null!,
            new(Guid.NewGuid(), _tenantId, _propertyId, 100_000m, (PaymentMethod)999, PaymentStatus.Completed,
                $"[BY:{_cashierId}]", t0.AddHours(1)),
            new(Guid.NewGuid(), _tenantId, _propertyId, 250_000m, PaymentMethod.Cash, PaymentStatus.Completed,
                null, t0.AddHours(2), IsSoleDrawer: true),
            new(Guid.NewGuid(), _tenantId, _propertyId, 300_000m, PaymentMethod.Cash, PaymentStatus.Completed,
                null, t0.AddHours(3), IsSoleDrawer: false)
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            _tenantId, _propertyId, t0, t1, 100_000m, 350_000m, samples,
            CashierUserId: _cashierId,
            AttributionScope: CashierShiftAttributionScope.CashierOrSoleDrawer));

        Assert.Equal(250_000m, result.CashRevenueVnd);
        Assert.Equal(350_000m, result.ExpectedCashVnd);
        Assert.Equal(0m, result.VarianceVnd);
        Assert.Equal(1, result.CompletedCollectionCount);
        Assert.Equal(3, result.ExcludedTransactionCount);
        Assert.Equal(1, result.UnattributedCashExcludedCount);
    }

    public class ShiftDbProxy : DispatchProxy
    {
        public List<CashierShift> CashierShifts { get; } = [];
        public List<Payment> Payments { get; } = [];
        public List<Property> Properties { get; } = [];
        public List<User> Users { get; } = [];

        protected override object? Invoke(MethodInfo? method, object?[]? args)
            => method?.Name switch
            {
                "get_CashierShifts" => new AsyncSet<CashierShift>(CashierShifts),
                "get_Payments" => new AsyncSet<Payment>(Payments),
                "get_Properties" => new AsyncSet<Property>(Properties),
                "get_Users" => new AsyncSet<User>(Users),
                "SaveChangesAsync" => Task.FromResult(1),
                _ => throw new NotSupportedException(method?.Name)
            };
    }

    private sealed class AsyncSet<T>(List<T> data) : DbSet<T>, IQueryable<T>, IAsyncEnumerable<T> where T : class
    {
        private readonly IQueryable<T> _query = data.AsQueryable();
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => null!;
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _query.Expression;
        IQueryProvider IQueryable.Provider => new AsyncProvider(_query.Provider);
        IEnumerator<T> IEnumerable<T>.GetEnumerator() => data.GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => data.GetEnumerator();
        public override IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => data.ToAsyncEnumerable().GetAsyncEnumerator(cancellationToken);
        public override EntityEntry<T> Add(T entity)
        {
            data.Add(entity);
            return null!;
        }
    }

    private sealed class AsyncProvider(IQueryProvider source) : IAsyncQueryProvider
    {
        public IQueryable CreateQuery(Expression expression) => throw new NotSupportedException();
        public IQueryable<T> CreateQuery<T>(Expression expression) => new AsyncQuery<T>(expression, this);
        public object? Execute(Expression expression) => source.Execute(Strip(expression));
        public TResult Execute<TResult>(Expression expression) => source.Execute<TResult>(Strip(expression));
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var expected = typeof(TResult).GetGenericArguments()[0];
            var result = typeof(IQueryProvider).GetMethod(nameof(IQueryProvider.Execute), 1, [typeof(Expression)])!
                .MakeGenericMethod(expected)
                .Invoke(source, [Strip(expression)]);
            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(expected)
                .Invoke(null, [result])!;
        }

        private static Expression Strip(Expression expr) => new EfStripVisitor().Visit(expr);
    }

    private sealed class AsyncQuery<T>(Expression expression, IQueryProvider provider) : IOrderedQueryable<T>, IAsyncEnumerable<T>
    {
        public Type ElementType => typeof(T);
        public Expression Expression => expression;
        public IQueryProvider Provider => provider;
        public IEnumerator<T> GetEnumerator() => provider.Execute<IEnumerable<T>>(expression).GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();
        public IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => provider.Execute<IEnumerable<T>>(expression).ToAsyncEnumerable().GetAsyncEnumerator(cancellationToken);
    }

    private sealed class EfStripVisitor : ExpressionVisitor
    {
        protected override Expression VisitMethodCall(MethodCallExpression node)
            => node.Method.Name is "IgnoreQueryFilters" or "AsNoTracking" or "Include" or "ThenInclude"
                ? Visit(node.Arguments[0])
                : base.VisitMethodCall(node);
    }
}
