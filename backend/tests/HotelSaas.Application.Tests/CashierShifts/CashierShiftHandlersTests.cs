using System.Collections;
using System.Linq.Expressions;
using HotelSaas.Application.CashierShifts.Commands.CloseCashierShift;
using HotelSaas.Application.CashierShifts.Commands.OpenCashierShift;
using HotelSaas.Application.CashierShifts.Queries.GetCashierShiftHistory;
using HotelSaas.Application.CashierShifts.Queries.GetCurrentCashierShift;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;

namespace HotelSaas.Application.Tests.CashierShifts;

public sealed class CashierShiftHandlersTests
{
    private sealed class FakeAuditLogService : IAuditLogService
    {
        public List<(string Action, string EntityName, Guid EntityId, object? NewValues)> Recorded { get; } = new();

        public Task<AuditLog> RecordActionAsync(
            string action,
            string entityName,
            Guid entityId,
            object? oldValues = null,
            object? newValues = null,
            Guid? propertyId = null,
            CancellationToken cancellationToken = default)
        {
            Recorded.Add((action, entityName, entityId, newValues));
            return Task.FromResult(new AuditLog { Action = action, EntityName = entityName, EntityId = entityId });
        }

        public Task<AuditLog> RecordActionExplicitAsync(
            Guid tenantId,
            Guid? propertyId,
            Guid? userId,
            string action,
            string entityName,
            Guid entityId,
            object? oldValues = null,
            object? newValues = null,
            string? ipAddress = null,
            CancellationToken cancellationToken = default)
        {
            Recorded.Add((action, entityName, entityId, newValues));
            return Task.FromResult(new AuditLog { Action = action, EntityName = entityName, EntityId = entityId });
        }
    }

    private sealed class TestUserContext : ICurrentUserContext
    {
        public Guid UserId { get; set; }
        public string Email { get; set; } = "cashier@hotel.test";
        public GlobalUserRole GlobalRole { get; set; } = GlobalUserRole.TenantStaff;
        public Guid? TenantId { get; set; }
        public TenantStatus? TenantStatus { get; set; } = Domain.Enums.TenantStatus.Active;
        public Guid? PropertyId { get; set; }
        public PropertyStatus? PropertyStatus { get; set; } = Domain.Enums.PropertyStatus.Active;
        public StaffRole? StaffRole { get; set; } = Domain.Enums.StaffRole.Receptionist;
        public Guid? RoleId { get; set; }
        public bool IsTenantWide { get; set; }
        public bool IsAuthenticated => UserId != Guid.Empty;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();

        public void EnsureTenantContext()
        {
            if (!TenantId.HasValue || TenantId.Value == Guid.Empty)
                throw new UnauthorizedAccessException("Missing tenant");
        }

        public void EnsurePropertyContext()
        {
            if (!PropertyId.HasValue || PropertyId.Value == Guid.Empty)
                throw new UnauthorizedAccessException("Missing property");
        }

        public void SetUser(Guid userId, string email, GlobalUserRole globalRole)
        {
            UserId = userId;
            Email = email;
            GlobalRole = globalRole;
        }

        public void SetMembershipContext(
            Guid tenantId,
            TenantStatus tenantStatus,
            Guid? propertyId,
            PropertyStatus? propertyStatus,
            StaffRole? staffRole,
            Guid? roleId,
            bool isTenantWide)
        {
            TenantId = tenantId;
            TenantStatus = tenantStatus;
            PropertyId = propertyId;
            PropertyStatus = propertyStatus;
            StaffRole = staffRole;
            RoleId = roleId;
            IsTenantWide = isTenantWide;
        }
    }

    private sealed class TestDbContext : IApplicationDbContext
    {
        private readonly ICurrentTenantService _tenantService;

        public List<CashierShift> CashierShiftRows { get; } = new();
        public List<Payment> PaymentRows { get; } = new();
        public List<Property> PropertyRows { get; } = new();
        public List<User> UserRows { get; } = new();

        public TestDbContext(ICurrentTenantService tenantService)
        {
            _tenantService = tenantService;
        }

        public DbSet<CashierShift> CashierShifts => new InMemoryDbSet<CashierShift>(CashierShiftRows, _tenantService);
        public DbSet<Payment> Payments => new InMemoryDbSet<Payment>(PaymentRows, _tenantService);
        public DbSet<Property> Properties => new InMemoryDbSet<Property>(PropertyRows, _tenantService);
        public DbSet<User> Users => new InMemoryDbSet<User>(UserRows, _tenantService);

        public DbSet<RefreshToken> RefreshTokens => throw new NotImplementedException();
        public DbSet<Tenant> Tenants => throw new NotImplementedException();
        public DbSet<AccessRole> AccessRoles => throw new NotImplementedException();
        public DbSet<PermissionFunction> PermissionFunctions => throw new NotImplementedException();
        public DbSet<RolePermission> RolePermissions => throw new NotImplementedException();
        public DbSet<TenantStaff> TenantStaffMembers => throw new NotImplementedException();
        public DbSet<RoomType> RoomTypes => throw new NotImplementedException();
        public DbSet<Room> Rooms => throw new NotImplementedException();
        public DbSet<Reservation> Reservations => throw new NotImplementedException();
        public DbSet<Subscription> Subscriptions => throw new NotImplementedException();
        public DbSet<SubscriptionPlan> SubscriptionPlans => throw new NotImplementedException();
        public DbSet<SystemBanner> SystemBanners => throw new NotImplementedException();
        public DbSet<PropertySurchargePolicy> PropertySurchargePolicies => throw new NotImplementedException();
        public DbSet<RoomTypeRate> RoomTypeRates => throw new NotImplementedException();
        public DbSet<RoomTypeRateAudit> RoomTypeRateAudits => throw new NotImplementedException();
        public DbSet<Invoice> Invoices => throw new NotImplementedException();
        public DbSet<InvoiceItem> InvoiceItems => throw new NotImplementedException();
        public DbSet<GuestLoyaltyMembership> GuestLoyaltyMemberships => throw new NotImplementedException();
        public DbSet<LoyaltyPointTransaction> LoyaltyPointTransactions => throw new NotImplementedException();
        public DbSet<TenantContract> TenantContracts => throw new NotImplementedException();
        public DbSet<PrintTemplateConfig> PrintTemplateConfigs => throw new NotImplementedException();
        public DbSet<SocialIdentity> SocialIdentities => throw new NotImplementedException();
        public DbSet<GuestReview> GuestReviews => throw new NotImplementedException();
        public DbSet<AiUsageLog> AiUsageLogs => throw new NotImplementedException();

        public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockUserRowAsync(Guid userId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<int> UpdateRoomStatusAtomicAsync(Guid roomId, Guid tenantId, Guid propertyId, RoomStatus expectedOldStatus, RoomStatus newStatus, DateTime updatedAtUtc, CancellationToken cancellationToken = default) => Task.FromResult(1);
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(1);
    }

    private sealed class InMemoryDbSet<TEntity> : DbSet<TEntity>, IQueryable<TEntity>, IAsyncEnumerable<TEntity>
        where TEntity : class
    {
        private readonly List<TEntity> _data;
        private readonly InMemoryQueryProvider<TEntity> _provider;
        private readonly Expression _expression;

        public InMemoryDbSet(List<TEntity> data, ICurrentTenantService tenantService)
        {
            _data = data;
            _provider = new InMemoryQueryProvider<TEntity>(data, tenantService);
            _expression = Expression.Constant(this);
        }

        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => null!;
        Type IQueryable.ElementType => typeof(TEntity);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;

        public IEnumerator<TEntity> GetEnumerator() => _provider.Resolve(_expression).GetEnumerator();
        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
        public override IAsyncEnumerator<TEntity> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => new InMemoryAsyncEnumerator<TEntity>(GetEnumerator());

        public override EntityEntry<TEntity> Add(TEntity entity)
        {
            _data.Add(entity);
            return null!;
        }
    }

    private sealed class InMemoryAsyncEnumerator<T> : IAsyncEnumerator<T>
    {
        private readonly IEnumerator<T> _inner;
        public InMemoryAsyncEnumerator(IEnumerator<T> inner) => _inner = inner;
        public T Current => _inner.Current;
        public ValueTask<bool> MoveNextAsync() => ValueTask.FromResult(_inner.MoveNext());
        public ValueTask DisposeAsync() { _inner.Dispose(); return ValueTask.CompletedTask; }
    }

    private sealed class InMemoryQueryProvider<TEntity> : IAsyncQueryProvider where TEntity : class
    {
        private readonly List<TEntity> _data;
        private readonly ICurrentTenantService _tenantService;

        public InMemoryQueryProvider(List<TEntity> data, ICurrentTenantService tenantService)
        {
            _data = data;
            _tenantService = tenantService;
        }

        public IQueryable<TEntity> Resolve(Expression expression)
        {
            var isScoped = typeof(ITenantScopedEntity).IsAssignableFrom(typeof(TEntity)) ||
                           typeof(IPropertyScopedEntity).IsAssignableFrom(typeof(TEntity));
            if (!isScoped) return _data.AsQueryable();
            if (!_tenantService.TenantId.HasValue) return Array.Empty<TEntity>().AsQueryable();
            var tid = _tenantService.TenantId.Value;
            return _data.Where(e => ((ITenantScopedEntity)e).TenantId == tid).AsQueryable();
        }

        public IQueryable CreateQuery(Expression expression)
        {
            var elementType = expression.Type.GetGenericArguments().First();
            return (IQueryable)Activator.CreateInstance(typeof(InMemoryQueryable<>).MakeGenericType(elementType), expression, this)!;
        }

        public IQueryable<TElement> CreateQuery<TElement>(Expression expression) => new InMemoryQueryable<TElement>(expression, this);

        public object? Execute(Expression expression)
        {
            var effective = Resolve(expression);
            return effective.Provider.Execute(Rewriter.Rewrite(expression, effective));
        }

        public TResult Execute<TResult>(Expression expression)
        {
            var effective = Resolve(expression);
            return effective.Provider.Execute<TResult>(Rewriter.Rewrite(expression, effective));
        }

        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var expected = typeof(TResult).GetGenericArguments()[0];
            var effective = Resolve(expression);
            var rewritten = Rewriter.Rewrite(expression, effective);
            var res = typeof(IQueryProvider).GetMethod(nameof(IQueryProvider.Execute), 1, new[] { typeof(Expression) })!
                .MakeGenericMethod(expected)
                .Invoke(effective.Provider, new object[] { rewritten });
            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!.MakeGenericMethod(expected).Invoke(null, new[] { res })!;
        }
    }

    private sealed class InMemoryQueryable<TElement> : IOrderedQueryable<TElement>, IAsyncEnumerable<TElement>
    {
        private readonly Expression _expression;
        private readonly IAsyncQueryProvider _provider;
        public InMemoryQueryable(Expression expression, IAsyncQueryProvider provider) { _expression = expression; _provider = provider; }
        Type IQueryable.ElementType => typeof(TElement);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;
        public IEnumerator<TElement> GetEnumerator() => _provider.Execute<IEnumerable<TElement>>(_expression).GetEnumerator();
        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
        public IAsyncEnumerator<TElement> GetAsyncEnumerator(CancellationToken cancellationToken = default) => new InMemoryAsyncEnumerator<TElement>(GetEnumerator());
    }

    private sealed class Rewriter : ExpressionVisitor
    {
        private readonly IQueryable _root;
        private Rewriter(IQueryable root) => _root = root;
        public static Expression Rewrite(Expression expr, IQueryable root) => new Rewriter(root).Visit(expr);
        protected override Expression VisitMethodCall(MethodCallExpression node)
            => node.Method.Name is "AsNoTracking" or "Include" or "ThenInclude" ? Visit(node.Arguments[0]) : base.VisitMethodCall(node);
        protected override Expression VisitConstant(ConstantExpression node)
            => node.Value != null && node.Value.GetType().IsGenericType &&
               (node.Value.GetType().GetGenericTypeDefinition() == typeof(InMemoryDbSet<>) ||
                node.Value.GetType().GetGenericTypeDefinition() == typeof(InMemoryQueryable<>))
                ? _root.Expression
                : base.VisitConstant(node);
    }

    private static (TestDbContext Db, CurrentTenantService TenantSvc, CurrentPropertyService PropSvc, TestUserContext UserCtx, FakeAuditLogService Audit, Guid TenantId, Guid PropertyId, Guid UserId) CreateFixture()
    {
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var userId = Guid.NewGuid();

        var tenantSvc = new CurrentTenantService { TenantId = tenantId };
        var propSvc = new CurrentPropertyService { PropertyId = propertyId };
        var userCtx = new TestUserContext { UserId = userId, TenantId = tenantId, PropertyId = propertyId, Email = "tan@hotel.vn" };
        var audit = new FakeAuditLogService();
        var db = new TestDbContext(tenantSvc);

        db.PropertyRows.Add(new Property { Id = propertyId, TenantId = tenantId, Name = "LuxeStay Saigon" });
        db.UserRows.Add(new User { Id = userId, FullName = "Trần Trọng Tân", Email = "tan@hotel.vn" });

        return (db, tenantSvc, propSvc, userCtx, audit, tenantId, propertyId, userId);
    }

    [Fact]
    public async Task OpenShift_CreatesOpenShift_AndPreventsDuplicateOpenShift()
    {
        var (db, tenantSvc, propSvc, userCtx, audit, _, _, _) = CreateFixture();
        var handler = new OpenCashierShiftCommandHandler(db, tenantSvc, propSvc, userCtx, audit);

        var created = await handler.Handle(new OpenCashierShiftCommand
        {
            OpeningFloatVnd = 2_000_000m,
            HandoverNotes = "Nhận bàn giao ca sáng"
        }, CancellationToken.None);

        Assert.Equal("Open", created.Status);
        Assert.Equal(2_000_000m, created.OpeningFloatVnd);
        Assert.Equal(2_000_000m, created.ExpectedCashVnd);
        Assert.Equal("Trần Trọng Tân", created.CashierName);
        Assert.StartsWith("SH-", created.ShiftCode);
        Assert.Single(audit.Recorded);
        Assert.Equal("OpenCashierShift", audit.Recorded[0].Action);

        await Assert.ThrowsAsync<ConflictException>(() =>
            handler.Handle(new OpenCashierShiftCommand { OpeningFloatVnd = 1_000_000m }, CancellationToken.None));
    }

    [Fact]
    public async Task CloseShift_ReconcilesPaymentsInWindow_CalculatesVariance_AndWritesAuditLog()
    {
        var (db, tenantSvc, propSvc, userCtx, audit, tenantId, propertyId, userId) = CreateFixture();
        var openedAt = DateTime.UtcNow.AddHours(-2);
        var shift = new CashierShift
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            CashierUserId = userId,
            CashierName = "Trần Trọng Tân",
            ShiftCode = "SH-20261208-01",
            OpenedAtUtc = openedAt,
            OpeningFloatVnd = 1_000_000m,
            ExpectedCashVnd = 1_000_000m,
            Status = CashierShiftStatus.Open
        };
        db.CashierShiftRows.Add(shift);

        // Cash collection inside window: +1,500,000
        db.PaymentRows.Add(new Payment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            Amount = 1_500_000m,
            Method = PaymentMethod.Cash,
            Status = PaymentStatus.Completed,
            PaidAtUtc = openedAt.AddMinutes(20)
        });
        // BankTransfer inside window: +3,000,000 (must NOT inflate ExpectedCashVnd)
        db.PaymentRows.Add(new Payment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            Amount = 3_000_000m,
            Method = PaymentMethod.BankTransfer,
            Status = PaymentStatus.Completed,
            PaidAtUtc = openedAt.AddMinutes(30)
        });
        // Completed Cash Refund inside window: -200,000
        db.PaymentRows.Add(new Payment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            Amount = 200_000m,
            Method = PaymentMethod.Cash,
            Status = PaymentStatus.Completed,
            TransactionRef = "REFUND-COMPLETED-001",
            PaidAtUtc = openedAt.AddMinutes(40)
        });
        // Payment BEFORE shift opened: must be excluded
        db.PaymentRows.Add(new Payment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            Amount = 999_000m,
            Method = PaymentMethod.Cash,
            Status = PaymentStatus.Completed,
            PaidAtUtc = openedAt.AddMinutes(-10)
        });

        var closeHandler = new CloseCashierShiftCommandHandler(db, tenantSvc, propSvc, userCtx, audit);
        // Expected cash = 1,000,000 + 1,500,000 - 200,000 = 2,300,000; counted = 2,250,000 => variance = -50,000
        var closed = await closeHandler.Handle(new CloseCashierShiftCommand
        {
            ShiftId = shift.Id,
            ActualCountedCashVnd = 2_250_000m,
            HandoverNotes = "Thiếu 50k tiền lẻ"
        }, CancellationToken.None);

        Assert.Equal("Closed", closed.Status);
        Assert.Equal(1_500_000m, closed.CashRevenueVnd);
        Assert.Equal(3_000_000m, closed.TransferRevenueVnd);
        Assert.Equal(200_000m, closed.RefundPayoutVnd);
        Assert.Equal(2_300_000m, closed.ExpectedCashVnd);
        Assert.Equal(2_250_000m, closed.ActualCountedCashVnd);
        Assert.Equal(-50_000m, closed.VarianceVnd);
        Assert.Single(audit.Recorded);
        Assert.Equal("CloseCashierShift", audit.Recorded[0].Action);

        // Re-closing throws ConflictException
        await Assert.ThrowsAsync<ConflictException>(() =>
            closeHandler.Handle(new CloseCashierShiftCommand
            {
                ShiftId = shift.Id,
                ActualCountedCashVnd = 2_250_000m
            }, CancellationToken.None));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task OverlappingDrawers_UseCollectorAndPayer_NotCloserOrApprover(bool closeAFirst)
    {
        var (db, tenant, property, user, audit, tenantId, propertyId, cashierA) = CreateFixture();
        var cashierB = Guid.NewGuid();
        var midnight = DateTime.UtcNow.Date.AddDays(-1);
        CashierShift Drawer(Guid cashier, int start) => new()
        {
            Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId,
            CashierUserId = cashier, OpenedAtUtc = midnight.AddMinutes(start),
            OpeningFloatVnd = 100_000m, Status = CashierShiftStatus.Open
        };
        var a = Drawer(cashierA, -90);
        var b = Drawer(cashierB, -30);
        db.CashierShiftRows.AddRange([a, b]);
        void Receipt(int minute, decimal amount, PaymentMethod method, string? reference)
        {
            db.PaymentRows.Add(new Payment
            {
                Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId, PaidAtUtc = midnight.AddMinutes(minute),
                Amount = amount, Method = method, Status = PaymentStatus.Completed, TransactionRef = reference
            });
        }

        Receipt(-45, 5_000m, PaymentMethod.Cash, null); // only A open
        Receipt(-15, 300_000m, PaymentMethod.Cash, $"[PURPOSE:DEPOSIT][IK:key][BY:{cashierA}]");
        Receipt(-1, 110_000m, PaymentMethod.BankTransfer, $"[BY:{cashierB}]");
        Receipt(1, 60_000m, PaymentMethod.Cash, $"REFUND-COMPLETED-X|By:{cashierA}|At:{midnight:o}|PaidBy:{cashierB}|BankRef:PC|Notes:[BY:{cashierA}]");
        Receipt(2, 25_000m, PaymentMethod.BankTransfer, $"REFUND-COMPLETED-Y|PaidBy:{cashierA}|BankRef:CK");
        Receipt(4, 80_000m, PaymentMethod.Cash, null); // ambiguous, requires review

        var current = new GetCurrentCashierShiftQueryHandler(db, tenant, property, user);
        var close = new CloseCashierShiftCommandHandler(db, tenant, property, user, audit);
        foreach (var drawer in closeAFirst ? new[] { a, b } : new[] { b, a })
        {
            user.UserId = drawer.CashierUserId;
            var preview = (await current.Handle(new GetCurrentCashierShiftQuery(), default)).Shift!;
            Assert.Equal(drawer == a ? 405_000m : 40_000m, preview.ExpectedCashVnd);
            Assert.Equal(1, preview.UnattributedCashExcludedCount);
            user.UserId = Guid.NewGuid();
            user.StaffRole = StaffRole.Manager;
            var closed = await close.Handle(new CloseCashierShiftCommand
            {
                ShiftId = drawer.Id, ActualCountedCashVnd = preview.ExpectedCashVnd
            }, default);
            Assert.Equal(preview.ExpectedCashVnd, closed.ExpectedCashVnd);
            Assert.Equal(0m, closed.VarianceVnd);
            Assert.Equal(1, closed.UnattributedCashExcludedCount);
        }

        Assert.Equal(305_000m, a.CashRevenueVnd + b.CashRevenueVnd);
        Assert.Equal(110_000m, b.TransferRevenueVnd);
        Assert.Equal(0m, a.TransferRevenueVnd);
        Assert.Equal(25_000m, a.RefundPayoutVnd);
        Assert.Equal(60_000m, b.RefundPayoutVnd);
        var history = await new GetCashierShiftHistoryQueryHandler(db, tenant, property, user)
            .Handle(new GetCashierShiftHistoryQuery(), default);
        Assert.Equal(60_000m, history.Items.Single(x => x.Id == b.Id).CashRefundPayoutVnd);
        Assert.Equal(0m, history.Items.Single(x => x.Id == a.Id).CashRefundPayoutVnd);
    }

    [Fact]
    public async Task GetCurrentShift_AndHistory_RespectTenantAndPropertyScoping()
    {
        var (db, tenantSvc, propSvc, userCtx, _, tenantId, propertyId, userId) = CreateFixture();
        var otherPropertyId = Guid.NewGuid();
        var openedAt = DateTime.UtcNow.AddMinutes(-30);

        db.CashierShiftRows.Add(new CashierShift
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            CashierUserId = userId,
            CashierName = "Trần Trọng Tân",
            ShiftCode = "SH-LIVE-01",
            OpenedAtUtc = openedAt,
            OpeningFloatVnd = 500_000m,
            Status = CashierShiftStatus.Open
        });
        db.CashierShiftRows.Add(new CashierShift
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = otherPropertyId,
            CashierUserId = userId,
            CashierName = "Trần Trọng Tân",
            ShiftCode = "SH-OTHER-PROP",
            OpenedAtUtc = openedAt,
            OpeningFloatVnd = 100_000m,
            Status = CashierShiftStatus.Closed
        });
        db.PaymentRows.Add(new Payment
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            Amount = 300_000m,
            Method = PaymentMethod.Cash,
            Status = PaymentStatus.Completed,
            PaidAtUtc = openedAt.AddMinutes(5)
        });

        var currentHandler = new GetCurrentCashierShiftQueryHandler(db, tenantSvc, propSvc, userCtx);
        var current = await currentHandler.Handle(new GetCurrentCashierShiftQuery(), CancellationToken.None);
        Assert.True(current.HasActiveShift);
        Assert.NotNull(current.Shift);
        Assert.Equal(800_000m, current.Shift!.ExpectedCashVnd);

        var historyHandler = new GetCashierShiftHistoryQueryHandler(db, tenantSvc, propSvc, userCtx);
        var history = await historyHandler.Handle(new GetCashierShiftHistoryQuery { PageNumber = 1, PageSize = 10 }, CancellationToken.None);
        Assert.Equal(1, history.TotalCount);
        Assert.Single(history.Items);
        Assert.Equal("SH-LIVE-01", history.Items[0].ShiftCode);
    }

    [Fact]
    public void Validators_RejectNegativeOrFractionalVndAmounts()
    {
        var openValidator = new OpenCashierShiftCommandValidator();
        Assert.False(openValidator.Validate(new OpenCashierShiftCommand { OpeningFloatVnd = -1m }).IsValid);
        Assert.False(openValidator.Validate(new OpenCashierShiftCommand { OpeningFloatVnd = 100.5m }).IsValid);
        Assert.True(openValidator.Validate(new OpenCashierShiftCommand { OpeningFloatVnd = 1_500_000m }).IsValid);

        var closeValidator = new CloseCashierShiftCommandValidator();
        Assert.False(closeValidator.Validate(new CloseCashierShiftCommand { ShiftId = Guid.Empty, ActualCountedCashVnd = 1000m }).IsValid);
        Assert.False(closeValidator.Validate(new CloseCashierShiftCommand { ShiftId = Guid.NewGuid(), ActualCountedCashVnd = -50m }).IsValid);
        Assert.True(closeValidator.Validate(new CloseCashierShiftCommand { ShiftId = Guid.NewGuid(), ActualCountedCashVnd = 2_000_000m }).IsValid);
    }
}
