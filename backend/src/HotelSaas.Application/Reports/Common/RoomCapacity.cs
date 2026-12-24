using System.Text.Json;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Reports.Common;

/// <summary>
/// Counts current active rooms and historical room nights by branch. Each local night
/// uses the last known state on that Vietnam business date. Walk changes backwards
/// from the current state, including changes after the requested period. Older logs
/// without IsActive cannot identify a toggle, so keep the last known state.
/// </summary>
internal readonly record struct RoomCapacity(int ActiveRooms, int AvailableNights)
{
    internal static async Task<Dictionary<Guid, RoomCapacity>> LoadAsync(
        IApplicationDbContext context,
        Guid tenantId,
        List<Guid> propertyIds,
        Guid? roomTypeId,
        DateOnly from,
        DateOnly to,
        CancellationToken cancellationToken)
    {
        if (propertyIds.Count == 0) return [];

        var rooms = await context.Rooms.IgnoreQueryFilters().AsNoTracking()
            .Where(r => r.TenantId == tenantId && propertyIds.Contains(r.PropertyId))
            .Select(r => new { r.Id, r.PropertyId, r.RoomTypeId, r.IsActive })
            .ToListAsync(cancellationToken);

        var zone = ReservationTimeHelper.GetVietnamTimeZone();
        var startUtc = TimeZoneInfo.ConvertTimeToUtc(from.ToDateTime(TimeOnly.MinValue), zone);
        var changes = await context.AuditLogs.IgnoreQueryFilters().AsNoTracking()
            .Where(a => a.TenantId == tenantId && a.PropertyId.HasValue &&
                        propertyIds.Contains(a.PropertyId.Value) && a.EntityName == nameof(Room) &&
                        a.CreatedAtUtc >= startUtc &&
                        (a.Action == AuditActions.Create || a.Action == AuditActions.Update || a.Action == AuditActions.Delete))
            .OrderByDescending(a => a.CreatedAtUtc)
            .Select(a => new { PropertyId = a.PropertyId!.Value, a.EntityId, a.CreatedAtUtc, a.Action, a.OldValues })
            .ToListAsync(cancellationToken);

        var result = new Dictionary<Guid, RoomCapacity>();
        var current = rooms.ToDictionary(r => (r.PropertyId, r.Id));
        var history = changes.ToLookup(a => (a.PropertyId, Id: a.EntityId));
        foreach (var key in current.Keys.Union(history.Select(g => g.Key)))
        {
            cancellationToken.ThrowIfCancellationRequested();
            var room = current.GetValueOrDefault(key);
            var active = room?.IsActive == true;
            var type = room?.RoomTypeId;
            bool Counted() => active && (!roomTypeId.HasValue || type == roomTypeId);

            var capacity = result.GetValueOrDefault(key.PropertyId);
            var currentCount = Counted() ? 1 : 0;
            var nights = 0;
            var end = to.DayNumber + 1;
            foreach (var change in history[key])
            {
                var day = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(change.CreatedAtUtc, zone)).DayNumber;
                if (day < end)
                {
                    if (Counted()) nights += end - day;
                    end = day;
                }

                if (change.Action == AuditActions.Create)
                {
                    active = false;
                    break;
                }

                if (change.OldValues is null) continue;
                using var json = JsonDocument.Parse(change.OldValues);
                var previous = json.RootElement;
                if (previous.ValueKind != JsonValueKind.Object) continue;
                if (previous.TryGetProperty(nameof(Room.IsActive), out var state) &&
                    state.ValueKind is JsonValueKind.True or JsonValueKind.False)
                {
                    active = state.GetBoolean();
                }
                else if (change.Action == AuditActions.Delete)
                {
                    // Prior to activity auditing, rooms were created active by default.
                    active = true;
                }

                // PMS attributes bookings to the current classification. Keep its
                // denominator in that same scope, using the last type for deleted rooms.
                if (change.Action == AuditActions.Delete &&
                    previous.TryGetProperty(nameof(Room.RoomTypeId), out var oldType) &&
                    oldType.ValueKind == JsonValueKind.String && oldType.TryGetGuid(out var previousType))
                {
                    type = previousType;
                }
            }

            if (Counted()) nights += end - from.DayNumber;
            result[key.PropertyId] = new RoomCapacity(
                capacity.ActiveRooms + currentCount,
                capacity.AvailableNights + nights);
        }

        return result;
    }
}
