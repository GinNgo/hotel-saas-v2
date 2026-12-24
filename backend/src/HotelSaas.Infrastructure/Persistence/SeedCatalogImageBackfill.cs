using HotelSaas.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Infrastructure.Persistence;

/// <summary>
/// Result summary of a <see cref="SeedCatalogImageBackfill"/> run.
/// </summary>
public sealed record SeedCatalogImageBackfillResult(
    int SeedPropertiesInspected,
    int RoomTypesInspected,
    int RoomTypeImagesFilled);

/// <summary>
/// Idempotent, additive backfill that assigns bundled storefront images (served by the frontend at
/// <c>/images/*.png</c>) to room types and brand logos of seed-owned demo properties that have no image yet,
/// and fixes legacy unaccented seed room names.
/// <para>
/// Why: the public storefront derives each property's thumbnail/gallery from its room types'
/// <c>ImageUrl</c>. Databases seeded before images were added to the seeders (e.g. staging), or where the
/// dev seeders are intentionally skipped (Staging without <c>AllowStagingDevSeed</c>), keep <c>NULL</c>
/// room type images, so every storefront card shows "Chưa có ảnh". This backfill runs on every startup
/// database init (including Staging) and:
/// </para>
/// <list type="bullet">
/// <item>only touches properties of the seed-owned demo tenants (<see cref="SeedTenantCodes"/> and
/// <see cref="SeedDemoTenantSlugs"/>); partner-registered tenants are never modified;</item>
/// <item>only fills <c>ImageUrl</c>/<c>LogoUrl</c> values that are NULL/blank — it never overwrites an existing
/// (e.g. user-uploaded) image and never deletes anything;</item>
/// <item>is deterministic, so repeated runs are no-ops once images are present.</item>
/// </list>
/// </summary>
public static class SeedCatalogImageBackfill
{
    /// <summary>
    /// Tenant codes owned by the built-in seeders (<see cref="RealData34ProvincesSeeder"/> and
    /// <see cref="LocalDevDataSeeder"/>).
    /// </summary>
    public static readonly IReadOnlySet<string> SeedTenantCodes =
        new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "GHG", "VEH", "SCR", "VHG", "MBV", "UEM" };

    /// <summary>
    /// Known demo tenant slugs seeded across local/staging environments (including standalone demo
    /// Grand Hotel / Saigon Star demo properties on staging).
    /// </summary>
    public static readonly IReadOnlySet<string> SeedDemoTenantSlugs =
        new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "grand-hotel-group",
            "vietnam-eco-heritage",
            "sun-coast-resorts",
            "viet-homestay-boutique",
            "mekong-highland-villas",
            "urban-express-stays",
            "grand-hotel-phu-nhuan",
            "grand-hotel-sai-gon-quan-1",
            "grand-hotel-saigon-q1",
            "saigon-star-boutique-hotel",
            "khach-san-sai-gon-central-luxury"
        };

    private static readonly IReadOnlyDictionary<string, string> DefaultChainLogoUrls =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["GHG"] = "/images/saigon-riverside-tower.png",
            ["VEH"] = "/images/dalat-pine-resort.png",
            ["SCR"] = "/images/danang-ocean-suites.png",
            ["VHG"] = "/images/hanoi-old-quarter-hotel.png",
            ["MBV"] = "/images/nhatrang-grand-hotel.png",
            ["UEM"] = "/images/executive-suite-river.png"
        };

    /// <summary>
    /// Fills missing room type images (and missing brand logos / legacy unaccented seed room names)
    /// for seed-owned properties. Safe to run repeatedly.
    /// Changes are saved per tenant under an explicit tenant-wide scope so the fail-closed
    /// <c>TenantPropertySaveChangesInterceptor</c> validates every row against its own tenant;
    /// the ambient scope is restored afterwards.
    /// </summary>
    public static async Task<SeedCatalogImageBackfillResult> BackfillMissingImagesAsync(
        ApplicationDbContext context,
        ICurrentTenantService? currentTenant = null,
        ICurrentPropertyService? currentProperty = null,
        CancellationToken cancellationToken = default,
        bool includeDemoGalleries = false)
    {
        ArgumentNullException.ThrowIfNull(context);

        var seedCodes = SeedTenantCodes.Select(c => c.ToUpperInvariant()).ToList();
        var seedSlugs = SeedDemoTenantSlugs.Select(s => s.ToLowerInvariant()).ToList();

        var seedTenants = await context.Tenants
            .IgnoreQueryFilters()
            .Where(t => seedCodes.Contains(t.Code.ToUpper()) || seedSlugs.Contains(t.Slug.ToLower()))
            .OrderBy(t => t.Code)
            .ToListAsync(cancellationToken);

        if (seedTenants.Count == 0)
        {
            return new SeedCatalogImageBackfillResult(0, 0, 0);
        }

        // Tenant itself is not ITenantScopedEntity; backfill missing chain LogoUrl additively.
        var tenantLogoUpdated = false;
        foreach (var tenant in seedTenants)
        {
            if (string.IsNullOrWhiteSpace(tenant.LogoUrl) &&
                DefaultChainLogoUrls.TryGetValue(tenant.Code ?? string.Empty, out var chainLogo))
            {
                tenant.LogoUrl = chainLogo;
                tenantLogoUpdated = true;
            }
        }

        if (tenantLogoUpdated)
        {
            await context.SaveChangesAsync(cancellationToken);
        }

        var catalogueBySlug = RealData34ProvincesSeeder.Get34ProvincesCatalogue()
            .GroupBy(d => d.Slug, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);

        var originalTenantId = currentTenant?.TenantId;
        var originalPropertyId = currentProperty?.PropertyId;
        var originalIsTenantWide = currentProperty?.IsTenantWide ?? false;

        var propertiesInspected = 0;
        var roomTypesInspected = 0;
        var filled = 0;

        try
        {
            foreach (var tenant in seedTenants)
            {
                var tenantId = tenant.Id;
                if (currentTenant != null)
                {
                    currentTenant.TenantId = tenantId;
                }

                if (currentProperty != null)
                {
                    currentProperty.IsTenantWide = true;
                    currentProperty.PropertyId = null;
                }

                var properties = await context.Properties
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Where(p => p.TenantId == tenantId)
                    .Select(p => new { p.Id, p.Code, p.Slug, p.City, p.TouristZoneSlug, p.PropertyType })
                    .ToListAsync(cancellationToken);

                if (properties.Count == 0)
                {
                    continue;
                }

                propertiesInspected += properties.Count;
                var propertyIds = properties.Select(p => p.Id).ToList();

                // Tracked: only rows with a missing image or legacy unaccented seed room name are modified.
                var roomTypes = await context.RoomTypes
                    .IgnoreQueryFilters()
                    .Where(rt => rt.TenantId == tenantId && propertyIds.Contains(rt.PropertyId))
                    .ToListAsync(cancellationToken);

                roomTypesInspected += roomTypes.Count;
                var modifiedForTenant = false;
                var filledForTenant = 0;

                foreach (var property in properties)
                {
                    var propRoomTypes = roomTypes.Where(rt => rt.PropertyId == property.Id).ToList();
                    if (propRoomTypes.Count == 0)
                    {
                        continue;
                    }

                    catalogueBySlug.TryGetValue(property.Slug ?? string.Empty, out var def);

                    // Deterministic ordering: catalogue order for known catalogue entries, otherwise
                    // cheapest first (matches the public storefront ordering), then by code.
                    var ordered = propRoomTypes
                        .OrderBy(rt => def != null ? IndexInCatalogue(def, rt.Code) : 0)
                        .ThenBy(rt => rt.BasePrice)
                        .ThenBy(rt => rt.Code, StringComparer.Ordinal)
                        .ToList();

                    for (var index = 0; index < ordered.Count; index++)
                    {
                        var rt = ordered[index];
                        if (RealData34ProvincesSeeder.LegacyUnaccentedSeedRoomNames.TryGetValue(
                                rt.Name ?? string.Empty,
                                out var accentedRoomName))
                        {
                            rt.Name = accentedRoomName;
                            modifiedForTenant = true;
                        }

                        // A non-null array records an explicit edit, including a deliberately empty gallery.
                        if (rt.AdditionalImageUrls != null) continue;
                        if (includeDemoGalleries)
                        {
                            var illustrations = DemoGallery(rt, index);
                            if (illustrations != null)
                            {
                                if (string.IsNullOrWhiteSpace(rt.ImageUrl))
                                {
                                    rt.ImageUrl = illustrations[0];
                                    filledForTenant++;
                                }
                                rt.AdditionalImageUrls = illustrations.Skip(1).ToArray();
                                modifiedForTenant = true;
                                continue;
                            }
                        }
                        if (!string.IsNullOrWhiteSpace(rt.ImageUrl))
                        {
                            continue;
                        }

                        rt.ImageUrl = RealData34ProvincesSeeder.ResolveSeedRoomImage(
                            def?.Code ?? property.Code ?? string.Empty,
                            def?.TouristZoneSlug ?? property.TouristZoneSlug,
                            def?.City ?? property.City,
                            def?.PropertyType ?? property.PropertyType,
                            rt.Code ?? string.Empty,
                            rt.Name ?? string.Empty,
                            rt.BasePrice,
                            index);
                        filledForTenant++;
                        modifiedForTenant = true;
                    }
                }

                if (modifiedForTenant)
                {
                    await context.SaveChangesAsync(cancellationToken);
                    filled += filledForTenant;
                }
            }
        }
        finally
        {
            if (currentTenant != null)
            {
                currentTenant.TenantId = originalTenantId;
            }

            if (currentProperty != null)
            {
                currentProperty.PropertyId = originalPropertyId;
                currentProperty.IsTenantWide = originalIsTenantWide;
            }
        }

        return new SeedCatalogImageBackfillResult(propertiesInspected, roomTypesInspected, filled);
    }

    // Only augment known bundled seed images, never partner links or uploaded photos.
    private static string[]? DemoGallery(RoomType room, int index)
    {
        string[] rooms = ["standard-twin-heritage", "deluxe-double-pine", "executive-suite-river",
            "family-ocean-suite", "presidential-penthouse"];
        string[] exteriors = ["dalat-pine-resort", "danang-ocean-suites", "hanoi-old-quarter-hotel",
            "nhatrang-grand-hotel", "riverside-garden-retreat", "saigon-riverside-tower"];
        var cover = room.ImageUrl?.Trim();
        if (!string.IsNullOrEmpty(cover) && !rooms.Concat(exteriors).Any(name =>
                cover == $"/images/{name}.png" || cover == $"/images/{name}.webp"))
            return null;

        var start = room.MaxOccupancy >= 4 ? 3 : index % rooms.Length;
        var result = new List<string>();
        if (!string.IsNullOrEmpty(cover)) result.Add(cover);
        for (int i = 0; i < rooms.Length && result.Count < 3; i++)
        {
            var stem = "/images/" + rooms[(i + start) % rooms.Length];
            if (cover != stem + ".png" && cover != stem + ".webp") result.Add(stem + ".webp");
        }
        return result.ToArray();
    }

    private static int IndexInCatalogue(RealPropertySeedDefinition def, string roomTypeCode)
    {
        for (var i = 0; i < def.RoomTypes.Count; i++)
        {
            if (string.Equals(def.RoomTypes[i].Code, roomTypeCode, StringComparison.OrdinalIgnoreCase))
            {
                return i;
            }
        }

        return int.MaxValue;
    }
}
