using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Utils;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Public.Queries.GetPublicProperties;
using HotelSaas.Application.Public.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Services;
using Xunit;

namespace HotelSaas.Application.Tests.Public;

public sealed class GeoProximityAndSmartFilterTests
{
    private readonly ILocationLookupService _locationService = new LocationLookupService();

    // ── 1. HAVERSINE DISTANCE ACCURACY TESTS ────────────────────────────────

    [Fact]
    public void CalculateDistanceMeters_ComputesAccurateMetersBetweenKnownCoordinates()
    {
        // Ben Thanh Market: 10.7725, 106.6980
        // Nguyen Hue Walking Street: 10.7745, 106.7036
        // Expected distance: ~650m - 700m
        var meters = GeoProximityHelper.CalculateDistanceMeters(10.7725, 106.6980, 10.7745, 106.7036);
        Assert.InRange(meters, 600.0, 750.0);

        var km = GeoProximityHelper.CalculateDistanceKm(10.7725, 106.6980, 10.7745, 106.7036);
        Assert.InRange(km, 0.6, 0.75);
    }

    [Theory]
    [InlineData(450.0, "Cách 450m")]
    [InlineData(999.0, "Cách 999m")]
    [InlineData(1000.0, "Cách 1.0km")]
    [InlineData(1850.0, "Cách 1.9km")]
    [InlineData(3200.0, "Cách 3.2km")]
    public void FormatDistance_FormatsMetersAndKilometersCorrectly(double meters, string expected)
    {
        var formatted = GeoProximityHelper.FormatDistance(meters);
        Assert.Equal(expected, formatted);
    }

    // ── 2. 3-LAYER AUTO-MATCHING OF NEARBY LANDMARKS ─────────────────────────

    [Fact]
    public void AutoMatchNearbyLandmarks_Layer1_GpsProximity_MatchesClosestLandmarksAndZone()
    {
        // Property in Vung Tau close to Bai Sau (10.3340, 107.0890)
        var property = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Khách sạn Biển Nhớ Vũng Tàu",
            Address = "12 Thùy Vân, Phường Thắng Tam",
            City = "Vũng Tàu",
            Latitude = 10.3345,
            Longitude = 107.0895,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        GeoProximityHelper.AutoMatchNearbyLandmarks(property, _locationService);

        Assert.False(string.IsNullOrWhiteSpace(property.NearbyLandmarksJson));
        Assert.Equal("vung-tau", property.TouristZoneSlug);
        Assert.Contains("Vũng Tàu", property.TouristZoneName ?? string.Empty);

        using var doc = JsonDocument.Parse(property.NearbyLandmarksJson);
        var root = doc.RootElement;
        Assert.True(root.GetArrayLength() > 0);

        var firstLandmark = root[0];
        Assert.True(firstLandmark.TryGetProperty("Name", out var nameProp));
        Assert.True(firstLandmark.TryGetProperty("DistanceMeters", out var distProp));
        Assert.InRange(distProp.GetDouble(), 0.0, 5000.0);
    }

    [Fact]
    public void AutoMatchNearbyLandmarks_Layer2_ProvinceSuggestsZoneWithoutInventingDistances()
    {
        // Property without GPS coordinates but located in Da Lat
        var property = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Homestay Mộng Mơ",
            Address = "Khu Hòa Bình",
            City = "Đà Lạt",
            Latitude = null,
            Longitude = null,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        GeoProximityHelper.AutoMatchNearbyLandmarks(property, _locationService, provinceCode: "68");

        Assert.Null(property.NearbyLandmarksJson);
        Assert.Equal("da-lat", property.TouristZoneSlug);
    }

    [Fact]
    public void AutoMatchNearbyLandmarks_Layer3_AddressTextDoesNotInventDistances()
    {
        // Property with no coordinates and no province code, but address states "Chợ Bến Thành"
        var property = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Khách Sạn Sài Gòn Phố",
            Address = "150 Lê Lợi, gần Chợ Bến Thành",
            City = "",
            Latitude = null,
            Longitude = null,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        GeoProximityHelper.AutoMatchNearbyLandmarks(property, _locationService);

        Assert.Null(property.NearbyLandmarksJson);
    }

    // ── 3. UNACCENTED LANDMARK QUERY MATCHING ────────────────────────────────

    [Theory]
    [InlineData("nha nghi gan bai sau vung tau gia re", "bai-sau-vung-tau", "vung-tau")]
    [InlineData("khach san gan cho dem da lat", "cho-dem-da-lat", "da-lat")]
    [InlineData("homestay ho tuyen lam", "ho-tuyen-lam", "da-lat")]
    [InlineData("resort bai chay ha long", "bai-chay-ha-long", "ha-long")]
    [InlineData("khach san gan bien my khe da nang", "bai-bien-my-khe", "da-nang")]
    public void UnaccentedLandmarkQuery_ResolvesTargetLandmarkAndTouristZone(
        string userQuery, string expectedLandmarkSlug, string expectedZoneSlug)
    {
        var landmarks = _locationService.SearchLandmarks(userQuery);
        Assert.NotEmpty(landmarks);

        var matched = landmarks.FirstOrDefault(l => l.Slug == expectedLandmarkSlug);
        Assert.NotNull(matched);
        Assert.Equal(expectedZoneSlug, matched.TouristZoneSlug);
    }

    [Fact]
    public void VietnameseTextNormalizer_MatchesFlexibleLandmarkVariations()
    {
        Assert.True(VietnameseTextNormalizer.Matches("nha nghi gan bai sau vung tau gia re", "Bãi Sau"));
        Assert.True(VietnameseTextNormalizer.Matches("KHACH SAN CHO BEN THANH", "cho ben thanh"));
        Assert.True(VietnameseTextNormalizer.Matches("Khách sạn gần Hồ Hoàn Kiếm Hà Nội", "Hồ Hoàn Kiếm"));
        Assert.True(VietnameseTextNormalizer.Matches("Khu vực gần Hồ Gươm (Hồ Hoàn Kiếm)", "Hồ Gươm"));
    }

    // ── 4. SMART FILTER CHIPS GENERATION (ZERO-HALLUCINATION) ───────────────

    [Fact]
    public void BuildSmartFilterChips_GeneratesAuthoritativeChipsFromRealResults()
    {
        var sampleProperties = new List<PublicPropertyDto>
        {
            new PublicPropertyDto
            {
                Id = Guid.NewGuid(),
                Name = "Khách sạn Biển Đẹp",
                StartingPrice = 250000m,
                StarRating = 4,
                AllowHourlyBooking = true,
                AllowOvernightBooking = true,
                NearbyLandmarks = new List<PublicLandmarkDistanceDto>
                {
                    new PublicLandmarkDistanceDto("Bãi Sau Vũng Tàu", "Beach", 0.3, "Cách 300m")
                }
            },
            new PublicPropertyDto
            {
                Id = Guid.NewGuid(),
                Name = "Nhà nghỉ Hoàng Gia",
                StartingPrice = 180000m,
                StarRating = 3,
                AllowHourlyBooking = true,
                AllowOvernightBooking = false,
                NearbyLandmarks = new List<PublicLandmarkDistanceDto>
                {
                    new PublicLandmarkDistanceDto("Bãi Sau Vũng Tàu", "Beach", 0.8, "Cách 800m")
                }
            }
        };

        var targetLandmark = _locationService.GetLandmarkBySlug("bai-sau-vung-tau");
        var chips = GeoProximityHelper.BuildSmartFilterChips(sampleProperties, targetLandmark: targetLandmark);

        Assert.NotEmpty(chips);
        Assert.Contains(chips, c => c.FilterKey == "maxDistanceMeters" && Convert.ToInt32(c.FilterValue) == 1000);
        Assert.Contains(chips, c => c.Category == "price");
        Assert.Contains(chips, c => c.Category == "rating" && Convert.ToInt32(c.FilterValue) == 4);
    }

    // ── 5. SMART RADIUS FALLBACK IN GETPUBLICPROPERTIESQUERY ─────────────────

    [Fact]
    public async Task GetPublicProperties_RadiusUsesExactDistanceBeforeRoundingDisplay()
    {
        // At constant longitude the arc length is R times the latitude difference in radians.
        const double latitude = 10.7769;
        const double longitude = 106.7009;
        Property Hotel(string code, double metres) => new()
        {
            Id = Guid.NewGuid(),
            Name = code,
            Code = code,
            Slug = code,
            Address = "Hồ Chí Minh",
            City = "Hồ Chí Minh",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active,
            Latitude = latitude + metres * 180 / (Math.PI * 6_371_000),
            Longitude = longitude
        };

        var inside = Hotel("near", 499.6);
        var outside = Hotel("far", 500.4);
        var context = new GetPublicPropertiesSyntheticTests.TestApplicationDbContext(new[] { outside, inside });
        var handler = new GetPublicPropertiesQueryHandler(context, _locationService);

        var results = await handler.Handle(new GetPublicPropertiesQuery(
            UserLatitude: latitude, UserLongitude: longitude, MaxDistanceMeters: 500), CancellationToken.None);

        Assert.Equal(2, results.Count);
        var nearby = results.Single(r => r.Id == inside.Id);
        var expanded = results.Single(r => r.Id == outside.Id);
        Assert.Equal(500.0, nearby.DistanceMeters);
        Assert.Equal(500.0, expanded.DistanceMeters);
        Assert.Equal("Cách 500m", nearby.DistanceFormatted);
        Assert.Equal(nearby.DistanceFormatted, expanded.DistanceFormatted);
        Assert.False(nearby.IsExpandedNearbySuggestion);
        Assert.True(expanded.IsExpandedNearbySuggestion);
    }

    [Fact]
    public void LandmarkAndGpsDistances_UseTheSameEarthRadius()
    {
        // Same meridian, one degree north.
        var expectedKm = 6_371 * Math.PI / 180;
        var actualKm = GetPublicPropertiesQueryHandler.CalculateDistanceKm(10.0, 106.0, 11.0, 106.0);
        Assert.Equal(expectedKm, actualKm, 8);
    }

    [Fact]
    public async Task GetPublicProperties_TriggersSmartRadiusFallback_WhenNarrowRadiusYieldsLessThan2Properties()
    {
        // Target landmark: Bãi Sau Vũng Tàu (~10.3340, 107.0890)
        // Prop 1 is very close (~400m)
        // Prop 2 is further away (~2500m)
        var prop1 = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Khách sạn Sát Bãi Sau",
            Code = "BS01",
            Slug = "khach-san-sat-bai-sau",
            Address = "10 Thùy Vân, Vũng Tàu",
            City = "Vũng Tàu",
            Latitude = 10.3350,
            Longitude = 107.0895,
            TouristZoneSlug = "vung-tau",
            TouristZoneName = "Vũng Tàu",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        var prop2 = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Khách sạn Trung Tâm Vũng Tàu",
            Code = "BS02",
            Slug = "khach-san-trung-tam-vung-tau",
            Address = "25 Lê Lợi, Vũng Tàu",
            City = "Vũng Tàu",
            Latitude = 10.3550,
            Longitude = 107.0750,
            TouristZoneSlug = "vung-tau",
            TouristZoneName = "Vũng Tàu",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        var context = new GetPublicPropertiesSyntheticTests.TestApplicationDbContext(new[] { prop1, prop2 });
        var handler = new GetPublicPropertiesQueryHandler(context, _locationService);

        // Search for Bãi Sau with strict maxDistanceMeters = 500m
        // Normally only prop1 is <= 500m (count = 1 < 2), so nearby suggestions are allowed up to 50 km
        var query = new GetPublicPropertiesQuery(
            DestinationKeyword: "Bãi Sau Vũng Tàu",
            MaxDistanceMeters: 500);

        var results = await handler.Handle(query, CancellationToken.None);

        Assert.True(results.Count >= 2);
        // Prop1 within narrow radius should not be marked as expanded
        var r1 = results.First(p => p.Id == prop1.Id);
        Assert.False(r1.IsExpandedNearbySuggestion);

        // Prop2 which was pulled in by the fallback should have IsExpandedNearbySuggestion = true
        var r2 = results.First(p => p.Id == prop2.Id);
        Assert.True(r2.IsExpandedNearbySuggestion);
    }

    [Theory]
    [InlineData(null)]
    [InlineData(1000.0)]
    public async Task GetPublicProperties_PureGpsFarFromAllProperties_ReturnsEmpty(double? radiusMeters)
    {
        var hcmProp = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Khách sạn Quận 1",
            Code = "SG01",
            Slug = "khach-san-quan-1",
            Address = "10 Lê Lợi, Quận 1, TP.HCM",
            City = "TP. Hồ Chí Minh",
            Latitude = 10.7745,
            Longitude = 106.7036,
            TouristZoneSlug = "quan-1-tphcm",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        var daLatProp = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Resort Đà Lạt",
            Code = "DL01",
            Slug = "resort-da-lat",
            Address = "1 Hồ Tùng Mậu, Đà Lạt",
            City = "Đà Lạt",
            Latitude = 11.9404,
            Longitude = 108.4452,
            TouristZoneSlug = "da-lat",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        var context = new GetPublicPropertiesSyntheticTests.TestApplicationDbContext(new[] { hcmProp, daLatProp });
        var handler = new GetPublicPropertiesQueryHandler(context, _locationService);

        // User GPS in Bảo Lộc / Di Linh (~11.55, 107.80), >50km from both HCM and Đà Lạt
        var query = new GetPublicPropertiesQuery(
            UserLatitude: 11.55,
            UserLongitude: 107.80,
            MaxDistanceMeters: radiusMeters,
            SortBy: "distance_asc");

        var results = await handler.Handle(query, CancellationToken.None);

        Assert.Empty(results);
    }

    [Theory]
    [InlineData(false, 0, 4)]
    [InlineData(false, 1, 4)]
    [InlineData(false, 2, 0)]
    [InlineData(true, 1, 4)]
    [InlineData(true, 2, 0)]
    public async Task GetPublicProperties_ExpansionKeepsOnlyFourClosestLocalSuggestions(
        bool useLandmark, int directCount, int expectedSuggestions)
    {
        var landmark = _locationService.GetLandmarkBySlug("bai-sau-vung-tau")!;
        Property Hotel(int metres) => new()
        {
            Id = Guid.NewGuid(),
            Name = $"Hotel {metres}",
            Code = $"H{metres}",
            Slug = $"hotel-{metres}",
            Address = "Thùy Vân",
            City = "Vũng Tàu",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active,
            Latitude = landmark.Latitude + metres * 180 / (Math.PI * 6_371_000),
            Longitude = landmark.Longitude
        };

        var properties = new[] { 70_000, 12_000, 10_000, 8_000, 6_000, 4_000 }
            .Concat(new[] { 200, 400 }.Take(directCount))
            .Select(Hotel)
            .ToArray();
        var context = new GetPublicPropertiesSyntheticTests.TestApplicationDbContext(properties);
        var handler = new GetPublicPropertiesQueryHandler(context, _locationService);
        var query = new GetPublicPropertiesQuery(
            LandmarkSlug: useLandmark ? landmark.Slug : null,
            UserLatitude: useLandmark ? null : landmark.Latitude,
            UserLongitude: useLandmark ? null : landmark.Longitude,
            MaxDistanceKm: 1,
            Page: 1,
            PageSize: 10,
            SortBy: "distance_asc");

        var results = Assert.IsType<PagedPropertyList>(await handler.Handle(query, CancellationToken.None));
        Assert.Equal(directCount + expectedSuggestions, results.TotalCount);
        Assert.Equal(results.TotalCount, results.Count);
        Assert.All(results.Take(directCount), p => Assert.False(p.IsExpandedNearbySuggestion));
        Assert.All(results.Skip(directCount), p => Assert.True(p.IsExpandedNearbySuggestion));
        Assert.Equal(new double?[] { 4000, 6000, 8000, 10_000 }.Take(expectedSuggestions),
            results.Skip(directCount).Select(p => p.DistanceMeters));
    }

    [Fact]
    public async Task GetPublicProperties_ExpansionAppliesLocalLimitBeforeDisplayRounding()
    {
        const double latitude = 8.65;
        const double longitude = 106.60;
        Property Hotel(string code, double metres) => new()
        {
            Id = Guid.NewGuid(),
            Name = code,
            Code = code,
            Slug = code,
            Address = "Cà Mau",
            City = "Cà Mau",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active,
            Latitude = latitude + metres * 180 / (Math.PI * 6_371_000),
            Longitude = longitude
        };

        var inside = Hotel("inside", 49_999.6);
        var outside = Hotel("outside", 50_000.4);
        var context = new GetPublicPropertiesSyntheticTests.TestApplicationDbContext(new[] { outside, inside });
        var handler = new GetPublicPropertiesQueryHandler(context, _locationService);

        var results = await handler.Handle(new GetPublicPropertiesQuery(
            UserLatitude: latitude, UserLongitude: longitude, MaxDistanceMeters: 1000), CancellationToken.None);

        var suggestion = Assert.Single(results);
        Assert.True(suggestion.IsExpandedNearbySuggestion);
        Assert.Equal(inside.Id, suggestion.Id);
        Assert.Equal(50_000.0, suggestion.DistanceMeters);
    }

    [Fact]
    public async Task GetPublicProperties_PropertyWithoutCoordinates_ComputesDistanceFromTouristZone_WithoutMutatingDtoCoords()
    {
        var propNoCoords = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Grand Hotel Quận 1 (No Coords)",
            Code = "MAIN",
            Slug = "grand-hotel-no-coords",
            Address = "123 Đồng Khởi, Quận 1, TP.HCM",
            City = "Thành phố Hồ Chí Minh",
            Latitude = null,
            Longitude = null,
            TouristZoneSlug = "quan-1-tphcm",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        var context = new GetPublicPropertiesSyntheticTests.TestApplicationDbContext(new[] { propNoCoords });
        var handler = new GetPublicPropertiesQueryHandler(context, _locationService);

        var query = new GetPublicPropertiesQuery(
            UserLatitude: 10.7769,
            UserLongitude: 106.7009,
            SortBy: "distance_asc");

        var results = await handler.Handle(query, CancellationToken.None);

        var item = Assert.Single(results);
        Assert.Equal(propNoCoords.Id, item.Id);
        Assert.NotNull(item.DistanceMeters);
        Assert.Equal("Cùng khu vực (vị trí ước tính)", item.DistanceFormatted);
        Assert.Null(item.Latitude);
        Assert.Null(item.Longitude);
    }

    [Fact]
    public async Task GetPublicProperties_WhenGpsPlaceholderWithDistanceAsc_BypassesTextFilterAndPreservesExpandedOrdering()
    {
        // Arrange
        var closerProp = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Khách sạn Sát Bãi Sau",
            Code = "GPS01",
            Slug = "khach-san-sat-bai-sau-gps",
            Address = "10 Thùy Vân, Vũng Tàu",
            City = "Vũng Tàu",
            Latitude = 10.3350,
            Longitude = 107.0895,
            TouristZoneSlug = "vung-tau",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };
        var expandedProp = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Khách sạn Trung Tâm Vũng Tàu",
            Code = "GPS02",
            Slug = "khach-san-trung-tam-vt-gps",
            Address = "25 Lê Lợi, Vũng Tàu",
            City = "Vũng Tàu",
            Latitude = 10.3550,
            Longitude = 107.0750,
            TouristZoneSlug = "vung-tau",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        var context = new GetPublicPropertiesSyntheticTests.TestApplicationDbContext(new[] { expandedProp, closerProp });
        var handler = new GetPublicPropertiesQueryHandler(context, _locationService);
        var query = new GetPublicPropertiesQuery(
            DestinationKeyword: "Vị trí hiện tại",
            MaxDistanceMeters: 500,
            UserLatitude: 10.3340,
            UserLongitude: 107.0890,
            SortBy: "distance_asc");

        // Act
        var results = await handler.Handle(query, CancellationToken.None);

        // Assert
        Assert.Equal(2, results.Count);
        Assert.Equal(closerProp.Id, results[0].Id);
        Assert.False(results[0].IsExpandedNearbySuggestion);
        Assert.Equal(expandedProp.Id, results[1].Id);
        Assert.True(results[1].IsExpandedNearbySuggestion);
        Assert.True(results[0].DistanceMeters < results[1].DistanceMeters);
    }

    [Fact]
    public async Task GetPublicProperties_DistanceAsc_PrioritizesExactCoordWithin1500mOverZoneCenter0m_WithoutMutatingDtoCoords()
    {
        // Arrange: User GPS at Quan 1 center (10.7769, 106.7009)
        // 1. Un-geocoded Quan 1 property -> zone-center fallback gives DistanceMeters = 0, Latitude/Longitude = null
        var quan1ZoneCenterNoCoords = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Hotel Zone Center Quan 1",
            Code = "Q1NC",
            Slug = "hotel-zone-center-quan-1",
            Address = "100 Nguyễn Huệ, Quận 1, TP.HCM",
            City = "TP. Hồ Chí Minh",
            Latitude = null,
            Longitude = null,
            TouristZoneSlug = "quan-1-tphcm",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        // 2. Exact-coord property ~398m from (10.7769, 106.7009)
        var theReverie = new Property
        {
            Id = Guid.NewGuid(),
            Name = "The Reverie Saigon",
            Code = "REV1",
            Slug = "the-reverie-saigon",
            Address = "22-36 Nguyễn Huệ, Quận 1, TP.HCM",
            City = "TP. Hồ Chí Minh",
            Latitude = 10.77365,
            Longitude = 106.7024,
            TouristZoneSlug = "quan-1-tphcm",
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        // 3. Exact-coord property in Binh Duong ~10.9 km from (10.7769, 106.7009)
        var binhDuong = new Property
        {
            Id = Guid.NewGuid(),
            Name = "Binh Duong Garden Hotel",
            Code = "BD01",
            Slug = "binh-duong-garden-hotel",
            Address = "1 Đại lộ Bình Dương, Bình Dương",
            City = "Bình Dương",
            Latitude = 10.87455,
            Longitude = 106.7009,
            TouristZoneSlug = null,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            Status = PropertyStatus.Active
        };

        var context = new GetPublicPropertiesSyntheticTests.TestApplicationDbContext(
            new[] { quan1ZoneCenterNoCoords, binhDuong, theReverie });
        var handler = new GetPublicPropertiesQueryHandler(context, _locationService);
        var query = new GetPublicPropertiesQuery(
            UserLatitude: 10.7769,
            UserLongitude: 106.7009,
            SortBy: "distance_asc");

        // Act
        var results = await handler.Handle(query, CancellationToken.None);

        // Assert
        Assert.Equal(3, results.Count);

        Assert.Equal(theReverie.Id, results[0].Id);
        Assert.NotNull(results[0].DistanceMeters);
        Assert.InRange(results[0].DistanceMeters!.Value, 350.0, 450.0);
        Assert.NotNull(results[0].Latitude);
        Assert.NotNull(results[0].Longitude);

        Assert.Equal(quan1ZoneCenterNoCoords.Id, results[1].Id);
        Assert.Equal(0.0, results[1].DistanceMeters);
        Assert.Null(results[1].Latitude);
        Assert.Null(results[1].Longitude);

        Assert.Equal(binhDuong.Id, results[2].Id);
        Assert.NotNull(results[2].DistanceMeters);
        Assert.InRange(results[2].DistanceMeters!.Value, 10500.0, 11200.0);
    }
}
