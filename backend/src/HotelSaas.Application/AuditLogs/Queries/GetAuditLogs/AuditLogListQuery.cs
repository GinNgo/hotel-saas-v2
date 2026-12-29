using System.Globalization;
using System.Linq.Expressions;
using HotelSaas.Application.AuditLogs.DTOs;
using HotelSaas.Application.AuditLogs.Services;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.AuditLogs.Queries.GetAuditLogs;

internal static class AuditLogListQuery
{
    private sealed class Row
    {
        public required AuditLog Log { get; init; }
        public string? Actor { get; init; }
        public string? Email { get; init; }
        public string? Property { get; init; }
        public string? PropertyCode { get; init; }
        public string? Tenant { get; init; }
        public string? TenantCode { get; init; }
    }

    // The handlers have already authorized and scoped the root query, including property exclusions.
    public static async Task<PagedResult<AuditLogListItemDto>> ReadPageAsync(
        IApplicationDbContext context, IQueryable<AuditLog> scopedLogs, int page, int pageSize,
        string? search, string? sortBy, string? sortDirection, bool platform,
        CancellationToken cancellationToken)
    {
        page = Math.Max(1, page);
        pageSize = ListQuery.Size(pageSize);
        var offset = (long)(page - 1) * pageSize;
        var keyword = search?.Trim();
        var searching = !string.IsNullOrEmpty(keyword);
        var users = context.Users.AsNoTracking();
        var properties = context.Properties.AsNoTracking();
        var tenants = context.Tenants.AsNoTracking();

        // Project the display values before ordering. Tenant queries keep the global filters
        // and additionally match each property to its audit row's tenant.
        var rows = scopedLogs.Select(a => new Row
        {
            Log = a,
            Actor = users.Where(u => u.Id == a.UserId).Select(u => u.FullName).FirstOrDefault(),
            Email = users.Where(u => u.Id == a.UserId).Select(u => u.Email).FirstOrDefault(),
            Property = properties.Where(p => p.Id == a.PropertyId && p.TenantId == a.TenantId)
                .Select(p => p.Name).FirstOrDefault(),
            PropertyCode = properties.Where(p => p.Id == a.PropertyId && p.TenantId == a.TenantId)
                .Select(p => p.Code).FirstOrDefault(),
            Tenant = platform ? tenants.Where(t => t.Id == a.TenantId).Select(t => t.Name).FirstOrDefault() : null,
            TenantCode = platform ? tenants.Where(t => t.Id == a.TenantId).Select(t => t.Code).FirstOrDefault() : null
        });

        var ordered = Order(rows, sortBy, sortDirection, platform);
        var total = 0;
        var items = new List<AuditLogListItemDto>(pageSize);
        IQueryable<Row> candidates = ordered;
        if (!searching)
        {
            total = await scopedLogs.CountAsync(cancellationToken);
            if (offset >= total)
                return new PagedResult<AuditLogListItemDto>(items, total, page, pageSize);

            candidates = ordered.Skip((int)offset).Take(pageSize);
        }

        // Free text includes sanitized JSON. Stream the ordered scope and retain just one page
        // so matches beyond the former 5,000-row cutoff are counted without buffering all logs.
        await foreach (var row in candidates.AsAsyncEnumerable().WithCancellation(cancellationToken))
        {
            cancellationToken.ThrowIfCancellationRequested();
            var log = row.Log;
            var property = row.Property ?? (platform ? row.Tenant ?? "Nền tảng SaaS" : null);
            var propertyCode = row.PropertyCode ?? (platform ? row.TenantCode ?? "PLATFORM" : null);
            var safe = AuditPayloadSanitizer.SanitizeAndSummarize(
                log.Action, log.EntityName, log.OldValues, log.NewValues);

            if (searching)
            {
                if (!Matches(row, property, propertyCode, safe, keyword!)) continue;
                total++;
                if (total <= offset || items.Count >= pageSize) continue;
            }

            items.Add(new AuditLogListItemDto
            {
                Id = log.Id,
                TenantId = log.TenantId,
                TenantName = platform && log.TenantId == Guid.Empty ? "Nền tảng SaaS" : row.Tenant,
                PropertyId = log.PropertyId,
                PropertyName = property,
                PropertyCode = propertyCode,
                UserId = log.UserId,
                UserFullName = row.Actor,
                UserEmail = row.Email,
                Action = log.Action,
                EntityName = log.EntityName,
                EntityId = log.EntityId,
                CreatedAtUtc = GetAuditLogsQueryHandler.SpecifyUtc(log.CreatedAtUtc),
                ChangedFields = safe.ChangedFields,
                ChangeSummary = safe.ChangeSummary
            });
        }

        return new PagedResult<AuditLogListItemDto>(items, total, page, pageSize);
    }

    private static IOrderedQueryable<Row> Order(
        IQueryable<Row> rows, string? sortBy, string? sortDirection, bool platform)
    {
        var field = sortBy?.Trim().ToLowerInvariant();
        var ascending = sortDirection?.Trim().ToLowerInvariant() switch
        {
            null or "" => field is not (null or "" or "createdatutc"),
            "asc" => true,
            "desc" => false,
            _ => throw new BadRequestException("ERR_INVALID_SORT_DIRECTION", "Thứ tự sắp xếp không hợp lệ.")
        };

        if (field is null or "" or "createdatutc")
            return ascending
                ? rows.OrderBy(r => r.Log.CreatedAtUtc).ThenBy(r => r.Log.Id)
                : rows.OrderByDescending(r => r.Log.CreatedAtUtc).ThenByDescending(r => r.Log.Id);

        Expression<Func<Row, string>> key = field switch
        {
            "userfullname" => r => r.Actor ?? "Hệ thống",
            "propertyname" => r => r.Property ?? (platform ? r.Tenant ?? "Nền tảng SaaS" : "Toàn chuỗi (HQ)"),
            "action" => r => r.Log.Action,
            "entityname" => r => r.Log.EntityName,
            _ => throw new BadRequestException("ERR_INVALID_SORT_FIELD", "Cột sắp xếp nhật ký không hợp lệ.")
        };
        var sorted = ascending ? rows.OrderBy(key) : rows.OrderByDescending(key);
        return sorted.ThenByDescending(r => r.Log.CreatedAtUtc).ThenByDescending(r => r.Log.Id);
    }

    private static bool Matches(Row row, string? property, string? code,
        AuditPayloadSanitizer.SanitizedAuditPayload safe, string keyword)
    {
        bool Contains(string? value) => value?.Contains(keyword, StringComparison.OrdinalIgnoreCase) == true;
        bool MatchesName(string? value) => value != null && CultureInfo.InvariantCulture.CompareInfo.IndexOf(
            value, keyword, CompareOptions.IgnoreCase | CompareOptions.IgnoreNonSpace) >= 0;

        var log = row.Log;
        return Contains(log.Action) || Contains(log.EntityName) || Contains(log.EntityId.ToString()) ||
            Contains(log.Id.ToString()) || Contains(log.IpAddress) ||
            MatchesName(row.Actor ?? "Hệ thống") || Contains(row.Email) ||
            MatchesName(property ?? "Toàn chuỗi (HQ)") || Contains(code) ||
            MatchesName(row.Tenant) || Contains(row.TenantCode) ||
            Contains(safe.SanitizedOldValuesJson) || Contains(safe.SanitizedNewValuesJson) ||
            MatchesName(safe.ChangeSummary);
    }
}
