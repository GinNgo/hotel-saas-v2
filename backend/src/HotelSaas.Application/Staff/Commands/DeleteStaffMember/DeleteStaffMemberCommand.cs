using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Subscriptions.Common;
using HotelSaas.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Staff.Commands.DeleteStaffMember;

public sealed record DeleteStaffMemberCommand(Guid Id, bool RestoreInheritance = false) : IRequest<bool>;

public sealed class DeleteStaffMemberCommandHandler : IRequestHandler<DeleteStaffMemberCommand, bool>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;
    private readonly ICurrentUserContext _user;

    public DeleteStaffMemberCommandHandler(
        IApplicationDbContext context,
        ICurrentTenantService currentTenantService,
        ICurrentUserContext user)
    {
        _context = context;
        _currentTenantService = currentTenantService;
        _user = user;
    }

    public async Task<bool> Handle(
        DeleteStaffMemberCommand request,
        CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        await using var tx = await SubscriptionCatalogHelper.BeginMutationAsync(_context, tenantId.Value, cancellationToken);
        var staff = await _context.TenantStaffMembers
            .VisibleTo(_user)
            .Include(s => s.Role)
            .FirstOrDefaultAsync(s => s.Id == request.Id && s.TenantId == tenantId.Value, cancellationToken);

        if (staff == null)
        {
            throw new NotFoundException(nameof(TenantStaff), request.Id);
        }

        if (_user.UserId == staff.UserId)
            throw new ForbiddenException("ERR_STAFF_SELF", "Bạn không thể tự thu hồi phân công của mình.");
        StaffAccess.EnsureOwnerAccess(_user, StaffAccess.EffectiveRole(staff));
        if (await StaffAccess.IsLastOwnerAsync(_context, staff, cancellationToken))
            throw new InvalidOperationException("Không thể xóa chủ cơ sở (Owner) duy nhất của hệ thống.");

        if (request.RestoreInheritance && !StaffAccess.CanManageOwners(_user))
            throw new ForbiddenException("ERR_STAFF_OWNER", "Chỉ chủ chuỗi được khôi phục quyền kế thừa.");

        var hasParent = staff.PropertyId.HasValue && await _context.TenantStaffMembers.AnyAsync(s =>
            s.TenantId == tenantId.Value && s.UserId == staff.UserId && s.PropertyId == null &&
            (!request.RestoreInheritance || s.IsActive), cancellationToken);
        if (request.RestoreInheritance && (!hasParent || staff.IsActive))
            throw new ConflictException("ERR_STAFF_INHERITANCE",
                "Cần phân công đã khóa tại chi nhánh và quyền toàn chuỗi đang hoạt động.");

        // An inactive branch assignment prevents fallback to the tenant-wide grant.
        if (hasParent && !request.RestoreInheritance)
        {
            staff.IsActive = false;
            staff.UpdatedAtUtc = DateTime.UtcNow;
        }
        else
        {
            _context.TenantStaffMembers.Remove(staff);
        }
        await _context.SaveChangesAsync(cancellationToken);
        if (tx != null) await tx.CommitAsync(cancellationToken);
        return true;
    }
}
