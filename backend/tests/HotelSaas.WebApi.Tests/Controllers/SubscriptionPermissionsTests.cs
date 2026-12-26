using System.Reflection;
using HotelSaas.WebApi.Authorization;
using HotelSaas.WebApi.Controllers;
using Microsoft.AspNetCore.Authorization;

namespace HotelSaas.WebApi.Tests.Controllers;

public sealed class SubscriptionPermissionsTests
{
    [Theory]
    [InlineData(nameof(SubscriptionsController.GetCurrentSubscription), PermissionAction.Read)]
    [InlineData(nameof(SubscriptionsController.UpgradeSubscription), PermissionAction.Update)]
    [InlineData(nameof(SubscriptionsController.GetSubscriptionVietQr), PermissionAction.Update)]
    [InlineData(nameof(SubscriptionsController.ConfirmPayment), PermissionAction.Update)]
    [InlineData(nameof(SubscriptionsController.VerifyVnpayReturn), PermissionAction.Update)]
    public void BillingActionsRequireDedicatedPermission(string action, int mask)
    {
        var method = typeof(SubscriptionsController).GetMethod(action)!;
        Assert.Null(method.GetCustomAttribute<AllowAnonymousAttribute>());
        var permission = method.GetCustomAttribute<RequirePermissionAttribute>();
        Assert.NotNull(permission);
        Assert.Equal("SUBSCRIPTIONS", permission.FunctionCode);
        Assert.Equal(mask, permission.RequiredAction);
    }

    [Fact]
    public void StaffCanReadFeatureEntitlementsWithoutAccessToInvoices()
    {
        var controller = typeof(SubscriptionsController);
        var method = controller.GetMethod(nameof(SubscriptionsController.GetFeatures))!;
        Assert.NotNull(controller.GetCustomAttribute<AuthorizeAttribute>());
        Assert.Null(method.GetCustomAttribute<AllowAnonymousAttribute>());
        Assert.Null(method.GetCustomAttribute<RequirePermissionAttribute>());
    }

    [Theory]
    [InlineData(nameof(SubscriptionsController.GetAvailablePlans))]
    [InlineData(nameof(SubscriptionsController.VnpayIpn))]
    public void CatalogueAndGatewayIpnDoNotRequireStaffLogin(string action)
    {
        Assert.NotNull(typeof(SubscriptionsController).GetMethod(action)!.GetCustomAttribute<AllowAnonymousAttribute>());
    }
}
