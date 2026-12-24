using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Public.Commands.CreateGuestHold;
using HotelSaas.Application.Public.Commands.RescheduleGuestBooking;
using HotelSaas.Application.Public.Queries.GetGuestBookingByToken;
using HotelSaas.Application.Public.Services;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("@")]
    [InlineData("@example.com")]
    [InlineData("a@")]
    [InlineData("a@@example.com")]
    [InlineData("a @example.com")]
    [InlineData("a@example")]
    [InlineData("a@example.com,b@example.com")]
    [InlineData("a@example.com<guest@example.com>")]
    public async Task Hold_InvalidEmail_RejectsBeforeWritingReservation(string email)
    {
        var (tenant, branch, _, ctx, property, roomType, _) = CreateSeededFixture();
        var handler = new CreateGuestHoldCommandHandler(ctx, new PricingCalculator(ctx), tenant, branch);
        var start = DateTime.UtcNow.AddDays(4);
        var request = new CreateGuestHoldCommand(property.Slug, roomType.Id, RentalType.Daily,
            start, start.AddDays(1), "Guest", email, "0912345678", FirebaseIdToken: "mock-token");

        var error = await Assert.ThrowsAsync<BadRequestException>(() => handler.Handle(request, default));

        Assert.Equal("ERR_INVALID_GUEST_EMAIL", error.ErrorCode);
        Assert.Empty(ctx.ReservationList);
        Assert.Empty(ctx.PaymentList);
    }

    [Theory]
    [InlineData(null, "")]
    [InlineData(" ", "")]
    [InlineData("@", "***")]
    [InlineData(" @example.com", "***")]
    [InlineData("a@", "***")]
    [InlineData("a@example.com", "a***@example.com")]
    [InlineData(" guest@example.com ", "g***t@example.com")]
    public void MaskEmail_HandlesLegacyAddresses(string? email, string expected)
        => Assert.Equal(expected, PiiMaskingHelper.MaskEmail(email));

    [Fact]
    public async Task Reschedule_ConfirmedWithPostedService_PreservesFolioAndStockHistory()
    {
        var (tenant, branch, user, ctx, property, roomType, room) = CreateSeededFixture();
        var calculator = new PricingCalculator(ctx);
        var checkIn = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5));
        var checkOut = checkIn.AddDays(1);
        var (start, end) = ReservationTimeHelper.GetOvernightUtcInterval(
            checkIn, checkOut, property.CheckInTime, property.CheckOutTime);
        var hold = await new CreateGuestHoldCommandHandler(ctx, calculator, tenant, branch).Handle(
            new CreateGuestHoldCommand(property.Slug, roomType.Id, RentalType.Daily,
                start, end, "Guest", " guest+booking@example.com ", "0912345678",
                CheckInDate: checkIn, CheckOutDate: checkOut, FirebaseIdToken: "mock-token"), default);

        var reservation = Assert.Single(ctx.ReservationList);
        reservation.Room = room;
        reservation.Status = ReservationStatus.Confirmed;
        var snapshot = ReservationSnapshotHelper.TryDeserialize(reservation.Notes)!;
        var lineId = Guid.NewGuid();
        var line = new QuoteBreakdownItemDto
        {
            Description = "Giặt đồ", Category = "Service", Quantity = 1, UnitPrice = 35000, Amount = 35000,
            FolioLineId = lineId, CatalogItemId = Guid.NewGuid(), ItemCode = "SVC-LAUNDRY"
        };
        snapshot.Breakdown = snapshot.Breakdown.Append(line).ToList();
        reservation.TotalAmount += line.Amount;
        snapshot.TotalAmount = reservation.TotalAmount;
        snapshot.StockDebitedLines.Add(lineId);
        snapshot.ServiceUnitCosts[snapshot.Breakdown.Count - 1] = 12000;
        var notes = ReservationSnapshotHelper.Serialize(snapshot);
        reservation.Notes = notes;
        var handler = new RescheduleGuestBookingCommandHandler(ctx, calculator, tenant, branch, user);
        var request = new RescheduleGuestBookingCommand(hold.LookupToken, start, end.AddDays(1),
            checkIn, checkOut.AddDays(1));

        foreach (var preview in new[] { true, false })
        {
            var error = await Assert.ThrowsAsync<ConflictException>(
                () => handler.Handle(request with { PreviewOnly = preview }, default));
            Assert.Equal("ERR_RESCHEDULE_FOLIO", error.ErrorCode);
            Assert.Equal(notes, reservation.Notes);
            Assert.Equal(snapshot.TotalAmount, reservation.TotalAmount);
            Assert.Equal(checkOut, reservation.CheckOutDate);
            Assert.Empty(ctx.AuditLogList);
        }
    }

    [Fact]
    public async Task Reschedule_LegacyEmail_ReturnsSamePriceAndExpiryAsLookup()
    {
        var (tenant, branch, user, ctx, property, roomType, room) = CreateSeededFixture();
        var calculator = new PricingCalculator(ctx);
        var checkIn = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5));
        var checkOut = checkIn.AddDays(1);
        var (start, end) = ReservationTimeHelper.GetOvernightUtcInterval(
            checkIn, checkOut, property.CheckInTime, property.CheckOutTime);
        var hold = await new CreateGuestHoldCommandHandler(ctx, calculator, tenant, branch).Handle(
            new CreateGuestHoldCommand(property.Slug, roomType.Id, RentalType.Daily,
                start, end, "Guest", " guest+booking@example.com ", "0912345678",
                CheckInDate: checkIn, CheckOutDate: checkOut, FirebaseIdToken: "mock-token"), default);

        var reservation = Assert.Single(ctx.ReservationList);
        Assert.Equal("guest+booking@example.com", reservation.GuestEmail);
        reservation.GuestEmail = "@";
        reservation.Room = room;
        var lookup = new GetGuestBookingByTokenQueryHandler(ctx);
        var query = new GetGuestBookingByTokenQuery(hold.LookupToken);
        var original = await lookup.Handle(query, default);
        Assert.Equal("***", original.MaskedGuestEmail);

        var handler = new RescheduleGuestBookingCommandHandler(ctx, calculator, tenant, branch, user);
        var request = new RescheduleGuestBookingCommand(hold.LookupToken, start, end.AddDays(1),
            checkIn, checkOut.AddDays(1));
        var preview = await handler.Handle(request with { PreviewOnly = true }, default);
        Assert.Equal(original.TotalAmount, reservation.TotalAmount);
        Assert.Empty(ctx.AuditLogList);

        var result = await handler.Handle(request, default);
        var reloaded = await lookup.Handle(query, default);
        Assert.Equal("***", result.MaskedGuestEmail);
        Assert.Equal(2 * original.TotalAmount, result.TotalAmount);
        Assert.Equal(preview.TotalAmount, result.TotalAmount);
        Assert.Equal(result.TotalAmount, reloaded.TotalAmount);
        Assert.Equal(checkOut.AddDays(1), reloaded.CheckOutDate);
        Assert.Equal(preview.DepositRequired, result.DepositRequired);
        Assert.Equal(result.DepositRequired, reloaded.DepositRequired);
        Assert.NotNull(original.HoldExpiresAtUtc);
        Assert.Equal(original.HoldExpiresAtUtc, result.HoldExpiresAtUtc);
        Assert.Equal(result.HoldExpiresAtUtc, reloaded.HoldExpiresAtUtc);
        Assert.Single(ctx.AuditLogList);
    }
}
