using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Ai.Common;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Public.Queries.GetPublicProperties;
using HotelSaas.Application.Public.Services;
using HotelSaas.Domain.Enums;
using MediatR;

namespace HotelSaas.Application.Ai.Queries.ProcessAiSmartSearch;

/// <summary>
/// Resolves natural-language filters and applies them to the existing public discovery query.
/// </summary>
/// <remarks>The provider can interpret user criteria. Public discovery supplies all property data.</remarks>
public sealed class ProcessAiSmartSearchQueryHandler : IRequestHandler<ProcessAiSmartSearchQuery, AiSmartSearchResponseDto>
{
    private readonly ISender _mediator;
    private readonly ILocationLookupService _locationService;
    private readonly IGeminiAiClient? _gemini;

    /// <summary>Initializes public Smart Search with its location catalog and optional intent provider.</summary>
    /// <param name="mediator">Dispatches the existing public properties query.</param>
    /// <param name="locationService">Resolves authoritative destination identifiers.</param>
    /// <param name="gemini">Optional provider for structured extraction with deterministic fallback.</param>
    public ProcessAiSmartSearchQueryHandler(ISender mediator, ILocationLookupService locationService, IGeminiAiClient? gemini = null)
    {
        _mediator = mediator ?? throw new ArgumentNullException(nameof(mediator));
        _locationService = locationService ?? throw new ArgumentNullException(nameof(locationService));
        _gemini = gemini;
    }

    /// <summary>Returns matching public properties and filter suggestions derived from the current query.</summary>
    /// <param name="request">The user's natural-language query and optional map coordinates.</param>
    /// <param name="cancellationToken">Cancels intent extraction and public discovery when the caller disconnects.</param>
    /// <returns>The applied criteria and property matches, with the intent provider outcome.</returns>
    /// <remarks>An explicit price ceiling excludes missing prices and never widens an empty result set.</remarks>
    public async Task<AiSmartSearchResponseDto> Handle(ProcessAiSmartSearchQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Query))
        {
            throw new BadRequestException("ERR_EMPTY_QUERY", "Truy vấn tìm kiếm không được để trống.");
        }

        var rawQuery = AiHelper.SanitizePrompt(request.Query);
        var normQuery = VietnameseTextNormalizer.Normalize(rawQuery);

        var rules = AiHelper.ExtractSmartSearchCriteria(_locationService, rawQuery, normQuery, completeStay: false);
        var (extracted, _, call) = await AiIntentExtractor.ExtractAsync(
            _gemini, _locationService, rawQuery, rules, rules, cancellationToken);
        AiHelper.CompleteStay(extracted);

        var hasStructuredDestination = extracted.ProvinceCode is not null ||
                                       extracted.LandmarkSlug is not null ||
                                       extracted.TouristZoneSlug is not null;

        var query = new GetPublicPropertiesQuery(
            Search: null,
            DestinationKeyword: hasStructuredDestination ? null : extracted.DestinationKeyword,
            PropertyTypes: extracted.PropertyTypes.Count > 0 ? extracted.PropertyTypes : null,
            RentalType: extracted.RentalType,
            TouristZoneSlug: extracted.LandmarkSlug is null ? extracted.TouristZoneSlug : null,
            LandmarkSlug: extracted.LandmarkSlug,
            MaxDistanceKm: null,
            MaxDistanceMeters: extracted.MaxDistanceMeters,
            UserLatitude: request.UserLatitude,
            UserLongitude: request.UserLongitude,
            ProvinceCode: extracted.ProvinceCode,
            MinPrice: extracted.MinPrice,
            MaxPrice: extracted.MaxPrice,
            Guests: extracted.MinGuests,
            CheckInDate: extracted.CheckIn,
            CheckOutDate: extracted.CheckOut,
            OnlyPublished: true);

        IReadOnlyList<PublicPropertyDto> properties = extracted.CheckIn is { } arrival &&
                                                      extracted.CheckOut is { } departure &&
                                                      departure <= arrival
            ? Array.Empty<PublicPropertyDto>()
            : await _mediator.Send(query, cancellationToken);

        if (extracted.MaxPrice is { } maxPrice)
        {
            properties = properties
                .Where(p => p.StartingPrice is > 0 && p.StartingPrice.Value <= maxPrice)
                .ToList();
        }

        // Discovery can append nearby alternatives. Don't count those as exact AI matches.
        if (extracted.LandmarkSlug is not null && extracted.MaxDistanceMeters is { } radius)
        {
            properties = properties.Where(p => p.DistanceMeters is { } meters && meters <= radius).ToList();
        }

        LandmarkDto? matchedLandmark = null;
        if (!string.IsNullOrWhiteSpace(extracted.LandmarkSlug))
        {
            matchedLandmark = _locationService.GetLandmarkBySlug(extracted.LandmarkSlug);
        }

        var chips = GeoProximityHelper.BuildSmartFilterChips(
            properties,
            queryKeyword: extracted.DestinationName,
            targetLandmark: matchedLandmark,
            currentRentalType: extracted.RentalType);

        var summary = BuildSmartSearchSummary(extracted, properties.Count, matchedLandmark);

        return new AiSmartSearchResponseDto
        {
            Query = rawQuery,
            SummaryMessage = summary,
            ExtractedFilters = extracted,
            SuggestedFilterChips = chips,
            Properties = properties,
            TotalResults = properties.Count,
            ModelUsed = call is { Success: true } ? call.ModelUsed : "rule-fallback",
            IsFallback = call is not { Success: true }
        };
    }

    /// <summary>Summarizes the actual public search result without implying unrequested availability checks.</summary>
    /// <param name="criteria">The filters applied to discovery.</param>
    /// <param name="resultCount">The number of properties returned after filtering.</param>
    /// <param name="matchedLandmark">The exact catalog landmark, when used.</param>
    /// <returns>A Vietnamese summary grounded in the filters and result count.</returns>
    private static string BuildSmartSearchSummary(
        AiSmartExtractedFiltersDto criteria,
        int resultCount,
        LandmarkDto? matchedLandmark)
    {
        var dest = matchedLandmark != null && criteria.MaxDistanceMeters is { } radius
            ? $"trong bán kính {radius:0.##} m quanh {matchedLandmark.Name}"
            : $"tại {criteria.DestinationName ?? "hệ thống"}";

        var modeStr = criteria.RentalType switch
        {
            RentalType.Hourly => "thuê theo giờ",
            RentalType.Overnight => "thuê qua đêm",
            RentalType.Daily => "thuê theo ngày",
            _ => "lưu trú linh hoạt"
        };

        var priceNote = criteria.MaxPrice is { } price
            ? $", tối đa {price.ToString("N0", System.Globalization.CultureInfo.GetCultureInfo("vi-VN"))}đ"
            : "";
        if (criteria.CheckIn is { } arrival && criteria.CheckOut is { } departure && departure <= arrival)
        {
            return "Ngày trả phòng cần sau ngày nhận phòng. Quý khách vui lòng kiểm tra lại khoảng ngày lưu trú.";
        }

        if (resultCount > 0)
        {
            return $"Dạ chào Quý khách! Em đã tìm thấy {resultCount} cơ sở lưu trú phù hợp {dest} ({modeStr}{priceNote}). " +
                   "Quý khách có thể dùng các gợi ý bộ lọc bên dưới để thu hẹp kết quả.";
        }

        return $"Dạ, em chưa tìm thấy cơ sở lưu trú phù hợp {dest} ({modeStr}{priceNote}). " +
               "Quý khách có thể thử thay đổi khu vực, ngày lưu trú hoặc mức giá.";
    }
}
