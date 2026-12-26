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
    public string? LoyaltyTier { get; init; }
    public bool? IsVip { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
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
            return new PagedResult<GuestDirectoryItemDto>(Array.Empty<GuestDirectoryItemDto>(), 0, request.Page, request.PageSize);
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

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim().ToLower();
            var matchedPhones = persistedProfiles
                .Where(gp =>
                    (!string.IsNullOrWhiteSpace(gp.IdNumber) && gp.IdNumber.ToLower().Contains(search)) ||
                    gp.FullName.ToLower().Contains(search) ||
                    (!string.IsNullOrWhiteSpace(gp.NormalizedPhone) && gp.NormalizedPhone.ToLower().Contains(search)) ||
                    (!string.IsNullOrWhiteSpace(gp.NormalizedEmail) && gp.NormalizedEmail.ToLower().Contains(search)))
                .Select(gp => gp.NormalizedPhone)
                .Where(p => !string.IsNullOrWhiteSpace(p))
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            reservationsQuery = reservationsQuery.Where(r =>
                r.GuestName.ToLower().Contains(search) ||
                (r.GuestPhone != null && r.GuestPhone.Contains(search)) ||
                (r.GuestEmail != null && r.GuestEmail.ToLower().Contains(search)) ||
                (r.GuestPhone != null && matchedPhones.Contains(r.GuestPhone)));
        }

        // Keep phone-less guests addressable using the same identity as history and updates.
        var grouped = reservationsQuery
            .GroupBy(GuestIdentity.Key)
            .Select(g => new
            {
                GuestKey = g.Key,
                ReservationId = g.OrderByDescending(r => r.CreatedAtUtc).ThenBy(r => r.Id).Select(r => r.Id).First(),
                PhoneNumber = g.OrderByDescending(r => r.CreatedAtUtc).Select(r => r.GuestPhone).FirstOrDefault() ?? string.Empty,
                FullName = g.OrderByDescending(r => r.CreatedAtUtc).Select(r => r.GuestName).FirstOrDefault() ?? string.Empty,
                Email = g.OrderByDescending(r => r.CreatedAtUtc).Select(r => r.GuestEmail).FirstOrDefault(),
                GuestUserId = g.OrderByDescending(r => r.CreatedAtUtc).Select(r => r.GuestUserId).FirstOrDefault(),
                TotalBookings = g.Count(),
                CompletedStays = g.Count(r => r.Status == ReservationStatus.CheckedOut),
                CancelledBookings = g.Count(r => r.Status == ReservationStatus.Cancelled),
                TotalSpent = g.Where(r => r.Status == ReservationStatus.CheckedOut || r.Status == ReservationStatus.CheckedIn || r.Status == ReservationStatus.Confirmed)
                              .Sum(r => (decimal?)r.TotalAmount) ?? 0m,
                LastStayDate = g.Max(r => (DateTime?)r.CreatedAtUtc),
                Notes = g.OrderByDescending(r => r.CreatedAtUtc).Select(r => r.Notes).FirstOrDefault()
            });

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var hasPostFilters = !string.IsNullOrWhiteSpace(request.LoyaltyTier) || request.IsVip.HasValue;

        var orderedQuery = grouped
            .OrderByDescending(g => g.TotalSpent)
            .ThenByDescending(g => g.CompletedStays);

        var candidateRows = hasPostFilters
            ? await orderedQuery.ToListAsync(cancellationToken)
            : await orderedQuery
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);

        var totalCount = hasPostFilters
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

        if (hasPostFilters)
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
            items = items
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToList();
        }

        return new PagedResult<GuestDirectoryItemDto>(items, totalCount, page, pageSize);
    }
}
