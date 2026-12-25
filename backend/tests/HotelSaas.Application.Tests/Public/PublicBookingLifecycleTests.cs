using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Public.Commands.ConfirmGuestBooking;
using HotelSaas.Application.Public.Commands.CreateGuestHold;
using HotelSaas.Application.Public.Commands.ExtendGuestHold;
using HotelSaas.Application.Public.Commands.RescheduleGuestBooking;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    private sealed class HoldPhoneVerifier(FirebasePhoneVerificationResult result) : IFirebaseAuthService
    {
        public Task<FirebasePhoneVerificationResult> VerifyIdTokenAsync(string idToken, CancellationToken cancellationToken = default)
            => Task.FromResult(result);
    }

    private static CreateGuestHoldCommand PublicHoldRequest(Property property, RoomType type)
    {
        var date = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(7));
        return new CreateGuestHoldCommand(property.Slug, type.Id, RentalType.Daily,
            default, default, "Test Guest", "booking@example.test", "0912345678",
            CheckInDate: date, CheckOutDate: date.AddDays(1), FirebaseIdToken: "test-only");
    }

    [Theory]
    [InlineData("slug", "ERR_INVALID_SLUG")]
    [InlineData("name", "ERR_INVALID_GUEST_NAME")]
    [InlineData("missingEmail", "ERR_INVALID_GUEST_EMAIL")]
    [InlineData("noGuests", "ERR_INVALID_GUESTS")]
    [InlineData("capacity", "ERR_OCCUPANCY_EXCEEDED")]
    [InlineData("method", "ERR_INVALID_PAYMENT_METHOD")]
    [InlineData("shortKey", "ERR_INVALID_IDEMPOTENCY_KEY")]
    [InlineData("longKey", "ERR_INVALID_IDEMPOTENCY_KEY")]
    [InlineData("invalidKey", "ERR_INVALID_IDEMPOTENCY_KEY")]
    [InlineData("hourlyStart", "ERR_INVALID_SCHEDULE")]
    [InlineData("hourlyEnd", "ERR_INVALID_SCHEDULE")]
    [InlineData("hourlyOrder", "ERR_INVALID_SCHEDULE")]
    [InlineData("noDates", "ERR_INVALID_SCHEDULE")]
    [InlineData("noCheckout", "ERR_INVALID_SCHEDULE")]
    [InlineData("rental", "ERR_INVALID_RENTAL_TYPE")]
    [InlineData("quote", "ERR_QUOTE_MISMATCH")]
    [InlineData("anonymousPoints", "ERR_POINTS_AUTH_REQUIRED")]
    [InlineData("emptyUser", "ERR_POINTS_AUTH_REQUIRED")]
    [InlineData("overHalf", "ERR_POINTS_EXCEEDS_LIMIT")]
    [InlineData("noMembership", "ERR_INSUFFICIENT_LOYALTY_POINTS")]
    public async Task PublicBooking_RejectsInvalidHoldBeforeWriting(string scenario, string errorCode)
    {
        var (tenant, branch, _, db, property, type, _) = CreateSeededFixture();
        var create = new CreateGuestHoldCommandHandler(db, new PricingCalculator(db), tenant, branch);
        var valid = PublicHoldRequest(property, type);
        var start = DateTime.UtcNow.AddDays(2);
        var request = scenario switch
        {
            "slug" => valid with { PropertySlug = " " },
            "name" => valid with { GuestName = " " },
            "missingEmail" => valid with { GuestEmail = null! },
            "noGuests" => valid with { NumberOfGuests = 0 },
            "capacity" => valid with { NumberOfGuests = type.MaxOccupancy + 1 },
            "method" => valid with { PaymentMethodPreference = (PaymentMethodPreference)99 },
            "shortKey" => valid with { IdempotencyKey = " 1234567 " },
            "longKey" => valid with { IdempotencyKey = new string('a', 129) },
            "invalidKey" => valid with { IdempotencyKey = "bad key!" },
            "hourlyStart" => valid with { RentalType = RentalType.Hourly, EndAtUtc = start },
            "hourlyEnd" => valid with { RentalType = RentalType.Hourly, StartAtUtc = start },
            "hourlyOrder" => valid with { RentalType = RentalType.Hourly, StartAtUtc = start, EndAtUtc = start },
            "noDates" => valid with { CheckInDate = null, CheckOutDate = null },
            "noCheckout" => valid with { RentalType = RentalType.Overnight, CheckOutDate = null },
            "rental" => valid with { RentalType = (RentalType)99 },
            "quote" => valid with { ExpectedTotalAmount = 799_999m },
            "anonymousPoints" => valid with { PointsToRedeem = 1 },
            "emptyUser" => valid with { GuestUserId = Guid.Empty, PointsToRedeem = 1 },
            "overHalf" => valid with { GuestUserId = Guid.NewGuid(), PointsToRedeem = 401 },
            "noMembership" => valid with { GuestUserId = Guid.NewGuid(), PointsToRedeem = 1 },
            _ => throw new ArgumentOutOfRangeException(nameof(scenario))
        };

        var error = await Assert.ThrowsAsync<BadRequestException>(() => create.Handle(request, default));

        Assert.Equal(errorCode, error.ErrorCode);
        Assert.Empty(db.ReservationList);
        Assert.Empty(db.PaymentList);
        Assert.Empty(db.PointTransactionList);
    }

    [Theory]
    [InlineData(false, null, "verification failed")]
    [InlineData(true, null, null)]
    [InlineData(true, " ", "no phone")]
    public async Task PublicBooking_UnverifiedMemberCannotBookWithInvalidPhoneClaim(bool valid, string? phone, string? message)
    {
        var (tenant, branch, _, db, property, type, _) = CreateSeededFixture();
        var user = new User { Id = Guid.NewGuid(), PhoneNumber = "0912345678" };
        db.UserList.Add(user);
        var verifier = new HoldPhoneVerifier(new(valid, phone, "test-uid", message));
        var create = new CreateGuestHoldCommandHandler(db, new PricingCalculator(db), tenant, branch, verifier);
        var request = PublicHoldRequest(property, type) with { GuestUserId = user.Id };

        var error = await Assert.ThrowsAsync<BadRequestException>(() => create.Handle(request, default));

        Assert.Equal("ERR_INVALID_FIREBASE_TOKEN", error.ErrorCode);
        Assert.Empty(db.ReservationList);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("Temporary authentication outage")]
    public async Task PublicBooking_VerifierUnavailableDoesNotCreateHold(string? message)
    {
        var (tenant, branch, _, db, property, type, _) = CreateSeededFixture();
        var verifier = new HoldPhoneVerifier(new(false, null, null, message, IsServiceUnavailable: true));
        var create = new CreateGuestHoldCommandHandler(db, new PricingCalculator(db), tenant, branch, verifier);

        var error = await Assert.ThrowsAsync<ServiceUnavailableException>(() =>
            create.Handle(PublicHoldRequest(property, type), default));

        Assert.Equal("ERR_FIREBASE_UNAVAILABLE", error.ErrorCode);
        Assert.False(string.IsNullOrWhiteSpace(error.Message));
        Assert.Empty(db.ReservationList);
    }

    [Theory]
    [InlineData(8)]
    [InlineData(128)]
    public async Task PublicBooking_RetryAtMaxPointsDiscountLocksPointsOnlyOnce(int keyLength)
    {
        var (tenant, branch, _, db, property, type, _) = CreateSeededFixture();
        var membership = new GuestLoyaltyMembership
        {
            Id = Guid.NewGuid(), UserId = Guid.NewGuid(), TenantId = property.TenantId, PointsBalance = 400
        };
        db.MembershipList.Add(membership);
        var create = new CreateGuestHoldCommandHandler(db, new PricingCalculator(db), tenant, branch);
        var key = new string('A', keyLength);
        var request = PublicHoldRequest(property, type) with
        {
            GuestUserId = membership.UserId, PointsToRedeem = 400, ExpectedTotalAmount = 800_000m,
            SpecialRequests = " High floor ", IdempotencyKey = " " + key + " "
        };

        var hold = await create.Handle(request, default);
        var retry = await create.Handle(request with
        {
            IdempotencyKey = key, SpecialRequests = "High floor", GuestEmail = " BOOKING@example.test "
        }, default);

        Assert.Equal(hold.ReservationId, Assert.Single(db.ReservationList).Id);
        Assert.Equal(hold.ReservationId, retry.ReservationId);
        Assert.Equal(hold.LookupToken, retry.LookupToken);
        Assert.Equal(hold.HoldExpiresAtUtc, retry.HoldExpiresAtUtc);
        Assert.Equal(400_000m, retry.TotalAmount);
        Assert.Equal(120_000m, retry.DepositRequired);
        Assert.Equal(0, membership.PointsBalance);
        var entry = Assert.Single(db.PointTransactionList);
        Assert.Equal(hold.ReservationId, entry.ReservationId);
        Assert.Equal(LoyaltyPointTransactionType.HeldForBooking, entry.TransactionType);
        Assert.Equal(-400, entry.PointsDelta);
        Assert.Equal(0, entry.BalanceAfter);
    }

    [Theory]
    [InlineData("guest")]
    [InlineData("points")]
    [InlineData("date")]
    [InlineData("name")]
    [InlineData("email")]
    [InlineData("phone")]
    [InlineData("occupancy")]
    [InlineData("promo")]
    [InlineData("notes")]
    [InlineData("total")]
    public async Task PublicBooking_ChangedHoldPayloadCannotReuseKey(string field)
    {
        var (tenant, branch, _, db, property, type, _) = CreateSeededFixture();
        var create = new CreateGuestHoldCommandHandler(db, new PricingCalculator(db), tenant, branch);
        var request = PublicHoldRequest(property, type) with { IdempotencyKey = "hold-replay" };
        var hold = await create.Handle(request, default);
        var changed = field switch
        {
            "guest" => request with { GuestUserId = Guid.NewGuid() },
            "points" => request with { PointsToRedeem = 1 },
            "date" => request with { CheckOutDate = request.CheckOutDate!.Value.AddDays(1) },
            "name" => request with { GuestName = "Different guest" },
            "email" => request with { GuestEmail = "different@example.test" },
            "phone" => request with { GuestPhone = "0912345679" },
            "occupancy" => request with { NumberOfGuests = 2 },
            "promo" => request with { PromoCode = "NEW" },
            "notes" => request with { SpecialRequests = "High floor" },
            "total" => request with { ExpectedTotalAmount = hold.TotalAmount - 1 },
            _ => throw new ArgumentOutOfRangeException(nameof(field))
        };

        var error = await Assert.ThrowsAsync<ConflictException>(() => create.Handle(changed, default));

        Assert.Equal("ERR_IDEMPOTENCY_CONFLICT", error.ErrorCode);
        Assert.Equal(hold.ReservationId, Assert.Single(db.ReservationList).Id);
        Assert.Empty(db.PointTransactionList);
    }

    private static async Task<(StubApplicationDbContext Db, GuestHoldDto Hold, Reservation Booking,
        ExtendGuestHoldCommandHandler Extend, ConfirmGuestBookingCommandHandler Confirm,
        RescheduleGuestBookingCommandHandler Move)> PendingPublicBookingAsync()
    {
        var (tenant, branch, actor, db, property, type, room) = CreateSeededFixture();
        var pricing = new PricingCalculator(db);
        var hold = await new CreateGuestHoldCommandHandler(db, pricing, tenant, branch)
            .Handle(PublicHoldRequest(property, type), default);
        var booking = Assert.Single(db.ReservationList);
        booking.Room = room;
        return (db, hold, booking, new(db, tenant, branch), new(db, tenant, branch, actor), new(db, pricing, tenant, branch, actor));
    }

    [Theory]
    [InlineData(ReservationStatus.Cancelled, "ERR_RESERVATION_CANCELLED")]
    [InlineData(ReservationStatus.Confirmed, "ERR_HOLD_ALREADY_CONFIRMED")]
    [InlineData(ReservationStatus.CheckedIn, "ERR_HOLD_ALREADY_CONFIRMED")]
    [InlineData(ReservationStatus.CheckedOut, "ERR_HOLD_ALREADY_CONFIRMED")]
    public async Task PublicBooking_OnlyPendingHoldsCanBeExtended(ReservationStatus status, string errorCode)
    {
        var (_, hold, booking, extend, _, _) = await PendingPublicBookingAsync();
        booking.Status = status;
        var notes = booking.Notes;

        var error = await Assert.ThrowsAsync<ConflictException>(() =>
            extend.Handle(new(hold.LookupToken), default));

        Assert.Equal(errorCode, error.ErrorCode);
        Assert.Equal(status, booking.Status);
        Assert.Equal(notes, booking.Notes);
    }

    [Fact]
    public async Task PublicBooking_ExtensionAddsFiveMinutesToOriginalDeadlineOnce()
    {
        var (_, hold, booking, extend, _, _) = await PendingPublicBookingAsync();
        var request = new ExtendGuestHoldCommand(hold.LookupToken);
        var early = await Assert.ThrowsAsync<BadRequestException>(() => extend.Handle(request, default));
        Assert.Equal("ERR_HOLD_EXTENSION_TOO_EARLY", early.ErrorCode);

        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        var deadline = DateTime.UtcNow.AddMinutes(2);
        snapshot.HoldExpiresAtUtc = deadline;
        booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        var result = await extend.Handle(request, default);

        Assert.Equal(deadline.AddMinutes(5), result.HoldExpiresAtUtc);
        Assert.Equal(1, result.HoldExtensionCount);
        Assert.False(result.CanExtendHold);
        var saved = booking.Notes;
        var duplicate = await Assert.ThrowsAsync<ConflictException>(() => extend.Handle(request, default));
        Assert.Equal("ERR_HOLD_EXTENSION_LIMIT_REACHED", duplicate.ErrorCode);
        Assert.Equal(saved, booking.Notes);
    }

    [Theory]
    [InlineData(ReservationStatus.PendingPayment, true, false)]
    [InlineData(ReservationStatus.PendingPayment, false, true)]
    [InlineData(ReservationStatus.Confirmed, false, true)]
    [InlineData(ReservationStatus.CheckedIn, false, true)]
    public async Task PublicBooking_ExtensionRechecksCompetingStay(
        ReservationStatus status, bool expired, bool blocks)
    {
        var (db, hold, booking, extend, _, _) = await PendingPublicBookingAsync();
        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        snapshot.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(2);
        var prior = booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        snapshot.LookupToken = Guid.NewGuid().ToString("N");
        snapshot.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(expired ? -5 : 5);
        db.ReservationList.Add(new Reservation
        {
            Id = Guid.NewGuid(), TenantId = booking.TenantId, PropertyId = booking.PropertyId,
            RoomId = booking.RoomId, Status = status, CheckInDate = booking.CheckInDate,
            CheckOutDate = booking.CheckOutDate, Notes = ReservationSnapshotHelper.Serialize(snapshot)
        });

        if (blocks)
        {
            var error = await Assert.ThrowsAsync<ConflictException>(() =>
                extend.Handle(new(hold.LookupToken), default));
            Assert.Equal("ERR_ROOM_UNAVAILABLE_FOR_EXTENSION", error.ErrorCode);
            Assert.Equal(prior, booking.Notes);
        }
        else
        {
            var result = await extend.Handle(new(hold.LookupToken), default);
            Assert.Equal(1, result.HoldExtensionCount);
            Assert.Equal(booking.Id, result.ReservationId);
        }
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task PublicBooking_UnavailablePropertyBlocksExtensionAndReschedule(bool missing)
    {
        var (db, hold, booking, extend, _, move) = await PendingPublicBookingAsync();
        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        snapshot.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(2);
        var prior = booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        if (missing)
            db.PropertyList.Clear();
        else
            Assert.Single(db.PropertyList).Status = PropertyStatus.Suspended;

        var extension = await Assert.ThrowsAsync<ConflictException>(() =>
            extend.Handle(new(hold.LookupToken), default));
        var change = await Assert.ThrowsAsync<ConflictException>(() =>
            move.Handle(new(hold.LookupToken, hold.StartAtUtc.AddDays(1), hold.EndAtUtc.AddDays(1)), default));

        Assert.Equal("ERR_PROPERTY_UNAVAILABLE", extension.ErrorCode);
        Assert.Equal("ERR_PROPERTY_UNAVAILABLE", change.ErrorCode);
        Assert.Equal(prior, booking.Notes);
        Assert.Empty(db.AuditLogList);
    }

    [Fact]
    public async Task PublicBooking_ExpiredHoldRejectsExtensionDepositAndReschedule()
    {
        var (db, hold, booking, extend, confirm, move) = await PendingPublicBookingAsync();
        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        snapshot.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(-1);
        var prior = booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        var deposit = new ConfirmGuestBookingCommand(hold.LookupToken, null, hold.PropertyId,
            hold.DepositRequired, PaymentMethod.Cash, "receipt-001");

        var extension = await Assert.ThrowsAsync<ConflictException>(() => extend.Handle(new(hold.LookupToken), default));
        var payment = await Assert.ThrowsAsync<ConflictException>(() => confirm.Handle(deposit, default));
        var change = await Assert.ThrowsAsync<ConflictException>(() =>
            move.Handle(new(hold.LookupToken, hold.StartAtUtc.AddDays(1), hold.EndAtUtc.AddDays(1)), default));

        Assert.Equal("ERR_HOLD_EXPIRED", extension.ErrorCode);
        Assert.Equal("ERR_HOLD_EXPIRED", payment.ErrorCode);
        Assert.Equal("ERR_HOLD_EXPIRED", change.ErrorCode);
        Assert.Empty(db.PaymentList);
        Assert.Equal(ReservationStatus.PendingPayment, booking.Status);
        Assert.Equal(prior, booking.Notes);
    }
}
