using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reports.Common;
using HotelSaas.Application.Reports.DTOs;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reports.Queries.GetRevenueSummary;

/// <summary>
/// Aggregates reservation revenue and completed payments within the report scope.
/// </summary>
public sealed class GetRevenueSummaryQueryHandler : IRequestHandler<GetRevenueSummaryQuery, RevenueSummaryDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;

    /// <summary>Initializes the handler with the database and authenticated user context.</summary>
    /// <param name="context">The application database context.</param>
    /// <param name="currentUser">The authenticated user's report scope.</param>
    public GetRevenueSummaryQueryHandler(IApplicationDbContext context, ICurrentUserContext currentUser)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
    }

    /// <inheritdoc />
    public async Task<RevenueSummaryDto> Handle(GetRevenueSummaryQuery request, CancellationToken cancellationToken)
    {
        var today = Ai.Common.AiHelper.GetVietnamToday();
        var effectiveFrom = request.FromDate ?? today.AddDays(-29);
        var effectiveTo = request.ToDate ?? today;

        var scope = new RevenueReportScope(_context, _currentUser, effectiveFrom, effectiveTo,
            request.PropertyId, request.RoomTypeId);
        var tenantId = scope.TenantId;
        var effectivePropertyId = scope.PropertyId;
        var reservationsQuery = scope.Reservations;
        var stays = await GroupStayTotals(reservationsQuery).ToListAsync(cancellationToken);

        var totalRevenue = 0m;
        var totalBookings = 0;
        var days = effectiveTo.DayNumber - effectiveFrom.DayNumber + 1;
        var revenues = new decimal[days];
        var bookings = new int[days];
        foreach (var stay in stays)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var allocation = StayAllocation.Calculate(stay.CheckInDate, stay.CheckOutDate, stay.Revenue,
                null, effectiveFrom, effectiveTo);
            if (allocation.SoldUnits == 0) continue;

            totalRevenue += allocation.Total;
            totalBookings += stay.Bookings;
            var first = Math.Max(0, stay.CheckInDate.DayNumber - effectiveFrom.DayNumber);
            var perNight = allocation.Total / allocation.SoldUnits;
            for (var i = first; i < first + allocation.SoldUnits; i++)
            {
                revenues[i] += perNight;
                bookings[i] += stay.Bookings;
            }
        }

        var (fromUtc, toUtcExclusive) = ReportPaymentPeriod.UtcBounds(effectiveFrom, effectiveTo);

        var paymentsQuery = _context.Payments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId &&
                        p.Status == PaymentStatus.Completed &&
                        p.PaidAtUtc >= fromUtc &&
                        p.PaidAtUtc < toUtcExclusive);

        if (effectivePropertyId.HasValue)
        {
            paymentsQuery = paymentsQuery.Where(p => p.PropertyId == effectivePropertyId.Value);
        }

        if (_currentUser.ExcludedPropertyIds.Count > 0)
        {
            var excluded = _currentUser.ExcludedPropertyIds.ToArray();
            paymentsQuery = paymentsQuery.Where(payment => !excluded.Contains(payment.PropertyId));
        }

        if (request.RoomTypeId.HasValue && request.RoomTypeId != Guid.Empty)
        {
            var reservationIds = reservationsQuery.Select(reservation => reservation.Id);
            paymentsQuery = paymentsQuery.Where(payment => reservationIds.Contains(payment.ReservationId));
        }

        var paymentTotals = await GroupPaymentTotals(paymentsQuery).ToListAsync(cancellationToken);

        decimal paymentAmount(PaymentMethod method) => paymentTotals.FirstOrDefault(p => p.Method == method)?.Amount ?? 0m;
        int paymentCount(PaymentMethod method) => paymentTotals.FirstOrDefault(p => p.Method == method)?.Count ?? 0;

        var paymentBreakdown = new List<PaymentMethodBreakdownDto>
        {
            new() { Method = "VNPay", Amount = paymentAmount(PaymentMethod.VNPay), Count = paymentCount(PaymentMethod.VNPay) },
            new() { Method = "Tiền mặt (Cash)", Amount = paymentAmount(PaymentMethod.Cash), Count = paymentCount(PaymentMethod.Cash) },
            new() { Method = "Chuyển khoản (Bank)", Amount = paymentAmount(PaymentMethod.BankTransfer), Count = paymentCount(PaymentMethod.BankTransfer) },
            new() { Method = "Thẻ tín dụng (Card)", Amount = paymentAmount(PaymentMethod.CreditCard), Count = paymentCount(PaymentMethod.CreditCard) }
        };

        var dailySeries = new List<DailyRevenuePointDto>(days);
        // Carry fractional VND forward so the displayed daily values reconcile with the period.
        var runningRevenue = 0m;
        for (var i = 0; i < days; i++)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var day = effectiveFrom.AddDays(i);
            var previous = Math.Round(runningRevenue);
            runningRevenue = i == days - 1 ? totalRevenue : runningRevenue + revenues[i];
            dailySeries.Add(new DailyRevenuePointDto
            {
                Date = day.ToString("yyyy-MM-dd"),
                DisplayDate = day.ToString("dd/MM"),
                Revenue = Math.Round(runningRevenue) - previous,
                BookingsCount = bookings[i]
            });
        }

        return new RevenueSummaryDto
        {
            TenantId = tenantId,
            FromDate = effectiveFrom.ToString("yyyy-MM-dd"),
            ToDate = effectiveTo.ToString("yyyy-MM-dd"),
            TotalRevenue = Math.Round(totalRevenue),
            TotalBookings = totalBookings,
            AverageBookingValue = totalBookings > 0 ? Math.Round(totalRevenue / totalBookings, 0) : 0m,
            PaymentBreakdown = paymentBreakdown,
            DailySeries = dailySeries
        };
    }

    /// <summary>Aggregates scoped reservations sharing the same stay dates.</summary>
    internal static IQueryable<StayTotal> GroupStayTotals(IQueryable<Reservation> reservations) => reservations
        .GroupBy(r => new { r.CheckInDate, r.CheckOutDate })
        .Select(group => new StayTotal(
            group.Key.CheckInDate,
            group.Key.CheckOutDate,
            group.Sum(r => r.TotalAmount),
            group.Count()));

    /// <summary>Aggregates scoped payments by method after removing refund transactions.</summary>
    internal static IQueryable<PaymentTotal> GroupPaymentTotals(IQueryable<Payment> payments) => payments
        .Where(p => p.TransactionRef == null || !p.TransactionRef.ToUpper().Contains("REFUND"))
        .GroupBy(p => p.Method)
        .Select(group => new PaymentTotal(group.Key, group.Sum(p => p.Amount), group.Count()));

    /// <summary>Database totals for a check-in and check-out date pair.</summary>
    internal sealed record StayTotal(DateOnly CheckInDate, DateOnly CheckOutDate, decimal Revenue, int Bookings);

    /// <summary>Database totals for a single payment method.</summary>
    internal sealed record PaymentTotal(PaymentMethod Method, decimal Amount, int Count);
}
