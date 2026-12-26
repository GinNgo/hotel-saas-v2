using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Public.Queries.GetPublicBrands;
using HotelSaas.Application.Public.Queries.GetPublicProperties;
using HotelSaas.Application.Tests.MigrationFixtures;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using HotelSaas.Infrastructure.Persistence;
using HotelSaas.Infrastructure.Persistence.Interceptors;
using HotelSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Xunit;

namespace HotelSaas.Application.Tests.Seed;

/// <summary>
/// Verifies the idempotent, additive storefront image backfill for seed-owned demo properties
/// (root cause of "Chưa có ảnh" on every staging storefront card: RoomTypes.ImageUrl NULL because the
/// dev seeders that set them are skipped on Staging).
/// </summary>
[Collection("RealDatabaseTests")]
public sealed class SeedCatalogImageBackfillTests
{
    private const string UserUploadedUrl = "https://cdn.example.vn/uploads/user-room.jpg";

    private static string GetConnectionString()
    {
        var envConn = Environment.GetEnvironmentVariable("TEST_DB_CONNECTION");
        var port = Environment.GetEnvironmentVariable("TEST_POSTGRES_PORT") ?? "5435";
        var baseConn = !string.IsNullOrWhiteSpace(envConn)
            ? envConn
            : $"Host=127.0.0.1;Port={port};Database=hotel_saas_p1b01a_test;Username=postgres;Password=postgres;Persist Security Info=true;";

        return new NpgsqlConnectionStringBuilder(baseConn) { Pooling = false, PersistSecurityInfo = true }.ConnectionString;
    }

    private static ApplicationDbContext CreateDbContext(
        string connString,
        string schema,
        ScopeTenantService tenantService,
        ScopePropertyService propertyService,
        bool withScopeInterceptor)
    {
        var builder = new NpgsqlConnectionStringBuilder(connString) { SearchPath = schema };
        var optionsBuilder = new DbContextOptionsBuilder<ApplicationDbContext>().UseNpgsql(builder.ConnectionString);
        if (withScopeInterceptor)
        {
            optionsBuilder.AddInterceptors(new TenantPropertySaveChangesInterceptor(tenantService, propertyService));
        }

        return new ApplicationDbContext(optionsBuilder.Options, tenantService, propertyService);
    }

    private sealed class ScopeTenantService : ICurrentTenantService
    {
        public Guid? TenantId { get; set; }
    }

    private sealed class ScopePropertyService : ICurrentPropertyService
    {
        public Guid? PropertyId { get; set; }
        public bool IsTenantWide { get; set; }
        public IReadOnlyList<Guid> ExcludedPropertyIds { get; set; } = Array.Empty<Guid>();
        public Guid? HeaderPropertyId { get; set; }
        public Guid? TokenPropertyId { get; set; }
    }

    private static async Task<NpgsqlConnection> CreateSchemaAsync(string schema)
    {
        var connStr = GetConnectionString();
        PostgresTestDatabaseGuard.ValidateConnectionTarget(connStr);

        var conn = new NpgsqlConnection(connStr);
        await conn.OpenAsync();
        await PostgresExtensionLifecycleHelper.EnsureBtreeGistExtensionAsync(conn);

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = $"CREATE SCHEMA IF NOT EXISTS \"{schema}\";";
        await cmd.ExecuteNonQueryAsync();
        return conn;
    }

    private static async Task DropSchemaAsync(NpgsqlConnection conn, string schema)
    {
        if (!Regex.IsMatch(schema, @"^seed_test_[a-zA-Z0-9]+$"))
        {
            throw new ArgumentException($"Refusing to drop unauthorized schema '{schema}'.", nameof(schema));
        }

        if (conn.State != System.Data.ConnectionState.Open)
        {
            await conn.OpenAsync();
        }

        await using var cmd = conn.CreateCommand();
        cmd.CommandText = $"DROP SCHEMA IF EXISTS \"{schema}\" CASCADE;";
        await cmd.ExecuteNonQueryAsync();
    }

    private static Tenant NewTenant(string code, string name, string slug) => new()
    {
        Id = Guid.NewGuid(),
        Code = code,
        Name = name,
        Slug = slug,
        Address = "1 Test",
        City = "Hà Nội",
        PhoneNumber = "0900000000",
        Email = $"{slug}@example.vn",
        PropertyType = PropertyType.Hotel,
        StarRating = 5,
        CheckInTime = new TimeOnly(14, 0),
        CheckOutTime = new TimeOnly(12, 0),
        Status = TenantStatus.Active,
        SubscriptionTier = SubscriptionTier.Enterprise,
        CreatedAtUtc = DateTime.UtcNow,
        UpdatedAtUtc = DateTime.UtcNow
    };

    private static Property NewProperty(Guid tenantId, string code, string slug, string city, string zone, PropertyType type) => new()
    {
        Id = Guid.NewGuid(),
        TenantId = tenantId,
        Code = code,
        Name = $"Property {code}",
        Slug = slug,
        Address = "1 Test",
        City = city,
        PropertyType = type,
        StarRating = 5,
        CheckInTime = new TimeOnly(14, 0),
        CheckOutTime = new TimeOnly(12, 0),
        TouristZoneSlug = zone,
        IsPublished = true,
        ReviewStatus = PropertyReviewStatus.Approved,
        Status = PropertyStatus.Active,
        CreatedAtUtc = DateTime.UtcNow,
        UpdatedAtUtc = DateTime.UtcNow
    };

    private static RoomType NewRoomType(Guid tenantId, Guid propertyId, string code, decimal price, string? imageUrl) => new()
    {
        Id = Guid.NewGuid(),
        TenantId = tenantId,
        PropertyId = propertyId,
        Code = code,
        Name = $"Room {code}",
        BasePrice = price,
        MaxOccupancy = 2,
        ImageUrl = imageUrl,
        CreatedAtUtc = DateTime.UtcNow,
        UpdatedAtUtc = DateTime.UtcNow
    };

    [Fact]
    public async Task Backfill_FillsOnlyMissingSeedImages_PreservesUserData_IsIdempotent_AndRestoresScope()
    {
        var schema = $"seed_test_{Guid.NewGuid():N}";
        await using var conn = await CreateSchemaAsync(schema);
        var tenantSvc = new ScopeTenantService();
        var propertySvc = new ScopePropertyService();

        try
        {
            Guid seedResortRt1, seedResortRt2, seedUserImageRt, partnerRt;

            // Arrange: migrated schema + a seed tenant (SCR) and a partner-registered tenant.
            await using (var setup = CreateDbContext(conn.ConnectionString, schema, tenantSvc, propertySvc, withScopeInterceptor: false))
            {
                await setup.Database.MigrateAsync();

                var seedTenant = NewTenant("SCR", "Sun Coast Hotels & Resorts", "sun-coast-resorts");
                var partnerTenant = NewTenant("KSSG", "Khách Sạn Đối Tác", "khach-san-doi-tac");
                setup.Tenants.AddRange(seedTenant, partnerTenant);

                var resort = NewProperty(seedTenant.Id, "DN-TEST", "seed-resort-da-nang", "Đà Nẵng", "da-nang", PropertyType.Resort);
                var withUpload = NewProperty(seedTenant.Id, "DN-UPL", "seed-hotel-uploaded", "Hà Nội", "ha-noi-pho-co", PropertyType.Hotel);
                var partnerProp = NewProperty(partnerTenant.Id, "KS-1", "khach-san-doi-tac-1", "Hồ Chí Minh", "quan-1-tphcm", PropertyType.Hotel);
                setup.Properties.AddRange(resort, withUpload, partnerProp);

                var rt1 = NewRoomType(seedTenant.Id, resort.Id, "DLX", 1_500_000m, null);
                rt1.Name = "An Lam Garden Suite"; // legacy unaccented seed room name
                var rt2 = NewRoomType(seedTenant.Id, resort.Id, "OCEAN-SUI", 3_000_000m, "   ");
                var rtUser = NewRoomType(seedTenant.Id, withUpload.Id, "STD", 900_000m, UserUploadedUrl);
                var rtPartner = NewRoomType(partnerTenant.Id, partnerProp.Id, "STD", 800_000m, null);
                setup.RoomTypes.AddRange(rt1, rt2, rtUser, rtPartner);
                await setup.SaveChangesAsync();

                seedResortRt1 = rt1.Id;
                seedResortRt2 = rt2.Id;
                seedUserImageRt = rtUser.Id;
                partnerRt = rtPartner.Id;
            }

            var ambientTenant = Guid.NewGuid();
            tenantSvc.TenantId = ambientTenant;
            propertySvc.PropertyId = null;
            propertySvc.IsTenantWide = false;

            // Act: run through the fail-closed scope interceptor, exactly like production startup.
            SeedCatalogImageBackfillResult first;
            await using (var ctx = CreateDbContext(conn.ConnectionString, schema, tenantSvc, propertySvc, withScopeInterceptor: true))
            {
                first = await SeedCatalogImageBackfill.BackfillMissingImagesAsync(ctx, tenantSvc, propertySvc);
            }

            SeedCatalogImageBackfillResult second;
            await using (var ctx = CreateDbContext(conn.ConnectionString, schema, tenantSvc, propertySvc, withScopeInterceptor: true))
            {
                second = await SeedCatalogImageBackfill.BackfillMissingImagesAsync(ctx, tenantSvc, propertySvc);
            }

            // Assert: counts, idempotency and ambient scope restoration.
            Assert.Equal(2, first.SeedPropertiesInspected);
            Assert.Equal(3, first.RoomTypesInspected);
            Assert.Equal(2, first.RoomTypeImagesFilled);
            Assert.Equal(0, second.RoomTypeImagesFilled);
            Assert.Equal(ambientTenant, tenantSvc.TenantId);
            Assert.False(propertySvc.IsTenantWide);
            Assert.Null(propertySvc.PropertyId);

            await using var verify = CreateDbContext(conn.ConnectionString, schema, new ScopeTenantService(), new ScopePropertyService(), withScopeInterceptor: false);
            var rts = await verify.RoomTypes.IgnoreQueryFilters().AsNoTracking().ToDictionaryAsync(rt => rt.Id);

            // Seed room types got deterministic bundled assets: exterior for the cheapest, distinct interior next.
            Assert.Equal("/images/danang-ocean-suites.png", rts[seedResortRt1].ImageUrl);
            Assert.Equal("An Lâm Garden Suite", rts[seedResortRt1].Name);
            Assert.StartsWith("/images/", rts[seedResortRt2].ImageUrl);
            Assert.NotEqual(rts[seedResortRt1].ImageUrl, rts[seedResortRt2].ImageUrl);
            AssertBundledAssetExists(rts[seedResortRt1].ImageUrl!);
            AssertBundledAssetExists(rts[seedResortRt2].ImageUrl!);

            // User-uploaded image is never overwritten; partner tenant data is never touched.
            Assert.Equal(UserUploadedUrl, rts[seedUserImageRt].ImageUrl);
            Assert.Equal("Room STD", rts[seedUserImageRt].Name);
            Assert.Null(rts[partnerRt].ImageUrl);

            // Seed chain logo is filled additively while partner tenant logo stays null.
            var tenants = await verify.Tenants.IgnoreQueryFilters().AsNoTracking().ToDictionaryAsync(t => t.Code);
            Assert.Equal("/images/danang-ocean-suites.png", tenants["SCR"].LogoUrl);
            Assert.Null(tenants["KSSG"].LogoUrl);

            // Public property & brand DTO queries now expose real images after backfill.
            var locationSvc = new LocationLookupService();
            var propsHandler = new GetPublicPropertiesQueryHandler(verify, locationSvc);
            var publicProps = await propsHandler.Handle(new GetPublicPropertiesQuery(TenantSlug: "sun-coast-resorts"), CancellationToken.None);
            var resortDto = Assert.Single(publicProps, p => p.Slug == "seed-resort-da-nang");
            Assert.Equal("/images/danang-ocean-suites.png", resortDto.ThumbnailUrl);
            Assert.Equal(2, resortDto.GalleryUrls.Count);

            var brandsHandler = new GetPublicBrandsQueryHandler(verify, locationSvc);
            var publicBrands = await brandsHandler.Handle(new GetPublicBrandsQuery(), CancellationToken.None);
            var scrBrand = Assert.Single(publicBrands, b => b.Slug == "sun-coast-resorts");
            Assert.Equal("/images/danang-ocean-suites.png", scrBrand.LogoUrl);
        }
        finally
        {
            await DropSchemaAsync(conn, schema);
        }
    }

    [Fact]
    public void SeedTenantCodes_CoverEveryTenantUsedByTheRealDataCatalogue()
    {
        var catalogueTenantCodes = RealData34ProvincesSeeder.Get34ProvincesCatalogue()
            .Select(d => d.TenantCode)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        Assert.All(catalogueTenantCodes, code => Assert.Contains(code, SeedCatalogImageBackfill.SeedTenantCodes));
        Assert.Contains(LocalDevDataSeeder.SeedTenantCode, SeedCatalogImageBackfill.SeedTenantCodes);
    }

    [Fact]
    public void TouristZones_AllExposeBundledImageUrls()
    {
        var zones = new LocationLookupService().GetTouristZones();

        Assert.NotEmpty(zones);
        Assert.All(zones, zone =>
        {
            Assert.False(string.IsNullOrWhiteSpace(zone.ImageUrl), $"Tourist zone '{zone.Slug}' has no ImageUrl.");
            AssertBundledAssetExists(zone.ImageUrl!);
        });
    }

    private static void AssertBundledAssetExists(string url)
    {
        Assert.StartsWith("/images/", url);
        var publicDir = FindFrontendPublicDirectory();
        if (publicDir == null)
        {
            return; // Backend-only checkout: path shape is still asserted above.
        }

        var file = Path.Combine(publicDir, url.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
        Assert.True(File.Exists(file), $"Bundled storefront asset '{url}' does not exist at '{file}'.");
    }

    private static string? FindFrontendPublicDirectory()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null)
        {
            var candidate = Path.Combine(dir.FullName, "frontend", "public");
            if (Directory.Exists(Path.Combine(candidate, "images")))
            {
                return candidate;
            }

            dir = dir.Parent;
        }

        return null;
    }
}
