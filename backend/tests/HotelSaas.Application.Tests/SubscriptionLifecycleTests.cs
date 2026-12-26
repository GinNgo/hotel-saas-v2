using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Subscriptions.Commands.ConfirmSubscriptionPayment;
using HotelSaas.Application.Subscriptions.Commands.InitiateSubscriptionUpgrade;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Application.Subscriptions.Queries.GetCurrentSubscription;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class PlatformAndGovernanceWave3Tests
{
    private static (TestHarness Harness, Subscription Subscription) BillingContext(
        SubscriptionTier tier, DateTime end, SubscriptionStatus status = SubscriptionStatus.Active)
    {
        var h = new TestHarness();
        var tenant = Guid.NewGuid();
        h.TenantService.TenantId = tenant;
        h.CurrentUser.SetUser(Guid.NewGuid(), "owner@example.test", GlobalUserRole.TenantStaff);
        h.CurrentUser.SetMembershipContext(tenant, TenantStatus.Active, null, null, StaffRole.Owner, Guid.NewGuid(), true);
        var subscription = new Subscription
        {
            Id = Guid.NewGuid(), TenantId = tenant, Tier = tier,
            Status = status, BillingCycle = BillingCycle.Monthly, PricePerCycle = 299000m,
            CurrentPeriodStartUtc = end.AddMonths(-1), CurrentPeriodEndUtc = end, CreatedAtUtc = DateTime.UtcNow
        };
        h.Db.SubscriptionList.Add(subscription);
        return (h, subscription);
    }

    private static InitiateSubscriptionUpgradeCommand BillingRequest(SubscriptionTier target)
        => new(TargetTier: (int)target, BillingCycle: BillingCycle.Monthly, ClientIp: "127.0.0.1");

    [Fact]
    public async Task SubscriptionLifecycle_RetryReusesInvoice_RenewalExtendsOnce()
    {
        var end = DateTime.UtcNow.AddDays(3);
        var (h, subscription) = BillingContext(SubscriptionTier.Basic, end);
        var start = subscription.CurrentPeriodStartUtc;
        var request = BillingRequest(SubscriptionTier.Basic);
        var invoice = await h.Mediator.Send(request);
        var retry = await h.Mediator.Send(request);
        Assert.Equal(invoice.PaymentId, retry.PaymentId);
        Assert.Single(h.Db.SubscriptionPaymentList);
        Assert.Equal(end, subscription.CurrentPeriodEndUtc);
        h.CurrentUser.SetUser(Guid.NewGuid(), "admin@example.test", GlobalUserRole.SuperAdmin);
        var confirm = new ConfirmSubscriptionPaymentCommand(PaymentId: invoice.PaymentId);
        await h.Mediator.Send(confirm);
        await h.Mediator.Send(confirm);
        Assert.Equal(start, subscription.CurrentPeriodStartUtc);
        Assert.Equal(end.AddMonths(1), subscription.CurrentPeriodEndUtc);
        Assert.Equal(PaymentStatus.Completed, h.Db.SubscriptionPaymentList.Single().Status);
    }

    [Theory]
    [InlineData("property")]
    [InlineData("room")]
    [InlineData("staff")]
    public async Task SubscriptionLifecycle_ChecksWholeChainOnDowngradeAndRechecksOnPayment(string dimension)
    {
        var (h, sub) = BillingContext(SubscriptionTier.Pro, DateTime.UtcNow.AddDays(-1));
        var change = BillingRequest(SubscriptionTier.Basic);
        var invoice = await h.Mediator.Send(change);
        if (dimension == "property")
            for (var i = 0; i < 2; i++)
                h.Db.PropertyList.Add(new Property { Id = Guid.NewGuid(), TenantId = sub.TenantId, IsPublished = false });
        if (dimension == "room")
            for (var i = 0; i < 16; i++)
                h.Db.RoomList.Add(new Room { Id = Guid.NewGuid(), TenantId = sub.TenantId, IsActive = true });
        if (dimension == "staff")
            for (var i = 0; i < 4; i++)
                h.Db.TenantStaffList.Add(new TenantStaff { Id = Guid.NewGuid(), TenantId = sub.TenantId, UserId = Guid.NewGuid(), IsActive = true });

        await Assert.ThrowsAsync<ConflictException>(() => h.Mediator.Send(change));
        h.CurrentUser.SetUser(Guid.NewGuid(), "admin@example.test", GlobalUserRole.SuperAdmin);
        await Assert.ThrowsAsync<ConflictException>(() =>
            h.Mediator.Send(new ConfirmSubscriptionPaymentCommand(PaymentId: invoice.PaymentId)));
        Assert.Equal(SubscriptionTier.Pro, sub.Tier);
        Assert.Equal(PaymentStatus.Pending, h.Db.SubscriptionPaymentList.Single().Status);
    }

    [Fact]
    public async Task SubscriptionLifecycle_BranchWarningAndDistinctStaffUseTenantScope()
    {
        var (h, sub) = BillingContext(SubscriptionTier.Basic, DateTime.UtcNow.AddDays(2));
        var user = Guid.NewGuid();
        for (var i = 0; i < 2; i++)
            h.Db.TenantStaffList.Add(new TenantStaff { Id = Guid.NewGuid(), TenantId = sub.TenantId, UserId = user, PropertyId = Guid.NewGuid(), IsActive = true });
        h.Db.PropertyList.Add(new Property { Id = Guid.NewGuid(), TenantId = sub.TenantId });
        h.Db.PropertyList.Add(new Property { Id = Guid.NewGuid(), TenantId = Guid.NewGuid() });
        var current = await h.Mediator.Send(new GetCurrentSubscriptionQuery());
        Assert.True(current.IsExpiringSoon);
        Assert.True(current.IsNearQuota);
        Assert.False(current.IsOverQuota);
        Assert.Equal(1, current.CurrentStaffCount);
        Assert.Equal(1, current.CurrentPropertyCount);
        h.Db.PropertyList.Add(new Property { Id = Guid.NewGuid(), TenantId = sub.TenantId });
        Assert.True((await h.Mediator.Send(new GetCurrentSubscriptionQuery())).IsOverQuota);
    }

    [Theory]
    [InlineData(SubscriptionStatus.Active, -1, true, false)]
    [InlineData(SubscriptionStatus.Trial, -7, false, true)]
    [InlineData(SubscriptionStatus.PastDue, -8, false, true)]
    [InlineData(SubscriptionStatus.Cancelled, 10, false, true)]
    [InlineData(SubscriptionStatus.Suspended, 10, false, true)]
    [InlineData(SubscriptionStatus.Active, 10, false, false)]
    public async Task SubscriptionLifecycle_GraceAndBlocksMatchMostRecentEntitlement(
        SubscriptionStatus status, int days, bool grace, bool blocked)
    {
        var now = DateTime.UtcNow;
        var end = now.AddDays(days);
        var (h, sub) = BillingContext(SubscriptionTier.Pro, end, status);
        if (status == SubscriptionStatus.Trial)
        {
            sub.TrialEndsAtUtc = end;
            sub.CurrentPeriodEndUtc = now.AddMonths(1);
        }
        h.Db.SubscriptionList.Add(new Subscription
        {
            Id = Guid.NewGuid(), TenantId = sub.TenantId, CreatedAtUtc = now.AddMonths(-3),
            Status = SubscriptionStatus.Cancelled, CurrentPeriodEndUtc = now.AddMonths(-2)
        });
        var current = await h.Mediator.Send(new GetCurrentSubscriptionQuery());
        Assert.Equal(grace, current.IsInGracePeriod);
        Assert.Equal(blocked, current.IsBlocked);
        var denied = SubscriptionCatalogHelper.BlockedTenantIds(h.Db, now).ToList();
        Assert.Equal(blocked, denied.Contains(sub.TenantId));
        Assert.DoesNotContain(Guid.NewGuid(), denied);
    }
}
