using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Subscriptions.Commands.ConfirmSubscriptionPayment;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Application.Subscriptions.Queries.GetCurrentSubscription;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;

namespace HotelSaas.Application.Tests;

public sealed partial class PlatformAndGovernanceWave3Tests
{
    [Fact]
    public async Task Subscription_LegacyTenantRetainsConfiguredQuotaUntilPayment()
    {
        var (h, sub) = BillingContext(SubscriptionTier.Basic, DateTime.UtcNow);
        h.Db.SubscriptionList.Clear();
        h.Db.TenantList.Add(new Tenant { Id = sub.TenantId, SubscriptionTier = SubscriptionTier.Enterprise });
        h.Db.SubscriptionPlanList.Add(new SubscriptionPlan
        {
            Code = "ENT", Name = "Chain", IsActive = true, MonthlyPrice = 800000m,
            MaxRooms = 31, MaxProperties = 2, MaxStaff = 4
        });
        var current = await h.Mediator.Send(new GetCurrentSubscriptionQuery());
        Assert.Equal((int)SubscriptionTier.Enterprise, current.Tier);
        Assert.Equal((31, 2, 4), (current.MaxRoomsAllowed, current.MaxPropertiesAllowed, current.MaxStaffAllowed));
        Assert.Empty(h.Db.SubscriptionList);

        var invoice = await h.Mediator.Send(BillingRequest(SubscriptionTier.Enterprise));
        var guard = new SubscriptionQuotaGuard(h.Db);
        h.Db.PropertyList.Add(new Property { Id = Guid.NewGuid(), TenantId = Guid.NewGuid() });
        h.Db.PropertyList.Add(new Property { Id = Guid.NewGuid(), TenantId = sub.TenantId });
        await guard.EnsureCanCreatePropertyAsync(sub.TenantId);
        h.Db.PropertyList.Add(new Property { Id = Guid.NewGuid(), TenantId = sub.TenantId });
        var error = await Assert.ThrowsAsync<ForbiddenException>(() => guard.EnsureCanCreatePropertyAsync(sub.TenantId));
        Assert.Equal("ERR_QUOTA_EXCEEDED", error.ErrorCode);
        h.CurrentUser.SetUser(Guid.NewGuid(), "admin@example.test", GlobalUserRole.SuperAdmin);
        var result = await h.Mediator.Send(new ConfirmSubscriptionPaymentCommand(PaymentId: invoice.PaymentId));
        Assert.Equal(result.CurrentPeriodStartUtc.AddMonths(1), result.CurrentPeriodEndUtc);
    }

    [Fact]
    public async Task Subscription_ExpiredProCannotRegainLegacyEnterpriseAccess()
    {
        var (h, sub) = BillingContext(SubscriptionTier.Pro, DateTime.UtcNow.AddDays(-8));
        h.Db.TenantList.Add(new Tenant { Id = sub.TenantId, SubscriptionTier = SubscriptionTier.Enterprise });
        var current = await h.Mediator.Send(new GetCurrentSubscriptionQuery());
        Assert.True(current.IsBlocked);
        Assert.Equal("PastDue", current.Status);
        var plan = await SubscriptionCatalogHelper.GetTenantPlanAsync(h.Db, sub.TenantId, default);
        Assert.False(plan.HasAdvancedReports);
        var error = await Assert.ThrowsAsync<ForbiddenException>(() =>
            new SubscriptionQuotaGuard(h.Db).EnsureCanCreateRoomAsync(sub.TenantId));
        Assert.Equal("ERR_SUBSCRIPTION_BLOCKED", error.ErrorCode);

        var invoice = await h.Mediator.Send(BillingRequest(SubscriptionTier.Pro));
        var before = DateTime.UtcNow;
        h.CurrentUser.SetUser(Guid.NewGuid(), "admin@example.test", GlobalUserRole.SuperAdmin);
        var result = await h.Mediator.Send(new ConfirmSubscriptionPaymentCommand(PaymentId: invoice.PaymentId));
        Assert.InRange(result.CurrentPeriodStartUtc, before, DateTime.UtcNow);
        Assert.Equal(result.CurrentPeriodStartUtc.AddMonths(1), result.CurrentPeriodEndUtc);
        Assert.False((await h.Mediator.Send(new GetCurrentSubscriptionQuery())).IsBlocked);
    }

    [Fact]
    public async Task Subscription_CustomDisplayOrderDoesNotGrantStarterAdditionalRooms()
    {
        var (h, _) = BillingContext(SubscriptionTier.Basic, DateTime.UtcNow.AddDays(2));
        h.Db.SubscriptionPlanList.Add(new SubscriptionPlan { Code = "CUSTOM", SortOrder = 1, MaxRooms = 500 });
        Assert.Equal(15, (await h.Mediator.Send(new GetCurrentSubscriptionQuery())).MaxRoomsAllowed);
    }

    [Theory]
    [InlineData(PaymentStatus.Expired)]
    [InlineData(PaymentStatus.Refunded)]
    [InlineData(PaymentStatus.Failed)]
    public async Task Subscription_VnpayReplayCannotChangeTerminalState(PaymentStatus status)
    {
        var end = DateTime.UtcNow.AddDays(4);
        var (h, sub) = BillingContext(SubscriptionTier.Basic, end);
        var invoice = await h.Mediator.Send(BillingRequest(SubscriptionTier.Basic));
        var payment = Assert.Single(h.Db.SubscriptionPaymentList);
        payment.Status = status;
        foreach (var response in new[] { "24", "00" })
        {
            var parameters = new Dictionary<string, string>
            {
                ["vnp_Amount"] = ((long)(invoice.Amount * 100m)).ToString(),
                ["vnp_ResponseCode"] = response,
                ["vnp_TransactionNo"] = "14009988",
                ["vnp_TransactionStatus"] = response,
                ["vnp_TxnRef"] = invoice.TransactionRef
            };
            parameters["vnp_SecureHash"] = SignVnpayParams(parameters, TestHarness.TestVnpHashSecret);
            var ipn = await h.Mediator.Send(new ProcessSubscriptionVnpayIpnCommand(parameters));
            Assert.Equal("02", ipn.RspCode);
            Assert.Equal(status, payment.Status);
            Assert.Equal(end, sub.CurrentPeriodEndUtc);
        }
    }
}
