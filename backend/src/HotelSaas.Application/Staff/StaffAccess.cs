using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Staff;

internal static class StaffAccess
{
    internal static Guid RequireTenant(ICurrentTenantService tenant) =>
        tenant.TenantId is Guid id && id != Guid.Empty
            ? id
            : throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");

    // TenantStaff has a nullable property assignment, so the global filter only checks the tenant.
    internal static IQueryable<TenantStaff> VisibleTo(this IQueryable<TenantStaff> staff, ICurrentUserContext user)
    {
        if (!user.IsTenantWide)
        {
            if (user.PropertyId is not Guid branch || branch == Guid.Empty)
                throw BranchForbidden();
            staff = staff.Where(s => s.PropertyId == branch);
        }

        var excluded = user.ExcludedPropertyIds;
        if (excluded.Count > 0)
            staff = staff.Where(s => !s.PropertyId.HasValue || !excluded.Contains(s.PropertyId.Value));

        return staff;
    }

    internal static void EnsureAssignmentAllowed(ICurrentUserContext user, Guid? target)
    {
        if ((!user.IsTenantWide && (!target.HasValue || target != user.PropertyId)) ||
            (target.HasValue && user.ExcludedPropertyIds.Contains(target.Value)))
            throw BranchForbidden();
    }

    internal static async Task<bool> IsLastOwnerAsync(
        IApplicationDbContext context, TenantStaff member, CancellationToken cancellationToken)
    {
        var current = member.Role == null ? member.StaffRole : StaffRoleMapping.Resolve(member.Role, member.StaffRole);
        if (!member.IsActive || current != StaffRole.Owner) return false;

        return !await context.TenantStaffMembers.AnyAsync(s =>
            s.TenantId == member.TenantId && s.Id != member.Id && s.IsActive &&
            (s.Role != null && s.Role.IsSystemRole ? s.Role.Code == "OWNER" : s.StaffRole == StaffRole.Owner),
            cancellationToken);
    }

    private static ForbiddenException BranchForbidden() =>
        new("ERR_PROPERTY_FORBIDDEN", "Bạn không có quyền phân công nhân sự ngoài phạm vi chi nhánh.");
}
