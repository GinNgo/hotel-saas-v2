import * as signalR from '@microsoft/signalr';
import {
  RealtimeConnectionState,
  RealtimeNotificationContractDto,
  RealtimeNotificationTransport
} from '../../shared/components/notification-bell/notification-bell.model';

export interface SignalRTransportOptions {
  hubUrl?: string;
  onApiError?: (message: string | null) => void;
}

/**
 * Adapter kết nối thời gian thực qua SignalR NotificationHub (Task A03 / T01).
 * Quản lý kết nối WebSocket/LongPolling, tự động tham gia nhóm chi nhánh (JoinProperty),
 * tự động khôi phục kết nối và bắt lỗi trung thực (không báo connected giả).
 */
export class SignalRNotificationTransport implements RealtimeNotificationTransport {
  private connection: signalR.HubConnection | null = null;
  private revision = 0;
  private eventHandler: ((payload: RealtimeNotificationContractDto) => void) | null = null;
  private stateHandler: ((state: RealtimeConnectionState) => void) | null = null;
  private currentContext: { tenantId: string; propertyId: string; accessToken: string } | null = null;

  constructor(private readonly options?: SignalRTransportOptions) {}

  async connect(context: { tenantId: string; propertyId: string; accessToken: string }): Promise<void> {
    const revision = ++this.revision;
    await this.closeConnection(revision);
    if (this.revision !== revision) return;
    this.currentContext = context;

    const hubUrl = this.options?.hubUrl || '/hubs/notifications';

    this.stateHandler?.('connecting');
    this.options?.onApiError?.(null);

    const builder = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => context.accessToken || '',
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
        skipNegotiation: false
      })
      .withAutomaticReconnect([1000, 2000, 5000, 10000])
      .configureLogging(signalR.LogLevel.Warning);

    const conn = builder.build();
    this.connection = conn;

    conn.on('ReceiveNewReservation', (payload: unknown) => {
      if (this.connection !== conn) return;
      this.handleIncomingReservation(payload, context);
    });

    conn.on('ReceiveReservationStatusUpdated', (payload: unknown) => {
      if (this.connection !== conn) return;
      this.handleIncomingStatusUpdate(payload, context);
    });

    conn.on('ReceiveHousekeepingAlert', (payload: unknown) => {
      if (this.connection !== conn) return;
      this.handleIncomingHousekeeping(payload, context);
    });

    conn.on('ReceiveBookingPaymentConfirmed', (payload: unknown) => {
      if (this.connection !== conn) return;
      this.handleIncomingPaymentConfirmed(payload, context);
    });

    conn.on('ReceiveBookingCancellationRequested', (payload: unknown) => {
      if (this.connection !== conn) return;
      this.handleIncomingCancellationRequested(payload, context);
    });

    conn.on('ReceiveHoldExpired', (payload: unknown) => {
      if (this.connection !== conn) return;
      this.handleIncomingHoldExpired(payload, context);
    });

    // SignalR tái sử dụng cùng HubConnection qua nhiều lần mất mạng.
    let rejoinAttempt = 0;
    conn.onreconnecting(() => {
      if (this.connection !== conn) return;
      ++rejoinAttempt;
      this.stateHandler?.('reconnecting');
    });

    conn.onreconnected(async () => {
      if (this.connection !== conn) return;
      const attempt = ++rejoinAttempt;
      try {
        await conn.invoke('JoinProperty', context.propertyId);
      } catch {
        if (this.connection !== conn || attempt !== rejoinAttempt) return;
        // Tách kết nối lỗi trước khi NotificationService lên lịch thử lại.
        this.connection = null;
        this.currentContext = null;
        this.options?.onApiError?.('Không thể kết nối lại kênh thông báo của chi nhánh.');
        this.stateHandler?.('disconnected');
        await conn.stop().catch(() => {});
        return;
      }
      if (this.connection !== conn || attempt !== rejoinAttempt) return;
      this.stateHandler?.('connected');
      this.options?.onApiError?.(null);
    });

    conn.onclose((err?: Error) => {
      if (this.connection !== conn) return;
      ++rejoinAttempt;
      this.stateHandler?.('disconnected');
      if (err) {
        this.options?.onApiError?.(`Mất kết nối máy chủ SignalR: ${err.message || 'Lỗi mạng'}`);
      }
    });

    try {
      await conn.start();
      if (this.connection !== conn) return;
      await conn.invoke('JoinProperty', context.propertyId);
      if (this.connection !== conn) return;
      this.stateHandler?.('connected');
      this.options?.onApiError?.(null);
    } catch (err: unknown) {
      if (this.connection !== conn) return;
      this.stateHandler?.('disconnected');
      const errObj = err as { message?: string };
      const msg = `Không thể kết nối máy chủ SignalR (${errObj?.message || 'Lỗi mạng'}).`;
      this.options?.onApiError?.(msg);
      throw err;
    }
  }

  async disconnect(): Promise<void> {
    await this.closeConnection(++this.revision);
  }

  private async closeConnection(revision: number): Promise<void> {
    const conn = this.connection;
    const propertyId = this.currentContext?.propertyId;
    this.connection = null;
    this.currentContext = null;
    if (conn) {
      try {
        if (propertyId && conn.state === signalR.HubConnectionState.Connected) {
          await conn.invoke('LeaveProperty', propertyId).catch(() => {});
        }
        await conn.stop();
      } catch {
        // Bỏ qua lỗi ngắt kết nối
      }
    }
    if (revision === this.revision) this.stateHandler?.('disconnected');
  }

  onEvent(handler: (payload: RealtimeNotificationContractDto) => void): () => void {
    this.eventHandler = handler;
    return () => {
      if (this.eventHandler === handler) {
        this.eventHandler = null;
      }
    };
  }

  onStateChange(handler: (state: RealtimeConnectionState) => void): () => void {
    this.stateHandler = handler;
    return () => {
      if (this.stateHandler === handler) {
        this.stateHandler = null;
      }
    };
  }

  async markAsRead(notificationId: string): Promise<boolean> {
    if (!notificationId || !this.currentContext?.tenantId || !this.currentContext?.propertyId) {
      return false;
    }
    return true;
  }

  async markAllAsRead(context: { tenantId: string; propertyId: string }): Promise<boolean> {
    if (
      !this.currentContext ||
      context.tenantId !== this.currentContext.tenantId ||
      context.propertyId !== this.currentContext.propertyId
    ) {
      return false;
    }
    return true;
  }

  private handleIncomingReservation(rawPayload: unknown, context: { tenantId: string; propertyId: string }): void {
    if (!rawPayload || !this.eventHandler) return;
    const payload = rawPayload as Record<string, unknown>;
    const resId = String(payload['reservationId'] || payload['id'] || '');
    const code = String(payload['confirmationCode'] || resId.substring(0, 8).toUpperCase());
    const guest = String(payload['guestName'] || 'Khách đặt phòng');
    const room = String(payload['roomTypeName'] || 'Phòng lưu trú');
    const eventId = String(payload['eventId'] || (resId ? `sig-res-${resId}` : `sig-res-${code}`));
    const targetRoute = `/reservations?code=${encodeURIComponent(code)}${resId ? '&reservationId=' + encodeURIComponent(resId) : ''}`;

    this.eventHandler({
      id: eventId,
      tenantId: context.tenantId,
      propertyId: String(payload['propertyId'] || context.propertyId),
      type: 'NewReservation',
      title: 'Có đơn đặt phòng mới',
      message: `Khách ${guest} vừa hoàn tất đặt ${room} (Mã: #${code}).`,
      createdAtUtc: String(payload['createdAtUtc'] || new Date().toISOString()),
      isRead: false,
      metadata: {
        reservationId: resId,
        confirmationCode: code,
        guestName: guest,
        targetRoute
      }
    });
  }

  private handleIncomingStatusUpdate(rawPayload: unknown, context: { tenantId: string; propertyId: string }): void {
    if (!rawPayload || !this.eventHandler) return;
    const payload = rawPayload as Record<string, unknown>;
    const resId = String(payload['reservationId'] || payload['id'] || '');
    const code = String(payload['confirmationCode'] || resId.substring(0, 8).toUpperCase());
    const newStatus = String(payload['newStatus'] || '');
    const isCancel = newStatus === 'Cancelled';
    const eventId = String(payload['eventId'] || `sig-status-${resId || code}-${newStatus}`);
    const targetRoute = `/reservations?code=${encodeURIComponent(code)}${resId ? '&reservationId=' + encodeURIComponent(resId) : ''}`;

    this.eventHandler({
      id: eventId,
      tenantId: context.tenantId,
      propertyId: String(payload['propertyId'] || context.propertyId),
      type: isCancel ? 'ReservationCancelled' : 'NewReservation',
      title: isCancel ? 'Đơn đặt phòng bị hủy' : 'Cập nhật trạng thái đặt phòng',
      message: isCancel
        ? `Đơn đặt phòng #${code} vừa chuyển sang trạng thái Đã hủy.`
        : `Đơn đặt phòng #${code} đã cập nhật sang trạng thái ${newStatus}.`,
      createdAtUtc: String(payload['updatedAtUtc'] || new Date().toISOString()),
      isRead: false,
      metadata: {
        reservationId: resId,
        confirmationCode: code,
        targetRoute
      }
    });
  }

  private handleIncomingHousekeeping(rawPayload: unknown, context: { tenantId: string; propertyId: string }): void {
    if (!rawPayload || !this.eventHandler) return;
    const payload = rawPayload as Record<string, unknown>;
    const roomNumber = String(payload['roomNumber'] || '');
    const roomStatus = String(payload['roomStatus'] || '');
    const isClean = roomStatus === 'Clean';
    const updatedAt = String(payload['updatedAtUtc'] || new Date().toISOString());
    const eventId = String(payload['eventId'] || `sig-housekeeping-${roomNumber}-${roomStatus}-${updatedAt}`);
    const targetRoute = `/housekeeping${roomNumber ? '?room=' + encodeURIComponent(roomNumber) : ''}`;

    this.eventHandler({
      id: eventId,
      tenantId: context.tenantId,
      propertyId: String(payload['propertyId'] || context.propertyId),
      type: isClean ? 'RoomCleaningCompleted' : 'RoomNeedsCleaning',
      title: isClean ? 'Phòng đã dọn xong' : 'Phòng cần dọn',
      message: String(
        payload['message'] ||
          (isClean
            ? `Phòng ${roomNumber} đã dọn dẹp hoàn tất và sẵn sàng đón khách.`
            : `Phòng ${roomNumber} đang ở trạng thái ${roomStatus}.`)
      ),
      createdAtUtc: updatedAt,
      isRead: false,
      metadata: {
        roomNumber,
        targetRoute
      }
    });
  }

  private handleIncomingPaymentConfirmed(rawPayload: unknown, context: { tenantId: string; propertyId: string }): void {
    if (!rawPayload || !this.eventHandler) return;
    const payload = rawPayload as Record<string, unknown>;
    const resId = String(payload['reservationId'] || payload['id'] || '');
    const code = String(payload['confirmationCode'] || resId.substring(0, 8).toUpperCase());
    const guest = String(payload['guestName'] || 'Khách đặt phòng');
    const amount = Number(payload['paidAmount'] ?? payload['amount'] ?? 0);
    const method = String(payload['paymentMethod'] || '');
    const txRef = payload['transactionReference'] ? String(payload['transactionReference']) : undefined;
    const eventId = String(payload['eventId'] || `evt-pay-${code}`);
    const targetRoute = amount > 0
      ? `/payments?tab=cashier&code=${encodeURIComponent(code)}${resId ? '&reservationId=' + encodeURIComponent(resId) : ''}`
      : `/reservations?code=${encodeURIComponent(code)}${resId ? '&reservationId=' + encodeURIComponent(resId) : ''}`;

    const message = amount > 0
      ? `Khách ${guest} vừa thanh toán ${amount.toLocaleString('vi-VN')} ₫ (Mã: #${code}${method ? ', PT: ' + method : ''}).`
      : `Đơn #${code} (${guest}) đã được xác nhận thanh toán thành công.`;

    this.eventHandler({
      id: eventId,
      tenantId: context.tenantId,
      propertyId: String(payload['propertyId'] || context.propertyId),
      type: 'BookingPaymentConfirmed',
      title: 'Thanh toán đặt phòng thành công',
      message,
      createdAtUtc: String(payload['createdAtUtc'] || payload['confirmedAtUtc'] || new Date().toISOString()),
      isRead: false,
      metadata: {
        reservationId: resId,
        confirmationCode: code,
        guestName: guest,
        amount,
        paymentMethod: method,
        transactionReference: txRef,
        targetRoute
      }
    });
  }

  private handleIncomingCancellationRequested(rawPayload: unknown, context: { tenantId: string; propertyId: string }): void {
    if (!rawPayload || !this.eventHandler) return;
    const payload = rawPayload as Record<string, unknown>;
    const resId = String(payload['reservationId'] || payload['id'] || '');
    const code = String(payload['confirmationCode'] || resId.substring(0, 8).toUpperCase());
    const guest = String(payload['guestName'] || 'Khách đặt phòng');
    const reason = String(payload['reason'] || 'Hủy đặt phòng');
    const refundableAmount = Number(payload['refundableAmount'] || 0);
    const eventId = String(payload['eventId'] || `evt-cancel-${code}`);
    const targetRoute = refundableAmount > 0
      ? `/payments?tab=refunds&code=${encodeURIComponent(code)}${resId ? '&reservationId=' + encodeURIComponent(resId) : ''}`
      : `/reservations?code=${encodeURIComponent(code)}${resId ? '&reservationId=' + encodeURIComponent(resId) : ''}`;

    this.eventHandler({
      id: eventId,
      tenantId: context.tenantId,
      propertyId: String(payload['propertyId'] || context.propertyId),
      type: 'BookingCancellationRequested',
      title: 'Yêu cầu hủy đặt phòng',
      message: `Đơn #${code} (${guest}) đã bị hủy. ${
        refundableAmount > 0
          ? 'Hoàn tiền dự kiến: ' + refundableAmount.toLocaleString('vi-VN') + ' ₫.'
          : 'Không hoàn tiền.'
      }`,
      createdAtUtc: String(payload['createdAtUtc'] || payload['cancelledAtUtc'] || new Date().toISOString()),
      isRead: false,
      metadata: {
        reservationId: resId,
        confirmationCode: code,
        guestName: guest,
        cancellationReason: reason,
        refundableAmount,
        targetRoute
      }
    });
  }

  private handleIncomingHoldExpired(rawPayload: unknown, context: { tenantId: string; propertyId: string }): void {
    if (!rawPayload || !this.eventHandler) return;
    const payload = rawPayload as Record<string, unknown>;
    const resId = String(payload['reservationId'] || payload['id'] || '');
    const code = String(payload['confirmationCode'] || resId.substring(0, 8).toUpperCase());
    const eventId = String(payload['eventId'] || `evt-holdexp-${code}`);
    const holdExpiresAtUtc = payload['holdExpiresAtUtc'] ? String(payload['holdExpiresAtUtc']) : undefined;
    const targetRoute = `/reservations?view=timeline&code=${encodeURIComponent(code)}${resId ? '&reservationId=' + encodeURIComponent(resId) : ''}`;

    this.eventHandler({
      id: eventId,
      tenantId: context.tenantId,
      propertyId: String(payload['propertyId'] || context.propertyId),
      type: 'HoldExpired',
      title: 'Giữ phòng trực tuyến đã hết hạn',
      message: `Đơn giữ phòng #${code} đã quá thời gian giữ chỗ (15 phút) và được hệ thống giải phóng tự động.`,
      createdAtUtc: String(payload['createdAtUtc'] || payload['expiredAtUtc'] || new Date().toISOString()),
      isRead: false,
      metadata: {
        reservationId: resId,
        confirmationCode: code,
        holdExpiresAtUtc,
        targetRoute
      }
    });
  }
}

