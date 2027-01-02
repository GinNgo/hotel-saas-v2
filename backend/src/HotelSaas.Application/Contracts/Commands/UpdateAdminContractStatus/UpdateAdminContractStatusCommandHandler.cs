using System;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Contracts.Common;
using HotelSaas.Application.Contracts.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Contracts.Commands.UpdateAdminContractStatus;

public sealed class UpdateAdminContractStatusCommandHandler : IRequestHandler<UpdateAdminContractStatusCommand, AdminContractSummaryDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;

    public UpdateAdminContractStatusCommandHandler(IApplicationDbContext context, ICurrentUserContext currentUser)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
    }

    public async Task<AdminContractSummaryDto> Handle(UpdateAdminContractStatusCommand request, CancellationToken cancellationToken)
    {
        AdminContractHelper.EnsureSuperAdmin(_currentUser);

        if (string.IsNullOrWhiteSpace(request.Status) || request.Status.Contains(',') ||
            !Enum.TryParse<TenantContractStatus>(request.Status, true, out var newStatus) ||
            !Enum.IsDefined(typeof(TenantContractStatus), newStatus))
        {
            throw new BadRequestException("ERR_INVALID_STATUS", "Trạng thái hợp đồng không hợp lệ.");
        }

        await using var transaction = await _context.BeginTransactionAsync(cancellationToken);
        await _context.LockIdempotencyKeyAsync(Guid.Empty, $"contract-status:{request.Id}", cancellationToken);
        var contract = await _context.TenantContracts
            .IgnoreQueryFilters()
            .Include(c => c.Tenant)
            .FirstOrDefaultAsync(c => c.Id == request.Id, cancellationToken);

        if (contract == null)
        {
            throw new NotFoundException("Không tìm thấy hợp đồng.");
        }

        if (_currentUser.TenantId is Guid scopedTenant && scopedTenant != contract.TenantId)
        {
            throw new ForbiddenException("ERR_CONTRACT_TENANT", "Đối tác không khớp với phạm vi truy cập.");
        }

        var allowed = contract.Status switch
        {
            TenantContractStatus.Draft => newStatus is TenantContractStatus.Active or TenantContractStatus.Terminated,
            TenantContractStatus.Active => newStatus is TenantContractStatus.PendingRenewal or TenantContractStatus.Expired or TenantContractStatus.Terminated,
            TenantContractStatus.PendingRenewal => newStatus is TenantContractStatus.Active or TenantContractStatus.Expired or TenantContractStatus.Terminated,
            _ => false
        };
        if (!allowed)
        {
            throw new BadRequestException("ERR_CONTRACT_TRANSITION", "Không thể chuyển trạng thái hợp đồng. Vui lòng tải lại danh sách.");
        }

        if (newStatus == TenantContractStatus.Active)
        {
            await AdminContractHelper.RequireActivePlanAsync(_context, contract.PlanCode, cancellationToken);
        }

        // Recording the agreement's status neither signs it nor provisions a subscription.
        contract.Status = newStatus;
        var effectiveNote = !string.IsNullOrWhiteSpace(request.Note) ? request.Note : request.Notes;
        if (!string.IsNullOrWhiteSpace(effectiveNote))
        {
            var trimmedNote = effectiveNote.Trim();
            contract.Notes = string.IsNullOrWhiteSpace(contract.Notes)
                ? $"[{DateTime.UtcNow:dd/MM/yyyy HH:mm}] {trimmedNote}"
                : $"{contract.Notes}\n[{DateTime.UtcNow:dd/MM/yyyy HH:mm}] {trimmedNote}";
        }

        contract.UpdatedAtUtc = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
        return AdminContractHelper.ToSummaryDto(contract);
    }
}
