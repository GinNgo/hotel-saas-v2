using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Invoices.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Invoices.Queries.GetMonthlyArSummary;

/// <summary>
/// Aggregates monthly accounts receivable totals (issued, collected, outstanding, unpaid counts)
/// directly over scoped invoice and payment queries.
/// </summary>
public sealed class GetMonthlyArSummaryQueryHandler(
    IApplicationDbContext context,
    ICurrentUserContext currentUser) : IRequestHandler<GetMonthlyArSummaryQuery, MonthlyArSummaryDto>
{
    /// <summary>
    /// Computes accounts receivable totals for the requested Vietnam business month.
    /// </summary>
    /// <param name="request">Target month, year, and optional property filter.</param>
    /// <param name="cancellationToken">Cancels the database query.</param>
    /// <returns>Aggregated monthly AR metrics.</returns>
    public async Task<MonthlyArSummaryDto> Handle(
        GetMonthlyArSummaryQuery request,
        CancellationToken cancellationToken)
    {
        var scope = InvoiceLedgerScope.Require(currentUser, request.PropertyId);
        var vietnamNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, ReservationTimeHelper.GetVietnamTimeZone());
        var year = request.Year ?? vietnamNow.Year;
        var month = request.Month ?? vietnamNow.Month;

        if (year is < 2000 or > 2100 || month is < 1 or > 12)
        {
            throw new BadRequestException("ERR_INVALID_BILLING_MONTH", "Tháng hoặc năm tổng hợp công nợ không hợp lệ.");
        }

        var monthStart = new DateOnly(year, month, 1);
        var startUtc = InvoiceLedgerScope.BusinessDayStartUtc(monthStart);
        var endUtc = InvoiceLedgerScope.BusinessDayStartUtc(monthStart.AddMonths(1));

        var monthlyRows = scope.Ledger(context)
            .Where(row => row.Invoice.IssuedAtUtc >= startUtc && row.Invoice.IssuedAtUtc < endUtc);

        var grouped = await InvoiceLedgerScope
            .WithCollectionRows(monthlyRows, scope.Payments(context))
            .GroupBy(item => item.Status)
            .Select(group => new
            {
                Status = group.Key,
                Count = group.Count(),
                Invoiced = group.Sum(item => item.GrandTotal),
                Collected = group.Sum(item => item.PaidAmount),
                Outstanding = group.Sum(item => item.Balance),
                UnpaidCount = group.Count(item => item.Balance > 0m)
            })
            .ToListAsync(cancellationToken);

        var issued = grouped.FirstOrDefault(item => item.Status == InvoiceStatus.Issued);
        var voided = grouped.FirstOrDefault(item => item.Status == InvoiceStatus.Voided);

        return new MonthlyArSummaryDto(
            Year: year,
            Month: month,
            TotalInvoicedAmount: issued?.Invoiced ?? 0m,
            TotalCollectedAmount: issued?.Collected ?? 0m,
            TotalOutstandingBalance: issued?.Outstanding ?? 0m,
            UnpaidInvoicesCount: issued?.UnpaidCount ?? 0,
            IssuedInvoicesCount: issued?.Count ?? 0,
            VoidedInvoicesCount: voided?.Count ?? 0);
    }
}
