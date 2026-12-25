using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Public.Commands.ConfirmGuestBooking;
using HotelSaas.Application.Public.Commands.RescheduleGuestBooking;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class GuestHoldRescheduleAndSmartLockTests
{
    [Theory]
    [InlineData("noBranch", "ERR_PROPERTY_REQUIRED")]
    [InlineData("otherBranch", "ERR_BRANCH_MISMATCH")]
    [InlineData("noBooking", "ERR_INVALID_REQUEST")]
    [InlineData("zero", "ERR_INVALID_PAYMENT_AMOUNT")]
    [InlineData("belowDeposit", "ERR_INSUFFICIENT_DEPOSIT")]
    [InlineData("aboveBalance", "ERR_AMOUNT_EXCEEDS_BALANCE")]
    [InlineData("online", "ERR_INVALID_PAYMENT_METHOD")]
    [InlineData("reference", "ERR_TRANSACTION_REF_REQUIRED")]
    [InlineData("shortKey", "ERR_INVALID_IDEMPOTENCY_KEY")]
    [InlineData("longKey", "ERR_INVALID_IDEMPOTENCY_KEY")]
    [InlineData("invalidKey", "ERR_INVALID_IDEMPOTENCY_KEY")]
    public async Task PublicBooking_DepositRejectedBeforeChangingBalance(string field, string code)
    {
        var (db, hold, booking, _, confirm, _) = await PendingPublicBookingAsync();
        var valid = new ConfirmGuestBookingCommand(hold.LookupToken, null, hold.PropertyId,
            hold.DepositRequired, PaymentMethod.Cash, "receipt-001");
        var request = field switch
        {
            "noBranch" => valid with { PropertyId = Guid.Empty },
            "otherBranch" => valid with { PropertyId = Guid.NewGuid() },
            "noBooking" => valid with { LookupToken = " " },
            "zero" => valid with { PaymentAmount = 0 },
            "belowDeposit" => valid with { PaymentAmount = hold.DepositRequired - 1 },
            "aboveBalance" => valid with { PaymentAmount = hold.TotalAmount + 1 },
            "online" => valid with { PaymentMethod = PaymentMethod.VNPay },
            "reference" => valid with { TransactionRef = " " },
            "shortKey" => valid with { IdempotencyKey = "1234567" },
            "longKey" => valid with { IdempotencyKey = new string('b', 129) },
            "invalidKey" => valid with { IdempotencyKey = "invalid#key" },
            _ => throw new ArgumentOutOfRangeException(nameof(field))
        };

        var error = await Assert.ThrowsAsync<BadRequestException>(() => confirm.Handle(request, default));

        Assert.Equal(code, error.ErrorCode);
        Assert.Equal(ReservationStatus.PendingPayment, booking.Status);
        Assert.Empty(db.PaymentList);
    }

    [Theory]
    [InlineData(ReservationStatus.Cancelled, "ERR_RESERVATION_CANCELLED")]
    [InlineData(ReservationStatus.CheckedOut, "ERR_RESERVATION_SETTLED")]
    public async Task PublicBooking_CannotPostDepositToClosedBooking(ReservationStatus status, string code)
    {
        var (db, hold, booking, _, confirm, _) = await PendingPublicBookingAsync();
        booking.Status = status;
        var request = new ConfirmGuestBookingCommand(null, hold.ReservationId,
            hold.PropertyId, hold.DepositRequired, PaymentMethod.Cash, "deposit-001");

        var error = await Assert.ThrowsAsync<ConflictException>(() => confirm.Handle(request, default));

        Assert.Equal(code, error.ErrorCode);
        Assert.Equal(status, booking.Status);
        Assert.Empty(db.PaymentList);
    }

    [Theory]
    [InlineData(PaymentMethod.BankTransfer, true)]
    [InlineData(PaymentMethod.Cash, false)]
    public async Task PublicBooking_DepositRetryPreservesOriginalBalance(PaymentMethod method, bool inFull)
    {
        var (db, hold, booking, _, confirm, _) = await PendingPublicBookingAsync();
        var amount = inFull ? hold.TotalAmount : hold.DepositRequired;
        var request = new ConfirmGuestBookingCommand(null, booking.Id, hold.PropertyId,
            amount, method, " [receipt-001] ", "  booking-001  ");

        var result = await confirm.Handle(request, default);

        Assert.Equal(ReservationStatus.Confirmed, booking.Status);
        Assert.Equal(hold.TotalAmount - amount, result.RemainingBalance);
        Assert.Equal(amount, result.PaidAmount);
        Assert.Equal(inFull, result.IsFullyPaid);
        Assert.NotEqual(booking.GuestEmail, result.MaskedGuestEmail);
        var payment = Assert.Single(db.PaymentList);
        Assert.Equal(booking.Id, payment.ReservationId);
        Assert.Equal(PaymentStatus.Completed, payment.Status);
        Assert.StartsWith("[PURPOSE:DEPOSIT][IK:booking-001][BY:", payment.TransactionRef);
        Assert.EndsWith(" (receipt-001)", payment.TransactionRef);

        // The in-memory fixture does not perform EF navigation fixup.
        booking.Payments.Add(payment);
        var replay = await confirm.Handle(request with { IdempotencyKey = "booking-001" }, default);
        Assert.Equal(result.ReservationId, replay.ReservationId);
        Assert.Equal(result.PaidAmount, replay.PaidAmount);
        Assert.Equal(result.RemainingBalance, replay.RemainingBalance);
        Assert.Same(payment, Assert.Single(db.PaymentList));
    }

    [Theory]
    [InlineData("amount")]
    [InlineData("method")]
    [InlineData("reference")]
    [InlineData("purpose")]
    [InlineData("otherBooking")]
    public async Task PublicBooking_DepositKeyCannotBeReusedForAnotherPayment(string field)
    {
        var (db, hold, booking, _, confirm, _) = await PendingPublicBookingAsync();
        var payment = new Payment
        {
            Id = Guid.NewGuid(), TenantId = booking.TenantId, PropertyId = booking.PropertyId,
            ReservationId = field == "otherBooking" ? Guid.NewGuid() : booking.Id,
            Status = PaymentStatus.Completed, Method = PaymentMethod.Cash, Amount = hold.DepositRequired,
            TransactionRef = field == "purpose" ? "[IK:repeat-01] receipt" : "[PURPOSE:DEPOSIT][IK:repeat-01] receipt"
        };
        db.PaymentList.Add(payment);
        if (field != "otherBooking")
        {
            booking.Payments.Add(payment);
            booking.Status = ReservationStatus.CheckedIn;
        }
        var prior = booking.Status;
        var request = new ConfirmGuestBookingCommand(hold.LookupToken, null, hold.PropertyId,
            field == "amount" ? hold.DepositRequired + 1 : hold.DepositRequired,
            field == "method" ? PaymentMethod.BankTransfer : PaymentMethod.Cash,
            field == "reference" ? "other" : "receipt", "repeat-01");

        var error = await Assert.ThrowsAsync<ConflictException>(() => confirm.Handle(request, default));

        Assert.Equal("ERR_IDEMPOTENCY_PAYLOAD_MISMATCH", error.ErrorCode);
        Assert.Equal(prior, booking.Status);
        Assert.Same(payment, Assert.Single(db.PaymentList));
    }

    [Theory]
    [InlineData("token", "ERR_INVALID_TOKEN")]
    [InlineData("reason", "ERR_INVALID_REASON")]
    [InlineData("noDates", "ERR_INVALID_SCHEDULE")]
    [InlineData("incompleteDates", "ERR_INVALID_SCHEDULE")]
    [InlineData("reversed", "ERR_INVALID_SCHEDULE")]
    [InlineData("past", "ERR_INVALID_SCHEDULE")]
    [InlineData("tooFar", "ERR_INVALID_SCHEDULE")]
    [InlineData("tooLong", "ERR_INVALID_SCHEDULE")]
    public async Task PublicBooking_RefusesInvalidRescheduleWithoutChangingStay(string scenario, string code)
    {
        var (db, hold, booking, _, _, move) = await PendingPublicBookingAsync();
        var before = booking.Notes;
        var request = new RescheduleGuestBookingCommand(hold.LookupToken, hold.StartAtUtc, hold.EndAtUtc);
        var changed = scenario switch
        {
            "token" => request with { LookupToken = "  " },
            "reason" => request with { Reason = new string('a', 501) },
            "noDates" => request with { NewStartAtUtc = default, NewEndAtUtc = default },
            "incompleteDates" => request with { NewStartAtUtc = default, NewCheckInDate = hold.CheckInDate },
            "reversed" => request with { NewEndAtUtc = hold.StartAtUtc },
            "past" => request with { NewStartAtUtc = DateTime.UtcNow.AddDays(-1) },
            "tooFar" => request with { NewStartAtUtc = hold.StartAtUtc.AddYears(2), NewEndAtUtc = hold.EndAtUtc.AddYears(2) },
            "tooLong" => request with { NewEndAtUtc = hold.StartAtUtc.AddDays(366) },
            _ => throw new ArgumentOutOfRangeException(nameof(scenario))
        };

        var error = await Assert.ThrowsAsync<BadRequestException>(() => move.Handle(changed, default));

        Assert.Equal(code, error.ErrorCode);
        Assert.Equal(before, booking.Notes);
        Assert.Equal(hold.CheckInDate, booking.CheckInDate);
        Assert.Empty(db.AuditLogList);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task PublicBooking_RescheduleRequiresConsentToLatestPriceAndDiscount(bool changedPrice)
    {
        var (db, hold, booking, _, _, move) = await PendingPublicBookingAsync();
        var prior = booking.Notes;
        var request = new RescheduleGuestBookingCommand(hold.LookupToken, default, default,
            hold.CheckInDate.AddDays(1), hold.CheckOutDate.AddDays(2), PreviewOnly: true);

        var preview = await move.Handle(request, default);

        Assert.Equal(hold.TotalAmount * 2, preview.TotalAmount);
        Assert.Equal(preview.TotalAmount * 0.3m, preview.DepositRequired);
        Assert.Equal(request.NewCheckInDate, preview.CheckInDate);
        Assert.Equal(request.NewCheckOutDate, preview.CheckOutDate);
        Assert.Equal(prior, booking.Notes);

        var accepted = request with
        {
            PreviewOnly = false, ExpectedTotalAmount = preview.TotalAmount,
            ExpectedPromoDiscountAmount = preview.PromoDiscountAmount
        };
        var stale = changedPrice
            ? accepted with { ExpectedTotalAmount = preview.TotalAmount - 1 }
            : accepted with { ExpectedPromoDiscountAmount = preview.PromoDiscountAmount + 1 };
        var error = await Assert.ThrowsAsync<ConflictException>(() => move.Handle(stale, default));
        Assert.Equal("ERR_QUOTE_MISMATCH", error.ErrorCode);
        Assert.Equal(prior, booking.Notes);
        Assert.Equal(hold.TotalAmount, booking.TotalAmount);
        Assert.Empty(db.AuditLogList);

        var saved = await move.Handle(accepted, default);
        Assert.Equal(preview.TotalAmount, saved.TotalAmount);
        Assert.Equal(preview.TotalAmount, booking.TotalAmount);
        Assert.Equal(hold.LookupToken, saved.LookupToken);
        var snapshot = ReservationSnapshotHelper.TryDeserialize(booking.Notes)!;
        Assert.Equal(hold.HoldExpiresAtUtc, snapshot.HoldExpiresAtUtc);
        Assert.Equal(preview.DepositRequired, snapshot.DepositRequired);
        Assert.Equal(preview.StartAtUtc, snapshot.StartAtUtc);
        Assert.Equal(preview.EndAtUtc, snapshot.EndAtUtc);
        Assert.Single(db.AuditLogList);
    }
}
