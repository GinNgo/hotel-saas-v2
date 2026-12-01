import '@angular/compiler';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { Router, provideRouter } from '@angular/router';
import { JSDOM } from 'jsdom';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiChatResponse, SuggestedRoomCardDto } from '../../../core/models/ai.model';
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
    sendChatMessage.mockReset();
    TestBed.configureTestingModule({
      imports: [AiConciergeChatComponent],
      providers: [
        provideRouter([
          { path: 'booking/properties/:slug', component: BookingRouteStub },
          { path: 'booking/hold', component: BookingRouteStub },
        ]),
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

    const hold = getElement<HTMLAnchorElement>('article a[href^="/booking/hold"]');
    const params = TestBed.inject(Router).parseUrl(hold.getAttribute('href') ?? '').queryParams;
    expect(params).toEqual({ ...bookingParams, propertySlug: room.propertySlug, checkOutDate: '2099-12-25', guests: '2' });
    const card = getElement('article');
    expect(card.querySelector('img')).toBeNull();
    expect(card.querySelector('.pi-image')).not.toBeNull();
    expect(card.textContent).not.toContain('Còn');
  });

  it('retries the same request without adding another guest bubble', () => {
    const guestMessage = 'Tìm phòng phù hợp';
    sendChatMessage.mockReturnValueOnce(throwError(() => new Error('Network unavailable'))).mockReturnValueOnce(of(reply));

    submitMessage(guestMessage);
    const retry = Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(button => button.textContent?.trim() === 'Thử lại');
    expect(retry).toBeDefined();
    retry?.click();
    fixture.detectChanges();

    expect(sendChatMessage.mock.calls).toEqual([[guestMessage, [], undefined], [guestMessage, [], undefined]]);
    const thread = getElement('[role="log"]').textContent ?? '';
    expect(thread.split(guestMessage)).toHaveLength(2);
    expect(thread).toContain(reply.text);
    expect(thread).not.toContain('Thử lại');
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

  it('renders a compact 48x48 round LuxeStay FAB below 2xl with a single-line label only from 2xl', async () => {
    getElement<HTMLButtonElement>('button[aria-label="Đóng khung chat"]').click();
    fixture.detectChanges();
    await fixture.whenStable();

    const fab = getElement<HTMLButtonElement>('[data-testid="ai-fab"]');
    expect(fab.getAttribute('aria-label')).toBe('Mở Trợ lý AI LuxeStay');
    expect(fab.className).toContain('w-12');
    expect(fab.className).toContain('h-12');
    expect(fab.className).toContain('rounded-full');
    expect(fab.className).toContain('2xl:w-auto');
    expect(fab.className).not.toContain('lg:w-auto');

    const label = getElement('[data-testid="ai-fab-label"]');
    expect(label.className).toContain('hidden 2xl:inline');
    expect(label.className).toContain('whitespace-nowrap');
    expect(label.textContent?.trim()).toBe('Trợ lý AI LuxeStay');
    expect(root.textContent).not.toContain('Hotel SaaS');

    // The fixed anchor lets taps fall through around the FAB and uses the safe-area offset class.
    const anchor = getElement('[data-testid="ai-fab-container"]');
    expect(anchor.className).toContain('ai-fab-anchor');
    expect(anchor.className).toContain('pointer-events-none');
    expect(fab.className).toContain('pointer-events-auto');
  });
});
