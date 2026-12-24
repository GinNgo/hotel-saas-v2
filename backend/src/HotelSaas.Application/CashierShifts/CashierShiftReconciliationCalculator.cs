using System.Text.RegularExpressions;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.CashierShifts;

/// <summary>
/// Controls how transactions within [OpenedAtUtc, ClosedAtUtc] are attributed to a shift.
/// Option A (<see cref="PropertyWindow"/>): One active shift per property at a time.
/// Option B (<see cref="CashierActorStrict"/>): Multi-cashier concurrent shifts scoped by actor attribution.
/// </summary>
public enum CashierShiftAttributionScope
{
    PropertyWindow = 0,
    CashierActorStrict = 1,
    // Legacy receipts without an actor belong to the sole open drawer, if any.
    CashierOrSoleDrawer = 2
}

/// <summary>
/// Minimal payment/refund projection consumed by the Foundation-independent
/// cashier shift reconciliation calculator. Matches existing <c>Payment</c>
/// columns and D23 <c>REFUND-COMPLETED-*</c> / <c>[BY:{userId}]</c> conventions.
/// </summary>
public sealed record CashierShiftTransactionSample(
    Guid PaymentId,
    Guid TenantId,
    Guid PropertyId,
    decimal Amount,
    PaymentMethod Method,
    PaymentStatus Status,
    string? TransactionRef,
    DateTime? PaidAtUtc,
    Guid? ActorUserId = null,
    bool IsSoleDrawer = false);

/// <summary>
/// Inputs required to reconcile a single cashier shift drawer without requiring
/// the Week 9 <c>CashierShift</c> EF entity yet.
/// </summary>
public sealed record CashierShiftReconciliationInput(
    Guid TenantId,
    Guid PropertyId,
    DateTime OpenedAtUtc,
    DateTime ClosedAtUtc,
    decimal OpeningFloatVnd,
    decimal ActualCountedCashVnd,
    IReadOnlyCollection<CashierShiftTransactionSample> Transactions,
    Guid? CashierUserId = null,
    CashierShiftAttributionScope AttributionScope = CashierShiftAttributionScope.PropertyWindow);

/// <summary>
/// Deterministic financial reconciliation summary for closing a cashier shift.
/// </summary>
public sealed record CashierShiftReconciliationResult(
    decimal OpeningFloatVnd,
    decimal CashRevenueVnd,
    decimal TransferRevenueVnd,
    decimal CardRevenueVnd,
    decimal CashRefundPayoutVnd,
    decimal TransferRefundPayoutVnd,
    decimal RefundPayoutVnd,
    decimal ExpectedCashVnd,
    decimal ActualCountedCashVnd,
    decimal VarianceVnd,
    int CompletedCollectionCount,
    int CompletedRefundCount,
    int ExcludedTransactionCount,
    int DuplicateTransactionCount,
    int UnattributedCashExcludedCount);

/// <summary>
/// Pure, decimal-precision financial calculator for cashier shift drawer reconciliation.
/// Rules:
/// 1. Only transactions belonging to target TenantId &amp; PropertyId with PaidAtUtc in [OpenedAtUtc, ClosedAtUtc] (inclusive) are counted.
/// 2. Duplicate PaymentIds are deduplicated so refunds/payments cannot be double-counted.
/// 3. Pending, Failed, Expired, and uncompleted refund requests (REFUND-REQUEST / APPROVED / REJECTED) are ignored.
/// 4. Bank transfers / VNPay / Card collections NEVER inflate ExpectedCashVnd.
/// 5. Transfer / non-cash refunds NEVER subtract from ExpectedCashVnd.
/// 6. In <see cref="CashierShiftAttributionScope.CashierActorStrict"/> mode, transactions must carry a matching
///    ActorUserId or verified TransactionRef tag (<c>[BY:{guid}]</c> / <c>|PaidBy:{guid}|</c>) — never fabricated.
/// 7. ExpectedCashVnd = OpeningFloatVnd + CashRevenueVnd - CashRefundPayoutVnd; VarianceVnd = ActualCountedCashVnd - ExpectedCashVnd.
/// </summary>
public static partial class CashierShiftReconciliationCalculator
{
    private const string RefundMarker = "REFUND";
    private const string CompletedRefundPrefix = "REFUND-COMPLETED-";

    public static Guid? ExtractActorUserId(string? transactionRef)
    {
        if (string.IsNullOrWhiteSpace(transactionRef))
        {
            return null;
        }

        // Refund notes and bank references can contain free text. Only the
        // payout metadata identifies the cashier, never the approver or note.
        var actor = transactionRef.StartsWith(CompletedRefundPrefix, StringComparison.OrdinalIgnoreCase)
            ? PaidByTagRegex().Match(transactionRef)
            : ByTagRegex().Match(transactionRef);
        if (actor.Success && Guid.TryParse(actor.Groups[1].Value, out var id) && id != Guid.Empty)
        {
            return id;
        }

        return null;
    }

    public static CashierShiftReconciliationResult Reconcile(CashierShiftReconciliationInput input)
    {
        ArgumentNullException.ThrowIfNull(input);

        if (input.TenantId == Guid.Empty)
        {
            throw new ArgumentException("TenantId is required.", nameof(input));
        }

        if (input.PropertyId == Guid.Empty)
        {
            throw new ArgumentException("PropertyId is required.", nameof(input));
        }

        if (input.ClosedAtUtc < input.OpenedAtUtc)
        {
            throw new ArgumentException("ClosedAtUtc cannot be earlier than OpenedAtUtc.", nameof(input));
        }

        if (!CashierShiftValidationRules.IsValidOpeningFloat(input.OpeningFloatVnd))
        {
            throw new ArgumentOutOfRangeException(nameof(input), "OpeningFloatVnd must be a non-negative integral VND amount within allowed bounds.");
        }

        if (!CashierShiftValidationRules.IsValidActualCountedCash(input.ActualCountedCashVnd))
        {
            throw new ArgumentOutOfRangeException(nameof(input), "ActualCountedCashVnd must be a non-negative integral VND amount within allowed bounds.");
        }

        if (input.AttributionScope != CashierShiftAttributionScope.PropertyWindow &&
            (!input.CashierUserId.HasValue || input.CashierUserId.Value == Guid.Empty))
        {
            throw new ArgumentException("CashierUserId is required when AttributionScope is CashierActorStrict.", nameof(input));
        }

        var transactions = input.Transactions ?? Array.Empty<CashierShiftTransactionSample>();
        var seenPaymentIds = new HashSet<Guid>();

        decimal cashRevenue = 0m;
        decimal transferRevenue = 0m;
        decimal cardRevenue = 0m;
        decimal cashRefundPayout = 0m;
        decimal transferRefundPayout = 0m;

        int completedCollections = 0;
        int completedRefunds = 0;
        int excludedCount = 0;
        int duplicateCount = 0;
        int unattributedCashExcluded = 0;

        foreach (var tx in transactions)
        {
            if (tx is null)
            {
                excludedCount++;
                continue;
            }

            if (tx.PaymentId != Guid.Empty && !seenPaymentIds.Add(tx.PaymentId))
            {
                duplicateCount++;
                continue;
            }

            if (tx.TenantId != input.TenantId || tx.PropertyId != input.PropertyId)
            {
                excludedCount++;
                continue;
            }

            if (!tx.PaidAtUtc.HasValue || tx.PaidAtUtc.Value < input.OpenedAtUtc || tx.PaidAtUtc.Value > input.ClosedAtUtc)
            {
                excludedCount++;
                continue;
            }

            if (tx.Amount <= 0m || tx.Amount > CashierShiftValidationRules.MaxCashAmountVnd)
            {
                excludedCount++;
                continue;
            }

            if (input.AttributionScope != CashierShiftAttributionScope.PropertyWindow)
            {
                var resolvedActor = tx.ActorUserId.HasValue && tx.ActorUserId.Value != Guid.Empty
                    ? tx.ActorUserId
                    : ExtractActorUserId(tx.TransactionRef);

                if (!resolvedActor.HasValue &&
                    input.AttributionScope == CashierShiftAttributionScope.CashierOrSoleDrawer &&
                    tx.IsSoleDrawer)
                {
                    resolvedActor = input.CashierUserId;
                }

                if (!resolvedActor.HasValue)
                {
                    excludedCount++;
                    if (tx.Method == PaymentMethod.Cash &&
                        (tx.Status == PaymentStatus.Completed || tx.Status == PaymentStatus.Refunded))
                    {
                        unattributedCashExcluded++;
                    }
                    continue;
                }

                if (resolvedActor.Value != input.CashierUserId!.Value)
                {
                    excludedCount++;
                    continue;
                }
            }

            var isCompletedRefund =
                (tx.Status == PaymentStatus.Completed || tx.Status == PaymentStatus.Refunded) &&
                !string.IsNullOrWhiteSpace(tx.TransactionRef) &&
                tx.TransactionRef.StartsWith(CompletedRefundPrefix, StringComparison.OrdinalIgnoreCase);

            if (isCompletedRefund)
            {
                if (tx.Method == PaymentMethod.Cash)
                {
                    cashRefundPayout += tx.Amount;
                }
                else
                {
                    transferRefundPayout += tx.Amount;
                }

                completedRefunds++;
                continue;
            }

            var isRefundRecord = !string.IsNullOrWhiteSpace(tx.TransactionRef) &&
                                 tx.TransactionRef.Contains(RefundMarker, StringComparison.OrdinalIgnoreCase);

            if (tx.Status != PaymentStatus.Completed || isRefundRecord)
            {
                excludedCount++;
                continue;
            }

            switch (tx.Method)
            {
                case PaymentMethod.Cash:
                    cashRevenue += tx.Amount;
                    break;
                case PaymentMethod.BankTransfer:
                case PaymentMethod.VNPay:
                    transferRevenue += tx.Amount;
                    break;
                case PaymentMethod.CreditCard:
                    cardRevenue += tx.Amount;
                    break;
                default:
                    excludedCount++;
                    continue;
            }

            completedCollections++;
        }

        var totalRefundPayout = cashRefundPayout + transferRefundPayout;
        var expectedCash = input.OpeningFloatVnd + cashRevenue - cashRefundPayout;
        var variance = input.ActualCountedCashVnd - expectedCash;

        return new CashierShiftReconciliationResult(
            OpeningFloatVnd: input.OpeningFloatVnd,
            CashRevenueVnd: cashRevenue,
            TransferRevenueVnd: transferRevenue,
            CardRevenueVnd: cardRevenue,
            CashRefundPayoutVnd: cashRefundPayout,
            TransferRefundPayoutVnd: transferRefundPayout,
            RefundPayoutVnd: totalRefundPayout,
            ExpectedCashVnd: expectedCash,
            ActualCountedCashVnd: input.ActualCountedCashVnd,
            VarianceVnd: variance,
            CompletedCollectionCount: completedCollections,
            CompletedRefundCount: completedRefunds,
            ExcludedTransactionCount: excludedCount,
            DuplicateTransactionCount: duplicateCount,
            UnattributedCashExcludedCount: unattributedCashExcluded);
    }

    [GeneratedRegex(@"^(?:\[PURPOSE:DEPOSIT\])?(?:\[IK:[^\]]+\])?\[BY:([0-9a-fA-F\-]{36})\]", RegexOptions.CultureInvariant)]
    private static partial Regex ByTagRegex();

    [GeneratedRegex(@"^[^|]+(?:\|By:[^|]*)?(?:\|At:[^|]*)?\|PaidBy:([0-9a-fA-F\-]{36})(?:\||$)", RegexOptions.CultureInvariant)]
    private static partial Regex PaidByTagRegex();
}
