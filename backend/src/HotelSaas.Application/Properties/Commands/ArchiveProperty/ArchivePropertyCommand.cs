using HotelSaas.Application.Common.Exceptions;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reservations.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Properties.Commands.ArchiveProperty;

/// <summary>Close the branch without deleting its history or returning quota.</summary>
public sealed record ArchivePropertyCommand(Guid PropertyId) : IRequest;

public sealed class ArchivePropertyCommandHandler(
    IApplicationDbContext db,
    ICurrentUserContext user,
    IAuditLogService audit,
    ICancellationPolicyService cancellationPolicy) : IRequestHandler<ArchivePropertyCommand>
{
    public async Task Handle(ArchivePropertyCommand request, CancellationToken ct)
    {
        var id = request.PropertyId;
        if (!user.IsAuthenticated || user.GlobalRole != GlobalUserRole.TenantStaff ||
            user.TenantId is not Guid tenantId || tenantId == Guid.Empty ||
            user.TenantStatus != TenantStatus.Active || user.StaffRole != StaffRole.Owner ||
            !user.IsTenantWide || user.PropertyId.HasValue || user.ExcludedPropertyIds.Contains(id))
        {
            throw new ForbiddenException("ERR_ARCHIVE_OWNER_REQUIRED",
                "Chỉ chủ doanh nghiệp được ngừng hoạt động chi nhánh từ chế độ toàn chuỗi.");
        }

        await using var transaction = await db.BeginTransactionAsync(ct);
        // Serialize the last-active-property decision even for legacy tenants without MAIN.
        await db.LockIdempotencyKeyAsync(tenantId, "property-archive", ct);
        var properties = db.Properties.IgnoreQueryFilters().Where(p => p.TenantId == tenantId);
        var branch = await properties.SingleOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Không tìm thấy chi nhánh.");

        if (string.Equals(branch.Code?.Trim(), "MAIN", StringComparison.OrdinalIgnoreCase))
            throw new ConflictException("ERR_ARCHIVE_MAIN", "Không thể ngừng hoạt động cơ sở chính.");
        if (branch.Status != PropertyStatus.Active)
            throw new ConflictException("ERR_ARCHIVE_INACTIVE", "Chi nhánh không ở trạng thái hoạt động.");
        if (!await properties.AnyAsync(p => p.Id != id && p.Status == PropertyStatus.Active, ct))
            throw new ConflictException("ERR_ARCHIVE_LAST", "Cần duy trì ít nhất một cơ sở đang hoạt động.");

        var rooms = db.Rooms.IgnoreQueryFilters().Where(r => r.TenantId == tenantId && r.PropertyId == id);
        var roomIds = await rooms.OrderBy(r => r.Id).Select(r => r.Id).ToListAsync(ct);
        foreach (var roomId in roomIds)
            await db.LockRoomRowAsync(roomId, tenantId, id, ct);

        var stays = db.Reservations.IgnoreQueryFilters().AsNoTracking()
            .Where(r => r.TenantId == tenantId && r.PropertyId == id);
        var payments = db.Payments.IgnoreQueryFilters().AsNoTracking()
            .Where(p => p.TenantId == tenantId && p.PropertyId == id);
        var now = DateTime.UtcNow;

        if (await rooms.AnyAsync(r => r.Status == RoomStatus.Occupied, ct) ||
            await stays.AnyAsync(r => r.Status == ReservationStatus.CheckedIn ||
                                     r.Status == ReservationStatus.Confirmed, ct))
            throw new ConflictException("ERR_ARCHIVE_STAYS", "Còn khách đang lưu trú hoặc đơn đã xác nhận.");

        var holds = await stays.Where(r => r.Status == ReservationStatus.PendingPayment).ToListAsync(ct);
        if (holds.Any(r => ReservationTimeHelper.IsBlockingReservation(r, now)))
            throw new ConflictException("ERR_ARCHIVE_HOLDS", "Còn lượt giữ phòng đang chờ thanh toán.");
        if (await db.CashierShifts.IgnoreQueryFilters().AnyAsync(s => s.TenantId == tenantId &&
            s.PropertyId == id && s.Status == CashierShiftStatus.Open, ct))
            throw new ConflictException("ERR_ARCHIVE_SHIFT", "Vui lòng chốt ca thu ngân trước khi ngừng hoạt động.");
        if (await payments.AnyAsync(p => p.Status == PaymentStatus.Pending, ct))
            throw new ConflictException("ERR_ARCHIVE_PAYMENTS", "Còn giao dịch thanh toán hoặc hoàn tiền đang xử lý.");
        if (await db.Invoices.IgnoreQueryFilters().AnyAsync(i => i.TenantId == tenantId &&
            i.Status != InvoiceStatus.Voided && i.Balance != 0 &&
            stays.Any(r => r.Id == i.ReservationId), ct))
            throw new ConflictException("ERR_ARCHIVE_BALANCE", "Còn hóa đơn chưa tất toán.");

        // Check paid cancellations even when the refund request has not yet been entered.
        var paid = payments.Where(p => p.Status == PaymentStatus.Completed &&
            (p.TransactionRef == null || !p.TransactionRef.Contains("REFUND")));
        var refunds = payments.Where(p => (p.Status == PaymentStatus.Completed || p.Status == PaymentStatus.Refunded) &&
            p.TransactionRef != null && p.TransactionRef.StartsWith("REFUND-COMPLETED-"));
        if (await stays.AnyAsync(r => r.Status == ReservationStatus.CheckedOut &&
            r.TotalAmount > paid.Where(p => p.ReservationId == r.Id).Sum(p => p.Amount), ct))
            throw new ConflictException("ERR_ARCHIVE_BALANCE", "Còn đơn đã trả phòng nhưng chưa thu đủ tiền.");

        var cancellations = await stays
            .Where(r => (r.Status == ReservationStatus.Cancelled || r.Status == ReservationStatus.PendingPayment) &&
                paid.Any(p => p.ReservationId == r.Id))
            .Select(r => new
            {
                Stay = r,
                Received = paid.Where(p => p.ReservationId == r.Id).Sum(p => p.Amount),
                Refunded = refunds.Where(p => p.ReservationId == r.Id).Sum(p => p.Amount)
            }).ToListAsync(ct);
        foreach (var item in cancellations)
        {
            var stay = item.Stay;
            var due = stay.Status == ReservationStatus.PendingPayment
                ? item.Received
                : cancellationPolicy.CalculateEstimate(stay, branch, stay.CancelledAtUtc ?? now, item.Received).RefundableAmount;
            if (due > item.Refunded)
                throw new ConflictException("ERR_ARCHIVE_REFUND", "Còn khoản hoàn tiền cho khách chưa xử lý xong.");
        }

        var previous = new { branch.Status, branch.IsPublished, branch.ReviewStatus };
        branch.Status = PropertyStatus.Inactive;
        branch.IsPublished = false;
        branch.ReviewStatus = PropertyReviewStatus.Draft;
        branch.UpdatedAtUtc = now;

        await audit.RecordActionExplicitAsync(tenantId, id, user.UserId, AuditActions.StatusToggle,
            nameof(Property), id, previous, new { branch.Status, branch.IsPublished, branch.ReviewStatus },
            user.IpAddress, ct);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }
}
