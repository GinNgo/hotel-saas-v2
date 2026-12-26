using System;
using System.Collections.Generic;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Domain.Enums;

namespace HotelSaas.Application.Reservations.DTOs;

/// <summary>
/// Immutable booking pricing and operational policy snapshot preserved when the reservation is created.
/// Guarantees that future rate modifications, surcharge changes, or policy adjustments never alter historical booking records.
/// </summary>
public sealed class ReservationSnapshot
{
    public RentalType RentalType { get; set; }
    public DateTime StartAtUtc { get; set; }
    public DateTime EndAtUtc { get; set; }
    public int BufferMinutes { get; set; }
    public Guid RoomTypeId { get; set; }
    public string RoomTypeName { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public string? PromoCode { get; set; }
    public decimal PromoDiscountAmount { get; set; }
    public BookedPromotion? PromoTerms { get; set; }
    public string Currency { get; set; } = "VND";
    public IReadOnlyList<QuoteBreakdownItemDto> Breakdown { get; set; } = Array.Empty<QuoteBreakdownItemDto>();
    // Cost belongs only to the internal snapshot. The guest-facing line DTO never carries it.
    public Dictionary<int, decimal> ServiceUnitCosts { get; set; } = new();
    public HashSet<Guid> StockDebitedLines { get; set; } = new();
    public Dictionary<Guid, ServiceAdjustment> ServiceAdjustments { get; set; } = new();
    public AppliedPoliciesDto AppliedPolicies { get; set; } = null!;
    public string? CustomerNotes { get; set; }
    public string? CheckInNotes { get; set; }
    public bool? IsVip { get; set; }
    public bool IsBlacklisted { get; set; }
    public string? IdempotencyKey { get; set; }
    public DateTime? HoldExpiresAtUtc { get; set; }
    public string? LookupToken { get; set; }
    public decimal? DepositRequired { get; set; }
    public bool IsOnlineHold { get; set; }
    public int HoldExtensionCount { get; set; }
    public DateTime? HoldExtendedAtUtc { get; set; }
    public DateTime? TokenExpiresAtUtc { get; set; }
    public bool IsTokenRevoked { get; set; }
    public bool IsPhoneVerified { get; set; }
    public DateTime? PhoneVerifiedAtUtc { get; set; }
    public DateTime? HoldExpiredNotifiedAtUtc { get; set; }
    public string? HoldExpiredEventId { get; set; }
    public DateTime? HoldExpiredClaimedAtUtc { get; set; }
    public string? HoldExpiredClaimOwner { get; set; }
    public DateTime? HoldExpiredDispatchLeaseUntilUtc { get; set; }
    public int HoldExpiredDispatchAttemptCount { get; set; }
    public DateTime? HoldExpiredLastAttemptAtUtc { get; set; }
    public string? HoldExpiredLastError { get; set; }
    public DateTime? HoldExpiredDeadLetteredAtUtc { get; set; }
    public PaymentMethodPreference PaymentMethodPreference { get; set; } = PaymentMethodPreference.VNPay;
    public bool PreferFullPayment { get; set; }
}

public sealed record ServiceAdjustment(Guid UserId, DateTime AtUtc, string Reason, decimal OriginalAmount);

/// <summary>Terms accepted at booking, independent of later campaign edits or closing sales.</summary>
public sealed record BookedPromotion(
    Guid Id,
    string Code,
    string Name,
    PromotionType Type,
    decimal Value,
    int MinNights,
    DateTime EndsAtUtc,
    DateOnly? StayStartsOn,
    DateOnly? StayEndsOn);
