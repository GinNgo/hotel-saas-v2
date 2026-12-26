using System;
using System.Collections.Generic;
using System.Text.Json;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Application.SmartLocks.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Reservations.DTOs;

/// <summary>
/// Helper for serializing and deserializing the immutable reservation snapshot stored in Reservation.Notes.
/// Provides safe fallback when notes contain legacy freeform text.
/// </summary>
public static class ReservationSnapshotHelper
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        WriteIndented = false
    };

    /// <summary>Sum recognized non-room lines once, using the net amount after adjustments.</summary>
    public static decimal NonRoomCharges(ReservationSnapshot? snapshot) =>
        snapshot?.Breakdown?.Where(line => line?.Category?.Trim().ToUpperInvariant() is
            "SERVICE" or "MINIBAR" or "FOODBEVERAGE" or "LAUNDRY" or "RESTAURANT" or
            "SERVICECHARGE" or "EXTRABED" or "INCIDENTAL" or "OTHER" or "SURCHARGE")
            .Sum(line => line.Amount) ?? 0m;

    public static string Serialize(ReservationSnapshot snapshot)
    {
        return JsonSerializer.Serialize(snapshot, JsonOptions);
    }

    public static ReservationSnapshot? TryDeserialize(string? notes)
    {
        if (string.IsNullOrWhiteSpace(notes))
            return null;

        var trimmed = notes.Trim();
        if (!trimmed.StartsWith('{') || !trimmed.EndsWith('}'))
            return null;

        try
        {
            var snapshot = JsonSerializer.Deserialize<ReservationSnapshot>(trimmed, JsonOptions);
            // System.Text.Json converts explicit offsets (+00:00 included) to the host's
            // local time. All subsequent deadline comparisons are against UTC.
            if (snapshot?.HoldExpiresAtUtc is DateTime expiry)
                snapshot.HoldExpiresAtUtc = expiry.Kind == DateTimeKind.Local
                    ? expiry.ToUniversalTime()
                    : DateTime.SpecifyKind(expiry, DateTimeKind.Utc);
            return snapshot;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    public static string? CleanCustomerNotes(string? notes, ReservationSnapshot? snapshot)
    {
        var rawNotes = snapshot?.CustomerNotes ?? notes;
        if (string.IsNullOrWhiteSpace(rawNotes))
            return null;

        var trimmed = rawNotes.Trim();
        if ((trimmed.StartsWith('{') && trimmed.EndsWith('}')) ||
            trimmed.Contains("15-min hold", StringComparison.OrdinalIgnoreCase) ||
            trimmed.Contains("Guest online reservation", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        return HotelSaas.Application.Common.IdentityNoteRedactor.Redact(trimmed);
    }

    public static ReservationDetailDto MapToDetailDto(
        Reservation r,
        Property property,
        SmartLockRoomHardwareInfo hardware = default)
    {
        var snapshot = TryDeserialize(r.Notes);
        var (startUtc, endUtc) = ReservationTimeHelper.GetEffectiveStayUtcInterval(r, property);
        var rentalType = snapshot?.RentalType ?? RentalType.Overnight;
        var smartLock = SmartLockLifecycleService.ProjectForPmsDto(r, hardware);

        var breakdown = snapshot?.Breakdown ?? new List<QuoteBreakdownItemDto>
        {
            new()
            {
                Description = "Tiền phòng",
                UnitPrice = r.TotalAmount,
                Quantity = 1,
                Amount = r.TotalAmount
            }
        };

        var policies = snapshot?.AppliedPolicies ?? new AppliedPoliciesDto
        {
            MaxHourlyHours = 12,
            BufferMinutes = Math.Max(30, property.BufferMinutes),
            CheckInTime = property.CheckInTime != default ? property.CheckInTime : new TimeOnly(12, 0),
            CheckOutTime = property.CheckOutTime != default ? property.CheckOutTime : new TimeOnly(12, 0)
        };

        return new ReservationDetailDto
        {
            Id = r.Id,
            TenantId = r.TenantId,
            PropertyId = r.PropertyId,
            RoomId = r.RoomId,
            RoomNumber = r.Room?.RoomNumber ?? string.Empty,
            RoomTypeId = r.Room?.RoomTypeId ?? Guid.Empty,
            RoomTypeName = r.Room?.RoomType?.Name ?? snapshot?.RoomTypeName ?? string.Empty,
            RentalType = rentalType,
            StartAtUtc = startUtc,
            EndAtUtc = endUtc,
            CheckInDate = r.CheckInDate,
            CheckOutDate = r.CheckOutDate,
            GuestName = r.GuestName,
            IsBlacklisted = snapshot?.IsBlacklisted ?? false,
            CheckInNotes = snapshot?.CheckInNotes,
            GuestEmail = r.GuestEmail,
            GuestPhone = r.GuestPhone,
            NumberOfGuests = r.NumberOfGuests,
            TotalAmount = r.TotalAmount,
            Currency = snapshot?.Currency ?? "VND",
            Status = r.Status,
            ConfirmationCode = r.ConfirmationCode,
            Notes = CleanCustomerNotes(r.Notes, snapshot),
            HasSmartLock = smartLock.HasSmartLock,
            SmartLockDeviceCode = smartLock.SmartLockDeviceCode,
            SmartLockPin = smartLock.SmartLockPin,
            SmartLockStatus = smartLock.SmartLockStatus,
            HoldExpiresAtUtc = snapshot?.IsOnlineHold == true ? snapshot.HoldExpiresAtUtc : null,
            HoldExtensionCount = snapshot?.HoldExtensionCount ?? 0,
            HoldEvaluatedAtUtc = r.Status == ReservationStatus.PendingPayment && snapshot?.IsOnlineHold == true ? DateTime.UtcNow : null,
            CreatedAtUtc = r.CreatedAtUtc,
            Breakdown = breakdown,
            AppliedPolicies = policies,
            CancelledAtUtc = r.CancelledAtUtc,
            CancellationReason = r.CancellationReason
        };
    }
}
