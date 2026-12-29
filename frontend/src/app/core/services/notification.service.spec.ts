import '@angular/compiler';
import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification.service';
import { TokenStorageService } from './token-storage.service';
import {
  RealtimeConnectionState,
  RealtimeNotificationContractDto,
  RealtimeNotificationTransport
} from '../../shared/components/notification-bell/notification-bell.component';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized in shared test runner
}

describe('NotificationService — Permission-Gating Regression (Week 08 P1)', () => {
  const TENANT_ID = '11111111-1111-1111-1111-111111111111';
  const PROP_A = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const PROP_B = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

  function createFakeTransport() {
    let stateHandler: ((state: RealtimeConnectionState) => void) | null = null;
    const transport: RealtimeNotificationTransport = {
      connect: vi.fn().mockResolvedValue(undefined),
      disconnect: vi.fn().mockResolvedValue(undefined),
      onEvent: () => () => {},
      onStateChange: handler => {
        stateHandler = handler;
        return () => {
          if (stateHandler === handler) stateHandler = null;
        };
      }
    };
    return {
      transport,
      emitState: (state: RealtimeConnectionState) => stateHandler?.(state)
    };
  }

  function setupService(grantedCodes: Set<string>, hasTokenStorage = true) {
    const requestedUrls: string[] = [];
    const httpMock = {
      get: vi.fn((url: string) => {
        requestedUrls.push(url);
        if (url.includes('/rooms')) {
          return of({ data: { items: [{ id: 'room-1', propertyId: PROP_A, roomNumber: '101', status: 'Dirty' }] } });
        }
        return of({ data: { items: [{ id: 'res-1', propertyId: PROP_A, guestName: 'Guest A', status: 1 }] } });
      }),
      patch: vi.fn(() => of({})),
      post: vi.fn(() => of({})),
      delete: vi.fn(() => of({}))
    };

    const tokenStorageMock = {
      getAccessToken: vi.fn(() => 'fake-access-token'),
      hasPermission: vi.fn((code: string, action = 1) => action === 1 && grantedCodes.has(code))
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        NotificationService,
        { provide: HttpClient, useValue: httpMock },
        ...(hasTokenStorage ? [{ provide: TokenStorageService, useValue: tokenStorageMock }] : [])
      ]
    });

    const service = TestBed.inject(NotificationService);
    return { service, httpMock, tokenStorageMock, requestedUrls };
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('does not restart a slow negotiation when the transport disconnects intentionally', async () => {
    vi.useFakeTimers();
    const { service } = setupService(new Set());
    const fake = createFakeTransport();
    let finish!: () => void;
    const pending = new Promise<void>(resolve => { finish = resolve; });
    vi.mocked(fake.transport.disconnect).mockImplementation(async () => fake.emitState('disconnected'));
    vi.mocked(fake.transport.connect).mockImplementation(async () => {
      fake.emitState('disconnected');
      fake.emitState('connecting');
      await pending;
    });
    service.registerTransport(fake.transport);
    const sync = service.syncContext(TENANT_ID, PROP_A, 'token');
    await vi.advanceTimersByTimeAsync(2500);
    expect(fake.transport.connect).toHaveBeenCalledTimes(1);
    finish();
    await sync;
    expect(service.connectionState()).toBe('connected');
    fake.emitState('disconnected');
    await vi.advanceTimersByTimeAsync(1100);
    expect(fake.transport.connect).toHaveBeenCalledTimes(2);
    await service.cleanupOnLogout();
  });

  it('ignores a late connection result after logout', async () => {
    const { service } = setupService(new Set());
    const fake = createFakeTransport();
    let finish!: () => void;
    vi.mocked(fake.transport.connect).mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
    service.registerTransport(fake.transport);
    const sync = service.syncContext(TENANT_ID, PROP_A, 'token');
    await Promise.resolve();
    await service.cleanupOnLogout();
    finish();
    await sync;
    expect(service.connectionState()).toBe('disconnected');
  });

  it('HOUSEKEEPER (ROOMS:Read only, no RESERVATIONS:Read) never calls /api/reservations during snapshot hydrate or reconnect', async () => {
    const { service, requestedUrls } = setupService(new Set(['DASHBOARD', 'ROOMS', 'HOUSEKEEPING']));
    const fake = createFakeTransport();
    service.registerTransport(fake.transport);
    service.enableRealtimeNotifications();

    await service.syncContext(TENANT_ID, PROP_A, 'token');
    await Promise.resolve();

    expect(requestedUrls.some(url => url.includes('/reservations'))).toBe(false);
    expect(requestedUrls.some(url => url.includes('/rooms'))).toBe(true);

    // Simulate SignalR disconnect -> reconnect
    requestedUrls.length = 0;
    fake.emitState('reconnecting');
    fake.emitState('connected');
    await Promise.resolve();

    expect(requestedUrls.some(url => url.includes('/reservations'))).toBe(false);
  });

  it('RECEPTIONIST / MANAGER with RESERVATIONS:Read and ROOMS:Read hydrates both endpoints normally', async () => {
    const { service, requestedUrls } = setupService(new Set(['RESERVATIONS', 'ROOMS', 'PAYMENTS']));
    const fake = createFakeTransport();
    service.registerTransport(fake.transport);
    service.enableRealtimeNotifications();

    await service.syncContext(TENANT_ID, PROP_A, 'token');
    await Promise.resolve();

    expect(requestedUrls.some(url => url.includes('/reservations'))).toBe(true);
    expect(requestedUrls.some(url => url.includes('/rooms'))).toBe(true);
  });

  it('fail-closed when permissions are not loaded yet (no TokenStorageService or empty grants)', async () => {
    const { service, requestedUrls } = setupService(new Set(), false);
    const fake = createFakeTransport();
    service.registerTransport(fake.transport);
    service.enableRealtimeNotifications();

    await service.syncContext(TENANT_ID, PROP_A, 'token');
    await Promise.resolve();

    expect(requestedUrls.some(url => url.includes('/reservations'))).toBe(false);
    expect(requestedUrls.some(url => url.includes('/rooms'))).toBe(false);
  });

  it('LivePropertyMonitorTransport respects permission-gating for HOUSEKEEPER on pollOnce', async () => {
    const { service, requestedUrls } = setupService(new Set(['ROOMS', 'HOUSEKEEPING']));
    service.enableLivePropertyMonitor();

    await service.syncContext(TENANT_ID, PROP_A, 'token');
    await Promise.resolve();

    expect(requestedUrls.some(url => url.includes('/reservations'))).toBe(false);
    expect(requestedUrls.some(url => url.includes('/rooms'))).toBe(true);
    await service.cleanupOnLogout();
  });

  it('switching branch context clears prior branch notifications and prevents cross-branch leakage', async () => {
    const { service } = setupService(new Set(['RESERVATIONS', 'ROOMS']));
    const fake = createFakeTransport();
    service.registerTransport(fake.transport);

    await service.syncContext(TENANT_ID, PROP_A, 'token');
    const eventA: RealtimeNotificationContractDto = {
      id: 'evt-branch-a',
      tenantId: TENANT_ID,
      propertyId: PROP_A,
      type: 'NewReservation',
      title: 'Branch A booking',
      message: 'Sensitive Branch A data',
      createdAtUtc: '2026-11-29T00:00:00Z'
    };
    service.receiveRealtimeNotification(eventA, { silent: true });
    expect(service.notifications().some(n => n.id === 'evt-branch-a')).toBe(true);

    await service.syncContext(TENANT_ID, PROP_B, 'token');
    expect(service.notifications().some(n => n.id === 'evt-branch-a')).toBe(false);
  });
});
