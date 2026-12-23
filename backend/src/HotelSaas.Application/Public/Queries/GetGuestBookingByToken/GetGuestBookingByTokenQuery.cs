using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Public.Services;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Public.Queries.GetGuestBookingByToken;

public sealed record GetGuestBookingByTokenQuery(string LookupToken) : IRequest<GuestBookingDetailDto>;

public sealed class GetGuestBookingByTokenQueryHandler : IRequestHandler<GetGuestBookingByTokenQuery, GuestBookingDetailDto>
{
    private readonly IApplicationDbContext _context;
    private readonly INotificationDispatcher? _notificationDispatcher;

    public GetGuestBookingByTokenQueryHandler(
        IApplicationDbContext context,
        INotificationDispatcher? notificationDispatcher = null)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _notificationDispatcher = notificationDispatcher;
    }

    public async Task<GuestBookingDetailDto> Handle(GetGuestBookingByTokenQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.LookupToken))
            throw new BadRequestException("ERR_INVALID_TOKEN", "Mã tra cứu không hợp lệ.");

        var token = request.LookupToken.Trim();
        var upperToken = token.ToUpperInvariant();

        var reservation = await _context.Reservations
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(r =>
                (r.ConfirmationCode != null && r.ConfirmationCode.ToUpper() == upperToken) ||
                (r.Notes != null && r.Notes.Contains(token)))
            .OrderByDescending(r => r.ConfirmationCode != null && r.ConfirmationCode.ToUpper() == upperToken)
            .FirstOrDefaultAsync(cancellationToken);

        if (reservation == null)
            throw new NotFoundException("Không tìm thấy thông tin đặt phòng với mã tra cứu này.");

        var snapshot = ReservationSnapshotHelper.TryDeserialize(reservation.Notes);
        bool hasLookupToken = snapshot != null && !string.IsNullOrWhiteSpace(snapshot.LookupToken);
        bool isTokenMatch = hasLookupToken && string.Equals(snapshot!.LookupToken, token, StringComparison.OrdinalIgnoreCase);
        bool isCodeMatch = !string.IsNullOrWhiteSpace(reservation.ConfirmationCode) &&
                           string.Equals(reservation.ConfirmationCode, token, StringComparison.OrdinalIgnoreCase);

        if (!isTokenMatch && !isCodeMatch)
            throw new NotFoundException("Không tìm thấy thông tin đặt phòng với mã tra cứu này.");

        // Decision D21: Fail-closed if token is revoked, or if an online lookup token has missing/expired TTL.
        if (snapshot is { IsTokenRevoked: true })
            throw new NotFoundException("Mã tra cứu đã bị thu hồi hoặc không còn hiệu lực.");

        if (hasLookupToken || isTokenMatch)
        {
            if (snapshot == null || !snapshot.TokenExpiresAtUtc.HasValue || snapshot.TokenExpiresAtUtc.Value <= DateTime.UtcNow)
                throw new NotFoundException("Mã tra cứu đặt phòng đã hết hạn hoặc không có thời hạn hợp lệ.");
        }
        else if (snapshot is { TokenExpiresAtUtc: not null } && snapshot.TokenExpiresAtUtc.Value <= DateTime.UtcNow)
        {
            throw new NotFoundException("Mã tra cứu đặt phòng đã hết hạn hoặc không có thời hạn hợp lệ.");
        }

        var property = await _context.Properties
            .IgnoreQueryFilters()
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == reservation.PropertyId, cancellationToken);

        string roomTypeName = snapshot?.RoomTypeName ?? string.Empty;
        if (string.IsNullOrWhiteSpace(roomTypeName))
        {
            if (snapshot != null && snapshot.RoomTypeId != Guid.Empty)
            {
                var roomType = await _context.RoomTypes
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .FirstOrDefaultAsync(rt => rt.Id == snapshot.RoomTypeId, cancellationToken);
                roomTypeName = roomType?.Name ?? "Tiêu chuẩn";
            }
            else if (reservation.RoomId != Guid.Empty)
            {
                var roomWithType = await _context.Rooms
                    .IgnoreQueryFilters()
                    .AsNoTracking()
                    .Include(r => r.RoomType)
                    .FirstOrDefaultAsync(r => r.Id == reservation.RoomId, cancellationToken);
                roomTypeName = roomWithType?.RoomType?.Name ?? "Tiêu chuẩn";
            }
            else
            {
                roomTypeName = "Tiêu chuẩn";
            }
        }

        var paidAmount = await _context.Payments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.ReservationId == reservation.Id &&
                        p.Status == PaymentStatus.Completed &&
                        (p.TransactionRef == null || !p.TransactionRef.Contains("REFUND")))
            .SumAsync(p => (decimal?)p.Amount, cancellationToken) ?? 0m;

        var nowUtc = DateTime.UtcNow;
        int? secondsRemaining = null;
        if (snapshot?.HoldExpiresAtUtc.HasValue == true)
        {
            secondsRemaining = Math.Max(0, (int)(snapshot.HoldExpiresAtUtc.Value - nowUtc).TotalSeconds);
        }

        bool isHoldExpired = reservation.Status == ReservationStatus.PendingPayment &&
                             snapshot?.HoldExpiresAtUtc.HasValue == true &&
                             snapshot.HoldExpiresAtUtc.Value <= nowUtc;

        if (isHoldExpired && snapshot != null && !snapshot.HoldExpiredNotifiedAtUtc.HasValue && _notificationDispatcher != null)
        {
            try
            {
                bool dispatched = await _notificationDispatcher.NotifyHoldExpiredAsync(
                    reservation.PropertyId.ToString(),
                    reservation.Id.ToString(),
                    reservation.ConfirmationCode,
                    roomTypeName,
                    cancellationToken);

                if (dispatched)
                {
                    snapshot.HoldExpiredNotifiedAtUtc = nowUtc;
                    var trackedRes = await _context.Reservations
                        .IgnoreQueryFilters()
                        .FirstOrDefaultAsync(r => r.Id == reservation.Id, cancellationToken);
                    if (trackedRes != null)
                    {
                        trackedRes.Notes = ReservationSnapshotHelper.Serialize(snapshot);
                        await _context.SaveChangesAsync(cancellationToken);
                    }
                }
            }
            catch
            {
                // Soft failure: do not mark HoldExpiredNotifiedAtUtc on error so background sweep or retry can redeliver
            }
        }

        var statusDisplay = isHoldExpired ? "Expired" : reservation.Status.ToString();
        var depositRequired = snapshot?.DepositRequired ?? Math.Round(reservation.TotalAmount * 0.30m, 0, MidpointRounding.AwayFromZero);
        var remainingBalance = Math.Max(0m, reservation.TotalAmount - paidAmount);
        var isFullyPaid = paidAmount >= reservation.TotalAmount && reservation.TotalAmount > 0;

        // Authoritative Domain & Security Policy:
        // Public B2C booking/status pages ONLY provide Booking Confirmation Codes and Lookup Tokens.
        // Door keys / SmartLock PINs are strictly handed over by hotel front-desk staff at Check-in (NEVER disclosed on public web).

        // Authoritative hold state: Once confirmed/checked-in/checked-out/cancelled, temporary hold is fulfilled and not active.
        // For PendingPayment, preserve hold timestamp and clamp secondsRemaining to 0 if expired (per T04 contract).
        bool isSettled = reservation.Status == ReservationStatus.Confirmed ||
                         reservation.Status == ReservationStatus.CheckedIn ||
                         reservation.Status == ReservationStatus.CheckedOut ||
                         reservation.Status == ReservationStatus.Cancelled;

        DateTime? effectiveHoldExpiresAtUtc = isSettled ? null : snapshot?.HoldExpiresAtUtc;
        int? effectiveSecondsRemaining = isSettled ? null : secondsRemaining;

        decimal? cancellationFee = null;
        decimal? refundableAmount = null;
        string? refundStatus = null;

        if (reservation.Status == ReservationStatus.Cancelled)
        {
            var refundPayment = await _context.Payments
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(p => p.ReservationId == reservation.Id &&
                            p.TransactionRef != null &&
                            p.TransactionRef.Contains("REFUND"))
                .OrderByDescending(p => p.CreatedAtUtc)
                .FirstOrDefaultAsync(cancellationToken);

            if (refundPayment != null)
            {
                refundableAmount = refundPayment.Amount;
                refundStatus = refundPayment.Status == PaymentStatus.Completed
                    ? "Refunded"
                    : (refundPayment.Status == PaymentStatus.Pending ? "PendingApproval" : refundPayment.Status.ToString());
            }
            else
            {
                refundStatus = "None";
            }

            if (paidAmount == 0)
            {
                cancellationFee = 0m;
                refundableAmount = 0m;
                refundStatus = "None";
            }
            else if (refundableAmount.HasValue)
            {
                cancellationFee = Math.Max(0m, paidAmount - refundableAmount.Value);
            }
        }

        GuestBookingReviewSummaryDto? existingReview = null;
        try
        {
            var reviewEntity = await _context.GuestReviews
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Include(gr => gr.Photos)
                .FirstOrDefaultAsync(gr => gr.ReservationId == reservation.Id && gr.TenantId == reservation.TenantId, cancellationToken);

            if (reviewEntity != null)
            {
                existingReview = new GuestBookingReviewSummaryDto
                {
                    Id = reviewEntity.Id,
                    PhotoIds = reviewEntity.IsPublished
                        ? reviewEntity.Photos.Where(p => p.TenantId == reviewEntity.TenantId)
                            .OrderBy(p => p.Position).Select(p => p.Id).ToArray()
                        : [],
                    Rating = reviewEntity.OverallRating,
                    CleanlinessRating = reviewEntity.CleanlinessRating,
                    LocationRating = reviewEntity.LocationRating,
                    ServiceRating = reviewEntity.ServiceRating,
                    ValueRating = reviewEntity.ValueRating,
                    Comment = reviewEntity.Comment,
                    OwnerReply = reviewEntity.OwnerReply,
                    RepliedAtUtc = reviewEntity.RepliedAtUtc.HasValue
                        ? DateTime.SpecifyKind(reviewEntity.RepliedAtUtc.Value, DateTimeKind.Utc)
                        : null,
                    CreatedAtUtc = DateTime.SpecifyKind(reviewEntity.CreatedAtUtc, DateTimeKind.Utc)
                };
            }
        }
        catch (NotImplementedException)
        {
            // Graceful fallback for isolated unit test DbContext stubs that do not implement GuestReviews
        }

        var fallbackStartUtc = reservation.CheckInDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var fallbackEndUtc = reservation.CheckOutDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        return new GuestBookingDetailDto
        {
            ReservationId = reservation.Id,
            ConfirmationCode = reservation.ConfirmationCode,
            LookupToken = snapshot?.LookupToken ?? string.Empty,
            PropertyId = reservation.PropertyId,
            PropertyName = property?.Name ?? string.Empty,
            PropertyAddress = property?.Address ?? string.Empty,
            RoomTypeName = roomTypeName,
            RentalType = (snapshot?.RentalType ?? RentalType.Daily).ToString(),
            StartAtUtc = snapshot?.StartAtUtc ?? fallbackStartUtc,
            EndAtUtc = snapshot?.EndAtUtc ?? fallbackEndUtc,
            CheckInDate = reservation.CheckInDate,
            CheckOutDate = reservation.CheckOutDate,
            NumberOfGuests = reservation.NumberOfGuests,
            TotalAmount = reservation.TotalAmount,
            DepositRequired = depositRequired,
            PaidAmount = paidAmount,
            RemainingBalance = remainingBalance,
            IsFullyPaid = isFullyPaid,
            PreferFullPayment = snapshot?.PreferFullPayment ?? false,
            Status = statusDisplay,
            MaskedGuestName = PiiMaskingHelper.MaskName(reservation.GuestName),
            MaskedGuestEmail = PiiMaskingHelper.MaskEmail(reservation.GuestEmail),
            MaskedGuestPhone = PiiMaskingHelper.MaskPhone(reservation.GuestPhone),
            HoldExpiresAtUtc = effectiveHoldExpiresAtUtc,
            SecondsRemaining = effectiveSecondsRemaining,
            HoldExtensionCount = snapshot?.HoldExtensionCount ?? 0,
            HoldExtendedAtUtc = snapshot?.HoldExtendedAtUtc,
            CanExtendHold = !isSettled && !isHoldExpired && snapshot is { IsOnlineHold: true, HoldExtensionCount: < 1 } && effectiveSecondsRemaining.HasValue && effectiveSecondsRemaining.Value > 0 && effectiveSecondsRemaining.Value <= 180,
            SmartLockPin = null,
            SmartLockStatus = reservation.SmartLockStatus,
            CreatedAtUtc = reservation.CreatedAtUtc,
            CancelledAtUtc = reservation.CancelledAtUtc,
            CancellationReason = reservation.CancellationReason,
            CancellationFee = cancellationFee,
            RefundableAmount = refundableAmount,
            RefundStatus = refundStatus,
            IsPhoneVerified = snapshot?.IsPhoneVerified ?? false,
            HasReviewed = existingReview != null,
            ExistingReview = existingReview,
            PromoCode = snapshot?.PromoCode,
            PromoDiscountAmount = snapshot?.PromoDiscountAmount ?? 0m,
            PromoEndsAtUtc = snapshot?.PromoTerms?.EndsAtUtc,
            Breakdown = snapshot?.Breakdown ?? Array.Empty<QuoteBreakdownItemDto>()
        };
    }
}
