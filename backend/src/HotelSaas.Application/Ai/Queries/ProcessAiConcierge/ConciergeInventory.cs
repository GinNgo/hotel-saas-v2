using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Ai.Common;
using HotelSaas.Application.Ai.DTOs;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Public.Queries.GetPublicProperties;
using HotelSaas.Application.Public.Services;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Common;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Ai.Queries.ProcessAiConcierge;

/// <summary>Finds bookable room types and their current rates within the caller's verified scope.</summary>
/// <remarks>Public lookups bypass global filters solely for explicitly published, active inventory.</remarks>
internal sealed class ConciergeInventory
{
    private const int CardLimit = 6;
    private const double DefaultRadiusMeters = 15_000;

    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _user;
    private readonly ILocationLookupService? _locations;
    private readonly IPricingCalculator _pricing;

    /// <summary>Creates an inventory reader for the current request scope.</summary>
    /// <param name="context">The booking database context.</param>
    /// <param name="user">The verified request identity and membership.</param>
    /// <param name="locations">The canonical location catalogue, when configured.</param>
    /// <param name="pricing">The standard quote service, when injected by the host.</param>
    internal ConciergeInventory(
        IApplicationDbContext context, ICurrentUserContext user,
        ILocationLookupService? locations, IPricingCalculator? pricing)
    {
        _context = context;
        _user = user;
        _locations = locations;
        _pricing = pricing ?? new PricingCalculator(context);
    }

    /// <summary>Applies location, occupancy, inventory and price criteria without widening the search.</summary>
    /// <param name="request">Optional property slug and GPS context.</param>
    /// <param name="criteria">The effective filters after the intent stage.</param>
    /// <param name="intent">The classified question.</param>
    /// <param name="prompt">The sanitized latest turn, used to detect nearby searches.</param>
    /// <param name="cancellationToken">Cancels database and pricing operations.</param>
    /// <returns>Verified matching room cards and the property for a specific policy inquiry, when resolved.</returns>
    internal async Task<(List<SuggestedRoomCardDto> Rooms, Property? PolicyProperty)> FindAsync(
        ProcessAiConciergeQuery request, AiSmartExtractedFiltersDto criteria, string intent, string prompt,
        CancellationToken cancellationToken)
    {
        var isPublic = !_user.IsAuthenticated || _user.GlobalRole == GlobalUserRole.Customer;
        if (!isPublic && (_user.TenantId == null || _user.TenantId == Guid.Empty))
        {
            return (new(), null);
        }

        var properties = _context.Properties.AsNoTracking().Where(property => property.Status == PropertyStatus.Active);
        if (isPublic)
        {
            properties = PublicInventory.ForSale(_context);
        }
        else
        {
            var tenantId = _user.TenantId!.Value;
            properties = properties.Where(property => property.TenantId == tenantId);
            if (_user.PropertyId is { } propertyId)
            {
                properties = properties.Where(property => property.Id == propertyId);
            }
            else if (!_user.IsTenantWide)
            {
                return (new(), null);
            }
            else
            {
                var excludedPropertyIds = _user.ExcludedPropertyIds;
                properties = properties.Where(property => !excludedPropertyIds.Contains(property.Id));
            }
        }

        if (!string.IsNullOrWhiteSpace(request.PropertySlug))
        {
            var slug = request.PropertySlug.Trim().ToLowerInvariant();
            properties = properties.Where(property => property.Slug == slug);
        }

        if (criteria.PropertyTypes.Count > 0)
        {
            properties = properties.Where(property => criteria.PropertyTypes.Contains(property.PropertyType));
        }

        var landmark = criteria.LandmarkSlug == null ? null : _locations?.GetLandmarkBySlug(criteria.LandmarkSlug);
        var normalizedPrompt = VietnameseTextNormalizer.Normalize(prompt);
        var nearby = criteria.ProvinceCode == null && criteria.TouristZoneSlug == null &&
                     criteria.LandmarkSlug == null && criteria.DestinationKeyword == null &&
                     (normalizedPrompt.Contains("gan toi") || normalizedPrompt.Contains("quanh day") ||
                      normalizedPrompt.Contains("gan day") || normalizedPrompt.Contains("near me") ||
                      criteria.MaxDistanceMeters.HasValue);
        var origin = landmark != null
            ? new AiChatLocation { Latitude = landmark.Latitude, Longitude = landmark.Longitude }
            : nearby ? request.Location : null;
        var radius = criteria.MaxDistanceMeters ?? DefaultRadiusMeters;

        var matches = (await properties.ToListAsync(cancellationToken))
            .Where(property => MatchesLocation(property, criteria, landmark))
            .Select(property => (Property: property, Distance: GetDistance(origin, property)))
            .Where(match => origin == null || match.Distance <= radius ||
                            (match.Distance == null && landmark?.TouristZoneSlug != null &&
                             match.Property.TouristZoneSlug == landmark.TouristZoneSlug))
            .ToDictionary(match => match.Property.Id);
        var policy = matches.Count == 1 ? matches.Values.Single().Property : null;
        var rental = criteria.RentalType ?? RentalType.Overnight;
        var compareWithNight = rental == RentalType.Hourly &&
            System.Text.RegularExpressions.Regex.IsMatch(normalizedPrompt, @"\b(?:theo dem|qua dem|gia dem|moi dem|per night|overnight|nightly)\b");
        if (matches.Count == 0 || criteria.CheckOut < criteria.CheckIn ||
            (rental != RentalType.Hourly && criteria.CheckIn.HasValue && criteria.CheckOut == criteria.CheckIn))
        {
            return (new(), intent == "PolicyInquiry" ? policy : null);
        }

        var hasStay = rental != RentalType.Hourly && criteria.CheckIn.HasValue && criteria.CheckOut.HasValue;
        var propertyIds = matches.Keys.ToArray();
        var roomTypes = await Scope(_context.RoomTypes, isPublic)
            .Where(type => propertyIds.Contains(type.PropertyId) &&
                           (!criteria.MinGuests.HasValue || type.MaxOccupancy >= criteria.MinGuests.Value))
            .OrderBy(type => type.BasePrice)
            .ThenBy(type => type.Id)
            .ToListAsync(cancellationToken);
        var eligibleTypes = roomTypes
            .Where(type => type.TenantId == matches[type.PropertyId].Property.TenantId)
            .Where(type => AllowsRental(matches[type.PropertyId].Property, rental))
            .OrderBy(type => matches[type.PropertyId].Distance)
            .ToList();
        if (eligibleTypes.Count == 0)
        {
            return (new(), intent == "PolicyInquiry" ? policy : null);
        }

        var typeIds = eligibleTypes.Select(type => type.Id).ToArray();
        var rateDate = criteria.CheckIn ?? AiHelper.GetVietnamToday();
        var hourlyRates = rental == RentalType.Hourly
            ? await Scope(_context.RoomTypeRates, isPublic)
                .Where(rate => typeIds.Contains(rate.RoomTypeId) && propertyIds.Contains(rate.PropertyId) &&
                    rate.IsActive && rate.EffectiveFrom <= rateDate && rateDate < rate.EffectiveTo)
                .Select(rate => new { rate.TenantId, rate.PropertyId, rate.RoomTypeId, rate.Currency,
                    rate.FirstHours, rate.FirstHoursPrice, rate.AdditionalHourPrice, rate.NightlyPrice })
                .ToListAsync(cancellationToken)
            : null;
        var packages = hourlyRates?.GroupBy(rate => (rate.TenantId, rate.PropertyId, rate.RoomTypeId))
            // Ambiguous overlapping schedules cannot support a reliable package price.
            .Where(group => group.Count() == 1)
            .Select(group => group.Single())
            .Where(rate => rate.Currency == "VND" && rate.FirstHours > 0 &&
                rate.FirstHoursPrice > 0 && rate.AdditionalHourPrice >= 0)
            .ToDictionary(rate => (rate.TenantId, rate.PropertyId, rate.RoomTypeId),
                rate => (Package: new HourlyPackageDto(rateDate, rate.FirstHours,
                    Math.Round(rate.FirstHoursPrice, MidpointRounding.AwayFromZero),
                    Math.Round(rate.AdditionalHourPrice, MidpointRounding.AwayFromZero)), rate.NightlyPrice));
        var physicalRooms = await Scope(_context.Rooms, isPublic)
            .Where(room => typeIds.Contains(room.RoomTypeId) && propertyIds.Contains(room.PropertyId) &&
                           room.IsActive && room.Status != RoomStatus.OutOfService)
            .Select(room => new { room.Id, room.RoomTypeId, room.PropertyId, room.TenantId, room.LastCheckOutAtUtc })
            .ToListAsync(cancellationToken);
        // RoomType has no lifecycle flag. A type is bookable only if it has usable physical inventory.
        var roomsByType = physicalRooms.ToLookup(room => (room.RoomTypeId, room.PropertyId, room.TenantId));
        var roomIds = physicalRooms.Select(room => room.Id).ToArray();
        var reservations = hasStay && roomIds.Length > 0
            ? await LoadReservationsAsync(roomIds, propertyIds, isPublic, cancellationToken)
            : new List<Reservation>();
        var nowUtc = DateTime.UtcNow;
        var holdsByRoom = reservations
            .Where(reservation => ReservationTimeHelper.IsBlockingReservation(reservation, nowUtc))
            .ToLookup(reservation => (reservation.RoomId, reservation.PropertyId, reservation.TenantId));

        var cards = new List<SuggestedRoomCardDto>();
        foreach (var type in eligibleTypes)
        {
            var (property, distance) = matches[type.PropertyId];
            var rooms = roomsByType[(type.Id, property.Id, property.TenantId)];
            if (!rooms.Any())
            {
                continue;
            }

            var (startUtc, endUtc) = hasStay
                ? ReservationTimeHelper.GetOvernightUtcInterval(
                    criteria.CheckIn!.Value, criteria.CheckOut!.Value, property.CheckInTime, property.CheckOutTime)
                : default;
            int? available = hasStay
                ? rooms.Count(room => !ReservationTimeHelper.IsInTurnover(room.LastCheckOutAtUtc, startUtc, property.BufferMinutes) &&
                    holdsByRoom[(room.Id, property.Id, property.TenantId)].All(
                    reservation => !Overlaps(reservation, property, startUtc, endUtc)))
                : null;
            if (available == 0)
            {
                continue;
            }

            var schedule = packages?.GetValueOrDefault((property.TenantId, property.Id, type.Id));
            var package = schedule?.Package;
            if (rental == RentalType.Hourly && (package == null || package.FirstHours > property.MaxHourlyHours))
            {
                continue;
            }

            var (nightly, total, minimumNight, maximumNight) = await GetPricesAsync(
                property, type, criteria, rental, hasStay, startUtc, endUtc, cancellationToken);
            if (compareWithNight && property.AllowOvernightBooking && schedule?.NightlyPrice is > 0m)
            {
                nightly = Math.Round(schedule.Value.NightlyPrice, MidpointRounding.AwayFromZero);
            }
            var upper = package?.FirstHoursPrice ?? maximumNight;
            var lower = package?.FirstHoursPrice ?? minimumNight;
            if (criteria.MaxPrice is { } budget && (upper == null || upper > budget))
            {
                continue;
            }
            if (criteria.MinPrice is { } minimum && (lower == null || lower < minimum))
            {
                continue;
            }

            cards.Add(new SuggestedRoomCardDto
            {
                RoomTypeId = type.Id,
                RoomTypeName = type.Name,
                PropertyId = property.Id,
                PropertySlug = property.Slug,
                PropertyName = property.Name,
                City = property.City,
                Address = property.Address,
                Latitude = property.Latitude,
                Longitude = property.Longitude,
                DistanceFormatted = distance.HasValue ? GeoProximityHelper.FormatDistance(distance.Value) : null,
                StandardOccupancy = type.MaxOccupancy,
                MaxOccupancy = type.MaxOccupancy,
                BasePriceNight = type.BasePrice,
                Description = type.Description ?? string.Empty,
                ImageUrl = type.ImageUrl,
                AvailableRooms = available,
                NightlyPrice = nightly,
                HourlyPackage = package,
                EstimatedPrice = total,
                BedType = type.BedType,
                SquareMeters = type.SquareMeters,
                MatchReason = available.HasValue
                    ? $"Còn {available.Value} phòng trong thời gian đã chọn."
                    : $"Hạng phòng có sức chứa tối đa {type.MaxOccupancy} khách."
            });

            if (cards.Count == CardLimit)
            {
                break;
            }
        }

        return (cards, cards.Count > 0 || intent == "PolicyInquiry" ? policy : null);
    }

    /// <summary>Builds a scoped query for a tenant-owned inventory table.</summary>
    /// <typeparam name="T">An entity type with a tenant key.</typeparam>
    /// <param name="set">The inventory table.</param>
    /// <param name="isPublic">Whether to use public rules and reconcile rows with approved properties.</param>
    /// <returns>A read-only query restricted to the explicit tenant when used by staff.</returns>
    private IQueryable<T> Scope<T>(DbSet<T> set, bool isPublic) where T : class, ITenantScopedEntity =>
        isPublic
            ? set.IgnoreQueryFilters().AsNoTracking()
            : set.AsNoTracking().Where(entity => entity.TenantId == _user.TenantId);

    /// <summary>Loads the fields needed to check whether reservations block physical rooms.</summary>
    /// <param name="roomIds">The candidate physical room IDs.</param>
    /// <param name="propertyIds">The approved property IDs.</param>
    /// <param name="isPublic">Whether to use explicit public scoping.</param>
    /// <param name="cancellationToken">Cancels the inventory read.</param>
    /// <returns>Candidate blocking reservations, including snapshots used for hold expiry and exact timings.</returns>
    private Task<List<Reservation>> LoadReservationsAsync(
        Guid[] roomIds, Guid[] propertyIds, bool isPublic, CancellationToken cancellationToken) =>
        Scope(_context.Reservations, isPublic)
            .Where(reservation => roomIds.Contains(reservation.RoomId) && propertyIds.Contains(reservation.PropertyId) &&
                (reservation.Status == ReservationStatus.PendingPayment ||
                 reservation.Status == ReservationStatus.Confirmed || reservation.Status == ReservationStatus.CheckedIn))
            .Select(reservation => new Reservation
            {
                RoomId = reservation.RoomId,
                PropertyId = reservation.PropertyId,
                TenantId = reservation.TenantId,
                CheckInDate = reservation.CheckInDate,
                CheckOutDate = reservation.CheckOutDate,
                Status = reservation.Status,
                Notes = reservation.Notes
            })
            .ToListAsync(cancellationToken);

    /// <summary>Compares the requested stay with an existing reservation using the booking turnover policy.</summary>
    /// <param name="reservation">A reservation still blocking inventory.</param>
    /// <param name="property">The owning property and its configured check-in, check-out and buffer.</param>
    /// <param name="startUtc">Requested start in UTC.</param>
    /// <param name="endUtc">Requested end in UTC.</param>
    /// <returns>Whether the reservation makes that physical room unavailable.</returns>
    private static bool Overlaps(Reservation reservation, Property property, DateTime startUtc, DateTime endUtc)
    {
        var (existingStart, existingEnd) = ReservationTimeHelper.GetEffectiveStayUtcInterval(reservation, property);
        return ReservationTimeHelper.HasOverlap(startUtc, endUtc, existingStart, existingEnd, property.BufferMinutes);
    }

    /// <summary>Quotes a complete stay or obtains the room's stored reference nightly rate.</summary>
    /// <param name="property">The verified property.</param>
    /// <param name="type">The room type belonging to that property.</param>
    /// <param name="criteria">The effective check-in and check-out dates.</param>
    /// <param name="rental">The requested rental type.</param>
    /// <param name="hasStay">Whether the request defines a supported stay interval.</param>
    /// <param name="startUtc">The start of the stay in UTC, when specified.</param>
    /// <param name="endUtc">The end of the stay in UTC, when specified.</param>
    /// <param name="cancellationToken">Cancels pricing queries.</param>
    /// <returns>The first nightly price, stay total and full range of quoted nightly rates.</returns>
    private async Task<(decimal? Nightly, decimal? Total, decimal? MinimumNight, decimal? MaximumNight)> GetPricesAsync(
        Property property, RoomType type, AiSmartExtractedFiltersDto criteria, RentalType rental,
        bool hasStay, DateTime startUtc, DateTime endUtc, CancellationToken cancellationToken)
    {
        if (hasStay)
        {
            try
            {
                var quote = await _pricing.CalculateAsync(property, type, rental, startUtc, endUtc,
                    criteria.CheckIn, criteria.CheckOut, cancellationToken);
                var nightlyRates = quote.Breakdown.Where(item => item.Category == "Room")
                    .Select(item => item.UnitPrice)
                    .ToList();
                return nightlyRates.Count == 0
                    ? (null, quote.TotalAmount, null, null)
                    : (nightlyRates[0], quote.TotalAmount, nightlyRates.Min(), nightlyRates.Max());
            }
            catch (UnprocessableEntityException exception) when (
                exception.ErrorCode is "ERR_PRICING_NOT_CONFIGURED" or "ERR_INVALID_QUOTE_TOTAL")
            {
                // A legacy base price remains a reference. Without a rate for every night, no stay total is quoted.
                return (type.BasePrice > 0 ? type.BasePrice : null, null, null, null);
            }
        }

        decimal? reference = rental != RentalType.Hourly && type.BasePrice > 0 ? type.BasePrice : null;
        return (reference, reference, reference, reference);
    }

    /// <summary>Checks the property's configured booking modes.</summary>
    /// <param name="property">A scoped property.</param>
    /// <param name="rental">The requested rental mode.</param>
    /// <returns>Whether the property accepts this rental mode.</returns>
    private static bool AllowsRental(Property property, RentalType rental) => rental switch
    {
        RentalType.Hourly => property.AllowHourlyBooking,
        RentalType.Daily => property.AllowDailyBooking,
        _ => property.AllowOvernightBooking
    };

    /// <summary>Matches normalized location metadata without simultaneously enforcing landmark and zone slugs.</summary>
    /// <param name="property">The scoped property to test.</param>
    /// <param name="criteria">The applied destination filters.</param>
    /// <param name="landmark">The validated landmark, when requested.</param>
    /// <returns>Whether the property matches the request's administrative or destination criteria.</returns>
    private bool MatchesLocation(Property property, AiSmartExtractedFiltersDto criteria, LandmarkDto? landmark)
    {
        if (criteria.ProvinceCode != null)
        {
            var (propertyProvince, _, _) = PublicPropertyMappingHelper.ResolveLocationMetadata(property, _locations);
            if (!string.Equals(PublicPropertyMappingHelper.ResolveCanonicalProvinceCode(propertyProvince),
                               PublicPropertyMappingHelper.ResolveCanonicalProvinceCode(criteria.ProvinceCode),
                               StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }
        }

        if (criteria.LandmarkSlug != null && landmark == null)
        {
            return false;
        }
        if (criteria.LandmarkSlug == null && criteria.TouristZoneSlug != null &&
            !string.Equals(property.TouristZoneSlug, criteria.TouristZoneSlug, StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }
        if (!VietnameseTextNormalizer.Matches(property.Address, criteria.District))
        {
            return false;
        }

        return VietnameseTextNormalizer.Matches(property.City, criteria.DestinationKeyword) ||
               VietnameseTextNormalizer.Matches(property.Address, criteria.DestinationKeyword) ||
               VietnameseTextNormalizer.Matches(property.Name, criteria.DestinationKeyword);
    }

    /// <summary>Computes a distance if both the requested origin and property have usable coordinates.</summary>
    /// <param name="origin">The optional validated search origin or guest GPS point.</param>
    /// <param name="property">A candidate property with its stored coordinates.</param>
    /// <returns>The distance in metres, when calculable.</returns>
    private static double? GetDistance(AiChatLocation? origin, Property property) =>
        origin is { Latitude: >= -90 and <= 90, Longitude: >= -180 and <= 180 } &&
        property.Latitude is >= -90 and <= 90 && property.Longitude is >= -180 and <= 180
            ? GeoProximityHelper.CalculateDistanceMeters(
                origin.Latitude, origin.Longitude, property.Latitude.Value, property.Longitude.Value)
            : null;
}
