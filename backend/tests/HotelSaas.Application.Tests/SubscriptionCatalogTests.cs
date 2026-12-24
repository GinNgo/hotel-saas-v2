using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed class SubscriptionCatalogTests
{
    [Theory]
    [InlineData(SubscriptionTier.Basic, 15, 1, 3, false)]
    [InlineData(SubscriptionTier.Pro, 50, 3, 10, true)]
    [InlineData(SubscriptionTier.Enterprise, 9999, 50, 100, true)]
    public void MissingPlanUsesPublishedLimits(SubscriptionTier tier, int rooms, int properties, int staff, bool advanced)
    {
        var plan = SubscriptionCatalogHelper.ResolvePlanForTier([], tier);
        Assert.Equal((rooms, properties, staff), (plan.MaxRooms, plan.MaxProperties, plan.MaxStaff));
        Assert.Equal(advanced, plan.HasAdvancedReports);
        Assert.False(plan.HasVnPay);
        Assert.Contains(plan.Features, f => f.Contains("bán dịch vụ"));
        Assert.Equal(advanced, plan.Features.Any(f => f.Contains("ADR") && f.Contains("RevPAR")));
        Assert.Equal(advanced, plan.Features.Any(f => f.Contains("tồn kho") && f.Contains("lợi nhuận")));
        Assert.DoesNotContain(plan.Features, feature => feature.Contains("VNPay") || feature.Contains("Không giới hạn"));
        Assert.Equal(advanced, plan.Features.Any(feature => feature.Contains(" AI")));
    }

    [Theory]
    [InlineData("AI gợi ý giá", SubscriptionTier.Basic, false, true)]
    [InlineData("AI gợi ý giá", SubscriptionTier.Pro, false, true)]
    [InlineData("ADR và RevPAR", SubscriptionTier.Basic, false, true)]
    [InlineData("RevPAR", SubscriptionTier.Pro, false, true)]
    [InlineData("Tồn kho", SubscriptionTier.Pro, false, false)]
    [InlineData("Tồn kho", SubscriptionTier.Basic, false, true)]
    [InlineData("VNPay", SubscriptionTier.Enterprise, true, true)]
    [InlineData("Không giới hạn", SubscriptionTier.Enterprise, true, true)]
    [InlineData("Hỗ trợ email", SubscriptionTier.Basic, false, false)]
    public void LegacyCopyMatchesEntitlements(string text, SubscriptionTier tier, bool advanced, bool stale)
    {
        Assert.Equal(stale, SubscriptionCatalogHelper.IsLegacyClaim(text, tier, advanced));
    }
}
