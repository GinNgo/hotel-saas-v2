using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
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
        var tenantId = ReportScopeHelper.EnsureTenantId(_currentUser, "Yêu cầu ngữ cảnh khách sạn / doanh nghiệp hợp lệ.");
        var effectivePropertyId = ReportScopeHelper.ResolveScopedPropertyId(_currentUser, request.PropertyId);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var effectiveFrom = request.FromDate ?? today.AddDays(-29);
        var effectiveTo = request.ToDate ?? today;

        if (effectiveFrom > effectiveTo)
        {
            throw new BadRequestException("ERR_INVALID_DATE_RANGE", "Ngày bắt đầu không được lớn hơn ngày kết thúc.");
        }

        var reservationsQuery = _context.Reservations
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId &&
                        r.Status != ReservationStatus.Cancelled &&
                        r.Status != ReservationStatus.PendingPayment &&
                        r.Status != ReservationStatus.NoShow &&
                        r.CheckInDate <= effectiveTo &&
                        r.CheckOutDate >= effectiveFrom);

        if (effectivePropertyId.HasValue)
        {
            reservationsQuery = reservationsQuery.Where(r => r.PropertyId == effectivePropertyId.Value);
        }

        if (request.RoomTypeId.HasValue && request.RoomTypeId != Guid.Empty)
        {
            var roomsQuery = _context.Rooms
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(room => room.TenantId == tenantId && room.RoomTypeId == request.RoomTypeId.Value);
            if (effectivePropertyId.HasValue)
            {
                roomsQuery = roomsQuery.Where(room => room.PropertyId == effectivePropertyId.Value);
            }
            var roomIds = roomsQuery.Select(room => room.Id);
            reservationsQuery = reservationsQuery.Where(reservation => roomIds.Contains(reservation.RoomId));
        }

        var stays = await GroupStayTotals(reservationsQuery).ToListAsync(cancellationToken);

        var totalRevenue = stays.Sum(stay => stay.Revenue);
        var totalBookings = stays.Sum(stay => stay.Bookings);

        var paymentsQuery = _context.Payments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId &&
                        p.Status == PaymentStatus.Completed &&
                        p.PaidAtUtc >= effectiveFrom.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc) &&
                        p.PaidAtUtc <= effectiveTo.ToDateTime(TimeOnly.MaxValue, DateTimeKind.Utc));

        if (effectivePropertyId.HasValue)
        {
            paymentsQuery = paymentsQuery.Where(p => p.PropertyId == effectivePropertyId.Value);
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

        var dailySeries = new List<DailyRevenuePointDto>();
        for (var dayNumber = effectiveFrom.DayNumber; dayNumber <= effectiveTo.DayNumber; dayNumber++)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var day = DateOnly.FromDayNumber(dayNumber);
            var dayRevenue = 0m;
            var dayBookings = 0;
            foreach (var stay in stays)
            {
                if ((stay.CheckInDate == day && stay.CheckOutDate == day) ||
                    (stay.CheckInDate <= day && stay.CheckOutDate > day))
                {
                    var nights = Math.Max(1, stay.CheckOutDate.DayNumber - stay.CheckInDate.DayNumber);
                    dayRevenue += stay.Revenue / nights;
                    dayBookings += stay.Bookings;
                }
            }

            dailySeries.Add(new DailyRevenuePointDto
            {
                Date = day.ToString("yyyy-MM-dd"),
                DisplayDate = day.ToString("dd/MM"),
                Revenue = Math.Round(dayRevenue, 0),
                BookingsCount = dayBookings
            });
        }

        return new RevenueSummaryDto
        {
            TenantId = tenantId,
            FromDate = effectiveFrom.ToString("yyyy-MM-dd"),
            ToDate = effectiveTo.ToString("yyyy-MM-dd"),
            TotalRevenue = totalRevenue,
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
