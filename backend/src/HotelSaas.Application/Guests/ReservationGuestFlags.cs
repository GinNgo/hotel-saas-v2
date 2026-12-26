using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Guests;

/// <summary>Resolve current profile flags for a page without loading guest notes or identifiers into DTOs.</summary>
public static class ReservationGuestFlags
{
    public static async Task<Dictionary<Guid, bool>> LoadAsync(IApplicationDbContext db, Guid tenantId,
        IEnumerable<Reservation> bookings, CancellationToken ct)
    {
        var keys = bookings.Where(r => r.TenantId == tenantId).Select(r => new
        {
            r.Id,
            Phone = GuestProfileValidationRules.NormalizePhone(r.GuestPhone),
            Email = GuestProfileValidationRules.NormalizeEmail(r.GuestEmail)
        }).ToArray();
        var phones = keys.Where(k => k.Phone != null).Select(k => k.Phone!).Distinct().ToArray();
        var emails = keys.Where(k => k.Phone == null && k.Email != null).Select(k => k.Email!).Distinct().ToArray();
        if (phones.Length == 0 && emails.Length == 0) return [];

        DbSet<GuestProfile> profiles;
        try { profiles = db.GuestProfiles; }
        catch (NotImplementedException) { return []; } // Contexts without guest profiles use the saved flag.

        var matches = await profiles.AsNoTracking().Where(p => p.TenantId == tenantId &&
            ((p.NormalizedPhone != null && phones.Contains(p.NormalizedPhone)) ||
             (p.NormalizedEmail != null && emails.Contains(p.NormalizedEmail))))
            .Select(p => new { p.NormalizedPhone, p.NormalizedEmail, p.IsBlacklisted })
            .ToListAsync(ct);
        var result = new Dictionary<Guid, bool>();
        foreach (var key in keys)
        {
            var match = matches.FirstOrDefault(p => key.Phone != null
                ? key.Phone == p.NormalizedPhone
                : key.Email != null && key.Email == p.NormalizedEmail);
            if (match != null) result[key.Id] = match.IsBlacklisted;
        }
        return result;
    }
}
