using System;
using System.Threading;
using System.Threading.Tasks;
using FluentValidation;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Promotions.DTOs;
using HotelSaas.Application.Promotions.Queries;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Promotions.Commands.UpdatePromotion;

public sealed record UpdatePromotionCommand(
    Guid Id,
    string Code,
    string Name,
    string? Description,
    PromotionType Type,
    decimal Value,
    int MinNights,
    int? MaxUsage,
    DateTime StartsAtUtc,
    DateTime EndsAtUtc,
    bool IsActive,
    int? MaxUsagePerUser = null,
    DateOnly? StayStartsOn = null,
    DateOnly? StayEndsOn = null
) : IRequest<PromotionDto>;

public sealed class UpdatePromotionCommandValidator : AbstractValidator<UpdatePromotionCommand>
{
    public UpdatePromotionCommandValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty().WithMessage("Id khuyến mãi không được để trống.");

        RuleFor(x => x.Code)
            .NotEmpty().WithMessage("Mã khuyến mãi không được để trống.")
            .MaximumLength(50).WithMessage("Mã khuyến mãi không được vượt quá 50 ký tự.")
            .Matches("^[A-Za-z0-9_-]+$").WithMessage("Mã khuyến mãi chỉ chấp nhận chữ cái không dấu, số, gạch dưới (_) và gạch ngang (-).");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên chương trình khuyến mãi không được để trống.")
            .MaximumLength(200).WithMessage("Tên chương trình không được vượt quá 200 ký tự.");

        RuleFor(x => x.Description)
            .MaximumLength(1000).WithMessage("Mô tả không được vượt quá 1000 ký tự.");

        RuleFor(x => x.Type)
            .IsInEnum().WithMessage("Loại khuyến mãi không hợp lệ.");

        RuleFor(x => x.Value)
            .GreaterThan(0m).WithMessage("Giá trị khuyến mãi phải lớn hơn 0.");

        When(x => x.Type == PromotionType.PercentDiscount, () =>
        {
            RuleFor(x => x.Value)
                .LessThanOrEqualTo(100m)
                .WithMessage("Phần trăm giảm giá không được vượt quá 100%.");
        });

        RuleFor(x => x.MinNights)
            .GreaterThanOrEqualTo(1)
            .WithMessage("Số đêm tối thiểu phải lớn hơn hoặc bằng 1.");

        RuleFor(x => x.MaxUsage)
            .GreaterThanOrEqualTo(1)
            .When(x => x.MaxUsage.HasValue)
            .WithMessage("Giới hạn lượt sử dụng tối đa phải lớn hơn hoặc bằng 1.");

        RuleFor(x => x.MaxUsagePerUser)
            .GreaterThan(0)
            .WithMessage("Giới hạn lượt sử dụng mỗi tài khoản phải lớn hơn 0.");

        RuleFor(x => x.StayStartsOn)
            .NotNull().When(x => x.StayEndsOn.HasValue)
            .WithMessage("Vui lòng chọn đêm đầu tiên được áp dụng khuyến mãi.");

        RuleFor(x => x.StayEndsOn)
            .NotNull().When(x => x.StayStartsOn.HasValue)
            .WithMessage("Vui lòng chọn đêm cuối cùng được áp dụng khuyến mãi.")
            .GreaterThanOrEqualTo(x => x.StayStartsOn)
            .When(x => x.StayStartsOn.HasValue && x.StayEndsOn.HasValue, ApplyConditionTo.CurrentValidator)
            .WithMessage("Đêm cuối không được trước đêm đầu tiên được áp dụng khuyến mãi.");

        RuleFor(x => x.EndsAtUtc)
            .GreaterThan(x => x.StartsAtUtc)
            .WithMessage("Thời gian kết thúc phải sau thời gian bắt đầu.");
    }
}

public sealed class UpdatePromotionCommandHandler : IRequestHandler<UpdatePromotionCommand, PromotionDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _tenantService;

    public UpdatePromotionCommandHandler(
        IApplicationDbContext context,
        ICurrentTenantService tenantService)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _tenantService = tenantService ?? throw new ArgumentNullException(nameof(tenantService));
    }

    public async Task<PromotionDto> Handle(UpdatePromotionCommand request, CancellationToken cancellationToken)
    {
        var tenantId = _tenantService.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Yêu cầu ngữ cảnh doanh nghiệp hợp lệ.");
        }

        // Serialize edits with voucher allocations so quota checks use the locked count.
        await using var transaction = await _context.BeginTransactionAsync(cancellationToken);
        await _context.LockPromotionRowAsync(request.Id, tenantId.Value, cancellationToken);

        var entity = await _context.Promotions
            .FirstOrDefaultAsync(p => p.Id == request.Id && p.TenantId == tenantId.Value, cancellationToken);

        if (entity == null)
        {
            throw new NotFoundException("Không tìm thấy chương trình khuyến mãi.");
        }

        var normalizedCode = request.Code.Trim().ToUpperInvariant();

        var duplicateExists = await _context.Promotions
            .IgnoreQueryFilters()
            .AnyAsync(p => p.TenantId == tenantId.Value &&
                           p.Id != request.Id &&
                           p.Code == normalizedCode, cancellationToken);

        if (duplicateExists)
        {
            throw new ConflictException("ERR_PROMOTION_CODE_EXISTS",
                $"Mã khuyến mãi '{normalizedCode}' đã được sử dụng bởi chương trình khác.");
        }

        if (request.MaxUsage.HasValue && request.MaxUsage.Value < entity.CurrentUsage)
        {
            throw new BadRequestException("ERR_INVALID_MAX_USAGE",
                $"Giới hạn lượt sử dụng tối đa ({request.MaxUsage.Value}) không được nhỏ hơn tổng lượt đã dùng và đang giữ ({entity.CurrentUsage}).");
        }

        entity.Code = normalizedCode;
        entity.Name = request.Name.Trim();
        entity.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        entity.Type = request.Type;
        entity.Value = request.Value;
        entity.MinNights = request.MinNights;
        entity.MaxUsage = request.MaxUsage;
        entity.MaxUsagePerUser = request.MaxUsagePerUser;
        entity.StayStartsOn = request.StayStartsOn;
        entity.StayEndsOn = request.StayEndsOn;
        entity.StartsAtUtc = PromotionMapper.NormalizeUtc(request.StartsAtUtc);
        entity.EndsAtUtc = PromotionMapper.NormalizeUtc(request.EndsAtUtc);
        entity.IsActive = request.IsActive;
        entity.UpdatedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);

        var heldUsage = await _context.CountHeldAsync(entity, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return PromotionMapper.ToDto(entity, heldUsage);
    }
}
