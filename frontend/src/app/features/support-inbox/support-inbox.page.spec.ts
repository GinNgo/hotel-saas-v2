import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { signal } from '@angular/core';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { ExperienceFlagsService } from '../../core/services/experience-flags.service';
import { SupportTicket } from '../../core/services/support-inbox.service';
import { SupportNotificationsService } from '../../core/services/support-notifications.service';
import { NotificationService } from '../../core/services/notification.service';
import { SupportRealtimeService } from '../../core/services/support-realtime.service';
import { SupportVoiceService } from '../../core/services/support-voice.service';
import { SupportInboxStore } from './support-inbox.store';
import { SupportCallStore } from './support-call.store';
import { SupportInboxPage } from './support-inbox.page';
import { callbackWindow, canCallBack, toVietnamInput } from './support-inbox.utils';

const url = environment.apiUrl + '/support/tickets';
const staff = { id: 'lan', tenantId: 'tenant', globalRole: 'TenantStaff' };
const admin = { id: 'admin', tenantId: null, globalRole: 'SuperAdmin' };
const auth = {
  currentUser$: new BehaviorSubject<typeof staff | typeof admin>(staff),
  activePropertyId: signal<string | null>('prop'),
};
const features = { support: signal(true), voice: signal(true), handover: signal(true) };
const socket = {
  connect: vi.fn(async () => {}),
  disconnect: vi.fn(async () => {}),
  changed$: new Subject<void>(),
  state: signal('connected'),
};
const voice = {
  error: signal<string | null>(null),
  failed$: new Subject<void>(),
  deviceId: 'device',
  stop: vi.fn(),
  prepare: vi.fn(async () => true),
  join: vi.fn(async () => true),
  phase: signal('ready'),
  muted: signal(false),
  playbackBlocked: signal(false),
};
const now = '2027-02-03T14:10:00.000Z';
const ticket: SupportTicket = {
  id: 'ticket',
  ownerId: 'lan',
  ownerName: 'Lan',
  adminId: 'admin',
  adminName: 'Minh',
  propertyId: 'prop',
  propertyName: 'Hải Vân',
  subject: 'Giá phòng',
  version: 4,
  unreadCount: 0,
  callback: null,
  call: null,
  createdAt: now,
  updatedAt: now,
};
const msg = {
  ticketId: ticket.id,
  id: 'm',
  senderName: 'Lan',
  senderId: 'lan',
  kind: 'Text',
  content: 'Lỗi cập nhật giá',
  createdAt: now,
};
const ringing = {
  id: 'call',
  ticketId: 'ticket',
  callerId: 'admin',
  calleeId: 'lan',
  status: 'Ringing' as const,
  createdAt: now,
  answeredAt: null,
  endedAt: null,
  expiresAt: new Date(Date.now() + 45000).toISOString(),
  callbackId: null,
};
const ok = (data: unknown) => ({ success: true, data });
const thread = url + '/ticket';
describe('SupportInboxPage', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<SupportInboxPage>;
  let page: SupportInboxPage;

  let topic: string | null = null;
  beforeEach(() => {
    topic = null;
    vi.clearAllMocks();
    auth.currentUser$.next(staff);
    auth.activePropertyId.set('prop');
    features.support.set(true);
    features.voice.set(true);
    features.handover.set(true);
    socket.state.set('connected');
    TestBed.configureTestingModule({
      imports: [SupportInboxPage],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { get queryParamMap() { return convertToParamMap({ topic }); } } } },
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: ExperienceFlagsService, useValue: features },
      ],
    }).overrideComponent(SupportInboxPage, {
      set: {
        providers: [
          SupportInboxStore,
          SupportCallStore,
          SupportNotificationsService,
          { provide: NotificationService, useValue: { info: vi.fn(), playNotificationSound: vi.fn() } },
          { provide: SupportRealtimeService, useValue: socket },
          { provide: SupportVoiceService, useValue: voice },
        ],
      },
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SupportInboxPage);
    page = fixture.componentInstance;
  });
  it('opens a draft only for the selected branch and clears it on branch change', () => {
    fixture.destroy();
    // jsdom may expose the dialog element without its native methods.
    const dialogProto = HTMLDialogElement.prototype;
    const nativeShow = Object.getOwnPropertyDescriptor(dialogProto, 'showModal');
    const nativeClose = Object.getOwnPropertyDescriptor(dialogProto, 'close');
    if (!nativeShow) Object.defineProperty(dialogProto, 'showModal', {
      configurable: true, value(this: HTMLDialogElement) { this.open = true; },
    });
    if (!nativeClose) Object.defineProperty(dialogProto, 'close', {
      configurable: true, value(this: HTMLDialogElement) { this.open = false; },
    });
    try {
      topic = 'custom-plan';
      fixture = TestBed.createComponent(SupportInboxPage);
      page = fixture.componentInstance;
      fixture.detectChanges();
      http.expectOne(url).flush(ok([]));
      fixture.detectChanges();
      expect(page.panel()).toBe('create');
      expect(page.content()).toContain('…');
      http.expectNone(req => req.method === 'POST');
      auth.activePropertyId.set('another');
      fixture.detectChanges();
      expect(page.panel()).toBeNull();
      expect(page.content()).toBe('');
      http.expectOne(url).flush(ok([]));
      http.expectNone(req => req.method === 'POST');
    } finally {
      if (!nativeShow) Reflect.deleteProperty(dialogProto, 'showModal');
      if (!nativeClose) Reflect.deleteProperty(dialogProto, 'close');
    }
  });

  function open(t = ticket) {
    fixture.detectChanges();
    http.expectOne(url).flush(ok([t]));
    page.select(t);
    http.expectOne(thread + '/messages').flush(ok([msg]));
    fixture.detectChanges();
  }

  it('finds unaccented tickets beyond the first page and combines the unread filter', () => {
    fixture.detectChanges();
    http.expectOne(url).flush(ok(Array.from({ length: 13 }, (_, index) => ({
      ...ticket, id: String(index), subject: index > 9 ? 'Đặt phòng' : 'Dịch vụ', unreadCount: index === 12 ? 2 : 0
    }))));
    expect(page.tickets.rows()).toHaveLength(10);
    page.tickets.page.set(2);
    page.query.set('dat phong');
    expect(page.tickets.current()).toBe(1);
    expect(page.results()).toHaveLength(3);
    page.filter.set('unread');
    expect(page.tickets.rows().map(t => t.id)).toEqual(['12']);
  });

  it('does not request tickets with no active branch or the feature disabled', () => {
    auth.activePropertyId.set(null);
    fixture.detectChanges();
    features.support.set(false);
    auth.activePropertyId.set('prop');
    fixture.detectChanges();
    http.expectNone(url);
    expect(socket.connect).not.toHaveBeenCalled();
  });

  it('hides other staff and property data and discards responses on switch', () => {
    fixture.detectChanges();
    http
      .expectOne(url)
      .flush(
        ok([
          ticket,
          { ...ticket, id: '2', ownerId: 'someone' },
          { ...ticket, id: '3', propertyId: 'another' },
        ]),
      );
    expect(page.s.tickets()).toEqual([ticket]);
    page.select(ticket);
    const req = http.expectOne(thread + '/messages');
    page.s.setDraft('private');
    auth.activePropertyId.set('another');
    fixture.detectChanges();
    expect(req.cancelled).toBe(true);
    expect(page.s.draft().text).toBe('');
    expect(page.s.tickets()).toEqual([]);
    expect(page.s.active()).toBeNull();
  });

  it('claims a queue entry before reading messages', () => {
    auth.currentUser$.next(admin);
    const unclaimed = { ...ticket, adminId: null };
    fixture.detectChanges();
    http.expectOne(url).flush(ok([unclaimed]));
    fixture.detectChanges();
    const support = fixture.debugElement.injector.get(SupportNotificationsService);
    expect(support.count()).toBe(1);
    http.expectNone(url + '/attention-count');
    expect(socket.connect).toHaveBeenCalledTimes(1);
    page.select(unclaimed);
    http.expectNone(thread + '/messages');
    page.s.mutate(page.api.claim(unclaimed));
    const claim = http.expectOne(thread + '/claim');
    expect(claim.request.body).toEqual({ expectedVersion: 4 });
    claim.flush(ok({ ...ticket, version: 5 }));
    fixture.detectChanges();
    expect(support.count()).toBe(0);
    http.expectOne(thread + '/messages').flush(ok([msg]));
    expect(page.s.canRead(page.s.active()!)).toBe(true);
  });

  it('uses the most recent message id when acknowledging unread messages', () => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    try {
      open({ ...ticket, unreadCount: 1 });
      const support = fixture.debugElement.injector.get(SupportNotificationsService);
      expect(support.count()).toBe(1);
      const read = http.expectOne(thread + '/read');
      expect(read.request.body).toEqual({ messageId: 'm' });
      read.flush(ok(ticket));
      fixture.detectChanges();
      expect(support.count()).toBe(0);
      expect(page.s.active()?.unreadCount).toBe(0);
    } finally {
      Reflect.deleteProperty(document, 'hidden');
    }
  });

  it('preserves the client id for retries, reconciles concurrent replies and avoids duplicate sends', () => {
    open();
    page.s.setDraft(' hello ');
    page.s.send();
    page.s.send();
    const post = http.expectOne(thread + '/messages');
    expect(post.request.body.content).toBe('hello');
    post.flush(null, { status: 503, statusText: 'unavailable' });
    expect(page.s.draft().failed).toBe(true);
    page.s.send();
    const retry = http.expectOne(thread + '/messages');
    expect(retry.request.body).toEqual(post.request.body);
    const sent = { ...msg, id: 'sent', content: 'hello' };
    retry.flush(ok(sent));
    http.expectOne(thread + '/messages?afterId=m').flush(ok([msg, { ...msg, id: 'reply' }, sent]));
    expect(page.s.messages().map((m) => m.id)).toEqual(['m', 'reply', 'sent']);
    expect(page.s.draft().text).toBe('');
  });

  it('hands over exactly one ticket with no draft or other data and clears access', () => {
    open();
    page.s.setDraft('draft');
    page.open('handover');
    http.expectOne(thread + '/staff').flush(ok([{ id: 'huy', name: 'Huy' }]));
    page.recipient.set('huy');
    page.confirm();
    const transfer = http.expectOne(thread + '/handover');
    expect(transfer.request.body).toEqual({ expectedVersion: 4, toStaffId: 'huy' });
    transfer.flush(ok({ ...ticket, ownerId: 'huy', ownerName: 'Huy', version: 5 }));
    expect(page.s.messages()).toEqual([]);
    expect(page.s.active()).toBeNull();
    expect(page.s.draft().text).toBe('');
    expect(page.s.tickets()).toEqual([]);
  });

  it('requires renewed confirmation if the schedule or owner changes while the form is open', () => {
    open();
    page.open('schedule');
    page.s.apply({ ...ticket, version: 5 });
    page.confirm();
    expect(page.stale()).toBe(true);
    http.expectNone(thread + '/callback');
    page.close();
  });

  it('does not start a call after microphone denial', async () => {
    open();
    voice.prepare.mockResolvedValueOnce(false);
    await page.calls.start(ticket);
    http.expectNone(thread + '/calls');
    expect(page.calls.busy()).toBe(false);
    expect(page.s.canRead(ticket)).toBe(true);
  });

  it('answers only on the winning device and stops on remote hangup', async () => {
    const incoming = { ...ticket, call: ringing };
    open(incoming);
    const start = page.calls.start(incoming, true);
    await Promise.resolve();
    const answer = http.expectOne(thread + '/calls/call/answer');
    expect(answer.request.body).toEqual({ expectedVersion: 4, deviceId: 'device' });
    answer.flush(ok({ ...ticket, call: { ...ringing, status: 'Active' }, version: 5 }));
    await start;
    expect(voice.join).toHaveBeenCalledWith('call', false, 'ticket');
    voice.stop.mockClear();
    page.s.apply({ ...ticket, version: 6, call: { ...ringing, status: 'Ended' } });
    fixture.detectChanges();
    expect(voice.stop).toHaveBeenCalled();
    expect(page.calls.visible()).toBeUndefined();
  });

  it('keeps pending appointments visible and cancellable during a voice outage', () => {
    auth.currentUser$.next(admin);
    features.voice.set(false);
    const startsAt = new Date(Date.now() + 60000).toISOString();
    const endsAt = new Date(Date.now() + 120000).toISOString();
    open({ ...ticket, callback: { id: 'cb', startsAt, endsAt, status: 'Pending' } });
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toMatch(/Chờ xác nhận|Pending confirmation/);
    expect(root.textContent).toMatch(/Hủy hẹn|Cancel callback/);
    expect(root.textContent).not.toMatch(/Xác nhận giờ|Confirm time/);
    expect(root.querySelector('[data-testid="support-call"]')).toBeNull();
    expect(voice.prepare).not.toHaveBeenCalled();
  });

  it('confines a callback to the confirmed window and binds it to the current version', async () => {
    auth.currentUser$.next(admin);
    const startsAt = new Date(Date.now() - 60000).toISOString();
    const endsAt = new Date(Date.now() + 60000).toISOString();
    const callback = { id: 'cb', startsAt, endsAt, status: 'Confirmed' as const };
    const booked = { ...ticket, callback };
    open(booked);
    await page.calls.start({ ...ticket, callback: { ...callback, status: 'Pending' } });
    expect(voice.prepare).not.toHaveBeenCalled();
    const start = page.calls.start(booked);
    await Promise.resolve();
    const dial = http.expectOne(thread + '/calls');
    expect(dial.request.body).toEqual({ expectedVersion: 4, deviceId: 'device', callbackId: 'cb' });
    dial.flush(ok({ ...booked, version: 5, call: { ...ringing, callbackId: 'cb' } }));
    await start;
    expect(voice.join).toHaveBeenCalledWith('call', true, 'ticket');
    page.calls.end();
    const cancel = http.expectOne(thread + '/calls/call/cancel');
    expect(cancel.request.body).toEqual({ expectedVersion: 5, deviceId: 'device' });
    cancel.flush(ok({ ...booked, version: 6 }));
    expect(page.calls.line()).toBeUndefined();
  });

  it('does not join automatically when another tab has answered', () => {
    open({ ...ticket, call: { ...ringing, status: 'Active' } });
    expect(voice.prepare).not.toHaveBeenCalled();
    expect(voice.join).not.toHaveBeenCalled();
    expect(page.calls.line()).toBeUndefined();
  });
});

describe('Callback time in Vietnam', () => {
  it('uses UTC+7 regardless of the computer timezone and validates real dates', () => {
    const start = '2027-02-04T00:00',
      end = '2027-02-04T01:00';
    const range = callbackWindow(start, end, Date.parse(now))!;
    expect(range.startsAt).toBe('2027-02-03T17:00:00.000Z');
    expect(toVietnamInput(Date.parse(range.endsAt))).toBe(end);
    expect(callbackWindow('2027-02-29T00:00', '2027-03-01T02:00', 0)).toBeNull();
    expect(callbackWindow(end, start, 0)).toBeNull();
    expect(callbackWindow(start, end, Date.parse(range.startsAt))).toBeNull();
    expect(callbackWindow(start, '2027-02-05T00:01', 0)).toBeNull();
    const cb = { ...range, id: 'one', status: 'Confirmed' as const };
    expect(canCallBack(cb, Date.parse(range.startsAt))).toBe(true);
    expect(canCallBack(cb, Date.parse(range.endsAt))).toBe(false);
    expect(canCallBack({ ...cb, status: 'Cancelled' }, Date.parse(range.startsAt))).toBe(false);
  });
});
