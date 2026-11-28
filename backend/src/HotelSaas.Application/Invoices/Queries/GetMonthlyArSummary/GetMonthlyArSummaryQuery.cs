using HotelSaas.Application.Invoices.DTOs;
using MediatR;

namespace HotelSaas.Application.Invoices.Queries.GetMonthlyArSummary;

/// <summary>
/// Requests monthly accounts receivable (AR) totals for invoices issued within a Vietnamese business month.
/// </summary>
/// <param name="Year">Optional calendar year (defaults to current Vietnam business year).</param>
/// <param name="Month">Optional calendar month 1..12 (defaults to current Vietnam business month).</param>
/// <param name="PropertyId">Optional branch filter within caller's authorized scope.</param>
public sealed record GetMonthlyArSummaryQuery(
    int? Year = null,
    int? Month = null,
    Guid? PropertyId = null) : IRequest<MonthlyArSummaryDto>;
