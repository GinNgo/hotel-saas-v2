namespace HotelSaas.Domain.Enums;

/// <summary>
/// Represents the billing cycle frequency for a subscription.
/// </summary>
public enum BillingCycle
{
    /// <summary>
    /// Billed every month.
    /// </summary>
    Monthly = 0,

    /// <summary>
    /// Billed every year.
    /// </summary>
    Annual = 1,
    Quarterly = 2,
    SemiAnnual = 3,
    Biennial = 4,
    Triennial = 5
}

public static class BillingCycleExtensions
{
    public static int Months(this BillingCycle cycle) => cycle switch
    {
        BillingCycle.Monthly => 1,
        BillingCycle.Quarterly => 3,
        BillingCycle.SemiAnnual => 6,
        BillingCycle.Annual => 12,
        BillingCycle.Biennial => 24,
        BillingCycle.Triennial => 36,
        _ => throw new System.ArgumentOutOfRangeException(nameof(cycle), cycle, "Chu kỳ thanh toán không hợp lệ.")
    };
}
