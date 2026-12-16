using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Domain.Entities;

namespace HotelSaas.Application.SmartLocks.Services;

/// <summary>
/// Lightweight hardware pairing snapshot for a room within a tenant/property scope.
/// </summary>
public readonly record struct SmartLockRoomHardwareInfo(
    bool HasSmartLock,
    Guid? DeviceId = null,
    string? DeviceCode = null,
    bool IsOnline = false);

/// <summary>
/// Computed SmartLock fields projected onto authenticated PMS reservation DTOs.
/// </summary>
public readonly record struct PmsSmartLockDtoProjection(
    bool HasSmartLock,
    string? SmartLockDeviceCode,
    string? SmartLockPin,
    string? SmartLockStatus);

/// <summary>
/// Centralized SmartLock PIN lifecycle service enforcing hardware verification,
/// front-desk CheckedIn-only issuance, CSPRNG 6-digit PIN generation, and masked audit trails.
/// </summary>
public interface ISmartLockLifecycleService
{
    Task<SmartLockDevice?> FindPairedDeviceAsync(
        Guid tenantId,
        Guid propertyId,
        Guid roomId,
        CancellationToken cancellationToken = default);

    Task<SmartLockRoomHardwareInfo> GetRoomHardwareInfoAsync(
        Guid tenantId,
        Guid propertyId,
        Guid roomId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyDictionary<Guid, SmartLockRoomHardwareInfo>> GetHardwareMapForRoomsAsync(
        Guid tenantId,
        Guid propertyId,
        IReadOnlyCollection<Guid> roomIds,
        CancellationToken cancellationToken = default);

    Task<SmartLockRoomHardwareInfo> PrepareForConfirmedAsync(
        Reservation reservation,
        CancellationToken cancellationToken = default);

    Task<SmartLockRoomHardwareInfo> IssuePinOnCheckInAsync(
        Reservation reservation,
        Guid? actorUserId,
        string? actorName,
        DateTime utcNow,
        string? customReason = null,
        CancellationToken cancellationToken = default);

    Task<SmartLockRoomHardwareInfo> RegeneratePinAsync(
        Reservation reservation,
        SmartLockDevice device,
        Guid? actorUserId,
        string? actorName,
        DateTime utcNow,
        string reason,
        CancellationToken cancellationToken = default);

    Task<SmartLockRoomHardwareInfo> RevokeOrExpirePinAsync(
        Reservation reservation,
        string targetSmartLockStatus,
        Guid? actorUserId,
        string? actorName,
        DateTime utcNow,
        string reason,
        SmartLockDevice? preloadedDevice = null,
        bool forceAccessLogWhenNoPin = false,
        CancellationToken cancellationToken = default);
}
