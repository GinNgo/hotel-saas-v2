using System.Text.RegularExpressions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Guests.DTOs;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Guests.Queries.GetGuestDirectory;

public sealed record GetGuestDirectoryQuery : IRequest<PagedResult<GuestDirectoryItemDto>>
{
    public string? Search { get; init; }
    public string? SortBy { get; init; }
    public string? SortDirection { get; init; }
    public string? LoyaltyTier { get; init; }
    public bool? IsVip { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = ListQuery.DefaultSize;
}

public sealed class GetGuestDirectoryQueryHandler : IRequestHandler<GetGuestDirectoryQuery, PagedResult<GuestDirectoryItemDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;

    public GetGuestDirectoryQueryHandler(
        IApplicationDbContext context,
        ICurrentTenantService currentTenantService)
    {
        _context = context;
        _currentTenantService = currentTenantService;
    }

    public async Task<PagedResult<GuestDirectoryItemDto>> Handle(
        GetGuestDirectoryQuery request,
        CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            return new PagedResult<GuestDirectoryItemDto>(Array.Empty<GuestDirectoryItemDto>(), 0, Math.Max(1, request.Page), ListQuery.Size(request.PageSize));
        }

        // Load persisted GuestProfiles for this tenant (graceful fallback if DbSet is unavailable in legacy mocks)
        List<GuestProfile> persistedProfiles;
        try
        {
            persistedProfiles = await _context.GuestProfiles
                .AsNoTracking()
                .Where(gp => gp.TenantId == tenantId.Value)
                .ToListAsync(cancellationToken);
        }
        catch (Exception ex) when (ex is NotImplementedException or NotSupportedException)
        {
            persistedProfiles = new List<GuestProfile>();
        }

        var profileByPhone = new Dictionary<string, GuestProfile>(StringComparer.OrdinalIgnoreCase);
        var profileByEmail = new Dictionary<string, GuestProfile>(StringComparer.OrdinalIgnoreCase);
        foreach (var gp in persistedProfiles)
        {
            if (!string.IsNullOrWhiteSpace(gp.NormalizedPhone))
            {
                profileByPhone[gp.NormalizedPhone] = gp;
            }
            if (!string.IsNullOrWhiteSpace(gp.NormalizedEmail))
            {
                profileByEmail[gp.NormalizedEmail] = gp;
            }
        }

        // Aggregate guest data from Reservations in this tenant
        var reservationsQuery = _context.Reservations
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId.Value);

        // Filter identities, not individual stays, so searching never changes a guest's totals.
        var groups = reservationsQuery.GroupBy(GuestIdentity.Key);
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim().ToLowerInvariant();
            var namePattern = ListQuery.NamePattern(search);
            var matchedProfiles = persistedProfiles
                .Where(gp =>
                    (!string.IsNullOrWhiteSpace(gp.IdNumber) && gp.IdNumber.ToLower().Contains(search)) ||
                    gp.FullName.ToLower().Contains(search) ||
                    (namePattern != null && Regex.IsMatch(gp.FullName.ToLower(), namePattern)) ||
                    (!string.IsNullOrWhiteSpace(gp.NormalizedPhone) && gp.NormalizedPhone.ToLower().Contains(search)) ||
                    (!string.IsNullOrWhiteSpace(gp.NormalizedEmail) && gp.NormalizedEmail.ToLower().Contains(search)))
                .ToList();
            var matchedEmails = matchedProfiles
                .Select(gp => gp.NormalizedEmail)
                .Where(email => !string.IsNullOrWhiteSpace(email))
                .ToArray();
            var matchedPhones = matchedProfiles
                .Select(gp => gp.NormalizedPhone)
                .Where(p => !string.IsNullOrWhiteSpace(p))
                .ToArray();

            groups = groups.Where(g => g.Any(r =>
                r.GuestName.ToLower().Contains(search) ||
                (namePattern != null && Regex.IsMatch(r.GuestName.ToLower(), namePattern)) ||
                (r.GuestPhone != null && r.GuestPhone.Contains(search)) ||
                (r.GuestEmail != null && r.GuestEmail.ToLower().Contains(search)) ||
                (r.GuestEmail != null && matchedEmails.Contains(r.GuestEmail.Trim().ToLower())) ||
                (r.GuestPhone != null && matchedPhones.Contains(r.GuestPhone.Trim()))));
        }

        // Keep phone-less guests addressable using the same identity as history and updates.
        var grouped = groups
            .Select(g => new
            {
                GuestKey = g.Key,
                ReservationId = g.OrderByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id).Select(r => r.Id).First(),
                PhoneNumber = g.OrderByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id).Select(r => r.GuestPhone).FirstOrDefault() ?? string.Empty,
                FullName = g.OrderByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id).Select(r => r.GuestName).FirstOrDefault() ?? string.Empty,
                Email = g.OrderByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id).Select(r => r.GuestEmail).FirstOrDefault(),
                GuestUserId = g.OrderByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id).Select(r => r.GuestUserId).FirstOrDefault(),
                TotalBookings = g.Count(),
                CompletedStays = g.Count(r => r.Status == ReservationStatus.CheckedOut),
                CancelledBookings = g.Count(r => r.Status == ReservationStatus.Cancelled),
                TotalSpent = g.Where(r => r.Status == ReservationStatus.CheckedOut || r.Status == ReservationStatus.CheckedIn || r.Status == ReservationStatus.Confirmed)
                              .Sum(r => (decimal?)r.TotalAmount) ?? 0m,
                LastStayDate = g.Max(r => (DateTime?)r.CreatedAtUtc),
                Notes = g.OrderByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id).Select(r => r.Notes).FirstOrDefault()
            });

        var page = Math.Max(1, request.Page);
        var pageSize = ListQuery.Size(request.PageSize);
        var sortBy = request.SortBy?.Trim().ToLowerInvariant();
        var ascending = string.Equals(request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);
        // Display names and tiers can come from profiles or memberships, after aggregation.
        var pageAfterEnrichment = sortBy is "fullname" or "loyaltytier" or "phonenumber"
            || !string.IsNullOrWhiteSpace(request.LoyaltyTier) || request.IsVip.HasValue;

        var orderedQuery = (sortBy switch
        {
            "completedstays" => ascending ? grouped.OrderBy(g => g.CompletedStays) : grouped.OrderByDescending(g => g.CompletedStays),
            "totalspent" when ascending => grouped.OrderBy(g => g.TotalSpent).ThenByDescending(g => g.CompletedStays),
            _ => grouped.OrderByDescending(g => g.TotalSpent).ThenByDescending(g => g.CompletedStays)
        }).ThenBy(g => g.GuestKey);

        var candidateRows = pageAfterEnrichment
            ? await orderedQuery.ToListAsync(cancellationToken)
            : await orderedQuery
                .Skip(ListQuery.Offset(page, pageSize))
                .Take(pageSize)
                .ToListAsync(cancellationToken);

        var totalCount = pageAfterEnrichment
            ? 0
            : await grouped.CountAsync(cancellationToken);

        // Fetch loyalty cards for users if any
        var userIds = candidateRows
            .Where(r => r.GuestUserId.HasValue)
            .Select(r => r.GuestUserId!.Value)
            .Distinct()
            .ToList();

        var loyaltyMap = new Dictionary<Guid, (string Tier, int Points)>();
        if (userIds.Count > 0)
        {
            var memberships = await _context.GuestLoyaltyMemberships
                .AsNoTracking()
                .Where(m => m.TenantId == tenantId.Value && userIds.Contains(m.UserId))
                .ToListAsync(cancellationToken);

            foreach (var m in memberships)
            {
                loyaltyMap[m.UserId] = (m.Tier.ToString(), m.PointsBalance);
            }
        }

        var items = candidateRows.Select(r =>
        {
            var normalizedPhone = GuestProfileValidationRules.NormalizePhone(r.PhoneNumber);
            var normalizedEmail = GuestProfileValidationRules.NormalizeEmail(r.Email);

            GuestProfile? matchedProfile = null;
            if (!string.IsNullOrWhiteSpace(normalizedPhone) && profileByPhone.TryGetValue(normalizedPhone, out var byPhone))
            {
                matchedProfile = byPhone;
            }
            else if (!string.IsNullOrWhiteSpace(normalizedEmail) && profileByEmail.TryGetValue(normalizedEmail, out var byEmail))
            {
                matchedProfile = byEmail;
            }

            var tier = "Standard";
            var points = 0;
            if (r.GuestUserId.HasValue && loyaltyMap.TryGetValue(r.GuestUserId.Value, out var l))
            {
                tier = l.Tier;
                points = l.Points;
            }
            else if (r.CompletedStays >= 2)
            {
                tier = "Silver";
            }

            var autoVip = r.TotalSpent >= 5_000_000 || r.CompletedStays >= 3 || tier != "Standard";
            var snapshot = ReservationSnapshotHelper.TryDeserialize(r.Notes);
            var cleanNotes = Common.IdentityNoteRedactor.Redact(matchedProfile?.Notes) ?? ReservationSnapshotHelper.CleanCustomerNotes(r.Notes, snapshot);
            var effectiveVip = matchedProfile is not null
                ? matchedProfile.IsVip
                : (snapshot?.IsVip ?? autoVip);
            var effectiveBlacklisted = matchedProfile is not null
                ? matchedProfile.IsBlacklisted
                : (snapshot?.IsBlacklisted ?? false);
            var maskedId = GuestProfileValidationRules.MaskIdNumber(matchedProfile?.IdNumber);

            return new GuestDirectoryItemDto
            {
                Id = r.GuestUserId ?? r.ReservationId,
                GuestProfileId = matchedProfile?.Id,
                GuestKey = r.GuestKey,
                VipOverride = snapshot?.IsVip,
                UserId = r.GuestUserId,
                FullName = !string.IsNullOrWhiteSpace(matchedProfile?.FullName) ? matchedProfile.FullName : r.FullName,
                Email = matchedProfile?.NormalizedEmail ?? r.Email,
                PhoneNumber = !string.IsNullOrWhiteSpace(matchedProfile?.NormalizedPhone) ? matchedProfile.NormalizedPhone : r.PhoneNumber,
                IdCardNumber = maskedId,
                IdType = matchedProfile?.IdType,
                IdNumber = maskedId,
                Nationality = matchedProfile?.Nationality,
                DateOfBirth = matchedProfile?.DateOfBirth,
                TotalBookings = r.TotalBookings,
                CompletedStays = r.CompletedStays,
                TotalStays = matchedProfile is not null && matchedProfile.TotalStays > r.CompletedStays
                    ? matchedProfile.TotalStays
                    : r.CompletedStays,
                CancelledBookings = r.CancelledBookings,
                TotalSpent = r.TotalSpent,
                TotalSpentVnd = matchedProfile is not null && matchedProfile.TotalSpentVnd > r.TotalSpent
                    ? matchedProfile.TotalSpentVnd
                    : r.TotalSpent,
                LastStayDate = matchedProfile?.LastStayAtUtc ?? r.LastStayDate,
                LoyaltyTier = tier,
                PointsBalance = points,
                IsVip = effectiveVip,
                IsBlacklisted = effectiveBlacklisted,
                Notes = cleanNotes
            };
        }).ToList();

        if (pageAfterEnrichment)
        {
            if (!string.IsNullOrWhiteSpace(request.LoyaltyTier))
            {
                var filterTier = request.LoyaltyTier.Trim();
                items = items
                    .Where(i => string.Equals(i.LoyaltyTier, filterTier, StringComparison.OrdinalIgnoreCase))
                    .ToList();
            }

            if (request.IsVip.HasValue)
            {
                items = items
                    .Where(i => i.IsVip == request.IsVip.Value)
                    .ToList();
            }

            totalCount = items.Count;
            var names = StringComparer.Create(System.Globalization.CultureInfo.GetCultureInfo("vi-VN"), ignoreCase: true);
            static int TierRank(GuestDirectoryItemDto item) =>
                Enum.TryParse<LoyaltyTier>(item.LoyaltyTier, out var tier) ? (int)tier : 0;
            IEnumerable<GuestDirectoryItemDto> sorted = sortBy switch
            {
                "fullname" => (string.Equals(request.SortDirection, "desc", StringComparison.OrdinalIgnoreCase)
                    ? items.OrderByDescending(i => i.FullName, names)
                    : items.OrderBy(i => i.FullName, names)).ThenBy(i => i.GuestKey, StringComparer.Ordinal),
                "phonenumber" => items.OrderItems(i => i.PhoneNumber, request.SortDirection)
                    .ThenBy(i => i.GuestKey, StringComparer.Ordinal),
                "loyaltytier" => (ascending ? items.OrderBy(TierRank) : items.OrderByDescending(TierRank))
                    .ThenBy(i => i.GuestKey, StringComparer.Ordinal),
                _ => items
            };
            items = sorted
                .Skip(ListQuery.Offset(page, pageSize))
                .Take(pageSize)
                .ToList();
        }

        return new PagedResult<GuestDirectoryItemDto>(items, totalCount, page, pageSize);
    }
}
