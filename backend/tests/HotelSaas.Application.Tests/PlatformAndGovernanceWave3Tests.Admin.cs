using HotelSaas.Application.Banners.Commands.CreateBanner;
using HotelSaas.Application.Banners.Commands.DeleteBanner;
using HotelSaas.Application.Banners.Commands.UpdateBanner;
using HotelSaas.Application.Banners.Queries.GetActiveBanners;
using HotelSaas.Application.Banners.Queries.GetAllBanners;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Contracts.Commands.CreateAdminContract;
using HotelSaas.Application.Contracts.Commands.UpdateAdminContractStatus;
using HotelSaas.Application.Contracts.Queries.GetAdminContractById;
using HotelSaas.Application.Contracts.Queries.GetAdminContracts;
using HotelSaas.Application.Platform.Commands.ToggleTenantStatus;
using HotelSaas.Application.Platform.Plans;
using HotelSaas.Application.Platform.Queries.GetPlatformTenants;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Tests;

public sealed partial class PlatformAndGovernanceWave3Tests
{
    private static CreateAdminContractCommand NewContract(Guid tenantId) =>
        new(tenantId, " hd-001 ", "pro", "Pro", "Standard", "Nguyễn An", "an@example.com", null,
            new DateOnly(2026, 1, 1), new DateOnly(2027, 1, 1), "Annual", 1500000m, null, "Bản gốc");

    private static CreateAdminPlanCommand NewPlan() =>
        new(" pro ", "Pro", null, 150000m, 1500000m, 20, 2, 5,
            false, true, true, false, 1, ["Báo cáo"], QuarterlyDiscountPercent: 3.5m);

    [Theory]
    [InlineData(false, true, GlobalUserRole.SuperAdmin)]
    [InlineData(true, false, GlobalUserRole.SuperAdmin)]
    [InlineData(true, true, GlobalUserRole.TenantStaff)]
    [InlineData(true, true, GlobalUserRole.Customer)]
    public async Task AdminCatalogs_RequireVerifiedSuperAdminBeforeLookupOrMutation(
        bool authenticated, bool hasUserId, GlobalUserRole role)
    {
        var h = new TestHarness();
        h.CurrentUser.IsAuthenticated = authenticated;
        h.CurrentUser.GlobalRole = role;
        if (!hasUserId) h.CurrentUser.UserId = Guid.Empty;

        var id = Guid.NewGuid();
        h.Db.TenantList.Add(new Tenant { Id = id });
        object[] requests =
        [
            new GetAllBannersQuery(),
            new CreateBannerCommand("Mới", "/img.png", null, null, null, null),
            new UpdateBannerCommand(id, "Sửa", "/img.png", null, null, null, null, true),
            new DeleteBannerCommand(id),
            new GetAdminPlansQuery(),
            new GetAdminPlanByIdQuery(id),
            NewPlan(),
            new UpdateAdminPlanCommand(id, "PRO", "Pro", null, 10, 100, 5, 1, 3, false, false, true, false, 1, null),
            new ToggleAdminPlanActiveCommand(id),
            new GetAdminContractsQuery(),
            new GetAdminContractPreviewQuery(),
            new GetAdminContractByIdQuery(id),
            NewContract(id),
            new UpdateAdminContractStatusCommand(id, "Active"),
            new GetPlatformTenantsQuery(),
            new ToggleTenantStatusCommand(id, TenantStatus.Suspended)
        ];
        foreach (var request in requests)
        {
            await Assert.ThrowsAsync<ForbiddenException>(() => h.Mediator.Send(request));
        }

        Assert.Empty(h.Db.SystemBannerList);
        Assert.Empty(h.Db.SubscriptionPlanList);
        Assert.Empty(h.Db.TenantContractList);
        Assert.Equal(TenantStatus.Active, Assert.Single(h.Db.TenantList).Status);
        Assert.Empty(h.Db.AuditLogList);
    }

    [Fact]
    public async Task AdminBanners_ValidateUpdatesAndRemoveDeletedBannerFromPublicFeed()
    {
        var h = new TestHarness();
        var banner = await h.Mediator.Send(new CreateBannerCommand(
            "Thông báo", "/img.png", null, null, null, null));
        var update = new UpdateBannerCommand(banner.Id, "Đã sửa", "/new.png", null, " pro ", null, null, true);

        await Assert.ThrowsAsync<ValidationException>(() =>
            h.Mediator.Send(update with { TargetPlanCode = new string('A', 51) }));
        Assert.Equal("Thông báo", Assert.Single(await h.Mediator.Send(new GetAllBannersQuery())).Title);

        await h.Mediator.Send(update);
        Assert.Empty(await h.Mediator.Send(new GetActiveBannersQuery()));
        Assert.Equal("Đã sửa", Assert.Single(await h.Mediator.Send(new GetActiveBannersQuery("PRO"))).Title);
        await h.Mediator.Send(new DeleteBannerCommand(banner.Id));
        await Assert.ThrowsAsync<NotFoundException>(() => h.Mediator.Send(new DeleteBannerCommand(banner.Id)));
        await Assert.ThrowsAsync<NotFoundException>(() => h.Mediator.Send(update));
        Assert.Empty(await h.Mediator.Send(new GetAllBannersQuery()));

        h.CurrentUser.IsAuthenticated = false;
        Assert.Empty(await h.Mediator.Send(new GetActiveBannersQuery("PRO")));
    }

    [Fact]
    public async Task AdminPlans_EditPreservesDiscountAndCodeAndToggleIsReversible()
    {
        var h = new TestHarness();
        var plan = await h.Mediator.Send(NewPlan());
        var edit = new UpdateAdminPlanCommand(plan.Id, "PRO", "Pro Plus", null, 200000, 2000000,
            30, 3, 8, true, true, true, false, 2, [" Báo cáo ", " "]);
        await Assert.ThrowsAsync<ValidationException>(() => h.Mediator.Send(edit with { MaxRooms = 0 }));
        await Assert.ThrowsAsync<ValidationException>(() => h.Mediator.Send(edit with { QuarterlyDiscountPercent = 100m }));
        Assert.Equal("Pro", (await h.Mediator.Send(new GetAdminPlanByIdQuery(plan.Id))).Name);

        await h.Mediator.Send(edit);
        var saved = await h.Mediator.Send(new GetAdminPlanByIdQuery(plan.Id));
        Assert.Equal("PRO", saved.Code);
        Assert.Equal("Pro Plus", saved.Name);
        Assert.Equal(30, saved.MaxRooms);
        Assert.Equal(3.5m, saved.QuarterlyDiscountPercent);
        Assert.Equal("Báo cáo", Assert.Single(saved.Features));
        Assert.False((await h.Mediator.Send(new ToggleAdminPlanActiveCommand(plan.Id))).IsActive);
        Assert.True((await h.Mediator.Send(new ToggleAdminPlanActiveCommand(plan.Id))).IsActive);
        await Assert.ThrowsAsync<NotFoundException>(() => h.Mediator.Send(edit with { Id = Guid.NewGuid() }));
    }

    [Fact]
    public async Task AdminContracts_RejectInvalidDatesMissingTenantAndDuplicateNumber()
    {
        var h = new TestHarness();
        var create = NewContract(Guid.NewGuid());
        await Assert.ThrowsAsync<BadRequestException>(() => h.Mediator.Send(create));
        h.Db.TenantList.Add(new Tenant { Id = create.TenantId });
        await Assert.ThrowsAsync<ValidationException>(() => h.Mediator.Send(create with { StartDate = default }));
        await Assert.ThrowsAsync<ValidationException>(() => h.Mediator.Send(create with { EndDate = create.StartDate }));
        await Assert.ThrowsAsync<ValidationException>(() => h.Mediator.Send(create with { EndDate = create.StartDate.AddDays(-1) }));
        Assert.Empty(h.Db.TenantContractList);

        await h.Mediator.Send(NewPlan());
        var created = await h.Mediator.Send(create);
        Assert.Equal("HD-001", created.ContractNumber);
        await Assert.ThrowsAsync<ConflictException>(() => h.Mediator.Send(create with { ContractNumber = "HD-001" }));
        Assert.Single(h.Db.TenantContractList);
    }

    [Fact]
    public async Task AdminContracts_RejectCombinedStatusAndPreserveSignatureWhenTerminating()
    {
        var h = new TestHarness();
        var tenantId = Guid.NewGuid();
        h.Db.TenantList.Add(new Tenant { Id = tenantId });
        await h.Mediator.Send(NewPlan());
        var created = await h.Mediator.Send(NewContract(tenantId));
        Assert.Equal("Draft", created.Status);
        Assert.Null(created.SignedAtUtc);
        Assert.Null(created.DigitalSignatureHash);
        var activated = await h.Mediator.Send(new UpdateAdminContractStatusCommand(created.Id, "Active"));
        Assert.Equal("Active", activated.Status);
        Assert.Null(activated.SignedAtUtc);
        Assert.Null(activated.DigitalSignatureHash);

        // An agreement signed outside this application already has its own evidence.
        var signed = Assert.Single(h.Db.TenantContractList);
        var signedAt = DateTime.UtcNow;
        signed.SignedAtUtc = signedAt;
        signed.DigitalSignatureHash = "legacy-signature-reference";
        await Assert.ThrowsAsync<BadRequestException>(() =>
            h.Mediator.Send(new UpdateAdminContractStatusCommand(created.Id, "Active,PendingRenewal")));
        Assert.Equal(TenantContractStatus.Active, Assert.Single(h.Db.TenantContractList).Status);

        var updated = await h.Mediator.Send(new UpdateAdminContractStatusCommand(created.Id, "Terminated", "Thanh lý"));
        Assert.Equal("Terminated", updated.Status);
        Assert.Equal(signedAt, updated.SignedAtUtc);
        Assert.Equal("legacy-signature-reference", updated.DigitalSignatureHash);
        Assert.StartsWith("Bản gốc", updated.Notes);
        Assert.EndsWith("Thanh lý", updated.Notes);
        Assert.Empty(await h.Mediator.Send(new GetAdminContractsQuery("Active")));
        Assert.Empty(await h.Mediator.Send(new GetAdminContractsQuery(TenantId: Guid.NewGuid())));
        var result = await h.Mediator.Send(new GetAdminContractsQuery("Terminated", "hd-001", tenantId));
        Assert.Equal(created.Id, Assert.Single(result).Id);
    }

    [Fact]
    public async Task AdminContracts_PreviewSortsAcrossTenantsBeforeLimitingAndLeavesCatalogIntact()
    {
        var h = new TestHarness();
        h.CurrentUser.IsAuthenticated = true;
        h.CurrentUser.UserId = Guid.NewGuid();
        h.CurrentUser.GlobalRole = GlobalUserRole.SuperAdmin;
        for (var i = 1; i <= 8; i++)
        {
            var tenant = new Tenant { Id = Guid.NewGuid(), Name = $"Hotel {9 - i}" };
            h.Db.TenantList.Add(tenant);
            h.Db.TenantContractList.Add(new TenantContract
            {
                Id = Guid.NewGuid(), TenantId = tenant.Id, Tenant = tenant, ContractNumber = $"HD-{i}",
                ContractValue = i, Status = i == 8 ? TenantContractStatus.Active : TenantContractStatus.Draft
            });
        }

        var top = await h.Mediator.Send(new GetAdminContractPreviewQuery());
        Assert.Equal(new decimal[] { 8, 7, 6, 5, 4, 3 }, top.Select(c => c.ContractValue));
        Assert.Equal("Active", top[0].Status);
        var smallest = await h.Mediator.Send(new GetAdminContractPreviewQuery("contractValue", "asc"));
        Assert.Equal(new decimal[] { 1, 2, 3, 4, 5, 6 }, smallest.Select(c => c.ContractValue));
        var byName = await h.Mediator.Send(new GetAdminContractPreviewQuery("tenantName", "asc"));
        Assert.Equal("HD-8", byName[0].ContractNumber);
        Assert.Equal(8, (await h.Mediator.Send(new GetAdminContractsQuery())).Count);
    }

    [Fact]
    public async Task AdminContracts_DetailCountsOnlyActiveInventoryForSelectedTenant()
    {
        var h = new TestHarness();
        var tenantId = Guid.NewGuid();
        var otherId = Guid.NewGuid();
        h.Db.TenantList.Add(new Tenant { Id = tenantId });
        var active = new Property { Id = Guid.NewGuid(), TenantId = tenantId, Status = PropertyStatus.Active };
        var inactive = new Property { Id = Guid.NewGuid(), TenantId = tenantId, Status = PropertyStatus.Inactive };
        h.Db.PropertyList.AddRange([active, inactive, new Property { TenantId = otherId, Status = PropertyStatus.Active }]);
        h.Db.RoomList.AddRange([
            new Room { TenantId = tenantId, PropertyId = active.Id, IsActive = true },
            new Room { TenantId = tenantId, PropertyId = active.Id, IsActive = false },
            new Room { TenantId = tenantId, PropertyId = inactive.Id, IsActive = true },
            new Room { TenantId = otherId, IsActive = true }
        ]);

        await h.Mediator.Send(NewPlan());
        var created = await h.Mediator.Send(NewContract(tenantId));
        var detail = await h.Mediator.Send(new GetAdminContractByIdQuery(created.Id));
        Assert.Equal(1, detail.ActivePropertiesCount);
        Assert.Equal(1, detail.ActiveRoomsCount);
    }

    [Fact]
    public async Task PlatformTenants_SuspensionAndReactivationAreScopedAndFilterable()
    {
        var h = new TestHarness();
        var target = new Tenant { Id = Guid.NewGuid(), Name = "Aurora" };
        var other = new Tenant { Id = Guid.NewGuid(), Name = "Other" };
        h.Db.TenantList.AddRange([target, other]);
        await Assert.ThrowsAsync<ValidationException>(() =>
            h.Mediator.Send(new ToggleTenantStatusCommand(target.Id, (TenantStatus)999)));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            h.Mediator.Send(new ToggleTenantStatusCommand(Guid.NewGuid(), TenantStatus.Suspended)));
        Assert.Empty(h.Db.AuditLogList);

        await h.Mediator.Send(new ToggleTenantStatusCommand(target.Id, TenantStatus.Suspended, "Kiểm tra"));
        var suspended = await h.Mediator.Send(new GetPlatformTenantsQuery(" auR ", TenantStatus.Suspended));
        Assert.Equal(target.Id, Assert.Single(suspended).Id);
        Assert.Equal(TenantStatus.Active, other.Status);
        await h.Mediator.Send(new ToggleTenantStatusCommand(target.Id, TenantStatus.Active));
        Assert.Empty(await h.Mediator.Send(new GetPlatformTenantsQuery(Status: TenantStatus.Suspended)));
        Assert.Equal(2, h.Db.AuditLogList.Count);
        Assert.All(h.Db.AuditLogList, log => Assert.Equal(target.Id, log.TenantId));
    }
}
