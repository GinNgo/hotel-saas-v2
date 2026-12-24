using System;
using System.Collections.Generic;
using HotelSaas.Application.Public.DTOs;

namespace HotelSaas.Application.Ai.DTOs;

public sealed class AiSmartSearchRequest
{
    public string Query { get; set; } = string.Empty;
    public double? UserLatitude { get; set; }
    public double? UserLongitude { get; set; }
}

public sealed class AiConciergeRequest
{
    public string Message { get; set; } = string.Empty;
    public string? PropertySlug { get; set; }
}

/// <summary>Returns the concierge reply, extracted criteria and database-backed room cards.</summary>
public sealed class AiConciergeResponse
{
    /// <summary>Gets or sets the classified intent of the latest message.</summary>
    public string Intent { get; set; } = string.Empty;
    /// <summary>Gets or sets the Vietnamese reply for the guest.</summary>
    public string Reply { get; set; } = string.Empty;
    /// <summary>Gets or sets the legacy criteria projection.</summary>
    public DetectedCriteriaDto DetectedCriteria { get; set; } = new();
    /// <summary>Gets or sets the verified room cards under the existing JSON field.</summary>
    public List<SuggestedRoomCardDto> SuggestedRooms { get; set; } = new();
    /// <summary>Gets or sets the criteria applied to the inventory search.</summary>
    public AiSmartExtractedFiltersDto ExtractedFilters { get; set; } = new();
    /// <summary>Gets the same verified cards under the recommendations JSON field.</summary>
    public List<SuggestedRoomCardDto> RecommendedRooms => SuggestedRooms;
    /// <summary>Gets or sets the provider model for a completed Gemini reply or the fallback identifier.</summary>
    public string ModelUsed { get; set; } = "rule-fallback";
    /// <summary>Gets or sets whether rules generated the reply.</summary>
    public bool IsFallback { get; set; } = true;
}

public sealed class DetectedCriteriaDto
{
    public string? City { get; set; }
    public int? MinGuests { get; set; }
    public List<string> Amenities { get; set; } = new();
}

/// <summary>Represents an eligible room type and its database-backed booking details.</summary>
public sealed class SuggestedRoomCardDto
{
    public Guid RoomTypeId { get; set; }
    public string RoomTypeName { get; set; } = string.Empty;
    public string PropertySlug { get; set; } = string.Empty;
    public string PropertyName { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public int StandardOccupancy { get; set; }
    public int MaxOccupancy { get; set; }
    public decimal BasePriceNight { get; set; }
    public string Description { get; set; } = string.Empty;
    /// <summary>Gets or sets the identifier of the property that owns the room type.</summary>
    public Guid PropertyId { get; set; }
    /// <summary>Gets or sets the stored property address used for map links.</summary>
    public string Address { get; set; } = string.Empty;
    /// <summary>Gets or sets the stored latitude of the property.</summary>
    public double? Latitude { get; set; }
    /// <summary>Gets or sets the stored longitude of the property.</summary>
    public double? Longitude { get; set; }
    /// <summary>Gets or sets the formatted distance from the searched location, when known.</summary>
    public string? DistanceFormatted { get; set; }
    /// <summary>Gets or sets the representative room type image URL, when configured.</summary>
    public string? ImageUrl { get; set; }
    /// <summary>Gets or sets the number of bookable physical rooms for the requested stay.</summary>
    /// <remarks>A missing value means the request did not specify a complete stay.</remarks>
    public int? AvailableRooms { get; set; }
    /// <summary>Gets or sets the applicable first-night unit price in VND.</summary>
    public decimal? NightlyPrice { get; set; }
    /// <summary>Reference package for hourly stays. Exact times and availability still require a quote.</summary>
    public HourlyPackageDto? HourlyPackage { get; set; }
    /// <summary>Gets or sets the estimated stay total in VND, or the reference nightly price when dates are absent.</summary>
    public decimal? EstimatedPrice { get; set; }
    /// <summary>Gets or sets the configured bed type.</summary>
    public string? BedType { get; set; }
    /// <summary>Gets or sets the configured room area in square metres.</summary>
    public decimal? SquareMeters { get; set; }
    /// <summary>Gets or sets a reason derived from verified room capacity or availability.</summary>
    public string MatchReason { get; set; } = string.Empty;
}

/// <summary>Verified VND rate for the local arrival date or today's business date.</summary>
public sealed record HourlyPackageDto(DateOnly RateDate, int FirstHours, decimal FirstHoursPrice, decimal AdditionalHourPrice);

public sealed class AiUsageStatusDto
{
    public string TierName { get; set; } = string.Empty;
    public int MonthlyQuota { get; set; }
    public int UsedCount { get; set; }
    public int RemainingCount { get; set; }
    public bool IsLimitReached { get; set; }
}

public sealed class AiChatRequest
{
    public string? Message { get; set; }
    public List<AiChatHistoryMessage>? Messages { get; set; }
    public AiChatLocation? Location { get; set; }
}

public sealed class AiChatHistoryMessage
{
    public string? Role { get; set; }
    public string? Content { get; set; }
}

public sealed class AiChatLocation
{
    public double Latitude { get; set; }
    public double Longitude { get; set; }
}

/// <summary>Returns a grounded conversation reply and its navigation data.</summary>
public sealed class AiChatResponse
{
    /// <summary>Optional private booking reference. Reading the booking requires a fresh ownership check.</summary>
    [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
    public Guid? GuestBookingId { get; set; }
    /// <summary>UTC retention deadline for a saved guest conversation.</summary>
    [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
    public DateTime? ConversationExpiresAt { get; set; }
    /// <summary>Locally curated illustrations for a destination question, never URLs supplied by the model.</summary>
    public List<AiDestinationImage> DestinationImages { get; set; } = [];
    /// <summary>Gets or sets the Vietnamese reply text.</summary>
    public string Text { get; set; } = string.Empty;
    /// <summary>Gets or sets the map links built from matched properties.</summary>
    public List<AiChatGroundingChunk> GroundingChunks { get; set; } = new();
    /// <summary>Gets or sets verified room recommendations.</summary>
    public List<SuggestedRoomCardDto> RecommendedRooms { get; set; } = new();
    /// <summary>Gets or sets the criteria applied to the inventory search.</summary>
    public AiSmartExtractedFiltersDto ExtractedFilters { get; set; } = new();
    /// <summary>Gets or sets the provider model for a completed Gemini reply or the fallback identifier.</summary>
    public string ModelUsed { get; set; } = "rule-fallback";
    /// <summary>Gets or sets whether rules generated the reply.</summary>
    public bool IsFallback { get; set; } = true;
}

public sealed record AiDestinationImage(string Slug, string Url, string Alt, string Source, bool Illustrative);

public sealed class AiChatGroundingChunk
{
    public AiChatMapsChunk? Maps { get; set; }
}

public sealed class AiChatMapsChunk
{
    public string? Title { get; set; }
    public string? Uri { get; set; }
}

public sealed record ApplyDynamicPricingRequest(
    Guid RoomTypeId,
    decimal NightlyPrice,
    Guid? PropertyId = null,
    DateOnly? EffectiveFrom = null,
    DateOnly? EffectiveTo = null,
    int? FirstHours = null,
    decimal? FirstHoursPrice = null,
    decimal? AdditionalHourPrice = null,
    string? Currency = null,
    string? ChangeReason = null
);
