// @vitest-environment jsdom
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
      { provide: PublicBookingService, useValue: service }, { provide: Router, useValue: { navigate } },
      { provide: ActivatedRoute, useValue: { paramMap: of(new Map([['slug', 'hotel']])), snapshot: { paramMap: new Map([['slug', 'hotel']]), queryParams: { checkInDate: '2099-10-20', checkOutDate: '2099-10-22', guests: '4', rentalType: 'Daily' } } } },
    ] });
  });
  afterEach(() => TestBed.resetTestingModule());
  function setup() { const fixture = TestBed.createComponent(PropertyDetailPageComponent); fixture.componentInstance.ngOnInit(); return fixture.componentInstance; }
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

  it('renders dynamic check-in/out and overnight hours in rentalType select options', () => {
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
    const selectText = (fixture.nativeElement as HTMLElement).querySelector('#stay-rental-type')?.textContent ?? '';

    expect(selectText).toContain('Theo ngày (Nhận 15:00 - Trả 11:30)');
    expect(selectText).toContain('Qua đêm (22:00 - 09:30)');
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
      '21/4 Trung Street, Phường Vĩnh Phú, Thuận An, TP. Hồ Chí Minh'
    );
    expect(el.querySelector('[data-testid="property-location-address"]')?.textContent?.trim()).toBe(
      '21/4 Trung Street, Phường Vĩnh Phú, Thuận An, TP. Hồ Chí Minh'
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
    expect(stickyBar?.textContent).toContain('1.234.000');

    component.updateStay('guests', 3);
    fixture.detectChanges();
    expect(component.stayDirtySinceCheck()).toBe(true);
    expect(component.quote()).toBeNull();
    expect(el.querySelector('[data-testid="stay-changed-recheck-notice"]')).not.toBeNull();
    expect(stickyBar?.textContent).toContain('Lịch lưu trú vừa thay đổi');

    component.checkAvailability();
    fixture.detectChanges();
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
      thumbnailUrl: '/images/hanoi-old-quarter-hotel.png',
      galleryUrls: [
        '/images/hanoi-old-quarter-hotel.png',
        '/images/dalat-pine-resort.png',
        '/images/danang-ocean-suites.png',
      ],
    } as PublicPropertyDto));

    const fixture3 = TestBed.createComponent(PropertyDetailPageComponent);
    fixture3.detectChanges();
    const el3 = fixture3.nativeElement as HTMLElement;
    const grid3 = el3.querySelector('[data-testid="property-gallery-grid"]');
    expect(grid3?.className).toContain('md:grid-cols-3');
    expect(grid3?.querySelectorAll('button').length).toBe(3);
    expect(el3.querySelector('[data-testid="mobile-gallery-count-pill"]')?.textContent?.trim()).toBe('1 / 3 ảnh');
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
    expect(badgesText).toContain('Miễn phí hủy trước 24 giờ');
    expect(badgesText).toContain('Phí hủy muộn 30%');
    expect(badgesText).toContain('Hủy lượt giữ phòng chưa thanh toán 0đ');

    component.selectRoom(room);
    fixture.detectChanges();

    const depositText = el.querySelector('[data-testid="sticky-quote-deposit-row"]')?.textContent ?? '';
    expect(depositText).toContain('Đặt cọc giữ chỗ (30%)');
    expect(depositText).toMatch(/370[.,]200/);

    const policyText = el.querySelector('[data-testid="sticky-quote-cancellation-policy"]')?.textContent ?? '';
    expect(policyText).toContain('Miễn phí hủy trước 24 giờ');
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
});
