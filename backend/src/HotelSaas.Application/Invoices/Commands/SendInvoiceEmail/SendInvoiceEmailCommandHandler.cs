using System.Net.Mail;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HotelSaas.Application.Invoices.Commands.SendInvoiceEmail;

/// <summary>
/// Authorizes the caller (staff within branch/tenant scope or booking customer owner),
/// generates the reservation invoice PDF when available, and dispatches the invoice email.
/// </summary>
public sealed class SendInvoiceEmailCommandHandler(
    IApplicationDbContext context,
    ICurrentUserContext currentUser,
    IEmailService emailService,
    IReportExportService? reportExportService = null,
    ILogger<SendInvoiceEmailCommandHandler>? logger = null)
    : IRequestHandler<SendInvoiceEmailCommand, SendInvoiceEmailResultDto>
{
    /// <summary>
    /// Validates invoice access and recipient email, attaches the rendered PDF, and sends the email.
    /// </summary>
    public async Task<SendInvoiceEmailResultDto> Handle(
        SendInvoiceEmailCommand request,
        CancellationToken cancellationToken)
    {
        if (!currentUser.IsAuthenticated)
        {
            throw new ForbiddenException("ERR_UNAUTHORIZED", "Yêu cầu đăng nhập để gửi email hóa đơn.");
        }

        if ((!request.InvoiceId.HasValue || request.InvoiceId.Value == Guid.Empty) &&
            (!request.ReservationId.HasValue || request.ReservationId.Value == Guid.Empty))
        {
            throw new BadRequestException("ERR_INVOICE_TARGET_REQUIRED", "Vui lòng cung cấp mã hóa đơn hoặc mã đặt phòng.");
        }

        var (reservation, invoice) = await ResolveAuthorizedTargetAsync(request, cancellationToken);

        var candidateEmail = !string.IsNullOrWhiteSpace(request.RecipientEmail)
            ? request.RecipientEmail.Trim()
            : (!string.IsNullOrWhiteSpace(invoice?.BuyerEmail)
                ? invoice!.BuyerEmail!.Trim()
                : reservation.GuestEmail?.Trim());

        if (string.IsNullOrWhiteSpace(candidateEmail) || !MailAddress.TryCreate(candidateEmail, out _))
        {
            throw new BadRequestException("ERR_INVALID_EMAIL", "Địa chỉ email người nhận hóa đơn không hợp lệ.");
        }

        var invoiceNumber = invoice?.InvoiceNumber ?? $"FOLIO-{reservation.ConfirmationCode}";
        var grandTotal = invoice?.GrandTotal ?? Math.Max(0m, reservation.TotalAmount);

        var collectedAmount = await InvoiceLedgerScope
            .CompletedReceipts(
                context.Payments
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Where(payment => payment.TenantId == reservation.TenantId
                                      && payment.ReservationId == reservation.Id))
            .Select(payment => (decimal?)payment.Amount)
            .SumAsync(cancellationToken) ?? 0m;

        var paidAmount = collectedAmount > 0m ? collectedAmount : (invoice?.PaidAmount ?? 0m);
        var balance = grandTotal > paidAmount ? grandTotal - paidAmount : 0m;

        byte[]? pdfBytes = null;
        if (reportExportService is not null)
        {
            try
            {
                pdfBytes = await reportExportService.ExportInvoicePdfAsync(reservation.Id, cancellationToken);
            }
            catch (Exception ex)
            {
                logger?.LogWarning(
                    ex,
                    "Failed to generate PDF attachment for invoice {InvoiceNumber} (ReservationId={ReservationId}). Sending email without PDF.",
                    invoiceNumber,
                    reservation.Id);
            }
        }

        var propertyName = !string.IsNullOrWhiteSpace(invoice?.PropertyName)
            ? invoice!.PropertyName
            : (reservation.Property?.Name ?? "LuxeStay Hospitality");
        var recipientName = !string.IsNullOrWhiteSpace(invoice?.BuyerCompanyName)
            ? invoice!.BuyerCompanyName!
            : reservation.GuestName;

        var sent = await emailService.SendInvoiceEmailAsync(
            targetEmail: candidateEmail,
            recipientName: recipientName,
            invoiceNumber: invoiceNumber,
            confirmationCode: reservation.ConfirmationCode,
            propertyName: propertyName,
            grandTotal: grandTotal,
            paidAmount: paidAmount,
            balance: balance,
            pdfAttachment: pdfBytes,
            pdfFileName: $"{invoiceNumber}.pdf",
            cancellationToken: cancellationToken);

        var hasPdf = pdfBytes is { Length: > 0 };
        var message = sent
            ? $"Đã gửi hóa đơn {invoiceNumber} tới {candidateEmail}."
            : $"Đã xử lý yêu cầu gửi hóa đơn {invoiceNumber}, nhưng máy chủ SMTP chưa được cấu hình hoặc đang tắt.";

        return new SendInvoiceEmailResultDto(sent, candidateEmail, invoiceNumber, hasPdf, message);
    }

    private async Task<(Reservation Reservation, Invoice? Invoice)> ResolveAuthorizedTargetAsync(
        SendInvoiceEmailCommand request,
        CancellationToken cancellationToken)
    {
        if (currentUser.GlobalRole == GlobalUserRole.Customer)
        {
            Invoice? customerInvoice = null;
            Guid targetReservationId;

            if (request.InvoiceId is { } invId && invId != Guid.Empty)
            {
                customerInvoice = await context.Invoices
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .FirstOrDefaultAsync(inv => inv.Id == invId, cancellationToken);

                if (customerInvoice is null)
                {
                    throw new NotFoundException("ERR_INVOICE_NOT_FOUND", "Không tìm thấy hóa đơn.");
                }

                targetReservationId = customerInvoice.ReservationId;
            }
            else
            {
                targetReservationId = request.ReservationId!.Value;
            }

            var customerReservation = await context.Reservations
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Include(r => r.Property)
                .FirstOrDefaultAsync(r => r.Id == targetReservationId, cancellationToken);

            if (customerReservation is null)
            {
                throw new NotFoundException("ERR_RESERVATION_NOT_FOUND", "Không tìm thấy đơn đặt phòng.");
            }

            var isOwnerById = currentUser.UserId != Guid.Empty && customerReservation.GuestUserId == currentUser.UserId;
            var isOwnerByEmail = !string.IsNullOrWhiteSpace(currentUser.Email) &&
                                 string.Equals(customerReservation.GuestEmail?.Trim(), currentUser.Email.Trim(), StringComparison.OrdinalIgnoreCase);

            if (!isOwnerById && !isOwnerByEmail)
            {
                throw new ForbiddenException("ERR_INVOICE_FORBIDDEN", "Bạn không có quyền gửi email hóa đơn của đơn đặt phòng khác.");
            }

            if (customerInvoice is null)
            {
                customerInvoice = await context.Invoices
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Where(inv => inv.ReservationId == customerReservation.Id)
                    .OrderByDescending(inv => inv.Status == InvoiceStatus.Issued)
                    .ThenByDescending(inv => inv.IssuedAtUtc)
                    .FirstOrDefaultAsync(cancellationToken);
            }

            return (customerReservation, customerInvoice);
        }

        var scope = InvoiceLedgerScope.Require(currentUser, request.PropertyId);
        if (request.InvoiceId is { } scopedInvoiceId && scopedInvoiceId != Guid.Empty)
        {
            var matchedInvoice = await context.Invoices
                .IgnoreQueryFilters()
                .AsNoTracking()
                .FirstOrDefaultAsync(inv => inv.TenantId == scope.TenantId && inv.Id == scopedInvoiceId, cancellationToken);

            if (matchedInvoice is null)
            {
                throw new NotFoundException("ERR_INVOICE_NOT_FOUND", "Không tìm thấy hóa đơn trong phạm vi chi nhánh.");
            }

            var matchedReservation = await scope.Reservations(context)
                .AsNoTracking()
                .Include(r => r.Property)
                .FirstOrDefaultAsync(r => r.Id == matchedInvoice.ReservationId, cancellationToken);

            if (matchedReservation is null)
            {
                throw new NotFoundException("ERR_INVOICE_NOT_FOUND", "Không tìm thấy hóa đơn trong phạm vi chi nhánh.");
            }

            return (matchedReservation, matchedInvoice);
        }

        var reservation = await scope.Reservations(context)
            .AsNoTracking()
            .Include(r => r.Property)
            .FirstOrDefaultAsync(r => r.Id == request.ReservationId!.Value, cancellationToken);

        if (reservation is null)
        {
            throw new NotFoundException("ERR_RESERVATION_NOT_FOUND", "Không tìm thấy đơn đặt phòng trong phạm vi chi nhánh.");
        }

        var latestInvoice = await context.Invoices
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(inv => inv.TenantId == scope.TenantId && inv.ReservationId == reservation.Id)
            .OrderByDescending(inv => inv.Status == InvoiceStatus.Issued)
            .ThenByDescending(inv => inv.IssuedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

        return (reservation, latestInvoice);
    }
}
