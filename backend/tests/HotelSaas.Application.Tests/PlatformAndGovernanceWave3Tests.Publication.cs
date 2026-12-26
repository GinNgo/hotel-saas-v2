using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Platform.Commands.ApprovePropertyPublish;
using HotelSaas.Application.Properties.Commands.ChangePublication;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Xunit;

namespace HotelSaas.Application.Tests;

public sealed partial class PlatformAndGovernanceWave3Tests
{
    private sealed class PublicationGrant(Guid roleId) : IMembershipLookupService
    {
        public Task<MembershipLookupResult> ResolveMembershipAsync(Guid tenantId, Guid userId, Guid? targetPropertyId,
            CancellationToken cancellationToken = default) => Task.FromResult(
            MembershipLookupResult.Succeeded(roleId, StaffRole.Manager, targetPropertyId, true));
    }

    private static (TestHarness Harness, Property Branch, ChangePublicationCommandHandler Handler) CreatePublicationCase()
    {
        var h = new TestHarness();
        var branch = new Property { Id = Guid.NewGuid(), TenantId = Guid.NewGuid(), Name = "Aurora", Address = "12 Trần Phú",
            City = "Đà Nẵng", PhoneNumber = "0905123456" };
        var role = Guid.NewGuid();
        h.TenantService.TenantId = branch.TenantId;
        h.CurrentUser.SetUser(Guid.NewGuid(), "admin@hotel.test", GlobalUserRole.TenantStaff);
        h.CurrentUser.SetMembershipContext(branch.TenantId, TenantStatus.Active, null, null, StaffRole.Manager, role, true);
        h.Db.PropertyList.Add(branch);
        var type = new RoomType { Id = Guid.NewGuid(), PropertyId = branch.Id, TenantId = branch.TenantId,
            ImageUrl = "https://hotel.test/room.jpg", BasePrice = 500000m };
        h.Db.RoomTypeList.Add(type);
        h.Db.RoomList.Add(new Room { Id = Guid.NewGuid(), PropertyId = branch.Id, TenantId = branch.TenantId, RoomTypeId = type.Id });
        var audit = new AuditLogService(h.Db, h.TenantService, h.PropertyService, h.CurrentUser);
        var handler = new ChangePublicationCommandHandler(h.Db, h.TenantService, h.PropertyService, h.CurrentUser, new PublicationGrant(role), audit);
        return (h, branch, handler);
    }

    [Fact]
    public async Task Publication_RequiresReviewBeforeOpening_RechecksListing_AndSupportsPause()
    {
        var (h, branch, handler) = CreatePublicationCase();
        Task<PublicationResult> Send(string action) => handler.Handle(new(branch.Id, action), default);
        await Assert.ThrowsAsync<ConflictException>(() => Send("open"));
        h.Db.RoomTypeList.Single().ImageUrl = null;
        await Assert.ThrowsAsync<BadRequestException>(() => Send("submit"));
        h.Db.RoomTypeList.Single().ImageUrl = "https://hotel.test/room.jpg";
        Assert.Equal(PropertyReviewStatus.Pending, (await Send("submit")).ReviewStatus);
        await Assert.ThrowsAsync<ConflictException>(() => Send("open"));
        h.CurrentUser.GlobalRole = GlobalUserRole.SuperAdmin;
        var decision = await h.Mediator.Send(new ApprovePropertyPublishCommand(branch.Id, true));
        Assert.False(decision.IsPublished);
        h.CurrentUser.GlobalRole = GlobalUserRole.TenantStaff;
        h.Db.RoomList.Single().IsActive = false;
        await Assert.ThrowsAsync<BadRequestException>(() => Send("open"));
        h.Db.RoomList.Single().IsActive = true;
        Assert.True((await Send("open")).IsPublished);
        Assert.False((await Send("pause")).IsPublished);
        Assert.Equal(PropertyReviewStatus.Approved, branch.ReviewStatus);
        Assert.Equal(4, h.Db.AuditLogList.Count);
        Assert.All(h.Db.AuditLogList, log => Assert.Equal(branch.Id, log.PropertyId));
    }

    [Fact]
    public async Task Publication_OnlyPendingCanBeApproved_AndReturnNeedsReason()
    {
        var h = new TestHarness();
        var property = new Property { Id = Guid.NewGuid(), TenantId = Guid.NewGuid() };
        h.Db.PropertyList.Add(property);
        await Assert.ThrowsAsync<ConflictException>(() => h.Mediator.Send(new ApprovePropertyPublishCommand(property.Id, true)));
        property.ReviewStatus = PropertyReviewStatus.Pending;
        var validator = new ApprovePropertyPublishCommandValidator();
        Assert.False(validator.Validate(new ApprovePropertyPublishCommand(property.Id, false, "  ")).IsValid);
        var result = await h.Mediator.Send(new ApprovePropertyPublishCommand(property.Id, false, "Cần bổ sung địa chỉ"));
        Assert.Equal(PropertyReviewStatus.ChangesRequested, result.ReviewStatus);
        Assert.Equal("Cần bổ sung địa chỉ", result.ReviewNote);
        Assert.False(result.IsPublished);
    }

    [Fact]
    public async Task Publication_RejectsWrongScopeAndMismatchedGrant()
    {
        var (h, branch, handler) = CreatePublicationCase();
        Task<PublicationResult> Submit() => handler.Handle(new(branch.Id, "submit"), default);
        h.PropertyService.HeaderPropertyId = Guid.NewGuid();
        await Assert.ThrowsAsync<ForbiddenException>(Submit);
        h.PropertyService.HeaderPropertyId = null;
        h.PropertyService.ExcludedPropertyIds = [branch.Id];
        await Assert.ThrowsAsync<ForbiddenException>(Submit);
        h.PropertyService.ExcludedPropertyIds = [];
        h.CurrentUser.RoleId = Guid.NewGuid();
        await Assert.ThrowsAsync<ForbiddenException>(Submit);
        h.TenantService.TenantId = Guid.NewGuid();
        await Assert.ThrowsAsync<ForbiddenException>(Submit);
        Assert.Equal(PropertyReviewStatus.Draft, branch.ReviewStatus);
        Assert.Empty(h.Db.AuditLogList);
    }
}
