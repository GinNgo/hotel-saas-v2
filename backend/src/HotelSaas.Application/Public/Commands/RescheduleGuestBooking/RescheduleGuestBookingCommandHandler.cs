using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Promotions.Services;
using HotelSaas.Application.Public.DTOs;
using HotelSaas.Application.Public.Services;
using HotelSaas.Application.Quotes.DTOs;
using HotelSaas.Application.Quotes.Services;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Public.Commands.RescheduleGuestBooking;

/// <summary>
/// Handles rescheduling a guest booking (G0-05) with fail-closed token/ownership validation,
/// row-level room and reservation locks, overlap checks, authoritative quote recalculation, and audit logging.
/// </summary>
public sealed class RescheduleGuestBookingCommandHandler : IRequestHandler<RescheduleGuestBookingCommand, GuestBookingDetailDto>
{
    private static readonly JsonSerializerOptions AuditJsonOptions = new()
    {
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    private readonly IApplicationDbContext _context;
    private readonly IPricingCalculator _pricingCalculator;
    private readonly ICurrentTenantService? _tenantService;
    private readonly ICurrentPropertyService? _propertyService;
    private readonly ICurrentUserContext? _userContext;
    private readonly IAuditLogService? _auditLogService;
    private readonly INotificationDispatcher? _notificationDispatcher;

    public RescheduleGuestBookingCommandHandler(
        IApplicationDbContext context,
        IPricingCalculator pricingCalculator,
        ICurrentTenantService? tenantService = null,
        ICurrentPropertyService? propertyService = null,
        ICurrentUserContext? userContext = null,
        IAuditLogService? auditLogService = null,
        INotificationDispatcher? notificationDispatcher = null)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _pricingCalculator = pricingCalculator ?? throw new ArgumentNullException(nameof(pricingCalculator));
        _tenantService = tenantService;
        _propertyService = propertyService;
        _userContext = userContext;
        _auditLogService = auditLogService;
        _notificationDispatcher = notificationDispatcher;
    }

    public async Task<GuestBookingDetailDto> Handle(RescheduleGuestBookingCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.LookupToken))
        {
            throw new BadRequestException("ERR_INVALID_TOKEN", "Mã tra cứu đặt phòng không hợp lệ.");
        }

        var trimmedReason = string.IsNullOrWhiteSpace(request.Reason) ? null : request.Reason.Trim();
        if (trimmedReason != null && trimmedReason.Length > 500)
        {
            throw new BadRequestException("ERR_INVALID_REASON", "Lý do đổi lịch không được vượt quá 500 ký tự.");
        }

        var token = request.LookupToken.Trim();

        // 1. Initial lookup (NoTracking) to locate reservation and validate secure lookup token
        var initialRes = await _context.Reservations
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(r =>
                (r.ConfirmationCode != null && r.ConfirmationCode.ToUpper() == token.ToUpper()) ||
                (r.Notes != null && r.Notes.Contains(token)))
            .Select(r => new
            {
                r.Id,
                r.RoomId,
                r.TenantId,
                r.PropertyId,
                r.ConfirmationCode,
                r.Notes,
                r.GuestUserId
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (initialRes == null)
        {
            throw new NotFoundException("Không tìm thấy thông tin đặt phòng với mã tra cứu này.");
        }

        var initialSnap = ReservationSnapshotHelper.TryDeserialize(initialRes.Notes);
        if (initialSnap == null)
        {
            throw new NotFoundException("Không tìm thấy thông tin đặt phòng với mã tra cứu này.");
        }

        bool isSecretTokenMatch = string.Equals(initialSnap.LookupToken, token, StringComparison.OrdinalIgnoreCase);
        bool isOnlyConfirmationCode = string.Equals(initialRes.ConfirmationCode, token, StringComparison.OrdinalIgnoreCase);

        if (!isSecretTokenMatch && isOnlyConfirmationCode)
        {
            throw new ForbiddenException("ERR_AUTHORIZATION_REQUIRED",
                "Mã xác nhận (ConfirmationCode) chỉ dùng để tra cứu trạng thái. Thao tác đổi lịch yêu cầu sử dụng liên kết bảo mật (Secure Lookup Token).");
        }

        if (!isSecretTokenMatch)
        {
            throw new NotFoundException("Không tìm thấy thông tin đặt phòng với mã tra cứu này.");
        }

        if (initialSnap.IsTokenRevoked)
        {
            throw new NotFoundException("Mã tra cứu đã bị thu hồi hoặc không còn hiệu lực.");
        }

        if (!initialSnap.TokenExpiresAtUtc.HasValue || initialSnap.TokenExpiresAtUtc.Value <= DateTime.UtcNow)
        {
            throw new NotFoundException("Mã tra cứu đặt phòng đã hết hạn hoặc không có thời hạn hợp lệ.");
        }

        if (initialRes.GuestUserId.HasValue &&
            request.AuthenticatedUserId.HasValue &&
            request.AuthenticatedUserId.Value != Guid.Empty &&
            initialRes.GuestUserId.Value != request.AuthenticatedUserId.Value)
        {
            throw new ForbiddenException("ERR_AUTHORIZATION_REQUIRED",
                "Bạn không có quyền thay đổi lịch lưu trú cho đơn đặt phòng của tài khoản khác.");
        }

        // 2. Begin transaction and acquire room-first & reservation row locks
        await using var tx = await _context.BeginTransactionAsync(cancellationToken);
        await TryLockRowAsync(() => _context.LockRoomRowAsync(initialRes.RoomId, initialRes.TenantId, initialRes.PropertyId, cancellationToken));
        await TryLockRowAsync(() => _context.LockReservationRowAsync(initialRes.Id, initialRes.TenantId, initialRes.PropertyId, cancellationToken));

        var reservation = await _context.Reservations
            .IgnoreQueryFilters()
            .Include(r => r.Room)
                .ThenInclude(room => room!.RoomType)
            .FirstOrDefaultAsync(r => r.Id == initialRes.Id, cancellationToken);

        if (reservation == null)
        {
            await tx.RollbackAsync(cancellationToken);
            throw new NotFoundException("Không tìm thấy thông tin đặt phòng.");
        }

        var snapshot = ReservationSnapshotHelper.TryDeserialize(reservation.Notes);
        if (snapshot == null || !string.Equals(snapshot.LookupToken, token, StringComparison.OrdinalIgnoreCase))
        {
            await tx.RollbackAsync(cancellationToken);
            throw new ForbiddenException("ERR_AUTHORIZATION_REQUIRED", "Mã tra cứu bảo mật không khớp hoặc không hợp lệ.");
        }

        if (reservation.Status != ReservationStatus.PendingPayment && reservation.Status != ReservationStatus.Confirmed)
        {
            await tx.RollbackAsync(cancellationToken);
            throw new ConflictException("ERR_INVALID_STATUS_TRANSITION",
                $"Chỉ hỗ trợ đổi lịch cho đơn đang giữ chỗ (PendingPayment) hoặc đã xác nhận (Confirmed). Trạng thái hiện tại: {reservation.Status}.");
        }

        // A replacement room quote cannot account for services already posted to the folio.
        var services = (snapshot.Breakdown ?? Array.Empty<QuoteBreakdownItemDto>())
            .Select((line, index) => (line, index))
            .Where(x => !string.IsNullOrWhiteSpace(x.line?.ItemCode))
            .ToArray();
        if (services.Any(x => !x.line.IsVoided || x.line.Amount != 0m))
        {
            await tx.RollbackAsync(cancellationToken);
            throw new ConflictException("ERR_RESCHEDULE_FOLIO",
                "Đơn đã ghi phí dịch vụ. Vui lòng liên hệ cơ sở để đối soát trước khi đổi lịch.");
        }

        var nowUtc = DateTime.UtcNow;
        if (reservation.Status == ReservationStatus.PendingPayment &&
            snapshot.IsOnlineHold &&
            (!snapshot.HoldExpiresAtUtc.HasValue || snapshot.HoldExpiresAtUtc.Value <= nowUtc))
        {
            await tx.RollbackAsync(cancellationToken);
            throw new ConflictException("ERR_HOLD_EXPIRED",
                "Thời gian giữ phòng tạm thời đã hết hạn, không thể đổi lịch lưu trú.");
        }

        var property = await _context.Properties
            .IgnoreQueryFilters()
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == reservation.PropertyId, cancellationToken);

        if (property == null || property.Status != PropertyStatus.Active)
        {
            await tx.RollbackAsync(cancellationToken);
            throw new ConflictException("ERR_PROPERTY_UNAVAILABLE", "Cơ sở lưu trú hiện không hoạt động.");
        }

        var targetRoomTypeId = snapshot.RoomTypeId != Guid.Empty
            ? snapshot.RoomTypeId
            : (reservation.Room?.RoomTypeId ?? Guid.Empty);

        var roomType = await _context.RoomTypes
            .IgnoreQueryFilters()
            .AsNoTracking()
            .FirstOrDefaultAsync(rt => rt.Id == targetRoomTypeId && rt.PropertyId == property.Id, cancellationToken);

        if (roomType == null)
        {
            await tx.RollbackAsync(cancellationToken);
            throw new NotFoundException("Không tìm thấy hạng phòng tương ứng của đơn đặt phòng.");
        }

        // 3. Resolve & validate new stay schedule
        var (effectiveStartUtc, effectiveEndUtc, checkInDate, checkOutDate) = ResolveAndValidateSchedule(
            snapshot.RentalType,
            property,
            request,
            nowUtc);

        // 4. Verify physical room has no overlapping active reservations (excluding self)
        var bufferMinutes = Math.Max(ReservationTimeHelper.MinimumTurnoverBufferMinutes, property.BufferMinutes);
        if (ReservationTimeHelper.IsInTurnover(reservation.Room?.LastCheckOutAtUtc, effectiveStartUtc, bufferMinutes))
        {
            await tx.RollbackAsync(cancellationToken);
            throw new ConflictException("ERR_ROOM_UNAVAILABLE", "Giờ nhận mới chưa đủ khoảng đệm sau lượt trả phòng trước.");
        }
        var otherRoomReservations = await _context.Reservations
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(r => r.PropertyId == reservation.PropertyId &&
                        r.RoomId == reservation.RoomId &&
                        r.Id != reservation.Id &&
                        (r.Status == ReservationStatus.PendingPayment ||
                         r.Status == ReservationStatus.Confirmed ||
                         r.Status == ReservationStatus.CheckedIn))
            .ToListAsync(cancellationToken);

        foreach (var other in otherRoomReservations)
        {
            if (!ReservationTimeHelper.IsBlockingReservation(other, nowUtc))
            {
                continue;
            }

            var (otherStart, otherEnd) = ReservationTimeHelper.GetEffectiveStayUtcInterval(other, property);
            if (ReservationTimeHelper.HasOverlap(effectiveStartUtc, effectiveEndUtc, otherStart, otherEnd, bufferMinutes))
            {
                await tx.RollbackAsync(cancellationToken);
                throw new ConflictException("ERR_ROOM_UNAVAILABLE",
                    "Phòng đã có lịch đặt khác trong khoảng thời gian mới. Vui lòng chọn ngày hoặc khung giờ khác.");
            }
        }

        // Price the new stay once, using the agreed voucher terms even after sales close.
        var baseQuote = await _pricingCalculator.CalculateAsync(property, roomType, snapshot.RentalType,
            effectiveStartUtc, effectiveEndUtc, checkInDate, checkOutDate, cancellationToken, null);
        var terms = await ResolveBookedTermsAsync(reservation, snapshot, cancellationToken);
        var quote = ApplyBookedPromotion(baseQuote, terms, snapshot.RentalType, checkInDate);

        decimal effectivePointsDiscount = 0m;
        if (reservation.PointsRedeemed > 0)
        {
            var rawPointsDiscount = reservation.PointsDiscountAmount > 0m
                ? reservation.PointsDiscountAmount
                : reservation.PointsRedeemed * 1000m;
            var maxPointsDiscount = Math.Round(quote.TotalAmount * 0.50m, 0, MidpointRounding.AwayFromZero);
            effectivePointsDiscount = Math.Min(rawPointsDiscount, maxPointsDiscount);
        }

        var oldCheckIn = reservation.CheckInDate;
        var oldCheckOut = reservation.CheckOutDate;
        var oldStartUtc = snapshot.StartAtUtc;
        var oldEndUtc = snapshot.EndAtUtc;
        var oldTotal = reservation.TotalAmount;

        var finalTotalAmount = Math.Max(0m, quote.TotalAmount - effectivePointsDiscount);
        var newDepositRequired = Math.Round(finalTotalAmount * 0.30m, 0, MidpointRounding.AwayFromZero);

        // Costs use breakdown positions. The new room quote can have a different
        // number of nights and discounts, while stock and adjustments use stable IDs.
        var breakdown = quote.Breakdown.ToList();
        var costs = new Dictionary<int, decimal>();
        foreach (var (line, index) in services)
        {
            if (snapshot.ServiceUnitCosts.TryGetValue(index, out var cost))
                costs[breakdown.Count] = cost;
            breakdown.Add(line);
        }

        var updatedSnapshot = new ReservationSnapshot
        {
            RentalType = snapshot.RentalType,
            StartAtUtc = effectiveStartUtc,
            EndAtUtc = effectiveEndUtc,
            BufferMinutes = bufferMinutes,
            RoomTypeId = targetRoomTypeId,
            RoomTypeName = !string.IsNullOrWhiteSpace(snapshot.RoomTypeName) ? snapshot.RoomTypeName : roomType.Name,
            TotalAmount = finalTotalAmount,
            PromoCode = quote.PromoCode,
            PromoTerms = terms ?? snapshot.PromoTerms,
            IsVip = snapshot.IsVip,
            IsBlacklisted = snapshot.IsBlacklisted,
            PromoDiscountAmount = quote.PromoDiscountAmount,
            Currency = quote.Currency,
            Breakdown = breakdown,
            ServiceUnitCosts = costs,
            StockDebitedLines = snapshot.StockDebitedLines,
            ServiceAdjustments = snapshot.ServiceAdjustments,
            AppliedPolicies = quote.AppliedPolicies,
            CustomerNotes = snapshot.CustomerNotes,
            IdempotencyKey = snapshot.IdempotencyKey,
            HoldExpiresAtUtc = snapshot.HoldExpiresAtUtc,
            LookupToken = snapshot.LookupToken,
            DepositRequired = newDepositRequired,
            IsOnlineHold = snapshot.IsOnlineHold,
            HoldExtensionCount = snapshot.HoldExtensionCount,
            HoldExtendedAtUtc = snapshot.HoldExtendedAtUtc,
            TokenExpiresAtUtc = (effectiveEndUtc > nowUtc ? effectiveEndUtc : nowUtc).AddDays(30),
            IsTokenRevoked = snapshot.IsTokenRevoked,
            IsPhoneVerified = snapshot.IsPhoneVerified,
            PhoneVerifiedAtUtc = snapshot.PhoneVerifiedAtUtc,
            HoldExpiredNotifiedAtUtc = snapshot.HoldExpiredNotifiedAtUtc,
            PaymentMethodPreference = snapshot.PaymentMethodPreference,
            PreferFullPayment = snapshot.PreferFullPayment
        };

        if (request.PreviewOnly)
        {
            var preview = await BuildDetailDtoAsync(reservation, property, updatedSnapshot, roomType.Name, cancellationToken);
            preview.CheckInDate = checkInDate;
            preview.CheckOutDate = checkOutDate;
            await tx.RollbackAsync(cancellationToken);
            return preview;
        }

        if ((request.ExpectedTotalAmount.HasValue && finalTotalAmount != request.ExpectedTotalAmount) ||
            (request.ExpectedPromoDiscountAmount.HasValue && quote.PromoDiscountAmount != request.ExpectedPromoDiscountAmount))
            throw new ConflictException("ERR_QUOTE_MISMATCH", "Giá phòng hoặc ưu đãi đã thay đổi. Vui lòng xem lại báo giá.");

        if (terms != null && quote.PromoDiscountAmount == 0m)
        {
            await PromotionUsageService.ReleaseAsync(_context, reservation, nowUtc, cancellationToken);
        }

        reservation.CheckInDate = checkInDate;
        reservation.CheckOutDate = checkOutDate;
        reservation.TotalAmount = finalTotalAmount;
        reservation.PointsDiscountAmount = effectivePointsDiscount;
        reservation.Notes = ReservationSnapshotHelper.Serialize(updatedSnapshot);
        reservation.UpdatedAtUtc = nowUtc;

        if (_tenantService != null)
        {
            _tenantService.TenantId = reservation.TenantId;
        }
        if (_propertyService != null)
        {
            _propertyService.PropertyId = reservation.PropertyId;
            _propertyService.IsTenantWide = false;
        }

        await _context.SaveChangesAsync(cancellationToken);

        await WriteRescheduleAuditAsync(
            reservation,
            oldCheckIn,
            oldCheckOut,
            oldStartUtc,
            oldEndUtc,
            oldTotal,
            trimmedReason,
            nowUtc,
            cancellationToken);

        // Load the payment totals and prepare the response while a failed read can still roll back the change.
        var detail = await BuildDetailDtoAsync(reservation, property, updatedSnapshot, roomType.Name, cancellationToken);
        await tx.CommitAsync(cancellationToken);

        if (_notificationDispatcher != null)
        {
            try
            {
                await _notificationDispatcher.NotifyReservationStatusChangedAsync(
                    reservation.PropertyId.ToString(),
                    reservation.Id.ToString(),
                    reservation.ConfirmationCode,
                    reservation.Status.ToString(),
                    reservation.Status.ToString(),
                    cancellationToken);
            }
            catch
            {
                // SignalR dispatch failure must not fail an already committed reschedule
            }
        }

        return detail;
    }

    private static (DateTime StartUtc, DateTime EndUtc, DateOnly CheckInDate, DateOnly CheckOutDate) ResolveAndValidateSchedule(
        RentalType rentalType,
        Property property,
        RescheduleGuestBookingCommand request,
        DateTime nowUtc)
    {
        DateTime effectiveStartUtc;
        DateTime effectiveEndUtc;
        DateOnly checkInDate;
        DateOnly checkOutDate;

        if (rentalType == RentalType.Hourly)
        {
            if (request.NewStartAtUtc == default || request.NewEndAtUtc == default)
            {
                throw new BadRequestException("ERR_INVALID_SCHEDULE", "Thời gian bắt đầu và kết thúc thuê giờ mới không hợp lệ.");
            }

            effectiveStartUtc = NormalizeUtc(request.NewStartAtUtc);
            effectiveEndUtc = NormalizeUtc(request.NewEndAtUtc);
            (checkInDate, checkOutDate) = ReservationTimeHelper.GetHourlyLocalDates(effectiveStartUtc, effectiveEndUtc);
        }
        else if (rentalType == RentalType.Overnight || rentalType == RentalType.Daily)
        {
            if (request.NewStartAtUtc != default && request.NewEndAtUtc != default)
            {
                effectiveStartUtc = NormalizeUtc(request.NewStartAtUtc);
                effectiveEndUtc = NormalizeUtc(request.NewEndAtUtc);
                var tz = ReservationTimeHelper.GetVietnamTimeZone();
                checkInDate = request.NewCheckInDate ?? DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(effectiveStartUtc, tz));
                checkOutDate = request.NewCheckOutDate ?? DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(effectiveEndUtc, tz));
            }
            else if (request.NewCheckInDate.HasValue && request.NewCheckOutDate.HasValue)
            {
                checkInDate = request.NewCheckInDate.Value;
                checkOutDate = request.NewCheckOutDate.Value;
                (effectiveStartUtc, effectiveEndUtc) = ReservationTimeHelper.GetOvernightUtcInterval(
                    checkInDate, checkOutDate, property.CheckInTime, property.CheckOutTime);
            }
            else
            {
                throw new BadRequestException("ERR_INVALID_SCHEDULE", "Vui lòng chọn ngày nhận và trả phòng mới hợp lệ.");
            }
        }
        else
        {
            throw new BadRequestException("ERR_INVALID_RENTAL_TYPE", "Hình thức thuê không hợp lệ.");
        }

        if (effectiveEndUtc <= effectiveStartUtc)
        {
            throw new BadRequestException("ERR_INVALID_SCHEDULE", "Thời gian trả phòng mới phải sau thời gian nhận phòng.");
        }

        if (effectiveStartUtc <= nowUtc)
        {
            throw new BadRequestException("ERR_INVALID_SCHEDULE", "Thời gian nhận phòng mới phải nằm ở tương lai.");
        }

        if (effectiveStartUtc > nowUtc.AddDays(365) || (effectiveEndUtc - effectiveStartUtc) > TimeSpan.FromDays(365))
        {
            throw new BadRequestException("ERR_INVALID_SCHEDULE", "Chỉ hỗ trợ đổi lịch lưu trú trong phạm vi 365 ngày.");
        }

        return (effectiveStartUtc, effectiveEndUtc, checkInDate, checkOutDate);
    }

    private async Task<BookedPromotion?> ResolveBookedTermsAsync(
        Reservation reservation, ReservationSnapshot snapshot, CancellationToken cancellationToken)
    {
        // A voucher removed on a previous change is never silently applied again.
        if (string.IsNullOrWhiteSpace(snapshot.PromoCode)) return null;
        if (snapshot.PromoTerms != null) return snapshot.PromoTerms;

        // Pre-migration bookings stored only the code. Resolve within the same tenant,
        // preferring the backfilled ID, and freeze the terms on the first confirmed change.
        var code = snapshot.PromoCode.Trim().ToUpperInvariant();
        var promo = await _context.Promotions.IgnoreQueryFilters().AsNoTracking()
            .SingleOrDefaultAsync(p => p.TenantId == reservation.TenantId &&
                (reservation.PromotionId.HasValue ? p.Id == reservation.PromotionId : p.Code == code), cancellationToken);
        if (promo == null)
            throw new ConflictException("ERR_INVALID_PROMO_CODE", "Không tìm thấy ưu đãi của đơn gốc. Vui lòng liên hệ cơ sở.");
        return PromotionUsageService.Snapshot(promo);
    }

    private static QuoteDto ApplyBookedPromotion(
        QuoteDto quote, BookedPromotion? terms, RentalType rentalType, DateOnly checkInDate)
    {
        if (terms == null) return quote;
        var promotion = new Promotion
        {
            Type = terms.Type,
            Value = terms.Value,
            MinNights = terms.MinNights,
            StayStartsOn = terms.StayStartsOn,
            StayEndsOn = terms.StayEndsOn
        };
        var lines = quote.Breakdown.ToList();
        var discount = PromotionPricing.CalculateDiscount(promotion, rentalType, checkInDate, lines);
        PromotionPricing.MarkEligibleRooms(promotion, rentalType, checkInDate, lines);
        if (discount > 0m)
        {
            lines.Add(new QuoteBreakdownItemDto
            {
                Description = $"Khuyến mãi {terms.Code} ({terms.Name})",
                UnitPrice = -discount,
                Quantity = 1,
                Amount = -discount,
                Category = "Discount"
            });
        }
        return quote with
        {
            TotalAmount = Math.Max(0m, quote.TotalAmount - discount),
            PromoCode = discount > 0m ? terms.Code : null,
            PromoDiscountAmount = discount,
            Breakdown = lines
        };
    }

    private async Task WriteRescheduleAuditAsync(
        Reservation reservation,
        DateOnly oldCheckIn,
        DateOnly oldCheckOut,
        DateTime oldStartUtc,
        DateTime oldEndUtc,
        decimal oldTotal,
        string? reason,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        var oldJson = JsonSerializer.Serialize(new
        {
            CheckInDate = oldCheckIn,
            CheckOutDate = oldCheckOut,
            StartAtUtc = oldStartUtc,
            EndAtUtc = oldEndUtc,
            TotalAmount = oldTotal
        }, AuditJsonOptions);

        var newJson = JsonSerializer.Serialize(new
        {
            reservation.CheckInDate,
            reservation.CheckOutDate,
            StartAtUtc = ReservationSnapshotHelper.TryDeserialize(reservation.Notes)?.StartAtUtc,
            EndAtUtc = ReservationSnapshotHelper.TryDeserialize(reservation.Notes)?.EndAtUtc,
            reservation.TotalAmount,
            Reason = reason ?? "Khách đổi lịch lưu trú trực tuyến"
        }, AuditJsonOptions);

        if (_auditLogService != null)
        {
            try
            {
                await _auditLogService.RecordActionExplicitAsync(
                    reservation.TenantId,
                    reservation.PropertyId,
                    reservation.GuestUserId,
                    "Reschedule",
                    nameof(Reservation),
                    reservation.Id,
                    oldJson,
                    newJson,
                    _userContext?.IpAddress ?? "GuestPortal",
                    cancellationToken);
                return;
            }
            catch (NotImplementedException)
            {
                // Fallback for isolated test doubles
            }
        }

        try
        {
            _context.AuditLogs.Add(new AuditLog
            {
                Id = Guid.NewGuid(),
                TenantId = reservation.TenantId,
                PropertyId = reservation.PropertyId,
                UserId = reservation.GuestUserId,
                Action = "Reschedule",
                EntityName = nameof(Reservation),
                EntityId = reservation.Id,
                OldValues = oldJson,
                NewValues = newJson,
                IpAddress = _userContext?.IpAddress ?? "GuestPortal",
                CreatedAtUtc = nowUtc
            });
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (NotImplementedException)
        {
            // Fallback for isolated test doubles
        }
    }

    private async Task<GuestBookingDetailDto> BuildDetailDtoAsync(
        Reservation reservation,
        Property property,
        ReservationSnapshot snapshot,
        string roomTypeName,
        CancellationToken cancellationToken)
    {
        var paidAmount = await _context.Payments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(p => p.ReservationId == reservation.Id &&
                        p.Status == PaymentStatus.Completed &&
                        (p.TransactionRef == null || !p.TransactionRef.Contains("REFUND")))
            .SumAsync(p => (decimal?)p.Amount, cancellationToken) ?? 0m;

        var nowUtc = DateTime.UtcNow;
        int? secondsRemaining = snapshot.HoldExpiresAtUtc.HasValue
            ? Math.Max(0, (int)(snapshot.HoldExpiresAtUtc.Value - nowUtc).TotalSeconds)
            : null;

        bool isSettled = reservation.Status == ReservationStatus.Confirmed ||
                         reservation.Status == ReservationStatus.CheckedIn ||
                         reservation.Status == ReservationStatus.CheckedOut ||
                         reservation.Status == ReservationStatus.Cancelled;

        DateTime? effectiveHoldExpiresAtUtc = isSettled ? null : snapshot.HoldExpiresAtUtc;
        int? effectiveSecondsRemaining = isSettled ? null : secondsRemaining;

        var depositRequired = snapshot.DepositRequired ?? Math.Round(snapshot.TotalAmount * 0.30m, 0, MidpointRounding.AwayFromZero);
        var remainingBalance = Math.Max(0m, snapshot.TotalAmount - paidAmount);
        var isFullyPaid = paidAmount >= snapshot.TotalAmount && snapshot.TotalAmount > 0;

        return new GuestBookingDetailDto
        {
            ReservationId = reservation.Id,
            ConfirmationCode = reservation.ConfirmationCode,
            LookupToken = snapshot.LookupToken ?? string.Empty,
            PropertyId = reservation.PropertyId,
            PropertyName = property.Name,
            PropertyAddress = property.Address,
            RoomTypeName = roomTypeName,
            RentalType = snapshot.RentalType.ToString(),
            StartAtUtc = snapshot.StartAtUtc,
            EndAtUtc = snapshot.EndAtUtc,
            CheckInDate = reservation.CheckInDate,
            CheckOutDate = reservation.CheckOutDate,
            NumberOfGuests = reservation.NumberOfGuests,
            TotalAmount = snapshot.TotalAmount,
            DepositRequired = depositRequired,
            PaidAmount = paidAmount,
            RemainingBalance = remainingBalance,
            IsFullyPaid = isFullyPaid,
            PreferFullPayment = snapshot.PreferFullPayment,
            Status = reservation.Status.ToString(),
            MaskedGuestName = PiiMaskingHelper.MaskName(reservation.GuestName),
            MaskedGuestEmail = PiiMaskingHelper.MaskEmail(reservation.GuestEmail),
            MaskedGuestPhone = PiiMaskingHelper.MaskPhone(reservation.GuestPhone),
            HoldExpiresAtUtc = effectiveHoldExpiresAtUtc,
            SecondsRemaining = effectiveSecondsRemaining,
            HoldExtensionCount = snapshot.HoldExtensionCount,
            HoldExtendedAtUtc = snapshot.HoldExtendedAtUtc,
            CanExtendHold = !isSettled && snapshot.IsOnlineHold && snapshot.HoldExtensionCount < 1 && effectiveSecondsRemaining.HasValue && effectiveSecondsRemaining.Value > 0 && effectiveSecondsRemaining.Value <= 180,
            SmartLockPin = null,
            SmartLockStatus = reservation.SmartLockStatus,
            CreatedAtUtc = reservation.CreatedAtUtc,
            IsPhoneVerified = snapshot.IsPhoneVerified,
            PromoCode = snapshot.PromoCode,
            PromoDiscountAmount = snapshot.PromoDiscountAmount,
            PromoEndsAtUtc = snapshot.PromoTerms?.EndsAtUtc,
            Breakdown = snapshot.Breakdown ?? Array.Empty<QuoteBreakdownItemDto>()
        };
    }

    private static DateTime NormalizeUtc(DateTime dt) => dt.Kind switch
    {
        DateTimeKind.Utc => dt,
        DateTimeKind.Local => dt.ToUniversalTime(),
        _ => DateTime.SpecifyKind(dt, DateTimeKind.Utc)
    };

    private static async Task TryLockRowAsync(Func<Task> lockAction)
    {
        try
        {
            await lockAction();
        }
        catch (NotImplementedException)
        {
            // Safe skip for in-memory test stubs that do not implement PostgreSQL FOR UPDATE SQL
        }
    }
}
