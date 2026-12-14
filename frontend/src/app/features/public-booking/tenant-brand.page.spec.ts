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
import { BehaviorSubject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TenantBrandPageComponent } from './tenant-brand.page';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { PublicPropertyDto, TenantBrandDto } from '../../core/models/public-booking.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('TenantBrandPageComponent', () => {
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let queryParams$: BehaviorSubject<Record<string, string>>;
  let mockBookingService: {
    getPublicBrands: ReturnType<typeof vi.fn>;
  };

  const makeProp = (
    id: string,
    slug: string,
    name: string,
    provinceName: string,
    daily = 1650000,
    hourly = 320000,
    overnight = 1100000
  ): PublicPropertyDto => ({
    propertyId: id,
    tenantId: 'tenant-heritage',
    tenantBrandName: 'Vietnam Eco & Heritage Resorts',
    name,
    slug,
    propertyType: 'Resort',
    addressLine: '12 Đường Di Sản',
    wardName: 'Phường Trung Tâm',
    provinceCode: '79',
    provinceName,
    thumbnailUrl: '/images/riverside-garden-retreat.png',
    galleryUrls: [],
    allowedRentalTypes: ['Daily', 'Hourly', 'Overnight'],
    allowHourlyBooking: true,
    allowOvernightBooking: true,
    allowDailyBooking: true,
    overnightCheckInTime: '21:00',
    overnightCheckOutTime: '10:00',
    cleaningBufferMinutes: 30,
    ratingAverage: 4.8,
    reviewCount: 30,
    nearbyLandmarks: [],
    startingPriceForSelectedMode: daily,
    dailyStartingPrice: daily,
    overnightStartingPrice: overnight,
    hourlyStartingPrice: hourly,
    availableRoomTypes: [],
  });

  const sampleBrands: TenantBrandDto[] = [
    {
      tenantId: 'tenant-heritage',
      name: 'Vietnam Eco & Heritage Resorts',
      slug: 'vietnam-eco-heritage',
      description: 'Chuỗi nghỉ dưỡng di sản và sinh thái trải dài ba miền.',
      totalProperties: 8,
      ratingAverage: 4.8,
      reviewCount: 120,
      provinces: [
        'TP. Hồ Chí Minh',
        'Bình Dương', // merges into TP. Hồ Chí Minh
        'Bà Rịa - Vũng Tàu', // merges into TP. Hồ Chí Minh
        'Quảng Nam', // merges into TP. Đà Nẵng
        'Đà Nẵng', // merges into TP. Đà Nẵng
        'Bến Tre', // merges into Vĩnh Long
        'Lâm Đồng',
        'Khánh Hòa',
        'Hà Nội',
        'Ninh Bình',
        'Quảng Ninh',
        'An Giang',
      ],
      propertyTypes: ['Resort', 'Villa'],
      properties: [
        makeProp('p-1', 'an-lam-saigon-river', 'An Lâm Retreats Saigon River', 'Bình Dương', 2400000, 450000, 1750000),
        makeProp('p-2', 'ben-tre-riverside', 'Ben Tre Riverside Resort', 'Bến Tre', 1350000, 260000, 950000),
        makeProp('p-3', 'ninh-binh-valley', 'Ninh Bình Valley Lodge', 'Ninh Bình', 1550000, 290000, 1050000),
      ],
    },
  ];

  beforeEach(async () => {
    TestBed.resetTestingModule();
    paramMap$ = new BehaviorSubject(convertToParamMap({}));
    queryParams$ = new BehaviorSubject<Record<string, string>>({});

    mockBookingService = {
      getPublicBrands: vi.fn().mockReturnValue(of(sampleBrands)),
    };

    await TestBed.configureTestingModule({
      imports: [TenantBrandPageComponent],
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

  it('demotes B2B CTA out of the guest hero, normalizes & deduplicates 34-province tags, and caps brand card pills to 4 + +N badge', () => {
    const fixture = TestBed.createComponent(TenantBrandPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const breadcrumb = host.querySelector('[data-testid="app-breadcrumb"]');
    expect(breadcrumb).not.toBeNull();
    expect(breadcrumb?.querySelector('.pi-home')).not.toBeNull();
    expect(breadcrumb?.querySelector('.pi-globe')).toBeNull();
    expect(breadcrumb?.querySelector('[data-testid="breadcrumb-back-btn"]')).toBeNull();

    // Hero has zero B2B partner-register link; calm note sits at bottom
    const heroHeader = host.querySelector('[data-testid="brands-editorial-header"]');
    expect(heroHeader).not.toBeNull();
    expect(heroHeader?.querySelector('a[href*="partner-register"]')).toBeNull();

    const bottomNote = host.querySelector('[data-testid="partner-onboarding-note"]');
    expect(bottomNote).not.toBeNull();
    expect(bottomNote?.querySelector('[data-testid="partner-onboarding-link"]')?.getAttribute('href')).toContain(
      '/auth/partner-register'
    );

    // 12 raw provinces deduplicate to 9 canonical 34-standard provinces:
    // TP. Hồ Chí Minh, TP. Đà Nẵng, Vĩnh Long, Lâm Đồng, Khánh Hòa, Hà Nội, Ninh Bình, Quảng Ninh, An Giang
    const pillEls = host.querySelectorAll('[data-testid="brand-province-pill"]');
    expect(pillEls.length).toBe(4);
    const pillTexts = Array.from(pillEls).map((el) => el.textContent?.trim());
    expect(pillTexts).toEqual(['TP. Hồ Chí Minh', 'TP. Đà Nẵng', 'Vĩnh Long', 'Lâm Đồng']);

    const extraBadge = host.querySelector('[data-testid="brand-extra-provinces-badge"]');
    expect(extraBadge?.textContent?.trim()).toBe('+5 tỉnh thành');
    expect(host.textContent).toContain('thương hiệu đối tác lưu trú trên khắp Việt');
    expect(host.textContent).not.toContain('theo chuẩn địa giới 34 tỉnh');
    expect(host.textContent).toContain('Resort nghỉ dưỡng');
    expect(host.textContent).toContain('Biệt thự');
    expect(host.textContent).not.toContain('Biệt thự (Villa)');
  });

  it('caps brand detail province filter pills to <= 4 interactive pills (Tất cả + 2 provinces + toggle) and filters merged provinces accurately', () => {
    paramMap$.next(convertToParamMap({ tenantSlug: 'vietnam-eco-heritage' }));
    const fixture = TestBed.createComponent(TenantBrandPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="breadcrumb-back-btn"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="brand-detail-header"]')?.innerHTML).not.toContain('py-0.5');
    expect(host.querySelectorAll('[data-testid="detail-province-chip"]').length).toBe(2);
    const provinceFilterGroup = host.querySelector('[aria-label="Lọc chi nhánh theo tỉnh thành"]');
    expect(provinceFilterGroup?.querySelectorAll('button').length).toBe(4);

    const toggleBtn = host.querySelector<HTMLButtonElement>('[data-testid="toggle-all-provinces-btn"]');
    expect(toggleBtn?.textContent).toContain('+7 tỉnh thành khác');
    expect(toggleBtn?.textContent).not.toContain('Xem tất cả 9 tỉnh thành');

    toggleBtn!.click();
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid="detail-province-chip"]').length).toBe(9);
    expect(toggleBtn?.textContent).toContain('Thu gọn tỉnh thành');

    // Filtering by canonical 'TP. Hồ Chí Minh' matches legacy 'Bình Dương' property
    const hcmChip = Array.from(
      host.querySelectorAll<HTMLButtonElement>('[data-testid="detail-province-chip"]')
    ).find((btn) => btn.textContent?.includes('TP. Hồ Chí Minh'));
    hcmChip!.click();
    fixture.detectChanges();

    const propCards = host.querySelectorAll('[data-testid="brand-property-card"]');
    expect(propCards.length).toBe(1);
    expect(propCards[0].textContent).toContain('An Lâm Retreats Saigon River');
  });

  it('displays explicit rate units (/ đêm, / giờ) with preserved stay queryParams and deduplicates system fallback images', () => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
    const tomorrowDate = new Date(`${today}T00:00:00Z`);
    tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
    const tomorrow = tomorrowDate.toISOString().slice(0, 10);

    paramMap$.next(convertToParamMap({ tenantSlug: 'vietnam-eco-heritage' }));
    queryParams$.next({
      rentalType: 'Hourly',
      checkInDate: today,
      checkOutDate: tomorrow,
      checkInTime: '16:00',
      durationHours: '2',
      guests: '2',
    });

    const fixture = TestBed.createComponent(TenantBrandPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const unitEls = host.querySelectorAll('[data-testid="brand-property-rate-unit"]');
    expect(unitEls.length).toBe(3);
    expect(unitEls[0].textContent?.trim()).toBe('/ giờ');

    const ctaLink = host.querySelector<HTMLAnchorElement>('[data-testid="brand-property-cta"]');
    expect(ctaLink?.getAttribute('href')).toContain('/booking/properties/an-lam-saigon-river');
    expect(ctaLink?.getAttribute('href')).toContain('rentalType=Hourly');
    expect(ctaLink?.getAttribute('href')).toContain('checkInTime=16:00');
    expect(ctaLink?.getAttribute('href')).toContain('durationHours=2');

    // Duplicate system fallback images across the 3 inland/riverside resorts fall back to architectural monogram once pool is exhausted
    const monograms = host.querySelectorAll('[data-testid="property-monogram-fallback"]');
    expect(monograms.length).toBeGreaterThanOrEqual(1);
    const locationBadges = Array.from(
      host.querySelectorAll('[data-testid="brand-property-location-badge"]')
    ).map((el) => el.textContent?.trim());
    expect(locationBadges).toContain('TP. Hồ Chí Minh');
    expect(locationBadges).toContain('Vĩnh Long');
    expect(locationBadges).toContain('Ninh Bình');
  });

  it('normalizes abolished 63-province names in brand descriptions on both /booking/brands cards and /booking/brands/:tenantSlug hero (F2)', () => {
    mockBookingService.getPublicBrands.mockReturnValue(
      of([
        {
          ...sampleBrands[0],
          slug: 'sun-coast-resorts',
          name: 'Sun Coast Hotels & Resorts',
          description:
            'Hệ thống lưu trú gồm 15 cơ sở tại Quảng Nam, Bình Định, Bến Tre và nhiều địa phương khác, hỗ trợ đặt phòng linh hoạt trực tuyến.',
        },
        {
          ...sampleBrands[0],
          tenantId: 'tenant-urban',
          slug: 'urban-express-chain',
          name: 'Urban Express Chain',
          description:
            'Hệ thống lưu trú gồm 9 cơ sở tại Bình Dương, Thừa Thiên Huế, Quảng Bình và Bà Rịa - Vũng Tàu.',
        },
      ])
    );

    const fixture = TestBed.createComponent(TenantBrandPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const brandCards = Array.from(host.querySelectorAll('[data-testid="brand-card"]'));
    expect(brandCards.length).toBe(2);
    expect(brandCards[0].textContent).toContain('tại TP. Đà Nẵng, Gia Lai, Vĩnh Long');
    expect(brandCards[0].textContent).not.toContain('Quảng Nam');
    expect(brandCards[0].textContent).not.toContain('Bình Định');
    expect(brandCards[0].textContent).not.toContain('Bến Tre');

    expect(brandCards[1].textContent).toContain('tại TP. Hồ Chí Minh, TP. Huế, Quảng Trị và TP. Hồ Chí Minh');
    expect(brandCards[1].textContent).not.toContain('Bình Dương');
    expect(brandCards[1].textContent).not.toContain('Thừa Thiên Huế');
    expect(brandCards[1].textContent).not.toContain('Quảng Bình');
    expect(brandCards[1].textContent).not.toContain('Bà Rịa - Vũng Tàu');

    // Deep-link /booking/brands/:tenantSlug hero description also renders normalized 34-province prose
    paramMap$.next(convertToParamMap({ tenantSlug: 'sun-coast-resorts' }));
    fixture.detectChanges();

    const detailHeader = host.querySelector('[data-testid="brand-detail-header"]');
    expect(detailHeader?.textContent).toContain('tại TP. Đà Nẵng, Gia Lai, Vĩnh Long');
    expect(detailHeader?.textContent).not.toContain('Quảng Nam');
    expect(detailHeader?.textContent).not.toContain('Bình Định');
    expect(detailHeader?.textContent).not.toContain('Bến Tre');
  });

  it('preserves active stay queryParams on parent breadcrumb links and back button on /booking/brands/:tenantSlug (Run-13 F4)', () => {
    paramMap$.next(convertToParamMap({ tenantSlug: 'vietnam-eco-heritage' }));
    queryParams$.next({
      rentalType: 'Hourly',
      checkInDate: '2099-10-20',
      checkOutDate: '2099-10-20',
      checkInTime: '16:00',
      durationHours: '3',
      guests: '2',
    });

    const fixture = TestBed.createComponent(TenantBrandPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const breadcrumbLinks = Array.from(host.querySelectorAll<HTMLAnchorElement>('[data-testid="app-breadcrumb"] a'));
    expect(breadcrumbLinks.length).toBe(2);
    for (const link of breadcrumbLinks) {
      expect(link.getAttribute('href')).toContain('rentalType=Hourly');
      expect(link.getAttribute('href')).toContain('durationHours=3');
      expect(link.getAttribute('href')).toContain('checkInTime=16:00');
    }
  });
});
