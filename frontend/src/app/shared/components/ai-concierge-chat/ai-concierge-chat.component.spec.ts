import '@angular/compiler';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { Router, provideRouter } from '@angular/router';
import { JSDOM } from 'jsdom';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiChatResponse, SuggestedRoomCardDto } from '../../../core/models/ai.model';
import { GuestConversationsService } from '../../../core/services/guest-conversations.service';
import { AiService } from '../../../core/services/ai.service';
import { AiConciergeChatComponent } from './ai-concierge-chat.component';

if (typeof document === 'undefined') {
  const { window } = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // The Angular test runner can initialize the shared environment first.
}

@Component({ standalone: true, template: '' })
class BookingRouteStub {}

describe('AiConciergeChatComponent', () => {
  const sendChatMessage = vi.fn<AiService['sendChatMessage']>();
  const item = { id: 'thread', title: 'Đà Nẵng', expiresAt: '2099-12-31T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' };
  const api = {
    booking: vi.fn<GuestConversationsService['booking']>(),
    create: vi.fn<GuestConversationsService['create']>(),
    list: vi.fn<GuestConversationsService['list']>(),
    send: vi.fn<GuestConversationsService['send']>(),
    messages: vi.fn<GuestConversationsService['messages']>(),
    delete: vi.fn<GuestConversationsService['delete']>(),
  };

  function login(id = 'guest-a'): void {
    fixture.componentRef.setInput('saveHistory', true);
    fixture.componentRef.setInput('accountKey', id);
    fixture.detectChanges();
  }

  let fixture: ComponentFixture<AiConciergeChatComponent>;
  let root: HTMLElement;

  const room: SuggestedRoomCardDto = {
    roomTypeId: 'room-deluxe',
    roomTypeName: 'Deluxe',
    propertySlug: 'luxestay-da-lat',
    propertyName: 'LuxeStay Đà Lạt',
    propertyId: 'property-id',
    city: 'Đà Lạt',
    address: 'Đà Lạt',
    description: 'Phòng hướng núi',
    standardOccupancy: 2,
    maxOccupancy: 4,
    basePriceNight: 900000,
    imageUrl: '/images/rooms/deluxe.jpg',
    availableRooms: 2,
    nightlyPrice: 800000,
    estimatedPrice: 1600000,
    bedType: 'Giường đôi',
    squareMeters: 28,
    matchReason: 'Phù hợp cho 3 khách',
  };

  const reply: AiChatResponse = {
    text: 'Đã tìm được phòng phù hợp.',
    groundingChunks: [],
    recommendedRooms: [],
    extractedFilters: {},
    modelUsed: 'gemini-2.5-flash',
    isFallback: false,
  };

  const bookingParams = {
    roomTypeId: room.roomTypeId,
    checkInDate: '2099-12-24',
    checkOutDate: '2099-12-26',
    guests: '3',
    rentalType: 'Overnight',
  };

  function getElement<T extends HTMLElement>(selector: string): T {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing element: ${selector}`);
    return element;
  }

  function enterMessage(message: string): void {
    const input = getElement<HTMLTextAreaElement>('textarea');
    input.value = message;
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    fixture.detectChanges();
  }

  function submitMessage(message: string): void {
    enterMessage(message);
    getElement<HTMLButtonElement>('button[aria-label="Gửi tin nhắn"]').click();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    vi.resetAllMocks();
    api.create.mockReturnValue(of(item));
    api.list.mockReturnValue(of([item]));
    api.delete.mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      imports: [AiConciergeChatComponent],
      providers: [
        provideRouter([
          { path: 'booking', component: BookingRouteStub },
          { path: 'booking/explore', component: BookingRouteStub },
          { path: 'booking/properties/:slug', component: BookingRouteStub },
          { path: 'booking/lookup', component: BookingRouteStub },
          { path: 'booking/status/:token', component: BookingRouteStub },
          { path: 'booking/hold', component: BookingRouteStub },
        ]),
        { provide: GuestConversationsService, useValue: api },
        { provide: AiService, useValue: { sendChatMessage } },
      ],
    });
    fixture = TestBed.createComponent(AiConciergeChatComponent);
    root = fixture.nativeElement;
    fixture.detectChanges();
    const trigger = getElement<HTMLButtonElement>('button[aria-haspopup="dialog"]');
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('escapes HTML before supporting bold, bulleted and numbered Markdown', () => {
    const rawMarkup = `<img src="invalid" title='ảnh'> & &lt;i&gt;`;
    sendChatMessage.mockReturnValue(of({
      ...reply,
      text: `**${rawMarkup}**\n- Chi tiết **đậm**\n1. Mục số`,
    }));

    submitMessage('Tư vấn đặt phòng');

    const log = getElement('[role="log"]');
    expect(log.querySelector('img, i[title]')).toBeNull();
    expect(log.querySelector('strong')?.textContent).toBe(rawMarkup);
    expect(log.querySelector('ul li strong')?.textContent).toBe('đậm');
    expect(log.querySelector('ol li')?.textContent).toBe('Mục số');
  });

  it.each([
    { modelUsed: 'gemini-2.5-flash', isFallback: false },
    { modelUsed: 'rule-fallback', isFallback: true },
  ])('renders bookable room cards with $modelUsed and navigates with the quoted stay', async metadata => {
    const router = TestBed.inject(Router);
    sendChatMessage.mockReturnValue(of({
      ...reply,
      ...metadata,
      recommendedRooms: [room],
      extractedFilters: {
        checkIn: bookingParams.checkInDate,
        checkOut: bookingParams.checkOutDate,
        minGuests: Number(bookingParams.guests),
        rentalType: metadata.isFallback ? 2 : 'Overnight',
      },
    }));

    submitMessage('Phòng Đà Lạt cho 3 khách');

    const card = getElement('article');
    expect(card.textContent).toContain('Deluxe');
    expect(card.textContent).toContain('Còn 2 phòng');
    expect(card.textContent).toContain('800.000 ₫');
    expect(card.textContent).toContain('1.600.000 ₫');
    expect(card.textContent).toContain('Giường đôi');
    expect(card.textContent).toContain('28 m²');
    expect(card.textContent).toContain(room.matchReason);
    expect(card.querySelector('img')?.getAttribute('src')).toBe(room.imageUrl);

    const details = getElement<HTMLAnchorElement>('article a[href^="/booking/properties/"]');
    const hold = getElement<HTMLAnchorElement>('article a[href^="/booking/hold"]');
    expect(details.textContent).toContain('Xem chi tiết');
    expect(hold.textContent).toContain('Giữ phòng ngay');

    details.click();
    await fixture.whenStable();
    expect(router.url.split('?')[0]).toBe(`/booking/properties/${room.propertySlug}`);
    expect(router.parseUrl(router.url).queryParams).toEqual(bookingParams);

    fixture.detectChanges();
    getElement<HTMLButtonElement>('button[aria-haspopup="dialog"]').click();
    fixture.detectChanges();
    getElement<HTMLAnchorElement>('article a[href^="/booking/hold"]').click();
    await fixture.whenStable();
    expect(router.url.split('?')[0]).toBe('/booking/hold');
    expect(router.parseUrl(router.url).queryParams).toEqual({ ...bookingParams, propertySlug: room.propertySlug });
  });

  it('uses the next day for a partial stay and a neutral thumbnail when inventory has no photo', () => {
    sendChatMessage.mockReturnValue(of({
      ...reply,
      recommendedRooms: [{ ...room, imageUrl: null, availableRooms: null }],
      extractedFilters: { checkIn: '2099-12-24' },
    }));

    submitMessage('Tìm phòng ngày 24 tháng 12');

    expect(root.querySelector('article a[href^="/booking/hold"]')).toBeNull();
    const details = getElement<HTMLAnchorElement>('article a[href^="/booking/properties/"]');
    const params = TestBed.inject(Router).parseUrl(details.getAttribute('href') ?? '').queryParams;
    expect(params).toEqual({ ...bookingParams, checkOutDate: '2099-12-25', guests: '2' });
    const card = getElement('article');
    expect(card.querySelector('img')).toBeNull();
    expect(card.querySelector('.pi-image')).not.toBeNull();
    expect(card.textContent).not.toContain('Còn');
  });

  it('shows the hourly package and takes the guest to time selection without quoting a night or holding', () => {
    sendChatMessage.mockReturnValue(of({
      ...reply,
      recommendedRooms: [{
        ...room, nightlyPrice: null, availableRooms: null, estimatedPrice: null, distanceFormatted: '850 m',
        hourlyPackage: { rateDate: '2099-12-24', firstHours: 3, firstHoursPrice: 290000, additionalHourPrice: 50000 },
      }],
      extractedFilters: { rentalType: 1, checkIn: '2099-12-24' },
    }));
    submitMessage('Thuê theo giờ');
    const card = getElement('article');
    expect(card.textContent).toContain('290.000 ₫ / 3 giờ đầu');
    expect(card.textContent).toContain('50.000 ₫ / giờ tiếp theo');
    expect(card.textContent).toContain('Bảng giá ngày 24/12/2099');
    expect(card.textContent).toContain('850 m');
    expect(card.textContent).not.toContain('800.000');
    expect(card.querySelector('a[href^="/booking/hold"]')).toBeNull();
    const link = getElement<HTMLAnchorElement>('article a');
    expect(link.textContent).toContain('Kiểm tra phòng trống');
    expect(TestBed.inject(Router).parseUrl(link.getAttribute('href') ?? '').queryParams).toEqual({
      ...bookingParams, rentalType: 'Hourly', checkOutDate: '2099-12-24', durationHours: '3', guests: '2',
    });
  });

  it('compares the night rate from the same hourly schedule without inferring a stay total', () => {
    sendChatMessage.mockReturnValue(of({
      ...reply,
      recommendedRooms: [{
        ...room, nightlyPrice: 950000, availableRooms: null, estimatedPrice: null,
        hourlyPackage: { rateDate: '2099-12-24', firstHours: 2, firstHoursPrice: 250000, additionalHourPrice: 75000 },
      }],
      extractedFilters: { rentalType: 1, checkIn: '2099-12-24' },
    }));
    submitMessage('Báo giá theo đêm và theo giờ');
    const card = getElement('article');
    expect(card.textContent).toContain('250.000 ₫ / 2 giờ đầu');
    expect(card.textContent).toContain('950.000 ₫ / đêm tham khảo');
    expect(card.textContent).not.toContain('Tổng ước tính');
    expect(card.querySelector('a[href^="/booking/hold"]')).toBeNull();
  });

  it.each([{ availableRooms: 0 }, { availableRooms: 1, estimatedPrice: null }])('requires both availability and a quote before presenting a hold', partial => {
    sendChatMessage.mockReturnValue(of({
      ...reply, recommendedRooms: [{ ...room, ...partial }],
      extractedFilters: { checkIn: '2099-12-24', checkOut: '2099-12-26' },
    }));
    submitMessage('Còn phòng không?');
    expect(root.querySelector('article a[href^="/booking/hold"]')).toBeNull();
    expect(getElement('article').textContent).not.toContain('Tổng ước tính');
  });

  const mascot = () => getElement('[data-testid="ai-chat-header"] app-ai-lantern');

  it('keeps one accessible chat log and signals greeting, typing, lookup and response with the lantern', () => {
    const response = new Subject<AiChatResponse>();
    sendChatMessage.mockReturnValue(response);
    expect(mascot().getAttribute('aria-hidden')).toBe('true');
    expect(mascot().querySelectorAll('.lid')).toHaveLength(2);
    expect(root.querySelector('[role="log"] .lid')).toBeNull();
    expect(mascot().getAttribute('data-mood')).toBe('welcome');
    expect(root.querySelectorAll('[role="log"]')).toHaveLength(1);
    enterMessage('Đà Lạt');
    expect(mascot().getAttribute('data-mood')).toBe('listening');
    getElement<HTMLButtonElement>('button[aria-label="Gửi tin nhắn"]').click();
    fixture.detectChanges();
    expect(mascot().getAttribute('data-mood')).toBe('thinking');
    const log = getElement('[role="log"]');
    expect(log.textContent).toContain('Mình đang xem');
    const partial = sendChatMessage.mock.calls.at(-1)?.[3];
    partial?.('Đang viết');
    fixture.detectChanges();
    expect(log.textContent).toContain('Đang viết');
    expect(log.textContent).not.toContain('Mình đang xem');
    expect(log.getAttribute('aria-busy')).toBe('true');
    expect(mascot().getAttribute('data-mood')).toBe('listening');
    partial?.('Đang viết thêm');
    fixture.detectChanges();
    expect(log.textContent?.split('Đang viết')).toHaveLength(2);
    expect(log.querySelector('article')).toBeNull();
    response.next(reply);
    response.complete();
    fixture.detectChanges();
    expect(log.textContent).not.toContain('Đang viết');
    expect(log.textContent).toContain(reply.text);
    expect(log.getAttribute('aria-busy')).toBe('false');
    expect(mascot().getAttribute('data-mood')).toBe('delighted');
    getElement<HTMLButtonElement>('[data-testid="ai-chat-new"]').click();
    fixture.detectChanges();
    expect(mascot().getAttribute('data-mood')).toBe('welcome');
  });

  it('retries the same request without adding another guest bubble', () => {
    const guestMessage = 'Tìm phòng phù hợp';
    sendChatMessage.mockReturnValueOnce(throwError(() => new Error('Network unavailable'))).mockReturnValueOnce(of(reply));

    submitMessage(guestMessage);
    expect(mascot().getAttribute('data-mood')).toBe('concerned');
    const retry = Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(button => button.textContent?.trim() === 'Thử lại');
    expect(retry).toBeDefined();
    retry?.click();
    fixture.detectChanges();

    expect(sendChatMessage.mock.calls).toEqual([[guestMessage, [], undefined, expect.any(Function)], [guestMessage, [], undefined, expect.any(Function)]]);
    const thread = getElement('[role="log"]').textContent ?? '';
    expect(thread.split(guestMessage)).toHaveLength(2);
    expect(thread).toContain(reply.text);
    expect(thread).not.toContain('Thử lại');
    expect(mascot().getAttribute('data-mood')).toBe('delighted');
  });

  it('limits messages to 500 characters and displays the character count', () => {
    const input = getElement<HTMLTextAreaElement>('textarea');
    expect(input.maxLength).toBe(500);
    enterMessage('Đà Lạt');
    expect(getElement('#ai-chat-character-count').textContent).toContain('6/500 ký tự');
  });

  it('scrolls on loading and when the assistant reply is rendered', async () => {
    const response = new Subject<AiChatResponse>();
    sendChatMessage.mockReturnValue(response);
    const thread = getElement('[role="log"]');
    Object.defineProperty(thread, 'scrollHeight', { configurable: true, value: 300 });

    submitMessage('Tìm phòng Deluxe');
    await fixture.whenStable();
    expect(thread.scrollTop).toBe(300);
    Object.defineProperty(thread, 'scrollHeight', { configurable: true, value: 500 });
    response.next(reply);
    response.complete();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(thread.scrollTop).toBe(500);
  });

  it('closes on Escape and restores focus to the button opening the dialog', async () => {
    const dialog = getElement('[role="dialog"]');
    const input = getElement<HTMLTextAreaElement>('textarea');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(getElement('[role="log"]').getAttribute('aria-live')).toBe('polite');
    expect(document.activeElement).toBe(getElement('button[aria-label="Đóng khung chat"]'));
    input.focus();
    expect(document.activeElement).toBe(input);

    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(getElement('button[aria-haspopup="dialog"]'));
  });

  it('renders an Indochine Jade FAB pill with the welcoming concierge and label from xl', async () => {
    getElement<HTMLButtonElement>('button[aria-label="Đóng khung chat"]').click();
    fixture.detectChanges();
    await fixture.whenStable();

    const fab = getElement<HTMLButtonElement>('[data-testid="ai-fab"]');
    expect(fab.getAttribute('aria-label')).toBe('Mở Trợ lý AI LuxeStay');
    expect(fab.className).toContain('w-12');
    expect(fab.className).toContain('h-12');
    expect(fab.className).toContain('rounded-full');
    expect(fab.className).toContain('xl:w-auto');
    expect(fab.className).toContain('xl:h-auto');
    expect(fab.className).toContain('xl:px-3.5');
    expect(fab.className).toContain('xl:py-2.5');
    expect(fab.className).toContain('bg-[var(--brand-primary)]');
    expect(fab.className).toContain('text-[var(--brand-primary-fg)]');
    expect(fab.className).not.toContain('bg-slate-900');
    expect(fab.querySelector('app-ai-lantern')?.getAttribute('data-mood')).toBe('welcome');
    expect(fab.querySelectorAll('.lid')).toHaveLength(2);
    expect(fab.querySelector('i.pi')).toBeNull();

    const label = getElement('[data-testid="ai-fab-label"]');
    expect(label.className).toContain('hidden xl:inline');
    expect(label.className).toContain('whitespace-nowrap');
    expect(label.textContent?.trim()).toBe('Trợ lý AI');
    expect(root.textContent).not.toContain('Hotel SaaS');

    // The fixed anchor lets taps fall through around the FAB and uses the safe-area offset class.
    const anchor = getElement('[data-testid="ai-fab-container"]');
    expect(anchor.className).toContain('ai-fab-anchor');
    expect(anchor.className).toContain('pointer-events-none');
    expect(anchor.className).toContain('z-30');
    expect(anchor.className).not.toContain('z-50');
    expect(fab.className).toContain('pointer-events-auto');

    fab.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(anchor.className).toContain('bottom-3');
    expect(anchor.className).toContain('right-3');
    expect(anchor.className).toContain('sm:bottom-3');
    expect(anchor.className).toContain('sm:right-6');
    expect(anchor.className).toContain('z-50');
  });

  it('raises the closed AI FAB above map controls on /booking/explore while preserving open chat access across routes', async () => {
    getElement<HTMLButtonElement>('button[aria-label="Đóng khung chat"]').click();
    fixture.detectChanges();
    await fixture.whenStable();

    const router = TestBed.inject(Router);
    for (const url of ['/booking', '/booking/properties/luxestay-da-lat', '/booking/lookup', '/booking/status/tok-123']) {
      await router.navigateByUrl(url);
      fixture.detectChanges();
      await fixture.whenStable();
      const fab = getElement('[data-testid="ai-fab"]');
      expect(fab.className).toContain('flex');
      expect(fab.className).not.toContain('hidden');
    }

    await router.navigateByUrl('/booking/explore?rentalType=Daily');
    fixture.detectChanges();
    await fixture.whenStable();
    const exploreFab = getElement('[data-testid="ai-fab"]');
    expect(exploreFab.className).toContain('explore');
    expect(exploreFab.className).toContain('flex');

    exploreFab.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(root.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('supports docked header mode (showFloatingTrigger=false) with bottom-right dialog anchor and focus restoration to external trigger (F10)', async () => {
    getElement<HTMLButtonElement>('button[aria-label="Đóng khung chat"]').click();
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentRef.setInput('showFloatingTrigger', false);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(root.querySelector('[data-testid="ai-fab"]')).toBeNull();
    expect(root.querySelector('[data-testid="ai-fab-container"]')).toBeNull();

    const externalBtn = document.createElement('button');
    externalBtn.type = 'button';
    externalBtn.textContent = 'Trợ lý AI';
    document.body.appendChild(externalBtn);

    fixture.componentInstance.toggle(externalBtn);
    fixture.detectChanges();
    await fixture.whenStable();

    const anchor = getElement('[data-testid="ai-fab-container"]');
    expect(anchor.className).toContain('bottom-3');
    expect(anchor.className).toContain('right-3');
    expect(anchor.className).toContain('sm:bottom-3');
    expect(anchor.className).toContain('sm:right-6');
    expect(anchor.className).toContain('z-50');
    expect(anchor.className).not.toContain('top-20');
    const dialog = getElement('[role="dialog"]');
    expect(dialog.className).toContain('max-w-[calc(100vw-1.5rem)]');
    expect(dialog.className).toContain('sm:w-[400px]');

    fixture.componentInstance.toggle(externalBtn);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(externalBtn);
    externalBtn.remove();
  });

  it('renders single-line unclipped mobile input, wrapped unclipped quick-prompt chips, zero-FOUT inline SVGs, concise subtitle, and >=12px tabular timestamps (F9, F10, F17)', () => {
    const header = getElement('[data-testid="ai-chat-header"]');
    expect(header.className).toContain('bg-[var(--brand-primary)]');
    expect(header.className).toContain('text-[var(--brand-primary-fg)]');
    expect(header.className).not.toContain('from-teal-800');
    expect(header.className).not.toContain('to-slate-900');
    expect(header.textContent).toContain('Phòng & điểm đến');
    expect(header.querySelector('app-ai-lantern')?.getAttribute('data-mood')).toBe('welcome');
    expect(header.querySelectorAll('button svg')).toHaveLength(2);
    expect(header.querySelector('i.pi')).toBeNull();

    const input = getElement<HTMLTextAreaElement>('textarea');
    expect(input.getAttribute('placeholder')).toBe('Hỏi về điểm đến, phòng…');
    expect(input.className).toContain('overflow-y-hidden');

    const sendBtn = getElement<HTMLButtonElement>('button[aria-label="Gửi tin nhắn"]');
    expect(sendBtn.querySelector('svg')).not.toBeNull();
    expect(sendBtn.querySelector('i.pi')).toBeNull();

    const promptsBar = getElement('[data-testid="ai-quick-prompts"]');
    expect(promptsBar.className).toContain('flex-wrap');
    expect(promptsBar.className).toContain('gap-1.5');
    expect(promptsBar.className).not.toContain('flex-nowrap');
    expect(promptsBar.className).not.toContain('overflow-x-auto');
    expect(promptsBar.querySelector('svg')).not.toBeNull();
    expect(promptsBar.querySelector('i.pi')).toBeNull();
    expect(root.querySelector('[data-testid="ai-quick-prompts-fade"]')).toBeNull();

    // Cognitive Load <= 4: 1 GPS button + 3 top quick prompt pills = 4 total buttons max
    const allStripButtons = Array.from(promptsBar.querySelectorAll('button'));
    expect(allStripButtons.length).toBeLessThanOrEqual(4);
    const promptButtons = allStripButtons.slice(1);
    expect(promptButtons.length).toBe(3);
    expect(promptButtons.map((b) => b.textContent?.trim())).toEqual([
      'Đà Lạt dưới 1 triệu',
      'Đà Nẵng gần biển',
      'Phòng theo giờ TP.HCM',
    ]);

    const timestamp = getElement('[data-testid="ai-msg-timestamp"]');
    expect(timestamp.className).toContain('text-xs');
    expect(timestamp.className).toContain('tabular-nums');
    expect(timestamp.className).not.toContain('text-[9px]');
    expect(root.innerHTML).not.toMatch(/\bindigo-|\bemerald-/);

    sendChatMessage.mockReturnValue(of(reply));
    submitMessage('Tìm phòng Đà Lạt');
    expect(root.querySelector('[data-testid="ai-quick-prompts"]')).toBeNull();
  });

  it('keeps draft and position while enlarging a curated destination and a room photo', async () => {
    sendChatMessage.mockReturnValue(of({ ...reply, recommendedRooms: [room], destinationImages: [
      { slug: 'da-nang', url: '/images/danang-ocean-suites.webp', alt: 'Bờ biển', source: 'LuxeStay', illustrative: true },
      { slug: 'unsafe', url: '//other.test/foo.jpg', alt: 'offsite', source: 'Offsite', illustrative: false },
    ] }));
    submitMessage('Đà Nẵng');
    enterMessage('Hỏi thêm');
    await fixture.whenStable();
    const log = getElement('[role="log"]');
    log.scrollTop = 62;
    expect(log.querySelectorAll('figure')).toHaveLength(1);
    expect(log.textContent).toContain('Ảnh minh họa');
    for (const selector of ['[data-testid="ai-destination-image"]', 'article button']) {
      const opener = getElement<HTMLButtonElement>(selector);
      opener.click();
      fixture.detectChanges();
      await fixture.whenStable();
      const preview = getElement('[data-testid="ai-image-preview"]');
      expect(preview.querySelector('img')?.src).toBe(opener.querySelector('img')?.src);
      preview.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(document.activeElement).toBe(opener);
      expect(log.scrollTop).toBe(62);
      expect(getElement<HTMLTextAreaElement>('textarea').value).toBe('Hỏi thêm');
    }
  });

  it('cancels a pending reply and erases the visible conversation and draft on account change', () => {
    login();
    const pending = new Subject<AiChatResponse>();
    api.send.mockReturnValue(pending);
    submitMessage('Tin riêng tư');
    enterMessage('Bản nháp');
    login('guest-b');
    pending.next(reply);
    fixture.detectChanges();
    expect(root.textContent).not.toContain(reply.text);
    expect(root.textContent).not.toContain('Tin riêng tư');
    expect(getElement<HTMLTextAreaElement>('textarea').value).toBe('');
    expect(sendChatMessage).not.toHaveBeenCalled();
  });

  it('offers sign-in without exposing a booking in public mode', () => {
    sendChatMessage.mockReturnValue(of({ ...reply, modelUsed: 'sign-in-required' }));
    submitMessage('Lần trước mình ở đâu?');
    expect(getElement<HTMLAnchorElement>('[data-testid="ai-login"]').getAttribute('href')).toContain('/auth/login?portal=guest');
    expect(api.booking).not.toHaveBeenCalled();
  });

  it('loads booking details on demand and discards a late result after account switch', () => {
    login();
    const guestBookingId = '00000000-0000-4000-8000-000000001010';
    api.send.mockReturnValue(of({ ...reply, modelUsed: 'account-history', guestBookingId }));
    const detail = {
      property: { id: 'hotel', name: 'Hội An Riverside', slug: 'hoi-an', address: '', city: '' },
      roomTypeName: 'Hoa Mai', status: 'Confirmed', checkInDate: '2027-05-02', checkOutDate: '2027-05-04',
    };
    const pending = new Subject<typeof detail>();
    api.booking.mockReturnValueOnce(of(detail)).mockReturnValueOnce(pending);
    submitMessage('Mình đã đặt chỗ nào sắp tới?');
    expect(api.booking).not.toHaveBeenCalled();
    const button = getElement<HTMLButtonElement>('[data-testid="ai-booking"]');
    button.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Hội An Riverside');
    expect(root.textContent).toContain('Đã xác nhận');
    expect(api.booking).toHaveBeenCalledWith(guestBookingId);
    button.click();
    button.click();
    login('guest-b');
    pending.next(detail);
    fixture.detectChanges();
    expect(root.textContent).not.toContain('Hội An Riverside');
    expect(root.querySelector('[data-testid="ai-booking"]')).toBeNull();
  });

  it('keeps room text but suppresses disabled or external photos', () => {
    sendChatMessage.mockReturnValue(of({ ...reply, recommendedRooms: [{ ...room, imageUrl: 'https://example.invalid/unverified.jpg' }] }));
    submitMessage('Tìm phòng Đà Nẵng');
    expect(getElement('article').querySelector('img')).toBeNull();
    fixture.componentRef.setInput('showImages', false);
    sendChatMessage.mockReturnValue(of({ ...reply, recommendedRooms: [room] }));
    submitMessage('Phòng khác');
    expect(root.querySelector('article img')).toBeNull();
    expect(root.textContent).toContain(room.roomTypeName);
  });

  it('uses one stable private message key on retry', () => {
    login();
    api.send.mockReturnValueOnce(throwError(() => ({status: 503}))).mockReturnValueOnce(of(reply));
    submitMessage('Lịch sử đặt phòng');
    getElement<HTMLButtonElement>('[role="log"] button').click();
    fixture.detectChanges();
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(api.send.mock.calls[0]).toEqual(api.send.mock.calls[1]);
    expect(api.send.mock.calls[0][0]).toBe(item.id);
    expect(root.textContent).toContain(reply.text);
  });

  it('filters expired chats, reopens messages and deletes with confirmation', () => {
    login();
    api.list.mockReturnValue(of([item, { ...item, id: 'expired', title: 'Old', expiresAt: new Date().toISOString() }]));
    api.messages.mockReturnValue(of([{ id: 'm1', createdAt: item.updatedAt, role: 'assistant', content: 'Tin đã gửi' }]));
    const click = (id: string) => {
      getElement<HTMLButtonElement>('[data-testid="' + id + '"]').click();
      fixture.detectChanges();
    };
    click('ai-history');
    expect(root.textContent).not.toContain('Old');
    click('ai-chat-resume');
    expect(root.textContent).toContain('Tin đã gửi');
    click('ai-history');
    click('ai-chat-delete');
    expect(api.delete).not.toHaveBeenCalled();
    Array.from(root.querySelectorAll('button')).find(btn => btn.textContent?.trim() === 'Xác nhận xóa')!.click();
    fixture.detectChanges();
    expect(api.delete).toHaveBeenCalledWith(item.id);
    click('ai-history');
    expect(root.textContent).not.toContain('Tin đã gửi');
  });
});
