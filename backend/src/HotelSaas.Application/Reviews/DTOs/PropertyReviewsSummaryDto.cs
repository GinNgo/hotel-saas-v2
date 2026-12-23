using System;
using System.Collections.Generic;

namespace HotelSaas.Application.Reviews.DTOs;

/// <summary>
/// Aggregated review statistics and review list for an accommodation property.
/// </summary>
public sealed class PropertyReviewsSummaryDto
{
    public Guid PropertyId { get; set; }
    public string PropertyName { get; set; } = string.Empty;
    public string PropertySlug { get; set; } = string.Empty;
    public double AverageRating { get; set; }
    public int TotalReviews { get; set; }
    public double CleanlinessAverage { get; set; }
    public double LocationAverage { get; set; }
    public double ServiceAverage { get; set; }
    public double ValueAverage { get; set; }

    /// <summary>
    /// Rating distribution count per star: keys 1 to 5.
    /// </summary>
    public Dictionary<int, int> RatingDistribution { get; set; } = new()
    {
        { 5, 0 },
        { 4, 0 },
        { 3, 0 },
        { 2, 0 },
        { 1, 0 }
    };

    /// <summary>Published reviews matching all filters, before pagination.</summary>
    public int MatchedReviews { get; set; }

    /// <summary>Available room types across the entire published review set.</summary>
    public List<ReviewRoomTypeDto> RoomTypes { get; set; } = [];

    /// <summary>Up to twelve photos matching the filters, independent of the page.</summary>
    public Guid[] GalleryPhotoIds { get; set; } = [];

    public List<GuestReviewDto> Reviews { get; set; } = new();
}

public sealed record ReviewRoomTypeDto(Guid Id, string Name);
