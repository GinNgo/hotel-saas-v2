using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Contracts.Commands.UpdateAdminContractStatus;
using HotelSaas.Application.Contracts.Queries.GetAdminContractById;
using HotelSaas.Application.Contracts.Queries.GetAdminContracts;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class PlatformAndGovernanceWave3Tests
{
    [Fact]
    public async Task ContractDraft_RequiresActiveCatalogPlanAndUsesItsName()
    {
        var h = new TestHarness();
        var tenantId = Guid.NewGuid();
        h.Db.TenantList.Add(new Tenant { Id = tenantId });
        var create = NewContract(tenantId) with { PlanName = "Untrusted", ContractNumber = null };
        await Assert.ThrowsAsync<BadRequestException>(() => h.Mediator.Send(create));
        var plan = new SubscriptionPlan { Code = "PRO", Name = "Pro", IsActive = false };
        h.Db.SubscriptionPlanList.Add(plan);
        await Assert.ThrowsAsync<BadRequestException>(() => h.Mediator.Send(create));
        Assert.Empty(h.Db.TenantContractList);

        plan.IsActive = true;
        var draft = await h.Mediator.Send(create);
        Assert.Equal("Pro", draft.PlanName);
        Assert.Equal("Draft", draft.Status);
        Assert.Null(draft.DigitalSignatureHash);
        Assert.Null(draft.SignedAtUtc);
        await Assert.ThrowsAsync<ConflictException>(() => h.Mediator.Send(create));
        Assert.Single(h.Db.TenantContractList);

        var otherId = Guid.NewGuid();
        h.Db.TenantList.Add(new Tenant { Id = otherId });
        var other = await h.Mediator.Send(create with { TenantId = otherId });
        Assert.Equal(otherId, other.TenantId);
    }

    [Fact]
    public async Task ContractStatus_RechecksPlanPreservesUnsignedStateAndBlocksReactivation()
    {
        var h = new TestHarness();
        var tenantId = Guid.NewGuid();
        h.Db.TenantList.Add(new Tenant { Id = tenantId });
        await h.Mediator.Send(NewPlan());
        var draft = await h.Mediator.Send(NewContract(tenantId));
        var activate = new UpdateAdminContractStatusCommand(draft.Id, "Active");
        var plan = Assert.Single(h.Db.SubscriptionPlanList);
        plan.IsActive = false;
        await Assert.ThrowsAsync<BadRequestException>(() => h.Mediator.Send(activate));
        Assert.Equal(TenantContractStatus.Draft, Assert.Single(h.Db.TenantContractList).Status);
        plan.IsActive = true;
        var active = await h.Mediator.Send(activate);
        Assert.Null(active.SignedAtUtc);
        Assert.False(active.HasDigitalSignature);
        Assert.Empty(h.Db.SubscriptionList);
        await h.Mediator.Send(activate with { Status = "Terminated" });
        await Assert.ThrowsAsync<BadRequestException>(() => h.Mediator.Send(activate));
    }

    [Fact]
    public async Task ContractAccess_RejectsConflictingVerifiedTenant()
    {
        var h = new TestHarness();
        var tenantId = Guid.NewGuid();
        h.Db.TenantList.Add(new Tenant { Id = tenantId });
        await h.Mediator.Send(NewPlan());
        var draft = await h.Mediator.Send(NewContract(tenantId));
        h.CurrentUser.TenantId = Guid.NewGuid();
        Assert.Empty(await h.Mediator.Send(new GetAdminContractsQuery(TenantId: tenantId)));
        Assert.Empty(await h.Mediator.Send(new GetAdminContractPreviewQuery()));
        await Assert.ThrowsAsync<NotFoundException>(() => h.Mediator.Send(new GetAdminContractByIdQuery(draft.Id)));
        await Assert.ThrowsAsync<ForbiddenException>(() => h.Mediator.Send(NewContract(tenantId)));
        await Assert.ThrowsAsync<ForbiddenException>(() => h.Mediator.Send(new UpdateAdminContractStatusCommand(draft.Id, "Active")));
        Assert.Equal(TenantContractStatus.Draft, Assert.Single(h.Db.TenantContractList).Status);
    }
}
