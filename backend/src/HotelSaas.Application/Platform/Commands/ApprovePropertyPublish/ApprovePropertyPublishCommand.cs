using System;
using System.Threading;
using System.Threading.Tasks;
using FluentValidation;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Platform.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Platform.Commands.ApprovePropertyPublish;

public sealed record ApprovePropertyPublishCommand(
    Guid PropertyId,
    bool IsPublished,
    string? Note = null
) : IRequest<ApprovePropertyPublishResultDto>;

public sealed class ApprovePropertyPublishCommandValidator : AbstractValidator<ApprovePropertyPublishCommand>
{
    public ApprovePropertyPublishCommandValidator()
    {
        RuleFor(x => x.PropertyId)
            .NotEmpty().WithMessage("Mã chi nhánh (PropertyId) là bắt buộc.");

        RuleFor(x => x.Note)
            .MaximumLength(500).WithMessage("Ghi chú phê duyệt không được vượt quá 500 ký tự.");
        RuleFor(x => x.Note)
            .NotEmpty().When(x => !x.IsPublished)
            .WithMessage("Vui lòng nhập lý do yêu cầu bổ sung hoặc đình chỉ mở bán.");
    }
}

public sealed class ApprovePropertyPublishCommandHandler
    : IRequestHandler<ApprovePropertyPublishCommand, ApprovePropertyPublishResultDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;
    private readonly ICurrentTenantService _tenantService;
    private readonly IAuditLogService _auditLogService;

    public ApprovePropertyPublishCommandHandler(
        IApplicationDbContext context,
        ICurrentUserContext currentUser,
        ICurrentTenantService tenantService,
        IAuditLogService auditLogService)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
        _tenantService = tenantService ?? throw new ArgumentNullException(nameof(tenantService));
        _auditLogService = auditLogService ?? throw new ArgumentNullException(nameof(auditLogService));
    }

    public async Task<ApprovePropertyPublishResultDto> Handle(
        ApprovePropertyPublishCommand request,
        CancellationToken cancellationToken)
    {
        if (!_currentUser.IsAuthenticated || _currentUser.UserId == Guid.Empty || _currentUser.GlobalRole != GlobalUserRole.SuperAdmin)
        {
            throw new ForbiddenException("ERR_FORBIDDEN", "Chỉ Quản trị viên Nền tảng (SuperAdmin) mới có quyền phê duyệt xuất bản chi nhánh.");
        }

        // Platform routes normally have no ambient tenant. Keep any existing scope restrictive.
        var previousTenantId = _tenantService.TenantId;
        var property = await _context.Properties
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.Id == request.PropertyId &&
                (!previousTenantId.HasValue || p.TenantId == previousTenantId), cancellationToken);

        if (property == null)
        {
            throw new NotFoundException(nameof(Property), request.PropertyId);
        }

        if (!request.IsPublished && string.IsNullOrWhiteSpace(request.Note))
            throw new BadRequestException("ERR_REVIEW_NOTE_REQUIRED", "Vui lòng nhập lý do yêu cầu bổ sung hoặc đình chỉ mở bán.");

        // The legacy request field IsPublished carries the review decision, not the sales switch.
        var pending = property.ReviewStatus == PropertyReviewStatus.Pending;
        var revoke = !request.IsPublished && property.ReviewStatus == PropertyReviewStatus.Approved;
        if (property.Status != PropertyStatus.Active || (!pending && !revoke))
            throw new ConflictException("ERR_REVIEW_STATE", "Trạng thái hồ sơ không cho phép thao tác này. Vui lòng tải lại danh sách.");

        var previous = new { property.IsPublished, property.ReviewStatus, property.ReviewNote };
        var now = DateTime.UtcNow;
        try
        {
            _tenantService.TenantId = property.TenantId;
            property.IsPublished = false;
            property.ReviewStatus = request.IsPublished ? PropertyReviewStatus.Approved : PropertyReviewStatus.ChangesRequested;
            property.ReviewNote = request.Note?.Trim();
            property.UpdatedAtUtc = now;

            // AuditLogService saves the tracked change and its audit entry together.
            await _auditLogService.RecordActionExplicitAsync(
                property.TenantId,
                property.Id,
                _currentUser.UserId,
                AuditActions.PublishApproval,
                "PropertyPublishApproval",
                property.Id,
                previous,
                new { property.IsPublished, property.ReviewStatus, property.ReviewNote },
                _currentUser.IpAddress,
                cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException("ERR_REVIEW_STATE", "Trạng thái hồ sơ đã thay đổi. Vui lòng tải lại danh sách.");
        }
        finally
        {
            _tenantService.TenantId = previousTenantId;
        }

        return new ApprovePropertyPublishResultDto(
            property.Id,
            property.TenantId,
            property.Name,
            property.IsPublished,
            now,
            property.ReviewStatus,
            property.ReviewNote);
    }
}
