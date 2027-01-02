using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Platform.Queries.GetPlatformTenants;
using HotelSaas.Application.Subscriptions.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Subscriptions.Common;

public static partial class SubscriptionCatalogHelper
{
    public static List<SubscriptionPlanCatalogDto> BuildFallbackCatalog() => new()
    {
        new SubscriptionPlanCatalogDto
        {
            Tier = (int)SubscriptionTier.Basic,
            PlanCode = "STARTER",
            Name = "Gói Khởi Nghiệp (Starter)",
            Description = "Lý tưởng cho nhà nghỉ, khách sạn độc lập quy mô nhỏ vừa bắt đầu chuyển đổi số.",
            MonthlyPrice = 299000m,
            AnnualPrice = 2990000m,
            Prices = SubscriptionPricing.Quote(new SubscriptionPlan { MonthlyPrice = 299000m }),
            MaxRooms = 15,
            MaxProperties = 1,
            MaxStaff = 3,
            HasVnPay = false,
            HasAdvancedReports = false,
            Badge = "Tiết kiệm",
            IsPopular = false,
            Features = StandardFeatures(SubscriptionTier.Basic, false)
        },
        new SubscriptionPlanCatalogDto
        {
            Tier = (int)SubscriptionTier.Pro,
            PlanCode = "PRO",
            Name = "Gói Chuyên Nghiệp (Pro)",
            Description = "Lựa chọn hàng đầu cho khách sạn boutique, chuỗi 2-3 chi nhánh cần tối ưu doanh thu.",
            MonthlyPrice = 699000m,
            AnnualPrice = 6990000m,
            Prices = SubscriptionPricing.Quote(new SubscriptionPlan { MonthlyPrice = 699000m }),
            MaxRooms = 50,
            MaxProperties = 3,
            MaxStaff = 10,
            HasVnPay = false,
            HasAdvancedReports = true,
            Badge = "Phổ biến nhất",
            IsPopular = true,
            Features = StandardFeatures(SubscriptionTier.Pro, true)
        },
        new SubscriptionPlanCatalogDto
        {
            Tier = (int)SubscriptionTier.Enterprise,
            PlanCode = "ENTERPRISE",
            Name = "Gói Doanh Nghiệp (Enterprise)",
            Description = "Giải pháp toàn diện cho chuỗi khách sạn lớn, resort cao cấp và tập đoàn quản trị lưu trú.",
            MonthlyPrice = 1499000m,
            AnnualPrice = 14990000m,
            Prices = SubscriptionPricing.Quote(new SubscriptionPlan { MonthlyPrice = 1499000m }),
            MaxRooms = 9999,
            MaxProperties = 50,
            MaxStaff = 100,
            HasVnPay = false,
            HasAdvancedReports = true,
            Badge = "Toàn diện",
            IsPopular = false,
            Features = StandardFeatures(SubscriptionTier.Enterprise, true)
        }
    };

    private static List<string> StandardFeatures(SubscriptionTier tier, bool advanced)
    {
        var features = new List<string>
        {
            "Quản lý phòng và đặt phòng theo giờ, đêm, ngày",
            "Danh mục và bán dịch vụ theo cơ sở, ghi vào hóa đơn phòng",
            "Báo cáo doanh thu và công suất",
            "In hóa đơn và phiếu VietQR"
        };
        if (tier is SubscriptionTier.Pro or SubscriptionTier.Enterprise)
        {
            features.Add("Quản lý tồn kho, giá vốn và lợi nhuận gộp dịch vụ");
        }
        if (advanced)
        {
            features.Add("Giá phòng bình quân (ADR) và doanh thu trên mỗi phòng khả dụng (RevPAR)");
            features.Add("Xem và áp dụng gợi ý giá phòng AI");
            features.Add("Tóm tắt doanh thu và ưu tiên hành động bằng AI");
        }
        return features;
    }

    public static async Task<SubscriptionPlanCatalogDto> GetTenantPlanAsync(
        IApplicationDbContext context, Guid tenantId, CancellationToken cancellationToken)
    {
        Subscription? subscription;
        try
        {
            subscription = await context.Subscriptions.IgnoreQueryFilters().AsNoTracking()
                .Where(s => s.TenantId == tenantId)
                .OrderByDescending(s => s.CreatedAtUtc)
                .ThenByDescending(s => s.Id)
                .FirstOrDefaultAsync(cancellationToken);
        }
        catch (NotImplementedException)
        {
            return ResolvePlanForTier([], SubscriptionTier.Basic);
        }

        var tier = subscription == null
            ? await LegacyTierAsync(context, tenantId, cancellationToken) ?? SubscriptionTier.Basic
            : IsBlocked(subscription, DateTime.UtcNow) ? SubscriptionTier.Basic : subscription.Tier;
        return ResolvePlanForTier(await LoadCatalogAsync(context, false, cancellationToken), tier);
    }

    // A tenant-level assignment predates subscription history. Never use it to
    // restore access after a subscription has expired or been suspended.
    internal static async Task<SubscriptionTier?> LegacyTierAsync(
        IApplicationDbContext context, Guid tenantId, CancellationToken cancellationToken)
    {
        var tier = await context.Tenants.AsNoTracking()
            .Where(t => t.Id == tenantId && t.Status == TenantStatus.Active)
            .Select(t => (SubscriptionTier?)t.SubscriptionTier)
            .FirstOrDefaultAsync(cancellationToken);
        return tier.HasValue && Enum.IsDefined(tier.Value) ? tier : null;
    }

    internal static async Task<List<SubscriptionPlanCatalogDto>> LoadCatalogAsync(
        IApplicationDbContext context,
        bool activeOnly,
        CancellationToken cancellationToken)
    {
        List<SubscriptionPlan> dbPlans;
        try
        {
            var query = context.SubscriptionPlans.AsNoTracking();
            dbPlans = await query
                .OrderBy(p => p.SortOrder)
                .ThenBy(p => p.MonthlyPrice)
                .ThenBy(p => p.Id)
                .ToListAsync(cancellationToken);
        }
        catch (NotImplementedException)
        {
            dbPlans = new List<SubscriptionPlan>();
        }

        if (dbPlans.Count == 0)
        {
            return BuildFallbackCatalog();
        }

        var result = new List<SubscriptionPlanCatalogDto>(dbPlans.Count);
        foreach (var p in dbPlans)
        {
            // An explicitly disabled catalog must stay empty, even when every plan is disabled.
            if (activeOnly && !p.IsActive) continue;
            var mappedTier = MapPlanCodeToTier(p.Code, p.SortOrder);
            var advanced = mappedTier != SubscriptionTier.Basic && p.HasAdvancedReports;
            // Derive core claims from current entitlements. Keep unrelated custom benefits.
            var features = StandardFeatures(mappedTier, advanced);
            foreach (var feature in ParseFeatures(p.FeaturesJson))
            {
                if (!string.IsNullOrWhiteSpace(feature) && !IsLegacyClaim(feature, mappedTier, advanced)
                    && !features.Contains(feature.Trim(), StringComparer.OrdinalIgnoreCase))
                {
                    features.Add(feature.Trim());
                }
            }
            var description = p.Description ?? string.Empty;
            if (IsLegacyClaim(description, mappedTier, advanced))
            {
                description = BuildFallbackCatalog().First(d => d.Tier == (int)mappedTier).Description;
            }
            var badge = p.IsPopular
                ? "Phổ biến nhất"
                : mappedTier == SubscriptionTier.Enterprise
                    ? "Toàn diện"
                    : "Tiêu chuẩn";

            result.Add(new SubscriptionPlanCatalogDto
            {
                Tier = (int)mappedTier,
                PlanCode = p.Code,
                Name = p.Name,
                Description = description,
                MonthlyPrice = p.MonthlyPrice,
                Prices = SubscriptionPricing.Quote(p),
                AnnualPrice = p.YearlyPrice > 0m ? p.YearlyPrice : p.MonthlyPrice * 10m,
                MaxRooms = Math.Max(1, p.MaxRooms),
                MaxProperties = Math.Max(1, p.MaxProperties),
                MaxStaff = Math.Max(1, p.MaxStaff),
                HasVnPay = false,
                HasAdvancedReports = advanced,
                Badge = badge,
                IsPopular = p.IsPopular,
                Features = features
            });
        }

        return result;
    }

    internal static bool IsLegacyClaim(string text, SubscriptionTier tier, bool advanced)
    {
        static bool Matches(string input, string pattern) =>
            System.Text.RegularExpressions.Regex.IsMatch(input, pattern,
                System.Text.RegularExpressions.RegexOptions.IgnoreCase | System.Text.RegularExpressions.RegexOptions.CultureInvariant);

        return Matches(text, @"vn\s*pay|không giới hạn|unlimited|dưới 15 phòng|SLA|99\.9%|P&L|khóa từ|24/7|loyalty|tích điểm|thanh toán tự động|toàn bộ tính năng gói|hỗ trợ chuỗi tối đa|báo cáo doanh thu & công suất cơ bản")
            || (!advanced && Matches(text, @"\bAI\b|\bADR\b|\bRevPAR\b|trí tuệ nhân tạo|gợi ý giá|báo cáo nâng cao"))
            || (tier == SubscriptionTier.Basic && Matches(text, @"\bkho\b|giá vốn|lợi nhuận|inventory|profit"));
    }

    internal static SubscriptionPlanCatalogDto ResolvePlanForTier(
        IReadOnlyList<SubscriptionPlanCatalogDto> catalog,
        SubscriptionTier tier)
    {
        var byCode = catalog.FirstOrDefault(p =>
            GetPlatformTenantsQueryHandler.PlanMatchesTier(p.PlanCode, tier));
        if (byCode != null) return byCode;

        // Display order alone is not an entitlement. Keep the other published Pro alias.
        if (tier == SubscriptionTier.Pro && catalog.FirstOrDefault(p =>
            string.Equals(p.PlanCode?.Trim(), "PROFESSIONAL", StringComparison.OrdinalIgnoreCase)) is { } pro)
            return pro;

        return BuildFallbackCatalog().First(p => p.Tier == (int)tier);
    }

    internal static SubscriptionTier MapPlanCodeToTier(string? planCode, int sortOrder = 1)
    {
        var code = planCode?.Trim().ToUpperInvariant() ?? string.Empty;
        return code switch
        {
            "STARTER" or "BASIC" => SubscriptionTier.Basic,
            "PRO" or "PROFESSIONAL" => SubscriptionTier.Pro,
            "ENTERPRISE" or "ENT" => SubscriptionTier.Enterprise,
            _ => sortOrder >= 3
                ? SubscriptionTier.Enterprise
                : sortOrder == 2
                    ? SubscriptionTier.Pro
                    : SubscriptionTier.Basic
        };
    }

    internal static List<string> ParseFeatures(string? featuresJson)
    {
        if (string.IsNullOrWhiteSpace(featuresJson))
        {
            return new List<string>();
        }

        try
        {
            return JsonSerializer.Deserialize<List<string>>(featuresJson) ?? new List<string>();
        }
        catch (JsonException)
        {
            return new List<string>();
        }
    }

    internal static (SubscriptionTier? Tier, BillingCycle? Cycle) ParseUpgradeMetadata(string? transactionRef, string? invoiceNumber)
    {
        if (!string.IsNullOrWhiteSpace(transactionRef) &&
            transactionRef.StartsWith("SUB_", StringComparison.OrdinalIgnoreCase))
        {
            var parts = transactionRef.Split('_', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 3 &&
                int.TryParse(parts[1], NumberStyles.Integer, CultureInfo.InvariantCulture, out var tierVal) &&
                Enum.IsDefined(typeof(SubscriptionTier), tierVal) &&
                int.TryParse(parts[2], NumberStyles.Integer, CultureInfo.InvariantCulture, out var cycleVal) &&
                Enum.IsDefined(typeof(BillingCycle), cycleVal))
            {
                return ((SubscriptionTier)tierVal, (BillingCycle)cycleVal);
            }
        }

        if (!string.IsNullOrWhiteSpace(invoiceNumber) &&
            invoiceNumber.StartsWith("INV-SUB-", StringComparison.OrdinalIgnoreCase))
        {
            var parts = invoiceNumber.Split('-', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 5 &&
                int.TryParse(parts[3], NumberStyles.Integer, CultureInfo.InvariantCulture, out var tierVal) &&
                Enum.IsDefined(typeof(SubscriptionTier), tierVal) &&
                int.TryParse(parts[4], NumberStyles.Integer, CultureInfo.InvariantCulture, out var cycleVal) &&
                Enum.IsDefined(typeof(BillingCycle), cycleVal))
            {
                return ((SubscriptionTier)tierVal, (BillingCycle)cycleVal);
            }
        }

        return (null, null);
    }

    internal static SubscriptionPaymentHistoryDto MapPaymentDto(SubscriptionPayment p)
    {
        var (tier, cycle) = ParseUpgradeMetadata(p.TransactionRef, p.InvoiceNumber);
        return new SubscriptionPaymentHistoryDto
        {
            Id = p.Id,
            Amount = p.Amount,
            Method = p.Method.ToString(),
            Status = p.Status.ToString(),
            TransactionRef = p.TransactionRef,
            InvoiceNumber = p.InvoiceNumber,
            PaidAtUtc = p.PaidAtUtc,
            CreatedAtUtc = p.CreatedAtUtc,
            TargetTier = tier.HasValue ? (int)tier.Value : null,
            BillingCycle = cycle?.ToString()
        };
    }
}
