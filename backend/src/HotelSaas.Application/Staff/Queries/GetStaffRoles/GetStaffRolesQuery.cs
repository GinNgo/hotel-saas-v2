using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Staff.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Staff.Queries.GetStaffRoles;

/// <summary>
/// Query to retrieve available access roles (system-defined and tenant-specific).
/// </summary>
public sealed record GetStaffRolesQuery : IRequest<IReadOnlyList<AccessRoleDto>>;

public sealed class GetStaffRolesQueryHandler : IRequestHandler<GetStaffRolesQuery, IReadOnlyList<AccessRoleDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentUserContext _user;

    public GetStaffRolesQueryHandler(
        IApplicationDbContext context,
        ICurrentTenantService currentTenantService,
        ICurrentUserContext user)
    {
        _context = context;
        _currentTenantService = currentTenantService;
        _user = user;
    }

    public async Task<IReadOnlyList<AccessRoleDto>> Handle(
        GetStaffRolesQuery request,
        CancellationToken cancellationToken)
    {
        var tenantId = StaffAccess.RequireTenant(_currentTenantService);

        var canAssignOwner = StaffAccess.CanManageOwners(_user);
        var roles = await _context.AccessRoles
            .AsNoTracking()
            .Where(r => r.Code != "SUPER_ADMIN" && (canAssignOwner || r.Code != "OWNER") &&
                ((r.IsSystemRole && r.TenantId == null) || r.TenantId == tenantId))
            .OrderBy(r => r.IsSystemRole ? 0 : 1)
            .ThenBy(r => r.Name)
            .Select(r => new AccessRoleDto
            {
                Id = r.Id,
                Code = r.Code,
                Name = r.Name,
                Description = r.Description,
                IsSystemRole = r.IsSystemRole
            })
            .ToListAsync(cancellationToken);

        return roles;
    }
}
