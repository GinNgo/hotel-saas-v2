import '@angular/compiler';
import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost',
  });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    Node: dom.window.Node,
  });
}

import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DestinationExplorePageComponent,
  translateLandmarkCategory,
} from './destination-explore.page';
import { PublicBookingService } from '../../core/services/public-booking.service';
import {
  LandmarkDto,
  PublicPropertyDto,
  TouristZoneDto,
} from '../../core/models/public-booking.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('DestinationExplorePageComponent', () => {
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let queryParams$: BehaviorSubject<Record<string, string>>;
  let mockBookingService: {
    getTouristZones: ReturnType<typeof vi.fn>;
    getLandmarks: ReturnType<typeof vi.fn>;
    getProperties: ReturnType<typeof vi.fn>;
  };

  const sampleZones: TouristZoneDto[] = Array.from({ length: 12 }, (_, idx) => ({
    slug: idx === 0 ? 'da-lat' : `zone-${idx + 1}`,
    name: idx === 0 ? 'Đà Lạt' : `Khu Du Lịch ${idx + 1}`,
    provinceCode: idx === 0 ? '68' : '48',
    provinceName: idx === 0 ? 'Lâm Đồng' : 'Đà Nẵng',
    description: 'Điểm đến nghỉ dưỡng nổi bật',
    landmarksCount: 3,
    imageUrl: idx === 0 ? '/images/dalat-pine-resort.png' : null,
  }));

  const sampleLandmarks: LandmarkDto[] = [
    { slug: 'cho-dem-da-lat', name: 'Chợ Đêm Đà Lạt', touristZoneSlug: 'da-lat', provinceCode: '68', category: 'NightMarket' },
    { slug: 'bai-bien-my-khe', name: 'Bãi Biển Mỹ Khê', touristZoneSlug: 'da-nang', provinceCode: '48', category: 'Beach' },
    { slug: 'pho-co-hoi-an', name: 'Phố Cổ Hội An', touristZoneSlug: 'hoi-an', provinceCode: '48', category: 'Heritage' },
    { slug: 'ho-xuan-huong', name: 'Hồ Xuân Hương', touristZoneSlug: 'da-lat', provinceCode: '68', category: 'CityCenter' },
    { slug: 'san-bay-da-nang', name: 'Sân bay Đà Nẵng', touristZoneSlug: 'da-nang', provinceCode: '48', category: 'Airport' },
    { slug: 'ba-na-hills', name: 'Bà Nà Hills', touristZoneSlug: 'da-nang', provinceCode: '48', category: 'ThemePark' },
    { slug: 'dinh-fansipan', name: 'Đỉnh Fansipan', touristZoneSlug: 'sa-pa', provinceCode: '15', category: 'Mountain' },
    { slug: 'ho-ba-be', name: 'Hồ Ba Bể', touristZoneSlug: 'ba-be', provinceCode: '19', category: 'Nature' },
    { slug: 'chua-linh-ung', name: 'Chùa Linh Ứng', touristZoneSlug: 'da-nang', provinceCode: '48', category: 'Pagoda' },
    { slug: 'bao-tang-cham', name: 'Bảo Tàng Chăm', touristZoneSlug: 'da-nang', provinceCode: '48', category: 'Museum' },
  ];

  const sampleProperties: PublicPropertyDto[] = [
    {
      propertyId: 'p-1',
      tenantId: 't-1',
      tenantBrandName: 'An Lâm Retreats',
      name: 'An Lâm Retreats Đà Lạt',
      slug: 'an-lam-dalat',
      propertyType: 'Resort',
      starRating: 5,
      addressLine: '10 Trần Hưng Đạo',
      wardName: 'Phường 10',
      provinceCode: '68',
      provinceName: 'Lâm Đồng',
      thumbnailUrl: '/images/dalat-pine-resort.png',
      galleryUrls: [],
      allowedRentalTypes: ['Daily', 'Hourly', 'Overnight'],
      allowHourlyBooking: true,
      allowOvernightBooking: true,
      allowDailyBooking: true,
      overnightCheckInTime: '21:00',
      overnightCheckOutTime: '10:00',
      cleaningBufferMinutes: 30,
      ratingAverage: 4.9,
      reviewCount: 42,
      nearbyLandmarks: [],
      startingPriceForSelectedMode: 1850000,
      dailyStartingPrice: 1850000,
      overnightStartingPrice: 1250000,
      hourlyStartingPrice: 350000,
      availableRoomTypes: [],
      distanceMeters: 420,
      distanceFormatted: 'Cách 420m',
    },
  ];

  beforeEach(async () => {
    TestBed.resetTestingModule();
    paramMap$ = new BehaviorSubject(convertToParamMap({}));
    queryParams$ = new BehaviorSubject<Record<string, string>>({});

    mockBookingService = {
      getTouristZones: vi.fn().mockReturnValue(of(sampleZones)),
      getLandmarks: vi.fn().mockReturnValue(of(sampleLandmarks)),
      getProperties: vi.fn().mockReturnValue(of(sampleProperties)),
    };

    await TestBed.configureTestingModule({
      imports: [DestinationExplorePageComponent],
      providers: [
        provideRouter([]),
        { provide: PublicBookingService, useValue: mockBookingService },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$.asObservable(),
            queryParams: queryParams$.asObservable(),
            snapshot: { paramMap: convertToParamMap({}), queryParams: {} },
          },
        },
      ],
    }).compileComponents();
  });

  it('translates all LandmarkCategory enum strings into Vietnamese without raw English leaks', () => {
    expect(translateLandmarkCategory('NightMarket')).toBe('Chợ đêm & Ẩm thực');
    expect(translateLandmarkCategory('Beach')).toBe('Bãi biển & Đảo');
    expect(translateLandmarkCategory('Heritage')).toBe('Di sản & Phố cổ');
    expect(translateLandmarkCategory('CityCenter')).toBe('Trung tâm thành phố');
    expect(translateLandmarkCategory('Airport')).toBe('Sân bay & Nhà ga');
    expect(translateLandmarkCategory('ThemePark')).toBe('Công viên giải trí');
    expect(translateLandmarkCategory('Mountain')).toBe('Núi & Cao nguyên');
    expect(translateLandmarkCategory('Nature')).toBe('Sinh thái & Thiên nhiên');
    expect(translateLandmarkCategory('Pagoda')).toBe('Tâm linh & Chùa tháp');
    expect(translateLandmarkCategory('Temple')).toBe('Tâm linh & Chùa tháp');
    expect(translateLandmarkCategory('Shopping')).toBe('Mua sắm');
    expect(translateLandmarkCategory('Museum')).toBe('Bảo tàng');
    expect(translateLandmarkCategory('Lake')).toBe('Hồ & Cảnh quan');
    expect(translateLandmarkCategory('River')).toBe('Sông nước');
    expect(translateLandmarkCategory('UnknownFutureCategory')).toBe('Điểm tham quan');
    expect(translateLandmarkCategory('Phố đi bộ đêm')).toBe('Phố đi bộ đêm');
  });

  it('chunks tourist zones to 6 initially and landmarks to 8, resolves .webp images, and falls back to Warm Linen monogram on error', () => {
    const fixture = TestBed.createComponent(DestinationExplorePageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const breadcrumb = host.querySelector('[data-testid="app-breadcrumb"]');
    expect(breadcrumb).not.toBeNull();
    expect(breadcrumb?.querySelector('.pi-home')).not.toBeNull();
    expect(breadcrumb?.querySelector('.pi-globe')).toBeNull();
    expect(breadcrumb?.querySelector('[data-testid="breadcrumb-back-btn"]')).toBeNull();
    expect(host.textContent).not.toContain('NightMarket');
    expect(host.textContent).not.toContain('CityCenter');
    expect(host.textContent).toContain('Chợ đêm & Ẩm thực');

    const zoneCards = host.querySelectorAll('[data-testid="tourist-zone-card"]');
    expect(zoneCards.length).toBe(6);

    const firstImg = zoneCards[0].querySelector('img');
    expect(firstImg?.getAttribute('src')).toBe('/images/dalat-pine-resort.webp');
    expect(firstImg?.getAttribute('loading')).toBe('eager');
    expect(firstImg?.getAttribute('decoding')).toBe('sync');

    // Zone with null imageUrl gets regional .webp automatically
    const secondImg = zoneCards[1].querySelector('img');
    expect(secondImg?.getAttribute('src')).toBe('/images/danang-ocean-suites.webp');

    // Trigger image error twice (or once when already on regional fallback) -> renders monogram
    secondImg?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(zoneCards[1].querySelector('[data-testid="zone-monogram-fallback"]')).not.toBeNull();

    // Expand zones & landmarks via progressive disclosure buttons
    const showMoreZonesBtn = host.querySelector<HTMLButtonElement>('[data-testid="show-more-zones-btn"]');
    expect(showMoreZonesBtn?.textContent).toContain('Xem thêm 6 điểm đến');
    showMoreZonesBtn!.click();
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid="tourist-zone-card"]').length).toBe(12);

    const landmarkCards = host.querySelectorAll('[data-testid="landmark-card"]');
    expect(landmarkCards.length).toBe(8);
    const showMoreLandmarksBtn = host.querySelector<HTMLButtonElement>('[data-testid="show-more-landmarks-btn"]');
    expect(showMoreLandmarksBtn?.textContent).toContain('Xem thêm 2 địa danh');
    showMoreLandmarksBtn!.click();
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid="landmark-card"]').length).toBe(10);
  });

  it('opens with 6/6 genuine exterior .webp zone cards, canonical 34-province labels (zero marketing shortName pairs), and reveals monogram zones on expand (F11)', () => {
    const liveZones: TouristZoneDto[] = [
      { slug: 'da-lat', name: 'Đà Lạt', provinceCode: '68', provinceName: '', landmarksCount: 6, imageUrl: '/images/dalat-pine-resort.png' },
      { slug: 'vung-tau', name: 'Vũng Tàu', provinceCode: '79', provinceName: '', landmarksCount: 5, imageUrl: '/images/nhatrang-grand-hotel.png' },
      { slug: 'nha-trang', name: 'Nha Trang', provinceCode: '56', provinceName: '', landmarksCount: 3, imageUrl: '/images/nhatrang-grand-hotel.png' },
      { slug: 'da-nang', name: 'Đà Nẵng', provinceCode: '48', provinceName: '', landmarksCount: 5, imageUrl: '/images/danang-ocean-suites.png' },
      { slug: 'hoi-an', name: 'Hội An', provinceCode: '48', provinceName: '', landmarksCount: 2, imageUrl: '/images/hanoi-old-quarter-hotel.png' },
      { slug: 'phu-quoc', name: 'Phú Quốc', provinceCode: '91', provinceName: '', landmarksCount: 4, imageUrl: '/images/family-ocean-suite.png' },
      { slug: 'sa-pa', name: 'Sa Pa', provinceCode: '15', provinceName: '', landmarksCount: 2, imageUrl: '/images/dalat-pine-resort.png' },
      { slug: 'ha-noi-pho-co', name: 'Hà Nội - Phố Cổ & Hồ Gươm', provinceCode: '01', provinceName: '', landmarksCount: 6, imageUrl: '/images/hanoi-old-quarter-hotel.png' },
      { slug: 'quan-1-tphcm', name: 'TP. Hồ Chí Minh - Trung Tâm Sài Gòn', provinceCode: '79', provinceName: '', landmarksCount: 6, imageUrl: '/images/saigon-riverside-tower.png' },
    ];
    mockBookingService.getTouristZones.mockReturnValue(of(liveZones));

    const fixture = TestBed.createComponent(DestinationExplorePageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const initialCards = Array.from(host.querySelectorAll('[data-testid="tourist-zone-card"]'));
    expect(initialCards.length).toBe(6);

    // Initial 6 cards are 6/6 authentic exterior landscape photos with zero grey monogram placeholders
    expect(host.querySelectorAll('[data-testid="zone-monogram-fallback"]').length).toBe(0);

    expect(initialCards[0].querySelector('h3')?.textContent?.trim()).toBe('Đà Lạt');
    expect(initialCards[0].querySelector('img')?.getAttribute('src')).toBe('/images/dalat-pine-resort.webp');
    expect(initialCards[0].textContent).toContain('Lâm Đồng');

    expect(initialCards[1].querySelector('h3')?.textContent?.trim()).toBe('Nha Trang');
    expect(initialCards[1].querySelector('img')?.getAttribute('src')).toBe('/images/nhatrang-grand-hotel.webp');
    expect(initialCards[1].textContent).toContain('Khánh Hòa');

    expect(initialCards[2].querySelector('h3')?.textContent?.trim()).toBe('Đà Nẵng');
    expect(initialCards[2].querySelector('img')?.getAttribute('src')).toBe('/images/danang-ocean-suites.webp');
    expect(initialCards[2].textContent).toContain('TP. Đà Nẵng');

    expect(initialCards[3].querySelector('h3')?.textContent?.trim()).toBe('Hội An');
    expect(initialCards[3].querySelector('img')?.getAttribute('src')).toBe('/images/riverside-garden-retreat.webp');
    expect(initialCards[3].textContent).toContain('TP. Đà Nẵng');

    expect(initialCards[4].querySelector('h3')?.textContent?.trim()).toContain('Hà Nội');
    expect(initialCards[4].querySelector('img')?.getAttribute('src')).toBe('/images/hanoi-old-quarter-hotel.webp');

    expect(initialCards[5].querySelector('h3')?.textContent?.trim()).toContain('TP. Hồ Chí Minh');
    expect(initialCards[5].querySelector('img')?.getAttribute('src')).toBe('/images/saigon-riverside-tower.webp');

    // Never leaks marketing shortName pairs
    expect(host.textContent).not.toContain('Hồ Chí Minh & Vũng Tàu');
    expect(host.textContent).not.toContain('Đà Nẵng & Hội An');
    expect(host.textContent).not.toContain('Đà Lạt & Mũi Né');
    expect(host.textContent).not.toContain('Nha Trang & Vĩnh Hy');

    // Expand remaining zones -> reveals Warm Linen monograms with canonical 34-province labels
    const showMoreBtn = host.querySelector<HTMLButtonElement>('[data-testid="show-more-zones-btn"]');
    expect(showMoreBtn?.textContent).toContain('Xem thêm 3 điểm đến');
    showMoreBtn!.click();
    fixture.detectChanges();

    const cards = Array.from(host.querySelectorAll('[data-testid="tourist-zone-card"]'));
    expect(cards.length).toBe(9);
    expect(cards[6].querySelector('h3')?.textContent?.trim()).toBe('Vũng Tàu');
    expect(cards[6].querySelector('img')).toBeNull();
    expect(cards[6].querySelector('[data-testid="zone-monogram-fallback"]')).not.toBeNull();
    expect(cards[6].textContent).toContain('TP. Hồ Chí Minh');

    expect(cards[7].querySelector('h3')?.textContent?.trim()).toBe('Phú Quốc');
    expect(cards[7].querySelector('img')).toBeNull();
    expect(cards[7].querySelector('[data-testid="zone-monogram-fallback"]')).not.toBeNull();
    expect(cards[7].textContent).toContain('An Giang');
    expect(cards[7].textContent).not.toContain('Phú Quốc & Châu Đốc');

    // Zero banned indoor bedroom or loyalty-card photos and zero duplicate .webp src URLs
    const renderedSrcs = cards
      .map((c) => c.querySelector('img')?.getAttribute('src'))
      .filter((s): s is string => Boolean(s));
    expect(renderedSrcs.length).toBe(6);
    expect(new Set(renderedSrcs).size).toBe(6);
    for (const banned of [
      'member-loyalty-banner',
      'standard-twin-heritage',
      'deluxe-double-pine',
      'family-ocean-suite',
      'executive-suite-river',
      'presidential-penthouse',
    ]) {
      expect(renderedSrcs.some((src) => src.includes(banned))).toBe(false);
    }
  });

  it('displays explicit rate units (/ đêm, / giờ, / đêm qua đêm) matching active stay context and preserves queryParams on property links', () => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
    const tomorrowDate = new Date(`${today}T00:00:00Z`);
    tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
    const tomorrow = tomorrowDate.toISOString().slice(0, 10);

    paramMap$.next(convertToParamMap({ slug: 'da-lat' }));
    queryParams$.next({
      rentalType: 'Daily',
      checkInDate: today,
      checkOutDate: tomorrow,
      guests: '2',
    });

    const fixture = TestBed.createComponent(DestinationExplorePageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="breadcrumb-back-btn"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="property-rate-unit"]')?.textContent?.trim()).toBe('/ đêm');
    expect(host.querySelector('[data-testid="property-starting-price"]')?.textContent).toContain('1.850.000');

    // Switch stay context to Hourly -> updates price and unit to / giờ + preserves queryParams
    queryParams$.next({
      rentalType: 'Hourly',
      checkInDate: today,
      checkOutDate: tomorrow,
      checkInTime: '15:00',
      durationHours: '3',
      guests: '2',
    });
    fixture.detectChanges();

    expect(host.querySelector('[data-testid="property-rate-unit"]')?.textContent?.trim()).toBe('/ giờ');
    expect(host.querySelector('[data-testid="property-starting-price"]')?.textContent).toContain('350.000');

    const ctaLink = host.querySelector<HTMLAnchorElement>('[data-testid="property-detail-cta"]');
    expect(ctaLink?.getAttribute('href')).toContain('/booking/properties/an-lam-dalat');
    expect(ctaLink?.getAttribute('href')).toContain('rentalType=Hourly');
    expect(ctaLink?.getAttribute('href')).toContain('durationHours=3');

    // Switch stay context to Overnight -> updates price and unit to / đêm qua đêm
    queryParams$.next({
      rentalType: 'Overnight',
      checkInDate: today,
      checkOutDate: tomorrow,
      guests: '2',
    });
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="property-rate-unit"]')?.textContent?.trim()).toBe('/ đêm qua đêm');
    expect(host.querySelector('[data-testid="property-starting-price"]')?.textContent).toContain('1.250.000');
  });

  it('applies route-invariant flagship vs non-flagship media and dual <Locality> · <34-Province> location badges on destination property cards (F6, F8)', () => {
    mockBookingService.getProperties.mockReturnValue(
      of([
        {
          ...sampleProperties[0],
          propertyId: 'p-qn',
          slug: 'anantara-quy-nhon-villas',
          name: 'Anantara Quy Nhon Villas',
          addressLine: 'Bãi Dài, Ghềnh Ráng, Quy Nhơn, Tỉnh Bình Định',
          city: 'Quy Nhơn',
          provinceName: 'Gia Lai',
          thumbnailUrl: '/images/danang-ocean-suites.png',
        },
        {
          ...sampleProperties[0],
          propertyId: 'p-ct',
          slug: 'azerai-can-tho-resort',
          name: 'Azerai Cần Thơ Resort',
          addressLine: 'Cồn Ấu, Phường Hưng Phú, Quận Cái Răng, TP. Cần Thơ',
          city: 'TP. Cần Thơ',
          provinceName: 'TP. Cần Thơ',
          thumbnailUrl: '/images/riverside-garden-retreat.png',
        },
      ])
    );
    paramMap$.next(convertToParamMap({ slug: 'da-lat' }));

    const fixture = TestBed.createComponent(DestinationExplorePageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const cards = Array.from(host.querySelectorAll('[data-testid="destination-property-card"]'));
    expect(cards.length).toBe(2);

    // Flagship slug gets canonical 1-to-1 .webp + dual location badge "Quy Nhơn · Gia Lai" + normalized address (zero "Tỉnh Bình Định")
    expect(cards[0].querySelector('img')?.getAttribute('src')).toBe('/images/danang-ocean-suites.webp');
    expect(cards[0].querySelector('[data-testid="property-location-badge"]')?.textContent?.trim()).toBe(
      'Quy Nhơn · Gia Lai'
    );
    expect(cards[0].textContent).not.toContain('Tỉnh Bình Định');
    expect(cards[0].textContent).toContain('Resort nghỉ dưỡng');
    expect(cards[1].textContent).not.toContain('Quận Cái Răng');

    // Non-flagship live slug invariably renders Warm Linen architectural monogram (matching /booking & /booking/explore)
    expect(cards[1].querySelector('img')).toBeNull();
    expect(cards[1].querySelector('[data-testid="property-monogram-fallback"]')).not.toBeNull();
    expect(cards[1].querySelector('[data-testid="property-location-badge"]')?.textContent?.trim()).toBe(
      'TP. Cần Thơ'
    );
  });

  it('initializes currentSlug and skeletons synchronously so deep-linking /booking/destinations/:slug never flashes the empty overview (F1)', () => {
    const zonesSubject = new Subject<TouristZoneDto[]>();
    const landmarksSubject = new Subject<LandmarkDto[]>();
    const propsSubject = new Subject<PublicPropertyDto[]>();
    mockBookingService.getTouristZones.mockReturnValue(zonesSubject.asObservable());
    mockBookingService.getLandmarks.mockReturnValue(landmarksSubject.asObservable());
    mockBookingService.getProperties.mockReturnValue(propsSubject.asObservable());

    // 1. Overview loading state (/booking/destinations) renders overview skeleton instead of blank overview
    const overviewFixture = TestBed.createComponent(DestinationExplorePageComponent);
    expect(overviewFixture.componentInstance.currentSlug()).toBeNull();
    expect(overviewFixture.componentInstance.catalogLoading()).toBe(true);
    overviewFixture.detectChanges();

    const overviewHost = overviewFixture.nativeElement as HTMLElement;
    const overviewSkeleton = overviewHost.querySelector('[data-testid="destinations-overview-skeleton"]');
    expect(overviewSkeleton).not.toBeNull();
    expect(overviewSkeleton?.getAttribute('role')).toBe('status');
    expect(overviewSkeleton?.getAttribute('aria-live')).toBe('polite');

    // 2. Navigate / deep-link to /booking/destinations/da-lat BEFORE catalog$ completes
    const route = TestBed.inject(ActivatedRoute) as unknown as {
      snapshot: { paramMap: ReturnType<typeof convertToParamMap>; queryParams: Record<string, string> };
    };
    route.snapshot.paramMap = convertToParamMap({ slug: 'da-lat' });
    paramMap$.next(convertToParamMap({ slug: 'da-lat' }));

    const detailFixture = TestBed.createComponent(DestinationExplorePageComponent);
    // Synchronous before ngOnInit even runs!
    expect(detailFixture.componentInstance.currentSlug()).toBe('da-lat');
    expect(detailFixture.componentInstance.catalogLoading()).toBe(true);
    expect(detailFixture.componentInstance.isLoading()).toBe(true);

    detailFixture.detectChanges();
    const detailHost = detailFixture.nativeElement as HTMLElement;
    expect(detailHost.querySelector('[data-testid="destinations-editorial-header"]')).toBeNull();
    expect(detailHost.querySelector('[data-testid="destinations-overview-skeleton"]')).toBeNull();

    const detailSkeleton = detailHost.querySelector('[data-testid="destinations-detail-skeleton"]');
    expect(detailSkeleton).not.toBeNull();
    expect(detailSkeleton?.getAttribute('role')).toBe('status');
    expect(detailSkeleton?.getAttribute('aria-live')).toBe('polite');

    // Resolve catalog -> still shows detail skeleton until getProperties completes
    zonesSubject.next(sampleZones);
    zonesSubject.complete();
    landmarksSubject.next(sampleLandmarks);
    landmarksSubject.complete();
    detailFixture.detectChanges();

    expect(detailHost.querySelector('[data-testid="destinations-detail-skeleton"]')).not.toBeNull();
    expect(detailHost.querySelector('h1')?.textContent).toContain('Lưu Trú Quanh Đà Lạt');

    // Resolve properties -> swaps skeleton for property cards
    propsSubject.next(sampleProperties);
    propsSubject.complete();
    detailFixture.detectChanges();

    expect(detailHost.querySelector('[data-testid="destinations-detail-skeleton"]')).toBeNull();
    expect(detailHost.querySelectorAll('[data-testid="destination-property-card"]').length).toBe(1);
  });

  it('preserves active stay queryParams on parent breadcrumb links and back button on /booking/destinations/:slug (Run-13 F4)', () => {
    paramMap$.next(convertToParamMap({ slug: 'da-lat' }));
    queryParams$.next({
      rentalType: 'Hourly',
      checkInDate: '2099-10-20',
      checkOutDate: '2099-10-20',
      checkInTime: '15:00',
      durationHours: '3',
      guests: '2',
    });

    const fixture = TestBed.createComponent(DestinationExplorePageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const breadcrumbLinks = Array.from(host.querySelectorAll<HTMLAnchorElement>('[data-testid="app-breadcrumb"] a'));
    expect(breadcrumbLinks.length).toBe(2);
    for (const link of breadcrumbLinks) {
      expect(link.getAttribute('href')).toContain('rentalType=Hourly');
      expect(link.getAttribute('href')).toContain('durationHours=3');
      expect(link.getAttribute('href')).toContain('checkInTime=15:00');
    }
  });
});
