using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using HotelSaas.Application.Common.Interfaces;
using HotelSaas.Application.Reservations.DTOs;
using HotelSaas.Application.SmartLocks.Services;
using HotelSaas.Domain.Entities;
using HotelSaas.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HotelSaas.Application.Payments.Commands.ProcessVnpayIpn;

/// <summary>
/// Result DTO conforming strictly to VNPay IPN response protocol specification.
/// </summary>
public sealed record VnpayIpnResponseDto(string RspCode, string Message);

/// <summary>
/// Processes asynchronous Server-to-Server IPN notification from VNPay with checksum validation and idempotency.
/// </summary>
public sealed record ProcessVnpayIpnCommand(IDictionary<string, string> QueryParams) : IRequest<VnpayIpnResponseDto>;

public sealed class ProcessVnpayIpnCommandHandler : IRequestHandler<ProcessVnpayIpnCommand, VnpayIpnResponseDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IVnpayPaymentService _vnpayService;
    private readonly ICurrentTenantService? _tenantService;
    private readonly ICurrentPropertyService? _propertyService;
    private readonly INotificationDispatcher? _notificationDispatcher;
    private readonly ISystemMetricsRecorder? _metricsRecorder;
    private readonly ISmartLockLifecycleService _smartLockLifecycle;

    public ProcessVnpayIpnCommandHandler(
        IApplicationDbContext context,
        IVnpayPaymentService vnpayService,
        ICurrentTenantService? tenantService = null,
        ICurrentPropertyService? propertyService = null,
        INotificationDispatcher? notificationDispatcher = null,
        ISystemMetricsRecorder? metricsRecorder = null,
        ISmartLockLifecycleService? smartLockLifecycle = null)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _vnpayService = vnpayService ?? throw new ArgumentNullException(nameof(vnpayService));
        _tenantService = tenantService;
        _propertyService = propertyService;
        _notificationDispatcher = notificationDispatcher;
        _metricsRecorder = metricsRecorder;
        _smartLockLifecycle = smartLockLifecycle ?? new SmartLockLifecycleService(_context);
    }

    public async Task<VnpayIpnResponseDto> Handle(ProcessVnpayIpnCommand request, CancellationToken cancellationToken)
    {
        // 1. Verify digital signature (HMAC-SHA512)
        var verify = _vnpayService.VerifyCallback(request.QueryParams);
        if (!verify.IsSignatureValid || verify.ResponseCode == "97")
        {
            _metricsRecorder?.RecordVnpayIpnResult("97");
            return new VnpayIpnResponseDto("97", "Invalid Checksum");
        }

        if (string.IsNullOrWhiteSpace(verify.TxnRef))
        {
            _metricsRecorder?.RecordVnpayIpnResult("01");
            return new VnpayIpnResponseDto("01", "Order not found");
        }

        await using var tx = await _context.BeginTransactionAsync(cancellationToken);

        // 2. Locate reservation by TxnRef (ConfirmationCode or Id)
        var header = await _context.Reservations.IgnoreQueryFilters().AsNoTracking()
            .Where(r => r.ConfirmationCode == verify.TxnRef || r.Id.ToString() == verify.TxnRef)
            .Select(r => new { r.Id, r.TenantId, r.PropertyId })
            .FirstOrDefaultAsync(cancellationToken);

        if (header == null)
        {
            _metricsRecorder?.RecordVnpayIpnResult("01");
            return new VnpayIpnResponseDto("01", "Order not found");
        }

        if (_tenantService != null) _tenantService.TenantId = header.TenantId;
        if (_propertyService != null) _propertyService.PropertyId = header.PropertyId;

        // Read the current status only after the sweep, cancellation or reschedule has finished.
        await _context.LockReservationRowAsync(header.Id, header.TenantId, header.PropertyId, cancellationToken);
        var reservation = await _context.Reservations.IgnoreQueryFilters()
            .FirstOrDefaultAsync(r => r.Id == header.Id && r.TenantId == header.TenantId &&
                r.PropertyId == header.PropertyId, cancellationToken);
        if (reservation == null)
        {
            _metricsRecorder?.RecordVnpayIpnResult("01");
            return new VnpayIpnResponseDto("01", "Order not found");
        }

        // 4. Check for already completed transaction (Idempotency)
        var existingCompletedPayment = await _context.Payments
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.ReservationId == reservation.Id &&
                                     p.Method == PaymentMethod.VNPay &&
                                     p.TransactionRef == verify.TransactionNo &&
                                     p.Status == PaymentStatus.Completed,
                                 cancellationToken);

        if (existingCompletedPayment != null || reservation.Status == ReservationStatus.Confirmed)
        {
            _metricsRecorder?.RecordVnpayIpnResult("02");
            return new VnpayIpnResponseDto("02", "Order already confirmed");
        }

        // A late callback must never revive a released room or spend a returned voucher.
        var snapshot = ReservationSnapshotHelper.TryDeserialize(reservation.Notes);
        if (reservation.Status != ReservationStatus.PendingPayment ||
            (snapshot?.IsOnlineHold == true &&
             (!snapshot.HoldExpiresAtUtc.HasValue || snapshot.HoldExpiresAtUtc.Value <= DateTime.UtcNow)))
        {
            _metricsRecorder?.RecordVnpayIpnResult("02");
            return new VnpayIpnResponseDto("02", "Inactive or expired reservation");
        }

        // 5. Validate amount (tolerance 100 VND for rounding)
        if (Math.Abs(reservation.TotalAmount - verify.Amount) > 100m && verify.Amount < reservation.TotalAmount * 0.2m)
        {
            _metricsRecorder?.RecordVnpayIpnResult("04");
            return new VnpayIpnResponseDto("04", "Invalid amount");
        }

        // 6. Process successful transaction
        if (verify.IsSuccess)
        {
            var payment = new Payment
            {
                Id = Guid.NewGuid(),
                TenantId = reservation.TenantId,
                PropertyId = reservation.PropertyId,
                ReservationId = reservation.Id,
                Amount = verify.Amount,
                Method = PaymentMethod.VNPay,
                Status = PaymentStatus.Completed,
                TransactionRef = verify.TransactionNo ?? $"VNP-{Guid.NewGuid():N}",
                PaidAtUtc = DateTime.UtcNow
            };

            _context.Payments.Add(payment);

            // Update reservation status (PIN is strictly issued at front-desk Check-in, never on payment)
            reservation.Status = ReservationStatus.Confirmed;
            await _smartLockLifecycle.PrepareForConfirmedAsync(reservation, cancellationToken);
            reservation.UpdatedAtUtc = DateTime.UtcNow;

            await _context.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);

            // Realtime SignalR notification to hotel reception (Task A03)
            if (_notificationDispatcher != null)
            {
                try
                {
                    await _notificationDispatcher.NotifyNewReservationConfirmedAsync(
                        reservation.PropertyId.ToString(),
                        reservation.Id.ToString(),
                        reservation.ConfirmationCode,
                        reservation.GuestName,
                        "Phòng nghỉ dưỡng",
                        reservation.TotalAmount,
                        verify.Amount,
                        cancellationToken);

                    await _notificationDispatcher.NotifyBookingPaymentConfirmedAsync(
                        reservation.PropertyId.ToString(),
                        reservation.Id.ToString(),
                        reservation.ConfirmationCode,
                        reservation.GuestName,
                        reservation.TotalAmount,
                        verify.Amount,
                        "VNPay",
                        cancellationToken);
                }
                catch
                {
                    // Fail-safe: Notification error does not rollback financial settlement
                }
            }

            _metricsRecorder?.RecordVnpayIpnResult("00");
            return new VnpayIpnResponseDto("00", "Confirm Success");
        }
        else
        {
            // Record failed attempt
            var failedPayment = new Payment
            {
                Id = Guid.NewGuid(),
                TenantId = reservation.TenantId,
                PropertyId = reservation.PropertyId,
                ReservationId = reservation.Id,
                Amount = verify.Amount,
                Method = PaymentMethod.VNPay,
                Status = PaymentStatus.Failed,
                TransactionRef = verify.TransactionNo ?? $"FAIL-{Guid.NewGuid():N}",
                PaidAtUtc = null
            };

            _context.Payments.Add(failedPayment);
            await _context.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);

            _metricsRecorder?.RecordVnpayIpnResult("00");
            return new VnpayIpnResponseDto("00", "Confirm Success");
        }
    }
}
