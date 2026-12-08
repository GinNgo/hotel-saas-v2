using HotelSaas.Application.CashierShifts;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests.CashierShifts;

public sealed class CashierShiftReconciliationCalculatorTests
{
    private static readonly Guid TenantA = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly Guid TenantB = Guid.Parse("22222222-2222-2222-2222-222222222222");
    private static readonly Guid PropertyA1 = Guid.Parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1");
    private static readonly Guid PropertyA2 = Guid.Parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2");
    private static readonly Guid CashierA = Guid.Parse("cccccccc-cccc-cccc-cccc-ccccccccccc1");
    private static readonly Guid CashierB = Guid.Parse("cccccccc-cccc-cccc-cccc-ccccccccccc2");
    private static readonly DateTime ShiftStart = new(2026, 12, 5, 1, 0, 0, DateTimeKind.Utc);
    private static readonly DateTime ShiftEnd = new(2026, 12, 5, 9, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void Reconcile_ZeroOpeningFloat_NoTransactions_ReturnsZeroExpectedAndZeroVariance()
    {
        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 0m, 0m, Array.Empty<CashierShiftTransactionSample>()));

        Assert.Equal(0m, result.OpeningFloatVnd);
        Assert.Equal(0m, result.CashRevenueVnd);
        Assert.Equal(0m, result.TransferRevenueVnd);
        Assert.Equal(0m, result.RefundPayoutVnd);
        Assert.Equal(0m, result.ExpectedCashVnd);
        Assert.Equal(0m, result.VarianceVnd);
    }

    [Fact]
    public void Reconcile_ValidOpeningFloat_CashAndTransfer_OnlyCashAffectsExpectedDrawer()
    {
        var txs = new[]
        {
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 1_500_000m, PaymentMethod.Cash, PaymentStatus.Completed, $"[BY:{CashierA}] CASH-001", ShiftStart.AddHours(1)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 3_200_000m, PaymentMethod.BankTransfer, PaymentStatus.Completed, "SEPAY-002", ShiftStart.AddHours(2)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 800_000m, PaymentMethod.VNPay, PaymentStatus.Completed, "VNPAY-003", ShiftStart.AddHours(3)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 1_000_000m, PaymentMethod.CreditCard, PaymentStatus.Completed, "POS-004", ShiftStart.AddHours(4))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 2_000_000m, 3_500_000m, txs));

        Assert.Equal(1_500_000m, result.CashRevenueVnd);
        Assert.Equal(4_000_000m, result.TransferRevenueVnd);
        Assert.Equal(1_000_000m, result.CardRevenueVnd);
        Assert.Equal(3_500_000m, result.ExpectedCashVnd);
        Assert.Equal(0m, result.VarianceVnd);
        Assert.Equal(4, result.CompletedCollectionCount);
    }

    [Fact]
    public void Reconcile_CashRefundDeducted_TransferRefundDoesNotReduceCashDrawer()
    {
        var txs = new[]
        {
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 2_000_000m, PaymentMethod.Cash, PaymentStatus.Completed, "CASH-101", ShiftStart.AddHours(1)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 400_000m, PaymentMethod.Cash, PaymentStatus.Completed, $"REFUND-COMPLETED-RES1|PaidBy:{CashierA}|BankRef:PC-01", ShiftStart.AddHours(2)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 250_000m, PaymentMethod.Cash, PaymentStatus.Completed, $"REFUND-COMPLETED-RES3|PaidBy:{CashierA}|BankRef:PC-02", ShiftStart.AddHours(2.5)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 900_000m, PaymentMethod.BankTransfer, PaymentStatus.Completed, $"REFUND-COMPLETED-RES2|PaidBy:{CashierA}|BankRef:FT-02", ShiftStart.AddHours(3))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 1_000_000m, 2_350_000m, txs));

        Assert.Equal(2_000_000m, result.CashRevenueVnd);
        Assert.Equal(650_000m, result.CashRefundPayoutVnd);
        Assert.Equal(900_000m, result.TransferRefundPayoutVnd);
        Assert.Equal(1_550_000m, result.RefundPayoutVnd);
        Assert.Equal(2_350_000m, result.ExpectedCashVnd);
        Assert.Equal(0m, result.VarianceVnd);
        Assert.Equal(3, result.CompletedRefundCount);
    }

    [Fact]
    public void Reconcile_CashierActorStrict_OverlappingShiftsIsolateByCashierAndDoNotFabricateUnattributed()
    {
        var txs = new[]
        {
            // Cashier A's cash collection via [BY:guid]
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 1_200_000m, PaymentMethod.Cash, PaymentStatus.Completed, $"[IK:key12345][BY:{CashierA}] CASH-A", ShiftStart.AddHours(1)),
            // Cashier B's overlapping shift cash collection -> MUST BE EXCLUDED from Cashier A
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 950_000m, PaymentMethod.Cash, PaymentStatus.Completed, $"[BY:{CashierB}] CASH-B", ShiftStart.AddHours(1.5)),
            // Cashier A's cash refund via |PaidBy:guid|
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 200_000m, PaymentMethod.Cash, PaymentStatus.Completed, $"REFUND-COMPLETED-R1|By:mgr|At:2026|PaidBy:{CashierA}|BankRef:PC1", ShiftStart.AddHours(2)),
            // Cashier B's cash refund -> MUST BE EXCLUDED from Cashier A
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 300_000m, PaymentMethod.Cash, PaymentStatus.Completed, $"REFUND-COMPLETED-R2|PaidBy:{CashierB}|BankRef:PC2", ShiftStart.AddHours(2.5)),
            // Unattributed legacy cash payment (no ActorUserId and no [BY:] tag) -> MUST NOT be fabricated into Cashier A
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 500_000m, PaymentMethod.Cash, PaymentStatus.Completed, "LEGACY-NO-ACTOR", ShiftStart.AddHours(3))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 1_000_000m, 2_000_000m, txs,
            CashierUserId: CashierA,
            AttributionScope: CashierShiftAttributionScope.CashierActorStrict));

        Assert.Equal(1_200_000m, result.CashRevenueVnd);
        Assert.Equal(200_000m, result.CashRefundPayoutVnd);
        Assert.Equal(2_000_000m, result.ExpectedCashVnd);
        Assert.Equal(0m, result.VarianceVnd);
        Assert.Equal(3, result.ExcludedTransactionCount);
        Assert.Equal(1, result.UnattributedCashExcludedCount);
    }

    [Fact]
    public void Reconcile_ExactShiftBoundariesAreInclusive_OneTickOutsideIsExcluded()
    {
        var txs = new[]
        {
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 100_000m, PaymentMethod.Cash, PaymentStatus.Completed, "AT-OPEN", ShiftStart),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 200_000m, PaymentMethod.Cash, PaymentStatus.Completed, "AT-CLOSE", ShiftEnd),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 999_000m, PaymentMethod.Cash, PaymentStatus.Completed, "BEFORE-OPEN-1TICK", ShiftStart.AddTicks(-1)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 888_000m, PaymentMethod.Cash, PaymentStatus.Completed, "AFTER-CLOSE-1TICK", ShiftEnd.AddTicks(1))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 0m, 300_000m, txs));

        Assert.Equal(300_000m, result.CashRevenueVnd);
        Assert.Equal(2, result.CompletedCollectionCount);
        Assert.Equal(2, result.ExcludedTransactionCount);
    }

    [Fact]
    public void Reconcile_IgnoresPendingFailedExpiredUnpaidRefundsAndOutOfBoundAmounts()
    {
        var txs = new[]
        {
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 500_000m, PaymentMethod.Cash, PaymentStatus.Completed, "CASH-OK", ShiftStart.AddMinutes(30)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 700_000m, PaymentMethod.Cash, PaymentStatus.Pending, "CASH-PENDING", ShiftStart.AddMinutes(40)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 800_000m, PaymentMethod.Cash, PaymentStatus.Failed, "CASH-FAILED", ShiftStart.AddMinutes(50)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 600_000m, PaymentMethod.BankTransfer, PaymentStatus.Expired, "QR-EXPIRED", ShiftStart.AddMinutes(55)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 300_000m, PaymentMethod.Cash, PaymentStatus.Pending, "REFUND-REQUEST-RES3|APPROVED", ShiftStart.AddHours(1)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 200_000m, PaymentMethod.Cash, PaymentStatus.Failed, "REFUND-REJECTED-RES4", ShiftStart.AddHours(2)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, -100_000m, PaymentMethod.Cash, PaymentStatus.Completed, "NEGATIVE-TX", ShiftStart.AddHours(2)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, CashierShiftValidationRules.MaxCashAmountVnd + 1m, PaymentMethod.Cash, PaymentStatus.Completed, "OVERFLOW-TX", ShiftStart.AddHours(2))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 1_000_000m, 1_500_000m, txs));

        Assert.Equal(500_000m, result.CashRevenueVnd);
        Assert.Equal(0m, result.RefundPayoutVnd);
        Assert.Equal(1_500_000m, result.ExpectedCashVnd);
        Assert.Equal(1, result.CompletedCollectionCount);
        Assert.Equal(7, result.ExcludedTransactionCount);
    }

    [Theory]
    [InlineData(1_500_000, 0)]
    [InlineData(1_350_000, -150_000)]
    [InlineData(1_620_000, 120_000)]
    public void Reconcile_ComputesZeroNegativeAndPositiveVariance(decimal actualCounted, decimal expectedVariance)
    {
        var txs = new[]
        {
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 500_000m, PaymentMethod.Cash, PaymentStatus.Completed, "CASH-01", ShiftStart.AddHours(1))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 1_000_000m, actualCounted, txs));

        Assert.Equal(1_500_000m, result.ExpectedCashVnd);
        Assert.Equal(expectedVariance, result.VarianceVnd);
    }

    [Fact]
    public void Reconcile_HandlesLargeVndValuesWithoutPrecisionLoss()
    {
        var txs = new[]
        {
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 2_500_000_000m, PaymentMethod.Cash, PaymentStatus.Completed, "BIG-1", ShiftStart.AddHours(1)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 3_750_000_000m, PaymentMethod.BankTransfer, PaymentStatus.Completed, "BIG-2", ShiftStart.AddHours(2)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 250_000_000m, PaymentMethod.Cash, PaymentStatus.Completed, "REFUND-COMPLETED-BIG3", ShiftStart.AddHours(3))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 1_000_000_000m, 3_250_000_000m, txs));

        Assert.Equal(3_250_000_000m, result.ExpectedCashVnd);
        Assert.Equal(3_750_000_000m, result.TransferRevenueVnd);
        Assert.Equal(0m, result.VarianceVnd);
    }

    [Fact]
    public void Reconcile_DeduplicatesRepeatedPaymentAndRefundIds()
    {
        var paymentId = Guid.NewGuid();
        var refundId = Guid.NewGuid();
        var txs = new[]
        {
            new CashierShiftTransactionSample(paymentId, TenantA, PropertyA1, 1_000_000m, PaymentMethod.Cash, PaymentStatus.Completed, "CASH-DUP", ShiftStart.AddHours(1)),
            new CashierShiftTransactionSample(paymentId, TenantA, PropertyA1, 1_000_000m, PaymentMethod.Cash, PaymentStatus.Completed, "CASH-DUP", ShiftStart.AddHours(1)),
            new CashierShiftTransactionSample(refundId, TenantA, PropertyA1, 200_000m, PaymentMethod.Cash, PaymentStatus.Completed, "REFUND-COMPLETED-DUP", ShiftStart.AddHours(2)),
            new CashierShiftTransactionSample(refundId, TenantA, PropertyA1, 200_000m, PaymentMethod.Cash, PaymentStatus.Completed, "REFUND-COMPLETED-DUP", ShiftStart.AddHours(2))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 500_000m, 1_300_000m, txs));

        Assert.Equal(1_000_000m, result.CashRevenueVnd);
        Assert.Equal(200_000m, result.CashRefundPayoutVnd);
        Assert.Equal(1_300_000m, result.ExpectedCashVnd);
        Assert.Equal(2, result.DuplicateTransactionCount);
    }

    [Fact]
    public void Reconcile_ExcludesOutOfShiftWindowAndCrossTenantOrCrossPropertyTransactions()
    {
        var txs = new[]
        {
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 500_000m, PaymentMethod.Cash, PaymentStatus.Completed, "IN-WINDOW", ShiftStart.AddHours(2)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 900_000m, PaymentMethod.Cash, PaymentStatus.Completed, "BEFORE-SHIFT", ShiftStart.AddMinutes(-1)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 900_000m, PaymentMethod.Cash, PaymentStatus.Completed, "AFTER-SHIFT", ShiftEnd.AddMinutes(1)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA1, 900_000m, PaymentMethod.Cash, PaymentStatus.Completed, "NULL-PAID-AT", null),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantB, PropertyA1, 900_000m, PaymentMethod.Cash, PaymentStatus.Completed, "OTHER-TENANT", ShiftStart.AddHours(2)),
            new CashierShiftTransactionSample(Guid.NewGuid(), TenantA, PropertyA2, 900_000m, PaymentMethod.Cash, PaymentStatus.Completed, "OTHER-PROPERTY", ShiftStart.AddHours(2))
        };

        var result = CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 0m, 500_000m, txs));

        Assert.Equal(500_000m, result.CashRevenueVnd);
        Assert.Equal(500_000m, result.ExpectedCashVnd);
        Assert.Equal(5, result.ExcludedTransactionCount);
    }

    [Fact]
    public void Reconcile_RejectsNegativeOverflowFractionalAmountsAndMissingStrictActor()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, -100m, 0m, Array.Empty<CashierShiftTransactionSample>())));

        Assert.Throws<ArgumentOutOfRangeException>(() => CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 100.5m, 0m, Array.Empty<CashierShiftTransactionSample>())));

        Assert.Throws<ArgumentOutOfRangeException>(() => CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 0m, CashierShiftValidationRules.MaxCashAmountVnd + 1m, Array.Empty<CashierShiftTransactionSample>())));

        Assert.Throws<ArgumentException>(() => CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftEnd, ShiftStart, 0m, 0m, Array.Empty<CashierShiftTransactionSample>())));

        Assert.Throws<ArgumentException>(() => CashierShiftReconciliationCalculator.Reconcile(new CashierShiftReconciliationInput(
            TenantA, PropertyA1, ShiftStart, ShiftEnd, 0m, 0m, Array.Empty<CashierShiftTransactionSample>(),
            CashierUserId: null,
            AttributionScope: CashierShiftAttributionScope.CashierActorStrict)));
    }

    [Fact]
    public void ValidationRules_ValidateBoundsAndIntegralVndAmounts()
    {
        Assert.True(CashierShiftValidationRules.IsValidOpeningFloat(0m));
        Assert.True(CashierShiftValidationRules.IsValidOpeningFloat(5_000_000m));
        Assert.False(CashierShiftValidationRules.IsValidOpeningFloat(-1m));
        Assert.False(CashierShiftValidationRules.IsValidOpeningFloat(100.5m));
        Assert.False(CashierShiftValidationRules.IsValidOpeningFloat(CashierShiftValidationRules.MaxCashAmountVnd + 1m));
        Assert.True(CashierShiftValidationRules.IsValidActualCountedCash(2_000_000m));
        Assert.True(CashierShiftValidationRules.IsValidHandoverNotes(new string('a', 1000)));
        Assert.False(CashierShiftValidationRules.IsValidHandoverNotes(new string('a', 1001)));
    }
}
