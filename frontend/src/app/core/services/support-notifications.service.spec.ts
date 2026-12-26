import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { ExperienceFlagsService } from './experience-flags.service';
import { NotificationService } from './notification.service';
import { SupportNotificationsService } from './support-notifications.service';
import { SupportRealtimeService } from './support-realtime.service';

describe('Support notifications outside the inbox', () => {
  const url = environment.apiUrl + '/support/tickets/attention-count';
  const admin = { id: 'admin', globalRole: 'SuperAdmin', tenantId: null };
  const staff = { id: 'staff', globalRole: 'TenantStaff', tenantId: 'tenant' };
  const user = new BehaviorSubject<typeof admin | typeof staff | null>(admin);
  const property = signal<string | null>(null);
  const enabled = signal(true);
  const socket = {
    changed$: new Subject<void>(),
    state: signal('connected'),
    connect: vi.fn(async () => {}),
    disconnect: vi.fn(async () => {}),
  };
  const alerts = { info: vi.fn(), playNotificationSound: vi.fn() };
  let support: SupportNotificationsService;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    user.next(admin);
    property.set(null);
    enabled.set(true);
    socket.state.set('connected');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        SupportNotificationsService,
        { provide: AuthService, useValue: { currentUser$: user, activePropertyId: property } },
        { provide: ExperienceFlagsService, useValue: { support: enabled } },
        { provide: NotificationService, useValue: alerts },
        { provide: SupportRealtimeService, useValue: socket },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    support = TestBed.inject(SupportNotificationsService);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  function respond(count: number) {
    http.expectOne(url).flush({ success: true, data: count });
  }

  it('shows pending tickets to a platform admin and only alerts on increases', () => {
    TestBed.tick();
    respond(2);
    expect(support.count()).toBe(2);
    expect(alerts.info).not.toHaveBeenCalled();
    for (const count of [3, 3, 2]) {
      socket.changed$.next();
      socket.changed$.next();
      vi.advanceTimersByTime(160);
      respond(count);
      expect(support.count()).toBe(count);
    }
    expect(alerts.info).toHaveBeenCalledTimes(1);
    expect(alerts.playNotificationSound).toHaveBeenCalledTimes(1);
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it('cancels stale loads and clears counts when access or property changes', () => {
    user.next(staff);
    TestBed.tick();
    http.expectNone(url);
    property.set('one');
    TestBed.tick();
    respond(4);
    socket.changed$.next();
    vi.advanceTimersByTime(160);
    const stale = http.expectOne(url);
    property.set('two');
    TestBed.tick();
    expect(stale.cancelled).toBe(true);
    expect(support.count()).toBe(0);
    respond(5);
    expect(alerts.info).not.toHaveBeenCalled();
    socket.changed$.next();
    vi.advanceTimersByTime(160);
    http.expectOne(url).flush(null, { status: 403, statusText: 'Forbidden' });
    expect(support.count()).toBe(0);
    enabled.set(false);
    TestBed.tick();
    user.next(null);
    socket.changed$.next();
    vi.advanceTimersByTime(31000);
    http.expectNone(url);
    expect(socket.disconnect).toHaveBeenCalled();
  });

  it('recovers after a failed request, even when the hub is offline', () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    try {
      TestBed.tick();
      http.expectOne(url).flush(null, { status: 503, statusText: 'Unavailable' });
      socket.state.set('offline');
      vi.advanceTimersByTime(30200);
      respond(1);
      expect(support.count()).toBe(1);
      expect(socket.connect).toHaveBeenCalledTimes(2);
    } finally {
      vi.restoreAllMocks();
    }
  });
});
