using System;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Common.Models;
using HotelSaas.Application.Guest.DTOs;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Guest.Queries.GetGuestBookings;

public sealed class GetGuestBookingsQueryHandler : IRequestHandler<GetGuestBookingsQuery, GuestPagedBookingsDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserContext _userContext;

    public GetGuestBookingsQueryHandler(IApplicationDbContext context, ICurrentUserContext userContext)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _userContext = userContext ?? throw new ArgumentNullException(nameof(userContext));
    }

    public async Task<GuestPagedBookingsDto> Handle(GetGuestBookingsQuery request, CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            throw new UnauthorizedAccessException("Yêu cầu đăng nhập tài khoản khách.");
        }

        // Guests can book at several hotels. Every projection must start from their own reservations.
        var bookings = _context.Reservations
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(r => r.GuestUserId == userId);

        var totals = await AccountTotals(bookings).SingleOrDefaultAsync(cancellationToken);
        if (totals == null)
            return new GuestPagedBookingsDto([], 0, request.Page, request.PageSize, 0, 0m, null);

        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(now, ReservationTimeHelper.GetVietnamTimeZone()));
        var active = await ReadSummaries(bookings.Where(r =>
                r.Status == ReservationStatus.CheckedIn ||
                (r.CheckOutDate >= today && (r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.PendingPayment))),
            userId, now, cancellationToken);
        var featured = active.OrderByDescending(r => r.Status == nameof(ReservationStatus.CheckedIn))
            .ThenBy(r => r.CheckInDate)
            .ThenBy(r => r.CheckInTime)
            .ThenBy(r => r.Id)
            .FirstOrDefault();

        // Search affects the history page only. The featured stay and spending belong to the account.
        var totalCount = totals.TotalCount;
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLowerInvariant();
            var namePattern = ListQuery.NamePattern(term);
            bookings = bookings.Where(r => r.ConfirmationCode.ToLower().Contains(term) ||
                (r.Property != null && (r.Property.Name.ToLower().Contains(term) ||
                    (namePattern != null && Regex.IsMatch(r.Property.Name.ToLower(), namePattern)))));
            totalCount = await bookings.CountAsync(cancellationToken);
        }

        var ordered = request.SortBy?.Trim().ToLowerInvariant() switch
        {
            "confirmationcode" => bookings.OrderField(r => r.ConfirmationCode, request.SortDirection),
            "propertyname" => bookings.OrderField(r => r.Property != null ? r.Property.Name : "", request.SortDirection),
            "checkindate" => bookings.OrderField(r => r.CheckInDate, request.SortDirection),
            "createdatutc" => bookings.OrderField(r => r.CreatedAtUtc, request.SortDirection),
            "totalamount" => bookings.OrderField(r => r.TotalAmount, request.SortDirection),
            _ => bookings.OrderByDescending(r => r.CreatedAtUtc)
        };
        var page = ordered.ThenByDescending(r => r.Id)
            .Skip(Math.Min(ListQuery.Offset(request.Page, request.PageSize), totalCount))
            .Take(request.PageSize);
        var items = await ReadSummaries(page, userId, null, cancellationToken);
        return new GuestPagedBookingsDto(items, totalCount, request.Page, request.PageSize,
            active.Count, totals.NetPaidVnd, featured);
    }

    internal sealed record BookingTotals(int TotalCount, decimal NetPaidVnd);

    // Match the folio's D23 ledger rules. A paid deposit is already a receipt, and only a
    // completed payout reverses it. Never add invoice face values or pending refund requests.
    internal static IQueryable<BookingTotals> AccountTotals(IQueryable<Reservation> bookings) =>
        bookings.GroupBy(r => r.GuestUserId)
            .Select(group => new BookingTotals(
                group.Count(),
                group.Sum(r => r.Payments
                    .Where(p => p.TenantId == r.TenantId && p.PropertyId == r.PropertyId &&
                                (p.Status == PaymentStatus.Completed || p.Status == PaymentStatus.Refunded))
                    .Sum(p => p.TransactionRef != null && p.TransactionRef.ToUpper().StartsWith("REFUND-COMPLETED-")
                        ? -p.Amount
                        : p.Status == PaymentStatus.Completed &&
                          (p.TransactionRef == null || !p.TransactionRef.ToUpper().Contains("REFUND"))
                            ? p.Amount : 0m))));

    private static async Task<List<GuestBookingSummaryDto>> ReadSummaries(
        IQueryable<Reservation> query, Guid userId, DateTime? activeAtUtc, CancellationToken cancellationToken)
    {
        var rows = await query
            .Select(r => new
            {
                r.Id,
                r.ConfirmationCode,
                r.PropertyId,
                PropertyName = r.Property != null ? r.Property.Name : "Cơ sở lưu trú",
                PropertySlug = r.Property != null ? r.Property.Slug : string.Empty,
                PropertyAddress = r.Property != null ? r.Property.Address : null,
                PropertyCity = r.Property != null ? r.Property.City : null,
                RoomTypeName = r.Room != null && r.Room.RoomType != null ? r.Room.RoomType.Name : "Phòng tiêu chuẩn",
                r.CheckInDate,
                r.CheckOutDate,
                r.Status,
                r.TotalAmount,
                r.CreatedAtUtc,
                r.Notes,
                r.GuestUserId
            })
            .ToListAsync(cancellationToken);

        var items = new List<GuestBookingSummaryDto>(rows.Count);
        foreach (var r in rows)
        {
            var metadata = ResolveSnapshotMetadata(r.Notes, r.GuestUserId, userId, r.CheckInDate, r.CheckOutDate);
            // Hold expiry and exact hourly intervals live in the immutable snapshot, not date columns.
            if (activeAtUtc.HasValue && r.Status != ReservationStatus.CheckedIn &&
                (metadata.CheckOutTime <= activeAtUtc || (r.Status == ReservationStatus.PendingPayment &&
                    metadata.HoldExpiresAtUtc <= activeAtUtc)))
                continue;

            items.Add(new GuestBookingSummaryDto(
                r.Id,
                r.ConfirmationCode,
                new GuestPropertySummaryDto(
                    r.PropertyId,
                    r.PropertyName,
                    r.PropertySlug,
                    r.PropertyAddress,
                    r.PropertyCity
                ),
                r.RoomTypeName,
                metadata.RentalType,
                r.CheckInDate,
                r.CheckOutDate,
                r.Status.ToString(),
                r.TotalAmount,
                "VND",
                r.CreatedAtUtc,
                metadata.LookupToken,
                metadata.CheckInTime,
                metadata.CheckOutTime
            ));
        }
        return items;
    }

    internal sealed record BookingMetadata(string RentalType, string? LookupToken, DateTime? CheckInTime,
        DateTime? CheckOutTime, DateTime? HoldExpiresAtUtc);

    internal static BookingMetadata ResolveSnapshotMetadata(
        string? notes,
        Guid? guestUserId,
        Guid currentUserId,
        DateOnly checkInDate,
        DateOnly checkOutDate)
    {
        var snapshot = ReservationSnapshotHelper.TryDeserialize(notes);
        var rentalType = snapshot?.RentalType.ToString()
            ?? (checkInDate == checkOutDate ? "Hourly" : "Daily");

        var lookupToken = guestUserId.HasValue &&
                          guestUserId.Value == currentUserId &&
                          snapshot != null &&
                          !snapshot.IsTokenRevoked &&
                          !string.IsNullOrWhiteSpace(snapshot.LookupToken)
            ? snapshot.LookupToken
            : null;

        var start = UtcInstant(snapshot?.StartAtUtc);
        var end = UtcInstant(snapshot?.EndAtUtc);
        var validInterval = start < end;
        return new BookingMetadata(rentalType, lookupToken, validInterval ? start : null,
            validInterval ? end : null, snapshot?.HoldExpiresAtUtc);
    }

    private static DateTime? UtcInstant(DateTime? stamp)
    {
        if (!stamp.HasValue || stamp.Value == default) return null;
        return stamp.Value.Kind == DateTimeKind.Local
            ? stamp.Value.ToUniversalTime()
            : DateTime.SpecifyKind(stamp.Value, DateTimeKind.Utc);
    }
}
