using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Public.Services;
using HotelSaas.Application.Reviews.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reviews.Queries.GetPropertyReviews;

public sealed record GetPropertyReviewsQuery(
    string PropertySlugOrId,
    int Page = 1,
    int PageSize = 10,
    Guid? RoomTypeId = null,
    int? Rating = null,
    bool WithPhotos = false
) : IRequest<PropertyReviewsSummaryDto>;

public sealed class GetPropertyReviewsQueryHandler : IRequestHandler<GetPropertyReviewsQuery, PropertyReviewsSummaryDto>
{
    private readonly IApplicationDbContext _context;

    public GetPropertyReviewsQueryHandler(IApplicationDbContext context)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
    }

    public async Task<PropertyReviewsSummaryDto> Handle(GetPropertyReviewsQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.PropertySlugOrId))
        {
            throw new BadRequestException("ERR_INVALID_PROPERTY", "Mã hoặc đường dẫn cơ sở không hợp lệ.");
        }

        if (request.Rating is < 1 or > 5)
        {
            throw new BadRequestException("ERR_INVALID_RATING", "Điểm đánh giá phải từ 1 đến 5 sao.");
        }

        var key = request.PropertySlugOrId.Trim().ToLowerInvariant();
        var properties = await _context.Properties.IgnoreQueryFilters().AsNoTracking()
            .Where(p => p.IsPublished && p.Status == PropertyStatus.Active &&
                        p.Tenant != null && p.Tenant.Status == TenantStatus.Active &&
                        (p.Slug.ToLower() == key || p.Id.ToString() == key))
            .Select(p => new { p.Id, p.TenantId, p.Name, p.Slug })
            .Take(1)
            .ToListAsync(cancellationToken);
        var property = properties.SingleOrDefault() ?? throw new NotFoundException("Không tìm thấy cơ sở lưu trú.");

        // Public requests have no ambient tenant. Scope the reservation chain explicitly.
        var published = _context.GuestReviews.IgnoreQueryFilters().AsNoTracking()
            .Where(r => r.IsPublished && r.TenantId == property.TenantId &&
                        r.Reservation != null && r.Reservation.TenantId == property.TenantId &&
                        r.Reservation.PropertyId == property.Id &&
                        r.Reservation.Room != null && r.Reservation.Room.TenantId == property.TenantId &&
                        r.Reservation.Room.PropertyId == property.Id &&
                        r.Reservation.Room.RoomType != null &&
                        r.Reservation.Room.RoomType.TenantId == property.TenantId &&
                        r.Reservation.Room.RoomType.PropertyId == property.Id);

        var result = new PropertyReviewsSummaryDto
        {
            PropertyId = property.Id,
            PropertyName = property.Name,
            PropertySlug = property.Slug
        };

        // Score and available filter options always describe the entire property.
        var totals = await published.GroupBy(r => r.TenantId)
            .Select(group => new
            {
                Total = group.Count(),
                Overall = group.Average(r => r.OverallRating),
                Cleanliness = group.Average(r => r.CleanlinessRating),
                Location = group.Average(r => r.LocationRating),
                Service = group.Average(r => r.ServiceRating),
                Value = group.Average(r => r.ValueRating),
                Five = group.Count(r => r.OverallRating == 5),
                Four = group.Count(r => r.OverallRating == 4),
                Three = group.Count(r => r.OverallRating == 3),
                Two = group.Count(r => r.OverallRating == 2),
                One = group.Count(r => r.OverallRating == 1)
            })
            .ToListAsync(cancellationToken);
        if (totals.Count == 0)
        {
            return result;
        }

        var stats = totals.Single();
        result.TotalReviews = stats.Total;
        result.AverageRating = Math.Round(stats.Overall, 1);
        result.CleanlinessAverage = Math.Round(stats.Cleanliness ?? stats.Overall, 1);
        result.LocationAverage = Math.Round(stats.Location ?? stats.Overall, 1);
        result.ServiceAverage = Math.Round(stats.Service ?? stats.Overall, 1);
        result.ValueAverage = Math.Round(stats.Value ?? stats.Overall, 1);
        result.RatingDistribution = new()
        {
            [5] = stats.Five, [4] = stats.Four, [3] = stats.Three, [2] = stats.Two, [1] = stats.One
        };
        result.RoomTypes = await published
            .Select(r => new { Id = r.Reservation!.Room!.RoomTypeId, r.Reservation.Room.RoomType!.Name })
            .Distinct()
            .OrderBy(t => t.Name).ThenBy(t => t.Id)
            .Select(t => new ReviewRoomTypeDto(t.Id, t.Name))
            .ToListAsync(cancellationToken);

        var matched = published;
        if (request.RoomTypeId is Guid roomTypeId)
        {
            matched = matched.Where(r => r.Reservation!.Room!.RoomTypeId == roomTypeId);
        }

        if (request.Rating is int rating)
        {
            matched = matched.Where(r => r.OverallRating == rating);
        }

        if (request.WithPhotos)
        {
            matched = matched.Where(r => r.Photos.Any(p => p.TenantId == property.TenantId));
        }

        result.MatchedReviews = stats.Total;
        if (request.RoomTypeId.HasValue || request.Rating.HasValue || request.WithPhotos)
        {
            var counts = await matched.GroupBy(r => r.TenantId).Select(g => g.Count()).ToListAsync(cancellationToken);
            result.MatchedReviews = counts.SingleOrDefault();
            if (result.MatchedReviews == 0)
            {
                return result;
            }
        }

        result.GalleryPhotoIds = await matched
            .SelectMany(r => r.Photos, (r, photo) => new { r.CreatedAtUtc, ReviewId = r.Id, Photo = photo })
            .Where(x => x.Photo.TenantId == property.TenantId)
            .OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.ReviewId)
            .ThenBy(x => x.Photo.Position).ThenBy(x => x.Photo.Id)
            .Select(x => x.Photo.Id)
            .Take(12)
            .ToArrayAsync(cancellationToken);

        var pageSize = Math.Clamp(request.PageSize, 1, 50);
        var offset = (Math.Max(1, request.Page) - 1L) * pageSize;
        if (offset >= result.MatchedReviews)
        {
            return result;
        }

        result.Reviews = await matched
            .OrderByDescending(r => r.CreatedAtUtc).ThenByDescending(r => r.Id)
            .Skip((int)offset).Take(pageSize)
            .Select(r => new GuestReviewDto
            {
                Id = r.Id,
                PropertyId = property.Id,
                PropertyName = property.Name,
                GuestName = PiiMaskingHelper.MaskName(!string.IsNullOrWhiteSpace(r.Reservation!.GuestName)
                    ? r.Reservation.GuestName
                    : r.User != null ? r.User.FullName : "Khách lưu trú"),
                Rating = r.OverallRating,
                CleanlinessRating = r.CleanlinessRating,
                LocationRating = r.LocationRating,
                ServiceRating = r.ServiceRating,
                ValueRating = r.ValueRating,
                Comment = r.Comment,
                OwnerReply = r.OwnerReply,
                RepliedAt = r.RepliedAtUtc,
                CreatedAt = r.CreatedAtUtc,
                RoomTypeId = r.Reservation!.Room!.RoomTypeId,
                RoomTypeName = r.Reservation.Room.RoomType!.Name,
                PhotoIds = r.Photos.Where(p => p.TenantId == property.TenantId)
                    .OrderBy(p => p.Position).ThenBy(p => p.Id).Select(p => p.Id).ToArray()
            })
            .ToListAsync(cancellationToken);

        return result;
    }
}
