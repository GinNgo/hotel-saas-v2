using System.Linq.Expressions;
using System.Reflection;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Reservations.Commands.CheckInReservation;
using HotelSaas.Application.Reservations.Commands.CheckOutReservation;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Storage;

namespace HotelSaas.Application.Tests.Reservations;

/// <summary>
/// High-value branch coverage tests for CheckInReservation, CheckOutReservation,
/// and StaySurchargeCalculator: online hold guards, room readiness FSM, CheckInNotes redaction,
/// early/late surcharge policy &amp; fallback calculation, inline checkout settlement,
/// urgent housekeeping turnaround, and PrintTemplateConfig tax code fallback.
/// </summary>
public sealed class CheckInOutAndSurchargeBranchTests
{
    private readonly Guid _tenantId = Guid.NewGuid();
    private readonly Guid _propertyId = Guid.NewGuid();
    private readonly Guid _userId = Guid.NewGuid();
    private readonly CurrentTenantService _tenant = new();
    private readonly CurrentPropertyService _property = new();
    private readonly CurrentUserContext _user;
    private readonly StubMembershipLookup _membership = new();
    private readonly StubAuditLogService _audit = new();
    private readonly StubNotificationDispatcher _notify = new();
    private readonly IApplicationDbContext _db = DispatchProxy.Create<IApplicationDbContext, BookingDbProxy>();

    private BookingDbProxy Data => (BookingDbProxy)_db;

    public CheckInOutAndSurchargeBranchTests()
    {
        _tenant.TenantId = _tenantId;
        _property.PropertyId = _propertyId;
        _property.HeaderPropertyId = _propertyId;
        _property.TokenPropertyId = _propertyId;
        _user = new CurrentUserContext(_tenant, _property);
        _user.SetUser(_userId, "reception@luxestay.test", GlobalUserRole.TenantStaff);
        _user.SetMembershipContext(_tenantId, TenantStatus.Active, _propertyId, PropertyStatus.Active,
            StaffRole.Receptionist, Guid.NewGuid(), isTenantWide: false);
    }

    private (Property Prop, Room Room, Reservation Stay) SeedStay(
        ReservationStatus status = ReservationStatus.Confirmed,
        RoomStatus roomStatus = RoomStatus.Clean,
        DateOnly? checkInDate = null,
        DateOnly? checkOutDate = null,
        decimal totalAmount = 1_000_000m,
        string? notes = null,
        decimal taxRatePercent = 8m,
        decimal serviceFeeRatePercent = 5m)
    {
        var vnNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, ReservationTimeHelper.GetVietnamTimeZone());
        var today = DateOnly.FromDateTime(vnNow);
        var prop = new Property
        {
            Id = _propertyId,
            TenantId = _tenantId,
            Name = "LuxeStay District 1",
            CheckInTime = new TimeOnly(14, 0),
            CheckOutTime = new TimeOnly(12, 0),
            BufferMinutes = 30,
            TaxRatePercent = taxRatePercent,
            ServiceFeeRatePercent = serviceFeeRatePercent
        };
        var roomType = new RoomType
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            Name = "Deluxe",
            BasePrice = 1_000_000m
        };
        var room = new Room
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            RoomTypeId = roomType.Id,
            RoomType = roomType,
            RoomNumber = "205",
            Status = roomStatus
        };
        var stay = new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            RoomId = room.Id,
            Room = room,
            ConfirmationCode = "LX-CHK-205",
            GuestName = "Tran Van Khach",
            GuestEmail = "guest@luxestay.test",
            GuestPhone = "0901234567",
            CheckInDate = checkInDate ?? today,
            CheckOutDate = checkOutDate ?? today.AddDays(1),
            TotalAmount = totalAmount,
            Status = status,
            Notes = notes
        };

        Data.Properties.Add(prop);
        Data.Rooms.Add(room);
        Data.Reservations.Add(stay);
        return (prop, room, stay);
    }

    private CheckInReservationCommandHandler CreateCheckInHandler()
        => new(_db, _tenant, _user, _membership, _property, _notify, _audit);

    private CheckOutReservationCommandHandler CreateCheckOutHandler(IAuditLogService? audit = null)
        => new(_db, _tenant, _user, _membership, _property, null, _notify, audit);

    [Theory]
    [InlineData(MembershipLookupStatus.MembershipRevoked, typeof(ForbiddenException), "ERR_MEMBERSHIP_REVOKED")]
    [InlineData(MembershipLookupStatus.PropertyNotFound, typeof(NotFoundException), "ERR_NOT_FOUND")]
    [InlineData(MembershipLookupStatus.PropertyInactive, typeof(ConflictException), "ERR_PROPERTY_INACTIVE")]
    [InlineData(MembershipLookupStatus.PropertyForbidden, typeof(ForbiddenException), "ERR_PROPERTY_FORBIDDEN")]
    [InlineData(MembershipLookupStatus.TenantNotFoundOrInactive, typeof(ForbiddenException), "ERR_TENANT_INACTIVE")]
    [InlineData(MembershipLookupStatus.UserNotFoundOrInactive, typeof(UnauthorizedAccessException), null)]
    [InlineData(MembershipLookupStatus.PropertyRequired, typeof(ForbiddenException), "ERR_PROPERTY_REQUIRED")]
    public async Task CheckIn_MembershipDenials_FailClosedWithExactErrorCodes(
        MembershipLookupStatus status, Type exceptionType, string? expectedCode)
    {
        var (_, _, stay) = SeedStay();
        _membership.Result = MembershipLookupResult.Failed(status, "Denied");

        var ex = await Assert.ThrowsAsync(exceptionType, () =>
            CreateCheckInHandler().Handle(new CheckInReservationCommand(stay.Id, _propertyId), default));

        if (expectedCode != null)
        {
            var actualCode = ex switch
            {
                ForbiddenException f => f.ErrorCode,
                NotFoundException n => n.ErrorCode,
                ConflictException c => c.ErrorCode,
                _ => null
            };
            Assert.Equal(expectedCode, actualCode);
        }
    }

    [Theory]
    [InlineData(true, "ERR_HOLD_EXPIRED")]
    [InlineData(false, "ERR_HOLD_NOT_CONFIRMED")]
    public async Task CheckIn_OnlineHoldPendingPayment_BlocksCheckIn(bool expired, string expectedCode)
    {
        var snapshot = new ReservationSnapshot
        {
            IsOnlineHold = true,
            HoldExpiresAtUtc = expired ? DateTime.UtcNow.AddMinutes(-5) : DateTime.UtcNow.AddMinutes(10),
            StartAtUtc = DateTime.UtcNow,
            EndAtUtc = DateTime.UtcNow.AddDays(1),
            TotalAmount = 1_000_000m
        };
        var (_, _, stay) = SeedStay(
            status: ReservationStatus.PendingPayment,
            notes: ReservationSnapshotHelper.Serialize(snapshot));

        var ex = await Assert.ThrowsAsync<ConflictException>(() =>
            CreateCheckInHandler().Handle(new CheckInReservationCommand(stay.Id, _propertyId), default));

        Assert.Equal(expectedCode, ex.ErrorCode);
    }

    [Theory]
    [InlineData(RoomStatus.Occupied, "ERR_ROOM_OCCUPIED")]
    [InlineData(RoomStatus.Dirty, "ERR_ROOM_NOT_CLEAN")]
    [InlineData(RoomStatus.Cleaning, "ERR_ROOM_NOT_CLEAN")]
    [InlineData(RoomStatus.OutOfService, "ERR_ROOM_OUT_OF_SERVICE")]
    [InlineData((RoomStatus)999, "ERR_ROOM_UNAVAILABLE")]
    public async Task CheckIn_NonCleanRoom_BlocksCheckInWithSpecificErrorCode(RoomStatus roomStatus, string expectedCode)
    {
        var (_, _, stay) = SeedStay(status: ReservationStatus.Confirmed, roomStatus: roomStatus);

        var ex = await Assert.ThrowsAsync<ConflictException>(() =>
            CreateCheckInHandler().Handle(new CheckInReservationCommand(stay.Id, _propertyId), default));

        Assert.Equal(expectedCode, ex.ErrorCode);
    }

    [Fact]
    public async Task CheckIn_TooLongNotesRejected_ValidPlainNotesWrappedAndRedacted_EarlySurchargeAndDepositWarningApplied()
    {
        var vnToday = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, ReservationTimeHelper.GetVietnamTimeZone()));
        var (_, _, stay) = SeedStay(
            checkInDate: vnToday.AddDays(1), // guaranteed early check-in
            checkOutDate: vnToday.AddDays(2),
            totalAmount: 1_000_000m,
            notes: "Ghi chu plain text truoc khi check-in");

        Data.SurchargePolicies.Add(new PropertySurchargePolicy
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            SurchargeType = SurchargeType.EarlyCheckIn,
            FromTime = new TimeOnly(0, 0),
            ToTime = new TimeOnly(23, 59),
            CalculationMethod = SurchargeCalculationMethod.FlatAmount,
            FlatAmount = 200_000m,
            IsActive = true
        });

        var tooLong = new string('A', 501);
        var badNotes = await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateCheckInHandler().Handle(new CheckInReservationCommand(stay.Id, _propertyId, CheckInNotes: tooLong), default));
        Assert.Equal("ERR_CHECK_IN_NOTES", badNotes.ErrorCode);

        // Execute real check-in with early surcharge + plain notes + 0 paid (<30% deposit triggers audit warning)
        var detail = await CreateCheckInHandler().Handle(
            new CheckInReservationCommand(
                stay.Id,
                _propertyId,
                ApplyEarlySurcharge: true,
                CheckInNotes: "Khach dua CCCD: 079201001234 | Quoc tich: VN"),
            default);

        Assert.Equal(ReservationStatus.CheckedIn, detail.Status);
        Assert.Equal(1_200_000m, stay.TotalAmount);
        Assert.Equal(RoomStatus.Occupied, stay.Room!.Status);
        Assert.Contains("CheckInDepositWarning", _audit.Actions);
        Assert.DoesNotContain("079201001234", stay.Notes ?? string.Empty);
        Assert.Contains("ID: ***", stay.Notes ?? string.Empty);
    }

    [Fact]
    public async Task CheckOut_InlineSettlementValidation_AndAtomicCashSettlement_CreatesUrgentHousekeepingAndInvoiceWithTenantTaxFallback()
    {
        var vnToday = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, ReservationTimeHelper.GetVietnamTimeZone()));
        var (_, room, stay) = SeedStay(
            status: ReservationStatus.CheckedIn,
            roomStatus: RoomStatus.Occupied,
            checkInDate: vnToday.AddDays(-2),
            checkOutDate: vnToday.AddDays(-1), // past checkout date triggers 100% fallback late surcharge when no policies
            totalAmount: 1_000_000m,
            notes: "Legacy plain text stay",
            taxRatePercent: 0m,
            serviceFeeRatePercent: 0m);

        // Seed upcoming confirmed reservation for same room tomorrow -> Urgent HousekeepingTask
        Data.Reservations.Add(new Reservation
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            RoomId = room.Id,
            Status = ReservationStatus.Confirmed,
            CheckInDate = vnToday.AddDays(1),
            CheckOutDate = vnToday.AddDays(2),
            ConfirmationCode = "LX-NEXT"
        });

        // Tenant-wide PrintTemplateConfig tax code fallback (PropertyId == null)
        Data.PrintTemplateConfigs.Add(new PrintTemplateConfig
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = null,
            TaxNumber = "  0312345678  "
        });

        // 1. Invalid settlement method (CreditCard rejected at desk settlement)
        var badMethod = await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateCheckOutHandler(_audit).Handle(
                new CheckOutReservationCommand(stay.Id, _propertyId,
                    Settlement: new CheckoutSettlement(1_000_000m, 1_000_000m, PaymentMethod.CreditCard)), default));
        Assert.Equal("ERR_PAYMENT_METHOD", badMethod.ErrorCode);

        // 2. Stale settlement total rejected with ERR_CHECKOUT_CHANGED
        var stale = await Assert.ThrowsAsync<ConflictException>(() =>
            CreateCheckOutHandler(_audit).Handle(
                new CheckOutReservationCommand(stay.Id, _propertyId,
                    Settlement: new CheckoutSettlement(999_000m, 999_000m, PaymentMethod.Cash)), default));
        Assert.Equal("ERR_CHECKOUT_CHANGED", stale.ErrorCode);

        // 3. Receptionist cannot override late surcharge
        var overrideDenied = await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateCheckOutHandler(_audit).Handle(
                new CheckOutReservationCommand(stay.Id, _propertyId, OverrideLateSurchargeAmount: 150_000m), default));
        Assert.Equal("ERR_OVERRIDE_FORBIDDEN", overrideDenied.ErrorCode);

        // 4. Negative override rejected
        var negOverride = await Assert.ThrowsAsync<BadRequestException>(() =>
            CreateCheckOutHandler(_audit).Handle(
                new CheckOutReservationCommand(stay.Id, _propertyId, OverrideLateSurchargeAmount: -10_000m), default));
        Assert.Equal("ERR_INVALID_SURCHARGE", negOverride.ErrorCode);

        // 5. Manager overrides late surcharge to 250k + settles full 1,250,000 in Cash atomically (with null IAuditLogService -> writes directly to AuditLogs)
        _user.StaffRole = StaffRole.Manager;
        _membership.Result = MembershipLookupResult.Succeeded(Guid.NewGuid(), StaffRole.Manager, _propertyId, false);
        var result = await CreateCheckOutHandler(audit: null).Handle(
            new CheckOutReservationCommand(
                stay.Id,
                _propertyId,
                OverrideLateSurchargeAmount: 250_000m,
                LateSurchargeOverrideReason: "Giam 50% theo chinh sach VIP",
                Settlement: new CheckoutSettlement(1_250_000m, 1_250_000m, PaymentMethod.Cash)),
            default);

        Assert.Equal(ReservationStatus.CheckedOut, result.Status);
        Assert.Equal(RoomStatus.Dirty, room.Status);
        var hkTask = Assert.Single(Data.HousekeepingTasks);
        Assert.Equal(HousekeepingPriority.Urgent, hkTask.Priority);
        var invoice = Assert.Single(Data.Invoices);
        Assert.Equal("0312345678", invoice.PropertyTaxCode);
        Assert.Equal(1_250_000m, invoice.GrandTotal);
        Assert.Equal(0m, invoice.TaxAmount);
        Assert.Equal(0m, invoice.Balance);
        Assert.Single(Data.AuditLogs, a => a.Action == "OverrideLateCheckOutSurcharge");
        Assert.Equal(1, _notify.PaymentNotifications);
        Assert.Equal(1, _notify.HousekeepingAlerts);
    }

    [Fact]
    public async Task CheckOut_WithExistingDraftInvoiceAndPolicyFallback_AppendsSurchargeItemAndSkipsDuplicateHousekeepingTask()
    {
        var vnToday = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, ReservationTimeHelper.GetVietnamTimeZone()));
        var (_, room, stay) = SeedStay(
            status: ReservationStatus.CheckedIn,
            roomStatus: RoomStatus.Occupied,
            checkInDate: vnToday.AddDays(-2),
            checkOutDate: vnToday.AddDays(-1), // past checkout date -> matches highest ToTime policy
            totalAmount: 1_000_000m,
            taxRatePercent: 8m,
            serviceFeeRatePercent: 5m);

        Data.SurchargePolicies.Add(new PropertySurchargePolicy
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            SurchargeType = SurchargeType.LateCheckOut,
            FromTime = new TimeOnly(12, 1),
            ToTime = new TimeOnly(15, 0),
            CalculationMethod = SurchargeCalculationMethod.PercentageOfNightly,
            Percentage = 30m,
            IsActive = true
        });
        // Pre-paid covers stay + 300k late surcharge
        Data.Payments.Add(new Payment
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            PropertyId = _propertyId,
            ReservationId = stay.Id,
            Amount = 1_300_000m,
            Method = PaymentMethod.BankTransfer,
            Status = PaymentStatus.Completed
        });
        var existingInvoice = new Invoice
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            ReservationId = stay.Id,
            InvoiceNumber = "INV-DRAFT-01",
            GrandTotal = 1_000_000m,
            Status = InvoiceStatus.Draft
        };
        Data.Invoices.Add(existingInvoice);
        // Existing pending task -> checkout must NOT create duplicate pending task
        Data.HousekeepingTasks.Add(new HousekeepingTask
        {
            Id = Guid.NewGuid(),
            TenantId = _tenantId,
            RoomId = room.Id,
            Status = HousekeepingTaskStatus.Pending
        });

        await CreateCheckOutHandler(_audit).Handle(
            new CheckOutReservationCommand(stay.Id, _propertyId, ApplyLateSurcharge: true), default);

        Assert.Equal(1_300_000m, stay.TotalAmount);
        Assert.Equal(InvoiceStatus.Issued, existingInvoice.Status);
        Assert.Equal(1_300_000m, existingInvoice.GrandTotal);
        Assert.True(existingInvoice.TaxAmount > 0m);
        Assert.Single(existingInvoice.InvoiceItems, i => i.ItemCode == "SURCHARGE" && i.Amount == 300_000m);
        Assert.Single(Data.HousekeepingTasks);
    }

    private sealed class StubMembershipLookup : IMembershipLookupService
    {
        public MembershipLookupResult Result { get; set; } =
            MembershipLookupResult.Succeeded(Guid.NewGuid(), StaffRole.Receptionist, null, false);

        public Task<MembershipLookupResult> ResolveMembershipAsync(Guid tenantId, Guid userId, Guid? targetPropertyId, CancellationToken cancellationToken = default)
            => Task.FromResult(Result);
    }

    private sealed class StubAuditLogService : IAuditLogService
    {
        public List<string> Actions { get; } = [];

        public Task<AuditLog> RecordActionAsync(string action, string entityName, Guid entityId, object? oldValues = null, object? newValues = null, Guid? propertyId = null, CancellationToken cancellationToken = default)
        {
            Actions.Add(action);
            return Task.FromResult(new AuditLog { Action = action });
        }

        public Task<AuditLog> RecordActionExplicitAsync(Guid tenantId, Guid? propertyId, Guid? userId, string action, string entityName, Guid entityId, object? oldValues = null, object? newValues = null, string? ipAddress = null, CancellationToken cancellationToken = default)
        {
            Actions.Add(action);
            return Task.FromResult(new AuditLog { Action = action });
        }
    }

    private sealed class StubNotificationDispatcher : INotificationDispatcher
    {
        public int PaymentNotifications { get; private set; }
        public int HousekeepingAlerts { get; private set; }

        public Task NotifyNewReservationConfirmedAsync(string propertyId, string reservationId, string confirmationCode, string guestName, string roomTypeName, decimal totalAmount, decimal depositPaid, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task NotifyReservationStatusChangedAsync(string propertyId, string reservationId, string confirmationCode, string previousStatus, string newStatus, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task NotifyHousekeepingAlertAsync(string propertyId, string roomNumber, string roomStatus, string message, CancellationToken cancellationToken = default)
        {
            HousekeepingAlerts++;
            return Task.CompletedTask;
        }
        public Task NotifyBookingPaymentConfirmedAsync(string propertyId, string reservationId, string confirmationCode, string guestName, decimal totalAmount, decimal paidAmount, string paymentMethod, CancellationToken cancellationToken = default)
        {
            PaymentNotifications++;
            return Task.CompletedTask;
        }
        public Task NotifyBookingCancellationRequestedAsync(string propertyId, string reservationId, string confirmationCode, string guestName, string reason, decimal refundableAmount, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<bool> NotifyHoldExpiredAsync(string propertyId, string reservationId, string confirmationCode, string roomTypeName, CancellationToken cancellationToken = default) => Task.FromResult(true);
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

    public class BookingDbProxy : DispatchProxy
    {
        public List<Property> Properties { get; } = [];
        public List<Room> Rooms { get; } = [];
        public List<Reservation> Reservations { get; } = [];
        public List<Payment> Payments { get; } = [];
        public List<PropertySurchargePolicy> SurchargePolicies { get; } = [];
        public List<HousekeepingTask> HousekeepingTasks { get; } = [];
        public List<Invoice> Invoices { get; } = [];
        public List<PrintTemplateConfig> PrintTemplateConfigs { get; } = [];
        public List<GuestLoyaltyMembership> LoyaltyMemberships { get; } = [];
        public List<AuditLog> AuditLogs { get; } = [];
        public List<SmartLockDevice> SmartLockDevices { get; } = [];
        public List<SmartLockAccessLog> SmartLockAccessLogs { get; } = [];

        protected override object? Invoke(MethodInfo? method, object?[]? args)
            => method?.Name switch
            {
                "get_Properties" => new AsyncSet<Property>(Properties),
                "get_Rooms" => new AsyncSet<Room>(Rooms),
                "get_Reservations" => new AsyncSet<Reservation>(Reservations),
                "get_Payments" => new AsyncSet<Payment>(Payments),
                "get_PropertySurchargePolicies" => new AsyncSet<PropertySurchargePolicy>(SurchargePolicies),
                "get_HousekeepingTasks" => new AsyncSet<HousekeepingTask>(HousekeepingTasks),
                "get_Invoices" => new AsyncSet<Invoice>(Invoices),
                "get_PrintTemplateConfigs" => new AsyncSet<PrintTemplateConfig>(PrintTemplateConfigs),
                "get_GuestLoyaltyMemberships" => new AsyncSet<GuestLoyaltyMembership>(LoyaltyMemberships),
                "get_AuditLogs" => new AsyncSet<AuditLog>(AuditLogs),
                "get_SmartLockDevices" => new AsyncSet<SmartLockDevice>(SmartLockDevices),
                "get_SmartLockAccessLogs" => new AsyncSet<SmartLockAccessLog>(SmartLockAccessLogs),
                "BeginTransactionAsync" => Task.FromResult<IDbContextTransaction>(new NoopTransaction()),
                "LockRoomRowAsync" or "LockReservationRowAsync" => Task.CompletedTask,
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
