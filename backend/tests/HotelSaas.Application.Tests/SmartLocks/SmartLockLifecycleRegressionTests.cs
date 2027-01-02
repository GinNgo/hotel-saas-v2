using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Payments.Commands.CreatePayment;
using HotelSaas.Application.Public.Commands.CancelGuestBooking;
using HotelSaas.Application.Public.Queries.GetGuestBookingByToken;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Quotes.Queries.CalculateQuote;
using HotelSaas.Application.Reservations.Commands.CancelReservation;
using HotelSaas.Application.Reservations.Commands.CheckInReservation;
using HotelSaas.Application.Reservations.Commands.CheckOutReservation;
using HotelSaas.Application.Reservations.Commands.CreateReservation;
using HotelSaas.Application.Reservations.Commands.MarkNoShow;
using HotelSaas.Application.Reservations.Commands.RegenerateSmartLockPin;
using HotelSaas.Application.Reservations.Commands.RevokeSmartLockPin;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Queries.GetReservationById;
using HotelSaas.Application.Reservations.Queries.GetReservations;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Application.SmartLocks;
using HotelSaas.Application.SmartLocks.Queries.GetSmartLockDevices;
using HotelSaas.Domain.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace HotelSaas.Application.Tests.SmartLocks;

public sealed class SmartLockLifecycleRegressionTests
{
    #region In-Memory Test Harness

    private sealed class StubUserContext : ICurrentUserContext
    {
        public Guid UserId { get; set; } = Guid.NewGuid();
        public string Email { get; set; } = "reception@luxestay.vn";
        public GlobalUserRole GlobalRole { get; set; } = GlobalUserRole.TenantStaff;
        public Guid? TenantId { get; set; }
        public TenantStatus? TenantStatus { get; set; } = Domain.Enums.TenantStatus.Active;
        public Guid? PropertyId { get; set; }
        public PropertyStatus? PropertyStatus { get; set; } = Domain.Enums.PropertyStatus.Active;
        public StaffRole? StaffRole { get; set; } = Domain.Enums.StaffRole.Receptionist;
        public Guid? RoleId { get; set; }
        public bool IsTenantWide { get; set; } = true;
        public bool IsAuthenticated => UserId != Guid.Empty;
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();
        public string? IpAddress => "127.0.0.1";

        public void EnsureTenantContext() { }
        public void EnsurePropertyContext() { }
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

    private sealed class StubMembershipLookupService : IMembershipLookupService
    {
        private readonly Guid _propertyId;

        public StubMembershipLookupService(Guid propertyId) => _propertyId = propertyId;

        public Task<MembershipLookupResult> ResolveMembershipAsync(
            Guid tenantId,
            Guid userId,
            Guid? targetPropertyId,
            CancellationToken cancellationToken = default)
        {
            return Task.FromResult(MembershipLookupResult.Succeeded(
                Guid.NewGuid(),
                StaffRole.Manager,
                targetPropertyId ?? _propertyId,
                isTenantWide: true,
                excludedPropertyIds: Array.Empty<Guid>(),
                propertyStatus: PropertyStatus.Active));
        }
    }

    private sealed class StubQuoteSender : ISender
    {
        private readonly decimal _amount;
        private readonly string _roomTypeName;

        public StubQuoteSender(decimal amount, string roomTypeName)
        {
            _amount = amount;
            _roomTypeName = roomTypeName;
        }

        public Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default)
        {
            if (request is CalculateQuoteQuery q)
            {
                var quote = new QuoteDto
                {
                    PropertyId = q.PropertyId,
                    RentalType = q.RentalType.ToString(),
                    RoomTypeId = q.RoomTypeId,
                    RoomTypeName = _roomTypeName,
                    TotalAmount = _amount,
                    Currency = "VND",
                    Breakdown = new[]
                    {
                        new QuoteBreakdownItemDto
                        {
                            Description = "Tiền phòng 1 đêm",
                            UnitPrice = _amount,
                            Quantity = 1,
                            Amount = _amount
                        }
                    },
                    AppliedPolicies = new AppliedPoliciesDto
                    {
                        MaxHourlyHours = 12,
                        BufferMinutes = 30,
                        CheckInTime = new TimeOnly(14, 0),
                        CheckOutTime = new TimeOnly(12, 0)
                    }
                };
                return Task.FromResult((TResponse)(object)quote);
            }

            throw new NotSupportedException($"Unsupported request type {request.GetType().Name}");
        }

        public Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default) where TRequest : IRequest
            => throw new NotSupportedException();

        public Task<object?> Send(object request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();

        public IAsyncEnumerable<TResponse> CreateStream<TResponse>(IStreamRequest<TResponse> request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();

        public IAsyncEnumerable<object?> CreateStream(object request, CancellationToken cancellationToken = default)
            => throw new NotSupportedException();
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

    private sealed class MethodFinder : ExpressionVisitor
    {
        private readonly string _methodName;
        public bool Found { get; private set; }
        public MethodFinder(string methodName) => _methodName = methodName;

        protected override Expression VisitMethodCall(MethodCallExpression node)
        {
            if (node.Method.Name == _methodName) Found = true;
            return base.VisitMethodCall(node);
        }
    }

    private sealed class EfRewriter : ExpressionVisitor
    {
        private readonly IQueryable _root;
        private EfRewriter(IQueryable root) => _root = root;

        public static Expression Rewrite(Expression expr, IQueryable root) => new EfRewriter(root).Visit(expr);

        public static bool HasIgnoreQueryFilters(Expression expr)
        {
            var finder = new MethodFinder("IgnoreQueryFilters");
            finder.Visit(expr);
            return finder.Found;
        }

        protected override Expression VisitMethodCall(MethodCallExpression node)
            => node.Method.Name is "IgnoreQueryFilters" or "AsNoTracking" or "Include" or "ThenInclude" or "AsSplitQuery"
                ? Visit(node.Arguments[0])
                : base.VisitMethodCall(node);

        protected override Expression VisitConstant(ConstantExpression node)
            => node.Value != null &&
               node.Value.GetType().IsGenericType &&
               (node.Value.GetType().GetGenericTypeDefinition() == typeof(InMemoryDbSet<>) ||
                node.Value.GetType().GetGenericTypeDefinition() == typeof(InMemoryQueryable<>))
                ? _root.Expression
                : base.VisitConstant(node);
    }

    private sealed class InMemoryAsyncEnumerator<T> : IAsyncEnumerator<T>
    {
        private readonly IEnumerator<T> _inner;
        public InMemoryAsyncEnumerator(IEnumerator<T> inner) => _inner = inner;
        public T Current => _inner.Current;
        public ValueTask<bool> MoveNextAsync() => ValueTask.FromResult(_inner.MoveNext());
        public ValueTask DisposeAsync()
        {
            _inner.Dispose();
            return ValueTask.CompletedTask;
        }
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

        public IQueryable Resolve(Expression expression)
        {
            if (EfRewriter.HasIgnoreQueryFilters(expression))
            {
                return _data.AsQueryable();
            }

            var isScoped = typeof(ITenantScopedEntity).IsAssignableFrom(typeof(TEntity)) ||
                           typeof(IPropertyScopedEntity).IsAssignableFrom(typeof(TEntity));
            if (!isScoped)
            {
                return _data.AsQueryable();
            }

            if (!_tenantService.TenantId.HasValue)
            {
                return Array.Empty<TEntity>().AsQueryable();
            }

            var tid = _tenantService.TenantId.Value;
            return _data.Where(e => ((ITenantScopedEntity)e).TenantId == tid).AsQueryable();
        }

        public IQueryable CreateQuery(Expression expression)
        {
            var elemType = expression.Type.GetGenericArguments().First();
            return (IQueryable)Activator.CreateInstance(typeof(InMemoryQueryable<>).MakeGenericType(elemType), expression, this)!;
        }

        public IQueryable<TElement> CreateQuery<TElement>(Expression expression)
            => new InMemoryQueryable<TElement>(expression, this);

        public object? Execute(Expression expression)
        {
            var eff = Resolve(expression);
            return eff.Provider.Execute(EfRewriter.Rewrite(expression, eff));
        }

        public TResult Execute<TResult>(Expression expression)
        {
            var eff = Resolve(expression);
            return eff.Provider.Execute<TResult>(EfRewriter.Rewrite(expression, eff));
        }

        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var expected = typeof(TResult).GetGenericArguments()[0];
            var eff = Resolve(expression);
            var res = typeof(IQueryProvider)
                .GetMethod(nameof(IQueryProvider.Execute), 1, new[] { typeof(Expression) })!
                .MakeGenericMethod(expected)
                .Invoke(eff.Provider, new object[] { EfRewriter.Rewrite(expression, eff) });
            return (TResult)typeof(Task)
                .GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(expected)
                .Invoke(null, new[] { res })!;
        }
    }

    private sealed class InMemoryQueryable<TElement> : IOrderedQueryable<TElement>, IAsyncEnumerable<TElement>
    {
        private readonly Expression _expression;
        private readonly IAsyncQueryProvider _provider;

        public InMemoryQueryable(Expression expression, IAsyncQueryProvider provider)
        {
            _expression = expression;
            _provider = provider;
        }

        Type IQueryable.ElementType => typeof(TElement);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;

        public IEnumerator<TElement> GetEnumerator()
            => _provider.Execute<IEnumerable<TElement>>(_expression).GetEnumerator();

        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        public IAsyncEnumerator<TElement> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => new InMemoryAsyncEnumerator<TElement>(GetEnumerator());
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

        public override IEntityType EntityType => null!;
        Type IQueryable.ElementType => typeof(TEntity);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;

        public IEnumerator<TEntity> GetEnumerator() => ((IEnumerable<TEntity>)_provider.Resolve(_expression)).GetEnumerator();
        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        public override IAsyncEnumerator<TEntity> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => new InMemoryAsyncEnumerator<TEntity>(GetEnumerator());

        public override EntityEntry<TEntity> Add(TEntity entity)
        {
            _data.Add(entity);
            return null!;
        }

        public override void AddRange(params TEntity[] entities) => _data.AddRange(entities);
        public override void AddRange(IEnumerable<TEntity> entities) => _data.AddRange(entities);
    }

    private sealed class HarnessDbContext : IApplicationDbContext
    {
        private readonly ICurrentTenantService _tenantService;

        public List<User> UserList { get; } = new();
        public List<Tenant> TenantList { get; } = new();
        public List<Property> PropertyList { get; } = new();
        public List<RoomType> RoomTypeList { get; } = new();
        public List<Room> RoomList { get; } = new();
        public List<ServiceCatalogItem> CatalogList { get; } = new();
        public List<ServiceStockMovement> MovementList { get; } = new();
        public DbSet<ServiceCatalogItem> ServiceCatalogItems => new InMemoryDbSet<ServiceCatalogItem>(CatalogList, _tenantService);
        public DbSet<ServiceStockMovement> ServiceStockMovements => new InMemoryDbSet<ServiceStockMovement>(MovementList, _tenantService);
        public List<Reservation> ReservationList { get; } = new();
        public List<Payment> PaymentList { get; } = new();
        public List<Invoice> InvoiceList { get; } = new();
        public List<InvoiceItem> InvoiceItemList { get; } = new();
        public List<HousekeepingTask> HousekeepingTaskList { get; } = new();
        public List<PrintTemplateConfig> PrintTemplateList { get; } = new();
        public List<AuditLog> AuditLogList { get; } = new();
        public List<GuestLoyaltyMembership> MembershipList { get; } = new();
        public List<LoyaltyPointTransaction> LoyaltyTxList { get; } = new();
        public List<PropertySurchargePolicy> SurchargePolicyList { get; } = new();
        public List<RoomTypeRate> RateList { get; } = new();
        public List<GuestReview> GuestReviewList { get; } = new();
        public List<SmartLockDevice> SmartLockDeviceList { get; } = new();
        public List<SmartLockAccessLog> SmartLockAccessLogList { get; } = new();

        public HarnessDbContext(ICurrentTenantService tenantService) => _tenantService = tenantService;

        public DbSet<User> Users => new InMemoryDbSet<User>(UserList, _tenantService);
        public DbSet<Tenant> Tenants => new InMemoryDbSet<Tenant>(TenantList, _tenantService);
        public DbSet<Property> Properties => new InMemoryDbSet<Property>(PropertyList, _tenantService);
        public DbSet<RoomType> RoomTypes => new InMemoryDbSet<RoomType>(RoomTypeList, _tenantService);
        public DbSet<Room> Rooms => new InMemoryDbSet<Room>(RoomList, _tenantService);
        public DbSet<Reservation> Reservations => new InMemoryDbSet<Reservation>(ReservationList, _tenantService);
        public DbSet<Payment> Payments => new InMemoryDbSet<Payment>(PaymentList, _tenantService);
        public DbSet<Invoice> Invoices => new InMemoryDbSet<Invoice>(InvoiceList, _tenantService);
        public DbSet<InvoiceItem> InvoiceItems => new InMemoryDbSet<InvoiceItem>(InvoiceItemList, _tenantService);
        public DbSet<HousekeepingTask> HousekeepingTasks => new InMemoryDbSet<HousekeepingTask>(HousekeepingTaskList, _tenantService);
        public DbSet<PrintTemplateConfig> PrintTemplateConfigs => new InMemoryDbSet<PrintTemplateConfig>(PrintTemplateList, _tenantService);
        public DbSet<AuditLog> AuditLogs => new InMemoryDbSet<AuditLog>(AuditLogList, _tenantService);
        public DbSet<GuestLoyaltyMembership> GuestLoyaltyMemberships => new InMemoryDbSet<GuestLoyaltyMembership>(MembershipList, _tenantService);
        public DbSet<LoyaltyPointTransaction> LoyaltyPointTransactions => new InMemoryDbSet<LoyaltyPointTransaction>(LoyaltyTxList, _tenantService);
        public DbSet<PropertySurchargePolicy> PropertySurchargePolicies => new InMemoryDbSet<PropertySurchargePolicy>(SurchargePolicyList, _tenantService);
        public DbSet<RoomTypeRate> RoomTypeRates => new InMemoryDbSet<RoomTypeRate>(RateList, _tenantService);
        public DbSet<GuestReview> GuestReviews => new InMemoryDbSet<GuestReview>(GuestReviewList, _tenantService);
        public DbSet<SmartLockDevice> SmartLockDevices => new InMemoryDbSet<SmartLockDevice>(SmartLockDeviceList, _tenantService);
        public DbSet<SmartLockAccessLog> SmartLockAccessLogs => new InMemoryDbSet<SmartLockAccessLog>(SmartLockAccessLogList, _tenantService);

        public DbSet<RefreshToken> RefreshTokens => throw new NotImplementedException();
        public DbSet<AccessRole> AccessRoles => throw new NotImplementedException();
        public DbSet<PermissionFunction> PermissionFunctions => throw new NotImplementedException();
        public DbSet<RolePermission> RolePermissions => throw new NotImplementedException();
        public DbSet<TenantStaff> TenantStaffMembers => throw new NotImplementedException();
        public DbSet<Subscription> Subscriptions => throw new NotImplementedException();
        public DbSet<SubscriptionPlan> SubscriptionPlans => throw new NotImplementedException();
        public DbSet<SystemBanner> SystemBanners => throw new NotImplementedException();
        public DbSet<RoomTypeRateAudit> RoomTypeRateAudits => throw new NotImplementedException();
        public DbSet<TenantContract> TenantContracts => throw new NotImplementedException();
        public DbSet<SocialIdentity> SocialIdentities => throw new NotImplementedException();
        public DbSet<AiUsageLog> AiUsageLogs => throw new NotImplementedException();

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

    private static (
        HarnessDbContext Db,
        CurrentTenantService TenantSvc,
        CurrentPropertyService PropSvc,
        StubUserContext UserCtx,
        StubMembershipLookupService MemberSvc,
        Tenant Tenant,
        Property Property,
        RoomType RoomType,
        Room Room101NoLock,
        Room Room104WithLock,
        SmartLockDevice Device104) CreateFixture()
    {
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var staffUserId = Guid.NewGuid();

        var tenantSvc = new CurrentTenantService { TenantId = tenantId };
        var propSvc = new CurrentPropertyService { PropertyId = propertyId, IsTenantWide = true };
        var userCtx = new StubUserContext
        {
            UserId = staffUserId,
            Email = "reception@luxestay.vn",
            TenantId = tenantId,
            PropertyId = propertyId,
            IsTenantWide = true
        };
        var memberSvc = new StubMembershipLookupService(propertyId);
        var db = new HarnessDbContext(tenantSvc);

        var staffUser = new User
        {
            Id = staffUserId,
            Email = "reception@luxestay.vn",
            FullName = "Lễ tân Ca Sáng",
            GlobalRole = GlobalUserRole.TenantStaff,
            IsActive = true
        };
        db.UserList.Add(staffUser);

        var tenant = new Tenant
        {
            Id = tenantId,
            Code = "LUXE",
            Name = "LuxeStay Hospitality",
            Slug = "luxestay",
            Status = TenantStatus.Active
        };
        db.TenantList.Add(tenant);

        var property = new Property
        {
            Id = propertyId,
            TenantId = tenantId,
            Code = "LUXE-SGN",
            Name = "LuxeStay Saigon Riverside",
            Slug = "luxestay-saigon",
            Address = "102 Nguyễn Huệ, Quận 1, TP.HCM",
            Status = PropertyStatus.Active,
            CheckInTime = new TimeOnly(14, 0),
            CheckOutTime = new TimeOnly(12, 0),
            BufferMinutes = 30,
            TaxRatePercent = 8m,
            ServiceFeeRatePercent = 5m
        };
        db.PropertyList.Add(property);

        var roomType = new RoomType
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            Code = "DLX",
            Name = "Deluxe River View",
            MaxOccupancy = 2
        };
        db.RoomTypeList.Add(roomType);

        var room101 = new Room
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomTypeId = roomType.Id,
            RoomType = roomType,
            RoomNumber = "101",
            Status = RoomStatus.Clean
        };
        var room104 = new Room
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomTypeId = roomType.Id,
            RoomType = roomType,
            RoomNumber = "W10-104",
            Status = RoomStatus.Clean
        };
        db.RoomList.AddRange(room101, room104);

        var device104 = new SmartLockDevice
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomId = room104.Id,
            Room = room104,
            DeviceCode = "MOCK-STG-104",
            DeviceName = "SmartLock W10-104",
            Provider = SmartLockProvider.MockVirtual,
            BatteryPercent = 96,
            IsOnline = true
        };
        db.SmartLockDeviceList.Add(device104);

        return (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, roomType, room101, room104, device104);
    }

    #endregion

    [Theory]
    [InlineData("Phòng 101", "101", false)]
    [InlineData("  PHONG   w10-104 ", "W10-104", true)]
    public async Task GetReservations_ExplicitRoomSearch_OnlyReturnsTheMatchingRoomAndItsLock(
        string search, string expectedNumber, bool hasLock)
    {
        var (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, _, room101, room104, _) = CreateFixture();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        foreach (var room in new[] { room101, room104 })
        {
            db.ReservationList.Add(new Reservation
            {
                Id = Guid.NewGuid(), PropertyId = property.Id, TenantId = tenant.Id,
                RoomId = room.Id, Room = room, CheckInDate = today, CheckOutDate = today.AddDays(1),
                GuestPhone = "0900101000", ConfirmationCode = "RES-W10-104-" + room.RoomNumber
            });
        }

        var handler = new GetReservationsQueryHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var result = await handler.Handle(new GetReservationsQuery(property.Id, Search: search), CancellationToken.None);
        var item = Assert.Single(result.Items);
        Assert.Equal(1, result.TotalCount);
        Assert.Equal(expectedNumber, item.RoomNumber);
        Assert.Equal(hasLock, item.HasSmartLock);

        var general = await handler.Handle(new GetReservationsQuery(property.Id, Search: "101"), CancellationToken.None);
        Assert.Equal(2, general.TotalCount);
    }

    [Fact]
    public async Task Turnover_CleanRoomCannotBeOccupiedOrIssueAPinBeforeBufferEnds()
    {
        var (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, type, _, room, _) = CreateFixture();
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        property.BufferMinutes = 60;
        room.LastCheckOutAtUtc = now.AddMinutes(-40);
        room.Status = RoomStatus.Clean;
        var booking = new Reservation
        {
            Id = Guid.NewGuid(), PropertyId = property.Id, TenantId = tenant.Id, RoomId = room.Id,
            Room = room, CheckInDate = today, CheckOutDate = today.AddDays(1),
            ConfirmationCode = "RES-TURNOVER", Status = ReservationStatus.Confirmed
        };
        db.ReservationList.Add(booking);
        var checkIn = new CheckInReservationCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var conflict = await Assert.ThrowsAsync<ConflictException>(() => checkIn.Handle(
            new CheckInReservationCommand(booking.Id, property.Id), CancellationToken.None));
        Assert.Equal("ERR_ROOM_TURNOVER", conflict.ErrorCode);

        var create = new CreateReservationCommandHandler(db, tenantSvc, userCtx, memberSvc,
            new StubQuoteSender(1_200_000m, type.Name), propSvc);
        var request = new CreateReservationCommand(property.Id, room.Id, RentalType.Hourly,
            now.AddHours(1), now.AddHours(3), null, null, "Guest", null, null, ImmediateCheckIn: true);
        var walkIn = await Assert.ThrowsAsync<ConflictException>(() => create.Handle(request, CancellationToken.None));
        Assert.Equal("ERR_ROOM_TURNOVER", walkIn.ErrorCode);
        Assert.Equal(ReservationStatus.Confirmed, booking.Status);
        Assert.Equal(RoomStatus.Clean, room.Status);
        Assert.Single(db.ReservationList);
        Assert.Empty(db.SmartLockAccessLogList);
    }

    [Fact]
    public async Task CheckIn_And_WalkIn_WithoutSmartLockDevice_NeverGeneratePin_SetHasSmartLockFalse_AndWriteZeroAccessLogs()
    {
        var (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, roomType, room101, _, _) = CreateFixture();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var confirmedRes = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomId = room101.Id,
            Room = room101,
            GuestName = "Khách Phòng Thường 101",
            GuestEmail = "room101@example.com",
            CheckInDate = today,
            CheckOutDate = today.AddDays(1),
            NumberOfGuests = 2,
            TotalAmount = 1_000_000m,
            Status = ReservationStatus.Confirmed,
            ConfirmationCode = "RES-STD101"
        };
        db.ReservationList.Add(confirmedRes);

        var checkInHandler = new CheckInReservationCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var checkedInDto = await checkInHandler.Handle(
            new CheckInReservationCommand(confirmedRes.Id, property.Id),
            CancellationToken.None);

        Assert.Equal(ReservationStatus.CheckedIn, checkedInDto.Status);
        Assert.False(checkedInDto.HasSmartLock);
        Assert.Null(checkedInDto.SmartLockDeviceCode);
        Assert.Null(checkedInDto.SmartLockPin);
        Assert.Null(checkedInDto.SmartLockStatus);
        Assert.Null(confirmedRes.SmartLockPin);
        Assert.Null(confirmedRes.SmartLockStatus);
        Assert.Null(confirmedRes.SmartLockActivatedAtUtc);
        Assert.Empty(db.SmartLockAccessLogList);

        // Also verify walk-in CreateReservation(ImmediateCheckIn = true) on another non-SmartLock room
        var room102 = new Room
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomTypeId = roomType.Id,
            RoomType = roomType,
            RoomNumber = "102",
            Status = RoomStatus.Clean
        };
        db.RoomList.Add(room102);

        var createHandler = new CreateReservationCommandHandler(
            db,
            tenantSvc,
            userCtx,
            memberSvc,
            new StubQuoteSender(1_200_000m, roomType.Name),
            propSvc);

        var walkInDto = await createHandler.Handle(
            new CreateReservationCommand(
                PropertyId: property.Id,
                RoomId: room102.Id,
                RentalType: RentalType.Overnight,
                StartAtUtc: DateTime.UtcNow,
                EndAtUtc: DateTime.UtcNow.AddDays(1),
                CheckInDate: today,
                CheckOutDate: today.AddDays(1),
                GuestName: "Khách Walk-in 102",
                GuestEmail: "walkin102@example.com",
                GuestPhone: "0901112223",
                NumberOfGuests: 1,
                CustomerNotes: null,
                ExpectedTotalAmount: 1_200_000m,
                IdempotencyKey: Guid.NewGuid().ToString(),
                ImmediateCheckIn: true),
            CancellationToken.None);

        Assert.Equal(ReservationStatus.CheckedIn, walkInDto.Status);
        Assert.False(walkInDto.HasSmartLock);
        Assert.Null(walkInDto.SmartLockDeviceCode);
        Assert.Null(walkInDto.SmartLockPin);
        Assert.Null(walkInDto.SmartLockStatus);
        Assert.Empty(db.SmartLockAccessLogList);
    }

    [Fact]
    public async Task CheckIn_WithSmartLockDevice_Issues6DigitPinForPmsOnly_WritesMaskedIssuedLog_WhilePublicB2CLookupAlwaysReturnsNullPin()
    {
        var (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, roomType, _, room104, device104) = CreateFixture();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var lookupToken = "tok-online-room104-" + Guid.NewGuid().ToString("N");

        var snapshot = new ReservationSnapshot
        {
            RentalType = RentalType.Overnight,
            StartAtUtc = DateTime.UtcNow.AddHours(2),
            EndAtUtc = DateTime.UtcNow.AddDays(1),
            RoomTypeId = roomType.Id,
            RoomTypeName = roomType.Name,
            TotalAmount = 1_500_000m,
            DepositRequired = 450_000m,
            IsOnlineHold = true,
            HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(15),
            LookupToken = lookupToken,
            TokenExpiresAtUtc = DateTime.UtcNow.AddDays(14)
        };

        var reservation = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomId = room104.Id,
            Room = room104,
            GuestName = "Nguyễn Văn An",
            GuestEmail = "an.guest@example.com",
            GuestPhone = "0908889999",
            CheckInDate = today,
            CheckOutDate = today.AddDays(1),
            NumberOfGuests = 2,
            TotalAmount = 1_500_000m,
            Status = ReservationStatus.PendingPayment,
            ConfirmationCode = "RES-FZETVH",
            Notes = ReservationSnapshotHelper.Serialize(snapshot)
        };
        db.ReservationList.Add(reservation);

        // 1. Deposit payment transitions PendingPayment -> Confirmed WITHOUT generating a SmartLock PIN
        var payHandler = new CreatePaymentCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        await payHandler.Handle(
            new CreatePaymentCommand(
                ReservationId: reservation.Id,
                PropertyId: property.Id,
                Amount: 450_000m,
                Method: PaymentMethod.BankTransfer,
                TransactionRef: "SEPAY-DEPOSIT-450K",
                IsDeposit: true,
                IdempotencyKey: Guid.NewGuid().ToString()),
            CancellationToken.None);

        Assert.Equal(ReservationStatus.Confirmed, reservation.Status);
        Assert.Null(reservation.SmartLockPin);
        Assert.Equal("PendingCheckIn", reservation.SmartLockStatus);
        Assert.Null(reservation.SmartLockActivatedAtUtc);
        Assert.Empty(db.SmartLockAccessLogList);

        // Device list reflects PendingCheckIn while booking is Confirmed
        var devicesQuery = new GetSmartLockDevicesQueryHandler(db, tenantSvc, propSvc, userCtx);
        var devicesBeforeCheckIn = await devicesQuery.Handle(new GetSmartLockDevicesQuery(room104.Id), CancellationToken.None);
        Assert.Equal("PendingCheckIn", Assert.Single(devicesBeforeCheckIn.Items).ActivePinStatus);

        // PMS GetReservationById on Confirmed shows HasSmartLock = true, PendingCheckIn, and null PIN
        var getByIdHandler = new GetReservationByIdQueryHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var pmsConfirmed = await getByIdHandler.Handle(new GetReservationByIdQuery(reservation.Id, property.Id), CancellationToken.None);
        Assert.True(pmsConfirmed.HasSmartLock);
        Assert.Equal("MOCK-STG-104", pmsConfirmed.SmartLockDeviceCode);
        Assert.Equal("PendingCheckIn", pmsConfirmed.SmartLockStatus);
        Assert.Null(pmsConfirmed.SmartLockPin);

        // 2. Front-desk receptionist performs Check-in -> 6-digit CSPRNG PIN issued + SmartLockAccessLog(Issued)
        var checkInHandler = new CheckInReservationCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var pmsCheckedIn = await checkInHandler.Handle(
            new CheckInReservationCommand(reservation.Id, property.Id),
            CancellationToken.None);

        Assert.Equal(ReservationStatus.CheckedIn, pmsCheckedIn.Status);
        Assert.True(pmsCheckedIn.HasSmartLock);
        Assert.Equal("MOCK-STG-104", pmsCheckedIn.SmartLockDeviceCode);
        Assert.Equal("Active", pmsCheckedIn.SmartLockStatus);
        Assert.NotNull(pmsCheckedIn.SmartLockPin);
        Assert.Matches(@"^\d{6}$", pmsCheckedIn.SmartLockPin!);
        Assert.NotNull(reservation.SmartLockActivatedAtUtc);

        var issuedPin = pmsCheckedIn.SmartLockPin!;
        var issuedLog = Assert.Single(db.SmartLockAccessLogList);
        Assert.Equal(SmartLockAccessAction.Issued, issuedLog.Action);
        Assert.Equal(device104.Id, issuedLog.SmartLockDeviceId);
        Assert.Equal(reservation.Id, issuedLog.ReservationId);
        Assert.Equal(room104.Id, issuedLog.RoomId);
        Assert.Equal(SmartLockPinMasker.MaskPin(issuedPin), issuedLog.MaskedPin);
        Assert.False(SmartLockPinMasker.ContainsPlaintextPin(issuedLog.MaskedPin, issuedPin));

        // 3. Authenticated PMS queries (GetReservationById & GetReservations & GetSmartLockDevices) see live Active state
        var pmsDetailAfterCheckIn = await getByIdHandler.Handle(new GetReservationByIdQuery(reservation.Id, property.Id), CancellationToken.None);
        Assert.True(pmsDetailAfterCheckIn.HasSmartLock);
        Assert.Equal("MOCK-STG-104", pmsDetailAfterCheckIn.SmartLockDeviceCode);
        Assert.Equal("Active", pmsDetailAfterCheckIn.SmartLockStatus);
        Assert.Equal(issuedPin, pmsDetailAfterCheckIn.SmartLockPin);

        var getListHandler = new GetReservationsQueryHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var pmsList = await getListHandler.Handle(new GetReservationsQuery(property.Id), CancellationToken.None);
        var listItem = Assert.Single(pmsList.Items);
        Assert.True(listItem.HasSmartLock);
        Assert.Equal("MOCK-STG-104", listItem.SmartLockDeviceCode);
        Assert.Equal("Active", listItem.SmartLockStatus);
        Assert.Equal(issuedPin, listItem.SmartLockPin);

        var devicesAfterCheckIn = await devicesQuery.Handle(new GetSmartLockDevicesQuery(room104.Id), CancellationToken.None);
        Assert.Equal("Active", Assert.Single(devicesAfterCheckIn.Items).ActivePinStatus);

        // 4. CRITICAL SECURITY INVARIANT: Public B2C GetGuestBookingByToken STILL returns SmartLockPin == null
        // even when status is CheckedIn and queried with full secret LookupToken or ConfirmationCode!
        var publicLookupHandler = new GetGuestBookingByTokenQueryHandler(db);
        var b2cByToken = await publicLookupHandler.Handle(new GetGuestBookingByTokenQuery(lookupToken), CancellationToken.None);
        Assert.Equal("CheckedIn", b2cByToken.Status);
        Assert.Null(b2cByToken.SmartLockPin);

        var b2cByCode = await publicLookupHandler.Handle(new GetGuestBookingByTokenQuery("RES-FZETVH"), CancellationToken.None);
        Assert.Equal("CheckedIn", b2cByCode.Status);
        Assert.Null(b2cByCode.SmartLockPin);
    }

    [Fact]
    public async Task CheckIn_WithOfflineSmartLockDevice_DoesNotBlockCheckIn_AndNotesOfflineFallbackInAccessLog()
    {
        var (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, _, _, room104, device104) = CreateFixture();
        device104.IsOnline = false;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var reservation = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomId = room104.Id,
            Room = room104,
            GuestName = "Khách Offline Lock",
            GuestEmail = "offline@example.com",
            CheckInDate = today,
            CheckOutDate = today.AddDays(1),
            TotalAmount = 900_000m,
            Status = ReservationStatus.Confirmed,
            ConfirmationCode = "RES-OFF104"
        };
        db.ReservationList.Add(reservation);

        var checkInHandler = new CheckInReservationCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var result = await checkInHandler.Handle(new CheckInReservationCommand(reservation.Id, property.Id), CancellationToken.None);

        Assert.Equal(ReservationStatus.CheckedIn, result.Status);
        Assert.True(result.HasSmartLock);
        Assert.NotNull(result.SmartLockPin);
        Assert.Matches(@"^\d{6}$", result.SmartLockPin!);

        var log = Assert.Single(db.SmartLockAccessLogList);
        Assert.Equal(SmartLockAccessAction.Issued, log.Action);
        Assert.Contains("Offline", log.Reason, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task CheckOut_WithSmartLockDeviceAndActivePin_ScrubsPin_WritesRevokedAccessLog_AndClearsDeviceActivePinStatus()
    {
        var (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, _, _, room104, device104) = CreateFixture();
        var vnTz = ReservationTimeHelper.GetVietnamTimeZone();
        var todayVn = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, vnTz));

        var reservation = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomId = room104.Id,
            Room = room104,
            GuestName = "Khách CheckOut 104",
            GuestEmail = "checkout104@example.com",
            CheckInDate = todayVn.AddDays(-1),
            CheckOutDate = todayVn,
            TotalAmount = 1_130_000m,
            Status = ReservationStatus.Confirmed,
            ConfirmationCode = "RES-CO104"
        };
        db.ReservationList.Add(reservation);
        db.PaymentList.Add(new Payment
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            ReservationId = reservation.Id,
            Amount = 1_130_000m,
            Method = PaymentMethod.Cash,
            Status = PaymentStatus.Completed
        });

        var checkInHandler = new CheckInReservationCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var checkedIn = await checkInHandler.Handle(new CheckInReservationCommand(reservation.Id, property.Id), CancellationToken.None);
        var issuedPin = checkedIn.SmartLockPin!;
        var expectedMasked = SmartLockPinMasker.MaskPin(issuedPin);

        var checkOutHandler = new CheckOutReservationCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        var checkedOut = await checkOutHandler.Handle(new CheckOutReservationCommand(reservation.Id, property.Id), CancellationToken.None);

        Assert.Equal(ReservationStatus.CheckedOut, checkedOut.Status);
        Assert.NotNull(room104.LastCheckOutAtUtc);
        Assert.True(checkedOut.HasSmartLock);
        Assert.Equal("MOCK-STG-104", checkedOut.SmartLockDeviceCode);
        Assert.Equal("Expired", checkedOut.SmartLockStatus);
        Assert.Null(checkedOut.SmartLockPin);
        Assert.Null(reservation.SmartLockPin);
        Assert.Equal("Expired", reservation.SmartLockStatus);

        Assert.Equal(2, db.SmartLockAccessLogList.Count);
        var revokedLog = db.SmartLockAccessLogList.Last();
        Assert.Equal(SmartLockAccessAction.Revoked, revokedLog.Action);
        Assert.Equal(device104.Id, revokedLog.SmartLockDeviceId);
        Assert.Equal(reservation.Id, revokedLog.ReservationId);
        Assert.Equal(expectedMasked, revokedLog.MaskedPin);
        Assert.False(SmartLockPinMasker.ContainsPlaintextPin(revokedLog.MaskedPin, issuedPin));

        var devicesQuery = new GetSmartLockDevicesQueryHandler(db, tenantSvc, propSvc, userCtx);
        var devicesAfterCheckOut = await devicesQuery.Handle(new GetSmartLockDevicesQuery(room104.Id), CancellationToken.None);
        Assert.Equal("None", Assert.Single(devicesAfterCheckOut.Items).ActivePinStatus);
    }

    [Theory]
    [InlineData("cancel")]
    [InlineData("noShow")]
    [InlineData("audit")]
    public async Task BeforeArrival_ReturnsOnlyPostedStockForTheCorrectBranch(string action)
    {
        var (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, roomType, _, room, _) = CreateFixture();
        var item = ServiceCatalogItem.Defaults(tenant.Id, property.Id)[0];
        var other = ServiceCatalogItem.Defaults(tenant.Id, Guid.NewGuid())[0];
        item.TrackStock = other.TrackStock = true;
        db.CatalogList.AddRange([item, other]);
        var start = DateTime.UtcNow.AddDays(action == "cancel" ? 3 : -3);
        var date = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(start, ReservationTimeHelper.GetVietnamTimeZone()));
        var first = Guid.NewGuid();
        var second = Guid.NewGuid();
        var stay = new Reservation
        {
            Id = Guid.NewGuid(), TenantId = tenant.Id, PropertyId = property.Id, RoomId = room.Id, Room = room,
            ConfirmationCode = "RES-RETURN", GuestName = "Test", CheckInDate = date, CheckOutDate = date.AddDays(1),
            TotalAmount = 1_045_000m, Status = ReservationStatus.Confirmed,
            Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
            {
                RoomTypeId = roomType.Id, RoomTypeName = "Standard", RentalType = RentalType.Overnight,
                StartAtUtc = start, EndAtUtc = start.AddDays(1), TotalAmount = 1_045_000m,
                StockDebitedLines = [first, second],
                Breakdown =
                [
                    new QuoteBreakdownItemDto { Category = "Room", Quantity = 1, Amount = 1_000_000m },
                    new QuoteBreakdownItemDto { CatalogItemId = item.Id, FolioLineId = first, Quantity = 1, Amount = 15_000m },
                    new QuoteBreakdownItemDto { CatalogItemId = item.Id, FolioLineId = second, Quantity = 2, Amount = 30_000m }
                ]
            })
        };
        db.ReservationList.Add(stay);
        if (action == "cancel")
        {
            var handler = new CancelReservationCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
            await handler.Handle(new CancelReservationCommand(stay.Id, property.Id, "Khách hủy"), default);
        }
        else if (action == "noShow")
        {
            var handler = new MarkNoShowCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
            await handler.Handle(new MarkNoShowCommand(stay.Id, property.Id, "Khách vắng mặt"), default);
        }
        else
        {
            var services = new ServiceCollection();
            services.AddSingleton<IApplicationDbContext>(db);
            services.AddSingleton<ICurrentTenantService>(tenantSvc);
            services.AddSingleton<ICurrentPropertyService>(propSvc);
            await using var provider = services.BuildServiceProvider();
            var audit = new NightAuditBackgroundService(provider.GetRequiredService<IServiceScopeFactory>(),
                NullLogger<NightAuditBackgroundService>.Instance);
            Assert.Equal(1, await audit.ExecuteNightAuditIterationAsync(default));
            Assert.Equal(0, await audit.ExecuteNightAuditIterationAsync(default));
        }

        Assert.Equal(action == "cancel" ? ReservationStatus.Cancelled : ReservationStatus.NoShow, stay.Status);
        Assert.Equal(3m, item.StockQuantity);
        Assert.Equal(0m, other.StockQuantity);
        var movement = Assert.Single(db.MovementList);
        Assert.Equal(stay.Id, movement.ReservationId);
        Assert.Equal(property.Id, movement.PropertyId);
        Assert.Equal(3m, movement.QuantityDelta);
    }

    [Fact]
    public async Task Cancel_GuestCancel_MarkNoShow_AndNightAudit_ScrubAnyExistingPin_AndWriteRevokedAccessLog()
    {
        var (db, tenantSvc, propSvc, userCtx, memberSvc, tenant, property, roomType, _, room104, device104) = CreateFixture();
        var vnTz = ReservationTimeHelper.GetVietnamTimeZone();
        var todayVn = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, vnTz));

        // 1. Staff Cancel on a reservation with an existing/legacy PIN -> scrubs PIN + writes Revoked log
        var staffCancelRes = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomId = room104.Id,
            Room = room104,
            GuestName = "Staff Cancel Legacy Pin",
            GuestEmail = "staffcancel@example.com",
            CheckInDate = todayVn.AddDays(3),
            CheckOutDate = todayVn.AddDays(4),
            TotalAmount = 1_000_000m,
            Status = ReservationStatus.Confirmed,
            SmartLockPin = "482910",
            SmartLockStatus = "Active",
            ConfirmationCode = "RES-CAN104"
        };

        // 2. Guest B2C Cancel on a reservation with a legacy PIN -> scrubs PIN + writes Revoked log
        var guestCancelToken = "tok-cancel-legacy-" + Guid.NewGuid().ToString("N");
        var guestCancelRes = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomId = room104.Id,
            Room = room104,
            GuestName = "Guest Cancel Legacy Pin",
            GuestEmail = "guestcancel@example.com",
            CheckInDate = todayVn.AddDays(5),
            CheckOutDate = todayVn.AddDays(6),
            TotalAmount = 1_000_000m,
            Status = ReservationStatus.Confirmed,
            SmartLockPin = "739184",
            SmartLockStatus = "Active",
            ConfirmationCode = "RES-GCAN04",
            Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
            {
                RentalType = RentalType.Overnight,
                StartAtUtc = DateTime.UtcNow.AddDays(5),
                EndAtUtc = DateTime.UtcNow.AddDays(6),
                RoomTypeId = roomType.Id,
                RoomTypeName = roomType.Name,
                TotalAmount = 1_000_000m,
                LookupToken = guestCancelToken,
                TokenExpiresAtUtc = DateTime.UtcNow.AddDays(14)
            })
        };

        // 3. MarkNoShow on a Confirmed reservation with NO PIN (new normal rule) -> sets Revoked, 0 access logs
        var cleanNoShowRes = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomId = room104.Id,
            Room = room104,
            GuestName = "Clean Confirmed NoShow",
            CheckInDate = todayVn,
            CheckOutDate = todayVn.AddDays(1),
            TotalAmount = 1_000_000m,
            Status = ReservationStatus.Confirmed,
            SmartLockPin = null,
            SmartLockStatus = "PendingCheckIn",
            ConfirmationCode = "RES-NSCLN"
        };

        // 4. NightAuditBackgroundService on a past-cutoff legacy Confirmed reservation with PIN -> scrubs PIN + writes Revoked log
        var nightAuditLegacyRes = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = tenant.Id,
            PropertyId = property.Id,
            RoomId = room104.Id,
            Room = room104,
            GuestName = "NightAudit Legacy Pin",
            CheckInDate = todayVn.AddDays(-2),
            CheckOutDate = todayVn.AddDays(-1),
            TotalAmount = 1_000_000m,
            Status = ReservationStatus.Confirmed,
            SmartLockPin = "915263",
            SmartLockStatus = "Active",
            ConfirmationCode = "RES-NALGC"
        };

        db.ReservationList.AddRange(staffCancelRes, guestCancelRes, cleanNoShowRes, nightAuditLegacyRes);

        var cancelHandler = new CancelReservationCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        await cancelHandler.Handle(new CancelReservationCommand(staffCancelRes.Id, property.Id, "Khách gọi hủy"), CancellationToken.None);
        Assert.Null(staffCancelRes.SmartLockPin);
        Assert.Equal("Revoked", staffCancelRes.SmartLockStatus);

        var guestCancelHandler = new CancelGuestBookingCommandHandler(db, userCtx, tenantService: tenantSvc, propertyService: propSvc);
        var guestCancelledDto = await guestCancelHandler.Handle(
            new CancelGuestBookingCommand(guestCancelToken, "guestcancel@example.com", "Đổi kế hoạch"),
            CancellationToken.None);
        Assert.Null(guestCancelledDto.SmartLockPin);
        Assert.Null(guestCancelRes.SmartLockPin);
        Assert.Equal("Revoked", guestCancelRes.SmartLockStatus);

        var markNoShowHandler = new MarkNoShowCommandHandler(db, tenantSvc, userCtx, memberSvc, propSvc);
        await markNoShowHandler.Handle(new MarkNoShowCommand(cleanNoShowRes.Id, property.Id, "Không đến"), CancellationToken.None);
        Assert.Null(cleanNoShowRes.SmartLockPin);
        Assert.Equal("Revoked", cleanNoShowRes.SmartLockStatus);

        var services = new ServiceCollection();
        services.AddSingleton<IApplicationDbContext>(db);
        services.AddSingleton<ICurrentTenantService>(tenantSvc);
        services.AddSingleton<ICurrentPropertyService>(propSvc);
        await using var provider = services.BuildServiceProvider();
        var nightAudit = new NightAuditBackgroundService(
            provider.GetRequiredService<IServiceScopeFactory>(),
            NullLogger<NightAuditBackgroundService>.Instance);
        var swept = await nightAudit.ExecuteNightAuditIterationAsync(CancellationToken.None);
        Assert.Equal(1, swept);
        Assert.Null(nightAuditLegacyRes.SmartLockPin);
        Assert.Equal("Revoked", nightAuditLegacyRes.SmartLockStatus);

        // Exactly 3 Revoked logs written (for the 3 reservations that had PINs; 0 for cleanNoShowRes which never had a PIN)
        Assert.Equal(3, db.SmartLockAccessLogList.Count);
        Assert.All(db.SmartLockAccessLogList, log =>
        {
            Assert.Equal(SmartLockAccessAction.Revoked, log.Action);
            Assert.Equal(device104.Id, log.SmartLockDeviceId);
        });
        Assert.Contains(db.SmartLockAccessLogList, l => l.ReservationId == staffCancelRes.Id && l.MaskedPin == "****10");
        Assert.Contains(db.SmartLockAccessLogList, l => l.ReservationId == guestCancelRes.Id && l.MaskedPin == "****84");
        Assert.Contains(db.SmartLockAccessLogList, l => l.ReservationId == nightAuditLegacyRes.Id && l.MaskedPin == "****63");
        Assert.DoesNotContain(db.SmartLockAccessLogList, l => l.ReservationId == cleanNoShowRes.Id);
    }
}
