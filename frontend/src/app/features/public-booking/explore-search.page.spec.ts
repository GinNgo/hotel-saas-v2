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
});
