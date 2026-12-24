using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Invoices.Commands.IssueOfficialInvoice;
using HotelSaas.Application.Invoices.Commands.SendInvoiceEmail;
using HotelSaas.Application.Invoices.Queries.GetInvoiceById;
using HotelSaas.Application.Invoices.Queries.GetInvoices;
using HotelSaas.Application.Invoices.Queries.GetMonthlyArSummary;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;
using Xunit;

namespace HotelSaas.Application.Tests.Invoices;

/// <summary>
/// Verifies CQRS invoice ledger queries, accounts receivable aggregation,
/// branch/tenant isolation, and official invoice issuance rules.
/// </summary>
public sealed class InvoiceHandlersTests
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

    private sealed class FakeInvoiceDbContext : IApplicationDbContext
    {
        public int SaveChangesCount { get; private set; }

        public FakeDbSet<Property> PropertiesSet { get; } = new();
        public FakeDbSet<RoomType> RoomTypesSet { get; } = new();
        public FakeDbSet<Room> RoomsSet { get; } = new();
        public FakeDbSet<Reservation> ReservationsSet { get; } = new();
        public FakeDbSet<Payment> PaymentsSet { get; } = new();
        public FakeDbSet<Invoice> InvoicesSet { get; } = new();
        public FakeDbSet<InvoiceItem> InvoiceItemsSet { get; } = new();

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

        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            SaveChangesCount++;
            return Task.FromResult(1);
        }
    }

    private sealed class FakeCurrentUserContext : ICurrentUserContext
    {
        public Guid UserId { get; init; } = Guid.NewGuid();
        public string Email { get; init; } = "accountant@hotel.test";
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

    [Fact]
    public async Task GetInvoices_FiltersByBranchSearchStatusDates_AndPreventsCrossBranchLeak()
    {
        var tenantId = Guid.NewGuid();
        var branchAId = Guid.NewGuid();
        var branchBId = Guid.NewGuid();
        var resA1Id = Guid.NewGuid();
        var resA2Id = Guid.NewGuid();
        var resB1Id = Guid.NewGuid();

        var db = new FakeInvoiceDbContext();
        db.ReservationsSet.AddRange(
            new Reservation { Id = resA1Id, TenantId = tenantId, PropertyId = branchAId, ConfirmationCode = "RES-A1", GuestName = "Nguyen Van An", TotalAmount = 2_000_000m },
            new Reservation { Id = resA2Id, TenantId = tenantId, PropertyId = branchAId, ConfirmationCode = "RES-A2", GuestName = "Tran Thi Binh", TotalAmount = 1_500_000m },
            new Reservation { Id = resB1Id, TenantId = tenantId, PropertyId = branchBId, ConfirmationCode = "RES-B1", GuestName = "Le Quoc Cuong", TotalAmount = 3_000_000m });

        // 10 Nov 2026 in UTC+7 starts at 2026-11-09T17:00:00Z
        db.InvoicesSet.AddRange(
            new Invoice
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                ReservationId = resA1Id,
                InvoiceNumber = "INV-20261110-A1",
                GuestName = "Nguyen Van An",
                Status = InvoiceStatus.Issued,
                IssuedAtUtc = new DateTime(2026, 11, 10, 3, 0, 0, DateTimeKind.Utc),
                GrandTotal = 2_000_000m
            },
            new Invoice
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                ReservationId = resA2Id,
                InvoiceNumber = "INV-20261112-A2",
                GuestName = "Tran Thi Binh",
                Status = InvoiceStatus.Voided,
                IssuedAtUtc = new DateTime(2026, 11, 12, 3, 0, 0, DateTimeKind.Utc),
                GrandTotal = 1_500_000m
            },
            new Invoice
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                ReservationId = resB1Id,
                InvoiceNumber = "INV-20261110-B1",
                GuestName = "Le Quoc Cuong",
                Status = InvoiceStatus.Issued,
                IssuedAtUtc = new DateTime(2026, 11, 10, 4, 0, 0, DateTimeKind.Utc),
                GrandTotal = 3_000_000m
            });

        db.PaymentsSet.AddRange(
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchAId, ReservationId = resA1Id, Amount = 1_200_000m, Method = PaymentMethod.VNPay, Status = PaymentStatus.Completed },
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchAId, ReservationId = resA1Id, Amount = 500_000m, Method = PaymentMethod.Cash, Status = PaymentStatus.Pending });

        var branchUser = new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchAId, IsTenantWide = false };
        var handler = new GetInvoicesQueryHandler(db, branchUser);

        var filtered = await handler.Handle(
            new GetInvoicesQuery(
                Page: 1,
                PageSize: 10,
                PropertyId: null,
                Status: InvoiceStatus.Issued,
                FromDate: new DateOnly(2026, 11, 10),
                ToDate: new DateOnly(2026, 11, 10),
                Search: "res-a1"),
            CancellationToken.None);

        Assert.Equal(1, filtered.TotalCount);
        var item = Assert.Single(filtered.Items);
        Assert.Equal("INV-20261110-A1", item.InvoiceNumber);
        Assert.Equal(branchAId, item.PropertyId);
        Assert.Equal(2_000_000m, item.GrandTotal);
        Assert.Equal(1_200_000m, item.PaidAmount);
        Assert.Equal(800_000m, item.Balance);

        // Non-tenant-wide user requesting another branch MUST fail closed
        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            handler.Handle(new GetInvoicesQuery(PropertyId: branchBId), CancellationToken.None));
        Assert.Equal("ERR_PROPERTY_FORBIDDEN", ex.ErrorCode);

        // Tenant-wide user sees both branches unless filtered
        var hqUser = new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchAId, IsTenantWide = true };
        var hqHandler = new GetInvoicesQueryHandler(db, hqUser);
        var allInvoices = await hqHandler.Handle(new GetInvoicesQuery(Page: 1, PageSize: 10), CancellationToken.None);
        Assert.Equal(3, allInvoices.TotalCount);
    }

    [Fact]
    public async Task GetInvoiceById_ReturnsItemsPaymentsAndBuyerInfo_AndThrows404ForOtherBranch()
    {
        var tenantId = Guid.NewGuid();
        var branchAId = Guid.NewGuid();
        var branchBId = Guid.NewGuid();
        var resAId = Guid.NewGuid();
        var resBId = Guid.NewGuid();
        var invAId = Guid.NewGuid();
        var invBId = Guid.NewGuid();

        var db = new FakeInvoiceDbContext();
        db.ReservationsSet.AddRange(
            new Reservation { Id = resAId, TenantId = tenantId, PropertyId = branchAId, ConfirmationCode = "CONF-A", GuestName = "Hoang Minh" },
            new Reservation { Id = resBId, TenantId = tenantId, PropertyId = branchBId, ConfirmationCode = "CONF-B", GuestName = "Doanh Nghiep B" });

        db.InvoicesSet.AddRange(
            new Invoice
            {
                Id = invAId,
                TenantId = tenantId,
                ReservationId = resAId,
                InvoiceNumber = "INV-20261115-A",
                GuestName = "Hoang Minh",
                Status = InvoiceStatus.Issued,
                IssuedAtUtc = new DateTime(2026, 11, 15, 5, 0, 0, DateTimeKind.Utc),
                Subtotal = 1_800_000m,
                TaxAmount = 180_000m,
                ServiceFeeAmount = 90_000m,
                DiscountAmount = 70_000m,
                GrandTotal = 2_000_000m,
                BuyerCompanyName = "Cong Ty TNHH ABC",
                BuyerTaxCode = "0312345678",
                BuyerAddress = "12 Le Loi, Q1, TP.HCM",
                BuyerEmail = "ketoan@abc.vn"
            },
            new Invoice
            {
                Id = invBId,
                TenantId = tenantId,
                ReservationId = resBId,
                InvoiceNumber = "INV-20261115-B",
                GuestName = "Doanh Nghiep B",
                Status = InvoiceStatus.Issued,
                IssuedAtUtc = new DateTime(2026, 11, 15, 6, 0, 0, DateTimeKind.Utc),
                GrandTotal = 5_000_000m
            });

        db.InvoiceItemsSet.AddRange(
            new InvoiceItem { Id = Guid.NewGuid(), InvoiceId = invAId, ItemCode = "SVC-SPA", Description = "Spa package", Quantity = 1, UnitPrice = 200_000m, Amount = 200_000m, SortOrder = 2 },
            new InvoiceItem { Id = Guid.NewGuid(), InvoiceId = invAId, ItemCode = "ROOM", Description = "Deluxe Room", Quantity = 2, UnitPrice = 900_000m, Amount = 1_800_000m, SortOrder = 1 });

        db.PaymentsSet.AddRange(
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchAId, ReservationId = resAId, Amount = 1_500_000m, Method = PaymentMethod.BankTransfer, Status = PaymentStatus.Completed, TransactionRef = "TXN-1", PaidAtUtc = new DateTime(2026, 11, 15, 4, 0, 0, DateTimeKind.Utc) },
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchAId, ReservationId = resAId, Amount = 300_000m, Method = PaymentMethod.Cash, Status = PaymentStatus.Refunded, PaidAtUtc = new DateTime(2026, 11, 15, 5, 0, 0, DateTimeKind.Utc) });

        var branchUser = new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchAId, IsTenantWide = false };
        var handler = new GetInvoiceByIdQueryHandler(db, branchUser);

        var detail = await handler.Handle(new GetInvoiceByIdQuery(invAId), CancellationToken.None);

        Assert.Equal("INV-20261115-A", detail.InvoiceNumber);
        Assert.Equal(2_000_000m, detail.GrandTotal);
        Assert.Equal(1_500_000m, detail.PaidAmount);
        Assert.Equal(500_000m, detail.Balance);
        Assert.Equal("0312345678", detail.BuyerTaxCode);
        Assert.Equal("Cong Ty TNHH ABC", detail.BuyerCompanyName);
        Assert.Equal(2, detail.Items.Count);
        Assert.Equal("ROOM", detail.Items[0].ItemCode);
        Assert.Equal("SVC-SPA", detail.Items[1].ItemCode);
        Assert.Equal(2, detail.Payments.Count);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            handler.Handle(new GetInvoiceByIdQuery(invBId), CancellationToken.None));
    }

    [Fact]
    public async Task GetMonthlyArSummary_AggregatesIssuedCollectedOutstandingAndVoidedCounts()
    {
        var tenantId = Guid.NewGuid();
        var branchId = Guid.NewGuid();
        var res1 = Guid.NewGuid();
        var res2 = Guid.NewGuid();
        var resVoided = Guid.NewGuid();

        var db = new FakeInvoiceDbContext();
        db.ReservationsSet.AddRange(
            new Reservation { Id = res1, TenantId = tenantId, PropertyId = branchId, ConfirmationCode = "R1", GuestName = "Guest 1" },
            new Reservation { Id = res2, TenantId = tenantId, PropertyId = branchId, ConfirmationCode = "R2", GuestName = "Guest 2" },
            new Reservation { Id = resVoided, TenantId = tenantId, PropertyId = branchId, ConfirmationCode = "R3", GuestName = "Guest 3" });

        db.InvoicesSet.AddRange(
            new Invoice { Id = Guid.NewGuid(), TenantId = tenantId, ReservationId = res1, InvoiceNumber = "INV-1", GuestName = "Guest 1", Status = InvoiceStatus.Issued, IssuedAtUtc = new DateTime(2026, 11, 5, 10, 0, 0, DateTimeKind.Utc), GrandTotal = 2_000_000m },
            new Invoice { Id = Guid.NewGuid(), TenantId = tenantId, ReservationId = res2, InvoiceNumber = "INV-2", GuestName = "Guest 2", Status = InvoiceStatus.Issued, IssuedAtUtc = new DateTime(2026, 11, 20, 10, 0, 0, DateTimeKind.Utc), GrandTotal = 1_000_000m },
            new Invoice { Id = Guid.NewGuid(), TenantId = tenantId, ReservationId = resVoided, InvoiceNumber = "INV-3", GuestName = "Guest 3", Status = InvoiceStatus.Voided, IssuedAtUtc = new DateTime(2026, 11, 22, 10, 0, 0, DateTimeKind.Utc), GrandTotal = 900_000m },
            // Out of month (October) - must not be included
            new Invoice { Id = Guid.NewGuid(), TenantId = tenantId, ReservationId = res1, InvoiceNumber = "INV-OCT", GuestName = "Guest 1", Status = InvoiceStatus.Issued, IssuedAtUtc = new DateTime(2026, 10, 15, 10, 0, 0, DateTimeKind.Utc), GrandTotal = 5_000_000m });

        db.PaymentsSet.AddRange(
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchId, ReservationId = res1, Amount = 2_000_000m, Method = PaymentMethod.VNPay, Status = PaymentStatus.Completed },
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchId, ReservationId = res2, Amount = 400_000m, Method = PaymentMethod.Cash, Status = PaymentStatus.Completed },
            new Payment { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchId, ReservationId = resVoided, Amount = 900_000m, Method = PaymentMethod.Cash, Status = PaymentStatus.Refunded });

        var handler = new GetMonthlyArSummaryQueryHandler(
            db,
            new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchId, IsTenantWide = false });

        var summary = await handler.Handle(new GetMonthlyArSummaryQuery(Year: 2026, Month: 11), CancellationToken.None);

        Assert.Equal(2026, summary.Year);
        Assert.Equal(11, summary.Month);
        Assert.Equal(3_000_000m, summary.TotalInvoicedAmount);
        Assert.Equal(2_400_000m, summary.TotalCollectedAmount);
        Assert.Equal(600_000m, summary.TotalOutstandingBalance);
        Assert.Equal(1, summary.UnpaidInvoicesCount);
        Assert.Equal(2, summary.IssuedInvoicesCount);
        Assert.Equal(1, summary.VoidedInvoicesCount);
    }

    [Fact]
    public async Task IssueOfficialInvoice_CreatesIssuedInvoiceWithPayments_AndRejectsCancelledOrDuplicate()
    {
        var tenantId = Guid.NewGuid();
        var branchId = Guid.NewGuid();
        var prop = new Property { Id = branchId, TenantId = tenantId, Name = "LuxuStay Saigon", Address = "100 Nguyen Hue", PhoneNumber = "0281234567" };
        var roomType = new RoomType { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchId, Name = "Deluxe Suite" };
        var room = new Room { Id = Guid.NewGuid(), TenantId = tenantId, PropertyId = branchId, RoomTypeId = roomType.Id, RoomNumber = "301", RoomType = roomType };

        var activeResId = Guid.NewGuid();
        var cancelledResId = Guid.NewGuid();

        var db = new FakeInvoiceDbContext();
        db.PropertiesSet.Add(prop);
        db.RoomTypesSet.Add(roomType);
        db.RoomsSet.Add(room);
        db.ReservationsSet.AddRange(
            new Reservation
            {
                Id = activeResId,
                TenantId = tenantId,
                PropertyId = branchId,
                Property = prop,
                RoomId = room.Id,
                Room = room,
                ConfirmationCode = "LUX889",
                GuestName = "Pham Gia Huy",
                GuestPhone = "0909123456",
                GuestEmail = "huy@guest.vn",
                CheckInDate = new DateOnly(2026, 11, 18),
                CheckOutDate = new DateOnly(2026, 11, 20),
                TotalAmount = 2_400_000m,
                Status = ReservationStatus.CheckedOut
            },
            new Reservation
            {
                Id = cancelledResId,
                TenantId = tenantId,
                PropertyId = branchId,
                Property = prop,
                ConfirmationCode = "CXL001",
                GuestName = "Cancelled Guest",
                TotalAmount = 1_000_000m,
                Status = ReservationStatus.Cancelled
            });
        db.PaymentsSet.Add(
            new Payment
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                PropertyId = branchId,
                ReservationId = activeResId,
                Amount = 1_000_000m,
                Method = PaymentMethod.VNPay,
                Status = PaymentStatus.Completed,
                PaidAtUtc = DateTime.UtcNow
            });

        var handler = new IssueOfficialInvoiceCommandHandler(
            db,
            new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchId, IsTenantWide = false });

        var issued = await handler.Handle(
            new IssueOfficialInvoiceCommand(
                ReservationId: activeResId,
                BuyerCompanyName: "Cong Ty Co Phan XYZ",
                BuyerTaxCode: "0309998887",
                BuyerAddress: "55 Dong Khoi, Q1",
                BuyerEmail: "vat@xyz.vn",
                Notes: "Xuat hoa don VAT"),
            CancellationToken.None);

        Assert.Equal(InvoiceStatus.Issued, issued.Status);
        Assert.EndsWith("-LUX889", issued.InvoiceNumber, StringComparison.Ordinal);
        Assert.Equal(2_400_000m, issued.GrandTotal);
        Assert.Equal(1_000_000m, issued.PaidAmount);
        Assert.Equal(1_400_000m, issued.Balance);
        Assert.Equal("0309998887", issued.BuyerTaxCode);
        Assert.Single(issued.Items);
        Assert.Contains("Deluxe Suite", issued.Items[0].Description, StringComparison.Ordinal);
        Assert.Equal(1, db.SaveChangesCount);

        // Duplicate official invoice MUST throw ConflictException (409)
        var dupEx = await Assert.ThrowsAsync<ConflictException>(() =>
            handler.Handle(new IssueOfficialInvoiceCommand(ReservationId: activeResId), CancellationToken.None));
        Assert.Equal("ERR_INVOICE_ALREADY_ISSUED", dupEx.ErrorCode);

        // Cancelled reservation MUST fail with BadRequestException (400)
        var badEx = await Assert.ThrowsAsync<BadRequestException>(() =>
            handler.Handle(new IssueOfficialInvoiceCommand(ReservationId: cancelledResId), CancellationToken.None));
        Assert.Equal("ERR_INVOICE_RESERVATION_INELIGIBLE", badEx.ErrorCode);
    }

    private sealed class RecordingEmailService : IEmailService
    {
        public bool ThrowOnSend { get; set; }
        public bool SendResult { get; set; } = true;
        public string? LastTargetEmail { get; private set; }
        public string? LastRecipientName { get; private set; }
        public string? LastInvoiceNumber { get; private set; }
        public byte[]? LastPdfAttachment { get; private set; }
        public int Calls { get; private set; }

        public Task<bool> SendVerificationEmailAsync(string targetEmail, string customerName, string verificationUrl, long expiresInMinutes = 30, CancellationToken cancellationToken = default) =>
            Task.FromResult(true);

        public Task<bool> SendWelcomeEmailAsync(string targetEmail, string customerName, CancellationToken cancellationToken = default) =>
            Task.FromResult(true);

        public Task<bool> SendInvoiceEmailAsync(
            string targetEmail,
            string recipientName,
            string invoiceNumber,
            string confirmationCode,
            string propertyName,
            decimal grandTotal,
            decimal paidAmount,
            decimal balance,
            byte[]? pdfAttachment = null,
            string? pdfFileName = null,
            CancellationToken cancellationToken = default)
        {
            Calls++;
            if (ThrowOnSend)
            {
                throw new InvalidOperationException("Simulated SMTP outage");
            }

            LastTargetEmail = targetEmail;
            LastRecipientName = recipientName;
            LastInvoiceNumber = invoiceNumber;
            LastPdfAttachment = pdfAttachment;
            return Task.FromResult(SendResult);
        }
    }

    private sealed class FakeReportExportService : IReportExportService
    {
        public byte[] PdfBytes { get; init; } = "%PDF-1.4\nFAKE"u8.ToArray();

        public Task<byte[]> ExportReservationsExcelAsync(DateOnly fromDate, DateOnly toDate, Guid? propertyId, Guid? roomTypeId, CancellationToken cancellationToken) =>
            Task.FromResult(Array.Empty<byte>());

        public Task<byte[]> ExportRevenuePdfAsync(DateOnly fromDate, DateOnly toDate, Guid? propertyId, Guid? roomTypeId, CancellationToken cancellationToken) =>
            Task.FromResult(Array.Empty<byte>());

        public Task<byte[]?> ExportInvoicePdfAsync(Guid reservationId, CancellationToken cancellationToken) =>
            Task.FromResult<byte[]?>(PdfBytes);
    }

    [Fact]
    public async Task IssueOfficialInvoice_AutoSendsPdfEmailToBuyerOrGuest_AndRemainsFailSafeOnSmtpError()
    {
        var tenantId = Guid.NewGuid();
        var branchId = Guid.NewGuid();
        var prop = new Property { Id = branchId, TenantId = tenantId, Name = "LuxeStay Saigon" };
        var resBuyerId = Guid.NewGuid();
        var resGuestFallbackId = Guid.NewGuid();

        var db = new FakeInvoiceDbContext();
        db.PropertiesSet.Add(prop);
        db.ReservationsSet.AddRange(
            new Reservation
            {
                Id = resBuyerId,
                TenantId = tenantId,
                PropertyId = branchId,
                Property = prop,
                ConfirmationCode = "LUX101",
                GuestName = "Tran Mai",
                GuestEmail = "mai@guest.vn",
                TotalAmount = 1_800_000m,
                Status = ReservationStatus.CheckedOut
            },
            new Reservation
            {
                Id = resGuestFallbackId,
                TenantId = tenantId,
                PropertyId = branchId,
                Property = prop,
                ConfirmationCode = "LUX102",
                GuestName = "Le Nam",
                GuestEmail = "nam@guest.vn",
                TotalAmount = 1_200_000m,
                Status = ReservationStatus.CheckedOut
            });

        var emailSvc = new RecordingEmailService();
        var pdfSvc = new FakeReportExportService();
        var handler = new IssueOfficialInvoiceCommandHandler(
            db,
            new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchId, IsTenantWide = false },
            emailSvc,
            pdfSvc);

        // 1. Prefers BuyerEmail over GuestEmail and attaches PDF
        var issuedWithVat = await handler.Handle(
            new IssueOfficialInvoiceCommand(
                ReservationId: resBuyerId,
                BuyerCompanyName: "Cong Ty Hoa Sen",
                BuyerEmail: "vat@hoasen.vn"),
            CancellationToken.None);

        Assert.Equal(1, emailSvc.Calls);
        Assert.Equal("vat@hoasen.vn", emailSvc.LastTargetEmail);
        Assert.Equal(issuedWithVat.InvoiceNumber, emailSvc.LastInvoiceNumber);
        Assert.NotNull(emailSvc.LastPdfAttachment);

        // 2. Falls back to GuestEmail and does NOT fail invoice issuance when SMTP throws
        emailSvc.ThrowOnSend = true;
        var issuedFallback = await handler.Handle(
            new IssueOfficialInvoiceCommand(ReservationId: resGuestFallbackId),
            CancellationToken.None);

        Assert.Equal(InvoiceStatus.Issued, issuedFallback.Status);
        Assert.Equal(2, emailSvc.Calls);
    }

    [Fact]
    public async Task SendInvoiceEmail_EnforcesStaffBranchAndCustomerOwnership_ValidatesEmail_AndAttachesPdf()
    {
        var tenantId = Guid.NewGuid();
        var branchAId = Guid.NewGuid();
        var branchBId = Guid.NewGuid();
        var customerUserId = Guid.NewGuid();
        var propA = new Property { Id = branchAId, TenantId = tenantId, Name = "Branch A" };
        var resAId = Guid.NewGuid();
        var resBId = Guid.NewGuid();

        var db = new FakeInvoiceDbContext();
        db.PropertiesSet.Add(propA);
        db.ReservationsSet.AddRange(
            new Reservation
            {
                Id = resAId,
                TenantId = tenantId,
                PropertyId = branchAId,
                Property = propA,
                GuestUserId = customerUserId,
                ConfirmationCode = "RES-OWN1",
                GuestName = "Customer One",
                GuestEmail = "owner@guest.vn",
                TotalAmount = 1_500_000m
            },
            new Reservation
            {
                Id = resBId,
                TenantId = tenantId,
                PropertyId = branchBId,
                ConfirmationCode = "RES-OTH2",
                GuestName = "Other Guest",
                GuestEmail = "other@guest.vn",
                TotalAmount = 900_000m
            });

        var emailSvc = new RecordingEmailService();
        var pdfSvc = new FakeReportExportService();

        // 1. Staff within Branch A sends custom override email
        var staffHandler = new SendInvoiceEmailCommandHandler(
            db,
            new FakeCurrentUserContext { TenantId = tenantId, PropertyId = branchAId, IsTenantWide = false },
            emailSvc,
            pdfSvc);

        var staffResult = await staffHandler.Handle(
            new SendInvoiceEmailCommand(ReservationId: resAId, RecipientEmail: "custom@corp.vn"),
            CancellationToken.None);

        Assert.True(staffResult.Sent);
        Assert.True(staffResult.HasPdfAttachment);
        Assert.Equal("custom@corp.vn", staffResult.RecipientEmail);
        Assert.Equal("FOLIO-RES-OWN1", staffResult.InvoiceNumber);

        // 2. Branch A staff CANNOT send invoice belonging to Branch B
        await Assert.ThrowsAsync<NotFoundException>(() =>
            staffHandler.Handle(new SendInvoiceEmailCommand(ReservationId: resBId), CancellationToken.None));

        // 3. Invalid email fails cleanly with BadRequestException
        var emailEx = await Assert.ThrowsAsync<BadRequestException>(() =>
            staffHandler.Handle(new SendInvoiceEmailCommand(ReservationId: resAId, RecipientEmail: "not-an-email"), CancellationToken.None));
        Assert.Equal("ERR_INVALID_EMAIL", emailEx.ErrorCode);

        // 4. Customer can send their own reservation invoice, blocked on another customer's reservation
        var customerCtx = new FakeCurrentUserContext
        {
            UserId = customerUserId,
            Email = "owner@guest.vn",
            GlobalRole = GlobalUserRole.Customer,
            TenantId = null,
            PropertyId = null
        };
        var customerHandler = new SendInvoiceEmailCommandHandler(db, customerCtx, emailSvc, pdfSvc);

        var customerResult = await customerHandler.Handle(
            new SendInvoiceEmailCommand(ReservationId: resAId),
            CancellationToken.None);
        Assert.True(customerResult.Sent);
        Assert.Equal("owner@guest.vn", customerResult.RecipientEmail);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            customerHandler.Handle(new SendInvoiceEmailCommand(ReservationId: resBId), CancellationToken.None));
    }
}
