using System.Collections;
using System.Linq.Expressions;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.SmartLocks;
using HotelSaas.Application.SmartLocks.Commands.TriggerSmartLockTest;
using HotelSaas.Application.SmartLocks.Commands.UpsertSmartLockDevice;
using HotelSaas.Application.SmartLocks.Queries.GetSmartLockAccessLogs;
using HotelSaas.Application.SmartLocks.Queries.GetSmartLockDevices;
using HotelSaas.Domain.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;

namespace HotelSaas.Application.Tests.SmartLocks;

public sealed class SmartLockHandlersTests
{
    private sealed class TestUserContext : ICurrentUserContext
    {
        public Guid UserId { get; set; }
        public string Email { get; set; } = "manager@hotel.vn";
        public GlobalUserRole GlobalRole { get; set; } = GlobalUserRole.TenantStaff;
        public Guid? TenantId { get; set; }
        public TenantStatus? TenantStatus { get; set; } = Domain.Enums.TenantStatus.Active;
        public Guid? PropertyId { get; set; }
        public PropertyStatus? PropertyStatus { get; set; } = Domain.Enums.PropertyStatus.Active;
        public StaffRole? StaffRole { get; set; } = Domain.Enums.StaffRole.Manager;
        public Guid? RoleId { get; set; }
        public bool IsTenantWide { get; set; }
        public bool IsAuthenticated => UserId != Guid.Empty;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();

        public void EnsureTenantContext() { }
        public void EnsurePropertyContext() { }
        public void SetUser(Guid userId, string email, GlobalUserRole globalRole) { UserId = userId; Email = email; GlobalRole = globalRole; }
        public void SetMembershipContext(Guid tenantId, TenantStatus tenantStatus, Guid? propertyId, PropertyStatus? propertyStatus, StaffRole? staffRole, Guid? roleId, bool isTenantWide)
        {
            TenantId = tenantId; PropertyId = propertyId; StaffRole = staffRole; IsTenantWide = isTenantWide;
        }
    }

    private sealed class TestDbContext : IApplicationDbContext
    {
        private readonly ICurrentTenantService _tenantService;
        public List<Room> RoomRows { get; } = new();
        public List<SmartLockDevice> DeviceRows { get; } = new();
        public List<SmartLockAccessLog> AccessLogRows { get; } = new();

        public TestDbContext(ICurrentTenantService tenantService) => _tenantService = tenantService;

        public DbSet<Room> Rooms => new InMemoryDbSet<Room>(RoomRows, _tenantService);
        public DbSet<SmartLockDevice> SmartLockDevices => new InMemoryDbSet<SmartLockDevice>(DeviceRows, _tenantService);
        public DbSet<SmartLockAccessLog> SmartLockAccessLogs => new InMemoryDbSet<SmartLockAccessLog>(AccessLogRows, _tenantService);

        public DbSet<User> Users => throw new NotImplementedException();
        public DbSet<RefreshToken> RefreshTokens => throw new NotImplementedException();
        public DbSet<Tenant> Tenants => throw new NotImplementedException();
        public DbSet<Property> Properties => throw new NotImplementedException();
        public DbSet<AccessRole> AccessRoles => throw new NotImplementedException();
        public DbSet<PermissionFunction> PermissionFunctions => throw new NotImplementedException();
        public DbSet<RolePermission> RolePermissions => throw new NotImplementedException();
        public DbSet<TenantStaff> TenantStaffMembers => throw new NotImplementedException();
        public DbSet<RoomType> RoomTypes => throw new NotImplementedException();
        public DbSet<Reservation> Reservations => throw new NotImplementedException();
        public DbSet<Payment> Payments => throw new NotImplementedException();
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
        public override EntityEntry<TEntity> Add(TEntity entity) { _data.Add(entity); return null!; }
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
        public InMemoryQueryProvider(List<TEntity> data, ICurrentTenantService tenantService) { _data = data; _tenantService = tenantService; }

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
        public object? Execute(Expression expression) { var eff = Resolve(expression); return eff.Provider.Execute(Rewriter.Rewrite(expression, eff)); }
        public TResult Execute<TResult>(Expression expression) { var eff = Resolve(expression); return eff.Provider.Execute<TResult>(Rewriter.Rewrite(expression, eff)); }
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var expected = typeof(TResult).GetGenericArguments()[0];
            var eff = Resolve(expression);
            var res = typeof(IQueryProvider).GetMethod(nameof(IQueryProvider.Execute), 1, new[] { typeof(Expression) })!
                .MakeGenericMethod(expected)
                .Invoke(eff.Provider, new object[] { Rewriter.Rewrite(expression, eff) });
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

    private static (TestDbContext Db, CurrentTenantService TenantSvc, CurrentPropertyService PropSvc, TestUserContext UserCtx, Guid TenantId, Guid PropertyId, Room Room101, Room Room102) CreateFixture()
    {
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var userId = Guid.NewGuid();

        var tenantSvc = new CurrentTenantService { TenantId = tenantId };
        var propSvc = new CurrentPropertyService { PropertyId = propertyId };
        var userCtx = new TestUserContext { UserId = userId, TenantId = tenantId, PropertyId = propertyId };
        var db = new TestDbContext(tenantSvc);

        var r101 = new Room { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId, RoomNumber = "101" };
        var r102 = new Room { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = propertyId, RoomNumber = "102" };
        db.RoomRows.Add(r101);
        db.RoomRows.Add(r102);

        return (db, tenantSvc, propSvc, userCtx, tenantId, propertyId, r101, r102);
    }

    [Fact]
    public async Task UpsertDevice_CreatesUpdatesAndRejectsDuplicateDeviceCode()
    {
        var (db, tenantSvc, propSvc, userCtx, _, _, r101, r102) = CreateFixture();
        var handler = new UpsertSmartLockDeviceCommandHandler(db, tenantSvc, propSvc, userCtx);

        var created = await handler.Handle(new UpsertSmartLockDeviceCommand
        {
            RoomId = r101.Id,
            DeviceCode = "TTLOCK-RM101",
            Provider = "TTLock",
            BatteryPercent = 85,
            IsOnline = true
        }, CancellationToken.None);

        Assert.Equal("TTLOCK-RM101", created.DeviceCode);
        Assert.Equal("101", created.RoomNumber);
        Assert.Equal("TTLock", created.Provider);
        Assert.Equal(85, created.BatteryPercent);

        // Updating same room succeeds
        var updated = await handler.Handle(new UpsertSmartLockDeviceCommand
        {
            RoomId = r101.Id,
            DeviceCode = "TTLOCK-RM101",
            Provider = "MockVirtual",
            BatteryPercent = 18,
            IsOnline = true
        }, CancellationToken.None);

        Assert.Equal("MockVirtual", updated.Provider);
        Assert.Equal(18, updated.BatteryPercent);
        Assert.Single(db.DeviceRows);

        // Assigning same DeviceCode to another room throws ConflictException
        await Assert.ThrowsAsync<ConflictException>(() =>
            handler.Handle(new UpsertSmartLockDeviceCommand
            {
                RoomId = r102.Id,
                DeviceCode = "TTLOCK-RM101",
                Provider = "TTLock",
                BatteryPercent = 100,
                IsOnline = true
            }, CancellationToken.None));
    }

    [Fact]
    public async Task TriggerTest_LogsTestConnection_AndAccessLogsNeverExposePlaintextPin()
    {
        var (db, tenantSvc, propSvc, userCtx, tenantId, propertyId, r101, _) = CreateFixture();
        var device = new SmartLockDevice
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomId = r101.Id,
            Room = r101,
            DeviceCode = "MOCK-RM101",
            DeviceName = "SmartLock 101",
            Provider = SmartLockProvider.MockVirtual,
            BatteryPercent = 92,
            IsOnline = true
        };
        db.DeviceRows.Add(device);

        // Even if a legacy row accidentally had plaintext digits, GetSmartLockAccessLogsQuery MUST sanitize it!
        db.AccessLogRows.Add(new SmartLockAccessLog
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomId = r101.Id,
            SmartLockDeviceId = device.Id,
            Action = SmartLockAccessAction.Regenerated,
            MaskedPin = "588770",
            ActorName = "staff@hotel.vn",
            CreatedAtUtc = DateTime.UtcNow.AddMinutes(-5)
        });

        var testHandler = new TriggerSmartLockTestCommandHandler(db, tenantSvc, propSvc, userCtx);
        var testRes = await testHandler.Handle(new TriggerSmartLockTestCommand(r101.Id), CancellationToken.None);

        Assert.True(testRes.IsReachable);
        Assert.True(testRes.IsSimulated);
        Assert.Equal("MOCK-RM101", testRes.DeviceCode);

        var logsHandler = new GetSmartLockAccessLogsQueryHandler(db, tenantSvc, propSvc, userCtx);
        var logs = await logsHandler.Handle(new GetSmartLockAccessLogsQuery(r101.Id, 20), CancellationToken.None);

        Assert.Equal(2, logs.Count);
        Assert.Contains(logs, l => l.Action == "TestConnection" && l.MaskedPin == SmartLockPinMasker.FullyMaskedPlaceholder);
        Assert.Contains(logs, l => l.Action == "Regenerated" && l.MaskedPin == "****70");
        Assert.DoesNotContain(logs, l => SmartLockPinMasker.ContainsPlaintextPin(l.MaskedPin, "588770"));

        var devicesHandler = new GetSmartLockDevicesQueryHandler(db, tenantSvc, propSvc, userCtx);
        var list = await devicesHandler.Handle(new GetSmartLockDevicesQuery(r101.Id), CancellationToken.None);
        Assert.Equal(1, list.TotalCount);
        Assert.Equal("MOCK-RM101", list.Items[0].DeviceCode);
    }

    [Fact]
    public void UpsertValidator_RejectsInvalidDeviceCodeProviderAndBattery()
    {
        var validator = new UpsertSmartLockDeviceCommandValidator();
        Assert.False(validator.Validate(new UpsertSmartLockDeviceCommand
        {
            RoomId = Guid.NewGuid(),
            DeviceCode = "A",
            Provider = "MockVirtual",
            BatteryPercent = 50
        }).IsValid);

        Assert.False(validator.Validate(new UpsertSmartLockDeviceCommand
        {
            RoomId = Guid.NewGuid(),
            DeviceCode = "TTLOCK-101",
            Provider = "UnknownVendor",
            BatteryPercent = 50
        }).IsValid);

        Assert.False(validator.Validate(new UpsertSmartLockDeviceCommand
        {
            RoomId = Guid.NewGuid(),
            DeviceCode = "TTLOCK-101",
            Provider = "TTLock",
            BatteryPercent = 120
        }).IsValid);

        Assert.True(validator.Validate(new UpsertSmartLockDeviceCommand
        {
            RoomId = Guid.NewGuid(),
            DeviceCode = "TTLOCK-101",
            Provider = "TTLock",
            BatteryPercent = 90
        }).IsValid);
    }
}
