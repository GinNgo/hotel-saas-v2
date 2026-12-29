import { afterEach, describe, it, expect, vi } from 'vitest';
import { HubConnection, HubConnectionBuilder } from '@microsoft/signalr';
import { SignalRNotificationTransport } from './signalr-notification.transport';
import { RealtimeNotificationContractDto } from '../../shared/components/notification-bell/notification-bell.model';

interface SignalRTransportHandlers {
  handleIncomingPaymentConfirmed(
    rawPayload: unknown,
    context: { tenantId: string; propertyId: string }
  ): void;
  handleIncomingCancellationRequested(
    rawPayload: unknown,
    context: { tenantId: string; propertyId: string }
  ): void;
}

function fakeConnection() {
  return {
    start: vi.fn().mockResolvedValue(undefined), stop: vi.fn().mockResolvedValue(undefined),
    invoke: vi.fn().mockResolvedValue(undefined), on: vi.fn(), onclose: vi.fn(),
    onreconnected: vi.fn(), onreconnecting: vi.fn()
  };
}

describe('SignalRNotificationTransport reconnect', () => {
  const context = { tenantId: 'tenant', propertyId: 'A', accessToken: 'test' };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function pendingRejoin() {
    const conn = fakeConnection();
    const build = vi.spyOn(HubConnectionBuilder.prototype, 'build')
      .mockReturnValueOnce(conn as unknown as HubConnection);
    const states = vi.fn();
    const onApiError = vi.fn();
    const transport = new SignalRNotificationTransport({ onApiError });
    transport.onStateChange(states);
    await transport.connect(context);
    states.mockClear();
    onApiError.mockClear();
    let resolve!: () => void;
    let reject!: (error: Error) => void;
    conn.invoke.mockReturnValueOnce(new Promise<void>((accept, fail) => {
      resolve = accept;
      reject = fail;
    }));
    conn.onreconnecting.mock.calls[0][0]();
    const pending: Promise<void> = conn.onreconnected.mock.calls[0][0]();
    return { transport, conn, build, states, onApiError, pending, resolve, reject };
  }

  it('stays reconnecting until the server confirms branch membership', async () => {
    const { conn, states, onApiError, pending, resolve } = await pendingRejoin();
    expect(conn.invoke).toHaveBeenNthCalledWith(2, 'JoinProperty', 'A');
    expect(states.mock.calls).toEqual([['reconnecting']]);
    expect(onApiError).not.toHaveBeenCalled();
    resolve();
    await pending;
    expect(states.mock.calls).toEqual([['reconnecting'], ['connected']]);
    expect(onApiError).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('reports a denied rejoin and disconnects once for service retry', async () => {
    const { conn, states, onApiError, pending, reject } = await pendingRejoin();
    reject(new Error('forbidden'));
    await pending;
    expect(conn.stop).toHaveBeenCalledOnce();
    conn.onclose.mock.calls[0][0](new Error('closed'));
    expect(states.mock.calls).toEqual([['reconnecting'], ['disconnected']]);
    expect(onApiError).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('chi nhánh'));
  });

  it('ignores a late denial after switching branches', async () => {
    const { transport, build, states, onApiError, pending, reject } = await pendingRejoin();
    const next = fakeConnection();
    build.mockReturnValueOnce(next as unknown as HubConnection);
    await transport.connect({ ...context, propertyId: 'B' });
    states.mockClear();
    onApiError.mockClear();
    reject(new Error('old branch'));
    await pending;
    expect(states).not.toHaveBeenCalled();
    expect(onApiError).not.toHaveBeenCalled();
    expect(next.stop).not.toHaveBeenCalled();
  });

  it('ignores late success after an explicit disconnect', async () => {
    const { transport, states, onApiError, pending, resolve } = await pendingRejoin();
    await transport.disconnect();
    resolve();
    await pending;
    expect(states.mock.calls).toEqual([['reconnecting'], ['disconnected']]);
    expect(onApiError).not.toHaveBeenCalled();
  });

  it('ignores a previous join failure during another network interruption', async () => {
    const { conn, states, onApiError, pending, reject } = await pendingRejoin();
    conn.onreconnecting.mock.calls[0][0]();
    reject(new Error('interrupted'));
    await pending;
    expect(states).toHaveBeenLastCalledWith('reconnecting');
    expect(onApiError).not.toHaveBeenCalled();
    expect(conn.stop).not.toHaveBeenCalled();
  });
});

describe('SignalRNotificationTransport branch switches', () => {
  it('keeps the latest branch active when the previous stop and close arrive late', async () => {
    let finish!: () => void;
    const delayed = new Promise<void>(resolve => { finish = resolve; });
    const first = fakeConnection();
    const last = fakeConnection();
    first.stop.mockReturnValue(delayed);
    const build = vi.spyOn(HubConnectionBuilder.prototype, 'build')
      .mockReturnValueOnce(first as unknown as HubConnection)
      .mockReturnValueOnce(last as unknown as HubConnection);
    try {
      const onApiError = vi.fn();
      const transport = new SignalRNotificationTransport({ onApiError });
      const states = vi.fn();
      transport.onStateChange(states);
      const context = { tenantId: 'tenant', propertyId: 'A', accessToken: 'test' };
      await transport.connect(context);
      const switching = transport.connect({ ...context, propertyId: 'B' });
      const target = { ...context, propertyId: 'C' };
      await transport.connect(target);
      states.mockClear();
      onApiError.mockClear();
      finish();
      await switching;
      first.onclose.mock.calls[0][0](new Error('old connection'));
      await first.onreconnected.mock.calls[0][0]();
      expect(build).toHaveBeenCalledTimes(2);
      expect(states).not.toHaveBeenCalled();
      expect(onApiError).not.toHaveBeenCalled();
      expect(last.invoke).toHaveBeenCalledExactlyOnceWith('JoinProperty', 'C');
      expect(await transport.markAllAsRead(target)).toBe(true);
      await transport.disconnect();
    } finally {
      build.mockRestore();
    }
  });
});

describe('SignalRNotificationTransport VND currency formatting', () => {
  const ctx = { tenantId: 'tenant-1', propertyId: 'prop-1' };

  it('formats BookingPaymentConfirmed amount with canonical " ₫" suffix', () => {
    const transport = new SignalRNotificationTransport();
    const received: RealtimeNotificationContractDto[] = [];
    transport.onEvent((evt) => received.push(evt));

    const internal = transport as unknown as SignalRTransportHandlers;
    internal.handleIncomingPaymentConfirmed(
      {
        reservationId: 'res-101',
        confirmationCode: 'RES-101',
        guestName: 'Nguyễn Văn A',
        paidAmount: 1200000,
        paymentMethod: 'VietQR'
      },
      ctx
    );

    expect(received.length).toBe(1);
    expect(received[0].message).toContain('1.200.000 ₫');
    expect(received[0].message).not.toContain('1.200.000 đ');
  });

  it('formats BookingCancellationRequested refundableAmount with canonical " ₫" suffix', () => {
    const transport = new SignalRNotificationTransport();
    const onEventSpy = vi.fn<(evt: RealtimeNotificationContractDto) => void>();
    transport.onEvent(onEventSpy);

    const internal = transport as unknown as SignalRTransportHandlers;
    internal.handleIncomingCancellationRequested(
      {
        reservationId: 'res-102',
        confirmationCode: 'RES-102',
        guestName: 'Trần Thị B',
        refundableAmount: 850000
      },
      ctx
    );

    expect(onEventSpy).toHaveBeenCalledTimes(1);
    const event = onEventSpy.mock.calls[0][0];
    expect(event.message).toContain('850.000 ₫.');
    expect(event.message).not.toContain('850.000 đ.');
  });
});
