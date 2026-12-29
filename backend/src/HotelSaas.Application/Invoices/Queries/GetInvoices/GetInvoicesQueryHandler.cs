using System.Text.RegularExpressions;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Common.Validation;
using HotelSaas.Application.Invoices.DTOs;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Invoices.Queries.GetInvoices;

/// <summary>
/// Retrieves paginated invoice ledger entries with live collection balances.
/// </summary>
public sealed class GetInvoicesQueryHandler(
    IApplicationDbContext context,
    ICurrentUserContext currentUser) : IRequestHandler<GetInvoicesQuery, PagedResult<InvoiceListItemDto>>
{
    /// <summary>
    /// Validates date bounds, applies strict tenant/property isolation, and returns paginated ledger rows.
    /// </summary>
    /// <param name="request">Pagination and filter criteria.</param>
    /// <param name="cancellationToken">Cancels the database query.</param>
    /// <returns>Paged invoice ledger entries ordered newest-first.</returns>
    public async Task<PagedResult<InvoiceListItemDto>> Handle(
        GetInvoicesQuery request,
        CancellationToken cancellationToken)
    {
        var scope = InvoiceLedgerScope.Require(currentUser, request.PropertyId);
        if (request.FromDate.HasValue && request.ToDate.HasValue && request.FromDate.Value > request.ToDate.Value)
        {
            throw new BadRequestException("ERR_INVALID_DATE_RANGE", "Ngày bắt đầu không được lớn hơn ngày kết thúc.");
        }

        BusinessDateRange.EnsureSupportedBounds(request.FromDate, request.ToDate);
        var page = Math.Max(1, request.Page);
        var pageSize = ListQuery.Size(request.PageSize);
        var ledger = scope.Ledger(context);

        if (request.Status is { } status)
        {
            ledger = ledger.Where(row => row.Invoice.Status == status);
        }

        if (request.FromDate is { } fromDate)
        {
            var startUtc = InvoiceLedgerScope.BusinessDayStartUtc(fromDate);
            ledger = ledger.Where(row => row.Invoice.IssuedAtUtc >= startUtc);
        }

        if (request.ToDate is { } toDate)
        {
            var exclusiveEndUtc = InvoiceLedgerScope.BusinessDayStartUtc(toDate.AddDays(1));
            ledger = ledger.Where(row => row.Invoice.IssuedAtUtc < exclusiveEndUtc);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToUpperInvariant();
            var namePattern = ListQuery.NamePattern(term.ToLowerInvariant());
            ledger = ledger.Where(row =>
                row.Invoice.InvoiceNumber.ToUpper().Contains(term) ||
                (row.Invoice.GuestName.ToUpper().Contains(term) || (namePattern != null && Regex.IsMatch(row.Invoice.GuestName.ToLower(), namePattern))) ||
                row.Reservation.ConfirmationCode.ToUpper().Contains(term));
        }

        var totalCount = await ledger.CountAsync(cancellationToken);
        var ordered = request.SortBy?.Trim().ToLowerInvariant() switch
        {
            "invoicenumber" => ledger.OrderField(row => row.Invoice.InvoiceNumber, request.SortDirection),
            "guestname" => ledger.OrderField(row => row.Invoice.GuestName, request.SortDirection),
            "grandtotal" => ledger.OrderField(row => row.Invoice.GrandTotal, request.SortDirection),
            "issuedatutc" => ledger.OrderField(row => row.Invoice.IssuedAtUtc, request.SortDirection),
            "confirmationcode" => ledger.OrderField(row => row.Reservation.ConfirmationCode, request.SortDirection),
            _ => ledger.OrderByDescending(row => row.Invoice.IssuedAtUtc)
        };

        var pagedRows = ordered
            .ThenBy(row => row.Invoice.Id)
            .Skip(ListQuery.Offset(page, pageSize))
            .Take(pageSize);

        // Enrich only this page. A join does not preserve the order of its subquery.
        var collected = InvoiceLedgerScope.WithCollectionRows(pagedRows, scope.Payments(context));
        var display = request.SortBy?.Trim().ToLowerInvariant() switch
        {
            "invoicenumber" => collected.OrderField(i => i.InvoiceNumber, request.SortDirection),
            "guestname" => collected.OrderField(i => i.GuestName, request.SortDirection),
            "grandtotal" => collected.OrderField(i => i.GrandTotal, request.SortDirection),
            "issuedatutc" => collected.OrderField(i => i.IssuedAtUtc, request.SortDirection),
            "confirmationcode" => collected.OrderField(i => i.ConfirmationCode, request.SortDirection),
            _ => collected.OrderByDescending(i => i.IssuedAtUtc)
        };

        var items = totalCount == 0
            ? []
            : await display.ThenBy(item => item.Id)
                .Select(item => new InvoiceListItemDto(
                    item.Id,
                    item.ReservationId,
                    item.PropertyId,
                    item.InvoiceNumber,
                    item.GuestName,
                    item.ConfirmationCode,
                    item.Status,
                    item.IssuedAtUtc,
                    item.GrandTotal,
                    item.PaidAmount,
                    item.Balance))
                .ToListAsync(cancellationToken);

        return new PagedResult<InvoiceListItemDto>(items, totalCount, page, pageSize);
    }
}
