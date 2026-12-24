using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reports.DTOs;
using HotelSaas.Application.Reports.Queries.GetPmsKpi;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reports.Common;

internal static class PeriodKpis
{
    internal static async Task<PmsKpiDto> LoadAsync(
        IApplicationDbContext context, ICurrentUserContext currentUser,
        GetPmsKpiQuery request, CancellationToken cancellationToken)
    {
        var tenantId = ReportScopeHelper.EnsureTenantId(currentUser);
        var effectivePropertyId = ReportScopeHelper.ResolveScopedPropertyId(currentUser, request.PropertyId);

        var today = Ai.Common.AiHelper.GetVietnamToday();
        var effectiveFrom = request.FromDate ?? today.AddDays(-29);
        var effectiveTo = request.ToDate ?? today;

        if (effectiveFrom > effectiveTo)
        {
            throw new BadRequestException("ERR_INVALID_DATE_RANGE", "Khoảng thời gian thống kê không hợp lệ.");
        }

        var excluded = currentUser.ExcludedPropertyIds;
        List<Guid> propertyIds;
        if (effectivePropertyId.HasValue)
        {
            propertyIds = excluded.Contains(effectivePropertyId.Value) ? [] : [effectivePropertyId.Value];
        }
        else
        {
            var scope = context.Properties.IgnoreQueryFilters().AsNoTracking()
                .Where(p => p.TenantId == tenantId);
            if (excluded.Count > 0)
            {
                scope = scope.Where(p => !excluded.Contains(p.Id));
            }

            propertyIds = await scope.Select(p => p.Id).ToListAsync(cancellationToken);
        }

        var capacities = await RoomCapacity.LoadAsync(
            context, tenantId, propertyIds, request.RoomTypeId == Guid.Empty ? null : request.RoomTypeId,
            effectiveFrom, effectiveTo, cancellationToken);
        var totalRooms = capacities.Values.Sum(c => c.ActiveRooms);
        var availableRoomNights = capacities.Values.Sum(c => c.AvailableNights);

        var allResQuery = context.Reservations
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId && propertyIds.Contains(r.PropertyId) &&
                        r.CheckInDate <= effectiveTo &&
                        (r.CheckOutDate > effectiveFrom || r.CheckInDate == effectiveFrom));

        if (request.RoomTypeId.HasValue && request.RoomTypeId != Guid.Empty)
        {
            var scopedRoomsQuery = context.Rooms
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(room => room.TenantId == tenantId && propertyIds.Contains(room.PropertyId) &&
                               room.RoomTypeId == request.RoomTypeId.Value);
            var roomIds = scopedRoomsQuery.Select(room => room.Id);
            allResQuery = allResQuery.Where(reservation => roomIds.Contains(reservation.RoomId));
        }

        var allReservations = await allResQuery
            .Select(r => new { r.CheckInDate, r.CheckOutDate, r.TotalAmount, r.Notes, r.NumberOfGuests, r.Status })
            .ToListAsync(cancellationToken);

        var validReservations = allReservations
            .Where(r => r.Status != ReservationStatus.Cancelled &&
                        r.Status != ReservationStatus.PendingPayment &&
                        r.Status != ReservationStatus.NoShow)
            .ToList();

        var totalSoldNights = 0;
        decimal totalRevenue = 0m;
        decimal totalRoomRevenue = 0m;
        decimal hourlyRevenue = 0m;
        var hourlyBookings = 0;
        var totalGuests = 0;


        foreach (var r in validReservations)
        {
            var allocation = StayAllocation.Calculate(r.CheckInDate, r.CheckOutDate, r.TotalAmount, r.Notes,
                effectiveFrom, effectiveTo);
            if (allocation.SoldUnits == 0) continue;

            totalSoldNights += allocation.SoldUnits;
            totalGuests += r.NumberOfGuests;
            totalRevenue += allocation.Total;
            totalRoomRevenue += allocation.Room;
            if (allocation.Hourly)
            {
                hourlyBookings++;
                hourlyRevenue += allocation.Room;
            }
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
            TotalRevenue = Math.Round(totalRevenue),
            RoomRevenue = Math.Round(totalRoomRevenue),
            HourlyRoomRevenue = Math.Round(hourlyRevenue),
            HourlyBookings = hourlyBookings,
            TotalGuests = totalGuests,
            TotalBookings = validReservations.Count,
            CancelledBookings = cancelledCount,
            CancellationRate = cancellationRate
        };
    }
}

internal readonly record struct StayAllocation(int SoldUnits, decimal Total, decimal Room, bool Hourly)
{
    // Same-day hires count once. A checkout at the start of a new period earns no extra night.
    internal static StayAllocation Calculate(DateOnly arrival, DateOnly departure, decimal total, string? notes,
        DateOnly from, DateOnly to)
    {
        var end = Math.Max(arrival.DayNumber + 1, departure.DayNumber);
        var units = Math.Min(end, to.DayNumber + 1) - Math.Max(arrival.DayNumber, from.DayNumber);
        if (units <= 0) return default;

        var snapshot = ReservationSnapshotHelper.TryDeserialize(notes);
        // Deduct itemized extras from the discounted total. Preserve legacy room-only bookings
        // when no structured breakdown exists. Never infer a category from customer free text.
        var extras = snapshot?.Breakdown?.Where(line => line?.Category?.Trim().ToUpperInvariant() is
            "SERVICE" or "MINIBAR" or "FOODBEVERAGE" or "LAUNDRY" or "RESTAURANT" or
            "SERVICECHARGE" or "EXTRABED" or "INCIDENTAL" or "OTHER" or "SURCHARGE")
            .Sum(line => line.Amount) ?? 0m;
        var nights = end - arrival.DayNumber;
        return new StayAllocation(units, total * units / nights, Math.Max(0m, total - extras) * units / nights,
            snapshot?.RentalType == RentalType.Hourly || (snapshot is null && arrival == departure));
    }
}
