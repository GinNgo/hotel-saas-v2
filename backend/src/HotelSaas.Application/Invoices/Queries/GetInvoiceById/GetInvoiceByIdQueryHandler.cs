using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Invoices.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Invoices.Queries.GetInvoiceById;

/// <summary>
/// Loads one scoped invoice with ordered line items and reservation payment transactions.
/// </summary>
public sealed class GetInvoiceByIdQueryHandler(
    IApplicationDbContext context,
    ICurrentUserContext currentUser) : IRequestHandler<GetInvoiceByIdQuery, InvoiceDetailDto>
{
    /// <summary>
    /// Enforces tenant/branch isolation and returns the full invoice breakdown or 404 when outside scope.
    /// </summary>
    /// <param name="request">Invoice lookup parameters.</param>
    /// <param name="cancellationToken">Cancels the database lookup.</param>
    /// <returns>Detailed invoice breakdown including items and reservation payments.</returns>
    public async Task<InvoiceDetailDto> Handle(
        GetInvoiceByIdQuery request,
        CancellationToken cancellationToken)
    {
        var scope = InvoiceLedgerScope.Require(currentUser, request.PropertyId);
        var scopedRow = scope.Ledger(context)
            .Where(row => row.Invoice.Id == request.InvoiceId);

        var summary = await InvoiceLedgerScope
            .WithCollections(scopedRow, scope.Payments(context))
            .FirstOrDefaultAsync(cancellationToken);

        if (summary is null)
        {
            throw new NotFoundException("ERR_INVOICE_NOT_FOUND", "Không tìm thấy hóa đơn trong phạm vi chi nhánh hiện tại.");
        }

        var financials = await context.Invoices
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(invoice => invoice.Id == summary.Id && invoice.TenantId == scope.TenantId)
            .Select(invoice => new
            {
                invoice.Subtotal,
                invoice.TaxAmount,
                invoice.ServiceFeeAmount,
                invoice.DiscountAmount,
                invoice.BuyerCompanyName,
                invoice.BuyerTaxCode,
                invoice.BuyerAddress,
                invoice.BuyerEmail
            })
            .FirstAsync(cancellationToken);

        var items = await context.InvoiceItems
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(item => item.InvoiceId == summary.Id)
            .OrderBy(item => item.SortOrder)
            .ThenBy(item => item.Id)
            .Select(item => new InvoiceItemDto(
                item.Id,
                item.ItemCode,
                item.Description,
                item.Quantity,
                item.UnitPrice,
                item.Amount,
                item.SortOrder))
            .ToListAsync(cancellationToken);

        var payments = await InvoiceLedgerScope
            .TransactionDetails(scope.Payments(context).Where(payment => payment.ReservationId == summary.ReservationId))
            .ToListAsync(cancellationToken);

        return new InvoiceDetailDto(summary)
        {
            Subtotal = financials.Subtotal,
            TaxAmount = financials.TaxAmount,
            ServiceFeeAmount = financials.ServiceFeeAmount,
            DiscountAmount = financials.DiscountAmount,
            BuyerCompanyName = financials.BuyerCompanyName,
            BuyerTaxCode = financials.BuyerTaxCode,
            BuyerAddress = financials.BuyerAddress,
            BuyerEmail = financials.BuyerEmail,
            Items = items,
            Payments = payments
        };
    }
}
