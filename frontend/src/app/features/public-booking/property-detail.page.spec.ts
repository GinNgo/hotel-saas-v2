// @vitest-environment jsdom
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By, Title } from '@angular/platform-browser';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveInvariantPropertyCardMedia } from './public-booking-display.util';
import { PropertyDetailPageComponent } from './property-detail.page';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { PublicPropertyDto, PublicRoomTypeAvailabilityDto } from '../../core/models/public-booking.model';
import { QuoteDto } from '../../core/models/reservation.model';

try { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); } catch {}
describe('Authoritative property availability and quote', () => {
  const property = { propertyId: 'p', slug: 'hotel', name: 'Hotel', allowedRentalTypes: ['Daily', 'Hourly'], checkInTime: '14:00', checkOutTime: '12:00' } as PublicPropertyDto;
  const room = { roomTypeId: 'r', maxGuests: 4, availableRoomsCount: 1 } as PublicRoomTypeAvailabilityDto;
  const price = { totalAmount: 1234000, expiresAtUtc: '2099-10-19T00:00:00Z', roomTypeId: 'r' } as QuoteDto;
  const service = { getPropertyBySlug: vi.fn(), getAvailability: vi.fn(), calculateQuote: vi.fn(), getPropertyReviewsSummary: vi.fn() };
  const navigate = vi.fn();
  beforeEach(() => {
    navigate.mockClear();
    service.getPropertyBySlug.mockReturnValue(of(property)); service.getAvailability.mockReturnValue(of([room])); service.calculateQuote.mockReturnValue(of(price));
    service.getPropertyReviewsSummary.mockReturnValue(of(null));
    TestBed.configureTestingModule({ imports: [PropertyDetailPageComponent], providers: [
      { provide: PublicBookingService, useValue: service },
      { provide: Router, useValue: { navigate, navigateByUrl: vi.fn(), events: of(), url: '/booking/properties/hotel', createUrlTree: vi.fn((commands: unknown[]) => commands), serializeUrl: vi.fn((tree: unknown) => Array.isArray(tree) ? tree.join('/') : String(tree ?? '')) } },
      { provide: ActivatedRoute, useValue: { paramMap: of(new Map([['slug', 'hotel']])), snapshot: { paramMap: new Map([['slug', 'hotel']]), queryParams: { checkInDate: '2099-10-20', checkOutDate: '2099-10-22', guests: '4', rentalType: 'Daily' } } } },
    ] });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });
  function setup() { const fixture = TestBed.createComponent(PropertyDetailPageComponent); fixture.componentInstance.ngOnInit(); return fixture.componentInstance; }
  const suite = { ...room, roomTypeId: 'suite', name: 'Suite', calculatedQuoteTotal: 8888888 };

  it('offers precise coordinates for manual copy after permission denial and clears them after retry', async () => {
    const component = setup();
    const writeText = vi.fn().mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError')).mockResolvedValueOnce(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    await component.copyCoordinates(10.776501, 106.70223);
    expect(writeText).toHaveBeenCalledExactlyOnceWith('10.776501, 106.70223');
    expect(component.copiedCoordinates()).toBe(false);
    expect(component.manualCoordinates()).toBe('10.776501, 106.70223');
    await component.copyCoordinates(10.776501, 106.70223);
    expect(component.copiedCoordinates()).toBe(true);
    expect(component.manualCoordinates()).toBe('');
  });

  it('ignores obsolete clipboard responses and clears the manual fallback on refresh', async () => {
    const component = setup();
    let finishCopy!: () => void;
    const pending = new Promise<void>(resolve => { finishCopy = resolve; });
    vi.stubGlobal('navigator', { clipboard: { writeText: () => pending } });
    const previous = component.copyCoordinates(10, 106);
    vi.stubGlobal('navigator', {});
    await component.copyCoordinates(11, 107);
    finishCopy();
    await previous;
    expect(component.copiedCoordinates()).toBe(false);
    expect(component.manualCoordinates()).toBe('11, 107');
    component.refresh();
    expect(component.manualCoordinates()).toBe('');
  });

  it('updates both hourly cancellation notices after the inclusive two-hour cutoff without a new quote', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2099-10-20T13:59:59Z'));
      const route = TestBed.inject(ActivatedRoute);
      route.snapshot.queryParams = {
        ...route.snapshot.queryParams, rentalType: 'Hourly', checkInTime: '23:00', checkOutDate: '2099-10-21',
      };
      service.calculateQuote.mockClear().mockReturnValue(of({
        ...price, expiresAtUtc: '2099-10-20T14:05:00Z', freeCancellationHoursBeforeCheckIn: 2,
      }));
      const fixture = TestBed.createComponent(PropertyDetailPageComponent);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const labels = () => ['room-policy-badges', 'sticky-quote-cancellation-policy']
        .map(id => el.querySelector(`[data-testid="${id}"]`)?.textContent ?? '');
      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
      for (const label of labels()) expect(label).toContain('Hủy miễn phí đến 21:00 ngày 20/10/2099');
      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
      for (const label of labels()) {
        expect(label).toContain('Đã qua hạn hủy miễn phí cho đơn đã thanh toán');
        expect(label).not.toContain('Hủy miễn phí đến');
        expect(label).toContain('0đ');
      }
      expect(service.calculateQuote).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  const suitePrice = { ...price, roomTypeId: 'suite', totalAmount: 2345000 };

  it('requests one comparison on demand with the same stay and promo and retains the chosen room for checkout', () => {
    const route = TestBed.inject(ActivatedRoute);
    route.snapshot.queryParams = { ...route.snapshot.queryParams, promoCode: 'SUMMER20' };
    const pending = new Subject<QuoteDto>();
    service.getAvailability.mockReturnValue(of([{ ...room, name: 'Studio' }, suite, { ...suite, roomTypeId: 'small', maxGuests: 2 }]));
    service.calculateQuote.mockClear().mockReturnValueOnce(of(price)).mockReturnValueOnce(pending);
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const panel = () => el.querySelector('[data-testid="room-comparison"]');
    const buttons = el.querySelectorAll<HTMLButtonElement>('[data-testid="compare-room"]');
    expect(buttons.length).toBe(1);
    expect(service.calculateQuote).toHaveBeenCalledTimes(1);
    buttons[0].click();
    fixture.detectChanges();
    expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
    expect(panel()?.textContent).toContain('Đang lấy báo giá');
    expect(panel()?.textContent).not.toContain('8.888.888');
    expect(service.calculateQuote).toHaveBeenCalledTimes(2);
    expect(service.calculateQuote.mock.calls[1][0]).toEqual({
      ...service.calculateQuote.mock.calls[0][0], roomTypeId: 'suite', promoCode: 'SUMMER20'
    });
    pending.next(suitePrice);
    fixture.detectChanges();
    for (const part of ['Studio', 'Suite', '2 đêm', '4 khách', '1.234.000', '2.345.000']) {
      expect(panel()?.textContent).toContain(part);
    }
    fixture.componentInstance.proceedToHold();
    expect(navigate).toHaveBeenCalledWith(['/booking/hold'], { queryParams: expect.objectContaining({ roomTypeId: 'r' }) });
    buttons[0].click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('cancels outdated comparisons when switching candidates and editing an hourly stay', () => {
    const route = TestBed.inject(ActivatedRoute);
    route.snapshot.queryParams = { ...route.snapshot.queryParams, rentalType: 'Hourly', checkInTime: '15:30', durationHours: 3 };
    const villa = { ...suite, roomTypeId: 'villa' };
    service.getAvailability.mockReturnValue(of([room, suite, villa]));
    const component = setup();
    const first = new Subject<QuoteDto>();
    const second = new Subject<QuoteDto>();
    service.calculateQuote.mockClear().mockReturnValueOnce(first).mockReturnValueOnce(second);
    component.compareRoom(room);
    component.compareRoom(suite);
    component.compareRoom(suite);
    component.compareRoom(villa);
    expect(service.calculateQuote).toHaveBeenCalledTimes(2);
    expect(service.calculateQuote).toHaveBeenLastCalledWith(expect.objectContaining({
      roomTypeId: 'villa', startAtUtc: '2099-10-20T08:30:00.000Z', endAtUtc: '2099-10-20T11:30:00.000Z'
    }));
    first.next(suitePrice);
    expect(component.comparison()).toEqual({ room: villa, pending: true });
    component.updateStay('durationHours', 4);
    second.next({ ...suitePrice, roomTypeId: 'villa' });
    expect(component.comparison()).toBeNull();
  });

  it('isolates comparison errors, rejects invalid totals and expires a genuine zero without automatic retries', () => {
    vi.useFakeTimers();
    try {
      service.getAvailability.mockReturnValue(of([room, suite]));
      const component = setup();
      service.calculateQuote.mockClear().mockReturnValueOnce(throwError(() => new Error('offline')))
        .mockReturnValueOnce(of(price))
        .mockReturnValueOnce(of({ ...suitePrice, totalAmount: -1 }))
        .mockReturnValueOnce(of({ ...suitePrice, expiresAtUtc: 'invalid' }))
        .mockReturnValueOnce(of({ ...suitePrice, totalAmount: 0, expiresAtUtc: new Date(Date.now() + 2000).toISOString() }));
      for (let i = 0; i < 4; i++) {
        component.compareRoom(suite);
        expect(component.comparison()?.price).toBeUndefined();
        expect(component.comparison()?.pending).toBe(false);
        expect(component.quote()).toBe(price);
        expect(component.error()).toBe('');
      }
      component.compareRoom(suite);
      expect(component.comparison()?.price?.totalAmount).toBe(0);
      vi.advanceTimersByTime(2000);
      expect(component.comparison()?.expired).toBe(true);
      expect(component.comparison()?.price).toBeUndefined();
      expect(service.calculateQuote).toHaveBeenCalledTimes(5);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps an incomplete quote out of the total and blocks checkout until the retry succeeds', () => {
    service.calculateQuote.mockReturnValue(of({ ...price, totalAmount: undefined }));
    const component = setup();
    component.selectRoom(room);
    expect(component.quote()).toBeNull();
    expect(component.error()).toContain('Chưa có tổng tiền');
    component.proceedToHold();
    expect(navigate).not.toHaveBeenCalled();
    service.calculateQuote.mockReturnValue(of(price));
    component.selectRoom(room);
    expect(component.quote()?.totalAmount).toBe(price.totalAmount);
  });

  it('restores schedule, filters capacity and obtains quote from server', () => {
    const component = setup(); component.selectRoom(room);
    expect(service.getAvailability).toHaveBeenCalledWith('hotel', expect.objectContaining({ rentalType: 3, startAtUtc: '2099-10-20T07:00:00.000Z' }));
    expect(component.quote()?.totalAmount).toBe(1234000);
    component.proceedToHold();
    expect(navigate).toHaveBeenCalledWith(['/booking/hold'], { queryParams: expect.objectContaining({ guests: 4, checkOutDate: '2099-10-22', roomTypeId: 'r' }) });
  });
  it('invalidates quote on editing and ignores a late quote response', () => {
    const response = new Subject<QuoteDto>(); service.calculateQuote.mockReturnValue(response);
    const component = setup(); component.selectRoom(room); component.updateStay('guests', 3); response.next(price);
    expect(component.quote()).toBeNull(); component.proceedToHold(); expect(navigate).not.toHaveBeenCalled();
  });
  it('does not offer rooms that cannot accommodate the requested guests', () => {
    service.getAvailability.mockReturnValue(of([{ ...room, maxGuests: 2 }]));
    expect(setup().rooms()).toEqual([]);
  });

  it('selects the deep-linked room and calculates its quote when availability arrives', () => {
    const route = TestBed.inject(ActivatedRoute);
    const queryParamMap = new BehaviorSubject(convertToParamMap({ ...route.snapshot.queryParams, roomTypeId: 'suite' }));
    Object.defineProperty(route, 'queryParamMap', { value: queryParamMap });
    const suite = { ...room, roomTypeId: 'suite' };
    const availability = new Subject<PublicRoomTypeAvailabilityDto[]>();
    service.getAvailability.mockReturnValue(availability);
    service.calculateQuote.mockClear().mockReturnValue(of({ ...price, roomTypeId: 'suite' }));

    const component = setup();
    expect(component.selectedRoom()).toBeNull();
    expect(service.calculateQuote).not.toHaveBeenCalled();

    availability.next([room, suite]);
    expect(component.selectedRoom()).toBe(suite);
    expect(service.calculateQuote).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      propertySlug: 'hotel', roomTypeId: 'suite', rentalType: 3,
    }));
    expect(component.quote()?.roomTypeId).toBe('suite');

    service.calculateQuote.mockClear();
    service.getAvailability.mockReturnValue(of([room, { ...suite, roomTypeId: 'unavailable', availableRoomsCount: 0 }]));
    queryParamMap.next(convertToParamMap({ ...route.snapshot.queryParams, roomTypeId: 'unavailable' }));
    expect(component.selectedRoom()).toBeNull();
    expect(service.calculateQuote).not.toHaveBeenCalled();
  });
  it('reports quote errors and never supplies a client estimated total', () => {
    service.calculateQuote.mockReturnValue(throwError(() => new Error('Offline')));
    const component = setup(); component.selectRoom(room);
    expect(component.quote()).toBeNull(); expect(component.quoteLoading()).toBe(false); expect(component.error()).not.toBe('');
  });

  it('renders dynamic check-in/out and overnight hours in stay mode tabs after expanding stay editor', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      allowedRentalTypes: ['Daily', 'Overnight'],
      checkInTime: '15:00',
      checkOutTime: '11:30',
      overnightCheckInTime: '22:00',
      overnightCheckOutTime: '09:30'
    } as PublicPropertyDto));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const toggleBtn = el.querySelector('[data-testid="toggle-stay-editor-btn"]') as HTMLButtonElement | null;
    expect(toggleBtn).not.toBeNull();
    toggleBtn?.click();
    fixture.detectChanges();

    const modeTabsText = el.querySelector('[data-testid="stay-mode-tabs"]')?.textContent ?? '';
    expect(modeTabsText).toContain('Theo ngày');
    expect(modeTabsText).toContain('Nhận 15:00 - Trả 11:30');
    expect(modeTabsText).toContain('Qua đêm');
    expect(modeTabsText).toContain('22:00 - 09:30');
  });

  it('hydrates promoCode safely from snapshot.queryParams, renders pill, and propagates to quote & hold', () => {
    const route = TestBed.inject(ActivatedRoute);
    route.snapshot.queryParams = {
      checkInDate: '2099-10-20',
      checkOutDate: '2099-10-22',
      guests: '4',
      rentalType: 'Daily',
      promoCode: ' SUMMER20 '
    };
    service.calculateQuote.mockClear();

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    expect(component.promoCode()).toBe('SUMMER20');
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="detail-promo-pill"]')?.textContent).toContain('SUMMER20');

    component.selectRoom(room);
    expect(service.calculateQuote).toHaveBeenCalledWith(expect.objectContaining({
      propertySlug: 'hotel',
      roomTypeId: 'r',
      promoCode: 'SUMMER20'
    }));

    component.proceedToHold();
    expect(navigate).toHaveBeenCalledWith(['/booking/hold'], {
      queryParams: expect.objectContaining({
        propertySlug: 'hotel',
        roomTypeId: 'r',
        promoCode: 'SUMMER20'
      })
    });
  });

  it('tracks responsive mobile viewport state for DatePicker touchUI', () => {
    const originalWidth = window.innerWidth;
    const originalMatchMedia = window.matchMedia;
    try {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
      Object.defineProperty(window, 'matchMedia', { configurable: true, value: undefined });
      const fixture = TestBed.createComponent(PropertyDetailPageComponent);
      fixture.detectChanges();
      expect(fixture.componentInstance.isMobileViewport()).toBe(true);

      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
      window.dispatchEvent(new Event('resize'));
      expect(fixture.componentInstance.isMobileViewport()).toBe(false);
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
      Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia });
    }
  });

  it('shows assigned illustrated galleries on seeded listings and opens each room separately', () => {
    const cover = '/images/presidential-penthouse.png';
    const first = '/images/presidential-penthouse.webp';
    const second = '/images/deluxe-double-pine.webp';
    const third = '/images/executive-suite-river.webp';
    const other = '/images/standard-twin-heritage.webp';
    const hotel = { ...property, slug: 'anantara-hoi-an-resort', hasRoomGallery: true,
      thumbnailUrl: cover, galleryUrls: [cover, second, first, third, other] };
    const garden = { ...room, name: 'Garden View', imageUrl: cover, images: [cover, second, third] };
    service.getPropertyBySlug.mockReturnValue(of(hotel));
    service.getAvailability.mockReturnValue(of([garden, { ...suite, imageUrl: other, images: [other] }]));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const page = fixture.componentInstance;
    expect(resolveInvariantPropertyCardMedia(hotel)).toEqual({ imageUrl: first, isIllustration: true });
    expect(page.propertyGalleryUrls(hotel)).toEqual([first, second, third, other]);
    const zoom = el.querySelectorAll<HTMLButtonElement>('[data-testid="room-photo-zoom"]');
    expect(zoom).toHaveLength(2);
    expect(zoom[0].textContent).toContain('Ảnh minh họa');
    expect(zoom[0].textContent).toContain('3 ảnh');
    expect(zoom[1].querySelector('img')?.getAttribute('src')).toBe(other);
    zoom[0].click();
    expect(page.galleryPhotos().map(item => item.url)).toEqual([first, second, third]);
    expect(page.galleryPhotos().every(item => item.title.includes('Ảnh minh họa'))).toBe(true);
    page.openGallery(2);
    expect(page.galleryActiveIndex()).toBe(2);
    expect(page.galleryPhotos().map(item => item.url)).toEqual([first, second, third, other]);
    page.onImageError(first);
    expect(page.getRoomPhoto(garden)).toBe(second);
    expect(page.propertyGalleryUrls(hotel)).toEqual([second, third, other]);
    page.onImageError(second);
    page.onImageError(third);
    expect(page.getRoomPhoto(garden)).toBe('');
  });

  it('uses only photos assigned to a non-flagship stay, preferring uploads and skipping banners', () => {
    const page = setup();
    const thumb = '/images/standard-twin-heritage.webp';
    const hotel = { ...property, slug: 'azerai-can-tho-resort', hasRoomGallery: true,
      thumbnailUrl: '/images/member-loyalty-banner.png', galleryUrls: [' ', thumb, '/placeholder.jpg'] };
    expect(resolveInvariantPropertyCardMedia(hotel).imageUrl).toBe(thumb);
    expect(page.propertyGalleryUrls(hotel)).toEqual([thumb]);
    const uploaded = { ...hotel, galleryUrls: [thumb, '/uploads/river.jpg', '/uploads/river.jpg'] };
    expect(resolveInvariantPropertyCardMedia(uploaded)).toEqual({ imageUrl: '/uploads/river.jpg', isIllustration: false });
    expect(page.propertyGalleryUrls(uploaded)).toEqual(['/uploads/river.jpg']);
    expect(page.propertyGalleryUrls({ ...hotel, galleryUrls: [] })).toEqual([]);
    expect(page.roomImages({ ...room, images: [] })).toEqual([]);
  });

  it('keeps uploaded room photos and omits unrelated bundled illustrations in seeded galleries', () => {
    service.getPropertyBySlug.mockReturnValue(of({ ...property, slug: 'an-lam-retreats-saigon-river',
      hasRoomGallery: true, thumbnailUrl: '/images/saigon-riverside-tower.png' } as PublicPropertyDto));
    const component = setup();
    const actual = 'https://cdn.example.com/room.jpg';
    expect(component.roomImages({ ...suite, imageUrl: '/images/saigon-riverside-tower.png',
      images: [actual, actual] })).toEqual([actual]);
  });

  it('hides synthetic landmark distances when the hotel has no pin', () => {
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    const hotel = { ...property, latitude: undefined, longitude: undefined,
      nearbyLandmarks: [{ landmarkId: 'l', landmarkName: 'Mỹ Khê', landmarkSlug: 'my-khe', category: 'Center', distanceMeters: 800 }]
    } as PublicPropertyDto;
    expect(fixture.componentInstance.nearestLandmarkSummary(hotel)).toBe('');
    expect(fixture.componentInstance.nearestLandmarkSummary({ ...hotel, latitude: 16, longitude: 108 })).toContain('800');
  });

  it('renders a real OpenStreetMap pin for the location (no empty embed box), deduped address and user-facing copy', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      latitude: 10.8745,
      longitude: 106.6985,
      addressLine: '21/4 Trung Street, Phường Vĩnh Phú, Thuận An, TP. Hồ Chí Minh',
      wardName: 'Phường Vĩnh Phú',
      provinceName: 'TP. Hồ Chí Minh',
      city: 'TP. Hồ Chí Minh',
      nearbyLandmarks: [{ landmarkId: 'l', landmarkName: 'Sông Sài Gòn', landmarkSlug: 'l', category: 'Center', distanceMeters: 100 }],
    } as PublicPropertyDto));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const mapBox = el.querySelector('[data-testid="property-location-map"]');

    expect(fixture.componentInstance.locationMarkers()).toHaveLength(1);
    expect(fixture.componentInstance.googleMapEmbedUrl()).toBeNull();
    expect(mapBox?.querySelector('app-osm-tile-map')).not.toBeNull();
    expect(mapBox?.querySelector('iframe')).toBeNull();
    expect(mapBox?.querySelectorAll('[data-testid="map-pin-marker"]').length).toBe(1);
    expect(el.querySelector('[data-testid="property-hero-address"]')?.textContent?.trim()).toBe(
      '21/4 Đường Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh'
    );
    expect(el.querySelector('[data-testid="property-location-address"]')?.textContent?.trim()).toBe(
      '21/4 Đường Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh'
    );
    const text = el.textContent ?? '';
    for (const jargon of ['GMP Verified', 'Street View', 'Haversine', '6,371', '100% Verified', 'Quote Engine']) {
      expect(text).not.toContain(jargon);
    }
    expect(text).toContain('Xem phố');
  });

  it('falls back to a real OpenStreetMap area centroid (never an empty iframe) when the property has no exact coordinates', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      latitude: 0,
      longitude: 0,
      addressLine: '1 Lê Lợi, Quận 1',
      provinceCode: '79',
      provinceName: 'TP. Hồ Chí Minh',
    } as PublicPropertyDto));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance.locationMarkers()).toHaveLength(1);
    expect(fixture.componentInstance.googleMapEmbedUrl()).toBeNull();
    expect(el.querySelector('[data-testid="property-location-map"] app-osm-tile-map')).not.toBeNull();
    expect(el.querySelector('[data-testid="property-location-map"] iframe')).toBeNull();
    expect(el.textContent).toContain('Vị trí khu vực ước tính theo địa chỉ');
  });

  it('surfaces stay-dirty recheck prompt after updateStay, restores room selection on checkAvailability, and renders policy badges + mobile sticky quote bar', () => {
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('[data-testid="room-policy-badges"]')?.textContent).toContain('Giữ phòng tạm thời 15 phút');
    expect(el.querySelector('[data-testid="room-policy-badges"]')?.textContent).toContain('Xem trước phí hủy theo chính sách cơ sở');

    component.selectRoom(room);
    fixture.detectChanges();
    const stickyBar = el.querySelector('[data-testid="mobile-sticky-quote-bar"]');
    expect(stickyBar).not.toBeNull();
    expect(stickyBar?.classList.contains('sticky')).toBe(true);
    expect(stickyBar?.classList.contains('fixed')).toBe(false);
    expect(stickyBar?.textContent).toContain('1.234.000');

    component.updateStay('guests', 3);
    fixture.detectChanges();
    expect(component.stayDirtySinceCheck()).toBe(true);
    expect(component.isRecheckScheduled()).toBe(true);
    expect(component.quote()).toBeNull();
    expect(el.querySelector('[data-testid="stay-changed-recheck-notice"]')).toBeNull();
    expect(stickyBar?.textContent).toContain('Lịch lưu trú vừa thay đổi');

    component.checkAvailability();
    fixture.detectChanges();
    expect(component.isRecheckScheduled()).toBe(false);
    expect(component.stayDirtySinceCheck()).toBe(false);
    expect(component.selectedRoom()?.roomTypeId).toBe('r');
    expect(component.quote()?.totalAmount).toBe(1234000);
  });

  it('renders balanced gallery mosaic for 2 and 3 photos with mobile count pill and clear bottom-right corner', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      thumbnailUrl: '/images/hanoi-old-quarter-hotel.png',
      galleryUrls: ['/images/hanoi-old-quarter-hotel.png', '/images/dalat-pine-resort.png'],
    } as PublicPropertyDto));

    const fixture2 = TestBed.createComponent(PropertyDetailPageComponent);
    fixture2.detectChanges();
    const el2 = fixture2.nativeElement as HTMLElement;
    const grid2 = el2.querySelector('[data-testid="property-gallery-grid"]');
    expect(grid2?.className).toContain('md:grid-cols-2');
    expect(grid2?.querySelectorAll('button').length).toBe(2);
    const mobilePill2 = el2.querySelector('[data-testid="mobile-gallery-count-pill"]');
    expect(mobilePill2?.textContent?.trim()).toBe('1 / 2 ảnh');
    expect(mobilePill2?.className).toContain('top-3');

    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      thumbnailUrl: '/images/riverside-garden-retreat.png',
      galleryUrls: [
        '/images/riverside-garden-retreat.png',
        '/images/standard-twin-heritage.png',
        '/images/deluxe-double-pine.png',
      ],
    } as PublicPropertyDto));

    const fixture3 = TestBed.createComponent(PropertyDetailPageComponent);
    fixture3.detectChanges();
    const el3 = fixture3.nativeElement as HTMLElement;
    const grid3 = el3.querySelector('[data-testid="property-gallery-grid"]');
    expect(grid3?.className).toContain('md:grid-cols-3');
    expect(grid3?.querySelectorAll('button').length).toBe(3);
    expect(el3.querySelector('[data-testid="mobile-gallery-count-pill"]')?.textContent?.trim()).toBe('1 / 3 ảnh');
    expect(el3.querySelector('[data-testid="desktop-gallery-view-all-pill"]')?.textContent).toContain('Xem tất cả 3 ảnh');
  });

  const withPhotos = {
    totalReviews: 20, averageRating: 4.8, matchedReviews: 11, galleryPhotoIds: ['photo-1', 'photo-2'],
    roomTypes: [{ id: 'suite', name: 'Suite' }],
    reviews: [{ id: 'a', guestName: 'Nguyễn A', rating: 5, comment: 'Rộng rãi', photoIds: ['photo-2'] }],
  };

  it('combines room, star and photo filters and pages using the matched count', () => {
    service.getPropertyReviewsSummary.mockReturnValue(of(withPhotos));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const results = el.querySelector<HTMLElement>('[aria-label="Kết quả đánh giá"]')!;
    expect(results.querySelectorAll('app-review-photos img')).toHaveLength(3);
    expect(results.querySelector('article img')?.getAttribute('src')).toContain('/photos/photo-2?thumbnail=true');
    const change = (select: HTMLSelectElement, value: string) => {
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const [roomType, rating] = Array.from(el.querySelectorAll<HTMLSelectElement>('fieldset select'));
    change(roomType, 'suite');
    change(rating, '5');
    el.querySelector<HTMLButtonElement>('fieldset button[aria-pressed]')!.click();
    fixture.detectChanges();
    const filters = { roomTypeId: 'suite', rating: 5, withPhotos: true, pageSize: 10 };
    expect(service.getPropertyReviewsSummary).toHaveBeenLastCalledWith('hotel', { ...filters, page: 1 });
    expect(results.textContent).toContain('11 đánh giá phù hợp');
    results.querySelector<HTMLButtonElement>('[aria-label="Trang sau"]')!.click();
    fixture.detectChanges();
    expect(service.getPropertyReviewsSummary).toHaveBeenLastCalledWith('hotel', { ...filters, page: 2 });
    change(results.querySelector<HTMLSelectElement>('app-pagination select')!, '20');
    expect(service.getPropertyReviewsSummary).toHaveBeenLastCalledWith('hotel', { ...filters, page: 1, pageSize: 20 });
    expect(results.querySelector<HTMLButtonElement>('[aria-label="Trang sau"]')?.disabled).toBe(true);
    change(results.querySelector<HTMLSelectElement>('app-pagination select')!, '10');
    expect(service.getPropertyReviewsSummary).toHaveBeenLastCalledWith('hotel', { ...filters, page: 1 });
  });

  it('cancels obsolete filters, distinguishes no matches from loading, and restores all reviews', () => {
    const stale = new Subject<typeof withPhotos>();
    service.getPropertyReviewsSummary.mockReturnValue(of(withPhotos));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const component = fixture.componentInstance;
    service.getPropertyReviewsSummary.mockReturnValueOnce(stale);
    component.filterReviews({ rating: 4 });
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="reviews-loading-skeleton"]')).not.toBeNull();
    expect(el.querySelector('app-review-photos')).toBeNull();
    service.getPropertyReviewsSummary.mockReturnValueOnce(of({ ...withPhotos, reviews: [], matchedReviews: 0, galleryPhotoIds: [] }));
    component.filterReviews({ withPhotos: true });
    stale.next(withPhotos);
    fixture.detectChanges();
    expect(el.textContent).toContain('Không có đánh giá phù hợp');
    expect(el.querySelector('[data-testid="reviews-empty-state"]')).toBeNull();
    el.querySelector<HTMLButtonElement>('[aria-label="Kết quả đánh giá"] app-empty-state button')!.click();
    fixture.detectChanges();
    expect(service.getPropertyReviewsSummary).toHaveBeenLastCalledWith('hotel', { page: 1, pageSize: 10 });
    expect(el.textContent).toContain('Rộng rãi');
  });

  it('retries a failed review request independently of the booking quote and corrects a vanished page', () => {
    service.getPropertyReviewsSummary.mockReturnValue(of(withPhotos)).mockReturnValueOnce(throwError(() => new Error('offline')));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Không tải được đánh giá');
    const bookingCalls = service.getAvailability.mock.calls.length;
    el.querySelector<HTMLButtonElement>('app-empty-state[role="alert"] button')!.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Rộng rãi');
    service.getPropertyReviewsSummary.mockReturnValueOnce(of({ ...withPhotos, reviews: [], matchedReviews: 10 }));
    fixture.componentInstance.loadReviews(2);
    fixture.detectChanges();
    expect(fixture.componentInstance.reviewPage()).toBe(1);
    expect(el.textContent).toContain('Rộng rãi');
    expect(service.getAvailability).toHaveBeenCalledTimes(bookingCalls);
  });

  it('opens a swiped photo beyond the desktop mosaic and reindexes after a failed image', () => {
    const urls = Array.from({ length: 6 }, (_, i) => '/uploads/gallery/' + i + '.webp');
    service.getPropertyBySlug.mockReturnValue(of({ ...property, thumbnailUrl: urls[0], galleryUrls: urls }));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const photos = () => el.querySelectorAll<HTMLButtonElement>('[data-testid="property-gallery-grid"] button');
    expect(photos()).toHaveLength(6);
    expect(photos()[0].classList.contains('md:col-span-2')).toBe(true);
    expect(photos()[0].getAttribute('aria-label')).toContain('Xem tất cả 6 ảnh');
    expect(photos()[5].textContent).toContain('6 / 6 ảnh');
    photos()[5].click();
    const page = fixture.componentInstance;
    expect(page.galleryOpen()).toBe(true);
    expect(page.galleryPhotos()[page.galleryActiveIndex()].url).toBe(urls[5]);
    page.galleryOpen.set(false);
    photos()[0].querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(photos()).toHaveLength(5);
    expect(photos()[0].querySelector('img')?.getAttribute('src')).toBe(urls[1]);
    photos()[4].click();
    expect(page.galleryActiveIndex()).toBe(4);
    expect(page.galleryPhotos()[4].url).toBe(urls[5]);
  });

  it('renders star-only review empty state when reviewCount > 0 and reviews list is empty', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      reviewCount: 4,
      ratingAverage: 4.8,
    } as PublicPropertyDto));
    service.getPropertyReviewsSummary.mockReturnValue(of({
      propertyId: 'p',
      propertyName: 'Hotel',
      propertySlug: 'hotel',
      averageRating: 4.8,
      totalReviews: 4,
      cleanlinessAverage: 0,
      locationAverage: 0,
      serviceAverage: 0,
      valueAverage: 0,
      ratingDistribution: {},
      reviews: [],
    }));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const emptyState = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="reviews-empty-state"]')?.textContent ?? '';
    expect(emptyState).toContain('Khách hàng chỉ chấm điểm sao (chưa để lại nhận xét văn bản)');
    expect(emptyState).not.toContain('Chưa có bình luận nào cho cơ sở này');
  });

  it('displays concrete cancellation policy and deposit transparency in room cards and sticky quote panel', () => {
    service.calculateQuote.mockReturnValue(of({
      ...price,
      depositRequired: 370200,
      depositRatePercent: 30,
      freeCancellationHoursBeforeCheckIn: 24,
      lateCancellationFeePercent: 30,
    }));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    const badgesText = el.querySelector('[data-testid="room-policy-badges"]')?.textContent ?? '';
    expect(badgesText).toContain('Hủy miễn phí đến 14:00 ngày 19/10/2099');
    expect(badgesText).toContain('Phí hủy muộn 30%');
    expect(badgesText).toContain('Hủy lượt giữ phòng chưa thanh toán 0đ');

    component.selectRoom(room);
    fixture.detectChanges();

    const depositText = el.querySelector('[data-testid="sticky-quote-deposit-row"]')?.textContent ?? '';
    expect(depositText).toContain('Đặt cọc giữ chỗ (30%)');
    expect(depositText).toMatch(/370[.,]200/);

    const policyText = el.querySelector('[data-testid="sticky-quote-cancellation-policy"]')?.textContent ?? '';
    expect(policyText).toContain('Hủy miễn phí đến 14:00 ngày 19/10/2099');
    expect(policyText).toContain('30%');
    expect(policyText).toContain('0đ');
  });

  it('auto pre-selects the first available room and loads quote immediately when no roomTypeId query param is present', () => {
    const secondRoom = { ...room, roomTypeId: 'suite-2', roomTypeName: 'Suite Deluxe' } as PublicRoomTypeAvailabilityDto;
    service.getAvailability.mockReturnValue(of([room, secondRoom]));
    service.calculateQuote.mockClear().mockReturnValue(of(price));

    const component = setup();
    expect(component.selectedRoom()).toBe(room);
    expect(component.quote()?.totalAmount).toBe(1234000);
    expect(service.calculateQuote).toHaveBeenCalledTimes(1);
    expect(service.calculateQuote).toHaveBeenCalledWith(expect.objectContaining({ roomTypeId: 'r' }));
  });

  it('formats breakdown ISO dates to dd/MM/yyyy, coordinates with dot decimal, and states VAT/service-fee inclusivity clearly', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      latitude: 10.8745,
      longitude: 106.6985,
      taxRatePercent: 8,
      serviceFeeRatePercent: 5,
    } as PublicPropertyDto));
    service.calculateQuote.mockReturnValue(of({
      ...price,
      breakdown: [{ description: 'Tiền phòng đêm 2026-12-03', unitPrice: 1234000, quantity: 1, amount: 1234000, category: 'Room' }],
    }));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Tiền phòng đêm 03/12/2026');
    expect(text).not.toContain('2026-12-03');
    expect(text).toContain('10.8745, 106.6985');
    expect(text).toContain('Giá niêm yết đã bao gồm thuế VAT 8% và phí dịch vụ 5%');
  });

  it('auto-rechecks availability after 300ms debounce on valid updateStay without wiping existing rooms, and falls back to manual recheck on invalid input or destroy (F6)', () => {
    vi.useFakeTimers();
    try {
      const pendingRooms$ = new Subject<PublicRoomTypeAvailabilityDto[]>();
      service.getAvailability.mockClear().mockReturnValueOnce(of([room])).mockReturnValueOnce(pendingRooms$);

      const fixture = TestBed.createComponent(PropertyDetailPageComponent);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      const el = fixture.nativeElement as HTMLElement;

      expect(component.rooms()).toHaveLength(1);
      expect(service.getAvailability).toHaveBeenCalledTimes(1);

      // Valid edit keeps existing rooms visible and triggers debounced recheck after 300ms
      component.updateStay('guests', 3);
      fixture.detectChanges();
      expect(component.rooms()).toHaveLength(1);
      expect(service.getAvailability).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(300);
      fixture.detectChanges();
      expect(service.getAvailability).toHaveBeenCalledTimes(2);
      expect(component.availabilityLoading()).toBe(true);
      expect(component.rooms()).toHaveLength(1);
      expect(el.querySelector('[data-testid="rooms-refreshing-indicator"]')).not.toBeNull();

      pendingRooms$.next([room]);
      fixture.detectChanges();
      expect(component.availabilityLoading()).toBe(false);
      expect(component.stayDirtySinceCheck()).toBe(false);
      expect(component.selectedRoom()?.roomTypeId).toBe('r');

      // Invalid stay input does not auto-call API and keeps manual recheck prompt
      component.updateStay('guests', 0);
      vi.advanceTimersByTime(350);
      fixture.detectChanges();
      expect(service.getAvailability).toHaveBeenCalledTimes(2);
      expect(component.stayDirtySinceCheck()).toBe(true);
      expect(el.querySelector('[data-testid="stay-changed-recheck-notice"]')).not.toBeNull();

      // Destroying cancels pending debounce timer
      component.updateStay('guests', 2);
      fixture.destroy();
      vi.advanceTimersByTime(350);
      expect(service.getAvailability).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders explicit stay unit labels next to base price for Daily, Overnight, and Hourly modes (F7)', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      allowedRentalTypes: ['Daily', 'Overnight', 'Hourly'],
    } as PublicPropertyDto));
    service.getAvailability.mockReturnValue(of([{
      ...room,
      dailyPrice: 1200000,
      overnightPrice: 900000,
      hourlyBasePrice: 350000,
    }]));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('[data-testid="room-base-price-unit"]')?.textContent?.trim()).toBe('/ đêm');

    component.stay.update(s => ({ ...s, rentalType: 'Overnight' }));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="room-base-price-unit"]')?.textContent?.trim()).toBe('/ đêm qua đêm');

    component.stay.update(s => ({ ...s, rentalType: 'Hourly', durationHours: 4 }));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="room-base-price-unit"]')?.textContent?.trim()).toBe('/ 4 giờ');
  });

  it('reuses shared <app-breadcrumb> linking back to /booking/explore and renders propertyTypeName in hero (F8, F18)', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      name: 'Khách sạn Mẫu',
      propertyTypeName: 'Khu nghỉ dưỡng',
    } as PublicPropertyDto));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const breadcrumb = el.querySelector('[data-testid="app-breadcrumb"]');
    expect(breadcrumb).not.toBeNull();
    expect(breadcrumb?.querySelector('.pi-home')).not.toBeNull();
    expect(breadcrumb?.querySelector('[data-testid="breadcrumb-back-btn"]')).not.toBeNull();
    const exploreLink = Array.from(breadcrumb?.querySelectorAll('a') ?? []).find(a => a.textContent?.includes('Tìm phòng'));
    expect(exploreLink?.getAttribute('href')).toContain('/booking/explore');
    expect(breadcrumb?.textContent).not.toContain('Tìm kiếm cơ sở');
    expect(breadcrumb?.textContent).toContain('Khách sạn Mẫu');
    expect(el.textContent).toContain('Khu nghỉ dưỡng');

    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      propertyType: 'Hotel',
      propertyTypeName: undefined,
    } as PublicPropertyDto));
    const fallbackFixture = TestBed.createComponent(PropertyDetailPageComponent);
    fallbackFixture.detectChanges();
    expect((fallbackFixture.nativeElement as HTMLElement).querySelector('[data-testid="app-breadcrumb"]')?.textContent).toContain('Hotel');
  });

  it('renders clean single hero photo as zoomable button without fallback overlay pill or 1/1 counter when gallery has <= 1 photo (F7 Option 2A + F10)', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      propertyType: 'Resort',
      name: 'An Lâm Retreats Saigon River',
      thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: ['/images/saigon-riverside-tower.png'],
    } as PublicPropertyDto));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(el.querySelector('[data-testid="hero-photo-source-badge"]')).toBeNull();
    expect(el.querySelector('[data-testid="mobile-gallery-count-pill"]')).toBeNull();
    expect(el.querySelector('[data-testid="desktop-gallery-view-all-pill"]')).toBeNull();
    expect(el.querySelector('button[aria-label="Xem ảnh chính cơ sở"]')).toBeNull();
    const heroBtn = el.querySelector('[data-testid="hero-photo-container"]') as HTMLButtonElement | null;
    expect(heroBtn).not.toBeNull();
    expect(heroBtn?.tagName).toBe('BUTTON');
    expect(heroBtn?.getAttribute('type')).toBe('button');
    expect(heroBtn?.getAttribute('aria-label')).toBe('Phóng to ảnh cơ sở');
    expect(heroBtn?.querySelector('[data-testid="single-photo-zoom-hint"]')).not.toBeNull();
    expect(text).not.toContain('Ảnh minh họa không gian');
    expect(text).not.toContain('1 / 1 ảnh');
    expect(text).not.toContain('Nhấn để xem 1 ảnh');
    expect(fixture.componentInstance.propertyGalleryUrls(fixture.componentInstance.property()!)).toEqual([
      '/images/riverside-garden-retreat.webp',
    ]);

    expect(fixture.componentInstance.galleryOpen()).toBe(false);
    heroBtn?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.galleryOpen()).toBe(true);
    expect(fixture.componentInstance.galleryActiveIndex()).toBe(0);
  });

  it('auto-switches to an eligible room with a status notice when guest count increases past the prior room capacity (F4)', () => {
    vi.useFakeTimers();
    try {
      const coupleSuite = {
        ...room,
        roomTypeId: 'couple-suite',
        roomTypeName: 'Suite 2 khách',
        maxGuests: 2,
      } as PublicRoomTypeAvailabilityDto;
      const riverVilla = {
        ...room,
        roomTypeId: 'river-villa',
        roomTypeName: 'Riverfront Private Pool Villa',
        maxGuests: 4,
      } as PublicRoomTypeAvailabilityDto;

      const activatedRoute = TestBed.inject(ActivatedRoute);
      (activatedRoute.snapshot.queryParams as Record<string, string>)['guests'] = '2';

      service.getAvailability.mockReturnValue(of([coupleSuite, riverVilla]));
      service.calculateQuote.mockReturnValue(of({ ...price, roomTypeId: 'couple-suite' }));

      const fixture = TestBed.createComponent(PropertyDetailPageComponent);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      const el = fixture.nativeElement as HTMLElement;

      expect(component.selectedRoom()?.roomTypeId).toBe('couple-suite');

      service.calculateQuote.mockClear().mockReturnValue(of({ ...price, roomTypeId: 'river-villa', totalAmount: 2950000 }));
      component.updateStay('guests', 3);
      vi.advanceTimersByTime(300);
      fixture.detectChanges();

      expect(component.selectedRoom()?.roomTypeId).toBe('river-villa');
      expect(component.quote()?.roomTypeId).toBe('river-villa');
      expect(component.autoSwitchedRoomNotice()).toContain('Riverfront Private Pool Villa');
      expect(el.querySelector('[data-testid="auto-switched-room-notice"]')?.textContent).toContain('3 khách');
      expect(el.querySelector('[data-testid="sticky-quote-auto-switched-notice"]')?.textContent).toContain('Riverfront Private Pool Villa');
      expect(el.querySelector('[data-testid="mobile-sticky-quote-bar"] [data-testid="mobile-sticky-auto-switched-notice"]')?.textContent).toContain('3 khách');
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders compact 1-line stay-summary-bar by default and toggles inline editor with accessible guest -/+ stepper and duration select (F5, F8 Option 2A)', () => {
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    // Default compact 1-line stay summary bar
    expect(component.isStayEditorOpen()).toBe(false);
    const summaryBar = el.querySelector('[data-testid="stay-summary-bar"]');
    expect(summaryBar).not.toBeNull();
    expect(summaryBar?.textContent).toContain('Theo ngày');
    expect(summaryBar?.textContent).toContain('20/10 – 22/10 · 2 đêm');
    expect(summaryBar?.textContent).toContain('4 khách');
    expect(summaryBar?.textContent).not.toContain('người lớn');
    expect(el.querySelector('[data-testid="stay-editor-panel"]')).toBeNull();

    const toggleOpenBtn = el.querySelector('[data-testid="toggle-stay-editor-btn"]') as HTMLButtonElement | null;
    expect(toggleOpenBtn?.textContent).toContain('Đổi lịch & khách');
    expect(toggleOpenBtn?.getAttribute('aria-expanded')).toBe('false');
    expect(toggleOpenBtn?.className).toContain('min-h-11');

    // Expand stay editor
    toggleOpenBtn?.click();
    fixture.detectChanges();
    expect(component.isStayEditorOpen()).toBe(true);
    expect(el.querySelector('[data-testid="stay-summary-bar"]')).toBeNull();
    expect(el.querySelector('[data-testid="stay-editor-panel"]')).not.toBeNull();

    // Advisory: text-balance on h1 and #stay-title
    expect(el.querySelector('h1')?.className).toContain('text-balance');
    expect(el.querySelector('#stay-title')?.className).toContain('text-balance');

    // Guest stepper replaces raw number input and has no shadow-2xs nested card warning
    expect(el.querySelector('input#stay-guests')).toBeNull();
    const guestsOutput = el.querySelector('output#stay-guests') as HTMLOutputElement | null;
    const decreaseBtn = el.querySelector('[data-testid="stay-guests-decrease"]') as HTMLButtonElement | null;
    const increaseBtn = el.querySelector('[data-testid="stay-guests-increase"]') as HTMLButtonElement | null;
    expect(guestsOutput).not.toBeNull();
    expect(guestsOutput?.className).toContain('tabular-nums');
    expect(guestsOutput?.textContent?.trim()).toBe('4 khách');
    expect(guestsOutput?.parentElement?.className).not.toContain('shadow-2xs');
    expect(decreaseBtn?.getAttribute('aria-label')).toBe('Giảm số khách');
    expect(increaseBtn?.getAttribute('aria-label')).toBe('Tăng số khách');
    expect(decreaseBtn?.className).toContain('min-h-11');
    expect(decreaseBtn?.className).toContain('min-w-11');
    expect(increaseBtn?.className).toContain('min-h-11');
    expect(increaseBtn?.className).toContain('min-w-11');

    const updateSpy = vi.spyOn(component, 'updateStay');
    increaseBtn?.click();
    fixture.detectChanges();
    expect(updateSpy).toHaveBeenCalledWith('guests', 5);
    expect(component.stay().guests).toBe(5);
    expect(guestsOutput?.textContent?.trim()).toBe('5 khách');

    decreaseBtn?.click();
    fixture.detectChanges();
    expect(updateSpy).toHaveBeenCalledWith('guests', 4);
    expect(component.stay().guests).toBe(4);

    // Clamps at 1 and 20
    component.updateStay('guests', 1);
    fixture.detectChanges();
    expect(decreaseBtn?.disabled).toBe(true);
    component.adjustGuests(-1);
    expect(component.stay().guests).toBe(1);

    component.updateStay('guests', 20);
    fixture.detectChanges();
    expect(increaseBtn?.disabled).toBe(true);
    component.adjustGuests(1);
    expect(component.stay().guests).toBe(20);

    // Unified BookingDatePickerComponent renders Hourly duration select with compact=true, showCaptions=false
    expect(el.querySelector('app-booking-date-picker')).not.toBeNull();
    component.updateStay('rentalType', 'Hourly');
    fixture.detectChanges();
    expect(el.querySelector('input#stay-duration-hours')).toBeNull();
    const durationSelect = el.querySelector('app-booking-date-picker select[name="bookingDurationHours"]') as HTMLSelectElement | null;
    expect(durationSelect).not.toBeNull();
    const optionValues = Array.from(durationSelect?.options ?? []).map(o => o.value);
    const optionTexts = Array.from(durationSelect?.options ?? []).map(o => o.textContent?.trim());
    expect(optionValues).toEqual(['1', '2', '3', '4', '5', '6', '8', '12']);
    expect(optionTexts).toEqual(['1 giờ', '2 giờ', '3 giờ', '4 giờ', '5 giờ', '6 giờ', '8 giờ', '12 giờ']);

    if (durationSelect) {
      durationSelect.value = '6';
      durationSelect.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    }
    expect(updateSpy).toHaveBeenCalledWith('durationHours', 6);
    expect(component.stay().durationHours).toBe(6);

    // Collapse back via Thu gọn button
    const collapseBtn = el.querySelector('[data-testid="toggle-stay-editor-btn"]') as HTMLButtonElement | null;
    expect(collapseBtn?.textContent).toContain('Thu gọn');
    expect(collapseBtn?.getAttribute('aria-expanded')).toBe('true');
    collapseBtn?.click();
    fixture.detectChanges();
    expect(component.isStayEditorOpen()).toBe(false);
    expect(el.querySelector('[data-testid="stay-summary-bar"]')).not.toBeNull();
  });

  it('shows dimmed stalePreviewQuote during edit/loading while keeping quote() null and blocking proceedToHold(), and clears on refresh or failure (F5)', () => {
    vi.useFakeTimers();
    try {
      const pendingRooms$ = new Subject<PublicRoomTypeAvailabilityDto[]>();
      const pendingQuote$ = new Subject<QuoteDto>();
      service.getAvailability.mockClear().mockReturnValueOnce(of([room])).mockReturnValueOnce(pendingRooms$);
      service.calculateQuote.mockClear().mockReturnValueOnce(of(price)).mockReturnValueOnce(pendingQuote$);

      const fixture = TestBed.createComponent(PropertyDetailPageComponent);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      const el = fixture.nativeElement as HTMLElement;

      expect(component.quote()?.totalAmount).toBe(1234000);
      expect(component.stalePreviewQuote()).toBeNull();

      // Edit guests: quote() immediately null (CTA blocked), stalePreviewQuote preserves previous preview
      component.updateStay('guests', 3);
      fixture.detectChanges();
      expect(component.quote()).toBeNull();
      expect(component.stalePreviewQuote()?.totalAmount).toBe(1234000);
      expect(el.querySelector('[data-testid="sticky-quote-updating-indicator"]')?.textContent).toContain('Đang cập nhật báo giá…');
      const stalePreviewEl = el.querySelector('[data-testid="sticky-quote-stale-preview"]');
      expect(stalePreviewEl).not.toBeNull();
      expect(stalePreviewEl?.textContent).toContain('1.234.000');

      component.proceedToHold();
      expect(navigate).not.toHaveBeenCalled();

      // Debounce fires availabilityLoading -> still shows dimmed stale preview
      vi.advanceTimersByTime(300);
      fixture.detectChanges();
      expect(component.availabilityLoading()).toBe(true);
      expect(component.quote()).toBeNull();
      expect(el.querySelector('[data-testid="sticky-quote-stale-preview"]')).not.toBeNull();

      // Availability resolves and quoteLoading begins -> still shows dimmed stale preview
      pendingRooms$.next([room]);
      fixture.detectChanges();
      expect(component.quoteLoading()).toBe(true);
      expect(component.quote()).toBeNull();
      expect(el.querySelector('[data-testid="sticky-quote-stale-preview"]')).not.toBeNull();

      // Fresh quote arrives -> clears stalePreviewQuote and restores active quote
      pendingQuote$.next({ ...price, totalAmount: 1450000 });
      fixture.detectChanges();
      expect(component.quote()?.totalAmount).toBe(1450000);
      expect(component.stalePreviewQuote()).toBeNull();
      expect(el.querySelector('[data-testid="sticky-quote-stale-preview"]')).toBeNull();

      // Incompatible availability (0 compatible rooms) clears stalePreviewQuote
      service.getAvailability.mockReturnValueOnce(of([]));
      component.updateStay('guests', 10);
      expect(component.stalePreviewQuote()?.totalAmount).toBe(1450000);
      vi.advanceTimersByTime(300);
      fixture.detectChanges();
      expect(component.rooms()).toEqual([]);
      expect(component.stalePreviewQuote()).toBeNull();
      expect(el.querySelector('[data-testid="sticky-quote-stale-preview"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders --surface-subtle skeleton placeholder during initial property loading without pi-spinner (F8)', () => {
    const pendingProperty$ = new Subject<PublicPropertyDto>();
    service.getPropertyBySlug.mockReturnValue(pendingProperty$);

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const skeleton = el.querySelector('[data-testid="property-detail-skeleton"]');
    expect(skeleton).not.toBeNull();
    expect(skeleton?.getAttribute('role')).toBe('status');
    expect(skeleton?.querySelector('.pi-spinner')).toBeNull();
    expect(skeleton?.innerHTML).toContain('--surface-subtle');
  });

  it('renders room-policy-badges ONCE above rooms list even with multiple rooms and keeps copy-coordinates outside map canvas (F11, F12)', () => {
    const secondRoom = { ...room, roomTypeId: 'suite-2', roomTypeName: 'Suite Deluxe' } as PublicRoomTypeAvailabilityDto;
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      latitude: 10.8745,
      longitude: 106.6985,
    } as PublicPropertyDto));
    service.getAvailability.mockReturnValue(of([room, secondRoom]));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('[data-testid="room-policy-badges"]')).toHaveLength(1);
    const mapBox = el.querySelector('[data-testid="property-location-map"]');
    const copyBtn = el.querySelector('[data-testid="copy-coordinates-btn"]');
    expect(copyBtn).not.toBeNull();
    expect(copyBtn?.textContent).toContain('10.8745, 106.6985');
    expect(mapBox?.contains(copyBtn as Node)).toBe(false);
  });

  it('displays stay unit label on minRoomPrice and total stay clarity next to quote total in mobile sticky bar (F9)', () => {
    service.getAvailability.mockReturnValue(of([{ ...room, dailyPrice: 3200000 }]));
    service.calculateQuote.mockReturnValue(new Subject<QuoteDto>());

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;
    const stickyBar = el.querySelector('[data-testid="mobile-sticky-quote-bar"]');

    // When quote is not resolved yet, minRoomPrice shows stay unit label
    component.quoteLoading.set(false);
    component.quote.set(null);
    fixture.detectChanges();
    expect(stickyBar?.querySelector('[data-testid="mobile-sticky-base-price-unit"]')?.textContent?.trim()).toBe('/ đêm');
    expect(stickyBar?.textContent).toMatch(/3[.,]200[.,]000/);

    // When quote is active, totalAmount shows total stay duration clarity
    service.calculateQuote.mockReturnValue(of(price));
    component.selectRoom({ ...room, dailyPrice: 3200000 });
    fixture.detectChanges();
    expect(stickyBar?.querySelector('[data-testid="mobile-sticky-quote-duration"]')?.textContent?.trim()).toBe('Tổng • 2 đêm');
  });

  it('suppresses stay-changed-recheck-notice during 300ms debounce & loading, shows it on failed recheck, and renders selected room CTA copy + ring (F7)', () => {
    vi.useFakeTimers();
    try {
      const pendingRooms$ = new Subject<PublicRoomTypeAvailabilityDto[]>();
      service.getAvailability
        .mockClear()
        .mockReturnValueOnce(of([room]))
        .mockReturnValueOnce(pendingRooms$);

      const fixture = TestBed.createComponent(PropertyDetailPageComponent);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      const el = fixture.nativeElement as HTMLElement;

      // Selected room card uses solid ring-1 ring-[var(--brand-primary)] (no /25 opacity modifier) and clean CTA copy
      const selectedBtn = Array.from(el.querySelectorAll('article button')).find(btn =>
        btn.textContent?.includes('Đang chọn hạng phòng này')
      );
      expect(selectedBtn).toBeDefined();
      expect(selectedBtn?.querySelector('.pi-check-circle')).not.toBeNull();
      expect(el.textContent).not.toContain('Đã chọn — Bấm để tính lại giá');
      const selectedCard = selectedBtn?.closest('article');
      expect(selectedCard?.className).toContain('ring-1');
      expect(selectedCard?.className).toContain('ring-[var(--brand-primary)]');
      expect(selectedCard?.className).not.toContain('ring-[var(--brand-primary)]/25');

      // Mid-edit during 300ms debounce: notice stays suppressed
      component.updateStay('guests', 3);
      fixture.detectChanges();
      expect(component.isRecheckScheduled()).toBe(true);
      expect(el.querySelector('[data-testid="stay-changed-recheck-notice"]')).toBeNull();

      // Debounce fires -> availabilityLoading is true -> notice still suppressed
      vi.advanceTimersByTime(300);
      fixture.detectChanges();
      expect(component.isRecheckScheduled()).toBe(false);
      expect(component.availabilityLoading()).toBe(true);
      expect(el.querySelector('[data-testid="stay-changed-recheck-notice"]')).toBeNull();

      // If auto-recheck fails -> manual recheck notice appears
      pendingRooms$.error(new Error('Network error'));
      fixture.detectChanges();
      expect(component.availabilityLoading()).toBe(false);
      expect(component.stayDirtySinceCheck()).toBe(true);
      expect(el.querySelector('[data-testid="stay-changed-recheck-notice"]')).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders font-bold h1 and normalizes urban tower room photos for An Lâm Retreats Saigon River + An Lâm Garden Suite (F11)', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      propertyType: 'Resort',
      name: 'An Lâm Retreats Saigon River',
      addressLine: '21/4 Trung Street, Thuận An, Bình Dương',
      thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: ['/images/saigon-riverside-tower.png'],
    } as PublicPropertyDto));
    service.getAvailability.mockReturnValue(of([
      {
        ...room,
        roomTypeId: 'an-lam-garden',
        name: 'An Lâm Garden Suite',
        roomTypeName: 'An Lâm Garden Suite',
        imageUrl: '/images/executive-suite-river.png',
      },
      {
        ...room,
        roomTypeId: 'an-lam-villa',
        name: 'Riverfront Pool Villa',
        roomTypeName: 'Riverfront Pool Villa',
        imageUrl: '/images/presidential-penthouse.png',
      },
    ]));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const h1 = el.querySelector('h1');
    expect(h1?.className).toContain('font-display');
    expect(h1?.className).toContain('font-bold');
    expect(h1?.className).not.toContain('font-normal');

    const roomImgs = Array.from(el.querySelectorAll('article img')) as HTMLImageElement[];
    expect(roomImgs).toHaveLength(2);
    expect(roomImgs[0].getAttribute('src')).toBe('/images/riverside-garden-retreat.webp');
    expect(roomImgs[1].getAttribute('src')).toBe('/images/standard-twin-heritage.webp');
    for (const img of roomImgs) {
      expect(img.getAttribute('src')).not.toContain('executive-suite-river');
      expect(img.getAttribute('src')).not.toContain('presidential-penthouse');
      expect(img.getAttribute('src')).not.toContain('saigon-riverside-tower');
    }
  });

  it('sets dynamic document Title, renders 8:4 single-photo hero with sync decode, bold Lora headings, concise star rating, and flat inner callouts (F3, F17, F20, F23)', () => {
    const titleService = TestBed.inject(Title);
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      name: 'An Lâm Retreats Saigon River',
      starRating: 5,
      addressLine: '21/4 Khu phố Trung, Vĩnh Phú, Thuận An, Bình Dương',
      thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: ['/images/saigon-riverside-tower.png'],
      latitude: 10.8745, longitude: 106.6985,
      nearbyLandmarks: [
        { landmarkId: 'lm-1', landmarkName: 'Sông Sài Gòn', landmarkSlug: 'song-sai-gon', category: 'Heritage', distanceMeters: 120 },
      ],
    } as PublicPropertyDto));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    // F17: Dynamic document title
    expect(titleService.getTitle()).toBe('An Lâm Retreats Saigon River — LuxeStay');

    // F3 & F8: Single-photo split with full-size zoom and high priority decoding
    const grid = el.querySelector('[data-testid="property-gallery-grid"]');
    expect(grid?.className).toContain('md:grid-cols-12');
    const heroBox = grid?.querySelector('[data-testid="hero-photo-container"]');
    expect(heroBox?.className).toContain('md:col-span-8');
    expect(heroBox?.getAttribute('aria-haspopup')).toBe('dialog');
    const heroImg = heroBox?.querySelector('img');
    expect(heroImg?.getAttribute('decoding')).toBe('sync');
    expect(heroImg?.getAttribute('fetchpriority')).toBe('high');
    const highlights = el.querySelector('[data-testid="single-photo-highlights"]');
    expect(highlights?.className).toContain('md:col-span-4');
    expect(highlights?.textContent).toContain('Điểm nổi bật tại cơ sở');

    // F20: Bold Lora headings + concise star rating
    expect(el.textContent).toContain('5 sao');
    expect(el.textContent).not.toContain('Tiêu chuẩn cao cấp');
    const roomsTitle = el.querySelector('#rooms-title');
    expect(roomsTitle?.className).toContain('font-bold');
    expect(roomsTitle?.className).not.toContain('font-normal');
    const roomHeading = el.querySelector('article h3');
    expect(roomHeading?.className).toContain('font-bold');
    expect(roomHeading?.className).not.toContain('font-normal');

    // F23: Borderless inner info callouts inside bordered sections
    const policyBadges = el.querySelector('[data-testid="room-policy-badges"]');
    expect(policyBadges?.className).not.toContain('border ');

    // F15: Unified font-display on section headings
    expect(el.querySelector('#location-map-title')?.className).toContain('font-display');
    expect(el.querySelector('#reviews-section-title')?.className).toContain('font-display');
  });

  it('distinguishes exact-GPS OSM tile offline state from approximate area pill (F5) and shows loading state in mobile sticky bar (F6b)', () => {
    const pendingQuote$ = new Subject<QuoteDto>();
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      latitude: 10.8745,
      longitude: 106.6985,
    } as PublicPropertyDto));
    service.calculateQuote.mockReturnValue(pendingQuote$);

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    // F6b: while quoteLoading() is true, mobile sticky bar shows loading state instead of flashing "Chọn phòng"
    const stickyBar = el.querySelector('[data-testid="mobile-sticky-quote-bar"]');
    expect(stickyBar?.querySelector('[data-testid="mobile-sticky-quote-loading"]')?.textContent).toContain('Đang tính giá trực tiếp...');
    const loadingCta = stickyBar?.querySelector('[data-testid="mobile-sticky-loading-cta"]') as HTMLButtonElement | null;
    expect(loadingCta?.disabled).toBe(true);
    expect(loadingCta?.textContent).toContain('Đang cập nhật...');
    expect(stickyBar?.textContent).not.toContain('Chọn phòng');

    pendingQuote$.next(price);
    fixture.detectChanges();
    expect(stickyBar?.querySelector('[data-testid="mobile-sticky-quote-loading"]')).toBeNull();
    expect(stickyBar?.textContent).toContain('Giữ phòng ngay');
    expect(stickyBar?.textContent).toContain('Trong 15 phút');
    expect(stickyBar?.textContent).toContain('Đổi hạng');
    const roomName = stickyBar?.querySelector('[data-testid="mobile-selected-room-name"]');
    expect(roomName?.classList.contains('truncate')).toBe(false);
    expect(roomName?.classList.contains('whitespace-normal')).toBe(true);
    expect(stickyBar?.textContent).not.toContain('Giữ Phòng Ngay');

    // F5 & F6: exact GPS present + raster and vector maps both fail -> shows offline pill (never "Bản đồ khu vực")
    expect(el.querySelector('[data-testid="property-approximate-location-pill"]')).toBeNull();
    const probeTile = el.querySelector('app-osm-tile-map img[src^="https://tile.openstreetmap.org/"]');
    expect(probeTile?.getAttribute('referrerpolicy')).toBe('origin');
    probeTile?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    const fallback = fixture.debugElement.query(By.css('app-open-free-map-layer'));
    expect(fallback).toBeTruthy();
    fallback.triggerEventHandler('failed');
    fixture.detectChanges();
    const offlinePill = el.querySelector('[data-testid="osm-offline-pill"]');
    expect(offlinePill?.textContent).toContain('Không tải được nền bản đồ — dùng nút Chỉ đường');
    expect(offlinePill?.textContent).not.toContain('Bản đồ khu vực');
    expect(offlinePill?.querySelector('[data-testid="osm-directions-link"]')).toBeNull();
    expect(offlinePill?.querySelector('[data-testid="osm-retry-tiles-btn"]')?.className).toContain('min-h-11');
  });

  it('renders Warm Linen reviews loading skeleton without flashing star-only empty state, hides duplicate mobile aside CTA, and scrolls smoothly to #propertyQuoteAside (F5, F16)', () => {
    const pendingReviews$ = new Subject<any>();
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      reviewCount: 6,
      ratingAverage: 4.9,
    } as PublicPropertyDto));
    service.getPropertyReviewsSummary.mockReturnValue(pendingReviews$);

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const reviewsSkeleton = el.querySelector('[data-testid="reviews-loading-skeleton"]');
    expect(reviewsSkeleton).not.toBeNull();
    expect(reviewsSkeleton?.getAttribute('role')).toBe('status');
    expect(reviewsSkeleton?.getAttribute('aria-live')).toBe('polite');
    expect(reviewsSkeleton?.textContent).toContain('Đang tải nhận xét từ khách lưu trú...');
    expect(el.querySelector('[data-testid="reviews-empty-state"]')).toBeNull();
    expect(el.textContent).not.toContain('Khách hàng chỉ chấm điểm sao');

    pendingReviews$.next({
      propertyId: 'p',
      propertyName: 'Hotel',
      propertySlug: 'hotel',
      averageRating: 4.9,
      totalReviews: 6,
      cleanlinessAverage: 5,
      locationAverage: 4.8,
      serviceAverage: 5,
      valueAverage: 4.9,
      ratingDistribution: {},
      reviews: [],
    });
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="reviews-loading-skeleton"]')).toBeNull();
    expect(el.querySelector('[data-testid="reviews-empty-state"]')?.textContent).toContain(
      'Khách hàng chỉ chấm điểm sao (chưa để lại nhận xét văn bản)'
    );

    const quoteAside = el.querySelector('aside#propertyQuoteAside') as HTMLElement | null;
    expect(quoteAside).not.toBeNull();
    const desktopHoldCta = Array.from(quoteAside?.querySelectorAll('button') ?? []).find(b =>
      b.textContent?.includes('Tiếp tục giữ phòng & đặt ngay')
    );
    expect(desktopHoldCta?.className).toContain('hidden');
    expect(desktopHoldCta?.className).toContain('lg:flex');
    expect(desktopHoldCta?.className).not.toContain('uppercase');
    expect(desktopHoldCta?.className).toContain('disabled:bg-[var(--surface-subtle)]');
    expect(desktopHoldCta?.className).toContain('disabled:text-[var(--text-muted)]');
    expect(desktopHoldCta?.className).toContain('disabled:border-[var(--border-subtle)]');
    expect(desktopHoldCta?.className).toContain('disabled:opacity-100');
    expect(desktopHoldCta?.className).toContain('disabled:shadow-none');
    expect(desktopHoldCta?.className).not.toContain('disabled:opacity-40');
    expect(desktopHoldCta?.className).not.toContain('disabled:opacity-50');

    const scrollSpy = vi.fn();
    if (quoteAside) {
      quoteAside.scrollIntoView = scrollSpy;
    }
    const viewDetailsBtn = el.querySelector('[data-testid="mobile-scroll-to-quote-btn"]') as HTMLAnchorElement | null;
    expect(viewDetailsBtn).not.toBeNull();
    expect(viewDetailsBtn?.className).toContain('min-h-11');
    expect(viewDetailsBtn?.textContent).toContain('Xem chi tiết giá');
    viewDetailsBtn?.click();
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('uses semantic sub-rating bars, live 1s quote expiry countdown with DestroyRef cleanup, and terracotta primary booking CTAs (F9, F14)', () => {
    vi.useFakeTimers();
    try {
      const baseTime = new Date('2026-12-06T12:00:00Z');
      vi.setSystemTime(baseTime);
      const expiresAtUtc = new Date(baseTime.getTime() + (14 * 60 + 30) * 1000).toISOString();

      service.getPropertyReviewsSummary.mockReturnValue(of({
        propertyId: 'p',
        totalReviews: 12,
        averageRating: 4.9,
        cleanlinessAverage: 5.0,
        locationAverage: 4.8,
        serviceAverage: 5.0,
        valueAverage: 3.2,
        reviews: [],
      }));
      service.calculateQuote.mockReturnValue(of({
        ...price,
        expiresAtUtc,
      }));

      const fixture = TestBed.createComponent(PropertyDetailPageComponent);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      // F9: 5.0/5 sub-rating bar uses --brand-primary (no bg-rose-500 / bg-amber-600), < 3.5 uses warning token
      const bars = Array.from(el.querySelectorAll('.overflow-hidden > .h-1\\.5.rounded-full')) as HTMLElement[];
      expect(bars.length).toBe(4);
      expect(bars.some(b => b.className.includes('bg-rose-500'))).toBe(false);
      expect(bars.some(b => b.className.includes('bg-amber-600'))).toBe(false);
      expect(bars[2].className).toContain('bg-[var(--brand-primary)]');
      expect(bars[3].className).toContain('bg-[var(--status-warning-fg)]');

      // F4 & F14: Explicit "Hiệu lực báo giá:" label + live 1s countdown + inline refresh button when expired
      const countdownEl = el.querySelector('[data-testid="quote-expiry-countdown"]');
      expect(countdownEl?.textContent).toContain('Hiệu lực báo giá: Còn 14:30');
      expect(countdownEl?.textContent).toContain('(đến');

      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
      expect(countdownEl?.textContent).toContain('Hiệu lực báo giá: Còn 14:29');

      // Expire quote -> shows inline "Làm mới báo giá" button right inside the quote card
      vi.advanceTimersByTime(14 * 60 * 1000 + 30 * 1000);
      fixture.detectChanges();
      expect(countdownEl?.textContent).toContain('Báo giá đã hết hạn');
      const inlineRefreshBtn = el.querySelector('[data-testid="refresh-expired-quote-btn"]') as HTMLButtonElement | null;
      expect(inlineRefreshBtn).not.toBeNull();
      expect(inlineRefreshBtn?.textContent).toContain('Làm mới báo giá');

      const freshExpiresAtUtc = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      service.calculateQuote.mockClear().mockReturnValue(of({
        ...price,
        expiresAtUtc: freshExpiresAtUtc,
      }));
      inlineRefreshBtn?.click();
      fixture.detectChanges();
      expect(service.calculateQuote).toHaveBeenCalledTimes(1);
      expect(el.querySelector('[data-testid="quote-expiry-countdown"]')?.textContent).toContain('Hiệu lực báo giá: Còn 05:00');

      // Terracotta Warmth Option 2A CTAs on both desktop sticky aside and mobile sticky bar
      const desktopHoldCta = Array.from(el.querySelectorAll('aside button')).find(b =>
        b.textContent?.includes('Tiếp tục giữ phòng & đặt ngay')
      );
      expect(desktopHoldCta?.className).toContain('bg-[var(--brand-cta)]');
      expect(desktopHoldCta?.className).toContain('hover:bg-[var(--brand-cta-hover)]');
      expect(desktopHoldCta?.className).toContain('text-[var(--brand-cta-fg,#FFFFFF)]');

      const mobileHoldCta = Array.from(el.querySelectorAll('[data-testid="mobile-sticky-quote-bar"] button')).find(b =>
        b.textContent?.includes('Giữ phòng ngay')
      );
      expect(mobileHoldCta).toBeDefined();
      expect(mobileHoldCta?.className).toContain('bg-[var(--brand-cta)]');
      expect(mobileHoldCta?.className).toContain('hover:bg-[var(--brand-cta-hover)]');
      expect(mobileHoldCta?.className).toContain('disabled:bg-[var(--surface-subtle)]');
      expect(mobileHoldCta?.className).toContain('disabled:text-[var(--text-muted)]');
      expect(mobileHoldCta?.className).toContain('disabled:border-[var(--border-subtle)]');
      expect(mobileHoldCta?.className).toContain('disabled:opacity-100');
      expect(mobileHoldCta?.className).not.toContain('disabled:opacity-50');

      const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
      fixture.destroy();
      expect(clearIntervalSpy).toHaveBeenCalled();
      clearIntervalSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders dual <Locality> · <34-Province> location badge, normalizes legacy province suffixes, and applies flex-wrap on review metadata row for 390x844 (F8, F13)', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      name: 'An Lâm Retreats Saigon River',
      addressLine: '21/4 Khu phố Trung, Phường Vĩnh Phú, Thuận An, Tỉnh Bình Dương',
      wardName: 'Phường Vĩnh Phú',
      city: 'Thuận An',
      provinceName: 'Bình Dương',
      reviewCount: 1,
      ratingAverage: 5.0,
    } as PublicPropertyDto));
    service.getPropertyReviewsSummary.mockReturnValue(of({
      propertyId: 'p',
      propertyName: 'An Lâm Retreats Saigon River',
      propertySlug: 'an-lam-retreats-saigon-river',
      averageRating: 5.0,
      totalReviews: 1,
      cleanlinessAverage: 5.0,
      locationAverage: 5.0,
      serviceAverage: 5.0,
      valueAverage: 5.0,
      ratingDistribution: { 5: 1 },
      reviews: [
        {
          id: 'rev-1',
          guestName: 'Nguyễn Minh Anh',
          rating: 5,
          comment: 'Không gian xanh mát bên sông Sài Gòn.',
          createdAt: '2026-12-01T10:00:00Z',
          roomTypeName: 'An Lâm Garden Suite',
        },
      ],
    }));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('[data-testid="property-location-badge"]')?.textContent?.trim()).toBe(
      'Thuận An · TP. Hồ Chí Minh'
    );
    expect(el.querySelector('[data-testid="property-hero-address"]')?.textContent?.trim()).toBe(
      '21/4 Khu phố Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh'
    );
    expect(el.textContent).not.toContain('Tỉnh Bình Dương');

    const roomSpan = Array.from(el.querySelectorAll('article span')).find(
      s => s.textContent?.trim() === 'An Lâm Garden Suite'
    );
    expect(roomSpan).toBeDefined();
    expect(roomSpan?.parentElement?.className).toContain('flex-wrap');
    expect(roomSpan?.parentElement?.className).toContain('gap-x-2');
    expect(roomSpan?.parentElement?.className).toContain('gap-y-1');
  });

  it('parallelizes initial quote with availability when PublicPropertyDto.availableRoomTypes carries rooms without redundant calculateQuote round-trips, localizes LandmarkCategory, and degrades broken hero/room images to Warm Linen monograms (F7, F8, F15)', () => {
    const seededRoom: PublicRoomTypeAvailabilityDto = {
      ...room,
      roomTypeId: 'r',
      name: 'Riverside Pool Villa',
      roomTypeName: 'Riverside Pool Villa',
      maxGuests: 4,
      availableRoomsCount: 2,
      dailyPrice: 1234000,
      imageUrl: 'https://cdn.example.com/broken-room.jpg',
    };
    const pendingAvailability$ = new Subject<PublicRoomTypeAvailabilityDto[]>();
    const pendingReviews$ = new Subject<any>();

    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      name: 'An Lâm Retreats Saigon River',
      thumbnailUrl: 'https://cdn.example.com/broken-hero.jpg',
      galleryUrls: ['https://cdn.example.com/broken-hero.jpg'],
      availableRoomTypes: [seededRoom],
      latitude: 10.8745, longitude: 106.6985,
      nearbyLandmarks: [
        { landmarkId: 'lm-1', landmarkName: 'Chợ đêm Đà Lạt', landmarkSlug: 'cho-dem', category: 'NightMarket' as any, distanceMeters: 250 },
        { landmarkId: 'lm-2', landmarkName: 'Phố cổ Hội An', landmarkSlug: 'pho-co', category: 'Heritage', distanceMeters: 400 },
        { landmarkId: 'lm-3', landmarkName: 'Điểm mới', landmarkSlug: 'diem-moi', category: 'CustomPascalEnum' as any, distanceMeters: 600 },
      ],
    } as PublicPropertyDto));
    service.getAvailability.mockClear().mockReturnValue(pendingAvailability$);
    service.getPropertyReviewsSummary.mockClear().mockReturnValue(pendingReviews$);
    service.calculateQuote.mockClear().mockReturnValue(of(price));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    // F7: Reviews, availability, and preflight quote all run concurrently without blocking on pendingAvailability$ or pendingReviews$
    expect(service.getPropertyReviewsSummary).toHaveBeenCalledTimes(1);
    expect(service.getAvailability).toHaveBeenCalledTimes(1);
    expect(service.calculateQuote).toHaveBeenCalledTimes(1);
    expect(component.selectedRoom()?.roomTypeId).toBe('r');
    expect(component.quote()?.totalAmount).toBe(1234000);

    // When getAvailability resolves with the same room, zero redundant calculateQuote call is issued
    pendingAvailability$.next([seededRoom]);
    fixture.detectChanges();
    expect(service.calculateQuote).toHaveBeenCalledTimes(1);
    expect(component.availabilityChecked()).toBe(true);
    expect(component.quote()?.totalAmount).toBe(1234000);

    // F8: Vietnamese LandmarkCategory labels with zero raw English enum leakage
    const text = el.textContent ?? '';
    expect(text).toContain('Chợ đêm & Ẩm thực');
    expect(text).toContain('Di sản & Phố cổ');
    expect(text).toContain('Điểm tham quan');
    expect(text).not.toContain('NightMarket');
    expect(text).not.toContain('Heritage');
    expect(text).not.toContain('CustomPascalEnum');

    // F7: Broken hero & room <img> URLs degrade cleanly to Warm Linen architectural monogram fallbacks
    const heroImg = el.querySelector('[data-testid="hero-photo-container"] img') as HTMLImageElement | null;
    expect(heroImg).not.toBeNull();
    heroImg?.dispatchEvent(new Event('error'));
    const roomImg = el.querySelector('article img') as HTMLImageElement | null;
    expect(roomImg).not.toBeNull();
    roomImg?.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="hero-monogram-fallback"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="hero-monogram-badge"]')?.textContent?.trim()).toBe('AL');
    expect(el.querySelector('[data-testid="room-monogram-fallback"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="room-monogram-badge"]')?.textContent?.trim()).toBe('RP');

    // F15: Error retry button uses semantic --status-danger-fg token (zero bg-rose-600)
    component.error.set('Lỗi kết nối tạm thời');
    fixture.detectChanges();
    const retryBtn = el.querySelector('[role="alert"] button') as HTMLButtonElement | null;
    expect(retryBtn?.className).toContain('bg-[var(--status-danger-fg)]');
    expect(retryBtn?.className).not.toContain('bg-rose-600');
  });

  it('renders canonical property type badge, unified "khách" terminology, and non-redundant single-photo-highlights facts without duplicate address or 15-min hold copy (Run-12 F15, F16, F18)', () => {
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      propertyType: 'Resort',
      propertyTypeName: 'Khu nghỉ dưỡng',
      name: 'An Lâm Retreats Saigon River',
      allowedRentalTypes: ['Daily', 'Hourly', 'Overnight'],
      checkInTime: '14:00:00',
      checkOutTime: '12:00:00',
      reviewCount: 8,
      ratingAverage: 4.9,
      addressLine: '21/4 Đường Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh',
      thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: ['/images/saigon-riverside-tower.png'],
      latitude: 10.8745, longitude: 106.6985,
      nearbyLandmarks: [
        { landmarkId: 'lm-1', landmarkName: 'Sông Sài Gòn', landmarkSlug: 'song-sai-gon', category: 'River' as any, distanceMeters: 120 },
      ],
    } as PublicPropertyDto));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('[data-testid="property-type-badge"]')?.textContent?.trim()).toBe('Resort nghỉ dưỡng');
    expect(el.querySelector('[data-testid="stay-summary-guests"]')?.textContent?.trim()).toBe('4 khách');

    const highlights = el.querySelector('[data-testid="single-photo-highlights"]');
    expect(highlights).not.toBeNull();
    expect(highlights?.querySelector('.line-clamp-1')).toBeNull();
    const highlightsText = highlights?.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(highlightsText).toContain('Nhận phòng từ 14:00 · Trả phòng trước 12:00');
    expect(highlightsText).toContain('Hỗ trợ thuê Theo giờ · Qua đêm · Theo ngày');
    expect(highlightsText).toContain('Gần Sông Sài Gòn (120m)');
    expect(highlightsText).toContain('Đánh giá xác thực 4.9/5 từ 8 lượt lưu trú');
    expect(highlightsText).not.toContain('21/4 Đường Trung');
    expect(highlightsText).not.toContain('Giữ phòng tạm thời 15 phút');
    expect(highlightsText).not.toContain('Miễn phí hủy trước');
  });

  it('enforces single-truth honest media on live catalog slugs (monogram on azerai-can-tho-resort, 1-to-1 photo on an-lam-retreats-saigon-river without colliding room stock photos, and real uploads preserved) (Run-13 F3)', () => {
    // 1. Non-flagship live catalog slug (azerai-can-tho-resort) with recycled /images/* seed fallbacks -> renders honest hero & room monograms
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      slug: 'azerai-can-tho-resort',
      name: 'Azerai Cần Thơ Resort',
      propertyType: 'Resort',
      addressLine: 'Cồn Ấu, Phường Hưng Phú, TP. Cần Thơ',
      thumbnailUrl: '/images/standard-twin-heritage.png',
      galleryUrls: ['/images/riverside-garden-retreat.png', '/images/standard-twin-heritage.png'],
    } as PublicPropertyDto));
    service.getAvailability.mockReturnValue(of([
      {
        ...room,
        roomTypeId: 'azerai-lake',
        name: 'Lake Pavilion',
        roomTypeName: 'Lake Pavilion',
        imageUrl: '/images/riverside-garden-retreat.png',
      },
      {
        ...room,
        roomTypeId: 'azerai-uploaded',
        name: 'River Pool Villa',
        roomTypeName: 'River Pool Villa',
        imageUrl: '/uploads/rooms/azerai-real-villa.webp',
      },
    ]));

    const monogramFixture = TestBed.createComponent(PropertyDetailPageComponent);
    monogramFixture.detectChanges();
    const monogramEl = monogramFixture.nativeElement as HTMLElement;

    expect(monogramEl.querySelector('[data-testid="hero-monogram-fallback"]')).not.toBeNull();
    expect(monogramEl.querySelector('[data-testid="hero-photo-container"]')).toBeNull();
    expect(monogramEl.querySelectorAll('[data-testid="room-monogram-fallback"]')).toHaveLength(1);
    const roomImgsOnAzerai = Array.from(monogramEl.querySelectorAll('article img')) as HTMLImageElement[];
    expect(roomImgsOnAzerai).toHaveLength(1);
    expect(roomImgsOnAzerai[0].getAttribute('src')).toBe('/uploads/rooms/azerai-real-villa.webp');

    // 2. Canonical 1-to-1 flagship live slug (an-lam-retreats-saigon-river) -> keeps canonical hero, rejects another resort's hero on rooms
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      slug: 'an-lam-retreats-saigon-river',
      name: 'An Lâm Retreats Saigon River',
      propertyType: 'Resort',
      addressLine: '21/4 Đường Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh',
      thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: ['/images/saigon-riverside-tower.png', '/images/standard-twin-heritage.png'],
    } as PublicPropertyDto));
    service.getAvailability.mockReturnValue(of([
      {
        ...room,
        roomTypeId: 'an-lam-1',
        name: 'An Lâm Garden Suite',
        roomTypeName: 'An Lâm Garden Suite',
        imageUrl: '/images/riverside-garden-retreat.png',
      },
      {
        ...room,
        roomTypeId: 'an-lam-2',
        name: 'Heritage River Villa',
        roomTypeName: 'Heritage River Villa',
        imageUrl: '/images/standard-twin-heritage.png',
      },
    ]));

    const flagshipFixture = TestBed.createComponent(PropertyDetailPageComponent);
    flagshipFixture.detectChanges();
    const flagshipEl = flagshipFixture.nativeElement as HTMLElement;

    expect(flagshipEl.querySelector('[data-testid="hero-monogram-fallback"]')).toBeNull();
    expect(flagshipEl.querySelector('[data-testid="hero-photo-container"] img')?.getAttribute('src')).toBe(
      '/images/riverside-garden-retreat.webp'
    );
    const flagshipRoomImgs = Array.from(flagshipEl.querySelectorAll('article img')) as HTMLImageElement[];
    expect(flagshipRoomImgs).toHaveLength(1);
    expect(flagshipRoomImgs[0].getAttribute('src')).toBe('/images/riverside-garden-retreat.webp');
    expect(flagshipEl.querySelectorAll('[data-testid="room-monogram-fallback"]')).toHaveLength(1);
  });

  it('preserves active stay, hourly duration, and filter queryParams on parent <app-breadcrumb> links and back button (Run-13 F4)', () => {
    const route = TestBed.inject(ActivatedRoute);
    route.snapshot.queryParams = {
      stayMode: 'Hourly',
      hours: '3',
      checkInDate: '2099-10-20',
      checkInTime: '15:00',
      guests: '2',
      destinationKeyword: 'Đà Nẵng',
      promoCode: 'HOURLY10',
    };
    service.getPropertyBySlug.mockReturnValue(of({
      ...property,
      slug: 'an-lam-retreats-saigon-river',
      name: 'An Lâm Retreats Saigon River',
      allowedRentalTypes: ['Daily', 'Hourly'],
    } as PublicPropertyDto));

    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    const items = component.breadcrumbItems();
    expect(items[0].url).toBe('/booking');
    expect(items[0].queryParams).toEqual(
      expect.objectContaining({
        rentalType: 'Hourly',
        durationHours: 3,
        checkInDate: '2099-10-20',
        checkInTime: '15:00',
        guests: 2,
        destinationKeyword: 'Đà Nẵng',
        promoCode: 'HOURLY10',
      })
    );
    expect(items[1].url).toBe('/booking/explore');
    expect(items[1].queryParams).toEqual(items[0].queryParams);

    const backBtn = el.querySelector<HTMLButtonElement>('[data-testid="breadcrumb-back-btn"]');
    expect(backBtn).not.toBeNull();
    backBtn?.click();
    expect(navigate).toHaveBeenCalledWith(['/booking/explore'], {
      queryParams: expect.objectContaining({
        rentalType: 'Hourly',
        durationHours: 3,
        checkInDate: '2099-10-20',
        checkInTime: '15:00',
        guests: 2,
        destinationKeyword: 'Đà Nẵng',
        promoCode: 'HOURLY10',
      }),
    });
  });

  it('distinguishes a full stay estimate from a nightly rate and displays the actual balance after deposit', () => {
    service.getAvailability.mockReturnValue(of([{ ...room, calculatedQuoteTotal: 2000000 }]));
    service.calculateQuote.mockReturnValue(of({ ...price, depositRequired: 400000, promoDiscountAmount: 180000 }));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="room-base-price-unit"]')).toBeNull();
    expect(el.querySelector('[data-testid="room-quoted-total"]')?.textContent).toContain('1.234.000');
    expect(el.querySelector('[data-testid="sticky-quote-balance-row"]')?.textContent).toContain('834.000');
    expect(el.querySelector('[data-testid="mobile-sticky-quote-bar"]')?.textContent).toContain('400.000');
    expect(el.querySelector('article button[aria-pressed]')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('lets a guest refresh an expired quote on mobile without creating a hold', () => {
    service.calculateQuote.mockReturnValueOnce(of({ ...price, expiresAtUtc: '2000-01-01T00:00:00Z' }));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const refresh = el.querySelector<HTMLButtonElement>('[data-testid="mobile-refresh-quote"]');
    expect(refresh).not.toBeNull();
    expect(el.querySelector<HTMLButtonElement>('aside button[disabled]')?.textContent).toContain('Tiếp tục giữ phòng');
    refresh?.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="mobile-refresh-quote"]')).toBeNull();
    expect(el.querySelector('[data-testid="mobile-sticky-quote-bar"]')?.textContent).toContain('Giữ phòng ngay');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('uses the room thumbnail for zoom without changing the hotel gallery or requesting another quote', () => {
    service.getAvailability.mockReturnValue(of([{ ...room, name: 'Hạng đôi', imageUrl: '/uploads/rooms/twin.webp', images: ['/uploads/rooms/twin.webp', '/uploads/rooms/bath.webp'], amenities: ['Máy lạnh'] }]));
    const fixture = TestBed.createComponent(PropertyDetailPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;
    const original = component.galleryPhotos();
    const requests = service.calculateQuote.mock.calls.length;
    el.querySelector<HTMLButtonElement>('[data-testid="room-photo-zoom"]')?.click();
    expect(component.galleryPhotos().map(item => item.url)).toEqual(['/uploads/rooms/twin.webp', '/uploads/rooms/bath.webp']);
    component.onImageError('/uploads/rooms/twin.webp');
    expect(component.getRoomPhoto(component.rooms()[0])).toBe('/uploads/rooms/bath.webp');
    expect(el.querySelector('article details')?.textContent).toContain('Máy lạnh');
    component.openGallery();
    expect(component.galleryPhotos()).toEqual(original);
    expect(service.calculateQuote.mock.calls.length).toBe(requests);
  });
});
