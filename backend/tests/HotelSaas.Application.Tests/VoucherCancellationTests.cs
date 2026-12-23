using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Payments.Commands.ProcessVnpayIpn;
using HotelSaas.Application.Public.Commands.CancelGuestBooking;
using HotelSaas.Application.Public.Commands.CheckExpiredHolds;
using HotelSaas.Application.Reservations.Commands.CancelReservation;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Theory]
    [InlineData(false, false, 72, true)]
    [InlineData(false, false, 3, false)]
    [InlineData(true, false, 3, false)]
    [InlineData(true, true, 3, true)]
    public async Task Voucher_Cancellation_RespectsInitiatorAndFee(bool staff, bool propertyInitiated,
        int leadHours, bool release)
    {
        var (tenant, scope, user, context, property, _, room) = CreateSeededFixture();
        var (reservation, promo, token) = SeedCancellationVoucher(context, room, leadHours);
        context.PaymentList.Add(new Payment
        {
            Id = Guid.NewGuid(), ReservationId = reservation.Id, TenantId = room.TenantId,
            PropertyId = room.PropertyId, Status = PaymentStatus.Completed, Amount = 300_000m
        });
        if (staff)
        {
            var handler = new CancelReservationCommandHandler(context, tenant, user,
                new StubMembershipLookupService(property.Id), scope);
            await handler.Handle(new CancelReservationCommand(reservation.Id, property.Id,
                InitiatedByProperty: propertyInitiated), default);
        }
        else
        {
            var handler = new CancelGuestBookingCommandHandler(context, user);
            await handler.Handle(new CancelGuestBookingCommand(token), default);
            await handler.Handle(new CancelGuestBookingCommand(token), default);
        }

        Assert.Equal(ReservationStatus.Cancelled, reservation.Status);
        Assert.Equal(release ? 1 : 2, promo.CurrentUsage);
        Assert.Equal(release, reservation.PromotionId == null);
        Assert.Equal(promo.Code, ReservationSnapshotHelper.TryDeserialize(reservation.Notes)?.PromoCode);
    }

    [Theory]
    [InlineData(true, false, true)]
    [InlineData(false, false, true)]
    [InlineData(true, true, false)]
    public async Task Voucher_Sweep_SeparatesNotificationAndUnpaidRelease(bool notified, bool paid, bool release)
    {
        var (tenant, scope, _, context, property, _, room) = CreateSeededFixture();
        var (reservation, promo, _) = SeedCancellationVoucher(context, room, 72);
        reservation.Status = ReservationStatus.PendingPayment;
        promo.EndsAtUtc = DateTime.UtcNow.AddHours(-1);
        var snapshot = ReservationSnapshotHelper.TryDeserialize(reservation.Notes)!;
        snapshot.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(-5);
        snapshot.HoldExpiredNotifiedAtUtc = notified ? DateTime.UtcNow.AddMinutes(-4) : null;
        reservation.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        if (paid)
        {
            context.PaymentList.Add(new Payment
            {
                Id = Guid.NewGuid(), ReservationId = reservation.Id, TenantId = room.TenantId,
                PropertyId = room.PropertyId, Status = PaymentStatus.Completed, Amount = 100_000m
            });
        }
        var sweep = new CheckExpiredHoldsCommandHandler(context, currentTenantService: tenant,
            currentPropertyService: scope);
        Assert.Equal(notified ? 0 : 1, await sweep.Handle(new CheckExpiredHoldsCommand(property.Id), default));
        Assert.Equal(0, await sweep.Handle(new CheckExpiredHoldsCommand(property.Id), default));
        Assert.Equal(release ? 1 : 2, promo.CurrentUsage);
        Assert.Equal(release, reservation.PromotionId == null);
        Assert.Equal(promo.Code, ReservationSnapshotHelper.TryDeserialize(reservation.Notes)?.PromoCode);
    }

    [Theory]
    [InlineData(ReservationStatus.PendingPayment)]
    [InlineData(ReservationStatus.Cancelled)]
    [InlineData(ReservationStatus.NoShow)]
    public async Task Voucher_LateGatewayNotificationCannotReviveReleasedBooking(ReservationStatus status)
    {
        var (tenant, scope, _, context, _, _, room) = CreateSeededFixture();
        var (booking, promo, _) = SeedCancellationVoucher(context, room, 72);
        booking.Status = status;
        booking.ConfirmationCode = "VOUCHER-IPN";
        booking.PromotionId = null;
        var snap = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        snap.IsOnlineHold = true;
        snap.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(status == ReservationStatus.PendingPayment ? -1 : 5);
        booking.Notes = ReservationSnapshotHelper.Serialize(snap);
        var before = promo.CurrentUsage;
        var handler = new ProcessVnpayIpnCommandHandler(context,
            new VerifiedGateway(booking.ConfirmationCode, booking.TotalAmount), tenant, scope);

        var response = await handler.Handle(new ProcessVnpayIpnCommand(new Dictionary<string, string>()), default);

        Assert.Equal("02", response.RspCode);
        Assert.Equal(status, booking.Status);
        Assert.Null(booking.PromotionId);
        Assert.Equal(before, promo.CurrentUsage);
        Assert.Empty(context.PaymentList);
    }

    private sealed class VerifiedGateway(string code, decimal amount) : IVnpayPaymentService
    {
        public VnpayCreateUrlResult CreatePaymentUrl(Guid reservationId, string confirmationCode,
            decimal amountVnd, string orderInfo, string clientIp, string? returnUrl = null)
            => throw new NotSupportedException();

        public VnpayVerificationResult VerifyCallback(IDictionary<string, string> queryParams)
            => new(true, "00", "00", "txn-1", code, amount, null, true, true);
    }

    private static (Reservation, Promotion, string) SeedCancellationVoucher(
        StubApplicationDbContext context, Room room, int leadHours)
    {
        var promo = new Promotion
        {
            Id = Guid.NewGuid(), TenantId = room.TenantId, Code = "CANCELTEST",
            CurrentUsage = 2, MaxUsage = 2, StartsAtUtc = DateTime.UtcNow.AddDays(-5),
            EndsAtUtc = DateTime.UtcNow.AddDays(4), IsActive = true,
            Type = PromotionType.FixedDiscount, Value = 50_000m
        };
        var start = DateTime.UtcNow.AddHours(leadHours);
        var token = Guid.NewGuid().ToString("N");
        var reservation = new Reservation
        {
            Id = Guid.NewGuid(), RoomId = room.Id, Room = room, TenantId = room.TenantId,
            PropertyId = room.PropertyId, PromotionId = promo.Id, Status = ReservationStatus.Confirmed,
            ConfirmationCode = "RES-CANCEL", TotalAmount = 1_000_000m, GuestName = "Guest",
            GuestEmail = "guest@example.com", CheckInDate = DateOnly.FromDateTime(start),
            CheckOutDate = DateOnly.FromDateTime(start.AddDays(1)),
            Notes = ReservationSnapshotHelper.Serialize(new ReservationSnapshot
            {
                IsOnlineHold = true, RentalType = RentalType.Overnight, StartAtUtc = start,
                EndAtUtc = start.AddDays(1), RoomTypeName = "Deluxe", RoomTypeId = room.RoomTypeId,
                PromoCode = promo.Code, PromoDiscountAmount = promo.Value, LookupToken = token,
                TokenExpiresAtUtc = start.AddDays(1)
            })
        };
        context.PromotionList.Add(promo);
        context.ReservationList.Add(reservation);
        return (reservation, promo, token);
    }
}
