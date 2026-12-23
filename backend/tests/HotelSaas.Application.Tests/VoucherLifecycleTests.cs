using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Promotions.Services;
using HotelSaas.Application.Public.Commands.CancelGuestBooking;
using HotelSaas.Application.Public.Commands.CreateGuestHold;
using HotelSaas.Application.Public.Commands.RescheduleGuestBooking;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Application.Reservations.Commands.CancelReservation;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Theory]
    [InlineData(true, 270000)]
    [InlineData(true, 900000)]
    [InlineData(false, 270000)]
    [InlineData(false, 900000)]
    public async Task Voucher_ChangeDates_UsesOriginalTermsAndOnlyReleasesOnce(bool expired, int paid)
    {
        var (tenant, scope, user, context, property, roomType, _) = CreateSeededFixture();
        var calculator = new PricingCalculator(context);
        var create = new CreateGuestHoldCommandHandler(context, calculator, tenant, scope);
        var change = new RescheduleGuestBookingCommandHandler(context, calculator, tenant, scope, user);
        var arrival = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(10));
        var lastNight = arrival.AddDays(2);
        context.RateList.Single().NightlyPrice = 500_000m;
        var promo = new Promotion
        {
            Id = Guid.NewGuid(), TenantId = property.TenantId, Code = "SUMMER", Name = "Hè",
            StartsAtUtc = DateTime.UtcNow.AddDays(-5), EndsAtUtc = DateTime.UtcNow.AddDays(1),
            IsActive = true, Type = PromotionType.PercentDiscount, Value = 10m, MaxUsage = 1,
            StayStartsOn = arrival, StayEndsOn = lastNight
        };
        context.PromotionList.Add(promo);
        var (start, end) = ReservationTimeHelper.GetOvernightUtcInterval(
            arrival, lastNight, property.CheckInTime, property.CheckOutTime);
        await create.Handle(new CreateGuestHoldCommand(
            PropertySlug: property.Slug, RoomTypeId: roomType.Id, RentalType: RentalType.Overnight,
            StartAtUtc: start, EndAtUtc: end, GuestName: "Guest", GuestEmail: "test@example.com",
            GuestPhone: "0901234567", NumberOfGuests: 1, CheckInDate: arrival, CheckOutDate: lastNight,
            IdempotencyKey: "hold-summer-2026", FirebaseIdToken: "mock-token", PromoCode: promo.Code), default);
        var reservation = Assert.Single(context.ReservationList);
        var snapshot = ReservationSnapshotHelper.TryDeserialize(reservation.Notes)!;
        Assert.Equal(promo.Id, reservation.PromotionId);
        Assert.Equal(1, promo.CurrentUsage);
        Assert.Equal(100_000m, snapshot.PromoDiscountAmount);
        Assert.Equal(900_000m, reservation.TotalAmount);
        Assert.Equal(270_000m, snapshot.DepositRequired);
        reservation.Status = ReservationStatus.Confirmed;
        context.PaymentList.Add(new Payment
        {
            Id = Guid.NewGuid(), ReservationId = reservation.Id, TenantId = property.TenantId,
            PropertyId = property.Id, Amount = paid, Status = PaymentStatus.Completed
        });
        if (expired)
        {
            snapshot.PromoTerms = snapshot.PromoTerms! with { EndsAtUtc = DateTime.UtcNow.AddDays(-1) };
            reservation.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        }

        // Editing the live offer cannot change a confirmed stay or extend the original deadline.
        promo.Value = 25;
        promo.StayEndsOn = lastNight.AddDays(20);
        promo.Code = "RENAMED";
        promo.IsActive = false;
        RescheduleGuestBookingCommand Request(DateOnly from)
        {
            var to = from.AddDays(2);
            var (s, e) = ReservationTimeHelper.GetOvernightUtcInterval(
                from, to, property.CheckInTime, property.CheckOutTime);
            return new RescheduleGuestBookingCommand(snapshot.LookupToken!, s, e, from, to);
        }

        var oldNotes = reservation.Notes;
        var partial = Request(lastNight);
        var preview = await change.Handle(partial with { PreviewOnly = true }, default);
        Assert.Equal(950_000m, preview.TotalAmount);
        Assert.Equal(50_000m, preview.PromoDiscountAmount);
        Assert.Equal(950_000m - paid, preview.RemainingBalance);
        Assert.Equal(new bool?[] { true, false },
            preview.Breakdown.Where(l => l.Category == "Room").Select(l => l.PromoEligible));
        Assert.Equal(oldNotes, reservation.Notes);
        Assert.Equal(arrival, reservation.CheckInDate);
        await Assert.ThrowsAsync<ConflictException>(() => change.Handle(
            partial with { ExpectedTotalAmount = 900_000m }, default));
        Assert.Equal(900_000m, reservation.TotalAmount);
        var committed = await change.Handle(partial with
        {
            ExpectedTotalAmount = preview.TotalAmount, ExpectedPromoDiscountAmount = preview.PromoDiscountAmount
        }, default);
        Assert.Equal("SUMMER", committed.PromoCode);
        Assert.Equal(950_000m, reservation.TotalAmount);

        var outside = Request(lastNight.AddDays(1));
        var zero = await change.Handle(outside with { PreviewOnly = true }, default);
        Assert.Null(zero.PromoCode);
        Assert.Equal(0m, zero.PromoDiscountAmount);
        Assert.Equal(1_000_000m, zero.TotalAmount);
        Assert.Equal(950_000m, reservation.TotalAmount);
        Assert.Equal(1, promo.CurrentUsage);
        await change.Handle(outside, default);
        Assert.Equal(expired ? 1 : 0, promo.CurrentUsage);
        Assert.Equal(expired, reservation.PromotionId.HasValue);
        Assert.Equal(1_000_000m, reservation.TotalAmount);
        var returned = await change.Handle(Request(arrival), default);
        Assert.Null(returned.PromoCode);
        Assert.Equal(1_000_000m, returned.TotalAmount);
        Assert.Equal(expired ? 1 : 0, promo.CurrentUsage);
    }

    [Theory]
    [InlineData(true, true)]
    [InlineData(false, true)]
    [InlineData(true, false)]
    [InlineData(false, false)]
    public async Task Voucher_ExpiredAtCancellation_DoesNotRestoreClaim(bool propertyInitiated, bool paid)
    {
        var (tenant, scope, user, context, property, _, room) = CreateSeededFixture();
        var (r, promo, token) = SeedCancellationVoucher(context, room, 72);
        promo.EndsAtUtc = DateTime.UtcNow.AddMinutes(-1);
        if (paid)
        {
            context.PaymentList.Add(new Payment
            {
                Id = Guid.NewGuid(), ReservationId = r.Id, TenantId = room.TenantId,
                PropertyId = room.PropertyId, Amount = 300_000m, Status = PaymentStatus.Completed
            });
        }
        else
        {
            r.Status = ReservationStatus.PendingPayment;
            var snap = ReservationSnapshotHelper.TryDeserialize(r.Notes)!;
            snap.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(10);
            r.Notes = ReservationSnapshotHelper.Serialize(snap);
        }

        if (propertyInitiated)
        {
            var handler = new CancelReservationCommandHandler(context, tenant, user,
                new StubMembershipLookupService(property.Id), scope);
            await handler.Handle(new CancelReservationCommand(r.Id, property.Id, InitiatedByProperty: true), default);
        }
        else
            await new CancelGuestBookingCommandHandler(context, user).Handle(new CancelGuestBookingCommand(token), default);
        Assert.Equal(ReservationStatus.Cancelled, r.Status);
        Assert.Equal(promo.Id, r.PromotionId);
        Assert.Equal(2, promo.CurrentUsage);
        Assert.True(promo.EndsAtUtc < DateTime.UtcNow);
    }

    [Fact]
    public async Task Voucher_AccountQuota_CountsBookerAcrossPropertiesAndRequiresLogin()
    {
        var (_, _, _, context, _, _, room) = CreateSeededFixture();
        var (reservation, promo, _) = SeedCancellationVoucher(context, room, 72);
        promo.MaxUsagePerUser = 1;
        var booker = Guid.NewGuid();
        reservation.GuestUserId = booker;
        reservation.GuestName = "Người được đặt hộ";
        reservation.PropertyId = Guid.NewGuid();
        var login = await Assert.ThrowsAsync<BadRequestException>(() =>
            PromotionUsageService.CheckBookerAsync(context, promo, null, default));
        Assert.Equal("ERR_PROMO_AUTH_REQUIRED", login.ErrorCode);
        var limit = await Assert.ThrowsAsync<BadRequestException>(() =>
            PromotionUsageService.CheckBookerAsync(context, promo, booker, default));
        Assert.Equal("ERR_PROMO_USER_LIMIT", limit.ErrorCode);
        await PromotionUsageService.CheckBookerAsync(context, promo, Guid.NewGuid(), default);
        await PromotionUsageService.ReleaseAsync(context, reservation, DateTime.UtcNow, default);
        await PromotionUsageService.CheckBookerAsync(context, promo, booker, default);
    }
}
