using FluentValidation;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Payments.DTOs;
using HotelSaas.Application.Payments.Queries.GetFolio;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Reservations.Commands.CheckOutReservation;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Payments.Commands.AdjustFolioItem;

public sealed record AdjustFolioItemCommand(Guid ReservationId, Guid PropertyId, Guid LineId,
    string Reason, bool Void, decimal DiscountAmount) : IRequest<FolioDto>;

public sealed class AdjustFolioItemCommandValidator : AbstractValidator<AdjustFolioItemCommand>
{
    public AdjustFolioItemCommandValidator()
    {
        RuleFor(x => x.ReservationId).NotEmpty();
        RuleFor(x => x.PropertyId).NotEmpty();
        RuleFor(x => x.LineId).NotEmpty();
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(500);
        RuleFor(x => x.DiscountAmount).GreaterThanOrEqualTo(0);
    }
}

public sealed class AdjustFolioItemCommandHandler(IApplicationDbContext db, ICurrentTenantService tenant,
    ICurrentUserContext user, IMembershipLookupService memberships, ISender sender)
    : IRequestHandler<AdjustFolioItemCommand, FolioDto>
{
    public async Task<FolioDto> Handle(AdjustFolioItemCommand request, CancellationToken ct)
    {
        if (!user.IsAuthenticated || user.UserId == Guid.Empty || tenant.TenantId is not Guid tenantId ||
            tenantId == Guid.Empty || request.PropertyId == Guid.Empty)
            throw new UnauthorizedAccessException();

        var membership = await memberships.ResolveMembershipAsync(tenantId, user.UserId, request.PropertyId, ct);
        if (membership.Status != MembershipLookupStatus.Success || membership.PropertyId != request.PropertyId ||
            membership.StaffRole is not (StaffRole.Manager or StaffRole.Owner))
            throw new ForbiddenException("ERR_MEMBERSHIP_FORBIDDEN", "Chỉ quản lý hoặc chủ cơ sở được điều chỉnh dịch vụ.");

        await using var transaction = await db.BeginTransactionAsync(ct);
        await db.LockReservationRowAsync(request.ReservationId, tenantId, request.PropertyId, ct);
        var stay = await db.Reservations.Include(r => r.Payments).SingleOrDefaultAsync(r =>
            r.Id == request.ReservationId && r.TenantId == tenantId && r.PropertyId == request.PropertyId, ct)
            ?? throw new NotFoundException("Không tìm thấy đơn đặt phòng.");
        if (stay.Status is not (ReservationStatus.Confirmed or ReservationStatus.CheckedIn))
            throw new ConflictException("ERR_FOLIO_STATUS", "Đơn đặt phòng không cho phép điều chỉnh dịch vụ.");

        var snapshot = ReservationSnapshotHelper.TryDeserialize(stay.Notes);
        if (snapshot?.Breakdown is not { Count: > 0 } || snapshot.TotalAmount != stay.TotalAmount)
            throw new ConflictException("ERR_FOLIO_SNAPSHOT", "Cần đối soát chi tiết giá trước khi điều chỉnh.");
        var lines = snapshot.Breakdown.ToArray();
        var index = Array.FindIndex(lines, x => x.FolioLineId == request.LineId);
        if (index < 0 || request.LineId == Guid.Empty ||
            (lines[index].CatalogItemId is null && (lines[index].ItemCode, lines[index].Category) is not
                (("CUSTOM-INCIDENTAL", "Incidental" or "Surcharge") or ("CASHIER-SURCHARGE", "Surcharge") or
                 ("CASHIER-INCIDENTAL", "Incidental"))))
            throw new NotFoundException("Không tìm thấy dòng dịch vụ.");
        var line = lines[index];
        if (line.IsVoided || line.DiscountAmount != 0 || snapshot.ServiceAdjustments.ContainsKey(request.LineId))
            throw new ConflictException("ERR_FOLIO_ADJUSTED", "Dòng dịch vụ đã được điều chỉnh.");
        if (string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Length > 500 ||
            (request.Void ? request.DiscountAmount != 0 : request.DiscountAmount <= 0 ||
                request.DiscountAmount >= line.Amount || decimal.Truncate(request.DiscountAmount) != request.DiscountAmount))
            throw new BadRequestException("ERR_FOLIO_ADJUSTMENT", "Kiểm tra lý do và mức giảm. Mức giảm phải nhỏ hơn thành tiền.");

        var reduction = request.Void ? line.Amount : request.DiscountAmount;
        var total = stay.TotalAmount - reduction;
        if (total < 0 || stay.Payments.Any(p => p.Status == PaymentStatus.Pending) ||
            stay.Payments.Where(p => p.Status == PaymentStatus.Completed).Sum(p => p.Amount) > total)
            throw new ConflictException("ERR_FOLIO_PAYMENT", "Cần đối soát thanh toán trước khi điều chỉnh.");

        var invoices = await db.Invoices.Include(i => i.InvoiceItems).Where(i => i.TenantId == tenantId &&
            i.ReservationId == stay.Id && i.Status != InvoiceStatus.Voided).ToListAsync(ct);
        if (invoices.Count > 1 || invoices.Any(i => i.Status != InvoiceStatus.Draft ||
            i.GrandTotal != stay.TotalAmount || i.PaidAmount > total))
            throw new ConflictException("ERR_FOLIO_INVOICE", "Hóa đơn đã phát hành hoặc cần đối soát.");
        var now = DateTime.UtcNow;
        if (invoices.SingleOrDefault() is { } invoice)
        {
            var detail = invoice.InvoiceItems.SingleOrDefault(i => i.Id == request.LineId);
            if (detail == null || detail.Amount != line.Amount)
                throw new ConflictException("ERR_FOLIO_INVOICE", "Dòng hóa đơn không khớp với dịch vụ.");
            detail.Amount -= reduction;
            invoice.GrandTotal = total;
            invoice.UpdatedAtUtc = now;
            StaySurchargeCalculator.RecalculateInvoiceBreakdown(invoice);
        }

        if (request.Void && snapshot.StockDebitedLines.Contains(request.LineId))
        {
            if (line.CatalogItemId is not Guid catalogId)
                throw new ConflictException("ERR_FOLIO_STOCK", "Không xác định được dịch vụ cần hoàn kho.");
            var item = await db.ServiceCatalogItems.SingleOrDefaultAsync(i => i.Id == catalogId &&
                i.TenantId == tenantId && i.PropertyId == request.PropertyId, ct);
            if (item?.TrackStock != true)
                throw new ConflictException("ERR_FOLIO_STOCK", "Kiểm tra theo dõi tồn kho trước khi hủy.");
            db.ServiceStockMovements.Add(item.AdjustStock(line.Quantity, "Folio void", user.UserId, stay.Id));
        }

        lines[index] = line with { IsVoided = request.Void, DiscountAmount = request.DiscountAmount,
            Amount = line.Amount - reduction };
        snapshot.ServiceAdjustments.Add(request.LineId,
            new ServiceAdjustment(user.UserId, now, request.Reason.Trim(), line.Amount));
        snapshot.Breakdown = lines;
        snapshot.TotalAmount = stay.TotalAmount = total;
        stay.Notes = ReservationSnapshotHelper.Serialize(snapshot);
        stay.UpdatedAtUtc = now;
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException("ERR_FOLIO_CONFLICT", "Tồn kho đã thay đổi. Vui lòng tải lại.");
        }

        var result = await sender.Send(new GetFolioQuery(stay.Id, request.PropertyId), ct);
        await transaction.CommitAsync(ct);
        return result;
    }
}
