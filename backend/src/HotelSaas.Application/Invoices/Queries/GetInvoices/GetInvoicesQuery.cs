using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Invoices.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;

namespace HotelSaas.Application.Invoices.Queries.GetInvoices;

/// <summary>
/// Requests a paginated, filterable list of invoices scoped to the caller's authorized tenant and branch.
/// </summary>
/// <param name="Page">1-based page number.</param>
/// <param name="PageSize">Maximum items per page (clamped to 1..100).</param>
/// <param name="PropertyId">Optional branch filter within the caller's authorized scope.</param>
/// <param name="Status">Optional invoice lifecycle status filter.</param>
/// <param name="FromDate">Optional inclusive start date in Vietnam business timezone.</param>
/// <param name="ToDate">Optional inclusive end date in Vietnam business timezone.</param>
/// <param name="Search">Optional case-insensitive keyword matching invoice number, guest name, or confirmation code.</param>
/// <param name="SortBy">Optional ledger column to order by.</param>
/// <param name="SortDirection">Ascending or descending order for the selected column.</param>
public sealed record GetInvoicesQuery(
    int Page = 1,
    int PageSize = ListQuery.DefaultSize,
    Guid? PropertyId = null,
    InvoiceStatus? Status = null,
    DateOnly? FromDate = null,
    DateOnly? ToDate = null,
    string? Search = null,
    string? SortBy = null,
    string? SortDirection = null) : IRequest<PagedResult<InvoiceListItemDto>>;
