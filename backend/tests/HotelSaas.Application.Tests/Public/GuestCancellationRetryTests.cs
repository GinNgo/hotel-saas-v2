using HotelSaas.Application.Public.Commands.CancelGuestBooking;
using HotelSaas.Application.Public.Queries.GetGuestBookingByToken;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Theory]
    [InlineData(0, 0, 0, null, PaymentStatus.Pending, "None")]
    [InlineData(300000, 300000, 0, null, PaymentStatus.Pending, "None")]
    [InlineData(1000000, 300000, 700000, "PENDING", PaymentStatus.Pending, "PendingApproval")]
    [InlineData(1000000, 300000, 700000, "APPROVED", PaymentStatus.Pending, "Approved")]
    [InlineData(1000000, 300000, 700000, "REJECTED", PaymentStatus.Failed, "Rejected")]
    [InlineData(1000000, 300000, 700000, "COMPLETED", PaymentStatus.Completed, "Refunded")]
    public async Task GuestCancellation_RetryMatchesLookupAndDoesNotRepeatWrites(
        int paid, int fee, int amount, string? stage, PaymentStatus status, string publicStatus)
    {
        var (_, _, user, context, _, _, room) = CreateSeededFixture();
        var (booking, promo, token) = SeedCancellationVoucher(context, room, 3);
        if (paid > 0)
        {
            context.PaymentList.Add(new Payment
            {
                Id = Guid.NewGuid(), ReservationId = booking.Id, TenantId = room.TenantId,
                PropertyId = room.PropertyId, Status = PaymentStatus.Completed, Amount = paid
            });
        }

        var handler = new CancelGuestBookingCommandHandler(context, user);
        var first = await handler.Handle(new CancelGuestBookingCommand(token), default);
        Assert.Equal((decimal)fee, first.CancellationFee);
        Assert.Equal((decimal)amount, first.RefundableAmount);
        Assert.Equal(stage == null ? "None" : "PendingApproval", first.RefundStatus);
        if (stage != null)
        {
            var refund = Assert.Single(context.PaymentList, p => p.Status == PaymentStatus.Pending);
            refund.Status = status;
            refund.TransactionRef = $"REFUND-{stage}-{booking.ConfirmationCode}";
        }
        var auditCount = context.AuditLogList.Count;
        var usage = promo.CurrentUsage;
        var paymentCount = context.PaymentList.Count;
        var retry = await handler.Handle(new CancelGuestBookingCommand(token, Reason: "Different reason"), default);
        var lookup = await new GetGuestBookingByTokenQueryHandler(context)
            .Handle(new GetGuestBookingByTokenQuery(token), default);

        foreach (var detail in new[] { retry, lookup })
        {
            Assert.Equal((decimal)paid, detail.PaidAmount);
            Assert.Equal(first.CancellationFee, detail.CancellationFee);
            Assert.Equal(first.RefundableAmount, detail.RefundableAmount);
            Assert.Equal(publicStatus, detail.RefundStatus);
            Assert.Equal(first.CancelledAtUtc, detail.CancelledAtUtc);
            Assert.Equal(first.CancellationReason, detail.CancellationReason);
        }

        Assert.Equal(paymentCount, context.PaymentList.Count);
        Assert.Equal(auditCount, context.AuditLogList.Count);
        Assert.Equal(usage, promo.CurrentUsage);
    }
}
