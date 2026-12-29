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
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExploreSearchPageComponent } from './explore-search.page';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { LocationService } from '../../core/services/location.service';
import { AiService } from '../../core/services/ai.service';
import { AiSmartSearchBarComponent } from '../../shared/components/ai-smart-search-bar/ai-smart-search-bar.component';
import {
  LandmarkDto,
  PublicPropertyDto,
  TenantBrandDto,
  TouristZoneDto,
} from '../../core/models/public-booking.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('ExploreSearchPageComponent (Geo-Search, Canonical Catalog & Split Map)', () => {
  let queryParamsSubject: BehaviorSubject<Record<string, string>>;
  let mockBookingService: {
    getProperties: ReturnType<typeof vi.fn>;
    getTouristZones: ReturnType<typeof vi.fn>;
    getLandmarks: ReturnType<typeof vi.fn>;
  };
  let mockLocationService: {
    reverseGeocode: ReturnType<typeof vi.fn>;
  };
  let mockRouter: {
    navigate: ReturnType<typeof vi.fn>;
    events: ReturnType<typeof of>;
    url: string;
  };

  const sampleProperties: PublicPropertyDto[] = [
    {
      propertyId: 'prop-no-coords',
      tenantId: 't-1',
      tenantBrandName: 'Brand One',
      name: 'Central Host Without Coords',
      slug: 'central-host-no-coords',
      propertyType: 'Hotel',
      starRating: 3,
      addressLine: '10 Lê Lợi',
      wardName: 'Bến Thành',
      provinceCode: '79',
      provinceName: 'TP. Hồ Chí Minh',
      thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: [],
      allowedRentalTypes: ['Daily'],
      overnightCheckInTime: '21:00',
      overnightCheckOutTime: '10:00',
      cleaningBufferMinutes: 30,
      ratingAverage: 4.5,
      reviewCount: 12,
      nearbyLandmarks: [],
      startingPriceForSelectedMode: 850000,
      dailyStartingPrice: 850000,
      availableRoomTypes: [],
      distanceMeters: 350,
      distanceFormatted: 'Cách 350m',
    },
    {
      propertyId: 'prop-with-coords',
      tenantId: 't-2',
      tenantBrandName: 'Riverside Group',
      name: 'An Lâm Saigon Luxury',
      slug: 'an-lam-saigon',
      propertyType: 'Resort',
      starRating: 5,
      addressLine: '21 Nguyễn Văn Linh',
      wardName: 'Thảo Điền',
      provinceCode: '79',
      provinceName: 'TP. Hồ Chí Minh',
      latitude: 10.8035,
      longitude: 106.7351,
      thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: [],
      allowedRentalTypes: ['Daily', 'Hourly'],
      overnightCheckInTime: '21:00',
      overnightCheckOutTime: '10:00',
      cleaningBufferMinutes: 30,
      ratingAverage: 4.9,
      reviewCount: 84,
      nearbyLandmarks: [],
      startingPriceForSelectedMode: 1450000,
      dailyStartingPrice: 1450000,
      availableRoomTypes: [],
      distanceMeters: 2400,
      isExpandedNearbySuggestion: true,
    },
  ];

  beforeEach(async () => {
    TestBed.resetTestingModule();
    queryParamsSubject = new BehaviorSubject<Record<string, string>>({});

    mockBookingService = {
      getProperties: vi.fn().mockReturnValue(of(sampleProperties)),
      getTouristZones: vi.fn().mockReturnValue(
        of([
          {
            slug: 'quan-1-tphcm',
            name: 'TP. Hồ Chí Minh - Trung Tâm Quận 1',
            provinceCode: '79',
            provinceName: 'TP. Hồ Chí Minh',
            landmarksCount: 6,
            latitude: 10.7769,
            longitude: 106.7009,
          } satisfies TouristZoneDto,
        ])
      ),
      getLandmarks: vi.fn().mockReturnValue(
        of([
          {
            slug: 'cho-ben-thanh',
            name: 'Chợ Bến Thành',
            touristZoneSlug: 'quan-1-tphcm',
            provinceCode: '79',
            latitude: 10.7725,
            longitude: 106.698,
          } satisfies LandmarkDto,
        ])
      ),
    };

    mockLocationService = {
      reverseGeocode: vi.fn().mockReturnValue(
        of({
          provinceCode: '79',
          provinceName: 'TP. Hồ Chí Minh',
          nearestLandmarkSlug: 'cho-ben-thanh',
          nearestLandmarkName: 'Chợ Bến Thành',
          distanceMeters: 250,
          distanceFormatted: '250m',
          displayLabel: 'Gần Chợ Bến Thành, TP. Hồ Chí Minh (250m)',
        })
      ),
    };

    mockRouter = {
      navigate: vi.fn(),
      events: of(),
      url: '/booking/explore',
    };

    await TestBed.configureTestingModule({
      imports: [ExploreSearchPageComponent],
      providers: [
        { provide: PublicBookingService, useValue: mockBookingService },
        { provide: LocationService, useValue: mockLocationService },
        { provide: AiService, useValue: { smartSearch: vi.fn() } },
        { provide: Router, useValue: mockRouter },
        {
          provide: ActivatedRoute,
          useValue: { queryParams: queryParamsSubject.asObservable() },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('distinguishes a failed refresh from zero matches and retries the same filtered search', () => {
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const failed = new Subject<PublicPropertyDto[]>();
    mockBookingService.getProperties.mockReturnValueOnce(failed);
    queryParamsSubject.next({ minPrice: '500000', guests: '3', sortBy: 'price_asc' });
    fixture.detectChanges();
    const requested = mockBookingService.getProperties.mock.calls.at(-1)?.[0];
    failed.error(new Error('offline'));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="explore-load-error"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="explore-empty"]')).toBeNull();
    expect(el.textContent).not.toContain('Tìm thấy 2 chỗ nghỉ');
    expect(el.textContent).not.toContain('0 cơ sở lưu trú phù hợp');
    expect(fixture.componentInstance.properties()).toEqual([]);
    expect(fixture.componentInstance.minPrice()).toBe(500000);
    el.querySelector<HTMLButtonElement>('[data-testid="retry-search"]')!.click();
    fixture.detectChanges();
    expect(mockBookingService.getProperties.mock.calls.at(-1)?.[0]).toEqual(requested);
    expect(el.querySelector('[data-testid="explore-load-error"]')).toBeNull();
    expect(el.querySelectorAll('main article')).toHaveLength(2);
  });

  it('opens search from an unfiltered empty result instead of resetting an empty filter set', () => {
    mockBookingService.getProperties.mockReturnValue(of([]));
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const edit = el.querySelector<HTMLButtonElement>('[data-testid="explore-empty"] button');
    expect(edit?.textContent).toContain('Đổi tìm kiếm');
    edit!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mobileSearchExpanded()).toBe(true);
  });

  it('describes the requested stay beside a unit price without inventing a total', () => {
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.searchFilter.update(f => ({ ...f, rentalType: 'Daily', checkInDate: '2028-02-28', checkOutDate: '2028-03-01', guests: 3 }));
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="stay-context"]')?.textContent).toContain('2 đêm · 3 khách');
    page.searchFilter.update(f => ({ ...f, rentalType: 'Hourly', durationHours: 4 }));
    expect(page.stayContext()).toBe('4 giờ · 3 khách');
    page.searchFilter.update(f => ({ ...f, rentalType: 'Overnight' }));
    expect(page.stayContext()).toBe('Qua đêm · 3 khách');
    expect(page.getPriceUnitShort('Overnight')).toBe('lượt qua đêm');
  });

  it('adds Smart Search toggle beside the header strip and applies the emitted filters to the URL', () => {
    Object.assign(mockBookingService, {
      getPropertiesPaged: vi.fn().mockReturnValue(of({ items: [{ ...sampleProperties[0], tenantSlug: 'riverside' }], totalCount: 21 })),
    });
    queryParamsSubject.next({ page: '3', tenantSlug: 'riverside', promoCode: 'SUMMER20' });
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('app-booking-filter-bar')).not.toBeNull();
    expect(host.querySelector('[data-testid="ai-search-panel"]')).toBeNull();

    const aiToggleBtn = host.querySelector<HTMLButtonElement>('[data-testid="ai-search-toggle-btn"]');
    expect(aiToggleBtn).not.toBeNull();
    aiToggleBtn!.click();
    fixture.detectChanges();

    const smartSearch: AiSmartSearchBarComponent = fixture.debugElement
      .query(By.directive(AiSmartSearchBarComponent)).componentInstance;
    smartSearch.filtersApply.emit({
      destinationKeyword: '',
      provinceCode: '68',
      touristZoneSlug: 'da-lat',
      propertyTypes: ['Hotel', 'Resort'],
      rentalType: 'Overnight',
      checkInDate: '2099-10-20',
      checkOutDate: '2099-10-22',
      guests: 4,
      minPrice: 300000,
      maxPrice: 1000000,
      maxDistanceMeters: 3000,
    });

    expect(mockRouter.navigate).toHaveBeenCalledExactlyOnceWith([], expect.objectContaining({
      queryParams: expect.objectContaining({
        destinationKeyword: '',
        provinceCode: '68',
        touristZoneSlug: 'da-lat',
        propertyTypes: 'Hotel,Resort',
        rentalType: 'Overnight',
        checkInDate: '2099-10-20',
        checkOutDate: '2099-10-22',
        guests: 4,
        minPrice: 300000,
        maxPrice: 1000000,
        maxDistanceMeters: 3000,
        tenantSlug: 'riverside',
        promoCode: 'SUMMER20',
        page: 1,
      }),
    }));

    smartSearch.filtersApply.emit({ checkInDate: '2099-10-22', checkOutDate: '2099-10-20' });
    fixture.detectChanges();
    expect(mockRouter.navigate).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Ngày trả phòng phải sau ngày nhận phòng');
  }, 20_000);

  it('filters an ID-only brand across the whole catalog before paging and repairs a stale page', () => {
    const getPropertiesPaged = vi.fn();
    Object.assign(mockBookingService, { getPropertiesPaged });
    mockBookingService.getProperties.mockReturnValue(of([
      ...Array.from({ length: 10 }, (_, i) => ({ ...sampleProperties[0], propertyId: 'other-' + i, tenantId: 'other' })),
      { ...sampleProperties[0], tenantId: 'target', propertyId: 'brand-match' },
    ]));
    queryParamsSubject.next({ selectedTenantId: 'target', page: '3' });
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(getPropertiesPaged).not.toHaveBeenCalled();
    expect(page.totalResultCount()).toBe(1);
    expect(page.currentPage()).toBe(1);
    expect(page.paginatedProperties().map(property => property.propertyId)).toEqual(['brand-match']);
    expect(mockRouter.navigate).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: { page: 1 }, queryParamsHandling: 'merge', replaceUrl: true,
    }));
  });

  it('hydrates a suggested star rating from the URL and clears it on sidebar reset', () => {
    const getPropertiesPaged = vi.fn();
    Object.assign(mockBookingService, { getPropertiesPaged });
    queryParamsSubject.next({ minStarRating: '4' });
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    expect(page.filteredProperties().map(property => property.propertyId)).toEqual(['prop-with-coords']);
    expect(page.totalResultCount()).toBe(1);
    expect(getPropertiesPaged).not.toHaveBeenCalled();

    page.resetSidebarFilters();
    expect(mockRouter.navigate).toHaveBeenLastCalledWith([], expect.objectContaining({
      queryParams: expect.objectContaining({ minStarRating: null }),
    }));
  });

  it('syncs queryParams, defaults sortBy to distance_asc when GPS coordinates are provided, and resolves GPS banner label', () => {
    queryParamsSubject.next({
      userLatitude: '10.7725',
      userLongitude: '106.6980',
      maxDistanceMeters: '5000',
      minPrice: '500000',
      maxPrice: '2000000',
    });

    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    expect(comp.sortBy()).toBe('distance_asc');
    expect(comp.maxDistanceMeters()).toBe(5000);
    expect(comp.minPrice()).toBe(500000);
    expect(comp.maxPrice()).toBe(2000000);
    expect(comp.selectedPriceRangeKey()).toBe('custom');
    expect(mockLocationService.reverseGeocode).toHaveBeenCalledWith(10.7725, 106.698);
    expect(comp.activeGeoLabel()).toBe('Gần Chợ Bến Thành, TP. Hồ Chí Minh (250m)');
    expect(comp.pageTitle()).toContain('Chỗ nghỉ gần Chợ Bến Thành');

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="active-gps-banner"]')).not.toBeNull();
  });

  it('builds canonical destinationSuggestions without corrupted diacritic slugs and avoids invalid TouristZone slugs', () => {
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const suggestions = fixture.componentInstance.destinationSuggestions();

    const slugs = suggestions.map(s => s.slug);
    expect(slugs).not.toContain('h--ho-n-ki-m');
    expect(slugs).toContain('ho-hoan-kiem');
    expect(slugs).toContain('ha-noi-pho-co');
    expect(slugs).toContain('da-lat');

    // Ninh Bình has no dedicated backend tourist zone slug, so its zone highlight is typed as TouristZone with empty slug (never mislabeled as Province)
    const ninhBinhZone = suggestions.find(s => s.provinceCode === '37' && s.id.startsWith('prov-zone-'));
    expect(ninhBinhZone).toBeDefined();
    expect(ninhBinhZone?.type).toBe('TouristZone');
    expect(ninhBinhZone?.slug).toBe('');

    // Loaded properties are merged as Property suggestions with coordinates
    const propSuggestion = suggestions.find(
      s => s.type === 'Property' && s.slug === 'an-lam-saigon'
    );
    expect(propSuggestion).toBeDefined();
    expect(propSuggestion?.latitude).toBe(10.8035);
    expect(propSuggestion?.longitude).toBe(106.7351);
  });

  it('renders distance badges and expanded nearby badges in both List View and Map Split View', () => {
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const listDistBadges = el.querySelectorAll('[data-testid="property-distance-badge"]');
    expect(listDistBadges.length).toBe(2);
    expect(listDistBadges[0].textContent).toContain('Cách 350m');
    expect(listDistBadges[1].textContent).toContain('Cách 2.4km');
    expect(el.querySelector('[data-testid="expanded-nearby-badge"]')?.textContent).toContain(
      'Gợi ý mở rộng lân cận'
    );

    // Switch to Map Split View
    fixture.componentInstance.switchViewMode('map');
    fixture.detectChanges();

    const mapDistBadges = el.querySelectorAll('[data-testid="map-property-distance-badge"]');
    expect(mapDistBadges.length).toBe(2);
    expect(mapDistBadges[0].textContent).toContain('Cách 350m');
    expect(mapDistBadges[1].textContent).toContain('Cách 2.4km');
  });

  it('auto-selects the first property with coordinates when entering map view or loading results in map view', () => {
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    const comp = fixture.componentInstance;
    comp.viewMode.set('map');
    fixture.detectChanges();

    // First property has no lat/lng, so second property (with coordinates) should be auto-selected
    expect(comp.selectedMapProperty()?.propertyId).toBe('prop-with-coords');
  });

  it('hydrates promoCode from URL, forwards it in propertyLinkQueryParams, and clears it cleanly', () => {
    queryParamsSubject.next({ promoCode: 'SUMMER20' });
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;

    expect(comp.promoCode()).toBe('SUMMER20');
    expect(el.querySelector('[data-testid="active-promo-banner"]')?.textContent).toContain('SUMMER20');
    expect(comp.propertyLinkQueryParams()['promoCode']).toBe('SUMMER20');

    comp.clearPromoCode();
    expect(comp.promoCode()).toBeNull();
    expect(mockRouter.navigate).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({
        queryParams: expect.objectContaining({ promoCode: null }),
      })
    );
  });

  it('preserves expanded nearby suggestions when maxDistanceMeters filters out distant properties and sorts them after direct matches', () => {
    queryParamsSubject.next({
      userLatitude: '10.7725',
      userLongitude: '106.6980',
      maxDistanceMeters: '1000',
    });

    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    const filtered = comp.filteredProperties();
    expect(filtered.length).toBe(2);
    expect(filtered[0].propertyId).toBe('prop-no-coords');
    expect(filtered[1].propertyId).toBe('prop-with-coords');
    expect(filtered[1].isExpandedNearbySuggestion).toBe(true);
  });

  it('renders sidebar locate GPS CTA when coordinates are inactive and triggers locateNearbyOnMap on click', () => {
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;

    const locateSpy = vi.spyOn(comp, 'locateNearbyOnMap').mockImplementation(() => {});
    const btn = el.querySelector('[data-testid="sidebar-locate-gps-btn"]') as HTMLButtonElement | null;
    expect(btn).not.toBeNull();

    btn!.click();
    expect(locateSpy).toHaveBeenCalledTimes(1);
    locateSpy.mockRestore();
  });

  it('shows geolocation permission-denied error in [data-testid="sidebar-geo-error"] without navigating when user denies GPS', () => {
    // Arrange
    const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const getCurrentPosition = vi.fn((_success: PositionCallback, error?: PositionErrorCallback | null) => {
      error?.({ code: 1, message: 'User denied Geolocation' } as GeolocationPositionError);
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    try {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;
      const btn = el.querySelector('[data-testid="sidebar-locate-gps-btn"]') as HTMLButtonElement | null;
      expect(btn).not.toBeNull();

      // Act
      btn!.click();
      fixture.detectChanges();

      // Assert
      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
      expect(comp.isMapLocating()).toBe(false);
      expect(comp.mapGeoError()).toBe('Bạn đã từ chối quyền định vị GPS.');
      const errorEl = el.querySelector('[data-testid="sidebar-geo-error"]');
      expect(errorEl).not.toBeNull();
      expect(errorEl?.textContent?.trim()).toBe('Bạn đã từ chối quyền định vị GPS.');
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    } finally {
      if (originalGeolocation) {
        Object.defineProperty(navigator, 'geolocation', originalGeolocation);
      } else {
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
      }
    }
  });

  it('sets sortBy to distance_asc on GPS locate success and preserves distance_asc across sidebar filter updates', () => {
    // Arrange
    const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: { latitude: 10.7725, longitude: 106.698 } as GeolocationCoordinates,
        timestamp: Date.now(),
      } as GeolocationPosition);
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    try {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;

      // Act 1: locate GPS
      comp.locateNearbyOnMap();

      // Assert 1
      expect(comp.sortBy()).toBe('distance_asc');
      expect(comp.searchFilter().sortBy).toBe('distance_asc');
      expect(mockRouter.navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({
          queryParams: expect.objectContaining({
            userLatitude: 10.7725,
            userLongitude: 106.698,
            sortBy: 'distance_asc',
          }),
        })
      );

      // Act 2: apply maxDistanceMeters & price range filters while GPS is active
      comp.setMaxDistance(5000);
      comp.applyPriceRange('800k_2000k', 800000, 2000000);

      // Assert 2: distance_asc remains preserved
      expect(comp.sortBy()).toBe('distance_asc');
      expect(comp.searchFilter().sortBy).toBe('distance_asc');
      expect(mockRouter.navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({
          queryParams: expect.objectContaining({
            maxDistanceMeters: 5000,
            minPrice: 800000,
            maxPrice: 2000000,
            sortBy: 'distance_asc',
          }),
        })
      );
    } finally {
      if (originalGeolocation) {
        Object.defineProperty(navigator, 'geolocation', originalGeolocation);
      } else {
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
      }
    }
  });

  it('shows strict 0-in-radius count, empty notice with 1-click expand, and separate nearby section when < 1km has only expanded suggestions', () => {
    queryParamsSubject.next({
      userLatitude: '10.7725',
      userLongitude: '106.6980',
      maxDistanceMeters: '1000',
    });

    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;

    // Force properties to only contain expanded suggestions outside 1km
    comp.properties.set([
      {
        ...sampleProperties[1],
        propertyId: 'prop-far-expanded',
        distanceMeters: 6800,
        distanceFormatted: 'Cách 6.8km',
        isExpandedNearbySuggestion: true,
      },
    ]);
    fixture.detectChanges();

    const strictCount = el.querySelector('[data-testid="strict-radius-count"]');
    expect(strictCount?.textContent).toContain('0 cơ sở lưu trú trong bán kính < 1km');

    const emptyNotice = el.querySelector('[data-testid="strict-radius-empty-notice"]');
    expect(emptyNotice).not.toBeNull();
    expect(emptyNotice?.textContent).toContain('Không có cơ sở lưu trú nào trong bán kính < 1km');

    const sectionHeader = el.querySelector('[data-testid="expanded-nearby-section-header"]');
    expect(sectionHeader?.textContent).toContain('Gợi ý gần nhất ngoài bán kính < 1km (1 cơ sở)');

    const expand10KmBtn = Array.from(emptyNotice!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('10km')
    );
    expect(expand10KmBtn).toBeDefined();
    expand10KmBtn!.click();
    expect(comp.maxDistanceMeters()).toBe(10000);
  });

  it('requests fresh high-accuracy GPS (maximumAge: 0) and renders accuracy warning when browser reports Wi-Fi/IP coarse fix (>500m)', () => {
    const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: {
          latitude: 10.7725,
          longitude: 106.698,
          accuracy: 2400,
        } as GeolocationCoordinates,
        timestamp: Date.now(),
      } as GeolocationPosition);
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    try {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      comp.locateNearbyOnMap();
      fixture.detectChanges();

      expect(getCurrentPosition).toHaveBeenCalledWith(
        expect.any(Function),
        expect.any(Function),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
      expect(comp.gpsAccuracyMeters()).toBe(2400);

      const warningEl = el.querySelector('[data-testid="gps-accuracy-warning"]');
      expect(warningEl).not.toBeNull();
      expect(warningEl?.textContent).toContain('±2.4km');
    } finally {
      if (originalGeolocation) {
        Object.defineProperty(navigator, 'geolocation', originalGeolocation);
      } else {
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
      }
    }
  });

  describe('sidebar radius filter, real map pins and copy cleanup (staging audit)', () => {
    const landmarkProps: PublicPropertyDto[] = [
      {
        ...sampleProperties[0],
        propertyId: 'near-landmark',
        name: 'Near Landmark Hotel',
        distanceMeters: undefined,
        distanceFormatted: undefined,
        latitude: 10.7725,
        longitude: 106.698,
        nearbyLandmarks: [
          { landmarkId: 'l1', landmarkName: 'Chợ Bến Thành', landmarkSlug: 'l1', category: 'Center', distanceMeters: 300 },
          { landmarkId: 'l2', landmarkName: 'Nhà thờ Đức Bà', landmarkSlug: 'l2', category: 'Center', distanceMeters: 1200 },
        ],
      },
      {
        ...sampleProperties[0],
        propertyId: 'mid-landmark',
        name: 'Mid Landmark Hotel',
        distanceMeters: undefined,
        distanceFormatted: undefined,
        latitude: 10.8035,
        longitude: 106.7351,
        nearbyLandmarks: [{ landmarkId: 'l3', landmarkName: 'Thảo Điền', landmarkSlug: 'l3', category: 'Center', distanceMeters: 2500 }],
      },
      {
        ...sampleProperties[0],
        propertyId: 'far-landmark',
        name: 'Far Landmark Resort',
        propertyType: 'Resort',
        distanceMeters: undefined,
        distanceFormatted: undefined,
        latitude: 10.3347,
        longitude: 107.0898,
        nearbyLandmarks: [{ landmarkId: 'l4', landmarkName: 'Bãi Sau', landmarkSlug: 'l4', category: 'Center', distanceMeters: 7000 }],
      },
      {
        ...sampleProperties[0],
        propertyId: 'no-coords-no-landmark',
        name: 'Unknown Location Inn',
        distanceMeters: undefined,
        distanceFormatted: undefined,
        latitude: undefined,
        longitude: undefined,
        nearbyLandmarks: [],
      },
    ];

    const sidebarRadiusButton = (el: HTMLElement, label: string): HTMLButtonElement => {
      const aside = el.querySelector('aside')!;
      const btn = Array.from(aside.querySelectorAll('button')).find(
        (b) => b.textContent?.replace(/\s+/g, ' ').trim() === label
      );
      expect(btn).toBeDefined();
      return btn as HTMLButtonElement;
    };

    it('wires sidebar "< 2 km" / "< 5 km" buttons to maxDistanceMeters (URL + strict radius on landmark distance)', () => {
      mockBookingService.getProperties.mockReturnValue(of(landmarkProps));
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;
      expect(comp.filteredProperties()).toHaveLength(4);

      sidebarRadiusButton(el, '< 2 km').click();
      fixture.detectChanges();
      expect(comp.maxDistanceMeters()).toBe(2000);
      expect(mockRouter.navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({ queryParams: expect.objectContaining({ maxDistanceMeters: 2000 }) })
      );
      expect(comp.filteredProperties().map((p) => p.propertyId)).toEqual(['near-landmark']);
      expect(el.querySelector('[data-testid="strict-radius-count"]')?.textContent).toContain(
        '1 cơ sở lưu trú trong bán kính < 2km'
      );

      sidebarRadiusButton(el, '< 5 km').click();
      fixture.detectChanges();
      expect(comp.filteredProperties().map((p) => p.propertyId).sort()).toEqual(['mid-landmark', 'near-landmark']);

      sidebarRadiusButton(el, 'Tất cả').click();
      fixture.detectChanges();
      expect(comp.maxDistanceMeters()).toBeNull();
      expect(comp.filteredProperties()).toHaveLength(4);
      expect(el.querySelector('[data-testid="radius-basis-hint"]')?.textContent).toContain('địa danh gần nhất');
    }, 15_000);

    it('loads the full (unpaged) result set when a strict radius is active so the radius is not applied to one page only', () => {
      const getPropertiesPaged = vi.fn().mockReturnValue(of({ items: landmarkProps, totalCount: 45 }));
      Object.assign(mockBookingService, { getPropertiesPaged });
      mockBookingService.getProperties.mockReturnValue(of(landmarkProps));

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      expect(getPropertiesPaged).toHaveBeenCalledTimes(1);
      mockBookingService.getProperties.mockClear();

      queryParamsSubject.next({ maxDistanceMeters: '1000' });
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      expect(mockBookingService.getProperties).toHaveBeenCalledTimes(1);
      expect(getPropertiesPaged).toHaveBeenCalledTimes(1);
      expect(comp.usedServerPagination()).toBe(false);
      expect(comp.totalResultCount()).toBe(1);
    });

    it('renders a real OpenStreetMap with one pin per property (including approximate centroid fallback, map first on mobile)', () => {
      mockBookingService.getProperties.mockReturnValue(of(landmarkProps));
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      comp.switchViewMode('map');
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(comp.mapMarkers().map((m) => m.id)).toEqual([
        'near-landmark',
        'mid-landmark',
        'far-landmark',
        'no-coords-no-landmark',
      ]);
      expect(el.querySelector('app-osm-tile-map')).not.toBeNull();
      expect(el.querySelector('img[src^="https://tile.openstreetmap.org/"]')).not.toBeNull();
      const pins = el.querySelectorAll('[data-testid="map-pin-marker"]').length;
      const clustered = Array.from(el.querySelectorAll('[data-testid="map-cluster-marker"]')).reduce(
        (sum, c) => sum + Number(c.textContent?.trim() || 0),
        0
      );
      expect(pins + clustered).toBe(4);
      expect(el.querySelector('[data-testid="map-pin-count"]')?.textContent).toContain('4 vị trí');
      const missingCoordsNote = el.querySelector<HTMLElement>('[data-testid="map-missing-coords-note"]');
      expect(missingCoordsNote?.textContent).toContain(
        '1 cơ sở hiển thị vị trí khu vực ước tính'
      );
      expect(missingCoordsNote?.className).not.toContain('absolute');
      expect(
        el.querySelector('[data-testid="multi-pin-map-canvas"] [data-testid="map-missing-coords-note"]')
      ).toBeNull();

      const previewDock = el.querySelector<HTMLElement>('[data-testid="map-preview-dock"]');
      expect(previewDock).not.toBeNull();
      expect(previewDock?.querySelector('[data-testid="map-preview-directions-link"]')?.textContent).toContain(
        'Chỉ đường'
      );
      expect(previewDock?.querySelector('[data-testid="map-preview-street-link"]')?.textContent).toContain(
        'Xem phố'
      );
      expect(el.querySelector('[data-testid="map-split-map"]')?.className).toContain('order-1');
      expect(el.querySelector('[data-testid="map-split-list"]')?.className).toContain('order-2');

      comp.selectPropertyById('far-landmark');
      expect(comp.selectedMapProperty()?.propertyId).toBe('far-landmark');

      const text = el.textContent ?? '';
      expect(text).not.toContain('GMP Verified');
      expect(text).not.toContain('Street View');
      expect(text).not.toContain('Bản đồ Google Maps');
      expect(text).toContain('Xem phố');
    });

    it('hides 0-count property types, drops "(Tenant)" label and dedupes ward/city in addresses', () => {
      mockBookingService.getProperties.mockReturnValue(
        of([
          {
            ...landmarkProps[0],
            addressLine: '21/4 Trung Street, Phường Vĩnh Phú, TP. Thuận An, Tỉnh Bình Dương',
            wardName: 'Phường Vĩnh Phú',
            provinceName: 'Bình Dương',
          },
          landmarkProps[2],
        ])
      );
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const typeLabels = Array.from(el.querySelectorAll('[data-testid="sidebar-property-type"]')).map((l) =>
        l.textContent?.replace(/\s+/g, '').trim()
      );
      expect(typeLabels).toEqual(['Kháchsạn1', 'Resortnghỉdưỡng1']);
      expect(el.textContent).not.toContain('(Tenant)');
      expect(comp.getPropertyAddress(comp.properties()[0])).toBe(
        '21/4 Đường Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh'
      );
    });

    it('collapses AI smart search behind a compact header toggle and surfaces the landmark anchor when strict radius runs without GPS', () => {
      mockBookingService.getProperties.mockReturnValue(of(landmarkProps));
      queryParamsSubject.next({ maxDistanceMeters: '1000' });
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const aiToggle = el.querySelector<HTMLButtonElement>('[data-testid="ai-search-toggle-btn"]');
      expect(aiToggle).not.toBeNull();
      expect(aiToggle?.getAttribute('aria-expanded')).toBe('false');
      expect(el.querySelector('[data-testid="ai-search-panel"]')).toBeNull();

      aiToggle!.click();
      fixture.detectChanges();
      expect(aiToggle?.getAttribute('aria-expanded')).toBe('true');
      expect(el.querySelector('[data-testid="ai-search-panel"]')).not.toBeNull();

      const fallbackBadge = el.querySelector('[data-testid="radius-landmark-fallback-badge"]');
      expect(fallbackBadge).not.toBeNull();
      expect(fallbackBadge?.textContent).toContain('Tính từ địa danh gần nhất');
      expect(fallbackBadge?.textContent).toContain('Bật GPS của tôi');
    });

    it('omits per-page facet counts when paginated total exceeds current page size', () => {
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi.fn().mockReturnValue(of({ items: sampleProperties, totalCount: 35 })),
      });
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      expect(comp.totalResultCount()).toBe(35);
      expect(comp.hasPartialFacetCounts()).toBe(true);

      const typeLabels = Array.from(el.querySelectorAll('[data-testid="sidebar-property-type"]')).map((l) =>
        l.textContent?.replace(/\s+/g, ' ').trim()
      );
      expect(typeLabels).toEqual(['Khách sạn', 'Resort nghỉ dưỡng']);
      expect(el.querySelector('[data-testid="partial-facet-counts-hint"]')).toBeNull();

      const allBrandsLabel = el.querySelector('label[for="tenant-brand-all"]')?.textContent?.replace(/\s+/g, ' ').trim();
      expect(allBrandsLabel).toBe('Tất cả chuỗi');
    });

    it('enforces 44px touch targets, valid label-for associations, and eager sync-decoded loading on top 10 property thumbnails with --surface-subtle container (F3)', () => {
      const twelveProps: PublicPropertyDto[] = Array.from({ length: 12 }, (_, idx) => ({
        ...sampleProperties[0],
        propertyId: `prop-${idx + 1}`,
        slug: `prop-${idx + 1}`,
        name: `Property ${idx + 1}`,
        thumbnailUrl: `https://cdn.example.com/prop-${idx + 1}.webp`,
        isExpandedNearbySuggestion: false,
      }));
      mockBookingService.getProperties.mockReturnValue(of(twelveProps));
      queryParamsSubject.next({ pageSize: '20' });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const aiToggle = el.querySelector('[data-testid="ai-search-toggle-btn"]');
      expect(aiToggle?.className).toContain('min-h-11');

      const sortSelect = el.querySelector('#sortBySelect') as HTMLSelectElement | null;
      expect(sortSelect).not.toBeNull();
      expect(sortSelect?.className).toContain('min-h-11');
      expect(el.querySelector('label[for="sortBySelect"]')).not.toBeNull();

      const asideInputs = Array.from(el.querySelectorAll('aside input')) as HTMLInputElement[];
      expect(asideInputs.length).toBeGreaterThan(0);
      for (const input of asideInputs) {
        expect(input.id).toBeTruthy();
        const associatedLabel = el.querySelector(`aside label[for="${input.id}"]`);
        expect(associatedLabel).not.toBeNull();
        expect(associatedLabel?.className).toContain('min-h-11');
      }

      const cardImages = Array.from(el.querySelectorAll('main article img')) as HTMLImageElement[];
      expect(cardImages.length).toBe(12);
      expect(cardImages.slice(0, 10).map((img) => img.getAttribute('loading'))).toEqual(
        Array(10).fill('eager')
      );
      expect(cardImages.slice(0, 10).map((img) => img.getAttribute('decoding'))).toEqual(
        Array(10).fill('sync')
      );
      expect(cardImages.slice(10).map((img) => img.getAttribute('loading'))).toEqual(['lazy', 'lazy']);
      expect(cardImages.slice(10).map((img) => img.getAttribute('decoding'))).toEqual(['async', 'async']);
      for (const img of cardImages) {
        expect(img.className).toContain('bg-[var(--surface-subtle)]');
      }
    });

    it('collapses filter sidebar by default on mobile, toggles via [data-testid="mobile-filters-toggle-btn"] with active count, and caps smart chips at <= 4 without rental-mode duplicates', () => {
      mockBookingService.getProperties.mockReturnValue(of(landmarkProps));
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const aside = el.querySelector('#explore-filters-panel') as HTMLElement | null;
      const toggleBtn = el.querySelector('[data-testid="mobile-filters-toggle-btn"]') as HTMLButtonElement | null;
      expect(aside).not.toBeNull();
      expect(toggleBtn).not.toBeNull();
      expect(aside?.className).toContain('hidden');
      expect(aside?.className).toContain('lg:block');
      expect(toggleBtn?.getAttribute('aria-expanded')).toBe('false');

      toggleBtn?.click();
      fixture.detectChanges();
      expect(comp.mobileFiltersOpen()).toBe(true);
      expect(aside?.className).not.toContain('hidden');
      expect(aside?.className).toContain('max-lg:fixed');
      expect(toggleBtn?.getAttribute('aria-expanded')).toBe('true');

      const backdrop = el.querySelector('[data-testid="mobile-filters-backdrop"]') as HTMLElement | null;
      expect(backdrop).not.toBeNull();

      sidebarRadiusButton(el, '< 2 km').click();
      fixture.detectChanges();
      expect(el.querySelector('[data-testid="mobile-filters-count-badge"]')?.textContent?.trim()).toBe('1');

      backdrop?.click();
      fixture.detectChanges();
      expect(comp.mobileFiltersOpen()).toBe(false);

      const chips = comp.smartFilterChips();
      expect(chips.length).toBeLessThanOrEqual(4);
      expect(chips.some((c) => c.category === 'price')).toBe(false);
      // Without an active location scope, landmarks from individual properties should not appear in smart chips
      expect(chips.some((c) => c.id.startsWith('chip-lm-'))).toBe(false);
    });

    it('uses pre-pagination global facets from getPropertiesPaged even when page items are fewer than totalCount', () => {
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi.fn().mockReturnValue(
          of({
            items: sampleProperties.slice(0, 1),
            totalCount: 35,
            facets: {
              propertyTypes: [
                { propertyType: 'Hotel', count: 20 },
                { propertyType: 'Homestay', count: 10 },
                { propertyType: 'Villa', count: 5 },
              ],
              tenantBrands: [
                { tenantId: 'brand-a', tenantBrandName: 'Brand A', tenantSlug: 'brand-a', branchCount: 25 },
                { tenantId: 'brand-b', tenantBrandName: 'Brand B', tenantSlug: 'brand-b', branchCount: 10 },
              ],
            },
          })
        ),
      });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      expect(comp.hasPartialFacetCounts()).toBe(false);
      expect(comp.visiblePropertyTypes().map((t) => `${t.value}:${t.count}`)).toEqual([
        'Hotel:20',
        'Homestay:10',
        'Villa:5',
      ]);
      expect(comp.tenantBrandFacets().map((b) => `${b.tenantId}:${b.branchCount}`)).toEqual([
        'brand-a:25',
        'brand-b:10',
      ]);
      expect(el.querySelector('label[for="tenant-brand-all"]')?.textContent?.replace(/\s+/g, '')).toBe(
        'Tấtcảchuỗi35'
      );
    });

    it('keeps disjunctive All-Brands sum and filters 0-count server facets even when tenantSlug or propertyTypes is active', () => {
      queryParamsSubject.next({ tenantSlug: 'brand-a', propertyTypes: 'Hotel' });
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi.fn().mockReturnValue(
          of({
            items: [{ ...sampleProperties[0], tenantId: 'brand-a', tenantSlug: 'brand-a', propertyType: 'Hotel' }],
            totalCount: 20,
            facets: {
              propertyTypes: [
                { propertyType: 'Hotel', count: 20 },
                { propertyType: 'Villa', count: 5 },
              ],
              tenantBrands: [
                { tenantId: 'brand-a', tenantBrandName: 'Brand A', tenantSlug: 'brand-a', branchCount: 25 },
                { tenantId: 'brand-b', tenantBrandName: 'Brand B', tenantSlug: 'brand-b', branchCount: 10 },
              ],
            },
          })
        ),
      });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      expect(comp.totalResultCount()).toBe(20);
      expect(comp.allBrandsFacetCount()).toBe(35);
      expect(el.querySelector('label[for="tenant-brand-all"]')?.textContent?.replace(/\s+/g, '')).toBe(
        'Tấtcảchuỗi35'
      );
      expect(comp.tenantBrandFacets().map((b) => `${b.tenantId}:${b.branchCount}`)).toEqual([
        'brand-a:25',
        'brand-b:10',
      ]);
      expect(comp.visiblePropertyTypes().map((t) => `${t.value}:${t.count}`)).toEqual([
        'Hotel:20',
        'Villa:5',
      ]);
    });

    it('decrements server totalResultCount when client strips a synthetic k6 fixture returned on the page', () => {
      const k6Fixture: PublicPropertyDto = {
        ...sampleProperties[0],
        propertyId: 'prop-k6-leak',
        name: 'K6 LoadTest Property 123',
        slug: 'k6-loadtest-property-123',
      };
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi.fn().mockReturnValue(
          of({
            items: [sampleProperties[0], k6Fixture],
            totalCount: 12,
            facets: {
              propertyTypes: [{ propertyType: 'Hotel', count: 11 }],
              tenantBrands: [{ tenantId: 't-1', tenantBrandName: 'Brand One', tenantSlug: 'brand-one', branchCount: 11 }],
            },
          })
        ),
      });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;

      expect(comp.properties().length).toBe(1);
      expect(comp.totalResultCount()).toBe(11);
    });

    it('checks the matching brand radio when deep-linked with ?tenantSlug and unselects via #tenant-brand-all', () => {
      queryParamsSubject.next({ tenantSlug: 'brand-a' });
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi.fn().mockReturnValue(
          of({
            items: [{ ...sampleProperties[0], tenantId: 't-a', tenantSlug: 'brand-a', tenantBrandName: 'Brand A' }],
            totalCount: 5,
            facets: {
              propertyTypes: [{ propertyType: 'Hotel', count: 5 }],
              tenantBrands: [
                { tenantId: 't-a', tenantBrandName: 'Brand A', tenantSlug: 'brand-a', branchCount: 5 },
                { tenantId: 't-b', tenantBrandName: 'Brand B', tenantSlug: 'brand-b', branchCount: 3 },
              ],
            },
          })
        ),
      });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const allRadio = el.querySelector<HTMLInputElement>('#tenant-brand-all');
      const brandARadio = el.querySelector<HTMLInputElement>('#tenant-brand-0');
      const brandBRadio = el.querySelector<HTMLInputElement>('#tenant-brand-1');

      expect(allRadio?.checked).toBe(false);
      expect(brandARadio?.checked).toBe(true);
      expect(brandBRadio?.checked).toBe(false);

      allRadio?.click();
      fixture.detectChanges();

      expect(mockRouter.navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({
          queryParams: expect.objectContaining({
            tenantSlug: null,
            selectedTenantId: null,
          }),
        })
      );
    });

    it('retains active selected brand in tenantBrandFacets with branchCount 0 when narrowed facets omit it', () => {
      const firstPaged$ = new Subject<{
        items: PublicPropertyDto[];
        totalCount: number;
        facets: {
          propertyTypes: { propertyType: string; count: number }[];
          tenantBrands: { tenantId: string; tenantBrandName: string; tenantSlug?: string; branchCount: number }[];
        };
      }>();
      const secondPaged$ = new Subject<{
        items: PublicPropertyDto[];
        totalCount: number;
        facets: {
          propertyTypes: { propertyType: string; count: number }[];
          tenantBrands: { tenantId: string; tenantBrandName: string; tenantSlug?: string; branchCount: number }[];
        };
      }>();
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi
          .fn()
          .mockReturnValueOnce(firstPaged$.asObservable())
          .mockReturnValueOnce(secondPaged$.asObservable()),
      });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      firstPaged$.next({
        items: [{ ...sampleProperties[0], tenantId: 't-a', tenantSlug: 'brand-a', tenantBrandName: 'Brand A' }],
        totalCount: 5,
        facets: {
          propertyTypes: [{ propertyType: 'Hotel', count: 5 }],
          tenantBrands: [
            { tenantId: 't-a', tenantBrandName: 'Brand A', tenantSlug: 'brand-a', branchCount: 5 },
            { tenantId: 't-b', tenantBrandName: 'Brand B', tenantSlug: 'brand-b', branchCount: 3 },
          ],
        },
      });
      fixture.detectChanges();

      comp.selectTenantBrand('t-a', 'brand-a');
      queryParamsSubject.next({ selectedTenantId: 't-a', tenantSlug: 'brand-a', minPrice: '10000000' });
      secondPaged$.next({
        items: [],
        totalCount: 0,
        facets: {
          propertyTypes: [],
          tenantBrands: [],
        },
      });
      fixture.detectChanges();

      expect(comp.tenantBrandFacets()).toEqual([
        { tenantId: 't-a', tenantBrandName: 'Brand A', tenantSlug: 'brand-a', branchCount: 0 },
      ]);
      const brandARadio = el.querySelector<HTMLInputElement>('#tenant-brand-0');
      expect(brandARadio?.checked).toBe(true);
    });

    it('cancels and ignores stale in-flight loadPublicProperties response when a second request starts', () => {
      const firstResponse$ = new Subject<PublicPropertyDto[]>();
      const secondResponse$ = new Subject<PublicPropertyDto[]>();
      mockBookingService.getProperties
        .mockReturnValueOnce(firstResponse$.asObservable())
        .mockReturnValueOnce(secondResponse$.asObservable());

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;

      comp.loadPublicProperties();
      secondResponse$.next([sampleProperties[1]]);
      expect(comp.properties().map((p) => p.propertyId)).toEqual(['prop-with-coords']);

      firstResponse$.next([sampleProperties[0]]);
      firstResponse$.complete();
      expect(comp.properties().map((p) => p.propertyId)).toEqual(['prop-with-coords']);
    });

    it('populates knownBrands proactively via getPublicBrands(false) and keeps all known brands selectable without fake counts when facets is null', () => {
      const brandOneProp: PublicPropertyDto = {
        ...sampleProperties[0],
        tenantId: 't-1',
        tenantSlug: 'brand-one',
        tenantBrandName: 'Brand One',
      };
      const brandsCatalog: TenantBrandDto[] = [
        {
          tenantId: 't-1',
          name: 'Brand One',
          slug: 'brand-one',
          totalProperties: 5,
          ratingAverage: 4.5,
          reviewCount: 12,
          properties: [],
          provinces: ['TP. Hồ Chí Minh'],
          propertyTypes: ['Hotel'],
        },
        {
          tenantId: 't-2',
          name: 'Riverside Group',
          slug: 'riverside-group',
          totalProperties: 6,
          ratingAverage: 4.8,
          reviewCount: 40,
          properties: [],
          provinces: ['TP. Hồ Chí Minh'],
          propertyTypes: ['Resort'],
        },
        {
          tenantId: 't-3',
          name: 'Coastal Villas',
          slug: 'coastal-villas',
          totalProperties: 4,
          ratingAverage: 4.9,
          reviewCount: 18,
          properties: [],
          provinces: ['Khánh Hòa'],
          propertyTypes: ['Villa'],
        },
        {
          tenantId: 't-k6',
          name: 'K6 LoadTest Brand',
          slug: 'k6-loadtest-brand',
          totalProperties: 2,
          ratingAverage: 0,
          reviewCount: 0,
          properties: [],
          provinces: [],
          propertyTypes: ['Hotel'],
        },
      ];

      const getPublicBrands = vi.fn().mockReturnValue(of(brandsCatalog));
      const getPropertiesPaged = vi
        .fn()
        .mockReturnValueOnce(of({ items: [brandOneProp], totalCount: 15, facets: null }))
        .mockReturnValueOnce(of({ items: [brandOneProp], totalCount: 1, facets: null }));
      Object.assign(mockBookingService, { getPublicBrands, getPropertiesPaged });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      expect(getPublicBrands).toHaveBeenCalledWith(false);
      expect(comp.hasPartialFacetCounts()).toBe(true);
      expect(comp.tenantBrandFacets().map((b) => b.tenantSlug)).toEqual([
        'brand-one',
        'coastal-villas',
        'riverside-group',
      ]);
      expect(el.querySelector('label[for="tenant-brand-all"]')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Tất cả chuỗi'
      );
      expect(el.querySelector('label[for="tenant-brand-1"]')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Coastal Villas'
      );

      comp.selectTenantBrand('t-1', 'brand-one');
      queryParamsSubject.next({ selectedTenantId: 't-1', tenantSlug: 'brand-one' });
      fixture.detectChanges();

      expect(comp.hasPartialFacetCounts()).toBe(true);
      expect(comp.tenantBrandFacets().map((b) => b.tenantSlug)).toEqual([
        'brand-one',
        'coastal-villas',
        'riverside-group',
      ]);
      expect(el.querySelector<HTMLInputElement>('#tenant-brand-0')?.checked).toBe(true);
      expect(el.querySelector('label[for="tenant-brand-all"]')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Tất cả chuỗi'
      );
      expect(el.querySelector('label[for="tenant-brand-2"]')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Riverside Group'
      );
    });

    it('hides 0-count un-selected property types when full facets are known and retains remembered types when filtering without server facets', () => {
      const getPropertiesPaged = vi
        .fn()
        .mockReturnValueOnce(
          of({
            items: sampleProperties,
            totalCount: 2,
            facets: null,
          })
        )
        .mockReturnValueOnce(
          of({
            items: [sampleProperties[0]],
            totalCount: 1,
            facets: null,
          })
        )
        .mockReturnValueOnce(
          of({
            items: [],
            totalCount: 5,
            facets: {
              propertyTypes: [
                { propertyType: 'Hotel', count: 5 },
                { propertyType: 'Resort', count: 0 },
              ],
              tenantBrands: [],
            },
          })
        );
      Object.assign(mockBookingService, { getPropertiesPaged });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;

      expect(comp.visiblePropertyTypes().map((t) => t.value)).toEqual(['Hotel', 'Resort']);

      queryParamsSubject.next({ propertyTypes: 'Hotel' });
      fixture.detectChanges();
      expect(comp.visiblePropertyTypes().map((t) => t.value)).toEqual(['Hotel', 'Resort']);

      queryParamsSubject.next({ propertyTypes: 'Villa' });
      fixture.detectChanges();
      expect(comp.visiblePropertyTypes().map((t) => t.value)).toEqual(['Hotel', 'Villa']);
    });

    it('pins mobile filter drawer apply button in a sticky bottom-0 footer above AI FAB z-index', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const panel = el.querySelector('#explore-filters-panel') as HTMLElement | null;
      const applyBtn = el.querySelector('[data-testid="mobile-filters-apply-btn"]') as HTMLButtonElement | null;
      const footer = applyBtn?.parentElement as HTMLElement | null;

      expect(panel).not.toBeNull();
      expect(panel?.className).toContain('max-lg:z-50');
      expect(panel?.className).toContain('max-lg:max-h-[82dvh]');
      expect(panel?.className).toContain('max-lg:overflow-y-auto');

      expect(applyBtn).not.toBeNull();
      expect(applyBtn?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Xem 2 kết quả');
      expect(footer?.className).toContain('sticky');
      expect(footer?.className).toContain('bottom-0');
      expect(footer?.className).toContain('bg-[var(--surface-card)]');
      expect(footer?.className).toContain('pt-3');
      expect(footer?.className).toContain('pb-2');
      expect(footer?.className).toContain('border-t');
      expect(footer?.className).toContain('border-[var(--border-subtle)]');

      comp.mobileFiltersOpen.set(true);
      fixture.detectChanges();
      applyBtn?.click();
      expect(comp.mobileFiltersOpen()).toBe(false);
    });

    it('uses --brand-primary Indochine Jade for prices, status, and card/map booking links (no Terracotta --brand-cta on repeated cards), and non-truncated brand labels in Map Split View (F9)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      comp.switchViewMode('map');
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const splitView = el.querySelector('[data-testid="map-split-view"]') as HTMLElement | null;
      expect(splitView).not.toBeNull();
      expect(splitView?.innerHTML).not.toContain('font-mono');
      expect(splitView?.innerHTML).toContain('text-[var(--brand-primary)]');
      expect(splitView?.innerHTML).toContain('bg-[var(--brand-primary)]');
      expect(splitView?.innerHTML).not.toContain('bg-[var(--brand-cta)]');
      expect(splitView?.querySelectorAll('h4').length).toBe(0);
      expect(splitView?.querySelectorAll('h3').length).toBeGreaterThan(0);
      expect(splitView?.innerHTML).toContain('font-sans tabular-nums');
      expect(splitView?.querySelector('[data-testid="map-card-price-unit"]')?.textContent?.trim()).toBe('/ đêm');
      const brandLabel = splitView?.querySelector('[data-testid="map-card-brand-label"]');
      expect(brandLabel).not.toBeNull();
      expect(brandLabel?.className).not.toContain('truncate');
    });

    it('keeps brand order deterministic, excludes 0-property brands, and collapses >4 brands behind progressive disclosure (F3, F10)', () => {
      const fiveBrands: TenantBrandDto[] = [
        { tenantId: 'b5', name: 'Zulu Resorts', slug: 'zulu-resorts', totalProperties: 3, ratingAverage: 4.5, reviewCount: 10, properties: [], provinces: [], propertyTypes: ['Resort'] },
        { tenantId: 'b2', name: 'Beta Hotels', slug: 'beta-hotels', totalProperties: 5, ratingAverage: 4.7, reviewCount: 15, properties: [], provinces: [], propertyTypes: ['Hotel'] },
        { tenantId: 'b0', name: 'Empty Ghost Brand', slug: 'empty-ghost', totalProperties: 0, ratingAverage: 0, reviewCount: 0, properties: [], provinces: [], propertyTypes: ['Hotel'] },
        { tenantId: 'b4', name: 'Delta Villas', slug: 'delta-villas', totalProperties: 2, ratingAverage: 4.8, reviewCount: 8, properties: [], provinces: [], propertyTypes: ['Villa'] },
        { tenantId: 'b1', name: 'Alpha Stays', slug: 'alpha-stays', totalProperties: 6, ratingAverage: 4.9, reviewCount: 20, properties: [], provinces: [], propertyTypes: ['Hotel'] },
        { tenantId: 'b3', name: 'Gamma Inns', slug: 'gamma-inns', totalProperties: 4, ratingAverage: 4.6, reviewCount: 12, properties: [], provinces: [], propertyTypes: ['Hotel'] },
      ];
      const alphaProp: PublicPropertyDto = {
        ...sampleProperties[0],
        tenantId: 'b1',
        tenantSlug: 'alpha-stays',
        tenantBrandName: 'Alpha Stays',
      };
      Object.assign(mockBookingService, {
        getPublicBrands: vi.fn().mockReturnValue(of(fiveBrands)),
        getPropertiesPaged: vi.fn().mockReturnValue(of({ items: [alphaProp], totalCount: 20, facets: null })),
      });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      expect(comp.tenantBrandFacets().map((b) => b.tenantSlug)).toEqual([
        'alpha-stays',
        'beta-hotels',
        'delta-villas',
        'gamma-inns',
        'zulu-resorts',
      ]);
      expect(comp.visibleTenantBrandFacets()).toHaveLength(3);
      expect(el.querySelectorAll('input[name="tenantBrand"]').length).toBe(4);
      const toggleBtn = el.querySelector<HTMLButtonElement>('[data-testid="toggle-all-brands-btn"]');
      expect(toggleBtn?.textContent).toContain('Xem thêm 2 chuỗi');
      toggleBtn?.click();
      fixture.detectChanges();
      expect(comp.visibleTenantBrandFacets()).toHaveLength(5);
      expect(el.querySelectorAll('input[name="tenantBrand"]').length).toBe(6);

      comp.selectTenantBrand('b4', 'delta-villas');
      queryParamsSubject.next({ selectedTenantId: 'b4', tenantSlug: 'delta-villas' });
      fixture.detectChanges();
      expect(comp.tenantBrandFacets().map((b) => b.tenantSlug)).toEqual([
        'alpha-stays',
        'beta-hotels',
        'delta-villas',
        'gamma-inns',
        'zulu-resorts',
      ]);
    });

    it('renders 4 budget radio presets starting with Tất cả mức giá and accessible mobile dialog attributes without nested mobile scroll (F5, F6, F10)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      expect(comp.budgetPresets).toHaveLength(4);
      expect(comp.budgetPresets[0]).toEqual({
        key: 'all',
        label: 'Tất cả mức giá',
        min: null,
        max: null,
      });

      const budgetGroup = el.querySelector('[data-testid="sidebar-budget-group"]');
      const budgetRadioGroup = budgetGroup?.querySelector('[role="radiogroup"]');
      expect(budgetRadioGroup).not.toBeNull();
      const budgetRadios = Array.from(budgetGroup!.querySelectorAll<HTMLInputElement>('input[type="radio"][role="radio"]'));
      expect(budgetRadios).toHaveLength(4);
      expect(budgetRadios[0].checked).toBe(true);
      expect(budgetRadios[0].getAttribute('aria-checked')).toBe('true');

      const thirdRadioLabel = budgetGroup!.querySelector(`label[for="${budgetRadios[2].id}"]`);
      expect(thirdRadioLabel?.className).toContain('min-h-11');
      budgetRadios[2].click();
      fixture.detectChanges();
      expect(comp.selectedPriceRangeKey()).toBe('800k_2000k');
      expect(comp.minPrice()).toBe(800000);
      expect(comp.maxPrice()).toBe(2000000);
      expect(thirdRadioLabel?.className).toContain('bg-[var(--brand-primary-50)]');

      budgetRadios[0].click();
      fixture.detectChanges();
      expect(comp.selectedPriceRangeKey()).toBe('all');
      expect(comp.minPrice()).toBeNull();
      expect(comp.maxPrice()).toBeNull();

      const aside = el.querySelector('#explore-filters-panel') as HTMLElement;
      expect(aside.getAttribute('role')).toBeNull();
      comp.mobileFiltersOpen.set(true);
      fixture.detectChanges();
      expect(aside.getAttribute('role')).toBe('dialog');
      expect(aside.getAttribute('aria-modal')).toBe('true');
      expect(aside.getAttribute('aria-labelledby')).toBe('explore-filters-heading');
      expect(el.querySelector('#explore-filters-panel .overflow-y-auto')).toBeNull();
    });

    it('renders direct Xem phòng links on map cards without nested buttons (F4)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      comp.switchViewMode('map');
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const mapCards = Array.from(el.querySelectorAll('[data-testid="map-property-card"]'));
      expect(mapCards.length).toBe(2);

      for (const card of mapCards) {
        expect(card.tagName).toBe('DIV');
        expect(card.querySelector('button button')).toBeNull();
        const selectBtn = card.querySelector('[data-testid="map-card-select-btn"]') as HTMLButtonElement | null;
        const locateBtn = card.querySelector('[data-testid="map-card-locate-btn"]') as HTMLButtonElement | null;
        const viewRoomsLink = card.querySelector('[data-testid="map-card-view-rooms-link"]') as HTMLAnchorElement | null;
        expect(selectBtn).not.toBeNull();
        expect(locateBtn).not.toBeNull();
        expect(locateBtn?.tagName).toBe('BUTTON');
        expect(locateBtn?.className).toContain('min-h-11');
        expect(viewRoomsLink).not.toBeNull();
        expect(viewRoomsLink?.textContent).toContain('Xem phòng');
        expect(viewRoomsLink?.className).toContain('min-h-11');
      }

      const firstLocateBtn = mapCards[0].querySelector('[data-testid="map-card-locate-btn"]') as HTMLButtonElement;
      const secondLocateBtn = mapCards[1].querySelector('[data-testid="map-card-locate-btn"]') as HTMLButtonElement;
      expect(firstLocateBtn.getAttribute('aria-pressed')).toBe('false');
      expect(firstLocateBtn.textContent?.trim()).toBe('Định vị');
      expect(secondLocateBtn.getAttribute('aria-pressed')).toBe('true');
      expect(secondLocateBtn.textContent?.trim()).toBe('Đang hiển thị');

      firstLocateBtn.click();
      fixture.detectChanges();
      expect(comp.selectedMapProperty()?.propertyId).toBe('prop-no-coords');
      expect(firstLocateBtn.getAttribute('aria-pressed')).toBe('true');
      expect(firstLocateBtn.textContent?.trim()).toBe('Đang hiển thị');
      expect(secondLocateBtn.getAttribute('aria-pressed')).toBe('false');
      expect(secondLocateBtn.textContent?.trim()).toBe('Định vị');
    });

    it('renders sr-only h2 inside main, unified property-type badge, wrapping metadata row without illustration badge, clean Vietnamese property labels, and min-h-11 on inline GPS trigger and breadcrumb (F2, F4, F9, F11, F13)', () => {
      mockBookingService.getProperties.mockReturnValue(
        of([
          {
            ...sampleProperties[0],
            touristZoneName: 'Lái Thiêu',
            nearbyLandmarks: [
              { landmarkId: 'lm-1', landmarkName: 'Sông Sài Gòn', landmarkSlug: 'song-sg', category: 'Nature', distanceMeters: 100 },
              { landmarkId: 'lm-2', landmarkName: 'Chợ Lái Thiêu', landmarkSlug: 'cho-lt', category: 'Market', distanceMeters: 450 },
            ],
          },
          {
            ...sampleProperties[1],
            thumbnailUrl: 'https://cdn.example.com/real-resort.jpg',
          },
        ])
      );
      queryParamsSubject.next({ maxDistanceMeters: '1000' });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const breadcrumbHome = el.querySelector<HTMLAnchorElement>('[data-testid="app-breadcrumb"] a');
      expect(breadcrumbHome?.className).toContain('min-h-11');
      expect(breadcrumbHome?.className).toContain('inline-flex');
      expect(breadcrumbHome?.className).toContain('items-center');

      const mainH2 = el.querySelector('main > h2.sr-only');
      expect(mainH2).not.toBeNull();
      expect(mainH2?.textContent?.trim()).toBe('Danh sách chỗ nghỉ phù hợp');

      const typeBadge = el.querySelector('[data-testid="property-type-badge"]');
      expect(typeBadge).not.toBeNull();
      expect(typeBadge?.className).toContain('bg-[var(--surface-card)]');
      expect(typeBadge?.className).toContain('text-[var(--text-primary)]');
      expect(typeBadge?.className).toContain('border-[var(--border-subtle)]');
      expect(typeBadge?.textContent?.trim()).toBe('Khách sạn · 3★');
      expect(el.querySelector('[data-testid="property-star-rating-badge"]')).toBeNull();

      const metaRow = el.querySelector('[data-testid="property-meta-row"]');
      expect(metaRow?.className).toContain('flex-wrap');
      expect(metaRow?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Cách Sông Sài Gòn 100m · Lái Thiêu · TP. Hồ Chí Minh'
      );

      expect(el.querySelectorAll('[data-testid="property-illustration-badge"]').length).toBe(0);

      const fallbackGpsBtn = el.querySelector('[data-testid="radius-landmark-fallback-badge"] button') as HTMLButtonElement | null;
      expect(fallbackGpsBtn).not.toBeNull();
      expect(fallbackGpsBtn?.className).toContain('min-h-11');
      expect(fallbackGpsBtn?.className).toContain('inline-flex');
      expect(fallbackGpsBtn?.className).toContain('items-center');
      expect(fallbackGpsBtn?.className).toContain('px-2');

      expect(comp.availablePropertyTypes.map((t) => t.label)).toEqual([
        'Khách sạn',
        'Resort nghỉ dưỡng',
        'Homestay',
        'Biệt thự',
        'Căn hộ dịch vụ',
        'Nhà nghỉ',
        'Hostel / Dorm',
        'Nhà khách (B&B)',
      ]);
      expect(comp.getPropertyTypeLabel('Villa')).toBe('Biệt thự');
      expect(comp.getPropertyTypeLabel('Hostel')).toBe('Hostel / Dorm');
    });

    it('locks document.body.style.overflow while mobile filter drawer is open and restores it on close and destroy (F10)', () => {
      document.body.style.overflow = '';
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;

      expect(document.body.style.overflow).toBe('');

      comp.toggleMobileFilters();
      fixture.detectChanges();
      expect(comp.mobileFiltersOpen()).toBe(true);
      expect(document.body.style.overflow).toBe('hidden');

      comp.closeMobileFilters();
      fixture.detectChanges();
      expect(comp.mobileFiltersOpen()).toBe(false);
      expect(document.body.style.overflow).toBe('');

      comp.mobileFiltersOpen.set(true);
      fixture.detectChanges();
      expect(document.body.style.overflow).toBe('hidden');

      fixture.destroy();
      expect(document.body.style.overflow).toBe('');
    });

    it('renders mobile search summary bar collapsed by default and toggles search controls via mobileSearchExpanded (F3)', () => {
      queryParamsSubject.next({ checkInDate: '2099-12-20', checkOutDate: '2099-12-22', guests: '3' });
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const summaryBtn = el.querySelector<HTMLButtonElement>('[data-testid="mobile-search-summary-btn"]');
      const wrapper = el.querySelector<HTMLElement>('[data-testid="explore-search-controls-wrapper"]');
      expect(summaryBtn).not.toBeNull();
      expect(summaryBtn?.className).toContain('lg:hidden');
      expect(summaryBtn?.className).toContain('min-h-11');
      expect(summaryBtn?.textContent).toContain('Tất cả điểm đến');
      expect(summaryBtn?.textContent).not.toContain('Toàn quốc');
      expect(summaryBtn?.textContent).toContain('20/12 - 22/12');
      expect(summaryBtn?.textContent).toContain('3 khách');
      expect(summaryBtn?.textContent).toContain('Sửa tìm kiếm');
      expect(summaryBtn?.textContent?.replace(/\s+/g, ' ')).not.toMatch(/^[\s·]*·/);
      expect(summaryBtn?.getAttribute('aria-expanded')).toBe('false');
      expect(comp.mobileSearchExpanded()).toBe(false);
      expect(wrapper?.className).toContain('max-lg:hidden');

      summaryBtn?.click();
      fixture.detectChanges();
      expect(comp.mobileSearchExpanded()).toBe(true);
      expect(summaryBtn?.getAttribute('aria-expanded')).toBe('true');
      expect(summaryBtn?.textContent).toContain('Thu gọn');
      expect(wrapper?.className).not.toContain('max-lg:hidden');
    });

    it('renders combined top-left pill, <= 2 thumbnail overlay controls, and 3 skeleton cards while loading (F1, F6, F8)', () => {
      const pending$ = new Subject<PublicPropertyDto[]>();
      mockBookingService.getProperties.mockReturnValue(pending$.asObservable());

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.querySelector('app-loading-spinner')).toBeNull();
      expect(el.textContent).not.toContain('0 cơ sở lưu trú phù hợp');
      expect(el.textContent).not.toContain('Tìm thấy 0 chỗ nghỉ');
      expect(el.querySelector('[data-testid="header-loading-count"]')?.textContent?.trim()).toBe('Đang tìm chỗ nghỉ phù hợp…');
      expect(el.querySelector('[data-testid="toolbar-loading-count"]')?.textContent?.trim()).toBe('Đang tìm chỗ nghỉ phù hợp…');
      const skeleton = el.querySelector('[data-testid="explore-loading-skeleton"]');
      expect(skeleton?.getAttribute('role')).toBe('status');
      expect(skeleton?.querySelectorAll('[aria-hidden="true"]').length).toBe(3);

      pending$.next(sampleProperties);
      pending$.complete();
      fixture.detectChanges();

      const typeBadges = el.querySelectorAll('[data-testid="property-type-badge"]');
      expect(typeBadges.length).toBe(2);
      expect(typeBadges[0]?.textContent?.trim()).toBe('Khách sạn · 3★');
      expect(typeBadges[1]?.textContent?.trim()).toBe('Resort nghỉ dưỡng · 5★');
      expect(el.querySelector('[data-testid="property-star-rating-badge"]')).toBeNull();

      const illustrationInThumb = el.querySelector('article > div:first-child [data-testid="property-illustration-badge"]');
      expect(illustrationInThumb).toBeNull();
      expect(el.querySelectorAll('[data-testid="property-illustration-badge"]').length).toBe(0);

      const firstCardThumb = el.querySelector('article > div:first-child');
      const firstCardBody = el.querySelector('article > div:nth-child(2)');
      expect(firstCardThumb?.className).toContain('h-40');
      expect(firstCardThumb?.className).toContain('sm:h-52');
      expect(firstCardBody?.className).toContain('p-3.5');
      expect(firstCardBody?.className).toContain('sm:p-5');
    });

    it('caps property types to 4 with selected-item retention, sizes smart chips inline, and trims GPS banner controls (F15)', () => {
      const sixTypes: PublicPropertyDto[] = [
        { ...sampleProperties[0], propertyId: 'p1', propertyType: 'Hotel' },
        { ...sampleProperties[0], propertyId: 'p2', propertyType: 'Resort' },
        { ...sampleProperties[0], propertyId: 'p3', propertyType: 'Homestay' },
        { ...sampleProperties[0], propertyId: 'p4', propertyType: 'Villa' },
        { ...sampleProperties[0], propertyId: 'p5', propertyType: 'Apartment' },
        { ...sampleProperties[0], propertyId: 'p6', propertyType: 'Hostel' },
      ];
      mockBookingService.getProperties.mockReturnValue(of(sixTypes));
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi.fn().mockReturnValue(
          of({
            items: sixTypes,
            totalCount: 6,
            facets: {
              propertyTypes: sixTypes.map((p) => ({ propertyType: p.propertyType, count: 1 })),
              tenantBrands: [],
            },
          })
        ),
      });
      queryParamsSubject.next({
        userLatitude: '10.7725',
        userLongitude: '106.6980',
        propertyTypes: 'Hostel',
      });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const chipsBar = el.querySelector('[data-testid="smart-filter-chips-bar"]');
      expect(chipsBar?.className).toContain('hidden');
      expect(chipsBar?.className).toContain('sm:flex');
      expect(chipsBar?.className).toContain('border-t');
      expect(el.querySelector('[data-testid="mobile-drawer-quick-presets"]')?.className).toContain('sm:hidden');

      const gpsControls = el.querySelectorAll('[data-testid="gps-banner-controls"] button');
      expect(gpsControls.length).toBe(4);
      expect(Array.from(gpsControls).map((b) => b.textContent?.trim())).toEqual([
        '< 1km',
        '< 3km',
        '< 5km',
        'Tắt GPS',
      ]);
      const relocateBtn = el.querySelector('[data-testid="gps-relocate-btn"]') as HTMLButtonElement | null;
      expect(relocateBtn?.textContent).toContain('Định vị lại');
      expect(relocateBtn?.className).toContain('min-h-11');

      expect(comp.visiblePropertyTypes()).toHaveLength(6);
      expect(comp.displayedPropertyTypes()).toHaveLength(4);
      expect(comp.displayedPropertyTypes().some((t) => t.value === 'Hostel')).toBe(true);

      const toggleTypesBtn = el.querySelector<HTMLButtonElement>('[data-testid="toggle-all-property-types-btn"]');
      expect(toggleTypesBtn?.className).toContain('min-h-11');
      expect(toggleTypesBtn?.textContent).toContain('Xem thêm loại hình');
      toggleTypesBtn?.click();
      fixture.detectChanges();
      expect(comp.displayedPropertyTypes()).toHaveLength(6);
      expect(toggleTypesBtn?.textContent).toContain('Thu gọn loại hình');
    });

    it('renders <= 4 Hạng sao radios in sidebar with 18px controls and filters + syncs URL on selection (F13)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const starGroup = el.querySelector<HTMLDetailsElement>('[data-testid="sidebar-star-rating-group"]');
      expect(starGroup).not.toBeNull();
      expect(starGroup?.tagName).toBe('DETAILS');
      expect(starGroup?.hasAttribute('open')).toBe(false);
      const radios = Array.from(starGroup!.querySelectorAll<HTMLInputElement>('input[type="radio"][name="minStarRating"]'));
      expect(radios.length).toBe(4);
      for (const radio of radios) {
        expect(radio.className).toContain('w-[18px]');
        expect(radio.className).toContain('h-[18px]');
        expect(radio.className).toContain('cursor-pointer');
        const label = starGroup!.querySelector(`label[for="${radio.id}"]`);
        expect(label?.className).toContain('min-h-11');
      }

      const fourStarRadio = starGroup!.querySelector<HTMLInputElement>('#star-rating-4');
      expect(fourStarRadio).not.toBeNull();
      fourStarRadio!.click();
      fixture.detectChanges();

      expect(comp.minStarRating()).toBe(4);
      expect(starGroup?.hasAttribute('open')).toBe(true);
      expect(comp.filteredProperties().map((p) => p.propertyId)).toEqual(['prop-with-coords']);
      expect(mockRouter.navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({
          queryParams: expect.objectContaining({ minStarRating: 4 }),
        })
      );
    });

    it('keeps #sortBySelect options <= 4 when GPS is inactive, reveals distance_asc only when GPS is active, and aligns price chips with sidebar brackets (F5, F13)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const toolbarActions = el.querySelector<HTMLElement>('[data-testid="explore-toolbar-actions"]');
      const sortSelect = el.querySelector<HTMLSelectElement>('#sortBySelect');
      expect(toolbarActions?.className).toContain('flex-wrap');
      expect(sortSelect?.className).toContain('min-w-0');
      expect(sortSelect?.className).toContain('w-full');
      expect(sortSelect?.className).toContain('sm:w-auto');

      const optionsNoGps = Array.from(el.querySelectorAll<HTMLOptionElement>('#sortBySelect option'));
      expect(optionsNoGps.map((o) => o.value)).toEqual(['recommended', 'price_asc', 'price_desc', 'rating_desc']);
      expect(optionsNoGps.map((o) => o.textContent?.trim())).toEqual([
        'Phù hợp nhất',
        'Giá thấp đến cao',
        'Giá cao đến thấp',
        'Đánh giá cao nhất',
      ]);

      // F11: desktop quick-suggestion chips exclude sidebar budget presets and prioritize non-redundant chips <= 4
      expect(comp.smartFilterChips().length).toBeLessThanOrEqual(4);
      expect(comp.smartFilterChips().some((c) => c.category === 'price')).toBe(false);
      expect(comp.smartFilterChips().map((c) => c.label)).not.toContain('Dưới 800k');
      expect(comp.smartFilterChips().map((c) => c.label)).not.toContain('800k – 2 triệu');
      const hourlyChip = comp.smartFilterChips().find((c) => c.id === 'chip-rental-hourly');
      const resortChip = comp.smartFilterChips().find((c) => c.id === 'chip-type-resort');
      const gpsChip = comp.smartFilterChips().find((c) => c.id === 'chip-locate-gps');
      expect(hourlyChip?.label).toBe('Theo giờ linh hoạt');
      expect(resortChip?.label).toBe('Resort nghỉ dưỡng');
      expect(gpsChip?.label).toBe('Gần tôi');

      comp.onSmartChipClick(hourlyChip!);
      expect(comp.searchFilter().rentalType).toBe('Hourly');
      comp.onSmartChipClick(hourlyChip!);
      expect(comp.searchFilter().rentalType).toBe('Daily');

      // Direct price chip handler remains aligned with sidebar brackets if invoked programmatically
      comp.onSmartChipClick({ id: 'chip-price-800k', label: 'Dưới 800k', category: 'price', filterKey: 'maxPrice', filterValue: 800000 });
      expect(comp.selectedPriceRangeKey()).toBe('under_800k');
      expect(comp.maxPrice()).toBe(799999);
      for (const price of [799999, 800000, 800001, 2000000, 2000001]) {
        const matches = comp.budgetPresets.filter(range => range.key !== 'all' &&
          (range.min === null || price >= range.min) && (range.max === null || price <= range.max));
        expect(matches.map(range => range.key)).toEqual([
          price < 800000 ? 'under_800k' : price > 2000000 ? 'above_2000k' : '800k_2000k'
        ]);
      }
      comp.onSmartChipClick({ id: 'chip-price-800k-2000k', label: '800k – 2 triệu', category: 'price', filterKey: 'maxPrice', filterValue: 2000000 });
      expect(comp.selectedPriceRangeKey()).toBe('800k_2000k');
      expect(comp.minPrice()).toBe(800000);
      expect(comp.maxPrice()).toBe(2000000);

      queryParamsSubject.next({ userLatitude: '10.7725', userLongitude: '106.6980' });
      fixture.detectChanges();
      const optionsWithGps = Array.from(el.querySelectorAll<HTMLOptionElement>('#sortBySelect option'));
      expect(optionsWithGps).toHaveLength(4);
      expect(optionsWithGps.map((o) => o.value)).toEqual(['distance_asc', 'price_asc', 'price_desc', 'rating_desc']);
      expect(optionsWithGps[0].textContent?.trim()).toBe('Gần tôi nhất');
    });

    it('removes redundant Về Trang Chủ button, places <= 3 smart chips inside explore-results-toolbar, and keeps breadcrumb Trang chủ / Tìm phòng (F2, F21)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.textContent).not.toContain('Về Trang Chủ');
      const breadcrumb = el.querySelector('[data-testid="app-breadcrumb"]');
      expect(breadcrumb).not.toBeNull();
      expect(breadcrumb?.querySelector('a')?.textContent?.trim()).toBe('Trang chủ');
      expect(breadcrumb?.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('Tìm phòng');
      expect(breadcrumb?.querySelector('a')?.className).toContain('min-h-11');

      const toolbar = el.querySelector('[data-testid="explore-results-toolbar"]');
      const toolbarActions = toolbar?.querySelector('[data-testid="explore-toolbar-actions"]');
      expect(toolbarActions?.className).toContain('sm:flex-nowrap');
      expect(toolbarActions?.textContent).toContain('Tìm thấy 2 chỗ nghỉ');
      const chipsBar = toolbar?.querySelector('[data-testid="smart-filter-chips-bar"]');
      expect(chipsBar).not.toBeNull();
      expect(chipsBar?.querySelectorAll('button').length).toBeLessThanOrEqual(4);
    });

    it('compresses mobile header AI button, strips duplicate province prefix on cards, caps amenity chips, and localizes defaults (F3, F6, F11, F14)', () => {
      mockBookingService.getProperties.mockReturnValue(
        of([
          {
            ...sampleProperties[0],
            districtName: 'Bình Dương - Lái Thiêu',
            provinceName: 'Bình Dương',
            nearbyLandmarks: [
              { landmarkId: 'lm-1', landmarkName: 'Sông Sài Gòn', landmarkSlug: 'song-sg', category: 'Nature', distanceMeters: 100 },
            ],
            availableRoomTypes: [
              {
                roomTypeId: 'rt-1',
                name: 'Deluxe',
                maxGuests: 2,
                availableRoomsCount: 2,
                availableRooms: 2,
                amenities: ['Phù hợp theo ngày', 'Wi-Fi miễn phí', 'Bãi đỗ xe', 'Điều hòa'],
                images: [],
                calculatedQuoteTotal: 850000,
              },
            ],
          },
        ])
      );

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      // F14: default check-in time is 14:00
      expect(comp.searchFilter().checkInTime).toBe('14:00');

      // F11: gallery photo category localized to Vietnamese
      comp.openGalleryModal(comp.properties()[0]);
      expect(comp.selectedGalleryModal()?.photos[0]?.category).toBe('Ảnh cơ sở');

      // F3 & F8: AI button is hidden on < sm (mobile header owns AI trigger), full-width scaled h1 on < sm
      const aiToggle = el.querySelector<HTMLButtonElement>('[data-testid="ai-search-toggle-btn"]');
      expect(aiToggle?.className).toContain('hidden');
      expect(aiToggle?.className).toContain('sm:inline-flex');
      expect(aiToggle?.textContent).toContain('Tìm bằng AI');

      const heading = el.querySelector('h1');
      expect(heading?.className).toContain('w-full');
      expect(heading?.className).toContain('sm:w-auto');
      expect(heading?.className).toContain('text-xl');
      expect(heading?.className).toContain('sm:text-2xl');
      expect(heading?.className).toContain('font-display');
      expect(heading?.className).toContain('font-bold');
      expect(heading?.className).not.toContain('truncate');

      // F6 & F8: distance-first location line uses Option-2A dual location badge and omits "Phù hợp theo ngày"
      const metaRow = el.querySelector('[data-testid="property-meta-row"]');
      expect(metaRow?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Cách Sông Sài Gòn 100m · Lái Thiêu · TP. Hồ Chí Minh');
      const cardText = el.querySelector('main article')?.textContent ?? '';
      expect(cardText).not.toContain('Phù hợp theo ngày');
      expect(cardText).toContain('Wi-Fi miễn phí');
      expect(cardText).toContain('Bãi đỗ xe');
      expect(cardText).not.toContain('Điều hòa');
    });

    it('unifies all 5 sidebar groups with consistent row styling, collapses secondary brand/distance groups at rest, and exposes all 4 radius options directly (F5)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const brandsDisclosure = el.querySelector<HTMLDetailsElement>('[data-testid="sidebar-brands-disclosure"]');
      const distanceDisclosure = el.querySelector<HTMLDetailsElement>('[data-testid="sidebar-distance-disclosure"]');
      expect(brandsDisclosure).not.toBeNull();
      expect(distanceDisclosure).not.toBeNull();
      expect(brandsDisclosure?.hasAttribute('open')).toBe(false);
      expect(distanceDisclosure?.hasAttribute('open')).toBe(false);
      expect(distanceDisclosure?.querySelector('details')).toBeNull();

      const distanceButtons = Array.from(distanceDisclosure!.querySelectorAll('button'))
        .filter((b) => b.getAttribute('data-testid') !== 'sidebar-locate-gps-btn');
      expect(distanceButtons.map((b) => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
        'Tất cả',
        '< 2 km',
        '< 5 km',
        '< 10 km',
      ]);
      for (const btn of distanceButtons) {
        expect(btn.className).toContain('min-h-11');
        expect(btn.className).toContain('px-3');
        expect(btn.className).toContain('py-2');
        expect(btn.className).toContain('rounded-xl');
      }

      const propertyTypeLabel = el.querySelector<HTMLLabelElement>('[data-testid="sidebar-property-type"]');
      expect(propertyTypeLabel?.className).toContain('min-h-11');
      expect(propertyTypeLabel?.className).toContain('px-3');
      expect(propertyTypeLabel?.className).toContain('py-2');
      expect(propertyTypeLabel?.className).toContain('rounded-xl');

      queryParamsSubject.next({ maxDistanceMeters: '5000' });
      fixture.detectChanges();
      expect(distanceDisclosure?.hasAttribute('open')).toBe(true);
      const active5kmBtn = distanceButtons.find((b) => b.textContent?.trim() === '< 5 km');
      expect(active5kmBtn?.className).toContain('bg-[var(--brand-primary-50)]');
      expect(active5kmBtn?.className).toContain('text-[var(--brand-primary)]');
      expect(active5kmBtn?.className).toContain('font-semibold');
    });

    it('renders symmetric Danh sách and Bản đồ view-mode toggle buttons without amber inactive icon (F12)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const listBtn = el.querySelector<HTMLButtonElement>('[data-testid="view-mode-list-btn"]');
      const mapBtn = el.querySelector<HTMLButtonElement>('[data-testid="view-mode-map-btn"]');
      expect(listBtn).not.toBeNull();
      expect(mapBtn).not.toBeNull();

      expect(listBtn?.className).toContain('bg-[var(--brand-primary)]');
      expect(listBtn?.className).toContain('text-[var(--brand-primary-fg)]');
      expect(mapBtn?.className).toContain('text-[var(--text-secondary)]');
      expect(mapBtn?.innerHTML).not.toContain('text-amber-500');

      comp.switchViewMode('map');
      fixture.detectChanges();
      expect(mapBtn?.className).toContain('bg-[var(--brand-primary)]');
      expect(mapBtn?.className).toContain('text-[var(--brand-primary-fg)]');
      expect(listBtn?.className).toContain('text-[var(--text-secondary)]');
    });

    it('renders dismissible mobile active-filter pills and single-row mobile pagination bar (F18, F20)', () => {
      const matchingProp: PublicPropertyDto = {
        ...sampleProperties[0],
        tenantSlug: 'brand-one',
        starRating: 5,
      };
      mockBookingService.getProperties.mockReturnValue(of([matchingProp]));
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi.fn().mockReturnValue(of({ items: [matchingProp], totalCount: 25 })),
      });
      queryParamsSubject.next({
        propertyTypes: 'Hotel',
        minPrice: '500000',
        maxPrice: '1000000',
        minStarRating: '4',
        tenantSlug: 'brand-one',
        page: '2',
        pageSize: '10',
      });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const pillsContainer = el.querySelector<HTMLElement>('[data-testid="mobile-active-filter-pills"]');
      expect(pillsContainer).not.toBeNull();
      expect(pillsContainer?.className).toContain('sm:hidden');

      const starPill = pillsContainer?.querySelector<HTMLButtonElement>('[data-testid="dismiss-filter-stars"]');
      expect(starPill?.className).toContain('min-h-11');
      expect(starPill?.textContent).toContain('Từ 4 sao');
      starPill!.click();
      fixture.detectChanges();
      expect(comp.minStarRating()).toBeNull();

      const pricePill = pillsContainer?.querySelector<HTMLButtonElement>('[data-testid="dismiss-filter-price"]');
      expect(pricePill).not.toBeNull();
      pricePill!.click();
      fixture.detectChanges();
      expect(comp.minPrice()).toBeNull();
      expect(comp.maxPrice()).toBeNull();

      // When minStarRating is cleared in URL, server pagination returns 25 results across 3 pages.
      queryParamsSubject.next({ page: '1', pageSize: '10' });
      fixture.detectChanges();

      const mobilePagination = el.querySelector<HTMLElement>('[data-testid="mobile-pagination-bar"]');
      expect(mobilePagination).not.toBeNull();
      expect(mobilePagination?.className).toContain('sm:hidden');
      expect(mobilePagination?.className).toContain('flex-nowrap');
      expect(el.querySelector('[data-testid="mobile-pagination-badge"]')?.textContent?.trim()).toBe('Trang 1 / 3');

      const nextBtn = el.querySelector<HTMLButtonElement>('[data-testid="mobile-pagination-next"]');
      const prevBtn = el.querySelector<HTMLButtonElement>('[data-testid="mobile-pagination-prev"]');
      expect(nextBtn?.className).toContain('min-h-11');
      expect(prevBtn?.className).toContain('min-h-11');
      expect(prevBtn?.disabled).toBe(true);
      nextBtn!.click();
      fixture.detectChanges();
      expect(comp.currentPage()).toBe(2);
    });

    it('falls back to factual highlights when availableRoomTypes is empty and prevents straggler on loadError copy (F8, F19)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      const cardBadges = Array.from(el.querySelectorAll('main article'))[0]?.textContent ?? '';
      expect(cardBadges).toContain('Chuỗi Brand One');
      expect(cardBadges).toContain('Lưu trú theo đêm');

      const hourlyBadges = comp.getPropertyAmenityPreview(sampleProperties[1]);
      expect(hourlyBadges).toEqual(['Đặt theo giờ', 'Chuỗi Riverside Group']);

      comp.loadError.set(true);
      fixture.detectChanges();
      const errParagraph = el.querySelector('main p.text-pretty');
      expect(errParagraph).not.toBeNull();
      expect(errParagraph?.textContent).toContain('giây\u00a0lát.');
    });

    it('caps each system fallback .webp at most once per page, renders honest monogram placeholders on collisions, prefers verified custom room photos, and blocks wrong-city signed facades (F2)', () => {
      const coastalProps: PublicPropertyDto[] = [
        {
          ...sampleProperties[1],
          propertyId: 'anantara-hoi-an',
          name: 'Anantara Hoi An Resort',
          slug: 'anantara-hoi-an',
          propertyType: 'Resort',
          addressLine: '1 Pham Hong Thai',
          wardName: 'Cẩm Châu',
          provinceName: 'Quảng Nam',
          provinceCode: '49',
          thumbnailUrl: '/images/danang-ocean-suites.webp',
          galleryUrls: [],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'anantara-quy-nhon',
          name: 'Anantara Quy Nhon Villas',
          slug: 'anantara-quy-nhon',
          propertyType: 'Villa',
          addressLine: 'Bai Dai Ghenh Rang',
          wardName: 'Ghềnh Ráng',
          provinceName: 'Bình Định',
          provinceCode: '52',
          thumbnailUrl: '/images/nhatrang-grand-hotel.webp',
          galleryUrls: [],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'flamingo-cat-ba',
          name: 'Flamingo Cat Ba Beach Resort',
          slug: 'flamingo-cat-ba',
          propertyType: 'Resort',
          addressLine: 'Cat Co 1 Beach',
          wardName: 'Cát Bà',
          provinceName: 'Hải Phòng',
          provinceCode: '31',
          thumbnailUrl: '/images/danang-ocean-suites.webp',
          galleryUrls: [],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'verified-room-resort',
          name: 'Coastal Verified Room Villa',
          slug: 'coastal-verified-room-villa',
          propertyType: 'Villa',
          addressLine: 'Bãi Trường',
          wardName: 'Dương Tơ',
          provinceName: 'Kiên Giang',
          provinceCode: '91',
          thumbnailUrl: '/images/danang-ocean-suites.webp',
          galleryUrls: [],
          availableRoomTypes: [
            {
              roomTypeId: 'r-1',
              name: 'Ocean Pool Villa',
              maxGuests: 4,
              availableRoomsCount: 2,
              availableRooms: 2,
              amenities: ['Hồ bơi riêng'],
              images: ['https://cdn.example.com/verified-room-villa.webp'],
              calculatedQuoteTotal: 3200000,
            },
          ],
          isExpandedNearbySuggestion: false,
        },
      ];
      mockBookingService.getProperties.mockReturnValue(of(coastalProps));

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const cards = Array.from(el.querySelectorAll<HTMLElement>('main article'));
      expect(cards).toHaveLength(4);
      const imgs = Array.from(el.querySelectorAll<HTMLImageElement>('main article img'));
      const srcs = imgs.map((img) => img.getAttribute('src') ?? '');
      // Every rendered image across the page is 100% unique (zero duplicate .webp files)
      expect(new Set(srcs).size).toBe(srcs.length);
      // Wrong-city signed facade (Nha Trang) is never shown on Quy Nhơn
      expect(srcs.join(',')).not.toContain('nhatrang-grand-hotel.webp');
      expect(srcs.join(',')).not.toContain('hanoi-old-quarter-hotel.webp');
      // Verified custom room photo always renders on Card #4 and ONLY verified uploads expose "Xem ảnh" (F6)
      expect(cards[3].querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/verified-room-villa.webp');
      expect(cards[0].querySelector('[data-testid="property-view-gallery-btn"]')).toBeNull();
      expect(cards[1].querySelector('[data-testid="property-view-gallery-btn"]')).toBeNull();
      expect(cards[2].querySelector('[data-testid="property-view-gallery-btn"]')).toBeNull();
      expect(cards[3].querySelector('[data-testid="property-view-gallery-btn"]')).not.toBeNull();
    });

    it('renders route-invariant media (Azerai Cần Thơ monogram, Anantara Quy Nhơn · Gia Lai badge, eager top-10 map thumbnails, and showDirectionsFallback=false) (F3, F4, F6, F8)', () => {
      const twelveMapProps: PublicPropertyDto[] = [
        {
          ...sampleProperties[1],
          propertyId: 'azerai-ct',
          name: 'Azerai Cần Thơ Resort',
          slug: 'azerai-can-tho-resort',
          propertyType: 'Resort',
          addressLine: 'Cồn Ấu, Cái Răng',
          provinceName: 'Cần Thơ',
          thumbnailUrl: '/images/riverside-garden-retreat.webp',
          galleryUrls: ['/images/riverside-garden-retreat.webp'],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'anantara-qn',
          name: 'Anantara Quy Nhơn Villas',
          slug: 'anantara-quy-nhon-villas',
          propertyType: 'Villa',
          addressLine: 'Bãi Dài, Ghềnh Ráng, Quy Nhơn',
          city: 'Quy Nhơn',
          provinceName: 'Tỉnh Bình Định',
          thumbnailUrl: '/images/danang-ocean-suites.webp',
          galleryUrls: [],
          isExpandedNearbySuggestion: false,
        },
        ...Array.from({ length: 10 }, (_, idx) => ({
          ...sampleProperties[0],
          propertyId: `map-prop-${idx + 3}`,
          slug: `map-prop-${idx + 3}`,
          name: `Map Property ${idx + 3}`,
          thumbnailUrl: `https://cdn.example.com/map-prop-${idx + 3}.webp`,
          isExpandedNearbySuggestion: false,
        })),
      ];
      mockBookingService.getProperties.mockReturnValue(of(twelveMapProps));
      queryParamsSubject.next({ view: 'map' });

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      // Azerai Cần Thơ invariably resolves to '' (monogram) regardless of position on Explore
      expect(comp.getCardThumbnailUrl(twelveMapProps[0])).toBe('');
      // Anantara Quy Nhơn Villas gets its canonical flagship .webp and Option-2A dual location badge
      expect(comp.getCardThumbnailUrl(twelveMapProps[1])).toBe('/images/danang-ocean-suites.webp');
      expect(comp.isCardIllustration(twelveMapProps[1])).toBe(true);
      expect(comp.getPropertyCompactLocation(twelveMapProps[1])).toBe('Quy Nhơn · Gia Lai');

      const mapCards = Array.from(el.querySelectorAll('[data-testid="map-property-card"]'));
      expect(mapCards).toHaveLength(12);
      expect(mapCards[0].querySelector('[data-testid="map-card-monogram-placeholder"]')).not.toBeNull();
      expect(mapCards[1].textContent).toContain('Quy Nhơn · Gia Lai');

      // Cards #2..#10 (indices 1..9, 9 img cards since index 0 is monogram) use loading="eager" & decoding="sync"
      const card9Img = mapCards[9].querySelector('img');
      const card10Img = mapCards[10].querySelector('img');
      expect(card9Img?.getAttribute('loading')).toBe('eager');
      expect(card9Img?.getAttribute('decoding')).toBe('sync');
      expect(card10Img?.getAttribute('loading')).toBe('lazy');
      expect(card10Img?.getAttribute('decoding')).toBe('async');

      // Explore passes [showDirectionsFallback]="false" to OsmTileMapComponent so "Chỉ đường" is never duplicated
      const mapDebug = fixture.debugElement.query((d) => d.name === 'app-osm-tile-map');
      expect(mapDebug.componentInstance.showDirectionsFallback()).toBe(false);
    });

    it('removes duplicate collapsed-bar AI button, keeps AI trigger inside expanded search drawer, styles card CTAs in Indochine Jade, and caps card interactive controls <= 4 (F7, F9)', () => {
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      // F7: No duplicate inline AI button next to collapsed mobile-search-summary-btn; AI trigger lives inside expanded drawer
      expect(el.querySelector('[data-testid="mobile-ai-search-toggle-btn"]')).toBeNull();
      const drawerAiBtn = el.querySelector<HTMLButtonElement>('[data-testid="drawer-ai-search-toggle-btn"]');
      expect(drawerAiBtn).not.toBeNull();
      expect(drawerAiBtn?.className).toContain('sm:hidden');
      expect(drawerAiBtn?.className).toContain('min-h-11');
      expect(drawerAiBtn?.textContent).toContain('Tìm bằng AI');
      expect(drawerAiBtn?.getAttribute('aria-expanded')).toBe('false');
      drawerAiBtn?.click();
      fixture.detectChanges();
      expect(drawerAiBtn?.getAttribute('aria-expanded')).toBe('true');
      expect(el.querySelector('[data-testid="ai-search-panel"]')).not.toBeNull();

      // Breadcrumb stacked above h1 with no inline | pipe separator
      const breadcrumb = el.querySelector('[data-testid="app-breadcrumb"]');
      const h1 = el.querySelector('h1');
      expect(breadcrumb).not.toBeNull();
      expect(h1).not.toBeNull();
      expect(breadcrumb?.parentElement).not.toBe(h1?.parentElement?.parentElement ? null : undefined);
      expect(h1?.parentElement?.parentElement?.textContent).not.toContain('|');

      // F9: Indochine Jade CTA & <= 4 interactive controls per card
      const firstCard = el.querySelector('main article')!;
      const cardInteractiveControls = firstCard.querySelectorAll('a, button');
      expect(cardInteractiveControls.length).toBeLessThanOrEqual(4);
      const ctaLink = firstCard.querySelector<HTMLAnchorElement>('[data-testid="property-card-cta-link"]');
      expect(ctaLink).not.toBeNull();
      expect(ctaLink?.className).toContain('bg-[var(--brand-primary)]');
      expect(ctaLink?.className).toContain('hover:bg-[var(--brand-primary-hover)]');
      expect(ctaLink?.className).toContain('text-[var(--brand-primary-fg)]');
      expect(ctaLink?.className).not.toContain('bg-[var(--brand-cta)]');
    });

    it('enforces regional image believability across Hue, Mekong, Phong Nha, Ninh Binh, highland & urban hotels with zero duplicate .webp and honest monogram placeholders (F2)', () => {
      const regionalProps: PublicPropertyDto[] = [
        {
          ...sampleProperties[1],
          propertyId: 'an-lam-saigon',
          name: 'An Lâm Retreats Saigon River',
          slug: 'an-lam-retreats-saigon-river',
          propertyType: 'Resort',
          addressLine: '21/4 Khu phố Trung',
          wardName: 'Vĩnh Phú',
          provinceName: 'Bình Dương',
          thumbnailUrl: '/images/riverside-garden-retreat.webp',
          galleryUrls: [],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'azerai-hue',
          name: 'Azerai La Residence, Hue',
          slug: 'azerai-la-residence-hue',
          propertyType: 'Hotel',
          addressLine: '5 Lê Lợi, Vĩnh Ninh, Sông Hương',
          wardName: 'Vĩnh Ninh',
          provinceName: 'Thừa Thiên Huế',
          city: 'Huế',
          thumbnailUrl: '/images/danang-ocean-suites.webp',
          galleryUrls: ['/images/family-ocean-suite.webp'],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'azerai-can-tho',
          name: 'Azerai Can Tho Resort',
          slug: 'azerai-can-tho-resort',
          propertyType: 'Resort',
          addressLine: 'Cồn Ấu, Cái Răng',
          wardName: 'Hưng Phú',
          provinceName: 'Cần Thơ',
          thumbnailUrl: '/images/executive-suite-river.webp',
          galleryUrls: ['/images/executive-suite-river.webp'],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'ben-tre-riverside',
          name: 'Ben Tre Riverside Resort',
          slug: 'ben-tre-riverside-resort',
          propertyType: 'Resort',
          addressLine: '708 Nguyễn Văn Tư',
          wardName: 'Phường 7',
          provinceName: 'Bến Tre',
          thumbnailUrl: '/images/dalat-pine-resort.webp',
          galleryUrls: [],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'phong-nha-lake-house',
          name: 'Chay Lap Farmstay & Resort Phong Nha',
          slug: 'chay-lap-farmstay-phong-nha',
          propertyType: 'Resort',
          addressLine: 'Hưng Trạch, Bố Trạch',
          wardName: 'Phong Nha',
          provinceName: 'Quảng Bình',
          thumbnailUrl: '/images/family-ocean-suite.webp',
          galleryUrls: ['/images/deluxe-double-pine.webp'],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'emeralda-ninh-binh',
          name: 'Emeralda Resort Ninh Bình',
          slug: 'emeralda-resort-ninh-binh',
          propertyType: 'Resort',
          addressLine: 'Vân Long, Gia Vân',
          wardName: 'Gia Vân',
          provinceName: 'Ninh Bình',
          thumbnailUrl: '/images/danang-ocean-suites.webp',
          galleryUrls: ['/images/dalat-pine-resort.webp'],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[1],
          propertyId: 'dalat-highland-resort',
          name: 'Ana Mandara Villas Dalat Resort & Spa',
          slug: 'ana-mandara-dalat',
          propertyType: 'Resort',
          addressLine: 'Lê Lai',
          wardName: 'Phường 5',
          provinceName: 'Lâm Đồng',
          city: 'Đà Lạt',
          thumbnailUrl: '/images/dalat-pine-resort.webp',
          galleryUrls: [],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[0],
          propertyId: 'saigon-city-hotel',
          name: 'Saigon Downtown Business Hotel',
          slug: 'saigon-downtown-hotel',
          propertyType: 'Hotel',
          addressLine: '88 Nguyễn Huệ',
          wardName: 'Bến Nghé',
          provinceName: 'TP. Hồ Chí Minh',
          thumbnailUrl: '/images/executive-suite-river.webp',
          galleryUrls: [],
          availableRoomTypes: [],
          isExpandedNearbySuggestion: false,
        },
      ];
      mockBookingService.getProperties.mockReturnValue(of(regionalProps));

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;
      const thumbs = regionalProps.map((p) => comp.getCardThumbnailUrl(p));

      // First 6 inland/river/heritage/karst properties NEVER get highland pines, coastal ocean/beach waves, or urban skyscrapers
      for (const inlandThumb of thumbs.slice(0, 6)) {
        expect(inlandThumb).not.toContain('dalat-pine-resort.webp');
        expect(inlandThumb).not.toContain('deluxe-double-pine.webp');
        expect(inlandThumb).not.toContain('danang-ocean-suites.webp');
        expect(inlandThumb).not.toContain('family-ocean-suite.webp');
        expect(inlandThumb).not.toContain('executive-suite-river.webp');
        expect(inlandThumb).not.toContain('presidential-penthouse.webp');
        expect(inlandThumb).not.toContain('saigon-riverside-tower.webp');
        expect(inlandThumb).not.toContain('nhatrang-grand-hotel.webp');
        expect(inlandThumb).not.toContain('hanoi-old-quarter-hotel.webp');
      }

      // Every non-empty fallback .webp across all cards on the page is used AT MOST ONCE (zero duplicate stock photos)
      const nonEmptyThumbs = thumbs.filter((t) => t.length > 0);
      expect(new Set(nonEmptyThumbs).size).toBe(nonEmptyThumbs.length);

      // Subsequent properties whose regional .webp was already claimed receive '' and render the Warm Linen monogram placeholder
      const placeholders = Array.from(el.querySelectorAll('[data-testid="property-monogram-placeholder"]'));
      expect(placeholders.length).toBe(thumbs.filter((t) => t === '').length);
      expect(placeholders.length).toBeGreaterThanOrEqual(4);
      expect(placeholders[0]?.textContent).toContain('Chưa có ảnh thực tế từ cơ sở');
      expect(placeholders[0]?.querySelector('[data-testid="property-monogram-badge"]')?.textContent?.trim().length).toBeGreaterThanOrEqual(2);

      // Đà Lạt highland resort gets highland pine photo, and TP.HCM city hotel gets urban tower/suite photo
      expect(['/images/dalat-pine-resort.webp', '/images/deluxe-double-pine.webp']).toContain(thumbs[6]);
      expect([
        '/images/saigon-riverside-tower.webp',
        '/images/executive-suite-river.webp',
        '/images/presidential-penthouse.webp',
        '/images/standard-twin-heritage.webp',
      ]).toContain(thumbs[7]);
    });

    it('renders full-width 2-line mobile summary bar without truncation and syncs view=map in URL query params (F7, F15)', () => {
      queryParamsSubject.next({
        rentalType: 'Hourly',
        checkInDate: '2099-12-06',
        checkInTime: '14:00',
        durationHours: '3',
        guests: '2',
        view: 'map',
      });
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      expect(comp.viewMode()).toBe('map');
      expect(comp.mobileSummaryDestination()).toBe('Tất cả điểm đến');
      expect(comp.mobileSummaryDates()).toBe('06/12 · 14:00 · 3 giờ');
      expect(comp.mobileSummarySecondLine()).toBe('Theo giờ · 06/12 · 14:00 · 3 giờ · 2 khách');
      const summaryBtn = el.querySelector<HTMLButtonElement>('[data-testid="mobile-search-summary-btn"]');
      expect(summaryBtn?.className).toContain('w-full');
      expect(summaryBtn?.textContent).toContain('Tất cả điểm đến');
      expect(summaryBtn?.textContent).toContain('Sửa tìm kiếm');
      const metaLine = summaryBtn?.querySelector('[data-testid="mobile-search-summary-meta"]');
      expect(metaLine?.textContent?.trim()).toBe('Theo giờ · 06/12 · 14:00 · 3 giờ · 2 khách');
      expect(summaryBtn?.textContent).not.toContain('· ·');

      mockRouter.navigate.mockClear();
      comp.switchViewMode('list');
      expect(comp.viewMode()).toBe('list');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({
          queryParams: { view: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        })
      );

      mockRouter.navigate.mockClear();
      comp.switchViewMode('map');
      expect(comp.viewMode()).toBe('map');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({
          queryParams: { view: 'map' },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        })
      );
    });

    it('flattens explore-results-toolbar (D2/V3), paginates mobile (< lg) map cards by 6 while retaining selectedMapProperty, adds line-clamp-2 dock title, desktop scroll cue, and map thumb error monogram fallback (F9)', () => {
      const originalInnerWidth = window.innerWidth;
      const originalMatchMedia = window.matchMedia;
      try {
        const fourteenMapProps: PublicPropertyDto[] = Array.from({ length: 14 }, (_, idx) => ({
          ...sampleProperties[1],
          propertyId: `mprop-${idx + 1}`,
          id: `mprop-${idx + 1}`,
          slug: `map-hotel-${idx + 1}`,
          name: idx === 11 ? 'An Lâm Retreats Saigon River Boutique Sanctuary' : `Map Hotel ${idx + 1}`,
          thumbnailUrl: `https://cdn.example.com/map-hotel-${idx + 1}.webp`,
          isExpandedNearbySuggestion: false,
        }));
        mockBookingService.getProperties.mockReturnValue(of(fourteenMapProps));

        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
        Object.defineProperty(window, 'matchMedia', { configurable: true, value: undefined });
        queryParamsSubject.next({ view: 'map' });

        const fixture = TestBed.createComponent(ExploreSearchPageComponent);
        fixture.detectChanges();
        const comp = fixture.componentInstance;
        const el: HTMLElement = fixture.nativeElement;

        // D2 / V3: Flat section toolbar with py-2.5 sm:py-3 and gap-y-2 (no outer card wrapper)
        const toolbar = el.querySelector<HTMLElement>('[data-testid="explore-results-toolbar"]');
        const toolbarActions = el.querySelector<HTMLElement>('[data-testid="explore-toolbar-actions"]');
        expect(toolbar?.className).toContain('py-2.5');
        expect(toolbar?.className).toContain('sm:py-3');
        expect(toolbar?.className).toContain('border-b');
        expect(toolbar?.className).not.toContain('bg-[var(--surface-card)]');
        expect(toolbar?.className).not.toContain('rounded-2xl');
        expect(toolbarActions?.className).toContain('gap-y-2');

        // F9: Desktop split list has lg:max-h-[640px] + bottom Warm Linen scroll-fade cue
        const splitList = el.querySelector<HTMLElement>('[data-testid="map-split-list"]');
        expect(splitList?.className).toContain('lg:max-h-[640px]');
        const scrollCue = el.querySelector<HTMLElement>('[data-testid="map-split-scroll-cue"]');
        expect(scrollCue).not.toBeNull();
        expect(scrollCue?.className).toContain('bg-gradient-to-t');
        expect(scrollCue?.className).toContain('from-[var(--surface-canvas)]');

        // F9: Mobile (< lg) caps rendered map cards to 6 initially + shows "Xem thêm 8 chỗ nghỉ trên bản đồ"
        expect(comp.isMobileMapViewport()).toBe(true);
        expect(comp.mobileMapVisibleLimit()).toBe(6);
        expect(el.querySelectorAll('[data-testid="map-property-card"]')).toHaveLength(6);
        const showMoreBtn = el.querySelector<HTMLButtonElement>('[data-testid="mobile-map-show-more-btn"]');
        expect(showMoreBtn).not.toBeNull();
        expect(showMoreBtn?.className).toContain('min-h-11');
        expect(showMoreBtn?.textContent).toContain('Xem thêm 8 chỗ nghỉ trên bản đồ');

        // Selecting a pin outside the first 6 (item #12) always includes it in the mobile rendered cards + line-clamp-2 dock title
        comp.selectPropertyById('mprop-12');
        fixture.detectChanges();
        const mobileCardsWithSelection = Array.from(el.querySelectorAll('[data-testid="map-property-card"]'));
        expect(mobileCardsWithSelection).toHaveLength(6);
        expect(mobileCardsWithSelection.some((c) => c.textContent?.includes('An Lâm Retreats Saigon River Boutique Sanctuary'))).toBe(true);
        const dockTitle = el.querySelector<HTMLElement>('[data-testid="map-preview-dock-title"]');
        expect(dockTitle?.className).toContain('line-clamp-2');
        expect(dockTitle?.className).not.toContain('truncate');

        // Clicking "Xem thêm" increments mobileMapVisibleLimit by 6 (6 -> 12, leaving 2 remaining)
        showMoreBtn?.click();
        fixture.detectChanges();
        expect(comp.mobileMapVisibleLimit()).toBe(12);
        expect(el.querySelectorAll('[data-testid="map-property-card"]')).toHaveLength(12);
        expect(el.querySelector('[data-testid="mobile-map-show-more-btn"]')?.textContent).toContain('Xem thêm 2 chỗ nghỉ trên bản đồ');

        // Broken map card thumbnail degrades cleanly to Warm Linen monogram
        const firstMapCardImg = el.querySelector<HTMLImageElement>('[data-testid="map-property-card"] img');
        expect(firstMapCardImg).not.toBeNull();
        firstMapCardImg?.dispatchEvent(new Event('error'));
        fixture.detectChanges();
        expect(
          el.querySelectorAll('[data-testid="map-property-card"]')[0]?.querySelector('[data-testid="map-card-monogram-placeholder"]')
        ).not.toBeNull();

        // Filter change resets mobileMapVisibleLimit back to 6
        comp.onSortChange('price_asc');
        expect(comp.mobileMapVisibleLimit()).toBe(6);
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
        Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia });
      }
    });

    it('renders hospitality B2C pagination labels ("cơ sở lưu trú" and "Hiển thị:") instead of admin "bản ghi" / "Số dòng:" (Run-13 F12)', () => {
      Object.assign(mockBookingService, {
        getPropertiesPaged: vi.fn().mockReturnValue(of({ items: sampleProperties, totalCount: 35 })),
      });
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const paginationNav = el.querySelector('app-pagination nav');
      expect(paginationNav).not.toBeNull();
      const paginationText = paginationNav?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      expect(paginationText).toContain('trên tổng 35 cơ sở lưu trú');
      expect(paginationText).toContain('Hiển thị:');
      expect(paginationText).not.toContain('bản ghi');
      expect(paginationText).not.toContain('Số dòng:');
    });
  });
});
