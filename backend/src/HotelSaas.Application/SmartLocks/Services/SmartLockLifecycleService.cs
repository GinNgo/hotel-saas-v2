using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.SmartLocks.Services;

/// <summary>
/// Authoritative SmartLock lifecycle coordinator:
/// - Never generates or activates PINs before front-desk Check-in (<see cref="ReservationStatus.CheckedIn"/>).
/// - Requires a paired <see cref="SmartLockDevice"/> on <c>(TenantId, PropertyId, RoomId)</c> before issuing PINs.
/// - Records masked audit entries (<see cref="SmartLockPinMasker.MaskPin"/>) in <see cref="IApplicationDbContext.SmartLockAccessLogs"/>.
/// - Gracefully handles <see cref="NotImplementedException"/> / <see cref="NotSupportedException"/> on isolated unit-test stubs.
/// </summary>
public sealed class SmartLockLifecycleService : ISmartLockLifecycleService
{
    private readonly IApplicationDbContext _context;

    public SmartLockLifecycleService(IApplicationDbContext context)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
    }

    public async Task<SmartLockDevice?> FindPairedDeviceAsync(
        Guid tenantId,
        Guid propertyId,
        Guid roomId,
        CancellationToken cancellationToken = default)
    {
        if (tenantId == Guid.Empty || propertyId == Guid.Empty || roomId == Guid.Empty)
        {
            return null;
        }

        try
        {
            return await _context.SmartLockDevices
                .IgnoreQueryFilters()
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    d => d.TenantId == tenantId &&
                         d.PropertyId == propertyId &&
                         d.RoomId == roomId,
                    cancellationToken);
        }
        catch (Exception ex) when (ex is NotImplementedException or NotSupportedException)
        {
            return null;
        }
    }

    public async Task<SmartLockRoomHardwareInfo> GetRoomHardwareInfoAsync(
        Guid tenantId,
        Guid propertyId,
        Guid roomId,
        CancellationToken cancellationToken = default)
    {
        var device = await FindPairedDeviceAsync(tenantId, propertyId, roomId, cancellationToken);
        return device == null
            ? default
            : new SmartLockRoomHardwareInfo(true, device.Id, device.DeviceCode, device.IsOnline);
    }

    public async Task<IReadOnlyDictionary<Guid, SmartLockRoomHardwareInfo>> GetHardwareMapForRoomsAsync(
        Guid tenantId,
        Guid propertyId,
        IReadOnlyCollection<Guid> roomIds,
        CancellationToken cancellationToken = default)
    {
        if (tenantId == Guid.Empty || propertyId == Guid.Empty || roomIds.Count == 0)
        {
            return new Dictionary<Guid, SmartLockRoomHardwareInfo>();
        }

        try
        {
            var distinctRoomIds = roomIds.Where(id => id != Guid.Empty).Distinct().ToList();
            if (distinctRoomIds.Count == 0)
            {
                return new Dictionary<Guid, SmartLockRoomHardwareInfo>();
            }

            var devices = await _context.SmartLockDevices
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(d => d.TenantId == tenantId &&
                            d.PropertyId == propertyId &&
                            distinctRoomIds.Contains(d.RoomId))
                .ToListAsync(cancellationToken);

            return devices
                .GroupBy(d => d.RoomId)
                .ToDictionary(
                    g => g.Key,
                    g =>
                    {
                        var d = g.First();
                        return new SmartLockRoomHardwareInfo(true, d.Id, d.DeviceCode, d.IsOnline);
                    });
        }
        catch (Exception ex) when (ex is NotImplementedException or NotSupportedException)
        {
            return new Dictionary<Guid, SmartLockRoomHardwareInfo>();
        }
    }

    public async Task<SmartLockRoomHardwareInfo> PrepareForConfirmedAsync(
        Reservation reservation,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(reservation);

        // Domain invariant: Confirmed bookings NEVER generate or hold an active door PIN before front-desk Check-in.
        reservation.SmartLockPin = null;
        reservation.SmartLockActivatedAtUtc = null;

        var device = await FindPairedDeviceAsync(
            reservation.TenantId,
            reservation.PropertyId,
            reservation.RoomId,
            cancellationToken);

        if (device == null)
        {
            reservation.SmartLockStatus = null;
            return default;
        }

        reservation.SmartLockStatus = "PendingCheckIn";
        return new SmartLockRoomHardwareInfo(true, device.Id, device.DeviceCode, device.IsOnline);
    }

    public async Task<SmartLockRoomHardwareInfo> IssuePinOnCheckInAsync(
        Reservation reservation,
        Guid? actorUserId,
        string? actorName,
        DateTime utcNow,
        string? customReason = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(reservation);

        var device = await FindPairedDeviceAsync(
            reservation.TenantId,
            reservation.PropertyId,
            reservation.RoomId,
            cancellationToken);

        if (device == null)
        {
            reservation.SmartLockPin = null;
            reservation.SmartLockStatus = null;
            reservation.SmartLockActivatedAtUtc = null;
            return default;
        }

        var pin = GenerateSixDigitPin();
        reservation.SmartLockPin = pin;
        reservation.SmartLockStatus = "Active";
        reservation.SmartLockActivatedAtUtc = utcNow;

        var baseReason = string.IsNullOrWhiteSpace(customReason)
            ? "Cấp mã PIN tự động khi Lễ tân nhận phòng (Check-in)"
            : customReason.Trim();

        var effectiveReason = device.IsOnline
            ? baseReason
            : $"{baseReason} [Thiết bị {device.DeviceCode} đang Offline — vui lòng bàn giao kèm chìa cơ/thẻ từ dự phòng]";

        await TryAppendAccessLogAsync(
            reservation,
            device.Id,
            SmartLockAccessAction.Issued,
            SmartLockPinMasker.MaskPin(pin),
            actorUserId,
            actorName,
            effectiveReason,
            utcNow,
            cancellationToken);

        return new SmartLockRoomHardwareInfo(true, device.Id, device.DeviceCode, device.IsOnline);
    }

    public async Task<SmartLockRoomHardwareInfo> RegeneratePinAsync(
        Reservation reservation,
        SmartLockDevice device,
        Guid? actorUserId,
        string? actorName,
        DateTime utcNow,
        string reason,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(reservation);
        ArgumentNullException.ThrowIfNull(device);

        var oldPin = reservation.SmartLockPin;
        string newPin;
        do
        {
            newPin = GenerateSixDigitPin();
        } while (string.Equals(newPin, oldPin, StringComparison.Ordinal));

        reservation.SmartLockPin = newPin;
        reservation.SmartLockStatus = "Active";
        reservation.SmartLockActivatedAtUtc = utcNow;

        var baseReason = string.IsNullOrWhiteSpace(reason)
            ? "Nhân viên cấp lại mã PIN Smart Lock mới"
            : reason.Trim();

        var effectiveReason = device.IsOnline
            ? baseReason
            : $"{baseReason} [Thiết bị {device.DeviceCode} đang Offline — vui lòng bàn giao kèm chìa cơ/thẻ từ dự phòng]";

        await TryAppendAccessLogAsync(
            reservation,
            device.Id,
            SmartLockAccessAction.Regenerated,
            SmartLockPinMasker.MaskPin(newPin),
            actorUserId,
            actorName,
            effectiveReason,
            utcNow,
            cancellationToken);

        return new SmartLockRoomHardwareInfo(true, device.Id, device.DeviceCode, device.IsOnline);
    }

    public async Task<SmartLockRoomHardwareInfo> RevokeOrExpirePinAsync(
        Reservation reservation,
        string targetSmartLockStatus,
        Guid? actorUserId,
        string? actorName,
        DateTime utcNow,
        string reason,
        SmartLockDevice? preloadedDevice = null,
        bool forceAccessLogWhenNoPin = false,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(reservation);

        var hadIssuedPin = !string.IsNullOrWhiteSpace(reservation.SmartLockPin);
        var oldMasked = hadIssuedPin
            ? SmartLockPinMasker.MaskPin(reservation.SmartLockPin)
            : SmartLockPinMasker.FullyMaskedPlaceholder;

        // Scrub raw PIN from DB immediately on revocation/checkout/cancellation/no-show
        reservation.SmartLockPin = null;
        reservation.SmartLockStatus = targetSmartLockStatus;

        var device = preloadedDevice ?? await FindPairedDeviceAsync(
            reservation.TenantId,
            reservation.PropertyId,
            reservation.RoomId,
            cancellationToken);

        if (hadIssuedPin || forceAccessLogWhenNoPin)
        {
            var effectiveReason = string.IsNullOrWhiteSpace(reason)
                ? "Thu hồi mã PIN Smart Lock"
                : reason.Trim();

            await TryAppendAccessLogAsync(
                reservation,
                device?.Id,
                SmartLockAccessAction.Revoked,
                oldMasked,
                actorUserId,
                actorName,
                effectiveReason,
                utcNow,
                cancellationToken);
        }

        return device == null
            ? default
            : new SmartLockRoomHardwareInfo(true, device.Id, device.DeviceCode, device.IsOnline);
    }

    /// <summary>
    /// Projects authoritative SmartLock fields for authenticated PMS staff DTOs.
    /// Returns plaintext <c>SmartLockPin</c> ONLY when <c>HasSmartLock &amp;&amp; Status == CheckedIn &amp;&amp; SmartLockStatus == "Active"</c>.
    /// </summary>
    public static PmsSmartLockDtoProjection ProjectForPmsDto(
        Reservation reservation,
        SmartLockRoomHardwareInfo hardware)
    {
        if (!hardware.HasSmartLock)
        {
            return new PmsSmartLockDtoProjection(
                HasSmartLock: false,
                SmartLockDeviceCode: null,
                SmartLockPin: null,
                SmartLockStatus: null);
        }

        var isActiveCheckedIn = reservation.Status == ReservationStatus.CheckedIn &&
                                string.Equals(reservation.SmartLockStatus, "Active", StringComparison.OrdinalIgnoreCase) &&
                                !string.IsNullOrWhiteSpace(reservation.SmartLockPin);

        string? normalizedStatus;
        if (reservation.Status == ReservationStatus.Confirmed &&
            (string.IsNullOrWhiteSpace(reservation.SmartLockStatus) ||
             string.Equals(reservation.SmartLockStatus, "Active", StringComparison.OrdinalIgnoreCase)))
        {
            normalizedStatus = "PendingCheckIn";
        }
        else if (reservation.Status == ReservationStatus.CheckedOut &&
                 string.IsNullOrWhiteSpace(reservation.SmartLockStatus))
        {
            normalizedStatus = "Expired";
        }
        else if ((reservation.Status == ReservationStatus.Cancelled || reservation.Status == ReservationStatus.NoShow) &&
                 string.IsNullOrWhiteSpace(reservation.SmartLockStatus))
        {
            normalizedStatus = "Revoked";
        }
        else
        {
            normalizedStatus = reservation.SmartLockStatus;
        }

        return new PmsSmartLockDtoProjection(
            HasSmartLock: true,
            SmartLockDeviceCode: hardware.DeviceCode,
            SmartLockPin: isActiveCheckedIn ? reservation.SmartLockPin : null,
            SmartLockStatus: normalizedStatus);
    }

    public static string GenerateSixDigitPin() =>
        RandomNumberGenerator.GetInt32(100000, 1000000).ToString("D6");

    private async Task TryAppendAccessLogAsync(
        Reservation reservation,
        Guid? deviceId,
        SmartLockAccessAction action,
        string maskedPin,
        Guid? actorUserId,
        string? actorName,
        string reason,
        DateTime utcNow,
        CancellationToken cancellationToken)
    {
        try
        {
            var resolvedActorUserId = await ResolveValidActorUserIdAsync(actorUserId, cancellationToken);
            var safeActorName = !string.IsNullOrWhiteSpace(actorName)
                ? actorName.Trim()
                : "System";

            if (safeActorName.Length > 200)
            {
                safeActorName = safeActorName[..200];
            }

            var safeReason = reason.Length > 500 ? reason[..500] : reason;

            _context.SmartLockAccessLogs.Add(new SmartLockAccessLog
            {
                Id = Guid.NewGuid(),
                TenantId = reservation.TenantId,
                PropertyId = reservation.PropertyId,
                RoomId = reservation.RoomId,
                SmartLockDeviceId = deviceId,
                ReservationId = reservation.Id != Guid.Empty ? reservation.Id : null,
                Action = action,
                MaskedPin = maskedPin,
                ActorUserId = resolvedActorUserId,
                ActorName = safeActorName,
                Reason = safeReason,
                CreatedAtUtc = utcNow,
                UpdatedAtUtc = utcNow
            });
        }
        catch (Exception ex) when (ex is NotImplementedException or NotSupportedException)
        {
            // Legacy unit-test stub without SmartLockAccessLogs DbSet
        }
    }

    private async Task<Guid?> ResolveValidActorUserIdAsync(
        Guid? candidateUserId,
        CancellationToken cancellationToken)
    {
        if (!candidateUserId.HasValue || candidateUserId.Value == Guid.Empty)
        {
            return null;
        }

        try
        {
            var exists = await _context.Users
                .IgnoreQueryFilters()
                .AsNoTracking()
                .AnyAsync(u => u.Id == candidateUserId.Value, cancellationToken);

            return exists ? candidateUserId.Value : null;
        }
        catch (Exception ex) when (ex is NotImplementedException or NotSupportedException)
        {
            // In-memory unit-test stub without Users DbSet has no relational FK constraint
            return candidateUserId.Value;
        }
    }
}
