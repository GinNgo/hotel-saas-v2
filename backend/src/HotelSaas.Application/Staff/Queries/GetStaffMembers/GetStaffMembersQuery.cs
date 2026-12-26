using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Staff.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Staff.Queries.GetStaffMembers;

public sealed record StaffRoleCounts(int Managers, int Receptionists, int Housekeepers);

public sealed record StaffPageResult(IReadOnlyList<StaffMemberDto> Items, int TotalCount, int Page, int PageSize, StaffRoleCounts RoleCounts)
{
    public int TotalPages => (int)Math.Ceiling(TotalCount / (double)PageSize);
    public bool HasPreviousPage => Page > 1;
    public bool HasNextPage => Page < TotalPages;
}

/// <summary>
/// Query to retrieve paginated list of staff members within the current tenant.
/// </summary>
public sealed record GetStaffMembersQuery : IRequest<StaffPageResult>
{
    public string? Search { get; init; }
    public string? SortBy { get; init; }
    public string? SortDirection { get; init; }
    public Guid? PropertyId { get; init; }
    public StaffRole? StaffRole { get; init; }
    public bool? IsActive { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}

public sealed class GetStaffMembersQueryHandler : IRequestHandler<GetStaffMembersQuery, StaffPageResult>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentUserContext _currentUserContext;

    public GetStaffMembersQueryHandler(
        IApplicationDbContext context,
        ICurrentTenantService currentTenantService,
        ICurrentUserContext currentUserContext)
    {
        _context = context;
        _currentTenantService = currentTenantService;
        _currentUserContext = currentUserContext;
    }

    public async Task<StaffPageResult> Handle(
        GetStaffMembersQuery request,
        CancellationToken cancellationToken)
    {
        var isSuperAdmin = _currentUserContext.GlobalRole == GlobalUserRole.SuperAdmin;
        var tenantId = _currentTenantService.TenantId;

        if (!isSuperAdmin && (!tenantId.HasValue || tenantId.Value == Guid.Empty))
        {
            return new StaffPageResult(Array.Empty<StaffMemberDto>(), 0, Math.Max(1, request.Page), Math.Clamp(request.PageSize, 1, 100), new(0, 0, 0));
        }

        var query = _context.TenantStaffMembers
            .AsNoTracking()
            .Include(s => s.User)
            .Include(s => s.Property)
            .Include(s => s.Role)
            .VisibleTo(_currentUserContext);

        if (tenantId.HasValue && tenantId.Value != Guid.Empty)
        {
            query = query.Where(s => s.TenantId == tenantId.Value);
        }

        if (request.PropertyId.HasValue && request.PropertyId.Value != Guid.Empty)
        {
            query = query.Where(s => s.PropertyId == request.PropertyId.Value);
        }


        if (request.IsActive.HasValue)
        {
            query = query.Where(s => s.IsActive == request.IsActive.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim().ToLower();
            query = query.Where(s =>
                (s.User != null && (s.User.FullName.ToLower().Contains(search) || s.User.Email.ToLower().Contains(search) || (s.User.PhoneNumber != null && s.User.PhoneNumber.Contains(search)))) ||
                (s.Role != null && s.Role.Name.ToLower().Contains(search)));
        }

        // Keep the projection SQL-translatable so filtering, aggregation and paging agree.
        var effective = query.Select(s => new
        {
            Member = s,
            Role = s.Role == null || !s.Role.IsSystemRole ? s.StaffRole :
                s.Role.Code == "OWNER" ? StaffRole.Owner :
                s.Role.Code == "MANAGER" ? StaffRole.Manager :
                s.Role.Code == "HOUSEKEEPER" ? StaffRole.Housekeeper :
                s.Role.Code == "RECEPTIONIST" ? StaffRole.Receptionist : s.StaffRole
        });
        if (request.StaffRole.HasValue)
        {
            effective = effective.Where(x => x.Role == request.StaffRole.Value);
        }

        var counts = await effective.GroupBy(x => x.Role)
            .Select(group => new { Role = group.Key, Count = group.Count() })
            .ToDictionaryAsync(x => x.Role, x => x.Count, cancellationToken);
        var roleCounts = new StaffRoleCounts(
            counts.GetValueOrDefault(StaffRole.Owner) + counts.GetValueOrDefault(StaffRole.Manager),
            counts.GetValueOrDefault(StaffRole.Receptionist),
            counts.GetValueOrDefault(StaffRole.Housekeeper));

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var members = effective
            .Select(s => new StaffMemberDto
            {
                Id = s.Member.Id,
                UserId = s.Member.UserId,
                FullName = s.Member.User != null ? s.Member.User.FullName : "—",
                Email = s.Member.User != null ? s.Member.User.Email : string.Empty,
                PhoneNumber = s.Member.User != null ? s.Member.User.PhoneNumber : null,
                PropertyId = s.Member.PropertyId,
                PropertyName = s.Member.Property != null ? s.Member.Property.Name : null,
                IsTenantWide = s.Member.PropertyId == null,
                RoleId = s.Member.RoleId,
                RoleCode = s.Member.Role != null ? s.Member.Role.Code : s.Role.ToString().ToUpperInvariant(),
                RoleName = s.Member.Role != null ? s.Member.Role.Name :
                    s.Role == StaffRole.Owner ? nameof(StaffRole.Owner) :
                    s.Role == StaffRole.Manager ? nameof(StaffRole.Manager) :
                    s.Role == StaffRole.Housekeeper ? nameof(StaffRole.Housekeeper) : nameof(StaffRole.Receptionist),
                StaffRole = s.Role,
                StaffRoleName = s.Role.ToString(),
                IsActive = s.Member.IsActive,
                CreatedAtUtc = s.Member.CreatedAtUtc
            });

        var descending = string.Equals(request.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        var ordered = request.SortBy?.Trim().ToLowerInvariant() switch
        {
            "fullname" => descending ? members.OrderByDescending(x => x.FullName) : members.OrderBy(x => x.FullName),
            "rolename" => descending ? members.OrderByDescending(x => x.RoleName) : members.OrderBy(x => x.RoleName),
            "propertyname" => descending
                ? members.OrderByDescending(x => x.PropertyName ?? (x.IsTenantWide ? "Toàn chuỗi (HQ)" : "Chi nhánh cụ thể"))
                : members.OrderBy(x => x.PropertyName ?? (x.IsTenantWide ? "Toàn chuỗi (HQ)" : "Chi nhánh cụ thể")),
            "isactive" => descending ? members.OrderByDescending(x => x.IsActive) : members.OrderBy(x => x.IsActive),
            // Preserve the existing owner-first order for clients that omit sorting.
            _ => members.OrderByDescending(x => x.StaffRole == StaffRole.Owner)
                        .ThenByDescending(x => x.StaffRole == StaffRole.Manager)
                        .ThenBy(x => x.FullName)
        };
        var items = await ordered.ThenBy(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new StaffPageResult(items, counts.Values.Sum(), page, pageSize, roleCounts);
    }
}
