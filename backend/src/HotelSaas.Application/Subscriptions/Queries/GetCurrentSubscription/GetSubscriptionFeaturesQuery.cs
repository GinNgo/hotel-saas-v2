using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Domain.Enums;
using MediatR;

namespace HotelSaas.Application.Subscriptions.Queries.GetCurrentSubscription;

public sealed record SubscriptionFeatures(bool HasAdvancedReports, bool HasInventory);

public sealed record GetSubscriptionFeaturesQuery : IRequest<SubscriptionFeatures>;

public sealed class GetSubscriptionFeaturesQueryHandler(
    IApplicationDbContext context, ICurrentTenantService tenant)
    : IRequestHandler<GetSubscriptionFeaturesQuery, SubscriptionFeatures>
{
    public async Task<SubscriptionFeatures> Handle(GetSubscriptionFeaturesQuery request, CancellationToken cancellationToken)
    {
        if (tenant.TenantId is not Guid tenantId || tenantId == Guid.Empty)
        {
            throw new ForbiddenException("ERR_TENANT_REQUIRED", "Vui lòng chọn doanh nghiệp.");
        }

        var plan = await SubscriptionCatalogHelper.GetTenantPlanAsync(context, tenantId, cancellationToken);
        return new SubscriptionFeatures(plan.HasAdvancedReports, plan.Tier is (int)SubscriptionTier.Pro or (int)SubscriptionTier.Enterprise);
    }
}
