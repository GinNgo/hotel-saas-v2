using System;
using System.Collections.Generic;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Public.DTOs;

/// <summary>
/// Extracted criteria from natural language queries.
/// </summary>
public sealed class AiSmartExtractedFiltersDto
{
    public RentalType? RentalType { get; set; }
    public string? DestinationKeyword { get; set; }
    /// <summary>The display name of the resolved destination, independent of the search filter.</summary>
    public string? DestinationName { get; set; }
    public string? ProvinceCode { get; set; }
    /// <summary>The district or town explicitly requested by the user, if specified.</summary>
    public string? District { get; set; }
    public string? TouristZoneSlug { get; set; }
    public string? LandmarkSlug { get; set; }
    public string? LandmarkName { get; set; }
    public List<PropertyType> PropertyTypes { get; set; } = new();
    public int? MinGuests { get; set; }
    /// <summary>The optional minimum acceptable price in VND.</summary>
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    /// <summary>The requested arrival date in Vietnam's business timezone.</summary>
    public DateOnly? CheckIn { get; set; }
    /// <summary>The requested departure date, exclusive for the overnight stay.</summary>
    public DateOnly? CheckOut { get; set; }
    public double? MaxDistanceMeters { get; set; }
    public List<string> Amenities { get; set; } = new();
}

/// <summary>
/// Response payload for AI Smart Search containing zero-hallucination property results,
/// extracted criteria, dynamic filter chips, and natural Vietnamese summary.
/// </summary>
public sealed class AiSmartSearchResponseDto
{
    public string Query { get; set; } = string.Empty;
    public string SummaryMessage { get; set; } = string.Empty;
    public AiSmartExtractedFiltersDto ExtractedFilters { get; set; } = new();
    public List<SuggestedFilterChipDto> SuggestedFilterChips { get; set; } = new();
    public IReadOnlyList<PublicPropertyDto> Properties { get; set; } = new List<PublicPropertyDto>();
    public int TotalResults { get; set; }
    /// <summary>The Gemini model used for successful intent extraction, or the rule fallback identifier.</summary>
    public string ModelUsed { get; set; } = "rule-fallback";
    /// <summary>Whether deterministic rules supplied the filters without a successful provider extraction.</summary>
    public bool IsFallback { get; set; } = true;
}
