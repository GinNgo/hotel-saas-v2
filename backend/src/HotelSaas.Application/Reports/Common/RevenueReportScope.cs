using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reports.Common;

/// <summary>Applies the same authenticated scope and booking rules to the summary and all three files.</summary>
public sealed class RevenueReportScope
{
    private readonly IApplicationDbContext _context;
    private readonly Guid[] _excluded;
    private readonly Guid? _roomTypeId;

    public Guid TenantId { get; }
    public Guid? PropertyId { get; }
    public IQueryable<Reservation> Reservations { get; }
    internal IQueryable<Guid> PaymentReservationIds { get; }

    public RevenueReportScope(IApplicationDbContext context, ICurrentUserContext user,
        DateOnly fromDate, DateOnly toDate, Guid? propertyId, Guid? roomTypeId)
    {
        _context = context;
        TenantId = ReportScopeHelper.EnsureTenantId(user);
        PropertyId = ReportScopeHelper.ResolveScopedPropertyId(user, propertyId);
        _excluded = user.ExcludedPropertyIds.ToArray();
        _roomTypeId = roomTypeId == Guid.Empty ? null : roomTypeId;

        if (fromDate > toDate)
            throw new BadRequestException("ERR_INVALID_DATE_RANGE", "Ngày bắt đầu không được lớn hơn ngày kết thúc.");

        // Tenant-wide reporting may span several branches. Restrict every unfiltered query to allowed branches.
        var reservations = context.Reservations.IgnoreQueryFilters().AsNoTracking()
            .Where(r => r.TenantId == TenantId &&
                        r.Status != ReservationStatus.Cancelled &&
                        r.Status != ReservationStatus.PendingPayment &&
                        r.Status != ReservationStatus.NoShow);
        if (PropertyId.HasValue)
            reservations = reservations.Where(r => r.PropertyId == PropertyId.Value);
        if (_excluded.Length > 0)
            reservations = reservations.Where(r => !_excluded.Contains(r.PropertyId));

        if (_roomTypeId.HasValue)
        {
            var rooms = context.Rooms.IgnoreQueryFilters().AsNoTracking()
                .Where(room => room.TenantId == TenantId && room.RoomTypeId == _roomTypeId.Value);
            if (PropertyId.HasValue)
                rooms = rooms.Where(room => room.PropertyId == PropertyId.Value);
            var roomIds = rooms.Select(room => room.Id);
            reservations = reservations.Where(reservation => roomIds.Contains(reservation.RoomId));
        }
        // Filter receipts by payment time even if the stay took place outside the report period.
        PaymentReservationIds = reservations.Select(r => r.Id);
        // A checkout at the start of the period earns no night. Keep same-day rentals.
        Reservations = reservations.Where(r => r.CheckInDate <= toDate &&
            (r.CheckOutDate > fromDate || r.CheckInDate == fromDate));
    }

    public async Task<string> GetRoomTypeLabelAsync(CancellationToken cancellationToken)
    {
        if (!_roomTypeId.HasValue) return "Tất cả";
        var types = _context.RoomTypes.IgnoreQueryFilters().AsNoTracking()
            .Where(t => t.TenantId == TenantId && t.Id == _roomTypeId.Value);
        if (PropertyId.HasValue)
            types = types.Where(t => t.PropertyId == PropertyId.Value);
        if (_excluded.Length > 0)
            types = types.Where(t => !_excluded.Contains(t.PropertyId));

        return await types.Select(t => t.Name).FirstOrDefaultAsync(cancellationToken)
            ?? throw new BadRequestException("ERR_INVALID_ROOM_TYPE", "Hạng phòng không thuộc phạm vi báo cáo.");
    }
}
