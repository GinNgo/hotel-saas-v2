using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Public.Services;

/// <summary>
/// Entry point for discovery and new online sales. Existing bookings use their own
/// authorization so that a delisting cannot prevent lookup, settlement or cancellation.
/// </summary>
internal static class PublicInventory
{
    internal static IQueryable<Property> ForSale(IApplicationDbContext context)
    {
        var active = context.Tenants.IgnoreQueryFilters().Where(t => t.Status == TenantStatus.Active).Select(t => t.Id);
        var blocked = SubscriptionCatalogHelper.BlockedTenantIds(context, DateTime.UtcNow);
        return context.Properties.IgnoreQueryFilters().AsNoTracking()
            .Where(p => p.IsPublished && p.ReviewStatus == PropertyReviewStatus.Approved && p.Status == PropertyStatus.Active &&
                        active.Contains(p.TenantId) && !blocked.Contains(p.TenantId));
    }

    internal static void RequireRental(Property property, RentalType rentalType)
    {
        var allowed = rentalType switch
        {
            RentalType.Hourly => property.AllowHourlyBooking,
            RentalType.Overnight => property.AllowOvernightBooking,
            RentalType.Daily => property.AllowDailyBooking,
            _ => throw new BadRequestException("ERR_INVALID_RENTAL_TYPE", "Hình thức thuê không hợp lệ.")
        };
        if (!allowed)
            throw new BadRequestException("ERR_RENTAL_TYPE_UNAVAILABLE", "Cơ sở không mở bán hình thức thuê này.");
    }
}
