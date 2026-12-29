using System.Linq.Expressions;
using System.Reflection;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Payments.Commands.ApproveRefund;
using HotelSaas.Application.Payments.Commands.ConfirmRefundPayout;
using HotelSaas.Application.Payments.Commands.RejectRefund;
using HotelSaas.Application.Payments.Queries.GetRefundRequestDetail;
using HotelSaas.Application.Payments.Queries.GetRefundRequests;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;

namespace HotelSaas.Application.Tests.Payments;

// D23 handler contracts. PostgreSQL isolation and concurrent payouts remain covered
// by RefundApprovalManagementTests. These tests do not open a database connection.
public sealed class RefundWorkflowBranchTests
{
    private static readonly DateTime Midnight = new(2026, 12, 15, 0, 0, 0, DateTimeKind.Utc);
    private readonly CurrentTenantService _tenant = new() { TenantId = Guid.NewGuid() };
    private readonly CurrentPropertyService _property = new() { PropertyId = Guid.NewGuid() };
    private readonly Membership _membership = new();
    private readonly CurrentUserContext _user;
    private readonly IApplicationDbContext _db = DispatchProxy.Create<IApplicationDbContext, Ledger>();
    private Ledger Data => (Ledger)_db;
    private Guid Branch => _property.PropertyId!.Value;
    private readonly Payment _refund;
    private readonly GetRefundRequestsQueryHandler _list;
    private readonly GetRefundRequestDetailQueryHandler _detail;
    private readonly ApproveRefundCommandHandler _approve;
    private readonly RejectRefundCommandHandler _reject;
    private readonly ConfirmRefundPayoutCommandHandler _payout;

    public RefundWorkflowBranchTests()
    {
        _property.HeaderPropertyId = _property.TokenPropertyId = Branch;
        _user = new CurrentUserContext(_tenant, _property)
        {
            UserId = Guid.NewGuid(),
            RoleId = Guid.NewGuid(),
            Email = "manager@example.test",
            GlobalRole = GlobalUserRole.TenantStaff
        };
        Data.Permissions.Add(new RolePermission
        {
            RoleId = _user.RoleId.Value, Function = new PermissionFunction { Code = "PAYMENTS" }, ActionMask = 17
        });
        _refund = AddRefund("RES-TEST", Midnight);
        _list = new(_db, _tenant, _user, _membership, _property);
        _detail = new(_db, _tenant, _user, _membership, propertyService: _property);
        _approve = new(_db, _tenant, _user, _membership, _property);
        _reject = new(_db, _tenant, _user, _membership, _property);
        _payout = new(_db, _tenant, _user, _membership, _property);
    }

    private Payment AddRefund(string confirmationCode, DateTime created)
    {
        var stay = new Reservation
        {
            Id = Guid.NewGuid(), TenantId = _tenant.TenantId!.Value, PropertyId = Branch,
            GuestName = "Guest Nguyen", GuestEmail = "guest@example.test", GuestPhone = "0900000123",
            CheckInDate = new DateOnly(2026, 12, 15), CheckOutDate = new DateOnly(2026, 12, 16),
            TotalAmount = 1_000_000m, Status = ReservationStatus.Cancelled, ConfirmationCode = confirmationCode
        };
        var row = new Payment
        {
            Id = Guid.NewGuid(), PropertyId = Branch, TenantId = stay.TenantId,
            ReservationId = stay.Id, Reservation = stay,
            Property = new Property { Id = Branch, TenantId = stay.TenantId, Name = "West" },
            TransactionRef = $"REFUND-PENDING-{confirmationCode}", Status = PaymentStatus.Pending,
            Amount = 700_000m, CreatedAtUtc = created, Method = PaymentMethod.BankTransfer
        };
        Data.Payments.Add(row);
        stay.Payments.Add(row);
        return row;
    }

    private void AddCollection(decimal amount, PaymentStatus status, string? reference)
    {
        var row = new Payment
        {
            Id = Guid.NewGuid(), PropertyId = Branch, TenantId = _refund.TenantId,
            ReservationId = _refund.ReservationId, Reservation = _refund.Reservation,
            TransactionRef = reference, Amount = amount, Status = status,
            Method = PaymentMethod.Cash, CreatedAtUtc = Midnight.AddMinutes(-10)
        };
        Data.Payments.Add(row);
        _refund.Reservation!.Payments.Add(row);
    }

    private Task Approve() => _approve.Handle(new(_refund.Id, Branch), default);
    private Task Reject() => _reject.Handle(new(_refund.Id, Branch, "No receipt"), default);
    private Task Pay() => _payout.Handle(new(_refund.Id, Branch, PaymentMethod.Cash, " RC-42 "), default);
    private Task Detail() => _detail.Handle(new(_refund.Id, Branch), default);
    private Func<Task>[] AllOperations => [() => _list.Handle(new(Branch), default), Detail, Approve, Reject, Pay];

    [Theory]
    [InlineData(200, 500, true, true)]
    [InlineData(201, 500, false, true)]
    [InlineData(200, 501, true, false)]
    public void Validators_EnforceVoucherAndNoteLimitsIndependently(
        int referenceLength, int noteLength, bool validReference, bool validNote)
    {
        var note = new string('x', noteLength);
        var approval = new ApproveRefundCommandValidator().Validate(new ApproveRefundCommand(_refund.Id, Branch, note));
        var rejection = new RejectRefundCommandValidator().Validate(new RejectRefundCommand(_refund.Id, Branch, note));
        var payout = new ConfirmRefundPayoutCommandValidator().Validate(new ConfirmRefundPayoutCommand(
            _refund.Id, Branch, PaymentMethod.Cash, new string('R', referenceLength), note));
        Assert.Equal(validNote, approval.IsValid);
        Assert.Equal(validNote, rejection.IsValid);
        Assert.Equal(validReference && validNote, payout.IsValid);
        Assert.Equal(!validReference, payout.Errors.Any(e => e.PropertyName == "BankTransactionRef"));
        Assert.Equal(!validNote, payout.Errors.Any(e => e.PropertyName == "Notes"));
    }

    [Theory]
    [InlineData("missing tenant")]
    [InlineData("empty tenant")]
    [InlineData("anonymous")]
    [InlineData("header mismatch")]
    [InlineData("token mismatch")]
    public async Task InconsistentContext_StopsBeforeMembershipAndDataAccess(string fault)
    {
        switch (fault)
        {
            case "missing tenant": _tenant.TenantId = null; break;
            case "empty tenant": _tenant.TenantId = Guid.Empty; break;
            case "anonymous": _user.UserId = Guid.Empty; break;
            case "header mismatch": _property.HeaderPropertyId = Guid.NewGuid(); break;
            case "token mismatch": _property.TokenPropertyId = Guid.NewGuid(); break;
            default: throw new ArgumentOutOfRangeException(nameof(fault));
        }
        await Assert.AllAsync(AllOperations, async operation =>
        {
            if (fault is "header mismatch" or "token mismatch")
                Assert.Equal("ERR_CONTEXT_MISMATCH", (await Assert.ThrowsAsync<BadRequestException>(operation)).ErrorCode);
            else
                await Assert.ThrowsAsync<UnauthorizedAccessException>(operation);
        });
        Assert.Empty(_membership.Calls);
        Assert.Equal(0, Data.AccessCount);
    }

    [Theory]
    [InlineData(MembershipLookupStatus.MembershipRevoked, typeof(ForbiddenException), "ERR_MEMBERSHIP_REVOKED")]
    [InlineData(MembershipLookupStatus.PropertyForbidden, typeof(ForbiddenException), "ERR_PROPERTY_FORBIDDEN")]
    [InlineData(MembershipLookupStatus.TenantNotFoundOrInactive, typeof(ForbiddenException), "ERR_TENANT_INACTIVE")]
    [InlineData(MembershipLookupStatus.PropertyNotFound, typeof(NotFoundException), "ERR_NOT_FOUND")]
    [InlineData(MembershipLookupStatus.PropertyInactive, typeof(ConflictException), "ERR_PROPERTY_INACTIVE")]
    [InlineData(MembershipLookupStatus.UserNotFoundOrInactive, typeof(UnauthorizedAccessException), null)]
    public async Task MembershipDenial_StopsEveryOperationAndPreservesReason(
        MembershipLookupStatus status, Type exceptionType, string? code)
    {
        foreach (var reason in new[] { null, "Denied by membership lookup" })
        {
            _membership.Result = new MembershipLookupResult { Status = status, ErrorMessage = reason };
            await Assert.AllAsync(AllOperations, async operation =>
            {
                var error = await Assert.ThrowsAsync(exceptionType, operation);
                Assert.Equal(code, error switch
                {
                    ForbiddenException forbidden => forbidden.ErrorCode,
                    NotFoundException missing => missing.ErrorCode,
                    ConflictException conflict => conflict.ErrorCode,
                    _ => null
                });
                if (reason == null)
                    Assert.False(string.IsNullOrWhiteSpace(error.Message));
                else
                    Assert.Equal(reason, error.Message);
            });
        }
        Assert.Equal(2 * AllOperations.Length, _membership.Calls.Count);
        Assert.All(_membership.Calls, call => Assert.Equal((_tenant.TenantId!.Value, _user.UserId, (Guid?)Branch), call));
        Assert.Equal(0, Data.AccessCount);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("empty")]
    [InlineData("read-only")]
    public async Task InvalidApprover_CannotDecideAndSeesNoApprovalAction(string? role)
    {
        if (role == "read-only")
            Data.Permissions.Single().ActionMask = 1;
        else
            _user.RoleId = role == null ? null : Guid.Empty;

        var details = await _detail.Handle(new(_refund.Id, Branch), default);
        Assert.False(details.CanApprove);
        Assert.Equal("ERR_FORBIDDEN_APPROVE", (await Assert.ThrowsAsync<ForbiddenException>(Approve)).ErrorCode);
        Assert.Equal("ERR_FORBIDDEN_APPROVE", (await Assert.ThrowsAsync<ForbiddenException>(Reject)).ErrorCode);
        if (role == "read-only")
            Assert.Equal("ERR_FORBIDDEN_APPROVE", (await Assert.ThrowsAsync<ForbiddenException>(Pay)).ErrorCode);
        Assert.Equal(0, Data.Saves);
    }

    [Theory]
    [InlineData("another tenant")]
    [InlineData("another branch")]
    [InlineData("missing reference")]
    [InlineData("collection")]
    public async Task OutOfScopeOrOrdinaryPayment_CannotBeReadOrMutatedAsARefund(string kind)
    {
        switch (kind)
        {
            case "another tenant": _refund.TenantId = Guid.NewGuid(); break;
            case "another branch": _refund.PropertyId = Guid.NewGuid(); break;
            case "missing reference": _refund.TransactionRef = null; break;
            case "collection": _refund.TransactionRef = "COLLECTION-1"; break;
            default: throw new ArgumentOutOfRangeException(nameof(kind));
        }

        var result = await _list.Handle(new(Branch), default);
        Assert.Empty(result.Items);
        Assert.Equal(0, result.TotalCount);
        await Assert.AllAsync(new Func<Task>[] { Detail, Approve, Reject, Pay },
            action => Assert.ThrowsAsync<NotFoundException>(action));
        Assert.Equal(0, Data.Saves);
        Assert.Equal(PaymentStatus.Pending, _refund.Status);
    }

    [Theory]
    [InlineData(PaymentStatus.Refunded, "REFUND-FINAL", "ERR_ALREADY_COMPLETED")]
    [InlineData(PaymentStatus.Completed, "REFUND-COMPLETED", "ERR_ALREADY_COMPLETED")]
    [InlineData(PaymentStatus.Failed, "REFUND-FAILED", "ERR_ALREADY_REJECTED")]
    [InlineData(PaymentStatus.Pending, "REFUND-REJECTED", "ERR_ALREADY_REJECTED")]
    public async Task TerminalRefund_CannotBeApprovedOrPaidAgain(PaymentStatus status, string reference, string code)
    {
        _refund.Status = status;
        _refund.TransactionRef = reference;
        Assert.Equal(code, (await Assert.ThrowsAsync<ConflictException>(Approve)).ErrorCode);
        Assert.Equal(code, (await Assert.ThrowsAsync<ConflictException>(Pay)).ErrorCode);
        if (status is PaymentStatus.Completed or PaymentStatus.Refunded)
            Assert.Equal(code, (await Assert.ThrowsAsync<ConflictException>(Reject)).ErrorCode);

        Assert.Equal(reference, _refund.TransactionRef);
        Assert.Equal(status, _refund.Status);
        Assert.Equal(0, Data.Saves);
        Assert.Empty(Data.Audits);
    }

    [Fact]
    public async Task List_CombinesUtcDayBoundariesSearchScopeAndStablePagination()
    {
        AddRefund("RES-PRIOR", Midnight.AddTicks(-1));
        var last = AddRefund("RES-LAST", Midnight.AddDays(1).AddTicks(-1));
        AddRefund("RES-TOMORROW", Midnight.AddDays(1));
        var unrelated = AddRefund("RES-OTHER", Midnight.AddHours(12));
        unrelated.Reservation!.GuestName = "Other Guest";
        var day = DateOnly.FromDateTime(Midnight);
        var query = new GetRefundRequestsQuery(Branch, "ALL", day, day, "  nguyen ", Page: 0, PageSize: 1);
        var first = await _list.Handle(query, default);
        Assert.Equal(1, first.Page);
        Assert.Equal(2, first.TotalCount);
        Assert.True(first.HasNextPage);
        Assert.Equal(last.Id, Assert.Single(first.Items).PaymentId);

        var second = await _list.Handle(query with { Page = 2 }, default);
        Assert.Equal(_refund.Id, Assert.Single(second.Items).PaymentId);
        Assert.False(second.HasNextPage);
        foreach (int size in new[] { 0, 101 })
        {
            var byCode = await _list.Handle(query with { SearchTerm = "  res-other ", PageSize = size }, default);
            Assert.Equal(size == 0 ? 10 : 100, byCode.PageSize);
            Assert.Equal(unrelated.Id, Assert.Single(byCode.Items).PaymentId);
        }
    }

    [Fact]
    public async Task List_SortsRefundableAmountAndLimitsCollectedMoneyToTheSelectedBranch()
    {
        _refund.Reservation!.GuestName = "Nguyễn Văn An";
        AddCollection(1_000_000m, PaymentStatus.Completed, null);
        AddCollection(500_000m, PaymentStatus.Completed, null);
        Data.Payments.Last().PropertyId = Guid.NewGuid();
        var other = AddRefund("RES-ALT", Midnight);
        other.Amount = 900_000m;
        var result = await _list.Handle(new(Branch, SearchTerm: "nguyen", PageSize: 1,
            SortBy: "amount", SortDirection: "asc"), default);

        Assert.Equal(2, result.TotalCount);
        var row = Assert.Single(result.Items);
        Assert.Equal(_refund.Id, row.PaymentId);
        Assert.Equal(1_000_000m, row.PaidAmount);
        Assert.Equal(300_000m, row.CancellationFee);
        var byId = await _list.Handle(new(Branch, SearchTerm: other.ReservationId.ToString()), default);
        Assert.Equal(other.Id, Assert.Single(byId.Items).PaymentId);
    }

    [Fact]
    public async Task ApprovalThenPayout_TracksDistinctActorsAndExcludesRefundFromCollections()
    {
        AddCollection(300_000m, PaymentStatus.Completed, null);
        AddCollection(700_000m, PaymentStatus.Completed, "COLLECT-2");
        AddCollection(1_000_000m, PaymentStatus.Failed, "FAILED-CARD");
        AddRefund("RES-OTHER", Midnight.AddHours(1));
        var manager = new User { Id = _user.UserId, FullName = " ", Email = _user.Email };
        Data.Users.Add(manager);

        await Approve();
        var approved = await _list.Handle(new(Branch, "  approved  "), default);
        var item = Assert.Single(approved.Items);
        Assert.Equal(_refund.Id, item.PaymentId);
        Assert.Equal(manager.Email, item.ApprovedByUserName);
        Assert.Equal(manager.Id, item.ApprovedByUserId);
        Assert.NotNull(item.ApprovedAtUtc);
        Assert.Null(item.PaidByUserId);
        var waiting = await _detail.Handle(new(_refund.Id, Branch), default);
        Assert.Equal("Approved", waiting.Status);
        Assert.Equal("current", waiting.AuditTrail[2].State);
        Assert.Equal(manager.Email, waiting.AuditTrail[1].PerformedBy);
        Assert.True(waiting.CanApprove);
        Assert.False(waiting.IsFreeCancellation);
        Assert.Equal(300_000m, waiting.CancellationFee);

        _user.UserId = Guid.NewGuid();
        await Pay();
        Assert.Empty((await _list.Handle(new(Branch, "Approved"), default)).Items);
        var completed = Assert.Single((await _list.Handle(new(Branch, "Completed"), default)).Items);
        var details = await _detail.Handle(new(_refund.Id, Branch), default);
        Assert.Equal("Completed", completed.Status);
        Assert.Equal(1_000_000m, completed.PaidAmount);
        Assert.Equal(700_000m, completed.RefundableAmount);
        Assert.Equal(300_000m, completed.CancellationFee);
        Assert.Equal(manager.Id, completed.ApprovedByUserId);
        Assert.Equal(item.ApprovedAtUtc, completed.ApprovedAtUtc);
        Assert.Equal(_user.UserId, completed.PaidByUserId);
        Assert.Equal("RC-42", completed.BankTransactionRef);
        Assert.Equal("g***t@example.test", completed.GuestEmail);
        Assert.Equal("090****123", completed.GuestPhone);
        Assert.Equal(completed.GuestEmail, details.GuestEmail);
        Assert.Equal(completed.GuestPhone, details.GuestPhone);
        Assert.Equal(completed.PaidAmount, details.PaidAmount);
        Assert.Equal(completed.ApprovedByUserId, details.ApprovedByUserId);
        Assert.Equal(completed.PaidByUserId, details.PaidByUserId);
        Assert.Equal(3, details.OriginalPayments.Count);
        Assert.All(details.AuditTrail, step => Assert.Equal("completed", step.State));
        Assert.Contains("RC-42", details.AuditTrail[2].Description);
        Assert.Equal(2, Data.Saves);
        Assert.Equal(new[] { AuditActions.ApproveRefund, AuditActions.ConfirmRefundPayout }, Data.Audits.Select(a => a.Action));
    }

    [Theory]
    [InlineData(0, true, 0)]
    [InlineData(1, false, 300_000)]
    public async Task Detail_UsesActualCancellationTimeFor24HourCutoff(int secondsAfterBoundary, bool free, int fee)
    {
        var stay = _refund.Reservation!;
        stay.Room = new Room { RoomNumber = "101", RoomType = new RoomType { Name = "Deluxe" } };
        _refund.Property!.CheckInTime = new TimeOnly(14, 0); // 07:00 UTC
        stay.CancelledAtUtc = Midnight.AddDays(-1).AddHours(7).AddSeconds(secondsAfterBoundary);
        stay.CancellationReason = "Travel cancelled";
        AddCollection(1_000_000m, PaymentStatus.Completed, "TX-01");
        _refund.Amount = 1_000_000m - fee;

        var details = await _detail.Handle(new(_refund.Id, Branch), default);
        Assert.Equal(free, details.IsFreeCancellation);
        Assert.Equal(fee, details.CancellationFee);
        Assert.Equal(stay.CancelledAtUtc, details.AuditTrail[0].TimestampUtc);
        Assert.Contains(stay.CancellationReason, details.AuditTrail[0].Description);
        Assert.Equal("101", details.RoomNumber);
        Assert.Equal("Deluxe", details.RoomTypeName);
    }

    [Fact]
    public async Task Rejection_RecordsReasonWithoutCreatingAPayout()
    {
        AddRefund("RES-OTHER", Midnight.AddHours(1));
        AddCollection(1_000_000m, PaymentStatus.Completed, "TX-01");
        AddCollection(150_000m, PaymentStatus.Pending, "TX-02");
        var rejected = await _reject.Handle(new(_refund.Id, Branch, "  No receipt  "), default);
        Assert.Equal("Rejected", rejected.Status);
        Assert.Equal(1_000_000m, rejected.PaidAmount);
        Assert.Equal(300_000m, rejected.CancellationFee);
        var item = Assert.Single((await _list.Handle(new(Branch, "Rejected"), default)).Items);
        Assert.Equal(_refund.Id, item.PaymentId);
        Assert.Equal("No receipt", item.RejectionReason);
        var details = await _detail.Handle(new(_refund.Id, Branch), default);
        Assert.Equal(item.RejectionReason, details.RejectionReason);
        Assert.Equal("failed", details.AuditTrail[1].State);
        Assert.Contains("No receipt", details.AuditTrail[1].Description);
        Assert.Equal("failed", details.AuditTrail[2].State);
        Assert.Null(details.PaidAtUtc);
        Assert.Null(details.PaidByUserId);
        Assert.Equal(AuditActions.RejectRefund, Assert.Single(Data.Audits).Action);
    }

    [Fact]
    public async Task Payout_WithLegacyApprovalAndOfflineHub_StillSavesOneCashVoucher()
    {
        _refund.TransactionRef = $"REFUND-APPROVED|By:{Guid.Empty}|At: ";
        var hub = DispatchProxy.Create<INotificationDispatcher, OfflineHub>();
        var handler = new ConfirmRefundPayoutCommandHandler(_db, _tenant, _user, _membership, _property, hub);
        var command = new ConfirmRefundPayoutCommand(_refund.Id, Branch, PaymentMethod.Cash, " RC-45 ");

        var paid = await handler.Handle(command, default);
        Assert.Null(paid.ApprovedByUserId);
        Assert.Null(paid.ApprovedAtUtc);
        Assert.Equal(_user.UserId, paid.PaidByUserId);
        Assert.Equal("RC-45", paid.BankTransactionRef);
        Assert.Equal(PaymentStatus.Completed, _refund.Status);
        var repeat = await Assert.ThrowsAsync<ConflictException>(() => handler.Handle(command, default));
        Assert.Equal("ERR_ALREADY_COMPLETED", repeat.ErrorCode);
        Assert.Equal(1, Data.Saves);
        Assert.Equal(AuditActions.ConfirmRefundPayout, Assert.Single(Data.Audits).Action);
        var notification = Assert.Single(((OfflineHub)hub).Attempts);
        Assert.Equal((Branch.ToString(), _refund.ReservationId.ToString(), "RefundApproved", "RefundCompleted"), notification);
    }

    public class OfflineHub : DispatchProxy
    {
        public List<(string Branch, string Reservation, string Previous, string Current)> Attempts { get; } = [];
        protected override object? Invoke(MethodInfo? method, object?[]? args)
        {
            if (method?.Name != nameof(INotificationDispatcher.NotifyReservationStatusChangedAsync))
                throw new NotSupportedException(method?.Name);
            Attempts.Add(((string)args![0]!, (string)args[1]!, (string)args[3]!, (string)args[4]!));
            return Task.FromException(new IOException("Offline test hub"));
        }
    }

    [Theory]
    [InlineData(PaymentStatus.Refunded, "REFUND-LEGACY|By:bad-id|At:invalid|BankRef: |PaidBy:bad", "Completed")]
    [InlineData(PaymentStatus.Pending, "REFUND-REJECTED|By: |At: |Reason: ", "Rejected")]
    public async Task LegacyRecord_HandlesIncompleteAuditMetadataWithoutInventingActors(
        PaymentStatus status, string reference, string expected)
    {
        _refund.Status = status;
        _refund.TransactionRef = reference;
        _property.HeaderPropertyId = _property.TokenPropertyId = null;
        var row = Assert.Single((await _list.Handle(new(Branch, expected), default)).Items);
        var details = await _detail.Handle(new(_refund.Id, Branch), default);
        Assert.Equal(expected, row.Status);
        Assert.Equal(expected, details.Status);
        Assert.Null(row.ApprovedByUserId);
        Assert.Null(row.PaidByUserId);
        Assert.Null(row.ApprovedAtUtc);
        Assert.Null(row.RejectionReason);
        Assert.Null(row.BankTransactionRef);
        Assert.Null(details.ApprovedByUserId);
        Assert.Null(details.PaidByUserId);
        Assert.Null(details.ApprovedAtUtc);
        Assert.Null(details.RejectionReason);
        Assert.Null(details.BankTransactionRef);
    }

    [Fact]
    public async Task MissingReservation_DetailFailsInsteadOfInventingAStay()
    {
        _refund.Reservation = null;
        await Assert.ThrowsAsync<NotFoundException>(Detail);
    }

    private sealed class Membership : IMembershipLookupService
    {
        public List<(Guid Tenant, Guid User, Guid? Property)> Calls { get; } = [];
        public MembershipLookupResult Result { get; set; } = new() { Status = MembershipLookupStatus.Success };
        public Task<MembershipLookupResult> ResolveMembershipAsync(Guid tenantId, Guid userId,
            Guid? targetPropertyId, CancellationToken cancellationToken)
        {
            Calls.Add((tenantId, userId, targetPropertyId));
            return Task.FromResult(Result);
        }
    }

    // Expose only the sets and write operations used by the refund handlers.
    public class Ledger : DispatchProxy
    {
        public List<Payment> Payments { get; } = [];
        public List<User> Users { get; } = [];
        public List<RolePermission> Permissions { get; } = [];
        public List<AuditLog> Audits { get; } = [];
        public int AccessCount { get; private set; }
        public int Saves { get; private set; }

        protected override object? Invoke(MethodInfo? method, object?[]? args)
        {
            AccessCount++;
            return method?.Name switch
            {
                "get_Payments" => new Rows<Payment>(Payments),
                "get_Users" => new Rows<User>(Users),
                "get_RolePermissions" => new Rows<RolePermission>(Permissions),
                "get_AuditLogs" => new Rows<AuditLog>(Audits),
                "BeginTransactionAsync" => Task.FromResult<IDbContextTransaction>(null!),
                "LockIdempotencyKeyAsync" => Task.CompletedTask,
                "SaveChangesAsync" => Task.FromResult(++Saves),
                _ => throw new NotSupportedException(method?.Name)
            };
        }
    }

    private sealed class Rows<T>(List<T> data) : DbSet<T>, IQueryable<T> where T : class
    {
        private readonly IQueryable<T> _query = data.AsQueryable();
        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => throw new NotSupportedException();
        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _query.Expression;
        IQueryProvider IQueryable.Provider => new AsyncProvider(_query.Provider);
        IEnumerator<T> IEnumerable<T>.GetEnumerator() => data.GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => data.GetEnumerator();
        public override Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry<T> Add(T entity)
        {
            data.Add(entity);
            return null!;
        }
    }

    private sealed class AsyncProvider(IQueryProvider source) : IAsyncQueryProvider
    {
        public IQueryable CreateQuery(Expression expression) => throw new NotSupportedException();
        public IQueryable<T> CreateQuery<T>(Expression expression) => new AsyncRows<T>(expression, this);
        public object? Execute(Expression expression) => source.Execute(expression);
        public TResult Execute<TResult>(Expression expression) => source.Execute<TResult>(expression);
        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                .MakeGenericMethod(expression.Type).Invoke(null, [source.Execute(expression)])!;
        }
    }

    private sealed class AsyncRows<T>(Expression expression, IQueryProvider provider)
        : IOrderedQueryable<T>, IAsyncEnumerable<T>
    {
        public Type ElementType => typeof(T);
        public Expression Expression => expression;
        public IQueryProvider Provider => provider;
        public IEnumerator<T> GetEnumerator() => provider.Execute<IEnumerable<T>>(expression).GetEnumerator();
        System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();
        public IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default)
            => provider.Execute<IEnumerable<T>>(expression).ToAsyncEnumerable().GetAsyncEnumerator(cancellationToken);
    }
}
