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

namespace HotelSaas.Application.Payments.Commands.AddFolioItem;

public sealed class AddFolioItemCommandHandler : IRequestHandler<AddFolioItemCommand, FolioDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _tenantService;
    private readonly ICurrentUserContext _userContext;
    private readonly IMembershipLookupService _membershipLookupService;
    private readonly ISender _mediator;

    public AddFolioItemCommandHandler(
        IApplicationDbContext context,
        ICurrentTenantService tenantService,
        ICurrentUserContext userContext,
        IMembershipLookupService membershipLookupService,
        ISender mediator)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _tenantService = tenantService ?? throw new ArgumentNullException(nameof(tenantService));
        _userContext = userContext ?? throw new ArgumentNullException(nameof(userContext));
        _membershipLookupService = membershipLookupService ?? throw new ArgumentNullException(nameof(membershipLookupService));
        _mediator = mediator ?? throw new ArgumentNullException(nameof(mediator));
    }

    public async Task<FolioDto> Handle(AddFolioItemCommand request, CancellationToken cancellationToken)
    {
        var tenantId = _tenantService.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Tenant context is required.");
        }

        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("User identity context is required.");
        }

        // Authoritative membership check - fail-closed
        var membership = await _membershipLookupService.ResolveMembershipAsync(
            tenantId.Value,
            userId,
            request.PropertyId,
            cancellationToken);

        if (membership.Status != MembershipLookupStatus.Success ||
            membership.PropertyId != request.PropertyId ||
            membership.StaffRole is not (StaffRole.Owner or StaffRole.Manager or StaffRole.Receptionist))
        {
            throw new ForbiddenException("ERR_MEMBERSHIP_FORBIDDEN", membership.ErrorMessage ?? "Bạn không có quyền thực hiện thao tác tại chi nhánh này.");
        }

        await using var transaction = await _context.BeginTransactionAsync(cancellationToken);
        await _context.LockReservationRowAsync(request.ReservationId, tenantId.Value, request.PropertyId, cancellationToken);
        var reservation = await _context.Reservations
            .FirstOrDefaultAsync(r => r.Id == request.ReservationId &&
                                      r.PropertyId == request.PropertyId &&
                                      r.TenantId == tenantId.Value, cancellationToken);

        if (reservation == null)
        {
            throw new NotFoundException("Không tìm thấy thông tin đơn đặt phòng.");
        }

        if (reservation.Status == ReservationStatus.Cancelled)
        {
            throw new BadRequestException("ERR_RESERVATION_CANCELLED", "Đơn đặt phòng đã bị hủy, không thể thêm dịch vụ.");
        }

        if (reservation.Status == ReservationStatus.CheckedOut)
        {
            throw new BadRequestException("ERR_RESERVATION_CHECKEDOUT", "Khách đã trả phòng, không thể bổ sung phí dịch vụ.");
        }

        if (reservation.Status is not (ReservationStatus.CheckedIn or ReservationStatus.Confirmed))
            throw new ConflictException("ERR_FOLIO_STATUS", "Chỉ ghi phí cho đơn đã xác nhận hoặc đang ở.");

        var snapshot = ReservationSnapshotHelper.TryDeserialize(reservation.Notes);
        if (snapshot?.Breakdown is not { Count: > 0 } || snapshot.TotalAmount != reservation.TotalAmount)
        {
            throw new ConflictException("ERR_FOLIO_SNAPSHOT", "Đơn thiếu chi tiết giá gốc, vui lòng kiểm tra trước khi ghi thêm phí.");
        }

        var invoices = await _context.Invoices.Include(i => i.InvoiceItems)
            .Where(i => i.ReservationId == reservation.Id && i.TenantId == tenantId.Value &&
                i.Status != InvoiceStatus.Voided)
            .ToListAsync(cancellationToken);
        if (invoices.Any(i => i.Status == InvoiceStatus.Issued))
            throw new ConflictException("ERR_INVOICE_ISSUED", "Hóa đơn đã phát hành, không thể ghi thêm phí.");
        if (invoices.Count > 1 || invoices.Any(i => i.Status != InvoiceStatus.Draft || i.GrandTotal != reservation.TotalAmount))
            throw new ConflictException("ERR_FOLIO_INVOICE", "Cần đối soát hóa đơn trước khi ghi thêm phí.");
        var invoice = invoices.SingleOrDefault();

        if (request.Quantity <= 0)
            throw new BadRequestException("ERR_SERVICE_QUANTITY", "Số lượng phải lớn hơn 0.");

        var code = request.ItemCode.Trim().ToUpperInvariant();
        var item = await _context.ServiceCatalogItems.SingleOrDefaultAsync(
            i => i.TenantId == tenantId.Value && i.PropertyId == reservation.PropertyId && i.Code == code,
            cancellationToken);

        if (item != null)
        {
            if (!item.IsActive)
                throw new BadRequestException("ERR_SERVICE_INACTIVE", "Dịch vụ đã ngừng bán.");

            if (item.UnitPrice != request.UnitPrice || item.Name != request.Description.Trim() || item.Category != request.Category)
                throw new ConflictException("ERR_SERVICE_CHANGED", "Thông tin dịch vụ đã thay đổi. Vui lòng tải lại danh mục.");

            if (item.TrackStock)
            {
                if (item.StockQuantity < request.Quantity)
                    throw new ConflictException("ERR_SERVICE_STOCK", "Số lượng tồn kho không đủ.");

                _context.ServiceStockMovements.Add(item.AdjustStock(-request.Quantity, "Folio", userId, reservation.Id));
            }
        }
        else
        {
            // Manual fees are distinct from catalog sales and require the controller's
            // reservation update and payment creation permissions.
            if ((code, request.Category) is not (("CUSTOM-INCIDENTAL", "Incidental" or "Surcharge") or
                ("CASHIER-SURCHARGE", "Surcharge") or ("CASHIER-INCIDENTAL", "Incidental")) || request.UnitPrice <= 0)
                throw new BadRequestException("ERR_SERVICE_UNKNOWN", "Mã dịch vụ hoặc loại phụ thu không hợp lệ tại cơ sở này.");
        }

        var price = item?.UnitPrice ?? request.UnitPrice;
        var description = $"{item?.Name ?? request.Description.Trim()} (x{request.Quantity})";
        decimal lineAmount = Math.Round(request.Quantity * price, 0, MidpointRounding.AwayFromZero);
        reservation.TotalAmount += lineAmount;
        var breakdownList = snapshot.Breakdown.ToList();
        if (item?.UnitCost is decimal cost)
            snapshot.ServiceUnitCosts[breakdownList.Count] = cost;
        Guid? lineId = item == null ? null : Guid.NewGuid();
        if (item?.TrackStock == true)
            snapshot.StockDebitedLines.Add(lineId!.Value);
        breakdownList.Add(new QuoteBreakdownItemDto
        {
            FolioLineId = lineId,
            CatalogItemId = item?.Id,
            ItemCode = code,
            Description = description,
            Quantity = request.Quantity,
            UnitPrice = price,
            Amount = lineAmount,
            Category = item?.Category ?? request.Category
        });
        snapshot.TotalAmount = reservation.TotalAmount;
        snapshot.Breakdown = breakdownList;
        reservation.Notes = ReservationSnapshotHelper.Serialize(snapshot);

        if (invoice != null)
        {
            var invoiceItem = new InvoiceItem
            {
                Id = lineId ?? Guid.NewGuid(),
                InvoiceId = invoice.Id,
                ItemCode = code,
                Description = description,
                Quantity = request.Quantity,
                UnitPrice = price,
                Amount = lineAmount,
                SortOrder = invoice.InvoiceItems.Count + 1,
                CreatedAtUtc = DateTime.UtcNow
            };

            _context.InvoiceItems.Add(invoiceItem);
            invoice.GrandTotal += lineAmount;
            invoice.UpdatedAtUtc = DateTime.UtcNow;
            StaySurchargeCalculator.RecalculateInvoiceBreakdown(invoice);
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException("ERR_FOLIO_CONFLICT", "Dữ liệu đã thay đổi. Vui lòng tải lại trước khi ghi phí.");
        }

        // Return the refreshed folio.
        var result = await _mediator.Send(new GetFolioQuery(reservation.Id, request.PropertyId), cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }
}
