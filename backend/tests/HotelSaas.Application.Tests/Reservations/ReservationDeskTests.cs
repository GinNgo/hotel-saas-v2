using System.Text.Json;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Reservations.Commands.CancelReservation;
using HotelSaas.Application.Reservations.Commands.CheckInReservation;
using HotelSaas.Application.Reservations.Commands.CheckOutReservation;
using HotelSaas.Application.Reservations.Commands.CreateReservation;
using HotelSaas.Application.Reservations.Commands.MarkNoShow;
using HotelSaas.Application.Reservations.Commands.RegenerateSmartLockPin;
using HotelSaas.Application.Reservations.Commands.RevokeSmartLockPin;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Queries.GetReservationById;
using HotelSaas.Application.Reservations.Queries.GetReservationCancellationPreview;
using HotelSaas.Application.Reservations.Queries.GetReservations;
using HotelSaas.Application.Reservations.Queries.GetRoomAvailability;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    // Reuse the scoped in-memory booking fixture. Each test starts with one clean room.
    public sealed class ReservationDeskTests
    {
        private readonly StubApplicationDbContext _db;
        private readonly StubTenantService _tenant;
        private readonly StubPropertyService _scope;
        private readonly StubUserContext _user;
        private readonly StubMembershipLookupService _membership;
        private readonly StubSender _quotes = new();
        private readonly Room _room;
        private readonly Property _property;
        private readonly Guid _id = Guid.NewGuid();
        private readonly DateTime _start = DateTime.UtcNow.Date.AddDays(5).AddHours(7);

        public ReservationDeskTests()
        {
            (_tenant, _scope, _user, _db, _property, _, _room) = CreateSeededFixture();
            _scope.IsTenantWide = _user.IsTenantWide = false;
            _scope.TokenPropertyId = _scope.HeaderPropertyId = _property.Id;
            _membership = new StubMembershipLookupService(_property.Id);
        }

        private CreateReservationCommand Booking => new(
            _property.Id, _room.Id, RentalType.Hourly, _start, _start.AddHours(2),
            null, null, "Anh Tran", "guest@example.test", null);

        private Task<ReservationDetailDto> Create(CreateReservationCommand request) =>
            new CreateReservationCommandHandler(_db, _tenant, _user, _membership, _quotes, _scope)
                .Handle(request, default);

        private Task<ReservationDetailDto> Arrive() => CheckIn(false);

        private Task<ReservationDetailDto> CheckIn(bool surcharge) =>
            new CheckInReservationCommandHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new(_id, _property.Id, surcharge), default);

        private Task<ReservationDetailDto> Depart(decimal? surcharge = null, bool applyLate = false) =>
            new CheckOutReservationCommandHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new(_id, _property.Id, ApplyLateSurcharge: applyLate, OverrideLateSurchargeAmount: surcharge), default);

        private Task<ReservationDetailDto> Absent(string? reason = null) =>
            new MarkNoShowCommandHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new(_id, _property.Id, reason), default);

        private Task<ReservationDetailDto> Detail() =>
            new GetReservationByIdQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new(_id, _property.Id), default);

        private Task<CancellationEstimateResult> Preview() =>
            new GetReservationCancellationPreviewQueryHandler(
                _db, _tenant, _user, _membership, _scope, new CancellationPolicyService())
                .Handle(new(_id, _property.Id), default);

        private Task<IReadOnlyList<RoomAvailabilityDto>> Availability(GetRoomAvailabilityQuery query) =>
            new GetRoomAvailabilityQueryHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(query, default);

        private GetReservationsQueryHandler ListHandler =>
            new(_db, _tenant, _user, _membership, _scope);

        private IEnumerable<Func<Task>> PinRequests(Guid propertyId)
        {
            yield return () => new RegenerateSmartLockPinCommandHandler(_db, _tenant, _scope, _user, _membership)
                .Handle(new(_id, propertyId), default);
            yield return () => new RevokeSmartLockPinCommandHandler(_db, _tenant, _scope, _user, _membership)
                .Handle(new(_id, propertyId), default);
        }

        private IEnumerable<Func<Task>> ByReservationId()
        {
            yield return Arrive;
            yield return () => Depart();
            yield return () => Absent();
            yield return Detail;
            yield return Cancel;
            foreach (var request in PinRequests(_property.Id))
                yield return request;
        }

        private IEnumerable<Func<Task>> DeskRequests()
        {
            foreach (var request in ByReservationId())
                yield return request;
            yield return () => Create(Booking);
            yield return () => ListHandler.Handle(new(_property.Id), default);
            yield return () => Availability(new(_property.Id, RentalType.Hourly, _start, _start.AddHours(2)));
        }

        private void AssertNoWrites()
        {
            Assert.Empty(_db.AuditLogList);
            Assert.Empty(_db.SmartLockAccessLogList);
            Assert.Null(_quotes.LastSentRequest);
            Assert.Equal(RoomStatus.Clean, _room.Status);
        }

        [Theory]
        [InlineData(MembershipLookupStatus.MembershipRevoked, typeof(ForbiddenException), "ERR_MEMBERSHIP_REVOKED")]
        [InlineData(MembershipLookupStatus.PropertyNotFound, typeof(NotFoundException), "ERR_NOT_FOUND")]
        [InlineData(MembershipLookupStatus.PropertyInactive, typeof(ConflictException), "ERR_PROPERTY_INACTIVE")]
        [InlineData(MembershipLookupStatus.PropertyForbidden, typeof(ForbiddenException), "ERR_PROPERTY_FORBIDDEN")]
        [InlineData(MembershipLookupStatus.TenantNotFoundOrInactive, typeof(ForbiddenException), "ERR_TENANT_INACTIVE")]
        [InlineData(MembershipLookupStatus.UserNotFoundOrInactive, typeof(UnauthorizedAccessException), "ERR_USER_DEACTIVATED")]
        [InlineData(MembershipLookupStatus.PropertyRequired, typeof(ForbiddenException), "ERR_PROPERTY_REQUIRED")]
        [InlineData(MembershipLookupStatus.NoMembership, typeof(ForbiddenException), "ERR_FORBIDDEN")]
        public async Task InvalidMembership_DeniesAllOperationsBeforeBookingLookup(
            MembershipLookupStatus status, Type exception, string code)
        {
            foreach (var message in new string?[] { null, "Membership denied" })
            {
                _membership.Result = new() { Status = status, ErrorMessage = message };
                await Assert.AllAsync(DeskRequests(), async request =>
                {
                    var ex = await Assert.ThrowsAsync(exception, request);
                    Assert.Equal(code, ex switch
                    {
                        ForbiddenException error => error.ErrorCode,
                        NotFoundException error => error.ErrorCode,
                        ConflictException error => error.ErrorCode,
                        UnauthorizedAccessException => ex.Message.Split(':')[0],
                        _ => throw ex
                    });
                    Assert.False(string.IsNullOrWhiteSpace(ex.Message));
                    if (message != null)
                        Assert.EndsWith(message, ex.Message);
                });

                // The preview endpoint deliberately exposes only a generic denial.
                var denied = await Assert.ThrowsAsync<ForbiddenException>(Preview);
                Assert.Equal("ERR_FORBIDDEN", denied.ErrorCode);
                if (message != null)
                    Assert.Equal(message, denied.Message);
            }
            Assert.Empty(_db.ReservationList);
            AssertNoWrites();
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task ConflictingBranchHeaderOrToken_IsRejectedBeforeMembership(bool header)
        {
            if (header)
                _scope.HeaderPropertyId = Guid.NewGuid();
            else
                _scope.TokenPropertyId = Guid.NewGuid();
            _membership.Result = new() { Status = MembershipLookupStatus.MembershipRevoked };
            await Assert.AllAsync(DeskRequests().Append(Preview), async request =>
            {
                var denied = await Assert.ThrowsAsync<BadRequestException>(request);
                Assert.Equal("ERR_CONTEXT_MISMATCH", denied.ErrorCode);
            });
            AssertNoWrites();
        }

        [Fact]
        public async Task AbsentOrEmptyIdentity_RejectsAllOperations()
        {
            await Assert.AllAsync(DeskRequests().Append(Preview), async request =>
            {
                _user.UserId = Guid.NewGuid();
                _tenant.TenantId = null;
                await Assert.ThrowsAsync<UnauthorizedAccessException>(request);
                _tenant.TenantId = Guid.Empty;
                await Assert.ThrowsAsync<UnauthorizedAccessException>(request);
                _tenant.TenantId = _property.TenantId;
                _user.UserId = Guid.Empty;
                await Assert.ThrowsAsync<UnauthorizedAccessException>(request);
            });
            AssertNoWrites();
        }

        [Fact]
        public async Task MissingProperty_RejectsRequestsEvenWithMembership()
        {
            _db.PropertyList.Clear();
            await Assert.AllAsync(DeskRequests().Append(Preview), async request =>
                await Assert.ThrowsAsync<NotFoundException>(request));
            AssertNoWrites();
        }

        [Fact]
        public async Task PinChanges_RequireTenantAndAllowedProperty()
        {
            foreach (var request in PinRequests(Guid.Empty))
                Assert.Equal("ERR_PROPERTY_REQUIRED", (await Assert.ThrowsAsync<BadRequestException>(request)).ErrorCode);

            foreach (var request in PinRequests(_property.Id))
            {
                _user.TenantId = Guid.NewGuid();
                Assert.Equal("ERR_TENANT_FORBIDDEN", (await Assert.ThrowsAsync<ForbiddenException>(request)).ErrorCode);
                _user.TenantId = _property.TenantId;
                _scope.PropertyId = Guid.NewGuid();
                Assert.Equal("ERR_PROPERTY_FORBIDDEN", (await Assert.ThrowsAsync<ForbiddenException>(request)).ErrorCode);
                _scope.PropertyId = _property.Id;
                _scope.IsTenantWide = true;
                _scope.ExcludedPropertyIds = [_property.Id];
                Assert.Equal("ERR_PROPERTY_FORBIDDEN", (await Assert.ThrowsAsync<ForbiddenException>(request)).ErrorCode);
                _scope.ExcludedPropertyIds = [];
                _scope.IsTenantWide = false;
            }
            AssertNoWrites();
        }

        private Reservation Seed(ReservationStatus status = ReservationStatus.Confirmed)
        {
            var reservation = new Reservation
            {
                Id = _id, PropertyId = _property.Id, TenantId = _property.TenantId,
                RoomId = _room.Id, Room = _room, Status = status,
                CheckInDate = DateOnly.FromDateTime(_start), CheckOutDate = DateOnly.FromDateTime(_start.AddDays(1)),
                GuestName = Booking.GuestName, GuestEmail = Booking.GuestEmail!, NumberOfGuests = 1,
                ConfirmationCode = "RES-DESK01", TotalAmount = 800_000m, CreatedAtUtc = _start.AddDays(-5)
            };
            _db.ReservationList.Add(reservation);
            return reservation;
        }

        [Fact]
        public async Task ForeignBranchReservation_IsInvisibleToReadsAndWrites()
        {
            var other = Seed();
            other.PropertyId = Guid.NewGuid();
            await Assert.AllAsync(ByReservationId().Append(Preview), async request =>
                await Assert.ThrowsAsync<NotFoundException>(request));
            Assert.Empty((await ListHandler.Handle(new(_property.Id), default)).Items);
            Assert.Equal(ReservationStatus.Confirmed, other.Status);
            AssertNoWrites();
        }

        [Theory]
        [InlineData(RoomStatus.Dirty, "ERR_ROOM_NOT_CLEAN")]
        [InlineData(RoomStatus.Cleaning, "ERR_ROOM_NOT_CLEAN")]
        [InlineData(RoomStatus.Occupied, "ERR_ROOM_OCCUPIED")]
        [InlineData(RoomStatus.OutOfService, "ERR_ROOM_OUT_OF_SERVICE")]
        public async Task WalkInAndReservedArrival_ApplySameRoomReadinessRules(RoomStatus state, string code)
        {
            _room.Status = state;
            var walkIn = await Assert.ThrowsAsync<ConflictException>(() => Create(Booking with { ImmediateCheckIn = true }));
            Assert.Equal(code, walkIn.ErrorCode);
            Assert.Empty(_db.ReservationList);
            var reserved = Seed();
            Assert.Equal(code, (await Assert.ThrowsAsync<ConflictException>(Arrive)).ErrorCode);
            Assert.Equal(ReservationStatus.Confirmed, reserved.Status);
            Assert.Equal(state, _room.Status);
            Assert.Null(_quotes.LastSentRequest);
        }

        [Fact]
        public async Task NoShow_CannotBeAppliedTwiceOrReopenedAtCheckIn()
        {
            var booking = Seed();
            var result = await Absent("  missed flight  ");
            Assert.Equal(ReservationStatus.NoShow, result.Status);
            Assert.Equal(ReservationStatus.NoShow, booking.Status);
            Assert.Equal("ERR_INVALID_STATUS_TRANSITION",
                (await Assert.ThrowsAsync<ConflictException>(() => Absent())).ErrorCode);
            Assert.Equal("ERR_INVALID_STATUS_TRANSITION",
                (await Assert.ThrowsAsync<ConflictException>(Arrive)).ErrorCode);
            Assert.Equal(RoomStatus.Clean, _room.Status);
            var audit = Assert.Single(_db.AuditLogList);
            Assert.Equal(_id, audit.EntityId);
            Assert.Contains("missed flight", audit.NewValues);
        }

        [Fact]
        public async Task Checkout_DeniesNegativeOrUnauthorizedOverridesBeforeSettlement()
        {
            var booking = Seed(ReservationStatus.CheckedIn);
            _room.Status = RoomStatus.Occupied;
            _user.StaffRole = StaffRole.Receptionist;
            _membership.Result = MembershipLookupResult.Succeeded(Guid.NewGuid(), StaffRole.Receptionist, _property.Id, false);
            Assert.Equal("ERR_INVALID_SURCHARGE",
                (await Assert.ThrowsAsync<BadRequestException>(() => Depart(-1m))).ErrorCode);
            Assert.Equal("ERR_OVERRIDE_FORBIDDEN",
                (await Assert.ThrowsAsync<ForbiddenException>(() => Depart(0m))).ErrorCode);
            Assert.Equal(ReservationStatus.CheckedIn, booking.Status);
            Assert.Equal(800_000m, booking.TotalAmount);
            Assert.Equal(RoomStatus.Occupied, _room.Status);
            Assert.Empty(_db.AuditLogList);
        }

        [Fact]
        public async Task BookingRetry_ReusesTheSnapshotAndRejectsChangedGuestPriceOrStay()
        {
            var request = Booking with
            {
                IdempotencyKey = Guid.NewGuid().ToString("N"),
                GuestPhone = "0900000000", CustomerNotes = "Quiet room", ExpectedTotalAmount = 300_000m
            };
            _quotes.ResponseToReturn = new QuoteDto
            {
                RoomTypeId = _room.RoomTypeId, TotalAmount = 300_000m, AppliedPolicies = new() { BufferMinutes = 30 }
            };
            var original = await Create(request);
            _quotes.ResponseToReturn = new QuoteDto { TotalAmount = 400_000m };
            var replay = await Create(request with
            {
                GuestName = "  ANH TRAN ", GuestEmail = " GUEST@example.test ", CustomerNotes = " Quiet room "
            });
            Assert.Equal(original.Id, replay.Id);
            Assert.Equal(original.ConfirmationCode, replay.ConfirmationCode);
            Assert.Equal(300_000m, replay.TotalAmount);
            Assert.Equal("Quiet room", replay.Notes);

            CreateReservationCommand[] changes =
            [
                request with { RoomId = Guid.NewGuid() },
                request with { RentalType = RentalType.Overnight, EndAtUtc = _start.AddDays(1) },
                request with { StartAtUtc = _start.AddMinutes(10) },
                request with { EndAtUtc = _start.AddHours(3) },
                request with { CheckInDate = DateOnly.FromDateTime(_start).AddDays(-1) },
                request with { CheckOutDate = DateOnly.FromDateTime(_start).AddDays(1) },
                request with { GuestName = "Another Guest" },
                request with { GuestEmail = null },
                request with { GuestPhone = null },
                request with { NumberOfGuests = 2 },
                request with { CustomerNotes = null },
                request with { ExpectedTotalAmount = 400_000m }
            ];
            await Assert.AllAsync(changes, async changed =>
            {
                var error = await Assert.ThrowsAsync<ConflictException>(() => Create(changed));
                Assert.Equal("ERR_IDEMPOTENCY_CONFLICT", error.ErrorCode);
            });
            Assert.Equal(original.Id, Assert.Single(_db.ReservationList).Id);
        }

        [Fact]
        public async Task Booking_RejectsUnavailableInventoryAndStaleQuotesBeforeCreatingAnything()
        {
            await Assert.ThrowsAsync<NotFoundException>(() => Create(Booking with { RoomId = Guid.NewGuid() }));
            _room.IsActive = false;
            Assert.Equal("ERR_ROOM_INACTIVE", (await Assert.ThrowsAsync<BadRequestException>(() => Create(Booking))).ErrorCode);
            _room.IsActive = true;
            Assert.Equal("ERR_OCCUPANCY_EXCEEDED", (await Assert.ThrowsAsync<BadRequestException>(
                () => Create(Booking with { NumberOfGuests = 3 }))).ErrorCode);
            Assert.Null(_quotes.LastSentRequest);
            _quotes.ResponseToReturn = new QuoteDto { TotalAmount = 350_000m };
            Assert.Equal("ERR_QUOTE_MISMATCH", (await Assert.ThrowsAsync<BadRequestException>(
                () => Create(Booking with { ExpectedTotalAmount = 300_000m }))).ErrorCode);
            Assert.Empty(_db.ReservationList);
            Assert.Equal(RoomStatus.Clean, _room.Status);
        }

        [Theory]
        [InlineData(0, 29, false)]
        [InlineData(0, 30, true)]
        [InlineData(45, 44, false)]
        [InlineData(45, 45, true)]
        public async Task OvernightAvailability_UsesQuotedHoursAndMinimumTurnoverBuffer(int buffer, int gap, bool free)
        {
            _property.BufferMinutes = buffer;
            var prior = Seed();
            // Vietnam's noon checkout falls at 05:00 UTC.
            var next = _start.Date.AddDays(1).AddHours(5).AddMinutes(gap);
            var request = new GetRoomAvailabilityQuery(_property.Id, RentalType.Overnight, next,
                next.AddDays(1), _room.RoomTypeId, prior.CheckOutDate, prior.CheckOutDate.AddDays(1));
            var result = Assert.Single(await Availability(request));
            Assert.Equal(free, result.IsAvailable);
            if (free)
                Assert.Null(result.ConflictReason);
            else
                Assert.Contains(prior.ConfirmationCode, result.ConflictReason);
            Assert.Empty(await Availability(request with { RoomTypeId = Guid.NewGuid() }));
            var standard = await Availability(request with { StartAtUtc = default, EndAtUtc = default });
            Assert.True(Assert.Single(standard).IsAvailable);
        }

        [Theory]
        [InlineData(-10, true, "ERR_HOLD_EXPIRED")]
        [InlineData(10, false, "ERR_HOLD_NOT_CONFIRMED")]
        public async Task OnlineHold_ReadsAgreeOnExpiryAndBlockUnpaidArrival(int minutes, bool expired, string code)
        {
            var pending = Seed(ReservationStatus.PendingPayment);
            var expiry = DateTime.UtcNow.AddMinutes(minutes);
            pending.Notes = ReservationSnapshotHelper.Serialize(new()
            {
                IsOnlineHold = true, HoldExpiresAtUtc = expiry, HoldExtensionCount = 1,
                StartAtUtc = _start, EndAtUtc = _start.AddHours(2), RentalType = RentalType.Hourly,
                LookupToken = "must-stay-internal", CustomerNotes = "  Extra towels  "
            });
            var detail = await Detail();
            Assert.Equal("Extra towels", detail.Notes);
            Assert.Equal(expiry, detail.HoldExpiresAtUtc);
            Assert.Equal(1, detail.HoldExtensionCount);
            var query = new GetReservationsQuery(_property.Id, pending.Status, pending.CheckInDate,
                pending.CheckOutDate, "  desk01  ", Page: -1, PageSize: 120);
            var page = await ListHandler.Handle(query, default);
            Assert.Equal(1, page.Page);
            Assert.Equal(100, page.PageSize);
            var entry = Assert.Single(page.Items);
            Assert.Equal(detail.Id, entry.Id);
            Assert.Equal(detail.HoldExpiresAtUtc, entry.HoldExpiresAtUtc);
            Assert.Equal(expired, entry.IsHoldExpired);
            var other = await ListHandler.Handle(query with { Status = ReservationStatus.CheckedIn, PageSize = 0 }, default);
            Assert.Empty(other.Items);
            Assert.Equal(20, other.PageSize);
            var availability = Assert.Single(await Availability(new(_property.Id, RentalType.Hourly, _start, _start.AddHours(1))));
            Assert.Equal(expired, availability.IsAvailable);
            Assert.Equal(code, (await Assert.ThrowsAsync<ConflictException>(Arrive)).ErrorCode);
            if (expired)
                Assert.Equal("ERR_HOLD_EXPIRED", (await Assert.ThrowsAsync<ConflictException>(Cancel)).ErrorCode);
            Assert.Equal(ReservationStatus.PendingPayment, pending.Status);
            AssertNoWrites();
        }

        [Fact]
        public async Task CancelledDetail_UsesTimeOfCancellationAndExcludesRefundsAndPendingPayments()
        {
            var booking = Seed(ReservationStatus.Cancelled);
            booking.Notes = "  Early arrival  ";
            booking.CancelledAtUtc = _start.AddHours(-23);
            AddPayment(400_000m, PaymentStatus.Completed);
            AddPayment(90_000m, PaymentStatus.Completed, "REFUND-001");
            AddPayment(10_000m, PaymentStatus.Pending);
            var detail = await Detail();
            Assert.Equal(240_000m, detail.CancellationFee);
            Assert.Equal(160_000m, detail.RefundableAmount);
            Assert.Equal("Early arrival", detail.Notes);
            Assert.Equal(800_000m, Assert.Single(detail.Breakdown).Amount);
            Assert.Equal(_property.CheckInTime, detail.AppliedPolicies.CheckInTime);
        }

        private void AddPayment(decimal amount, PaymentStatus state, string? reference = null) =>
            _db.PaymentList.Add(new Payment
            {
                Id = Guid.NewGuid(), TenantId = _property.TenantId, PropertyId = _property.Id,
                ReservationId = _id, Amount = amount, Status = state, TransactionRef = reference
            });

        [Theory]
        [InlineData(SurchargeCalculationMethod.FlatAmount, 25001)]
        [InlineData(SurchargeCalculationMethod.PercentageOfNightly, 150000)]
        public async Task EarlyArrival_ChargesActivePolicyAndUsesBookedRate(SurchargeCalculationMethod method, int amount)
        {
            var booking = Seed();
            booking.TotalAmount = 600_000m;
            booking.Notes = ReservationSnapshotHelper.Serialize(new()
            {
                RentalType = RentalType.Overnight, StartAtUtc = _start, EndAtUtc = _start.AddHours(22),
                TotalAmount = booking.TotalAmount, CustomerNotes = "Keep these notes",
                Breakdown = [new() { Category = "RoomCharge", UnitPrice = 600_000m, Quantity = 1, Amount = 600_000m }]
            });
            _db.SurchargePolicyList.Add(new PropertySurchargePolicy
            {
                TenantId = _property.TenantId, PropertyId = _property.Id, IsActive = true,
                SurchargeType = SurchargeType.EarlyCheckIn, CalculationMethod = method,
                Percentage = 25m, FlatAmount = 25_000.5m, FromTime = TimeOnly.MinValue, ToTime = TimeOnly.MaxValue
            });
            var result = await CheckIn(true);
            Assert.Equal(ReservationStatus.CheckedIn, result.Status);
            Assert.Equal(600_000m + amount, result.TotalAmount);
            Assert.Equal("Keep these notes", result.Notes);
            Assert.Equal(amount, Assert.Single(result.Breakdown, b => b.Category == "Surcharge").Amount);
            Assert.Equal(result.TotalAmount, result.Breakdown.Sum(b => b.Amount));
        }

        [Fact]
        public async Task OverdueDeparture_ChargesOneNightAndPreservesLegacyNotes()
        {
            var booking = Seed(ReservationStatus.CheckedIn);
            booking.CheckInDate = DateOnly.FromDateTime(_start.AddDays(-10));
            booking.CheckOutDate = booking.CheckInDate.AddDays(1);
            booking.Notes = "Extra towels";
            _room.Status = RoomStatus.Occupied;
            AddPayment(1_600_000m, PaymentStatus.Completed);
            var result = await Depart(applyLate: true);
            Assert.Equal(ReservationStatus.CheckedOut, result.Status);
            Assert.Equal(RoomStatus.Dirty, _room.Status);
            Assert.Equal(1_600_000m, result.TotalAmount);
            Assert.Equal(800_000m, Assert.Single(result.Breakdown, b => b.Category == "Surcharge").Amount);
            Assert.Equal("Extra towels", result.Notes);
        }

        private Task<ReservationDetailDto> Cancel() =>
            new CancelReservationCommandHandler(_db, _tenant, _user, _membership, _scope)
                .Handle(new(_id, _property.Id), default);

        [Theory]
        [InlineData(ReservationStatus.NoShow)]
        [InlineData(ReservationStatus.CheckedOut)]
        public async Task ClosedStay_RejectsCancellationAndNoShow(ReservationStatus status)
        {
            var booking = Seed(status);
            var preview = await Preview();
            Assert.False(preview.CanCancel);
            Assert.False(string.IsNullOrWhiteSpace(preview.IneligibilityReason));
            Assert.Equal("ERR_INVALID_STATUS_TRANSITION", (await Assert.ThrowsAsync<ConflictException>(Cancel)).ErrorCode);
            Assert.Equal("ERR_INVALID_STATUS_TRANSITION",
                (await Assert.ThrowsAsync<ConflictException>(() => Absent())).ErrorCode);
            Assert.Equal(status, booking.Status);
            Assert.Empty(_db.PaymentList);
            AssertNoWrites();
        }

        [Fact]
        public async Task Cancellation_QueuesOnlyPaidDepositAndPreservesInFlightPayment()
        {
            var booking = Seed();
            AddPayment(240_000m, PaymentStatus.Completed);
            AddPayment(60_000m, PaymentStatus.Pending, "awaiting-callback");
            var preview = await Preview();
            Assert.True(preview.CanCancel);
            Assert.True(preview.HasPendingPayment);
            Assert.Equal(60_000m, preview.PendingPaymentAmount);
            Assert.Equal(240_000m, preview.PaidAmount);
            Assert.Equal(240_000m, preview.RefundableAmount);
            Assert.Equal(ReservationStatus.Confirmed, booking.Status);
            Assert.Equal(2, _db.PaymentList.Count);

            var result = await Cancel();
            Assert.Equal(ReservationStatus.Cancelled, result.Status);
            Assert.NotNull(booking.CancelledAtUtc);
            Assert.Equal("ERR_ALREADY_CANCELLED", (await Assert.ThrowsAsync<ConflictException>(Cancel)).ErrorCode);
            var queued = Assert.Single(_db.PaymentList, p => p.TransactionRef == "REFUND-PENDING-" + booking.ConfirmationCode);
            Assert.Equal(PaymentStatus.Pending, queued.Status);
            Assert.Equal(preview.RefundableAmount, queued.Amount);
            Assert.Equal(_id, queued.ReservationId);
            Assert.Equal(_property.Id, queued.PropertyId);
            Assert.Equal(PaymentStatus.Pending,
                Assert.Single(_db.PaymentList, p => p.TransactionRef == "awaiting-callback").Status);
            Assert.Equal(3, _db.PaymentList.Count);
            Assert.Equal(_id, Assert.Single(_db.AuditLogList).EntityId);
        }

        [Theory]
        [InlineData(ReservationStatus.Confirmed)]
        [InlineData(ReservationStatus.CheckedIn)]
        public async Task MissingRoom_RejectsStayTransitionAndKeepsHistoricalDetails(ReservationStatus status)
        {
            var booking = Seed(status);
            booking.Room = null;
            booking.Notes = ReservationSnapshotHelper.Serialize(new()
            {
                RoomTypeName = "Original room type", RentalType = RentalType.Overnight,
                StartAtUtc = _start, EndAtUtc = _start.AddHours(22)
            });
            if (status == ReservationStatus.CheckedIn)
                await Assert.ThrowsAsync<NotFoundException>(() => Depart());
            else
                await Assert.ThrowsAsync<NotFoundException>(Arrive);
            Assert.Equal(status, booking.Status);
            Assert.Equal("Original room type", (await Detail()).RoomTypeName);
            var row = Assert.Single((await ListHandler.Handle(new(_property.Id), default)).Items);
            Assert.Equal("Original room type", row.RoomTypeName);
            Assert.Empty(row.RoomNumber);
            AssertNoWrites();
        }

        [Theory]
        [InlineData(0, true)]
        [InlineData(500, true)]
        [InlineData(501, false)]
        public void PinChangeReason_LimitsTrimmedLengthForBothCommands(int length, bool accepted)
        {
            string? reason = length == 0 ? null : "  " + new string('x', length) + "  ";
            var issue = new RegenerateSmartLockPinCommandValidator().Validate(
                new RegenerateSmartLockPinCommand(_id, _property.Id, reason));
            var revoke = new RevokeSmartLockPinCommandValidator().Validate(
                new RevokeSmartLockPinCommand(_id, _property.Id, reason));
            Assert.Equal(accepted, issue.IsValid);
            Assert.Equal(accepted, revoke.IsValid);
            if (!accepted)
            {
                Assert.Equal("Reason", Assert.Single(issue.Errors).PropertyName);
                Assert.Equal("Reason", Assert.Single(revoke.Errors).PropertyName);
            }
        }

        [Fact]
        public async Task FirstPinAndRevocation_KeepAuditMaskedAndProvideDefaultReason()
        {
            var booking = Seed(ReservationStatus.CheckedIn);
            _room.Status = RoomStatus.Occupied;
            _user.Email = string.Empty;
            _db.SmartLockDeviceList.Add(new SmartLockDevice
            {
                Id = Guid.NewGuid(), TenantId = _property.TenantId, PropertyId = _property.Id,
                RoomId = _room.Id, DeviceCode = "MOCK-DESK-101", DeviceName = "Mock 101"
            });
            var issued = await new RegenerateSmartLockPinCommandHandler(_db, _tenant, _scope, _user, _membership)
                .Handle(new(_id, _property.Id), default);
            Assert.Equal("Active", issued.SmartLockStatus);
            Assert.False(string.IsNullOrWhiteSpace(booking.SmartLockPin));
            var revoked = await new RevokeSmartLockPinCommandHandler(_db, _tenant, _scope, _user, _membership)
                .Handle(new(_id, _property.Id), default);
            Assert.Equal("Revoked", revoked.SmartLockStatus);
            Assert.Null(booking.SmartLockPin);
            Assert.Null(revoked.SmartLockPin);

            var issueAudit = Assert.Single(_db.AuditLogList, a => a.Action == "RegenerateSmartLockPin");
            var revokeAudit = Assert.Single(_db.AuditLogList, a => a.Action == "RevokeSmartLockPin");
            using var before = JsonDocument.Parse(issueAudit.OldValues!);
            using var after = JsonDocument.Parse(issueAudit.NewValues!);
            using var revoking = JsonDocument.Parse(revokeAudit.OldValues!);
            using var revokedState = JsonDocument.Parse(revokeAudit.NewValues!);
            Assert.Equal(JsonValueKind.Null, before.RootElement.GetProperty("PinMasked").ValueKind);
            Assert.Equal("******", after.RootElement.GetProperty("PinMasked").GetString());
            Assert.Equal("******", revoking.RootElement.GetProperty("PinMasked").GetString());
            Assert.False(string.IsNullOrWhiteSpace(after.RootElement.GetProperty("Reason").GetString()));
            Assert.False(string.IsNullOrWhiteSpace(revokedState.RootElement.GetProperty("Reason").GetString()));
        }

        [Fact]
        public async Task ManagerLateFee_IncludesRoundedOverrideInTotalAndAudit()
        {
            var booking = Seed(ReservationStatus.CheckedIn);
            booking.CheckInDate = DateOnly.FromDateTime(_start.AddDays(-10));
            booking.CheckOutDate = booking.CheckInDate.AddDays(1);
            _room.Status = RoomStatus.Occupied;
            _db.SurchargePolicyList.Add(new()
            {
                TenantId = _property.TenantId, PropertyId = _property.Id,
                SurchargeType = SurchargeType.LateCheckOut, CalculationMethod = SurchargeCalculationMethod.FlatAmount,
                FlatAmount = 100_000m, FromTime = TimeOnly.MinValue, ToTime = TimeOnly.MaxValue
            });
            AddPayment(850_001m, PaymentStatus.Completed);
            var result = await Depart(50_000.5m);
            Assert.Equal(ReservationStatus.CheckedOut, result.Status);
            Assert.Equal(850_001m, result.TotalAmount);
            Assert.Equal(50_001m, Assert.Single(result.Breakdown, b => b.Category == "Surcharge").Amount);
            var audit = Assert.Single(_db.AuditLogList, a => a.Action == "OverrideLateCheckOutSurcharge");
            Assert.Equal(_id, audit.EntityId);
            Assert.Equal(_user.UserId, audit.UserId);
            using var original = JsonDocument.Parse(audit.OldValues!);
            Assert.Equal(100_000m, original.RootElement.GetProperty("ComputedLateSurcharge").GetDecimal());
            using var adjusted = JsonDocument.Parse(audit.NewValues!);
            Assert.Equal(50_001m, adjusted.RootElement.GetProperty("OverrideLateSurchargeAmount").GetDecimal());
        }

        [Theory]
        [InlineData(4, 59, 0)]         // 11:59 Vietnam time
        [InlineData(5, 0, 0)]          // Standard noon checkout is free.
        [InlineData(5, 1, 400_000)]
        [InlineData(10, 59, 400_000)]
        [InlineData(11, 0, 800_000)]   // From 18:00, charge the full nightly rate.
        [InlineData(17, 0, 800_000)]   // Midnight on the next local day.
        public async Task LateFee_WithNoPolicy_UsesLocalCutoffsAndAverageNightlyRate(int hour, int minute, int expected)
        {
            var stay = Seed(ReservationStatus.CheckedIn);
            stay.CheckOutDate = new DateOnly(2026, 12, 10);
            stay.CheckInDate = stay.CheckOutDate.AddDays(-3);
            stay.TotalAmount = 2_400_000m;
            var instant = new DateTime(2026, 12, 10, hour, minute, 0, DateTimeKind.Utc);
            var fee = await StaySurchargeCalculator.CalculateSurchargeAsync(_db, _property.TenantId,
                _property, stay, null, SurchargeType.LateCheckOut, instant, default);
            Assert.Equal(expected, fee.Amount);
            Assert.Equal(expected == 0, string.IsNullOrEmpty(fee.Description));
            Assert.Equal(2_400_000m, stay.TotalAmount);
        }

        [Theory]
        [InlineData(4, 59, 0)]
        [InlineData(5, 0, 80_000)]
        [InlineData(6, 0, 80_000)]
        [InlineData(6, 1, 0)]
        [InlineData(7, 0, 0)]
        public async Task EarlyFee_OnlyAppliesInsideActiveLocalWindowBeforeCheckIn(int hour, int minute, int expected)
        {
            var stay = Seed();
            stay.CheckInDate = new DateOnly(2026, 12, 10);
            stay.CheckOutDate = stay.CheckInDate.AddDays(1);
            _db.SurchargePolicyList.Add(new()
            {
                TenantId = _property.TenantId, PropertyId = _property.Id, SurchargeType = SurchargeType.EarlyCheckIn,
                CalculationMethod = SurchargeCalculationMethod.PercentageOfNightly,
                Percentage = 10m, FromTime = new TimeOnly(12, 0), ToTime = new TimeOnly(13, 0)
            });
            var instant = new DateTime(2026, 12, 10, hour, minute, 0, DateTimeKind.Utc);
            var fee = await StaySurchargeCalculator.CalculateSurchargeAsync(_db, _property.TenantId,
                _property, stay, _room, SurchargeType.EarlyCheckIn, instant, default);
            Assert.Equal(expected, fee.Amount);
            Assert.Equal(expected == 0, string.IsNullOrEmpty(fee.Description));
        }

        [Fact]
        public async Task ComplimentaryStay_WithNoBaseRate_NeverIncursLateFee()
        {
            var stay = Seed(ReservationStatus.CheckedIn);
            stay.CheckInDate = new DateOnly(2026, 12, 9);
            stay.CheckOutDate = stay.CheckInDate.AddDays(1);
            stay.TotalAmount = 0m;
            _room.RoomType!.BasePrice = 0m;
            var afterDeparture = new DateTime(2026, 12, 11, 2, 0, 0, DateTimeKind.Utc);
            var fee = await StaySurchargeCalculator.CalculateSurchargeAsync(_db, _property.TenantId,
                _property, stay, _room, SurchargeType.LateCheckOut, afterDeparture, default);
            Assert.Equal(0m, fee.Amount);
            Assert.Empty(fee.Description);
        }

        [Theory]
        [InlineData("2026-12-10T12:00:00+07:00")]
        [InlineData("2026-12-10T05:00:00Z")]
        [InlineData("2026-12-10T05:00:00")]
        public void OnlineHold_StopsBlockingAtExpiryForEachStoredTimeFormat(string expiry)
        {
            var stay = Seed(ReservationStatus.PendingPayment);
            stay.Notes = "{\"isOnlineHold\":true,\"holdExpiresAtUtc\":\"" + expiry + "\"}";
            var deadline = new DateTime(2026, 12, 10, 5, 0, 0, DateTimeKind.Utc);
            var snapshot = ReservationSnapshotHelper.TryDeserialize(stay.Notes);
            Assert.Equal(deadline, snapshot?.HoldExpiresAtUtc);
            Assert.Equal(DateTimeKind.Utc, snapshot?.HoldExpiresAtUtc?.Kind);
            Assert.True(ReservationTimeHelper.IsBlockingReservation(stay, deadline.AddTicks(-1)));
            Assert.False(ReservationTimeHelper.IsBlockingReservation(stay, deadline));
        }
    }
}
