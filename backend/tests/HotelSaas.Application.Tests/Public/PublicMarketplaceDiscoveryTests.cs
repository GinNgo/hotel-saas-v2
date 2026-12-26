using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Public.Queries.CalculatePublicQuote;
using HotelSaas.Application.Public.Queries.GetPublicBrands;
using HotelSaas.Application.Public.Queries.GetPublicProperties;
using HotelSaas.Application.Public.Queries.GetPublicPropertyBySlug;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Services;
using HotelSaas.WebApi.Controllers;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;

namespace HotelSaas.Application.Tests.Public;

public sealed class PublicMarketplaceDiscoveryTests
{
    private static readonly LocationLookupService LocationService = new();

    private sealed class MarketplaceFakeDbContext : IApplicationDbContext
    {
        private readonly DbSet<RoomType>? _roomTypes;
        private readonly DbSet<Room>? _rooms;
        private readonly DbSet<Reservation>? _reservations;

        public MarketplaceFakeDbContext(
            IEnumerable<Property> properties,
            IEnumerable<Tenant>? tenants = null,
            IEnumerable<RoomTypeRate>? rates = null,
            IEnumerable<GuestReview>? reviews = null,
            IEnumerable<RoomType>? roomTypes = null,
            IEnumerable<Room>? rooms = null,
            IEnumerable<Reservation>? reservations = null)
        {
            Properties = new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Property>(properties);
            Tenants = tenants != null
                ? new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Tenant>(tenants)
                : null!;
            RoomTypeRates = rates != null
                ? new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<RoomTypeRate>(rates)
                : new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<RoomTypeRate>(Array.Empty<RoomTypeRate>());
            GuestReviews = reviews != null
                ? new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<GuestReview>(reviews)
                : null!;
            _roomTypes = roomTypes != null
                ? new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<RoomType>(roomTypes)
                : null;
            _rooms = rooms != null
                ? new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Room>(rooms)
                : null;
            _reservations = reservations != null
                ? new GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Reservation>(reservations)
                : null;
        }

        public DbSet<Property> Properties { get; }
        public DbSet<Tenant> Tenants { get; }
        public DbSet<RoomTypeRate> RoomTypeRates { get; }
        public DbSet<GuestReview> GuestReviews { get; }

        public DbSet<User> Users => throw new NotImplementedException();
        public DbSet<RefreshToken> RefreshTokens => throw new NotImplementedException();
        public DbSet<AccessRole> AccessRoles => throw new NotImplementedException();
        public DbSet<PermissionFunction> PermissionFunctions => throw new NotImplementedException();
        public DbSet<RolePermission> RolePermissions => throw new NotImplementedException();
        public DbSet<TenantStaff> TenantStaffMembers => throw new NotImplementedException();
        public DbSet<RoomType> RoomTypes => _roomTypes ?? throw new NotImplementedException();
        public DbSet<Room> Rooms => _rooms ?? throw new NotImplementedException();
        public DbSet<Reservation> Reservations => _reservations ?? throw new NotImplementedException();
        public DbSet<Payment> Payments => throw new NotImplementedException();
        public DbSet<Subscription> Subscriptions { get; } = new HotelSaas.Application.Tests.Public.GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Subscription>([]);
        public DbSet<SubscriptionPlan> SubscriptionPlans => throw new NotImplementedException();
        public DbSet<SystemBanner> SystemBanners => throw new NotImplementedException();
        public DbSet<PropertySurchargePolicy> PropertySurchargePolicies => throw new NotImplementedException();
        public DbSet<RoomTypeRateAudit> RoomTypeRateAudits => throw new NotImplementedException();
        public DbSet<Invoice> Invoices => throw new NotImplementedException();
        public DbSet<InvoiceItem> InvoiceItems => throw new NotImplementedException();
        public DbSet<GuestLoyaltyMembership> GuestLoyaltyMemberships => throw new NotImplementedException();
        public DbSet<LoyaltyPointTransaction> LoyaltyPointTransactions => throw new NotImplementedException();
        public DbSet<TenantContract> TenantContracts => throw new NotImplementedException();
        public DbSet<PrintTemplateConfig> PrintTemplateConfigs => throw new NotImplementedException();
        public DbSet<SocialIdentity> SocialIdentities => throw new NotImplementedException();
        public DbSet<AiUsageLog> AiUsageLogs => throw new NotImplementedException();

        public Task<Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockUserRowAsync(Guid userId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<int> UpdateRoomStatusAtomicAsync(Guid roomId, Guid tenantId, Guid propertyId, RoomStatus expectedOldStatus, RoomStatus newStatus, DateTime updatedAtUtc, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
    }

    private sealed class RecordingSender : ISender
    {
        public object? LastRequest { get; private set; }

        public Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default)
        {
            LastRequest = request;
            object result = Array.Empty<PublicPropertyDto>();
            return Task.FromResult((TResponse)result);
        }

        public Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default) where TRequest : IRequest
        {
            LastRequest = request;
            return Task.CompletedTask;
        }

        public Task<object?> Send(object request, CancellationToken cancellationToken = default)
        {
            LastRequest = request;
            return Task.FromResult<object?>(null);
        }

        public IAsyncEnumerable<TResponse> CreateStream<TResponse>(IStreamRequest<TResponse> request, CancellationToken cancellationToken = default) =>
            throw new NotImplementedException();

        public IAsyncEnumerable<object?> CreateStream(object request, CancellationToken cancellationToken = default) =>
            throw new NotImplementedException();
    }

    [Fact]
    public async Task Handle_PopulatesTenantMetadataReviewsGalleryAndFiltersByTenantAndProvince()
    {
        var activeTenant = new Tenant
        {
            Id = Guid.NewGuid(),
            Name = "Việt Homestay & Boutique Stays",
            Slug = "viet-homestay-boutique",
            Status = TenantStatus.Active
        };
        var inactiveTenant = new Tenant
        {
            Id = Guid.NewGuid(),
            Name = "Suspended Brand",
            Slug = "suspended-brand",
            Status = TenantStatus.Suspended
        };

        var haNoiHomestayId = Guid.NewGuid();
        var daLatVillaId = Guid.NewGuid();

        var properties = new[]
        {
            new Property
            {
                Id = haNoiHomestayId,
                TenantId = activeTenant.Id,
                Name = "Lá Đỏ Phố Cổ Homestay",
                Code = "HN-HS",
                Slug = "la-do-pho-co-homestay",
                Address = "38 Hàng Bạc, Phường Hàng Bạc, Quận Hoàn Kiếm, Hà Nội",
                City = "Hà Nội",
                PropertyType = PropertyType.Homestay,
                StarRating = 4,
                TouristZoneSlug = "ha-noi-pho-co",
                TouristZoneName = "Hà Nội - Phố Cổ",
                Status = PropertyStatus.Active,
                ReviewStatus = PropertyReviewStatus.Approved,
                IsPublished = true
            },
            new Property
            {
                Id = daLatVillaId,
                TenantId = activeTenant.Id,
                Name = "Highland Pine Villas Đà Lạt",
                Code = "DL-VL",
                Slug = "highland-pine-villas-da-lat",
                Address = "12 Trần Hưng Đạo, Phường 10, TP. Đà Lạt, Lâm Đồng",
                City = "Đà Lạt",
                PropertyType = PropertyType.Villa,
                StarRating = 5,
                TouristZoneSlug = "da-lat",
                TouristZoneName = "Đà Lạt",
                Status = PropertyStatus.Active,
                ReviewStatus = PropertyReviewStatus.Approved,
                IsPublished = true
            },
            new Property
            {
                Id = Guid.NewGuid(),
                TenantId = inactiveTenant.Id,
                Name = "Suspended Property",
                Code = "SUSP",
                Slug = "suspended-property",
                Address = "1 Đường Láng, Phường Láng Hạ, Hà Nội",
                City = "Hà Nội",
                PropertyType = PropertyType.Hotel,
                StarRating = 3,
                Status = PropertyStatus.Active,
                ReviewStatus = PropertyReviewStatus.Approved,
                IsPublished = true
            }
        };

        var reviews = new[]
        {
            new GuestReview
            {
                Id = Guid.NewGuid(),
                OverallRating = 5,
                IsPublished = true,
                Reservation = new Reservation { PropertyId = haNoiHomestayId }
            },
            new GuestReview
            {
                Id = Guid.NewGuid(),
                OverallRating = 4,
                IsPublished = true,
                Reservation = new Reservation { PropertyId = haNoiHomestayId }
            },
            new GuestReview
            {
                Id = Guid.NewGuid(),
                OverallRating = 1,
                IsPublished = false,
                Reservation = new Reservation { PropertyId = haNoiHomestayId }
            }
        };

        var rates = new[]
        {
            new RoomTypeRate
            {
                Id = Guid.NewGuid(),
                PropertyId = haNoiHomestayId,
                FirstHoursPrice = 220000m,
                NightlyPrice = 680000m,
                IsActive = true
            }
        };

        var handler = new GetPublicPropertiesQueryHandler(
            new MarketplaceFakeDbContext(properties, new[] { activeTenant, inactiveTenant }, rates, reviews),
            LocationService);

        var haNoiCode = LocationService.GetProvinces()
            .First(p => p.Name.Contains("Hà Nội", StringComparison.OrdinalIgnoreCase)).Code;

        var filtered = await handler.Handle(
            new GetPublicPropertiesQuery(TenantSlug: "viet-homestay-boutique", ProvinceCode: haNoiCode),
            CancellationToken.None);

        var single = Assert.Single(filtered);
        Assert.Equal(haNoiHomestayId, single.Id);
        Assert.Equal(activeTenant.Id, single.TenantId);
        Assert.Equal("Việt Homestay & Boutique Stays", single.TenantBrandName);
        Assert.Equal("viet-homestay-boutique", single.TenantSlug);
        Assert.Equal(haNoiCode, single.ProvinceCode);
        Assert.Equal("Hà Nội", single.ProvinceName);
        Assert.Equal("Phường Hàng Bạc", single.WardName);
        Assert.Equal(4.5, single.RatingAverage);
        Assert.Equal(2, single.ReviewCount);
        Assert.Null(single.ImageUrl);
        Assert.Equal(string.Empty, single.ThumbnailUrl);
        Assert.Empty(single.GalleryUrls);
        Assert.Equal(220000m, single.HourlyStartingPrice);
        Assert.Equal(680000m, single.NightlyPriceOrStarting());

        // Suspended tenant must never match TenantSlug filter
        var suspendedResult = await handler.Handle(
            new GetPublicPropertiesQuery(TenantSlug: "suspended-brand"),
            CancellationToken.None);
        Assert.Empty(suspendedResult);

        // Zero-review 5-star property receives honest 0.0 rating and 0 reviewCount (never fabricated 4.9)
        var villaOnly = await handler.Handle(
            new GetPublicPropertiesQuery(PropertyTypes: new[] { PropertyType.Villa }),
            CancellationToken.None);
        var villa = Assert.Single(villaOnly);
        Assert.Equal(0.0, villa.RatingAverage);
        Assert.Equal(0, villa.ReviewCount);
        Assert.Equal(string.Empty, villa.ThumbnailUrl);
        Assert.Empty(villa.GalleryUrls);
        Assert.False(string.IsNullOrWhiteSpace(villa.ProvinceCode));
    }

    [Fact]
    public async Task GetPublicPropertyBySlug_PopulatesFullMarketplaceDtoAndHandlesNullOptionalDbSets()
    {
        var tenant = new Tenant
        {
            Id = Guid.NewGuid(),
            Name = "Urban Express Aparthotel & Motel",
            Slug = "urban-express-stays",
            Status = TenantStatus.Active
        };
        var propertyId = Guid.NewGuid();
        var property = new Property
        {
            Id = propertyId,
            TenantId = tenant.Id,
            Name = "Urban Express Suites Quận 1",
            Code = "UEM-Q1",
            Slug = "urban-express-suites-quan-1",
            Address = "78 Tôn Thất Đạm, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
            City = "TP. Hồ Chí Minh",
            PropertyType = PropertyType.Apartment,
            StarRating = 4,
            TaxRatePercent = 8.0m,
            ServiceFeeRatePercent = 5.0m,
            Latitude = 10.7721,
            Longitude = 106.7024,
            TouristZoneSlug = "quan-1-tphcm",
            TouristZoneName = "Trung Tâm Quận 1",
            AllowHourlyBooking = true,
            AllowOvernightBooking = true,
            AllowDailyBooking = false,
            Status = PropertyStatus.Active,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true
        };
        var rate = new RoomTypeRate
        {
            Id = Guid.NewGuid(),
            PropertyId = propertyId,
            FirstHoursPrice = 320000m,
            NightlyPrice = 1150000m,
            IsActive = true
        };
        var roomTypes = new[]
        {
            new RoomType
            {
                Id = Guid.NewGuid(),
                TenantId = tenant.Id,
                PropertyId = propertyId,
                Name = "Studio Suite",
                Code = "STD",
                BasePrice = 1150000m,
                MaxOccupancy = 2,
                ImageUrl = "https://cdn.example.vn/rooms/studio-suite.jpg"
            },
            new RoomType
            {
                Id = Guid.NewGuid(),
                TenantId = tenant.Id,
                PropertyId = propertyId,
                Name = "Penthouse",
                Code = "PTH",
                BasePrice = 2400000m,
                MaxOccupancy = 4,
                ImageUrl = "https://cdn.example.vn/rooms/penthouse.jpg"
            }
        };

        var handler = new GetPublicPropertyBySlugQueryHandler(
            new MarketplaceFakeDbContext(new[] { property }, new[] { tenant }, new[] { rate }, roomTypes: roomTypes),
            LocationService);

        var dto = await handler.Handle(new GetPublicPropertyBySlugQuery("urban-express-suites-quan-1"), CancellationToken.None);

        Assert.Equal(tenant.Id, dto.TenantId);
        Assert.Equal("Urban Express Aparthotel & Motel", dto.TenantBrandName);
        Assert.Equal("urban-express-stays", dto.TenantSlug);
        Assert.Equal(PropertyType.Apartment, dto.PropertyType);
        Assert.Equal("Căn hộ dịch vụ", dto.PropertyTypeName);
        Assert.Equal(4, dto.StarRating);
        Assert.Equal(0.0, dto.RatingAverage);
        Assert.Equal(0, dto.ReviewCount);
        Assert.Equal(8.0m, dto.TaxRatePercent);
        Assert.Equal(5.0m, dto.ServiceFeeRatePercent);
        Assert.Equal("Phường Bến Nghé", dto.WardName);
        Assert.False(string.IsNullOrWhiteSpace(dto.ProvinceCode));
        Assert.Equal(320000m, dto.HourlyStartingPrice);
        Assert.Equal(1150000m, dto.OvernightStartingPrice);
        Assert.Equal(1150000m, dto.StartingPrice);
        Assert.True(dto.AllowHourlyBooking);
        Assert.False(dto.AllowDailyBooking);
        Assert.Null(dto.ImageUrl);
        Assert.Equal("https://cdn.example.vn/rooms/studio-suite.jpg", dto.ThumbnailUrl);
        Assert.Equal(2, dto.GalleryUrls.Count);
        Assert.DoesNotContain(dto.GalleryUrls, u => u.Contains("unsplash.com", StringComparison.OrdinalIgnoreCase));
        Assert.NotEmpty(dto.NearbyLandmarks);

        // 1-arg constructor must still succeed when GuestReviews/RoomTypes are null or unimplemented
        var minimalHandler = new GetPublicPropertyBySlugQueryHandler(
            new MarketplaceFakeDbContext(new[] { property }, tenants: new[] { tenant }, rates: new[] { rate }, reviews: null));
        var minimalDto = await minimalHandler.Handle(new GetPublicPropertyBySlugQuery("urban-express-suites-quan-1"), CancellationToken.None);
        Assert.Equal(tenant.Name, minimalDto.TenantBrandName);
        Assert.Equal(tenant.Slug, minimalDto.TenantSlug);
        Assert.Equal(0.0, minimalDto.RatingAverage);
        Assert.Equal(string.Empty, minimalDto.ThumbnailUrl);
        Assert.Empty(minimalDto.GalleryUrls);
    }

    [Fact]
    public async Task Handle_ServerFiltersAndPagination_FilterByPriceGuestsDatesPublishedAndReturnPagedTotal()
    {
        var tenantId = Guid.NewGuid();
        var tenant = new Tenant { Id = tenantId, Name = "Honest Stays", Slug = "honest-stays", Status = TenantStatus.Active };

        var p1Id = Guid.NewGuid();
        var p2Id = Guid.NewGuid();
        var p3Id = Guid.NewGuid();
        var pDraftId = Guid.NewGuid();

        var properties = new[]
        {
            new Property { Id = p1Id, TenantId = tenantId, Name = "Alpha Budget", Code = "P1", Slug = "alpha", Address = "1 Lê Lợi", City = "Hà Nội", Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true },
            new Property { Id = p2Id, TenantId = tenantId, Name = "Beta Family", Code = "P2", Slug = "beta", Address = "2 Lê Lợi", City = "Hà Nội", Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true },
            new Property { Id = p3Id, TenantId = tenantId, Name = "Gamma Luxury", Code = "P3", Slug = "gamma", Address = "3 Lê Lợi", City = "Hà Nội", Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true },
            new Property { Id = pDraftId, TenantId = tenantId, Name = "Delta Draft", Code = "P4", Slug = "delta", Address = "4 Lê Lợi", City = "Hà Nội", Status = PropertyStatus.Active, IsPublished = false }
        };

        var rt1Id = Guid.NewGuid();
        var rt2Id = Guid.NewGuid();
        var rt3Id = Guid.NewGuid();
        var roomTypes = new[]
        {
            new RoomType { Id = rt1Id, TenantId = tenantId, PropertyId = p1Id, Name = "Single", Code = "S1", BasePrice = 300000m, MaxOccupancy = 1, ImageUrl = "https://cdn.example.vn/p1.jpg" },
            new RoomType { Id = rt2Id, TenantId = tenantId, PropertyId = p2Id, Name = "Family", Code = "F2", BasePrice = 800000m, MaxOccupancy = 4, ImageUrl = "https://cdn.example.vn/p2.jpg" },
            new RoomType { Id = rt3Id, TenantId = tenantId, PropertyId = p3Id, Name = "Suite", Code = "S3", BasePrice = 2500000m, MaxOccupancy = 4 }
        };

        var room1Id = Guid.NewGuid();
        var room2Id = Guid.NewGuid();
        var room3Id = Guid.NewGuid();
        var rooms = new[]
        {
            new Room { Id = room1Id, TenantId = tenantId, PropertyId = p1Id, RoomTypeId = rt1Id, RoomNumber = "101", IsActive = true },
            new Room { Id = room2Id, TenantId = tenantId, PropertyId = p2Id, RoomTypeId = rt2Id, RoomNumber = "201", IsActive = true },
            new Room { Id = room3Id, TenantId = tenantId, PropertyId = p3Id, RoomTypeId = rt3Id, RoomNumber = "301", IsActive = true }
        };

        var reservations = new[]
        {
            new Reservation
            {
                Id = Guid.NewGuid(),
                TenantId = tenantId,
                PropertyId = p3Id,
                RoomId = room3Id,
                CheckInDate = new DateOnly(2027, 5, 10),
                CheckOutDate = new DateOnly(2027, 5, 12),
                Status = ReservationStatus.Confirmed
            }
        };

        var rates = new[]
        {
            new RoomTypeRate { Id = Guid.NewGuid(), PropertyId = p1Id, RoomTypeId = rt1Id, NightlyPrice = 300000m, IsActive = true },
            new RoomTypeRate { Id = Guid.NewGuid(), PropertyId = p2Id, RoomTypeId = rt2Id, NightlyPrice = 800000m, IsActive = true },
            new RoomTypeRate { Id = Guid.NewGuid(), PropertyId = p3Id, RoomTypeId = rt3Id, NightlyPrice = 2500000m, IsActive = true },
            new RoomTypeRate { Id = Guid.NewGuid(), PropertyId = pDraftId, NightlyPrice = 500000m, IsActive = true }
        };

        var handler = new GetPublicPropertiesQueryHandler(
            new MarketplaceFakeDbContext(properties, new[] { tenant }, rates, null, roomTypes, rooms, reservations),
            LocationService);

        // A public client cannot opt out of the publication filter.
        foreach (var query in new[] { new GetPublicPropertiesQuery(), new GetPublicPropertiesQuery(OnlyPublished: false) })
        {
            var visible = await handler.Handle(query, CancellationToken.None);
            Assert.Equal(3, visible.Count);
            Assert.DoesNotContain(visible, p => p.Id == pDraftId);
        }

        var publishedOnly = await handler.Handle(new GetPublicPropertiesQuery(OnlyPublished: true), CancellationToken.None);
        Assert.Equal(3, publishedOnly.Count);
        Assert.DoesNotContain(publishedOnly, p => p.Id == pDraftId);

        // 2. MinPrice / MaxPrice filter
        var midRange = await handler.Handle(
            new GetPublicPropertiesQuery(MinPrice: 400000m, MaxPrice: 1000000m, OnlyPublished: true),
            CancellationToken.None);
        var midSingle = Assert.Single(midRange);
        Assert.Equal(p2Id, midSingle.Id);
        Assert.Equal("https://cdn.example.vn/p2.jpg", midSingle.ThumbnailUrl);

        // 3. Guests + CheckInDate/CheckOutDate excludes p1 (capacity 1 < 3) and p3 (booked 2027-05-10..12)
        var availFor3 = await handler.Handle(
            new GetPublicPropertiesQuery(
                Guests: 3,
                CheckInDate: new DateOnly(2027, 5, 10),
                CheckOutDate: new DateOnly(2027, 5, 12),
                OnlyPublished: true),
            CancellationToken.None);
        var availSingle = Assert.Single(availFor3);
        Assert.Equal(p2Id, availSingle.Id);

        // 4. Server-side pagination preserves TotalCount
        var page2 = await handler.Handle(
            new GetPublicPropertiesQuery(Page: 2, PageSize: 2, OnlyPublished: true, SortBy: "price_asc"),
            CancellationToken.None);
        var pagedList = Assert.IsType<PagedPropertyList>(page2);
        Assert.Equal(3, pagedList.TotalCount);
        var lastItem = Assert.Single(pagedList);
        Assert.Equal(p3Id, lastItem.Id);
    }

    [Fact]
    public async Task GetPublicBrandsQuery_AggregatesActiveBrandsWithHonestRatingsAndZeroStockMedia()
    {
        var activeBrand = new Tenant { Id = Guid.NewGuid(), Name = "Grand Hotel Group", Slug = "grand-hotel-group", Status = TenantStatus.Active };
        var emptyBrand = new Tenant { Id = Guid.NewGuid(), Name = "No Branches Brand", Slug = "no-branches", Status = TenantStatus.Active };
        var suspendedBrand = new Tenant { Id = Guid.NewGuid(), Name = "Suspended Brand", Slug = "suspended", Status = TenantStatus.Suspended };

        var p1Id = Guid.NewGuid();
        var p2Id = Guid.NewGuid();
        var properties = new[]
        {
            new Property { Id = p1Id, TenantId = activeBrand.Id, Name = "Grand Hà Nội", Code = "GH1", Slug = "grand-hn", Address = "15 Ngô Quyền", City = "Hà Nội", PropertyType = PropertyType.Hotel, Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true },
            new Property { Id = p2Id, TenantId = activeBrand.Id, Name = "Grand Đà Nẵng", Code = "GH2", Slug = "grand-dn", Address = "200 Võ Nguyên Giáp", City = "Đà Nẵng", PropertyType = PropertyType.Resort, Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true },
            new Property { Id = Guid.NewGuid(), TenantId = activeBrand.Id, Name = "Draft", Code = "D1", Slug = "draft", Address = "1 ABC", City = "Hanoi", Status = PropertyStatus.Active, IsPublished = false },
            new Property { Id = Guid.NewGuid(), TenantId = suspendedBrand.Id, Name = "Suspended Hotel", Code = "SH1", Slug = "susp-1", Address = "1 ABC", City = "Hà Nội", PropertyType = PropertyType.Hotel, Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true }
        };
        var rates = new[]
        {
            new RoomTypeRate { Id = Guid.NewGuid(), PropertyId = p1Id, NightlyPrice = 1200000m, IsActive = true },
            new RoomTypeRate { Id = Guid.NewGuid(), PropertyId = p2Id, NightlyPrice = 950000m, IsActive = true }
        };
        var reviews = new[]
        {
            new GuestReview { Id = Guid.NewGuid(), OverallRating = 5, IsPublished = true, Reservation = new Reservation { PropertyId = p1Id } },
            new GuestReview { Id = Guid.NewGuid(), OverallRating = 4, IsPublished = true, Reservation = new Reservation { PropertyId = p1Id } }
        };

        var ctx = new MarketplaceFakeDbContext(properties, new[] { activeBrand, emptyBrand, suspendedBrand }, rates, reviews);
        var handler = new GetPublicBrandsQueryHandler(ctx, LocationService);
        var brands = await handler.Handle(new GetPublicBrandsQuery(), CancellationToken.None);

        var brand = Assert.Single(brands);
        Assert.Equal(activeBrand.Id, brand.TenantId);
        Assert.Equal("grand-hotel-group", brand.Slug);
        Assert.Equal(2, brand.TotalProperties);
        Assert.Equal(4.5, brand.RatingAverage);
        Assert.Equal(2, brand.ReviewCount);
        Assert.Equal(950000m, brand.StartingPrice);
        Assert.Null(brand.LogoUrl);
        Assert.Contains("Hà Nội", brand.Provinces);
        Assert.Contains("Đà Nẵng", brand.Provinces);
        Assert.Contains(PropertyType.Hotel, brand.PropertyTypes);
        Assert.Contains(PropertyType.Resort, brand.PropertyTypes);
    }

    [Fact]
    public async Task PublicController_GetPropertiesAndGetBrands_ForwardQueryParamsAndSetTotalHeader()
    {
        var sender = new RecordingSender();
        var controller = new PublicController(sender, LocationService)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext()
            }
        };

        var result = await controller.GetProperties(
            propertyTypes: "Hotel,Homestay,0,999,InvalidType",
            tenantSlug: "viet-homestay-boutique",
            provinceCode: "01",
            minPrice: 200000m,
            maxPrice: 1500000m,
            guests: 2,
            page: 2,
            pageSize: 10,
            onlyPublished: true,
            sortBy: "price_asc",
            cancellationToken: CancellationToken.None);

        Assert.IsType<OkObjectResult>(result);
        Assert.True(controller.Response.Headers.ContainsKey("X-Total-Count"));
        var dispatched = Assert.IsType<GetPublicPropertiesQuery>(sender.LastRequest);
        Assert.Equal("viet-homestay-boutique", dispatched.TenantSlug);
        Assert.Equal("01", dispatched.ProvinceCode);
        Assert.Equal(200000m, dispatched.MinPrice);
        Assert.Equal(1500000m, dispatched.MaxPrice);
        Assert.Equal(2, dispatched.Guests);
        Assert.Equal(2, dispatched.Page);
        Assert.Equal(10, dispatched.PageSize);
        Assert.True(dispatched.OnlyPublished);
        Assert.Equal("price_asc", dispatched.SortBy);
        Assert.NotNull(dispatched.PropertyTypes);
        Assert.Equal(new[] { PropertyType.Hotel, PropertyType.Homestay }, dispatched.PropertyTypes);
    }

    [Fact]
    public void RealData34ProvincesSeeder_CatalogueContainsAllSixChainsAndAllEightPropertyTypes()
    {
        var catalogue = RealData34ProvincesSeeder.Get34ProvincesCatalogue();

        Assert.True(catalogue.Count >= 43);

        var tenantCodes = catalogue.Select(p => p.TenantCode).ToHashSet(StringComparer.Ordinal);
        Assert.Contains("GHG", tenantCodes);
        Assert.Contains("VEH", tenantCodes);
        Assert.Contains("SCR", tenantCodes);
        Assert.Contains("VHG", tenantCodes);
        Assert.Contains("MBV", tenantCodes);
        Assert.Contains("UEM", tenantCodes);

        foreach (PropertyType type in Enum.GetValues<PropertyType>())
        {
            Assert.Contains(catalogue, p => p.PropertyType == type);
        }

        Assert.Equal(catalogue.Count, catalogue.Select(p => p.Slug).Distinct(StringComparer.OrdinalIgnoreCase).Count());
        Assert.Equal(catalogue.Count, catalogue.Select(p => p.Code).Distinct(StringComparer.OrdinalIgnoreCase).Count());

        Assert.All(catalogue, item =>
        {
            Assert.NotEmpty(item.RoomTypes);
            Assert.All(item.RoomTypes, rt =>
            {
                Assert.True(rt.NightlyPrice > 0m);
                Assert.True(rt.HourlyFirstHoursPrice > 0m);
                Assert.NotEmpty(rt.RoomNumbers);
            });
        });
    }

    [Fact]
    public async Task PublicDiscovery_ExcludesSyntheticK6LoadTestFixtures_AndNormalizesLegacyUnaccentedPropertyNames()
    {
        var realTenantId = Guid.NewGuid();
        var k6SignalrTenantId = Guid.NewGuid();
        var k6VnpayTenantId = Guid.NewGuid();

        var realTenant = new Tenant
        {
            Id = realTenantId,
            Code = "KSSG",
            Name = "Khach San Sai Gon Central Luxury",
            Slug = "khach-san-sai-gon-central-luxury",
            Status = TenantStatus.Active
        };
        var k6SignalrTenant = new Tenant
        {
            Id = k6SignalrTenantId,
            Code = "K6SIG",
            Name = "K6 SignalR Chain 1794691589338-330608",
            Slug = "k6-signalr-chain-1794691589338-330608",
            Status = TenantStatus.Active
        };
        var k6VnpayTenant = new Tenant
        {
            Id = k6VnpayTenantId,
            Code = "K6VNP",
            Name = "K6 VNPay Chain 1794692010293-982306",
            Slug = "k6-vnpay-chain-1794692010293-982306",
            Status = TenantStatus.Active
        };

        var realProperty = new Property
        {
            Id = Guid.NewGuid(),
            TenantId = realTenantId,
            Name = "Khach San Sai Gon Central Luxury",
            Code = "MAIN",
            Slug = "khach-san-sai-gon-central-luxury",
            City = "TP. Hồ Chí Minh",
            Address = "123 Lê Lợi, Quận 1",
            PropertyType = PropertyType.Hotel,
            Status = PropertyStatus.Active,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            AllowDailyBooking = true
        };
        var k6Branch = new Property
        {
            Id = Guid.NewGuid(),
            TenantId = k6SignalrTenantId,
            Name = "K6 SignalR Branch 1 1794691589338-330608",
            Code = "B1",
            Slug = "k6-signalr-branch-1-1794691589338-330608",
            City = "Hà Nội",
            Address = "1 Test",
            PropertyType = PropertyType.Hotel,
            Status = PropertyStatus.Active,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            AllowDailyBooking = true
        };
        var k6VnpayHotel = new Property
        {
            Id = Guid.NewGuid(),
            TenantId = k6VnpayTenantId,
            Name = "K6 VNPay Hotel 1794692010293-982306",
            Code = "V1",
            Slug = "k6-vnpay-hotel-1794692010293-982306",
            City = "Hà Nội",
            Address = "1 Test",
            PropertyType = PropertyType.Hotel,
            Status = PropertyStatus.Active,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            AllowDailyBooking = true
        };

        var context = new MarketplaceFakeDbContext(
            new[] { realProperty, k6Branch, k6VnpayHotel },
            new[] { realTenant, k6SignalrTenant, k6VnpayTenant });

        var propsHandler = new GetPublicPropertiesQueryHandler(context, LocationService);
        var props = await propsHandler.Handle(new GetPublicPropertiesQuery(), CancellationToken.None);

        var singleProp = Assert.Single(props);
        Assert.Equal("Khách Sạn Sài Gòn Central Luxury", singleProp.Name);
        Assert.Equal("Khách Sạn Sài Gòn Central Luxury", singleProp.TenantBrandName);

        // Direct k6 tenant slug lookup remains supported for load-test runs when explicitly targeted
        var targetedProps = await propsHandler.Handle(
            new GetPublicPropertiesQuery(TenantSlug: "k6-vnpay-chain-1794692010293-982306"),
            CancellationToken.None);
        Assert.Single(targetedProps);

        var brandsHandler = new GetPublicBrandsQueryHandler(context, LocationService);
        var brands = await brandsHandler.Handle(new GetPublicBrandsQuery(), CancellationToken.None);
        var singleBrand = Assert.Single(brands);
        Assert.Equal("Khách Sạn Sài Gòn Central Luxury", singleBrand.Name);
    }

    [Fact]
    public async Task PricingCalculator_And_CalculatePublicQuote_ReturnAuthoritativeDepositAndCancellationPolicyFields()
    {
        var tenantId = Guid.NewGuid();
        var propertyId = Guid.NewGuid();
        var roomTypeId = Guid.NewGuid();

        var property = new Property
        {
            Id = propertyId,
            TenantId = tenantId,
            Name = "Saigon Heritage Boutique",
            Code = "SHB",
            Slug = "saigon-heritage-boutique",
            City = "TP. Hồ Chí Minh",
            Address = "10 Đồng Khởi, Quận 1",
            Status = PropertyStatus.Active,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            MaxHourlyHours = 8,
            BufferMinutes = 30,
            CheckInTime = new TimeOnly(14, 0),
            CheckOutTime = new TimeOnly(12, 0),
            AllowHourlyBooking = true,
            AllowOvernightBooking = true,
            AllowDailyBooking = true
        };

        var roomType = new RoomType
        {
            Id = roomTypeId,
            TenantId = tenantId,
            PropertyId = propertyId,
            Name = "Deluxe River View",
            Code = "DLX",
            BasePrice = 680005m,
            MaxOccupancy = 2
        };

        var rate = new RoomTypeRate
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            PropertyId = propertyId,
            RoomTypeId = roomTypeId,
            FirstHours = 2,
            FirstHoursPrice = 225005m,
            AdditionalHourPrice = 50000m,
            NightlyPrice = 680005m,
            EffectiveFrom = new DateOnly(2027, 1, 1),
            EffectiveTo = new DateOnly(2028, 1, 1),
            IsActive = true
        };

        var context = new QuoteFakeDbContext(
            new Tenant { Id = tenantId, Name = "Heritage", Slug = "heritage", Status = TenantStatus.Active },
            new[] { property },
            new[] { roomType },
            new[] { rate });

        var calculator = new PricingCalculator(context);
        var queryHandler = new CalculatePublicQuoteQueryHandler(context, calculator);

        // 1. Hourly stay: 2h free cancellation window, 30% deposit & late fee
        var hourlyStartUtc = new DateTime(2027, 6, 10, 3, 0, 0, DateTimeKind.Utc); // 10:00 ICT
        var hourlyEndUtc = new DateTime(2027, 6, 10, 6, 0, 0, DateTimeKind.Utc);   // 13:00 ICT (2h + 1h extra = 275,005 VND)
        var hourlyQuote = await calculator.CalculateAsync(
            property,
            roomType,
            RentalType.Hourly,
            hourlyStartUtc,
            hourlyEndUtc,
            checkInDate: null,
            checkOutDate: null,
            CancellationToken.None);

        Assert.Equal(275005m, hourlyQuote.TotalAmount);
        Assert.Equal(Math.Round(275005m * 0.30m, 0, MidpointRounding.AwayFromZero), hourlyQuote.DepositRequired);
        Assert.Equal(82502m, hourlyQuote.DepositRequired);
        Assert.Equal(30m, hourlyQuote.DepositRatePercent);
        Assert.Equal(2, hourlyQuote.FreeCancellationHoursBeforeCheckIn);
        Assert.Equal(30m, hourlyQuote.LateCancellationFeePercent);

        // 2. Overnight stay: 24h free cancellation window, 30% deposit & late fee
        var overnightStartUtc = new DateTime(2027, 6, 10, 7, 0, 0, DateTimeKind.Utc); // 14:00 ICT
        var overnightEndUtc = new DateTime(2027, 6, 11, 5, 0, 0, DateTimeKind.Utc);   // 12:00 ICT
        var checkIn = new DateOnly(2027, 6, 10);
        var checkOut = new DateOnly(2027, 6, 11);

        var overnightQuote = await queryHandler.Handle(
            new CalculatePublicQuoteQuery(
                property.Slug,
                roomTypeId,
                RentalType.Overnight,
                overnightStartUtc,
                overnightEndUtc,
                checkIn,
                checkOut),
            CancellationToken.None);

        Assert.Equal(680005m, overnightQuote.TotalAmount);
        Assert.Equal(Math.Round(680005m * 0.30m, 0, MidpointRounding.AwayFromZero), overnightQuote.DepositRequired);
        Assert.Equal(204002m, overnightQuote.DepositRequired);
        Assert.Equal(30m, overnightQuote.DepositRatePercent);
        Assert.Equal(24, overnightQuote.FreeCancellationHoursBeforeCheckIn);
        Assert.Equal(30m, overnightQuote.LateCancellationFeePercent);

        // 3. Daily stay: 24h free cancellation window, 30% deposit & late fee
        var dailyEndUtc = new DateTime(2027, 6, 12, 5, 0, 0, DateTimeKind.Utc); // 2 nights = 1,360,010 VND
        var dailyQuote = await calculator.CalculateAsync(
            property,
            roomType,
            RentalType.Daily,
            overnightStartUtc,
            dailyEndUtc,
            checkIn,
            new DateOnly(2027, 6, 12),
            CancellationToken.None);

        Assert.Equal(1360010m, dailyQuote.TotalAmount);
        Assert.Equal(Math.Round(1360010m * 0.30m, 0, MidpointRounding.AwayFromZero), dailyQuote.DepositRequired);
        Assert.Equal(408003m, dailyQuote.DepositRequired);
        Assert.Equal(30m, dailyQuote.DepositRatePercent);
        Assert.Equal(24, dailyQuote.FreeCancellationHoursBeforeCheckIn);
        Assert.Equal(30m, dailyQuote.LateCancellationFeePercent);
    }

    private sealed class QuoteFakeDbContext : IApplicationDbContext
    {
        public QuoteFakeDbContext(
            Tenant tenant,
            IEnumerable<Property> properties,
            IEnumerable<RoomType> roomTypes,
            IEnumerable<RoomTypeRate> rates)
        {
            Tenants = new QuoteAsyncDbSet<Tenant>(new[] { tenant });
            Properties = new QuoteAsyncDbSet<Property>(properties);
            RoomTypes = new QuoteAsyncDbSet<RoomType>(roomTypes);
            RoomTypeRates = new QuoteAsyncDbSet<RoomTypeRate>(rates);
            PropertySurchargePolicies = new QuoteAsyncDbSet<PropertySurchargePolicy>(Array.Empty<PropertySurchargePolicy>());
            Promotions = new QuoteAsyncDbSet<Promotion>(Array.Empty<Promotion>());
        }

        public DbSet<Property> Properties { get; }
        public DbSet<RoomType> RoomTypes { get; }
        public DbSet<RoomTypeRate> RoomTypeRates { get; }
        public DbSet<PropertySurchargePolicy> PropertySurchargePolicies { get; }
        public DbSet<Promotion> Promotions { get; }

        public DbSet<User> Users => throw new NotImplementedException();
        public DbSet<RefreshToken> RefreshTokens => throw new NotImplementedException();
        public DbSet<Tenant> Tenants { get; }
        public DbSet<AccessRole> AccessRoles => throw new NotImplementedException();
        public DbSet<PermissionFunction> PermissionFunctions => throw new NotImplementedException();
        public DbSet<RolePermission> RolePermissions => throw new NotImplementedException();
        public DbSet<TenantStaff> TenantStaffMembers => throw new NotImplementedException();
        public DbSet<Room> Rooms => throw new NotImplementedException();
        public DbSet<Reservation> Reservations => throw new NotImplementedException();
        public DbSet<Payment> Payments => throw new NotImplementedException();
        public DbSet<Subscription> Subscriptions { get; } = new HotelSaas.Application.Tests.Public.GetPublicPropertiesSyntheticTests.TestAsyncDbSet<Subscription>([]);
        public DbSet<SubscriptionPlan> SubscriptionPlans => throw new NotImplementedException();
        public DbSet<SystemBanner> SystemBanners => throw new NotImplementedException();
        public DbSet<RoomTypeRateAudit> RoomTypeRateAudits => throw new NotImplementedException();
        public DbSet<GuestReview> GuestReviews => throw new NotImplementedException();
        public DbSet<Invoice> Invoices => throw new NotImplementedException();
        public DbSet<InvoiceItem> InvoiceItems => throw new NotImplementedException();
        public DbSet<GuestLoyaltyMembership> GuestLoyaltyMemberships => throw new NotImplementedException();
        public DbSet<LoyaltyPointTransaction> LoyaltyPointTransactions => throw new NotImplementedException();
        public DbSet<TenantContract> TenantContracts => throw new NotImplementedException();
        public DbSet<PrintTemplateConfig> PrintTemplateConfigs => throw new NotImplementedException();
        public DbSet<SocialIdentity> SocialIdentities => throw new NotImplementedException();
        public DbSet<AiUsageLog> AiUsageLogs => throw new NotImplementedException();

        public Task<Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockUserRowAsync(Guid userId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockRoomTypeRowAsync(Guid roomTypeId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockRoomRowAsync(Guid roomId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockReservationRowAsync(Guid reservationId, Guid tenantId, Guid propertyId, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task LockIdempotencyKeyAsync(Guid propertyId, string idempotencyKey, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<int> UpdateRoomStatusAtomicAsync(Guid roomId, Guid tenantId, Guid propertyId, RoomStatus expectedOldStatus, RoomStatus newStatus, DateTime updatedAtUtc, CancellationToken cancellationToken = default) => throw new NotImplementedException();
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => throw new NotImplementedException();
    }

    private sealed class QuoteAsyncDbSet<T> : DbSet<T>, IOrderedQueryable<T>, IAsyncEnumerable<T> where T : class
    {
        private readonly IQueryable<T> _source;
        private readonly QuoteAsyncQueryProvider<T> _provider;

        public QuoteAsyncDbSet(IEnumerable<T> data)
        {
            _source = data.AsQueryable();
            _provider = new QuoteAsyncQueryProvider<T>(_source);
        }

        public override Microsoft.EntityFrameworkCore.Metadata.IEntityType EntityType => throw new NotImplementedException();

        Type IQueryable.ElementType => typeof(T);
        Expression IQueryable.Expression => _source.Expression;
        IQueryProvider IQueryable.Provider => _provider;

        IEnumerator<T> IEnumerable<T>.GetEnumerator() => _source.GetEnumerator();
        IEnumerator IEnumerable.GetEnumerator() => _source.GetEnumerator();

        public override IAsyncEnumerator<T> GetAsyncEnumerator(CancellationToken cancellationToken = default) =>
            new GetPublicPropertiesSyntheticTests.TestAsyncEnumerator<T>(_source.GetEnumerator());
    }

    private sealed class QuoteAsyncQueryProvider<TEntity> : IAsyncQueryProvider where TEntity : class
    {
        private readonly IQueryable<TEntity> _source;

        public QuoteAsyncQueryProvider(IQueryable<TEntity> source)
        {
            _source = source;
        }

        public IQueryable CreateQuery(Expression expression)
        {
            var elementType = expression.Type.GetGenericArguments().First();
            return (IQueryable)Activator.CreateInstance(
                typeof(QuoteAsyncQueryable<>).MakeGenericType(elementType),
                expression, this)!;
        }

        public IQueryable<TElement> CreateQuery<TElement>(Expression expression) =>
            new QuoteAsyncQueryable<TElement>(expression, this);

        public object? Execute(Expression expression) =>
            _source.Provider.Execute(QuoteEfExpressionRewriter.StripEfMethods(expression, _source));

        public TResult Execute<TResult>(Expression expression) =>
            _source.Provider.Execute<TResult>(QuoteEfExpressionRewriter.StripEfMethods(expression, _source));

        public TResult ExecuteAsync<TResult>(Expression expression, CancellationToken cancellationToken = default)
        {
            var rewritten = QuoteEfExpressionRewriter.StripEfMethods(expression, _source);
            if (typeof(TResult).IsGenericType && typeof(TResult).GetGenericTypeDefinition() == typeof(Task<>))
            {
                var resultType = typeof(TResult).GetGenericArguments()[0];
                var result = _source.Provider.Execute(rewritten);
                return (TResult)typeof(Task).GetMethod(nameof(Task.FromResult))!
                    .MakeGenericMethod(resultType)
                    .Invoke(null, new[] { result })!;
            }

            return _source.Provider.Execute<TResult>(rewritten);
        }
    }

    private sealed class QuoteAsyncQueryable<TElement> : IOrderedQueryable<TElement>, IAsyncEnumerable<TElement>
    {
        private readonly Expression _expression;
        private readonly IAsyncQueryProvider _provider;

        public QuoteAsyncQueryable(Expression expression, IAsyncQueryProvider provider)
        {
            _expression = expression;
            _provider = provider;
        }

        Type IQueryable.ElementType => typeof(TElement);
        Expression IQueryable.Expression => _expression;
        IQueryProvider IQueryable.Provider => _provider;

        public IEnumerator<TElement> GetEnumerator() =>
            _provider.Execute<IEnumerable<TElement>>(_expression).GetEnumerator();

        IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

        public IAsyncEnumerator<TElement> GetAsyncEnumerator(CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return new GetPublicPropertiesSyntheticTests.TestAsyncEnumerator<TElement>(GetEnumerator());
        }
    }

    [Fact]
    public async Task GetProperties_PagedResponse_EmitsGlobalPropertyTypeAndBrandFacetsHeaderBeforeSlicing()
    {
        var brandA = new Tenant { Id = Guid.NewGuid(), Name = "Grand Hotel Group", Slug = "grand-hotel", Status = TenantStatus.Active };
        var brandB = new Tenant { Id = Guid.NewGuid(), Name = "Luxe Resort Collection", Slug = "luxe-resort", Status = TenantStatus.Active };

        var props = new[]
        {
            new Property
            {
                Id = Guid.NewGuid(), TenantId = brandA.Id, Name = "Alpha Hotel", Code = "ALP-HTL", Slug = "alpha-hotel",
                Address = "10 Lê Lợi, TP. Hồ Chí Minh", City = "TP. Hồ Chí Minh",
                PropertyType = PropertyType.Hotel, Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true,
                AllowDailyBooking = true, CheckInTime = new TimeOnly(14, 0), CheckOutTime = new TimeOnly(12, 0), MaxHourlyHours = 6
            },
            new Property
            {
                Id = Guid.NewGuid(), TenantId = brandB.Id, Name = "Beta Resort", Code = "BET-RST", Slug = "beta-resort",
                Address = "20 Trần Phú, Nha Trang, Khánh Hòa", City = "Nha Trang",
                PropertyType = PropertyType.Resort, Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true,
                AllowDailyBooking = true, CheckInTime = new TimeOnly(14, 0), CheckOutTime = new TimeOnly(12, 0), MaxHourlyHours = 6
            },
            new Property
            {
                Id = Guid.NewGuid(), TenantId = brandB.Id, Name = "Gamma Homestay", Code = "GAM-HMS", Slug = "gamma-homestay",
                Address = "30 Phan Chu Trinh, Đà Lạt, Lâm Đồng", City = "Đà Lạt",
                PropertyType = PropertyType.Homestay, Status = PropertyStatus.Active, ReviewStatus = PropertyReviewStatus.Approved, IsPublished = true,
                AllowDailyBooking = true, CheckInTime = new TimeOnly(14, 0), CheckOutTime = new TimeOnly(12, 0), MaxHourlyHours = 6
            }
        };

        var db = new MarketplaceFakeDbContext(props, tenants: new[] { brandA, brandB });
        var handler = new GetPublicPropertiesQueryHandler(db, LocationService);
        var pagedResult = await handler.Handle(new GetPublicPropertiesQuery(Page: 1, PageSize: 1, OnlyPublished: true), CancellationToken.None);

        var paged = Assert.IsType<PagedPropertyList>(pagedResult);
        Assert.Single(paged);
        Assert.Equal(3, paged.TotalCount);
        Assert.NotNull(paged.Facets);
        Assert.Equal(3, paged.Facets!.PropertyTypes.Count);
        Assert.Contains(paged.Facets.PropertyTypes, f => f.PropertyType == "Homestay" && f.Count == 1);
        Assert.Contains(paged.Facets.PropertyTypes, f => f.PropertyType == "Resort" && f.Count == 1);
        Assert.Contains(paged.Facets.PropertyTypes, f => f.PropertyType == "Hotel" && f.Count == 1);
        Assert.Contains(paged.Facets.TenantBrands, b => b.TenantId == brandB.Id && b.BranchCount == 2);
        Assert.Contains(paged.Facets.TenantBrands, b => b.TenantId == brandA.Id && b.BranchCount == 1);

        var controller = new PublicController(new FacetReturningSender(paged))
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
        };
        var actionResult = await controller.GetProperties(page: 1, pageSize: 1, onlyPublished: true, cancellationToken: CancellationToken.None);
        Assert.IsType<OkObjectResult>(actionResult);
        Assert.Equal("3", controller.HttpContext.Response.Headers["X-Total-Count"].ToString());
        var facetsHeader = controller.HttpContext.Response.Headers["X-Property-Facets"].ToString();
        Assert.False(string.IsNullOrWhiteSpace(facetsHeader));

        var decodedJson = System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(facetsHeader));
        Assert.Contains("\"propertyTypes\"", decodedJson);
        Assert.Contains("\"tenantBrands\"", decodedJson);
    }

    [Fact]
    public async Task GetProperties_PagedResponse_ComputesDisjunctiveFacets_AndExcludesSyntheticK6FixturesFromBrandFacets()
    {
        var brandA = new Tenant { Id = Guid.NewGuid(), Name = "Grand Hotel Group", Slug = "grand-hotel", Status = TenantStatus.Active };
        var brandB = new Tenant { Id = Guid.NewGuid(), Name = "Luxe Resort Collection", Slug = "luxe-resort", Status = TenantStatus.Active };
        var k6Tenant = new Tenant { Id = Guid.NewGuid(), Name = "K6 LoadTest Chain 999", Slug = "k6-loadtest-chain-999", Status = TenantStatus.Active };

        static Property MakeProp(Guid tenantId, string name, string code, string slug, PropertyType type) => new()
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            Name = name,
            Code = code,
            Slug = slug,
            Address = "10 Lê Lợi, TP. Hồ Chí Minh",
            City = "TP. Hồ Chí Minh",
            PropertyType = type,
            Status = PropertyStatus.Active,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            AllowDailyBooking = true,
            CheckInTime = new TimeOnly(14, 0),
            CheckOutTime = new TimeOnly(12, 0),
            MaxHourlyHours = 6
        };

        var props = new[]
        {
            MakeProp(brandA.Id, "Grand Alpha Hotel", "GAH", "grand-alpha-hotel", PropertyType.Hotel),
            MakeProp(brandA.Id, "Grand Beta Villa", "GBV", "grand-beta-villa", PropertyType.Villa),
            MakeProp(brandB.Id, "Luxe One Hotel", "LOH", "luxe-one-hotel", PropertyType.Hotel),
            MakeProp(brandB.Id, "Luxe Two Hotel", "LTH", "luxe-two-hotel", PropertyType.Hotel),
            MakeProp(brandB.Id, "Luxe Coast Resort", "LCR", "luxe-coast-resort", PropertyType.Resort),
            MakeProp(k6Tenant.Id, "K6 LoadTest Hotel 999", "K6H", "k6-loadtest-hotel-999", PropertyType.Hotel)
        };

        var db = new MarketplaceFakeDbContext(props, tenants: new[] { brandA, brandB, k6Tenant });
        var handler = new GetPublicPropertiesQueryHandler(db, LocationService);

        // 1. Filtering by TenantSlug keeps disjunctive TenantBrands (both real brands, never synthetic k6)
        //    and narrows PropertyTypes to types operated by the selected brand.
        var byBrandResult = await handler.Handle(
            new GetPublicPropertiesQuery(TenantSlug: "grand-hotel", Page: 1, PageSize: 10, OnlyPublished: true),
            CancellationToken.None);
        var byBrandPaged = Assert.IsType<PagedPropertyList>(byBrandResult);
        Assert.Equal(2, byBrandPaged.TotalCount);
        Assert.Equal(2, byBrandPaged.Count);
        Assert.NotNull(byBrandPaged.Facets);
        Assert.Equal(2, byBrandPaged.Facets!.PropertyTypes.Count);
        Assert.Contains(byBrandPaged.Facets.PropertyTypes, f => f.PropertyType == "Hotel" && f.Count == 1);
        Assert.Contains(byBrandPaged.Facets.PropertyTypes, f => f.PropertyType == "Villa" && f.Count == 1);
        Assert.Equal(2, byBrandPaged.Facets.TenantBrands.Count);
        Assert.Contains(byBrandPaged.Facets.TenantBrands, b => b.TenantId == brandB.Id && b.BranchCount == 3);
        Assert.Contains(byBrandPaged.Facets.TenantBrands, b => b.TenantId == brandA.Id && b.BranchCount == 2);
        Assert.DoesNotContain(byBrandPaged.Facets.TenantBrands, b => b.TenantId == k6Tenant.Id);

        // 2. Filtering by PropertyTypes keeps disjunctive PropertyTypes (Hotel, Villa, Resort)
        //    and narrows TenantBrands to brands having Hotel properties (excluding k6).
        var byTypeResult = await handler.Handle(
            new GetPublicPropertiesQuery(PropertyTypes: new[] { PropertyType.Hotel }, Page: 1, PageSize: 10, OnlyPublished: true),
            CancellationToken.None);
        var byTypePaged = Assert.IsType<PagedPropertyList>(byTypeResult);
        Assert.Equal(3, byTypePaged.TotalCount);
        Assert.NotNull(byTypePaged.Facets);
        Assert.Equal(3, byTypePaged.Facets!.PropertyTypes.Count);
        Assert.Contains(byTypePaged.Facets.PropertyTypes, f => f.PropertyType == "Hotel" && f.Count == 3);
        Assert.Contains(byTypePaged.Facets.PropertyTypes, f => f.PropertyType == "Villa" && f.Count == 1);
        Assert.Contains(byTypePaged.Facets.PropertyTypes, f => f.PropertyType == "Resort" && f.Count == 1);
        Assert.Equal(2, byTypePaged.Facets.TenantBrands.Count);
        Assert.Contains(byTypePaged.Facets.TenantBrands, b => b.TenantId == brandB.Id && b.BranchCount == 2);
        Assert.Contains(byTypePaged.Facets.TenantBrands, b => b.TenantId == brandA.Id && b.BranchCount == 1);
        Assert.DoesNotContain(byTypePaged.Facets.TenantBrands, b => b.TenantId == k6Tenant.Id);

        // 3. Incompatible TenantSlug + PropertyTypes returns empty page with TotalCount == 0,
        //    yet still returns non-empty disjunctive facets for both dimensions.
        var emptyComboResult = await handler.Handle(
            new GetPublicPropertiesQuery(
                TenantSlug: "grand-hotel",
                PropertyTypes: new[] { PropertyType.Resort },
                Page: 1,
                PageSize: 10,
                OnlyPublished: true),
            CancellationToken.None);
        var emptyComboPaged = Assert.IsType<PagedPropertyList>(emptyComboResult);
        Assert.Empty(emptyComboPaged);
        Assert.Equal(0, emptyComboPaged.TotalCount);
        Assert.NotNull(emptyComboPaged.Facets);
        Assert.Contains(emptyComboPaged.Facets!.PropertyTypes, f => f.PropertyType == "Hotel" && f.Count == 1);
        Assert.Contains(emptyComboPaged.Facets.PropertyTypes, f => f.PropertyType == "Villa" && f.Count == 1);
        var resortBrand = Assert.Single(emptyComboPaged.Facets.TenantBrands);
        Assert.Equal(brandB.Id, resortBrand.TenantId);
        Assert.Equal(1, resortBrand.BranchCount);
    }

    [Fact]
    public async Task GetProperties_GpsSmartRadiusFallback_IncludesReturnedFallbackTypesInFacets()
    {
        var brand = new Tenant
        {
            Id = Guid.NewGuid(),
            Name = "Saigon Urban Stays",
            Slug = "saigon-urban-stays",
            Status = TenantStatus.Active
        };

        const double userLat = 10.7721;
        const double userLon = 106.7024;

        static Property MakeGpsProp(Guid tenantId, string name, string code, string slug, PropertyType type, double lat, double lon) => new()
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            Name = name,
            Code = code,
            Slug = slug,
            Address = "10 Lê Lợi, TP. Hồ Chí Minh",
            City = "TP. Hồ Chí Minh",
            Latitude = lat,
            Longitude = lon,
            PropertyType = type,
            Status = PropertyStatus.Active,
            ReviewStatus = PropertyReviewStatus.Approved,
            IsPublished = true,
            AllowDailyBooking = true,
            CheckInTime = new TimeOnly(14, 0),
            CheckOutTime = new TimeOnly(12, 0),
            MaxHourlyHours = 6
        };

        // 3 Hotels within ~300m of user GPS (directMatches >= 2) and 2 Villas at ~15km (within 50km fallback)
        var props = new[]
        {
            MakeGpsProp(brand.Id, "Near Hotel 1", "NH1", "near-hotel-1", PropertyType.Hotel, 10.7745, 106.7024),
            MakeGpsProp(brand.Id, "Near Hotel 2", "NH2", "near-hotel-2", PropertyType.Hotel, 10.7748, 106.7024),
            MakeGpsProp(brand.Id, "Near Hotel 3", "NH3", "near-hotel-3", PropertyType.Hotel, 10.7751, 106.7024),
            MakeGpsProp(brand.Id, "Suburban Villa 1", "SV1", "suburban-villa-1", PropertyType.Villa, 10.9070, 106.7024),
            MakeGpsProp(brand.Id, "Suburban Villa 2", "SV2", "suburban-villa-2", PropertyType.Villa, 10.9080, 106.7024)
        };

        var db = new MarketplaceFakeDbContext(props, tenants: new[] { brand });
        var handler = new GetPublicPropertiesQueryHandler(db, LocationService);

        var result = await handler.Handle(
            new GetPublicPropertiesQuery(
                PropertyTypes: new[] { PropertyType.Villa },
                MaxDistanceMeters: 1000,
                UserLatitude: userLat,
                UserLongitude: userLon,
                Page: 1,
                PageSize: 10,
                OnlyPublished: true),
            CancellationToken.None);

        var paged = Assert.IsType<PagedPropertyList>(result);
        Assert.Equal(2, paged.TotalCount);
        Assert.Equal(2, paged.Count);
        Assert.All(paged, p =>
        {
            Assert.Equal(PropertyType.Villa, p.PropertyType);
            Assert.True(p.IsExpandedNearbySuggestion);
        });
        Assert.NotNull(paged.Facets);
        Assert.Contains(paged.Facets!.PropertyTypes, f => f.PropertyType == "Hotel" && f.Count == 3);
        Assert.Contains(paged.Facets.PropertyTypes, f => f.PropertyType == "Villa" && f.Count == 2);
    }

    [Fact]
    public async Task GetProperties_TargetedSyntheticTenantByEmailOnly_RemainsExcludedFromBrandFacets()
    {
        var realTenant = new Tenant
        {
            Id = Guid.NewGuid(),
            Name = "Real Hospitality",
            Slug = "real-hospitality",
            Email = "contact@realhospitality.vn",
            Status = TenantStatus.Active
        };
        var syntheticEmailTenant = new Tenant
        {
            Id = Guid.NewGuid(),
            Name = "Custom Corp",
            Slug = "custom-corp",
            Email = "k6.seed@hotelsaas.local",
            Status = TenantStatus.Active
        };

        var props = new[]
        {
            new Property
            {
                Id = Guid.NewGuid(),
                TenantId = realTenant.Id,
                Name = "Real Saigon Hotel",
                Code = "RSH",
                Slug = "real-saigon-hotel",
                Email = "frontdesk@realhospitality.vn",
                Address = "10 Lê Lợi, TP. Hồ Chí Minh",
                City = "TP. Hồ Chí Minh",
                PropertyType = PropertyType.Hotel,
                Status = PropertyStatus.Active,
                ReviewStatus = PropertyReviewStatus.Approved,
                IsPublished = true,
                AllowDailyBooking = true,
                CheckInTime = new TimeOnly(14, 0),
                CheckOutTime = new TimeOnly(12, 0),
                MaxHourlyHours = 6
            },
            new Property
            {
                Id = Guid.NewGuid(),
                TenantId = syntheticEmailTenant.Id,
                Name = "Custom Corp Saigon",
                Code = "CCS",
                Slug = "custom-corp-saigon",
                Email = "branch@customcorp.vn",
                Address = "20 Lê Lợi, TP. Hồ Chí Minh",
                City = "TP. Hồ Chí Minh",
                PropertyType = PropertyType.Hotel,
                Status = PropertyStatus.Active,
                ReviewStatus = PropertyReviewStatus.Approved,
                IsPublished = true,
                AllowDailyBooking = true,
                CheckInTime = new TimeOnly(14, 0),
                CheckOutTime = new TimeOnly(12, 0),
                MaxHourlyHours = 6
            }
        };

        var db = new MarketplaceFakeDbContext(props, tenants: new[] { realTenant, syntheticEmailTenant });
        var handler = new GetPublicPropertiesQueryHandler(db, LocationService);

        var targetedResult = await handler.Handle(
            new GetPublicPropertiesQuery(TenantSlug: "custom-corp", Page: 1, PageSize: 10, OnlyPublished: true),
            CancellationToken.None);

        var paged = Assert.IsType<PagedPropertyList>(targetedResult);
        Assert.Equal(1, paged.TotalCount);
        Assert.Single(paged);
        Assert.NotNull(paged.Facets);
        Assert.DoesNotContain(paged.Facets!.TenantBrands, b => b.TenantId == syntheticEmailTenant.Id || b.TenantSlug == "custom-corp");
        Assert.Contains(paged.Facets.TenantBrands, b => b.TenantId == realTenant.Id && b.BranchCount == 1);
    }

    private sealed class FacetReturningSender : ISender
    {
        private readonly object _response;
        public FacetReturningSender(object response) => _response = response;
        public Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default) =>
            Task.FromResult((TResponse)_response);
        public Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default) where TRequest : IRequest =>
            Task.CompletedTask;
        public Task<object?> Send(object request, CancellationToken cancellationToken = default) =>
            Task.FromResult<object?>(_response);
        public IAsyncEnumerable<TResponse> CreateStream<TResponse>(IStreamRequest<TResponse> request, CancellationToken cancellationToken = default) =>
            throw new NotImplementedException();
        public IAsyncEnumerable<object?> CreateStream(object request, CancellationToken cancellationToken = default) =>
            throw new NotImplementedException();
    }

    private sealed class QuoteEfExpressionRewriter : ExpressionVisitor
    {
        private readonly IQueryable _rootQueryable;

        private QuoteEfExpressionRewriter(IQueryable rootQueryable)
        {
            _rootQueryable = rootQueryable;
        }

        public static Expression StripEfMethods(Expression expression, IQueryable rootQueryable) =>
            new QuoteEfExpressionRewriter(rootQueryable).Visit(expression);

        protected override Expression VisitMethodCall(MethodCallExpression node)
        {
            if (node.Method.Name is "IgnoreQueryFilters" or "AsNoTracking")
            {
                return Visit(node.Arguments[0]);
            }

            return base.VisitMethodCall(node);
        }

        protected override Expression VisitConstant(ConstantExpression node)
        {
            if (node.Value != null && node.Value.GetType().IsGenericType)
            {
                var genDef = node.Value.GetType().GetGenericTypeDefinition();
                if (genDef == typeof(QuoteAsyncDbSet<>) || genDef == typeof(QuoteAsyncQueryable<>))
                {
                    return _rootQueryable.Expression;
                }
            }

            return base.VisitConstant(node);
        }
    }
}

internal static class PublicPropertyDtoTestExtensions
{
    internal static decimal? NightlyPriceOrStarting(this PublicPropertyDto dto) => dto.OvernightStartingPrice ?? dto.StartingPrice;
}
