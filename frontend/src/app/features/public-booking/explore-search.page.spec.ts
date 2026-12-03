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
import { BehaviorSubject, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExploreSearchPageComponent } from './explore-search.page';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { LocationService } from '../../core/services/location.service';
import { AiService } from '../../core/services/ai.service';
import { AiSmartSearchBarComponent } from '../../shared/components/ai-smart-search-bar/ai-smart-search-bar.component';
import {
  LandmarkDto,
  PublicPropertyDto,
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

  it('adds Smart Search beside the booking filter and applies the emitted filters to the URL', () => {
    queryParamsSubject.next({ page: '3', tenantSlug: 'riverside', promoCode: 'SUMMER20' });
    const fixture = TestBed.createComponent(ExploreSearchPageComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('app-booking-filter-bar')).not.toBeNull();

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
    expect(comp.pageTitle()).toContain('Chỗ nghỉ gần Gần Chợ Bến Thành');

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

    // Ninh Bình has no dedicated backend tourist zone, so its zone highlight must be emitted as Province
    const ninhBinhZone = suggestions.find(s => s.provinceCode === '37' && s.id.startsWith('prov-zone-'));
    expect(ninhBinhZone).toBeDefined();
    expect(ninhBinhZone?.type).toBe('Province');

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
      comp.setMaxDistance(3000);
      comp.applyPriceRange('500k_1000k', 500000, 1000000);

      // Assert 2: distance_asc remains preserved
      expect(comp.sortBy()).toBe('distance_asc');
      expect(comp.searchFilter().sortBy).toBe('distance_asc');
      expect(mockRouter.navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({
          queryParams: expect.objectContaining({
            maxDistanceMeters: 3000,
            minPrice: 500000,
            maxPrice: 1000000,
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

    it('wires sidebar "< 1 km" / "< 3 km" buttons to maxDistanceMeters (URL + strict radius on landmark distance)', () => {
      mockBookingService.getProperties.mockReturnValue(of(landmarkProps));
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const comp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;
      expect(comp.filteredProperties()).toHaveLength(4);

      sidebarRadiusButton(el, '< 1 km').click();
      fixture.detectChanges();
      expect(comp.maxDistanceMeters()).toBe(1000);
      expect(mockRouter.navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({ queryParams: expect.objectContaining({ maxDistanceMeters: 1000 }) })
      );
      expect(comp.filteredProperties().map((p) => p.propertyId)).toEqual(['near-landmark']);
      expect(el.querySelector('[data-testid="strict-radius-count"]')?.textContent).toContain(
        '1 cơ sở lưu trú trong bán kính < 1km'
      );

      sidebarRadiusButton(el, '< 3 km').click();
      fixture.detectChanges();
      expect(comp.filteredProperties().map((p) => p.propertyId).sort()).toEqual(['mid-landmark', 'near-landmark']);

      sidebarRadiusButton(el, 'Tất cả').click();
      fixture.detectChanges();
      expect(comp.maxDistanceMeters()).toBeNull();
      expect(comp.filteredProperties()).toHaveLength(4);
      expect(el.querySelector('[data-testid="radius-basis-hint"]')?.textContent).toContain('địa danh gần nhất');
    });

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
      expect(el.querySelector('[data-testid="map-missing-coords-note"]')?.textContent).toContain(
        '1 cơ sở hiển thị vị trí khu vực ước tính'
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
      expect(typeLabels).toEqual(['Kháchsạn(Hotel)1', 'Resortnghỉdưỡng1']);
      expect(el.textContent).not.toContain('(Tenant)');
      expect(comp.getPropertyAddress(comp.properties()[0])).toBe(
        '21/4 Trung Street, Phường Vĩnh Phú, TP. Thuận An, Tỉnh Bình Dương'
      );
    });

    it('collapses AI smart search into a disclosure and surfaces the landmark anchor when strict radius runs without GPS', () => {
      mockBookingService.getProperties.mockReturnValue(of(landmarkProps));
      queryParamsSubject.next({ maxDistanceMeters: '1000' });
      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const disclosure = el.querySelector<HTMLDetailsElement>('[data-testid="ai-search-disclosure"]');
      expect(disclosure).not.toBeNull();
      expect(disclosure?.open).toBe(false);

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
      expect(typeLabels).toEqual(['Khách sạn (Hotel)', 'Resort nghỉ dưỡng']);

      const allBrandsLabel = el.querySelector('label[for="tenant-brand-all"]')?.textContent?.replace(/\s+/g, ' ').trim();
      expect(allBrandsLabel).toBe('Tất cả chuỗi');
    });

    it('enforces 44px touch targets, valid label-for associations, and eager loading on top 4 property thumbnails', () => {
      const fiveProps: PublicPropertyDto[] = Array.from({ length: 5 }, (_, idx) => ({
        ...sampleProperties[0],
        propertyId: `prop-${idx + 1}`,
        slug: `prop-${idx + 1}`,
        name: `Property ${idx + 1}`,
        isExpandedNearbySuggestion: false,
      }));
      mockBookingService.getProperties.mockReturnValue(of(fiveProps));

      const fixture = TestBed.createComponent(ExploreSearchPageComponent);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const aiSummary = el.querySelector('[data-testid="ai-search-disclosure"] > summary');
      expect(aiSummary?.className).toContain('min-h-11');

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
      expect(cardImages.length).toBe(5);
      expect(cardImages.slice(0, 4).map((img) => img.getAttribute('loading'))).toEqual([
        'eager',
        'eager',
        'eager',
        'eager',
      ]);
      expect(cardImages[4].getAttribute('loading')).toBe('lazy');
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

      sidebarRadiusButton(el, '< 1 km').click();
      fixture.detectChanges();
      expect(el.querySelector('[data-testid="mobile-filters-count-badge"]')?.textContent?.trim()).toBe('1');

      backdrop?.click();
      fixture.detectChanges();
      expect(comp.mobileFiltersOpen()).toBe(false);

      const chips = comp.smartFilterChips();
      expect(chips.length).toBeLessThanOrEqual(4);
      expect(chips.some((c) => c.category === 'rentalType')).toBe(false);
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
  });
});
