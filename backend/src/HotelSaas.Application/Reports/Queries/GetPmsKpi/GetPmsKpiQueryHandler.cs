using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reports.Common;
using HotelSaas.Application.Reports.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reports.Queries.GetPmsKpi;

public sealed class GetPmsKpiQueryHandler : IRequestHandler<GetPmsKpiQuery, PmsKpiDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _currentUser;

    public GetPmsKpiQueryHandler(IApplicationDbContext context, ICurrentUserContext currentUser)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _currentUser = currentUser ?? throw new ArgumentNullException(nameof(currentUser));
    }

    public async Task<PmsKpiDto> Handle(GetPmsKpiQuery request, CancellationToken cancellationToken)
    {
        var tenantId = ReportScopeHelper.EnsureTenantId(_currentUser);
        var effectivePropertyId = ReportScopeHelper.ResolveScopedPropertyId(_currentUser, request.PropertyId);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var effectiveFrom = request.FromDate ?? today.AddDays(-29);
        var effectiveTo = request.ToDate ?? today;

        if (effectiveFrom > effectiveTo)
        {
            throw new BadRequestException("ERR_INVALID_DATE_RANGE", "Khoảng thời gian thống kê không hợp lệ.");
        }

        var excluded = _currentUser.ExcludedPropertyIds;
        List<Guid> propertyIds;
        if (effectivePropertyId.HasValue)
        {
            propertyIds = excluded.Contains(effectivePropertyId.Value) ? [] : [effectivePropertyId.Value];
        }
        else
        {
            var scope = _context.Properties.IgnoreQueryFilters().AsNoTracking()
                .Where(p => p.TenantId == tenantId);
            if (excluded.Count > 0)
            {
                scope = scope.Where(p => !excluded.Contains(p.Id));
            }

            propertyIds = await scope.Select(p => p.Id).ToListAsync(cancellationToken);
        }

        var capacities = await RoomCapacity.LoadAsync(
            _context, tenantId, propertyIds, request.RoomTypeId == Guid.Empty ? null : request.RoomTypeId,
            effectiveFrom, effectiveTo, cancellationToken);
        var totalRooms = capacities.Values.Sum(c => c.ActiveRooms);
        var availableRoomNights = capacities.Values.Sum(c => c.AvailableNights);

        var allResQuery = _context.Reservations
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId && propertyIds.Contains(r.PropertyId) &&
                        r.CheckInDate <= effectiveTo &&
                        r.CheckOutDate >= effectiveFrom);

        if (request.RoomTypeId.HasValue && request.RoomTypeId != Guid.Empty)
        {
            var scopedRoomsQuery = _context.Rooms
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(room => room.TenantId == tenantId && propertyIds.Contains(room.PropertyId) &&
                               room.RoomTypeId == request.RoomTypeId.Value);
            var roomIds = scopedRoomsQuery.Select(room => room.Id);
            allResQuery = allResQuery.Where(reservation => roomIds.Contains(reservation.RoomId));
        }

        var allReservations = await allResQuery
            .Select(r => new { r.CheckInDate, r.CheckOutDate, r.TotalAmount, r.NumberOfGuests, r.Status })
            .ToListAsync(cancellationToken);

        var validReservations = allReservations
            .Where(r => r.Status != ReservationStatus.Cancelled &&
                        r.Status != ReservationStatus.PendingPayment &&
                        r.Status != ReservationStatus.NoShow)
            .ToList();

        var totalSoldNights = 0;
        decimal totalRoomRevenue = 0m;
        var totalGuests = 0;
        var effectiveToExclusive = effectiveTo.AddDays(1);

        foreach (var r in validReservations)
        {
            int overlapNights;
            if (r.CheckInDate == r.CheckOutDate)
            {
                overlapNights = r.CheckInDate >= effectiveFrom && r.CheckInDate <= effectiveTo ? 1 : 0;
            }
            else
            {
                var overlapStart = r.CheckInDate > effectiveFrom ? r.CheckInDate : effectiveFrom;
                var overlapEnd = r.CheckOutDate < effectiveToExclusive ? r.CheckOutDate : effectiveToExclusive;
                overlapNights = Math.Max(0, overlapEnd.DayNumber - overlapStart.DayNumber);
            }

            if (overlapNights <= 0)
            {
                continue;
            }

            totalSoldNights += overlapNights;
            totalGuests += r.NumberOfGuests;

            var fullNights = Math.Max(1, r.CheckOutDate.DayNumber - r.CheckInDate.DayNumber);
            totalRoomRevenue += (r.TotalAmount / fullNights) * overlapNights;
        }

        var occupancyRate = availableRoomNights > 0
            ? Math.Min(100.0, Math.Round((double)totalSoldNights / availableRoomNights * 100, 1))
            : 0.0;

        var adr = totalSoldNights > 0
            ? Math.Round(totalRoomRevenue / totalSoldNights, 0)
            : 0m;

        var revPar = availableRoomNights > 0
            ? Math.Round(totalRoomRevenue / availableRoomNights, 0)
            : 0m;

        var cancelledCount = allReservations.Count(r => r.Status == ReservationStatus.Cancelled);
        var cancellationRate = allReservations.Count > 0
            ? Math.Round((double)cancelledCount / allReservations.Count * 100, 1)
            : 0.0;

        return new PmsKpiDto
        {
            FromDate = effectiveFrom.ToString("yyyy-MM-dd"),
            ToDate = effectiveTo.ToString("yyyy-MM-dd"),
            TotalRooms = totalRooms,
            TotalAvailableNights = availableRoomNights,
            TotalSoldNights = totalSoldNights,
            OccupancyRate = occupancyRate,
            AverageDailyRate = adr,
            RevPAR = revPar,
            TotalRevenue = Math.Round(totalRoomRevenue, 0),
            TotalGuests = totalGuests,
            TotalBookings = validReservations.Count,
            CancelledBookings = cancelledCount,
            CancellationRate = cancellationRate
        };
    }
}
