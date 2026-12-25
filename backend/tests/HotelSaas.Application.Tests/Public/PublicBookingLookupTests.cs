using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Public.Commands.RescheduleGuestBooking;
using HotelSaas.Application.Public.Queries.CalculatePublicQuote;
using HotelSaas.Application.Public.Queries.GetGuestBookingByToken;
using HotelSaas.Application.Public.Queries.GetPublicAvailability;
using HotelSaas.Application.Public.Queries.GetPublicPropertyBySlug;
using HotelSaas.Application.Public.Queries.GetPublicRoomTypes;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Theory]
    [InlineData(null, false)]
    [InlineData("walk-in", true)]
    [InlineData("{invalid-json", false)]
    public async Task PublicBooking_LegacyConfirmationUsesDatesAndHidesPrivateFields(string? notes, bool unassigned)
    {
        var (db, hold, booking, _, _, _) = await PendingPublicBookingAsync();
        booking.Notes = notes;
        booking.GuestPhone = "1234";
        booking.GuestName = "An";
        if (unassigned)
        {
            booking.RoomId = Guid.Empty;
            booking.Room = null;
        }

        var result = await new GetGuestBookingByTokenQueryHandler(db)
            .Handle(new(" " + hold.ConfirmationCode.ToLowerInvariant() + " "), default);

        Assert.Equal(booking.Id, result.ReservationId);
        Assert.Equal(string.Empty, result.LookupToken);
        Assert.Equal(unassigned ? "Tiêu chuẩn" : hold.RoomTypeName, result.RoomTypeName);
        Assert.Equal(booking.CheckInDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc), result.StartAtUtc);
        Assert.Equal(booking.CheckOutDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc), result.EndAtUtc);
        Assert.Equal("****", result.MaskedGuestPhone);
        Assert.Equal("A*", result.MaskedGuestName);
        Assert.Null(result.SmartLockPin);
        Assert.False(result.IsPhoneVerified);
        Assert.Empty(result.Breakdown);
        Assert.False(result.CanExtendHold);
        Assert.Equal(hold.DepositRequired, result.DepositRequired);
    }

    [Theory]
    [InlineData(ReservationStatus.PendingPayment, 2, 0, true, true)]
    [InlineData(ReservationStatus.PendingPayment, 2, 1, true, false)]
    [InlineData(ReservationStatus.PendingPayment, 2, 0, false, false)]
    [InlineData(ReservationStatus.PendingPayment, null, 0, true, false)]
    [InlineData(ReservationStatus.PendingPayment, -1, 0, true, false)]
    [InlineData(ReservationStatus.CheckedOut, 2, 0, true, false)]
    [InlineData(ReservationStatus.CheckedIn, 2, 0, true, false)]
    public async Task PublicBooking_CanExtendOnlyActiveOnlineHoldsInWarningWindow(
        ReservationStatus status, int? minutes, int extensions, bool online, bool canExtend)
    {
        var (db, hold, booking, _, _, _) = await PendingPublicBookingAsync();
        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        snapshot.HoldExpiresAtUtc = minutes.HasValue ? DateTime.UtcNow.AddMinutes(minutes.Value) : null;
        snapshot.HoldExtensionCount = extensions;
        snapshot.IsOnlineHold = online;
        snapshot.RoomTypeName = "";
        booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        booking.Status = status;

        var result = await new GetGuestBookingByTokenQueryHandler(db).Handle(new(hold.LookupToken), default);

        Assert.Equal(canExtend, result.CanExtendHold);
        Assert.Equal(status == ReservationStatus.PendingPayment ? snapshot.HoldExpiresAtUtc : null,
            result.HoldExpiresAtUtc);
        Assert.Equal(minutes < 0 ? "Expired" : status.ToString(), result.Status);
        Assert.Equal(hold.RoomTypeName, result.RoomTypeName);
        Assert.Null(result.SmartLockPin);
    }

    [Theory]
    [InlineData("noDeadline", "ERR_NOT_ONLINE_HOLD")]
    [InlineData("offline", "ERR_NOT_ONLINE_HOLD")]
    [InlineData("empty", "ERR_INVALID_TOKEN")]
    public async Task PublicBooking_InvalidHoldCannotGainMoreTime(string field, string expectedError)
    {
        var (_, hold, booking, extend, _, _) = await PendingPublicBookingAsync();
        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        if (field == "noDeadline") snapshot.HoldExpiresAtUtc = null;
        if (field == "offline") snapshot.IsOnlineHold = false;
        var prior = booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);

        var error = await Assert.ThrowsAsync<BadRequestException>(() =>
            extend.Handle(new(field == "empty" ? " " : hold.LookupToken), default));

        Assert.Equal(expectedError, error.ErrorCode);
        Assert.Equal(prior, booking.Notes);
    }

    [Theory]
    [InlineData("missing")]
    [InlineData("corrupt")]
    [InlineData("mismatched")]
    [InlineData("revoked")]
    [InlineData("noExpiry")]
    [InlineData("expired")]
    public async Task PublicBooking_InvalidTokenAlsoBlocksDepositByReservationId(string field)
    {
        var (db, hold, booking, extend, confirm, move) = await PendingPublicBookingAsync();
        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        if (field == "revoked") snapshot.IsTokenRevoked = true;
        if (field == "noExpiry") snapshot.TokenExpiresAtUtc = null;
        if (field == "expired") snapshot.TokenExpiresAtUtc = DateTime.UtcNow.AddDays(-1);
        var token = field switch
        {
            "mismatched" => hold.LookupToken[..8],
            "missing" => "unknown-token",
            _ => hold.LookupToken
        };
        var notes = booking.Notes = field == "corrupt" ? "{broken:" + token : ReservationSnapshotHelper.Serialize(snapshot);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            new GetGuestBookingByTokenQueryHandler(db).Handle(new(token), default));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            confirm.Handle(new(token, booking.Id, hold.PropertyId, hold.DepositRequired, PaymentMethod.Cash, "receipt"), default));
        await Assert.ThrowsAsync<NotFoundException>(() => extend.Handle(new(token), default));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            move.Handle(new(token, hold.StartAtUtc.AddDays(1), hold.EndAtUtc.AddDays(1)), default));

        Assert.Equal(notes, booking.Notes);
        Assert.Empty(db.PaymentList);
        Assert.Equal(ReservationStatus.PendingPayment, booking.Status);
    }

    [Fact]
    public async Task PublicBooking_OnlyCompletedReceiptsForCurrentStayContributeToBalance()
    {
        var (db, hold, booking, _, _, _) = await PendingPublicBookingAsync();
        Payment Receipt(string? reference) => new()
        {
            Id = Guid.NewGuid(), TenantId = booking.TenantId, PropertyId = booking.PropertyId,
            ReservationId = booking.Id, Status = PaymentStatus.Completed, TransactionRef = reference,
            Amount = hold.TotalAmount / 2
        };
        var otherBooking = Receipt(null);
        otherBooking.ReservationId = Guid.NewGuid();
        var otherBranch = Receipt("old-branch");
        otherBranch.PropertyId = Guid.NewGuid();
        var otherTenant = Receipt("another-tenant");
        otherTenant.TenantId = Guid.NewGuid();
        var pending = Receipt("pending");
        pending.Status = PaymentStatus.Pending;
        db.PaymentList.AddRange([Receipt(null), Receipt("REFUND"), pending, otherBooking, otherBranch, otherTenant]);
        var lookup = new GetGuestBookingByTokenQueryHandler(db);

        var partial = await lookup.Handle(new(hold.LookupToken), default);
        Assert.Equal(hold.TotalAmount / 2, partial.PaidAmount);
        Assert.Equal(hold.TotalAmount / 2, partial.RemainingBalance);
        Assert.False(partial.IsFullyPaid);

        pending.Status = PaymentStatus.Completed;
        var paid = await lookup.Handle(new(hold.LookupToken), default);
        Assert.Equal(hold.TotalAmount, paid.PaidAmount);
        Assert.Equal(0m, paid.RemainingBalance);
        Assert.True(paid.IsFullyPaid);
    }

    [Fact]
    public async Task PublicBooking_AvailabilityTracksHoldExpiryWithoutWaitingForSweep()
    {
        var (db, hold, booking, _, _, _) = await PendingPublicBookingAsync();
        var property = Assert.Single(db.PropertyList);
        var search = new GetPublicAvailabilityQueryHandler(db, new PricingCalculator(db));
        var request = new GetPublicAvailabilityQuery(property.Slug, RentalType.Daily,
            default, default, hold.CheckInDate, hold.CheckOutDate);

        var unavailable = Assert.Single(await search.Handle(request, default));
        Assert.Equal(1, unavailable.TotalRooms);
        Assert.Equal(0, unavailable.AvailableRooms);
        var later = Assert.Single(await search.Handle(request with
        {
            StartAtUtc = hold.StartAtUtc.AddDays(2), EndAtUtc = hold.EndAtUtc.AddDays(2),
            CheckInDate = null, CheckOutDate = null
        }, default));
        Assert.Equal(1, later.AvailableRooms);

        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        snapshot.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(-1);
        booking.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        var available = Assert.Single(await search.Handle(request, default));
        Assert.Equal(1, available.AvailableRooms);
        Assert.Equal(hold.TotalAmount, available.EstimatedPrice);
        Assert.Equal(ReservationStatus.PendingPayment, booking.Status);
    }

    [Theory]
    [InlineData(RentalType.Hourly, 0, 1, false)]
    [InlineData(RentalType.Hourly, 1, 0, false)]
    [InlineData(RentalType.Hourly, 2, 2, false)]
    [InlineData(RentalType.Daily, 0, 0, true)]
    [InlineData(RentalType.Overnight, 0, 0, false)]
    [InlineData(RentalType.Daily, 1, 0, false)]
    [InlineData(RentalType.Daily, 2, 1, false)]
    public async Task PublicBooking_AvailabilityRequiresCompleteOrderedStay(RentalType rental, int start, int end, bool onlyArrival)
    {
        var (_, _, _, db, property, _, _) = CreateSeededFixture();
        var search = new GetPublicAvailabilityQueryHandler(db, new PricingCalculator(db));
        var date = DateTime.UtcNow.AddDays(5).Date;
        var request = new GetPublicAvailabilityQuery(property.Slug, rental,
            start == 0 ? default : date.AddHours(start), end == 0 ? default : date.AddHours(end),
            onlyArrival ? DateOnly.FromDateTime(date) : null);

        var error = await Assert.ThrowsAsync<BadRequestException>(() => search.Handle(request, default));

        Assert.Equal("ERR_INVALID_SCHEDULE", error.ErrorCode);
    }

    [Fact]
    public async Task PublicBooking_MissingSlugRejectedAcrossDiscoveryAndPricing()
    {
        var (_, _, _, db, _, type, _) = CreateSeededFixture();
        var pricing = new PricingCalculator(db);
        var errors = new[]
        {
            await Assert.ThrowsAsync<BadRequestException>(() =>
                new GetPublicPropertyBySlugQueryHandler(db).Handle(new(" "), default)),
            await Assert.ThrowsAsync<BadRequestException>(() =>
                new GetPublicRoomTypesQueryHandler(db).Handle(new(" "), default)),
            await Assert.ThrowsAsync<BadRequestException>(() =>
                new GetPublicAvailabilityQueryHandler(db, pricing).Handle(new(" ", RentalType.Hourly, default, default), default)),
            await Assert.ThrowsAsync<BadRequestException>(() =>
                new CalculatePublicQuoteQueryHandler(db, pricing).Handle(new(" ", type.Id, RentalType.Daily, default, default), default))
        };
        Assert.All(errors, error => Assert.Equal("ERR_INVALID_SLUG", error.ErrorCode));
    }

    [Fact]
    public async Task PublicBooking_CannotQuoteRoomTypeFromAnotherBranch()
    {
        var (_, _, _, db, property, type, _) = CreateSeededFixture();
        type.PropertyId = Guid.NewGuid();
        var query = new CalculatePublicQuoteQueryHandler(db, new PricingCalculator(db));

        await Assert.ThrowsAsync<NotFoundException>(() =>
            query.Handle(new(property.Slug, type.Id, RentalType.Daily, default, default), default));
    }

    [Theory]
    [InlineData(false, 1, 500, true)]
    [InlineData(true, 1, 500, true)]
    [InlineData(true, 0, 0, false)]
    [InlineData(false, 0, 0, false)]
    [InlineData(true, 1, 501, false)]
    [InlineData(false, 1, 501, false)]
    public void PublicBooking_RescheduleValidatorChecksBothInputFormats(bool timed, int days, int length, bool valid)
    {
        var start = DateTime.UtcNow.AddDays(3);
        var date = DateOnly.FromDateTime(start);
        var command = new RescheduleGuestBookingCommand("sample-token",
            timed ? start : default, timed ? start.AddDays(days) : default,
            timed ? null : date, timed ? null : date.AddDays(days),
            " " + new string('a', length) + " ");

        Assert.Equal(valid, new RescheduleGuestBookingCommandValidator().Validate(command).IsValid);
    }
}
