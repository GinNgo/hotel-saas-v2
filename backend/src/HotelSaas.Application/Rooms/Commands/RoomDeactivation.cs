using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Rooms.Commands;

internal static class RoomDeactivation
{
    // Use the same row lock as booking creation until the caller commits the room change.
    internal static async Task EnsureAllowedAsync(IApplicationDbContext db, Room room, CancellationToken ct)
    {
        await db.LockRoomRowAsync(room.Id, room.TenantId, room.PropertyId, ct);
        var status = await db.Rooms.IgnoreQueryFilters()
            .Where(r => r.TenantId == room.TenantId && r.PropertyId == room.PropertyId && r.Id == room.Id)
            .Select(r => (RoomStatus?)r.Status)
            .SingleOrDefaultAsync(ct) ?? throw new NotFoundException("Không tìm thấy phòng.");

        if (status == RoomStatus.Occupied || await db.Reservations.IgnoreQueryFilters()
            .AnyAsync(r => r.TenantId == room.TenantId && r.PropertyId == room.PropertyId && r.RoomId == room.Id &&
                           (r.Status == ReservationStatus.PendingPayment || r.Status == ReservationStatus.Confirmed ||
                            r.Status == ReservationStatus.CheckedIn), ct))
        {
            throw new ConflictException("ERR_ROOM_HAS_ACTIVE_BOOKINGS",
                "Không thể xóa hoặc ngừng sử dụng phòng đang có khách hoặc còn đặt phòng đang hoạt động.");
        }
    }
}
