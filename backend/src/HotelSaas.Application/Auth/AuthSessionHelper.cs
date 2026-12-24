using HotelSaas.Application.Staff;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Auth.DTOs;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Auth;

/// <summary>
/// Shared internal helpers for consistent membership resolution, refresh token TTL,
/// and collision-free username generation across authentication handlers.
/// </summary>
internal static class AuthSessionHelper
{
    public const int RememberMeRefreshTokenDays = 30;
    public const int SessionRefreshTokenDays = 1;

    public static int GetRefreshTokenExpirationDays(bool rememberMe) =>
        rememberMe ? RememberMeRefreshTokenDays : SessionRefreshTokenDays;

    // Normalize once at login to JWT precision so every rotation has the exact same deadline.
    public static DateTime GetSessionDeadline(bool rememberMe) =>
        DateTimeOffset.FromUnixTimeSeconds(DateTimeOffset.UtcNow
            .AddDays(GetRefreshTokenExpirationDays(rememberMe)).ToUnixTimeSeconds()).UtcDateTime;

    public sealed record ResolvedSessionContext(
        IReadOnlyList<UserMembershipDto> ValidMemberships,
        Guid? TenantId,
        Guid? PropertyId,
        string? Scope,
        string? StaffRole,
        IReadOnlyList<string>? PermissionClaims);

    /// <summary>
    /// Resolves active staff memberships and initial token scope consistently across Password, Google, and Phone sign-in.
    /// Prefers TenantWide authority when multiple active profiles exist; otherwise issues a branch-selection bootstrap token.
    /// </summary>
    public static async Task<ResolvedSessionContext> ResolveActiveMembershipsAsync(
        IApplicationDbContext context,
        Guid userId,
        CancellationToken cancellationToken)
    {
        var staffProfiles = await context.TenantStaffMembers
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(ts => ts.Tenant)
            .Include(ts => ts.Property)
            .Include(ts => ts.Role!)
                .ThenInclude(r => r.Permissions)
                    .ThenInclude(rp => rp.Function)
            .Where(ts => ts.Role == null || ts.Role.TenantId == ts.TenantId || (ts.Role.TenantId == null && ts.Role.IsSystemRole))
            .Where(ts => ts.UserId == userId)
            .ToListAsync(cancellationToken);

        var activeStaffProfiles = staffProfiles
            .Where(ts => ts.IsActive &&
                         ts.Tenant != null && ts.Tenant.Status == TenantStatus.Active &&
                         (ts.PropertyId == null || (ts.Property != null && ts.Property.Status == PropertyStatus.Active)))
            .ToList();

        var validMemberships = activeStaffProfiles.Select(ts => new UserMembershipDto(
            ts.Id,
            ts.TenantId,
            ts.Tenant?.Name ?? string.Empty,
            ts.Tenant?.Code ?? string.Empty,
            ts.PropertyId,
            ts.Property?.Name,
            ts.Property?.Code,
            (ts.Role == null ? ts.StaffRole : StaffRoleMapping.Resolve(ts.Role, ts.StaffRole)).ToString(),
            ts.Role?.Name ?? (ts.Role == null ? ts.StaffRole : StaffRoleMapping.Resolve(ts.Role, ts.StaffRole)).ToString(),
            ts.PropertyId == null
        )).ToList();

        Guid? tenantId = null;
        Guid? propertyId = null;
        string? scope = null;
        string? staffRole = null;
        IReadOnlyList<string>? permissionClaims = null;

        if (activeStaffProfiles.Count == 1)
        {
            var single = activeStaffProfiles[0];
            tenantId = single.TenantId;
            var isTenantWide = single.PropertyId == null;
            propertyId = single.PropertyId;
            scope = isTenantWide ? "TenantWide" : "PropertyScoped";
            staffRole = (single.Role == null ? single.StaffRole : StaffRoleMapping.Resolve(single.Role, single.StaffRole)).ToString();
            permissionClaims = single.Role?.Permissions
                .Select(rp => $"{rp.Function!.Code}:{rp.ActionMask}")
                .ToList();
        }
        else if (activeStaffProfiles.Count > 1)
        {
            var tenantWideProfile = activeStaffProfiles.FirstOrDefault(ts => ts.PropertyId == null);
            if (tenantWideProfile != null)
            {
                tenantId = tenantWideProfile.TenantId;
                propertyId = null;
                scope = "TenantWide";
                staffRole = (tenantWideProfile.Role == null ? tenantWideProfile.StaffRole : StaffRoleMapping.Resolve(tenantWideProfile.Role, tenantWideProfile.StaffRole)).ToString();
                permissionClaims = tenantWideProfile.Role?.Permissions
                    .Select(rp => $"{rp.Function!.Code}:{rp.ActionMask}")
                    .ToList();
            }
            else
            {
                tenantId = activeStaffProfiles.All(ts => ts.TenantId == activeStaffProfiles[0].TenantId)
                    ? activeStaffProfiles[0].TenantId
                    : null;
                propertyId = null;
                scope = null;
                staffRole = null;
                permissionClaims = null;
            }
        }

        return new ResolvedSessionContext(
            validMemberships,
            tenantId,
            propertyId,
            scope,
            staffRole,
            permissionClaims);
    }

    /// <summary>
    /// Ensures a unique username before inserting a brand-new user so UX_User_Username never throws 23505.
    /// Appends a short random hex suffix if the base username is already taken.
    /// </summary>
    public static async Task<string> ResolveUniqueUsernameAsync(
        IApplicationDbContext context,
        string baseUsername,
        CancellationToken cancellationToken)
    {
        var candidate = baseUsername.Trim();
        var normalizedCandidate = candidate.ToLowerInvariant();

        var exists = await context.Users
            .IgnoreQueryFilters()
            .AnyAsync(u => u.Username.ToLower() == normalizedCandidate, cancellationToken);

        if (!exists)
        {
            return candidate;
        }

        for (var attempt = 0; attempt < 5; attempt++)
        {
            var suffix = Convert.ToHexString(RandomNumberGenerator.GetBytes(3)).ToLowerInvariant();
            var withSuffix = $"{candidate}_{suffix}";
            var normalizedWithSuffix = withSuffix.ToLowerInvariant();
            var suffixExists = await context.Users
                .IgnoreQueryFilters()
                .AnyAsync(u => u.Username.ToLower() == normalizedWithSuffix, cancellationToken);

            if (!suffixExists)
            {
                return withSuffix;
            }
        }

        return $"{candidate}_{Guid.NewGuid():N}"[..Math.Min(candidate.Length + 9, 100)];
    }
}
