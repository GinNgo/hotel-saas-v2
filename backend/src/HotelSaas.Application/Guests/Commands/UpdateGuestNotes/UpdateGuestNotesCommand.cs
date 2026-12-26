using System.Text.Json;
using System.Text.Json.Nodes;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Guests.Commands.UpdateGuestNotes;

public sealed record UpdateGuestNotesCommand : IRequest<bool>
{
    public string PhoneNumber { get; init; } = string.Empty;
    public string? GuestKey { get; init; }
    public string? FullName { get; init; }
    public string? Email { get; init; }
    public string? IdType { get; init; }
    public string? IdNumber { get; init; }
    public string? Nationality { get; init; }
    public DateOnly? DateOfBirth { get; init; }
    public string? Notes { get; init; }
    public bool? IsVip { get; init; }
    public bool? IsBlacklisted { get; init; }
}

public sealed class UpdateGuestNotesCommandHandler : IRequestHandler<UpdateGuestNotesCommand, bool>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentTenantService _currentTenantService;

    public UpdateGuestNotesCommandHandler(
        IApplicationDbContext context,
        ICurrentTenantService currentTenantService)
    {
        _context = context;
        _currentTenantService = currentTenantService;
    }

    public async Task<bool> Handle(
        UpdateGuestNotesCommand request,
        CancellationToken cancellationToken)
    {
        var tenantId = _currentTenantService.TenantId;
        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Không xác định được tổ chức lưu trú (Tenant).");
        }

        if (string.IsNullOrWhiteSpace(request.PhoneNumber) && string.IsNullOrWhiteSpace(request.GuestKey))
        {
            return false;
        }

        var phone = request.PhoneNumber?.Trim() ?? string.Empty;
        var trimmedNotes = string.IsNullOrWhiteSpace(request.Notes) ? null : Common.IdentityNoteRedactor.Redact(request.Notes.Trim());

        var recentBookings = await GuestIdentity.ForGuest(_context.Reservations
            .Include(r => r.Property)
            .Where(r => r.TenantId == tenantId.Value), request.GuestKey, phone)
            .OrderByDescending(r => r.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        if (recentBookings.Count == 0)
        {
            return false;
        }

        foreach (var b in recentBookings)
        {
            JsonObject document;
            if (b.Notes?.TrimStart().StartsWith('{') == true)
            {
                try
                {
                    document = JsonNode.Parse(b.Notes) as JsonObject
                        ?? throw new JsonException();
                }
                catch (JsonException)
                {
                    throw new ConflictException("ERR_INVALID_SNAPSHOT", "Dữ liệu đặt phòng không hợp lệ; không thể cập nhật hồ sơ.");
                }
            }
            else
            {
                // Convert legacy notes without changing the effective stay interval.
                var property = b.Property ?? throw new ConflictException("ERR_PROPERTY_REQUIRED", "Thiếu dữ liệu chi nhánh của đặt phòng.");
                var interval = ReservationTimeHelper.GetEffectiveStayUtcInterval(b, property);
                document = JsonSerializer.SerializeToNode(new ReservationSnapshot
                {
                    RentalType = RentalType.Overnight,
                    StartAtUtc = interval.StartAtUtc,
                    EndAtUtc = interval.EndAtUtc,
                    BufferMinutes = property.BufferMinutes,
                    TotalAmount = b.TotalAmount
                })!.AsObject();
            }

            // Retain unknown snapshot fields as well as tokens, pricing and hold metadata.
            SetField(document, nameof(ReservationSnapshot.CustomerNotes), JsonValue.Create(trimmedNotes));
            SetField(document, nameof(ReservationSnapshot.IsVip), JsonValue.Create(request.IsVip));
            if (request.IsBlacklisted.HasValue)
            {
                SetField(document, nameof(ReservationSnapshot.IsBlacklisted), JsonValue.Create(request.IsBlacklisted.Value));
            }
            b.Notes = document.ToJsonString();
        }

        // Upsert persisted GuestProfile DB row (graceful fallback if DbSet unavailable in legacy mocks)
        await TryUpsertGuestProfileAsync(tenantId.Value, request, recentBookings, trimmedNotes, cancellationToken);

        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task TryUpsertGuestProfileAsync(
        Guid tenantId,
        UpdateGuestNotesCommand request,
        List<Reservation> recentBookings,
        string? trimmedNotes,
        CancellationToken cancellationToken)
    {
        try
        {
            var latest = recentBookings[0];
            var normalizedPhone = GuestProfileValidationRules.NormalizePhone(
                !string.IsNullOrWhiteSpace(request.PhoneNumber) ? request.PhoneNumber : latest.GuestPhone);
            var normalizedEmail = GuestProfileValidationRules.NormalizeEmail(
                !string.IsNullOrWhiteSpace(request.Email) ? request.Email : latest.GuestEmail);

            GuestProfile? profile = null;
            if (!string.IsNullOrWhiteSpace(normalizedPhone))
            {
                profile = await _context.GuestProfiles
                    .FirstOrDefaultAsync(gp => gp.TenantId == tenantId && gp.NormalizedPhone == normalizedPhone, cancellationToken);
            }
            if (profile is null && !string.IsNullOrWhiteSpace(normalizedEmail))
            {
                profile = await _context.GuestProfiles
                    .FirstOrDefaultAsync(gp => gp.TenantId == tenantId && gp.NormalizedEmail == normalizedEmail, cancellationToken);
            }

            var completedStays = recentBookings.Count(r => r.Status == ReservationStatus.CheckedOut);
            var totalSpent = recentBookings
                .Where(r => r.Status == ReservationStatus.CheckedOut || r.Status == ReservationStatus.CheckedIn || r.Status == ReservationStatus.Confirmed)
                .Sum(r => r.TotalAmount);
            var autoVip = totalSpent >= 5_000_000m || completedStays >= 3;
            var utcNow = DateTime.UtcNow;

            if (profile is null)
            {
                profile = new GuestProfile
                {
                    TenantId = tenantId,
                    FullName = !string.IsNullOrWhiteSpace(request.FullName) ? request.FullName.Trim() : latest.GuestName,
                    NormalizedPhone = normalizedPhone,
                    NormalizedEmail = normalizedEmail,
                    IdType = string.IsNullOrWhiteSpace(request.IdType) ? null : request.IdType.Trim(),
                    IdNumber = GuestProfileValidationRules.NormalizeIdNumber(request.IdNumber),
                    Nationality = string.IsNullOrWhiteSpace(request.Nationality) ? null : request.Nationality.Trim(),
                    DateOfBirth = request.DateOfBirth,
                    IsVip = request.IsVip ?? autoVip,
                    IsBlacklisted = request.IsBlacklisted ?? false,
                    Notes = trimmedNotes,
                    TotalStays = completedStays,
                    TotalSpentVnd = totalSpent,
                    LastStayAtUtc = latest.CreatedAtUtc,
                    CreatedAtUtc = utcNow,
                    UpdatedAtUtc = utcNow
                };
                _context.GuestProfiles.Add(profile);
            }
            else
            {
                if (!string.IsNullOrWhiteSpace(request.FullName))
                {
                    profile.FullName = request.FullName.Trim();
                }
                if (normalizedPhone is not null)
                {
                    profile.NormalizedPhone = normalizedPhone;
                }
                if (normalizedEmail is not null)
                {
                    profile.NormalizedEmail = normalizedEmail;
                }
                if (request.IdType is not null)
                {
                    profile.IdType = string.IsNullOrWhiteSpace(request.IdType) ? null : request.IdType.Trim();
                }
                if (request.IdNumber is not null)
                {
                    profile.IdNumber = GuestProfileValidationRules.NormalizeIdNumber(request.IdNumber);
                }
                if (request.Nationality is not null)
                {
                    profile.Nationality = string.IsNullOrWhiteSpace(request.Nationality) ? null : request.Nationality.Trim();
                }
                if (request.DateOfBirth.HasValue)
                {
                    profile.DateOfBirth = request.DateOfBirth;
                }
                profile.IsVip = request.IsVip ?? autoVip;
                if (request.IsBlacklisted.HasValue)
                {
                    profile.IsBlacklisted = request.IsBlacklisted.Value;
                }
                profile.Notes = trimmedNotes;
                profile.TotalStays = Math.Max(profile.TotalStays, completedStays);
                profile.TotalSpentVnd = Math.Max(profile.TotalSpentVnd, totalSpent);
                profile.LastStayAtUtc = latest.CreatedAtUtc;
                profile.UpdatedAtUtc = utcNow;
            }
        }
        catch (Exception ex) when (ex is NotImplementedException or NotSupportedException)
        {
            // Legacy test proxy without GuestProfiles DbSet — snapshot persistence above already succeeded.
        }
    }

    private static void SetField(JsonObject document, string name, JsonNode? value)
    {
        foreach (var key in document.Select(x => x.Key).Where(x => string.Equals(x, name, StringComparison.OrdinalIgnoreCase)).ToArray())
        {
            document.Remove(key);
        }
        document[name] = value;
    }
}
