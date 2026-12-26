using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Public.Services;
using HotelSaas.Application.Reviews.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reviews.Queries.GetReviewPhoto;

public sealed record GetReviewPhotoQuery(Guid Id, bool Thumbnail, bool Staff) : IRequest<byte[]>;

public sealed class GetReviewPhotoQueryHandler(
    IApplicationDbContext context, ICurrentTenantService tenant, ICurrentPropertyService property)
    : IRequestHandler<GetReviewPhotoQuery, byte[]>
{
    public async Task<byte[]> Handle(GetReviewPhotoQuery request, CancellationToken cancellationToken)
    {
        // The caller cannot select the staff route via a query parameter. Only the
        // permission-protected endpoint constructs a staff request.
        var reviews = context.GuestReviews.IgnoreQueryFilters().AsNoTracking()
            .Where(r => r.Reservation != null && r.Reservation.TenantId == r.TenantId &&
                        r.Reservation.Property != null && r.Reservation.Property.TenantId == r.TenantId &&
                        r.Reservation.Property.Status == PropertyStatus.Active &&
                        r.Reservation.Property.Tenant != null &&
                        r.Reservation.Property.Tenant.Status == TenantStatus.Active);
        if (request.Staff)
        {
            var tenantId = PmsReviewMapper.RequireTenantId(tenant);
            var branch = property.PropertyId ?? (property.IsTenantWide ? property.HeaderPropertyId : property.TokenPropertyId);
            if (!property.IsTenantWide && (!branch.HasValue || branch == Guid.Empty))
                throw new ForbiddenException("ERR_PROPERTY_REQUIRED", "Thiếu ngữ cảnh chi nhánh.");

            reviews = reviews.Where(r => r.TenantId == tenantId);
            if (branch.HasValue)
                reviews = reviews.Where(r => r.Reservation!.PropertyId == branch.Value);
            if (property.HeaderPropertyId is Guid pinned)
                reviews = reviews.Where(r => r.Reservation!.PropertyId == pinned);
            if (!property.IsTenantWide && property.TokenPropertyId is Guid assigned)
                reviews = reviews.Where(r => r.Reservation!.PropertyId == assigned);
            if (property.ExcludedPropertyIds is { Count: > 0 } excluded)
                reviews = reviews.Where(r => !excluded.Contains(r.Reservation!.PropertyId));
        }
        else
        {
            var visible = PublicInventory.ForSale(context).Select(p => p.Id);
            reviews = reviews.Where(r => r.IsPublished && visible.Contains(r.Reservation!.PropertyId));
        }

        var photos = reviews.SelectMany(r => r.Photos, (r, photo) => new { r.TenantId, Photo = photo })
            .Where(x => x.Photo.Id == request.Id && x.Photo.TenantId == x.TenantId &&
                        x.Photo.Content.TenantId == x.TenantId);
        var bytes = request.Thumbnail
            ? await photos.Select(x => x.Photo.Content.Thumbnail).SingleOrDefaultAsync(cancellationToken)
            : await photos.Select(x => x.Photo.Content.Image).SingleOrDefaultAsync(cancellationToken);
        return bytes ?? throw new NotFoundException("Không tìm thấy ảnh đánh giá.");
    }
}
