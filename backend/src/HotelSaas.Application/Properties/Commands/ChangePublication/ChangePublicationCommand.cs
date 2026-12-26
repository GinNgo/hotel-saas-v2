using FluentValidation;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Properties.Commands.ChangePublication;

public sealed record ChangePublicationCommand(Guid PropertyId, string Action) : IRequest<PublicationResult>;
public sealed record PublicationResult(Guid PropertyId, string ReviewStatus, string? ReviewNote, bool IsPublished);

public sealed class ChangePublicationValidator : AbstractValidator<ChangePublicationCommand>
{
    public ChangePublicationValidator()
    {
        RuleFor(x => x.PropertyId).NotEmpty();
        RuleFor(x => x.Action).Must(x => x is "submit" or "open" or "pause")
            .WithMessage("Thao tác mở bán không hợp lệ.");
    }
}

public sealed class ChangePublicationCommandHandler(
    IApplicationDbContext context,
    ICurrentTenantService tenant,
    ICurrentPropertyService scope,
    ICurrentUserContext user,
    IMembershipLookupService membership,
    IAuditLogService audit) : IRequestHandler<ChangePublicationCommand, PublicationResult>
{
    public async Task<PublicationResult> Handle(ChangePublicationCommand request, CancellationToken cancellationToken)
    {
        var id = request.PropertyId;
        if (tenant.TenantId is not Guid tenantId || tenantId == Guid.Empty || !user.IsAuthenticated ||
            user.UserId == Guid.Empty || user.TenantId != tenantId || user.TenantStatus != TenantStatus.Active ||
            user.RoleId is not Guid roleId || roleId == Guid.Empty || scope.ExcludedPropertyIds.Contains(id) ||
            user.ExcludedPropertyIds.Contains(id) || (!scope.IsTenantWide && scope.PropertyId != id) ||
            (!user.IsTenantWide && user.PropertyId != id) || (scope.HeaderPropertyId is Guid selected && selected != id))
            throw new ForbiddenException("ERR_PROPERTY_FORBIDDEN", "Không có quyền quản lý mở bán tại cơ sở này.");

        // An exact assignment (including a revocation) takes precedence over a chain-wide grant.
        var grant = await membership.ResolveMembershipAsync(tenantId, user.UserId, id, cancellationToken);
        if (grant.Status != MembershipLookupStatus.Success || grant.PropertyId != id || grant.RoleId != roleId)
            throw new ForbiddenException("ERR_PROPERTY_FORBIDDEN", "Hãy chọn đúng cơ sở và kiểm tra quyền mở bán.");

        var property = await context.Properties
            .FirstOrDefaultAsync(p => p.TenantId == tenantId && p.Id == id, cancellationToken)
            ?? throw new NotFoundException(nameof(Property), id);
        if (property.Status != PropertyStatus.Active)
            throw new ConflictException("ERR_PROPERTY_INACTIVE", "Cơ sở hiện không hoạt động.");

        var previous = new { property.ReviewStatus, property.ReviewNote, property.IsPublished };
        switch (request.Action)
        {
            case "submit" when !property.IsPublished && property.ReviewStatus is PropertyReviewStatus.Draft or PropertyReviewStatus.ChangesRequested:
                await CheckListingAsync(property, cancellationToken);
                property.ReviewStatus = PropertyReviewStatus.Pending;
                property.ReviewNote = null;
                break;
            case "open" when !property.IsPublished && property.ReviewStatus == PropertyReviewStatus.Approved:
                if (await SubscriptionCatalogHelper.BlockedTenantIds(context, DateTime.UtcNow)
                        .AnyAsync(t => t == tenantId, cancellationToken))
                    throw new ConflictException("ERR_SUBSCRIPTION_INACTIVE", "Kiểm tra hoặc gia hạn gói trước khi mở bán.");
                await CheckListingAsync(property, cancellationToken);
                property.IsPublished = true;
                break;
            case "pause" when property.IsPublished:
                property.IsPublished = false;
                break;
            default:
                throw new ConflictException("ERR_PUBLICATION_STATE", "Trạng thái cơ sở không cho phép thao tác này. Vui lòng tải lại danh sách.");
        }

        property.UpdatedAtUtc = DateTime.UtcNow;
        try
        {
            await audit.RecordActionExplicitAsync(tenantId, id, user.UserId, AuditActions.StatusToggle,
                "PropertyPublication", id, previous,
                new { request.Action, property.ReviewStatus, property.ReviewNote, property.IsPublished },
                user.IpAddress, cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException("ERR_PUBLICATION_STATE", "Trạng thái cơ sở đã thay đổi. Vui lòng tải lại danh sách.");
        }
        return new PublicationResult(id, property.ReviewStatus, property.ReviewNote, property.IsPublished);
    }

    private async Task CheckListingAsync(Property property, CancellationToken cancellationToken)
    {
        var missing = new List<string>();
        if (string.IsNullOrWhiteSpace(property.Name) || string.IsNullOrWhiteSpace(property.Address) ||
            string.IsNullOrWhiteSpace(property.City))
            missing.Add("tên, địa chỉ và tỉnh thành");
        if (string.IsNullOrWhiteSpace(property.PhoneNumber) && string.IsNullOrWhiteSpace(property.Email))
            missing.Add("số điện thoại hoặc email liên hệ");
        if (!property.AllowHourlyBooking && !property.AllowDailyBooking && !property.AllowOvernightBooking)
            missing.Add("ít nhất một hình thức đặt phòng");
        if (property.BufferMinutes < 30 || (property.AllowHourlyBooking && property.MaxHourlyHours is < 1 or > 24) ||
            property.TaxRatePercent is < 0 or > 100 || property.ServiceFeeRatePercent is < 0 or > 100)
            missing.Add("chính sách nhận trả phòng, thuế và phí hợp lệ");

        var roomTypes = await context.Rooms.AsNoTracking()
            .Where(r => r.TenantId == property.TenantId && r.PropertyId == property.Id &&
                r.IsActive && r.Status != RoomStatus.OutOfService)
            .Select(r => r.RoomTypeId).Distinct().ToListAsync(cancellationToken);
        if (roomTypes.Count == 0)
            missing.Add("phòng đang hoạt động và không bảo trì");
        else if (!await context.RoomTypes.AsNoTracking()
            .AnyAsync(t => t.TenantId == property.TenantId && t.PropertyId == property.Id &&
                roomTypes.Contains(t.Id) && t.BasePrice > 0 && !string.IsNullOrWhiteSpace(t.ImageUrl), cancellationToken))
            missing.Add("giá cơ bản lớn hơn 0 và ảnh bìa trên cùng hạng phòng đang có phòng hoạt động");

        if (missing.Count != 0)
            throw new BadRequestException("ERR_PUBLICATION_INCOMPLETE", "Cần bổ sung " + string.Join(", ", missing) + ".");
    }
}
