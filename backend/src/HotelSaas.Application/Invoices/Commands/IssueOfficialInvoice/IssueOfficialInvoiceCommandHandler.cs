using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Invoices.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HotelSaas.Application.Invoices.Commands.IssueOfficialInvoice;

/// <summary>
/// Validates reservation eligibility, prevents duplicate active invoices,
/// reconciles completed payments, and persists a formal issued invoice.
/// </summary>
public sealed class IssueOfficialInvoiceCommandHandler(
    IApplicationDbContext context,
    ICurrentUserContext currentUser,
    IEmailService? emailService = null,
    IReportExportService? reportExportService = null,
    ILogger<IssueOfficialInvoiceCommandHandler>? logger = null) : IRequestHandler<IssueOfficialInvoiceCommand, InvoiceDetailDto>
{
    /// <summary>
    /// Issues an official invoice for a non-cancelled, non-no-show reservation inside the verified scope.
    /// </summary>
    /// <param name="request">Invoice issuance request and optional corporate buyer VAT metadata.</param>
    /// <param name="cancellationToken">Cancels database operations.</param>
    /// <returns>The persisted official invoice with line items and payment history.</returns>
    public async Task<InvoiceDetailDto> Handle(
        IssueOfficialInvoiceCommand request,
        CancellationToken cancellationToken)
    {
        var scope = InvoiceLedgerScope.Require(currentUser, request.PropertyId);
        var reservation = await scope.Reservations(context)
            .Include(r => r.Property)
            .Include(r => r.Room)
            .ThenInclude(room => room != null ? room.RoomType : null)
            .FirstOrDefaultAsync(r => r.Id == request.ReservationId, cancellationToken);

        if (reservation is null)
        {
            throw new NotFoundException("ERR_RESERVATION_NOT_FOUND", "Không tìm thấy đơn đặt phòng trong phạm vi chi nhánh.");
        }

        if (reservation.Status is ReservationStatus.Cancelled or ReservationStatus.NoShow)
        {
            throw new BadRequestException(
                "ERR_INVOICE_RESERVATION_INELIGIBLE",
                "Không thể phát hành hóa đơn cho đơn đặt phòng đã hủy hoặc khách không đến (No-Show).");
        }

        var hasActiveIssuedInvoice = await context.Invoices
            .IgnoreQueryFilters()
            .AsNoTracking()
            .AnyAsync(
                invoice => invoice.TenantId == scope.TenantId
                           && invoice.ReservationId == reservation.Id
                           && invoice.Status == InvoiceStatus.Issued,
                cancellationToken);

        if (hasActiveIssuedInvoice)
        {
            throw new ConflictException(
                "ERR_INVOICE_ALREADY_ISSUED",
                "Đơn đặt phòng này đã có hóa đơn chính thức đang hiệu lực.");
        }

        var paidAmount = await InvoiceLedgerScope
            .CompletedReceipts(scope.Payments(context).Where(p => p.ReservationId == reservation.Id))
            .Select(p => (decimal?)p.Amount)
            .SumAsync(cancellationToken) ?? 0m;

        var grandTotal = Math.Max(0m, reservation.TotalAmount);
        var balance = grandTotal > paidAmount ? grandTotal - paidAmount : 0m;
        var issuedAtUtc = DateTime.UtcNow;
        var vietnamDate = TimeZoneInfo.ConvertTimeFromUtc(issuedAtUtc, ReservationTimeHelper.GetVietnamTimeZone());
        var codeSuffix = string.IsNullOrWhiteSpace(reservation.ConfirmationCode)
            ? reservation.Id.ToString("N")[..6].ToUpperInvariant()
            : reservation.ConfirmationCode.Trim().ToUpperInvariant();
        var invoiceId = Guid.NewGuid();
        var roomLabel = reservation.Room?.RoomType?.Name ?? "Tiền phòng lưu trú";

        var lineItem = new InvoiceItem
        {
            Id = Guid.NewGuid(),
            InvoiceId = invoiceId,
            ItemCode = "ROOM",
            Description = $"{roomLabel} ({reservation.CheckInDate:dd/MM/yyyy} - {reservation.CheckOutDate:dd/MM/yyyy})",
            Quantity = 1,
            UnitPrice = grandTotal,
            Amount = grandTotal,
            SortOrder = 1,
            CreatedAtUtc = issuedAtUtc
        };

        string? propertyTaxCode = null;
        try
        {
            var printConfigs = await context.PrintTemplateConfigs
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(c => c.TenantId == scope.TenantId &&
                            (c.PropertyId == reservation.PropertyId || c.PropertyId == null))
                .Select(c => new { c.PropertyId, c.TaxNumber })
                .ToListAsync(cancellationToken);

            var resolvedTax = printConfigs
                .FirstOrDefault(c => c.PropertyId == reservation.PropertyId && !string.IsNullOrWhiteSpace(c.TaxNumber))?.TaxNumber
                ?? printConfigs.FirstOrDefault(c => c.PropertyId == null && !string.IsNullOrWhiteSpace(c.TaxNumber))?.TaxNumber;

            if (!string.IsNullOrWhiteSpace(resolvedTax))
            {
                propertyTaxCode = resolvedTax.Trim();
            }
        }
        catch (NotImplementedException)
        {
            // Isolated unit test fakes may not implement PrintTemplateConfigs DbSet
        }

        var invoice = new Invoice
        {
            Id = invoiceId,
            TenantId = scope.TenantId,
            ReservationId = reservation.Id,
            InvoiceNumber = $"INV-{vietnamDate:yyyyMMdd}-{codeSuffix}",
            IssuedAtUtc = issuedAtUtc,
            GuestName = reservation.GuestName,
            GuestPhone = reservation.GuestPhone,
            GuestEmail = reservation.GuestEmail,
            PropertyName = reservation.Property?.Name ?? string.Empty,
            PropertyAddress = reservation.Property?.Address ?? string.Empty,
            PropertyPhone = reservation.Property?.PhoneNumber,
            PropertyTaxCode = propertyTaxCode,
            Subtotal = grandTotal,
            TaxRate = 0m,
            TaxAmount = 0m,
            ServiceFeeRate = 0m,
            ServiceFeeAmount = 0m,
            DiscountAmount = reservation.PointsDiscountAmount,
            GrandTotal = grandTotal,
            PaidAmount = paidAmount,
            Balance = balance,
            Status = InvoiceStatus.Issued,
            PointsRedeemed = reservation.PointsRedeemed,
            PointsDiscountAmount = reservation.PointsDiscountAmount,
            BuyerCompanyName = TrimOrNull(request.BuyerCompanyName),
            BuyerTaxCode = TrimOrNull(request.BuyerTaxCode),
            BuyerAddress = TrimOrNull(request.BuyerAddress),
            BuyerEmail = TrimOrNull(request.BuyerEmail),
            Notes = TrimOrNull(request.Notes),
            CreatedAtUtc = issuedAtUtc,
            InvoiceItems = new List<InvoiceItem> { lineItem }
        };

        context.Invoices.Add(invoice);
        await context.SaveChangesAsync(cancellationToken);

        await TryDispatchIssuedInvoiceEmailAsync(invoice, reservation, cancellationToken);

        var payments = await InvoiceLedgerScope
            .TransactionDetails(scope.Payments(context).Where(p => p.ReservationId == reservation.Id))
            .ToListAsync(cancellationToken);

        var summary = new InvoiceListItemDto(
            invoice.Id,
            invoice.ReservationId,
            reservation.PropertyId,
            invoice.InvoiceNumber,
            invoice.GuestName,
            reservation.ConfirmationCode,
            invoice.Status,
            invoice.IssuedAtUtc,
            invoice.GrandTotal,
            invoice.PaidAmount,
            invoice.Balance);

        return new InvoiceDetailDto(summary)
        {
            Subtotal = invoice.Subtotal,
            TaxAmount = invoice.TaxAmount,
            ServiceFeeAmount = invoice.ServiceFeeAmount,
            DiscountAmount = invoice.DiscountAmount,
            BuyerCompanyName = invoice.BuyerCompanyName,
            BuyerTaxCode = invoice.BuyerTaxCode,
            BuyerAddress = invoice.BuyerAddress,
            BuyerEmail = invoice.BuyerEmail,
            Items = new[]
            {
                new InvoiceItemDto(
                    lineItem.Id,
                    lineItem.ItemCode,
                    lineItem.Description,
                    lineItem.Quantity,
                    lineItem.UnitPrice,
                    lineItem.Amount,
                    lineItem.SortOrder)
            },
            Payments = payments
        };
    }

    private async Task TryDispatchIssuedInvoiceEmailAsync(
        Invoice invoice,
        Reservation reservation,
        CancellationToken cancellationToken)
    {
        var recipientEmail = TrimOrNull(invoice.BuyerEmail) ?? TrimOrNull(invoice.GuestEmail);
        if (emailService is null || string.IsNullOrWhiteSpace(recipientEmail))
        {
            return;
        }

        try
        {
            byte[]? pdfBytes = null;
            if (reportExportService is not null)
            {
                pdfBytes = await reportExportService.ExportInvoicePdfAsync(reservation.Id, cancellationToken);
            }

            var recipientName = TrimOrNull(invoice.BuyerCompanyName) ?? invoice.GuestName;
            await emailService.SendInvoiceEmailAsync(
                targetEmail: recipientEmail,
                recipientName: recipientName,
                invoiceNumber: invoice.InvoiceNumber,
                confirmationCode: reservation.ConfirmationCode,
                propertyName: invoice.PropertyName,
                grandTotal: invoice.GrandTotal,
                paidAmount: invoice.PaidAmount,
                balance: invoice.Balance,
                pdfAttachment: pdfBytes,
                pdfFileName: $"{invoice.InvoiceNumber}.pdf",
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            // Fail-safe: SMTP/PDF errors never roll back or fail official invoice issuance.
            logger?.LogWarning(
                ex,
                "Failed to auto-dispatch email for official invoice {InvoiceNumber} to {RecipientEmail}.",
                invoice.InvoiceNumber,
                recipientEmail);
        }
    }

    private static string? TrimOrNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
