import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost'
  });
  const win = dom.window;
  (globalThis as any).window = win;
  (globalThis as any).document = win.document;
  (globalThis as any).HTMLElement = win.HTMLElement;
  (globalThis as any).customElements = win.customElements;
  (globalThis as any).Node = win.Node;
  (globalThis as any).MutationObserver = win.MutationObserver;
}

import '@angular/compiler';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { BookingPageComponent } from './booking.page';
import { PopularDestinationsComponent } from './components/popular-destinations/popular-destinations.component';
import { VIETNAM_34_PROVINCES } from '../../core/data/vietnam-provinces.data';
import { BookingHoldPage } from './booking-hold.page';
import { BookingStatusPage } from './booking-status.page';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { AlertService } from '../../core/services/alert.service';
import { QuoteDto } from '../../core/models/reservation.model';
import {
  PublicPropertyDto,
  PublicRoomTypeAvailabilityDto,
  GuestHoldDto,
  GuestBookingDetailDto
} from '../../core/models/public-booking.model';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

describe('Public Booking Pages Suite — Angular 22 Signals Architecture', () => {
  let mockBookingService: any;
  let mockAlertService: any;
  let mockRouter: any;

  const sampleProperties: PublicPropertyDto[] = [
    {
      propertyId: 'prop-dalat-1',
      tenantId: 'tenant-pine-1',
      name: 'Đà Lạt Pine Resort',
      slug: 'da-lat-pine-resort',
      code: 'DLP01',
      propertyType: 'Resort',
      allowedRentalTypes: ['Daily', 'Hourly', 'Overnight'],
      tenantBrandName: 'Pine Group',
      provinceName: 'Lâm Đồng',
      districtName: 'TP. Đà Lạt',
      wardName: 'Phường 10',
      addressLine: '12 Hoàng Hoa Thám',
      starRating: 4,
      reviewCount: 120,
      ratingAverage: 4.8,
      thumbnailUrl: '/images/dalat-pine-resort.png',
      galleryUrls: ['/images/dalat-pine-resort.png'],
      hourlyPriceFrom: 200000,
      overnightPriceFrom: 650000,
      dailyPriceFrom: 950000,
      availableRoomTypes: [
        {
          roomTypeId: 'rt-pine-deluxe',
          code: 'PINE-DLX',
          name: 'Deluxe Double Pine View',
          bedConfiguration: '1 Giường đôi King',
          areaSqm: 32,
          maxGuests: 2,
          hourlyRate: 200000,
          overnightRate: 650000,
          dailyRate: 950000,
          availableRoomsCount: 4,
          availableRooms: 4,
          calculatedQuoteTotal: 950000,
          amenities: ['Wifi', 'AC'],
          images: ['/images/deluxe-double-pine.png']
        }
      ]
    },
    {
      propertyId: 'prop-saigon-2',
      tenantId: 'tenant-riverside-2',
      name: 'Sài Gòn Riverside Tower',
      slug: 'sai-gon-riverside-tower',
      code: 'SGR02',
      propertyType: 'Hotel',
      allowedRentalTypes: ['Daily', 'Hourly', 'Overnight'],
      tenantBrandName: 'Riverside Collection',
      provinceName: 'TP. Hồ Chí Minh',
      districtName: 'Quận 1',
      wardName: 'Bến Nghé',
      addressLine: '18 Tôn Đức Thắng',
      starRating: 5,
      reviewCount: 350,
      ratingAverage: 4.9,
      thumbnailUrl: '/images/saigon-riverside-tower.png',
      galleryUrls: ['/images/saigon-riverside-tower.png'],
      hourlyPriceFrom: 350000,
      overnightPriceFrom: 1100000,
      dailyPriceFrom: 1600000,
      availableRoomTypes: [
        {
          roomTypeId: 'rt-river-suite',
          code: 'SGR-STE',
          name: 'Executive Suite River View',
          bedConfiguration: '1 Giường King',
          areaSqm: 48,
          maxGuests: 2,
          hourlyRate: 350000,
          overnightRate: 1100000,
          dailyRate: 1600000,
          availableRoomsCount: 2,
          availableRooms: 2,
          calculatedQuoteTotal: 1600000,
          amenities: ['Wifi', 'Bathtub'],
          images: ['/images/executive-suite-river.png']
        }
      ]
    }
  ] as unknown as PublicPropertyDto[];

  const sampleHold: GuestHoldDto = {
    reservationId: 'res-hold-001',
    holdToken: 'tok-hold-abc-123',
    lookupToken: 'tok-hold-abc-123',
    propertyName: 'Đà Lạt Pine Resort',
    roomTypeName: 'Deluxe Double Pine View',
    checkInTime: '2026-10-18T14:00:00Z',
    checkOutTime: '2026-10-20T12:00:00Z',
    totalEstimatedAmount: 1900000,
    depositAmount: 500000,
    expiresAtUtc: new Date(Date.now() + 600000).toISOString(),
    remainingSeconds: 600
  } as unknown as GuestHoldDto;

  const sampleBookingDetail: GuestBookingDetailDto = {
    reservationId: 'res-hold-001',
    confirmationCode: 'BOOK-98765',
    lookupToken: 'tok-hold-abc-123',
    status: 'Confirmed',
    guestName: 'Nguyễn Văn Khách',
    guestPhone: '0909123456',
    guestEmail: 'guest@example.vn',
    propertyName: 'Đà Lạt Pine Resort',
    propertyAddress: '12 Hoàng Hoa Thám, Đà Lạt',
    propertyPhone: '02633 123 456',
    roomTypeName: 'Deluxe Double Pine View',
    assignedRoomNumber: '102',
    rentalType: 'Daily',
    checkInTime: '2026-10-18T14:00:00Z',
    checkOutTime: '2026-10-20T12:00:00Z',
    totalAmount: 1900000,
    paidAmount: 1900000,
    depositPaid: 500000,
    remainingBalance: 0,
    createdAt: '2026-10-17T10:00:00Z'
  } as unknown as GuestBookingDetailDto;

  beforeEach(() => {
    mockBookingService = {
      getProperties: vi.fn().mockReturnValue(of(sampleProperties)),
      getPropertyBySlug: vi.fn().mockReturnValue(of(sampleProperties[0])),
      getAvailability: vi.fn().mockReturnValue(of([])),
      getDestinationSuggestions: vi.fn().mockReturnValue(of([])),
      createHold: vi.fn().mockReturnValue(of(sampleHold)),
      getBookingByToken: vi.fn().mockReturnValue(of(sampleBookingDetail)),
      confirmBooking: vi.fn().mockReturnValue(of(sampleBookingDetail)),
      cancelHold: vi.fn().mockReturnValue(of({ success: true }))
    };

    mockAlertService = {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
      warning: vi.fn(),
      toastSuccess: vi.fn(),
      toastError: vi.fn()
    };

    mockRouter = {
      navigate: vi.fn()
    };
  });

  // =========================================================================
  // 1. BOOKING DISCOVERY & CATALOG PAGE
  // =========================================================================
  describe('1. BookingPageComponent — Multi-Property Discovery', () => {
    let fixture: ComponentFixture<BookingPageComponent>;
    let component: BookingPageComponent;

    beforeEach(async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [BookingPageComponent],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: Router, useValue: mockRouter },
          {
            provide: ActivatedRoute,
            useValue: {
              snapshot: { queryParams: {}, queryParamMap: { get: () => null } }
            }
          }
        ]
      }).compileComponents();

      fixture = TestBed.createComponent(BookingPageComponent);
      component = fixture.componentInstance;
    });

    it('should initialize and load properties into reactive signals', () => {
      component.ngOnInit();
      expect(mockBookingService.getProperties).toHaveBeenCalled();
      expect(component.properties().length).toBe(2);
      expect(component.filteredProperties().length).toBe(2);
    });

    it('restores sidebar facets from the search URL', () => {
      TestBed.inject(ActivatedRoute).snapshot.queryParams = {
        selectedTenantId: 'tenant-pine-1', maxDistanceMeters: '1000',
        minPrice: '200000', maxPrice: '500000', sortBy: 'price_desc',
      };
      component.ngOnInit();
      expect(component.selectedTenantId()).toBe('tenant-pine-1');
      expect(component.maxDistanceMeters()).toBe(1000);
      expect(component.minPrice()).toBe(200000);
      expect(component.maxPrice()).toBe(500000);
      expect(component.selectedPriceRangeKey()).toBe('200_500');
      expect(component.sortBy()).toBe('price_desc');
    });

    it('serializes sidebar changes and clears them on reset', () => {
      component.ngOnInit();
      component.selectTenantBrand('tenant-pine-1');
      component.setMaxDistance(1000);
      component.applyPriceRange('200_500', 200000, 500000);
      component.onSortChange('price_desc');
      expect(mockRouter.navigate).toHaveBeenLastCalledWith([], expect.objectContaining({
        queryParams: expect.objectContaining({ selectedTenantId: 'tenant-pine-1',
          maxDistanceMeters: 1000, minPrice: 200000, maxPrice: 500000, sortBy: 'price_desc' }),
      }));
      component.resetSidebarFilters();
      expect(mockRouter.navigate).toHaveBeenLastCalledWith([], expect.objectContaining({
        queryParams: expect.objectContaining({ selectedTenantId: null,
          maxDistanceMeters: null, minPrice: null, maxPrice: null, sortBy: 'recommended' }),
      }));
    });

    it('resets facets on Back and rejects invalid numeric URL values', () => {
      const params = new BehaviorSubject<Record<string, string>>({
        maxDistanceMeters: '1000', minPrice: '200000', maxPrice: '500000', sortBy: 'price_desc',
      });
      Object.defineProperty(TestBed.inject(ActivatedRoute), 'queryParams', { value: params });
      component.ngOnInit();
      params.next({ maxDistanceMeters: '-1', minPrice: 'NaN', maxPrice: 'Infinity', sortBy: 'unknown' });
      expect(component.maxDistanceMeters()).toBeNull();
      expect(component.minPrice()).toBeNull();
      expect(component.maxPrice()).toBeNull();
      expect(component.sortBy()).toBe('recommended');
      params.next({});
      expect(component.selectedTenantId()).toBeNull();
      expect(component.selectedPriceRangeKey()).toBe('all');
    });

    it('ignores pending results after an invalid stay URL', () => {
      const pending = new Subject<PublicPropertyDto[]>();
      mockBookingService.getProperties.mockReturnValue(pending);
      const params = new BehaviorSubject<Record<string, string>>({});
      Object.defineProperty(TestBed.inject(ActivatedRoute), 'queryParams', { value: params });
      component.ngOnInit();
      params.next({ checkInDate: 'not-a-date' });
      pending.next(sampleProperties);
      expect(component.properties()).toEqual([]);
      expect(component.loadError()).toBe(true);
      expect(component.isLoading()).toBe(false);
    });

    it('keeps empty results empty instead of inserting demo properties', () => {
      mockBookingService.getProperties.mockReturnValue(of([]));
      component.ngOnInit();
      expect(component.properties()).toEqual([]);
      expect(component.smartFilterChips()).toEqual([]);
      expect(component.loadError()).toBe(false);
    });

    it('does not fabricate property identity, photos, prices or room metadata', () => {
      mockBookingService.getProperties.mockReturnValue(of([{
        propertyId: 'minimal', name: 'Minimal', slug: 'minimal', propertyType: 'Hotel',
        allowedRentalTypes: ['Daily'], availableRoomTypes: [{ roomTypeId: 'room', name: 'Room' }],
      }]));
      component.ngOnInit();
      const property = component.properties()[0];
      expect(property.tenantId).toBe('');
      expect(property.tenantBrandName).toBe('');
      expect(property.addressLine).toBe('');
      expect(property.provinceName).toBe('');
      expect(property.thumbnailUrl).toBeDefined();
      expect(property.galleryUrls).toBeDefined();
      expect(property.startingPriceForSelectedMode).toBe(0);
      expect(property.allowedRentalTypes).toEqual(['Daily']);
      expect(component.tenantBrandFacets()).toEqual([]);
      const room = property.availableRoomTypes[0];
      expect(room.images).toEqual([]);
      expect(room.amenities).toEqual([]);
      expect(room.availableRoomsCount).toBe(0);
      expect(room.areaSqm).toBeUndefined();
      expect(component.getRoomDisplayPrice(room)).toBe(0);
      component.applyPriceRange('under_200', 0, 200000);
      expect(component.filteredProperties()).toEqual([]);
      component.resetSidebarFilters();
      component.setMaxDistance(1000);
      expect(component.filteredProperties()).toEqual([]);
    });

    it('preserves published mode prices and does not open an empty gallery', () => {
      component.ngOnInit();
      expect(component.properties()[0].startingPriceForSelectedMode).toBe(950000);
      component.openPhotoGallery({ ...component.properties()[0], thumbnailUrl: '', galleryUrls: [] });
      expect(component.isGalleryOpen()).toBe(false);
    });

    it('does not assume rental support or a landmark distance when unpublished', () => {
      mockBookingService.getProperties.mockReturnValue(of([{
        propertyId: 'minimal', name: 'Minimal', slug: 'minimal',
        nearbyLandmarks: [{ landmarkId: 'lm', name: 'Landmark' }],
      }]));
      component.ngOnInit();
      expect(component.properties()[0].allowedRentalTypes).toEqual([]);
      expect(component.properties()[0].nearbyLandmarks).toEqual([]);
      expect(component.filteredProperties()).toEqual([]);
    });

    it('exposes a retryable error without inserting demo properties', () => {
      mockBookingService.getProperties.mockReturnValue(throwError(() => new Error('Unavailable')));
      component.ngOnInit();
      expect(component.properties()).toEqual([]);
      expect(component.loadError()).toBe(true);
      mockBookingService.getProperties.mockReturnValue(of(sampleProperties));
      component.retryProperties();
      expect(component.loadError()).toBe(false);
      expect(component.properties().length).toBe(2);
    });

    it('does not invent review counts, stars or room types when missing', () => {
      mockBookingService.getProperties.mockReturnValue(of([{
        ...sampleProperties[0], reviewCount: undefined, ratingAverage: undefined,
        starRating: undefined, availableRoomTypes: [],
      }]));
      component.ngOnInit();
      const property = component.properties()[0];
      expect(property.reviewCount).toBe(0);
      expect(property.ratingAverage).toBe(0);
      expect(property.starRating).toBe(0);
      expect(property.availableRoomTypes).toEqual([]);
    });

    it('hides 0-count property-type tabs and dedupes repeated ward/province in addresses', () => {
      component.ngOnInit();
      fixture.detectChanges();
      const visibleKeys = component.visiblePropertyTypeTabs().map(t => t.key);
      expect(visibleKeys).toContain('ALL');
      expect(visibleKeys.every(k => k === 'ALL' || component.getPropertyTypeTabCount(component.propertyTypeTabs.find(t => t.key === k)!) > 0)).toBe(true);
      expect(visibleKeys).not.toContain('Hostel');

      expect(component.getPropertyAddress({
        ...sampleProperties[0],
        addressLine: '21/4 Trung Street, Phường Vĩnh Phú, Tỉnh Bình Dương',
        wardName: 'Phường Vĩnh Phú',
        provinceName: 'Bình Dương',
      })).toBe('21/4 Trung Street, Phường Vĩnh Phú, Tỉnh Bình Dương');
    });

    it('should filter properties when tenant brand facet is selected', () => {
      component.ngOnInit();
      component.selectTenantBrand('tenant-pine-1');
      expect(component.selectedTenantId()).toBe('tenant-pine-1');
      expect(component.filteredProperties().length).toBe(1);
      expect(component.filteredProperties()[0].name).toBe('Đà Lạt Pine Resort');

      // Clear filter
      component.selectTenantBrand(null);
      expect(component.selectedTenantId()).toBeNull();
      expect(component.filteredProperties().length).toBe(2);
    });

    it('should open and close room detail modal', () => {
      component.ngOnInit();
      const prop = sampleProperties[0];
      const room = prop.availableRoomTypes[0];

      component.openRoomDetailModal(prop, room);
      expect(component.isRoomDetailOpen()).toBe(true);
      expect(component.selectedRoomDetail()).toEqual(room);
      expect(component.selectedRoomPropertyName()).toBe(prop.name);

      component.closeRoomDetailModal();
      expect(component.isRoomDetailOpen()).toBe(false);
    });

    it('should open and close photo gallery modal', () => {
      component.ngOnInit();
      const prop = sampleProperties[0];
      component.openPhotoGallery(prop);

      expect(component.isGalleryOpen()).toBe(true);
      expect(component.selectedGalleryTitle()).toBe(prop.name);
      expect(component.selectedGalleryPhotos().length).toBeGreaterThan(0);

      component.closePhotoGallery();
      expect(component.isGalleryOpen()).toBe(false);
    });

    it('should create hold and navigate to booking hold page', () => {
      component.ngOnInit();
      const prop = sampleProperties[0];
      const room = prop.availableRoomTypes[0];

      component.createHoldAndProceed(prop, room);
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ['/booking/hold'],
        expect.objectContaining({
          queryParams: expect.objectContaining({
            propertySlug: prop.slug,
            propertyId: prop.propertyId,
            roomTypeId: room.roomTypeId
          })
        })
      );
    });

    it('updates searchFilter and reloads properties locally on onFilterDraftChange without navigating away', () => {
      component.ngOnInit();
      component.maxDistanceMeters.set(1000);
      component.minPrice.set(300000);
      component.maxPrice.set(900000);
      component.sortBy.set('price_asc');
      mockBookingService.getProperties.mockClear();
      mockRouter.navigate.mockClear();

      component.onFilterDraftChange({
        ...component.searchFilter(),
        rentalType: 'Hourly',
        propertyTypes: ['Motel'],
      });

      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(mockBookingService.getProperties).toHaveBeenCalledWith(
        expect.objectContaining({ rentalType: 1, propertyTypes: ['Motel'] })
      );
      expect(component.searchFilter().rentalType).toBe('Hourly');
      expect(component.searchFilter().maxDistanceMeters).toBe(1000);
      expect(component.searchFilter().minPrice).toBe(300000);
      expect(component.searchFilter().maxPrice).toBe(900000);
      expect(component.searchFilter().sortBy).toBe('price_asc');
    });

    it('trims promoCode and navigates to /booking/explore with search context on onApplyPromoCode', () => {
      component.ngOnInit();
      mockRouter.navigate.mockClear();

      component.onApplyPromoCode('   ');
      expect(mockRouter.navigate).not.toHaveBeenCalled();

      component.onApplyPromoCode('  SUMMER20  ');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ['/booking/explore'],
        expect.objectContaining({
          queryParams: expect.objectContaining({
            promoCode: 'SUMMER20',
            rentalType: 'Daily',
          }),
        })
      );
    });

    it('sets sortBy to distance_asc when onFilterBarChange includes GPS coordinates and preserves expanded nearby suggestions under maxDistance', () => {
      component.ngOnInit();
      component.sortBy.set('recommended');
      component.maxDistanceMeters.set(1000);
      mockRouter.navigate.mockClear();

      component.onFilterBarChange({
        ...component.searchFilter(),
        userLatitude: 10.7725,
        userLongitude: 106.698,
        sortBy: 'recommended',
      });

      expect(component.sortBy()).toBe('distance_asc');
      expect(component.searchFilter().sortBy).toBe('distance_asc');
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({
          queryParams: expect.objectContaining({
            userLatitude: 10.7725,
            userLongitude: 106.698,
            sortBy: 'distance_asc',
          }),
        })
      );

      component.properties.set([
        {
          ...sampleProperties[0],
          propertyId: 'prop-expanded',
          distanceMeters: 2500,
          isExpandedNearbySuggestion: true,
        },
      ]);
      expect(component.filteredProperties().map((p) => p.propertyId)).toEqual(['prop-expanded']);
    });

    it('preserves distance_asc across sidebar filter updates when GPS coordinates are active and keeps isExpandedNearbySuggestion after direct matches', () => {
      // Arrange
      TestBed.inject(ActivatedRoute).snapshot.queryParams = {
        userLatitude: '10.7725',
        userLongitude: '106.698',
        sortBy: 'distance_asc',
        maxDistanceMeters: '1000',
      };
      component.ngOnInit();
      mockRouter.navigate.mockClear();

      // Act: update distance & price filters while GPS coordinates remain active
      component.setMaxDistance(1500);
      component.applyPriceRange('200_500', 200000, 500000);

      // Assert: distance_asc preserved in signals and URL navigation
      expect(component.sortBy()).toBe('distance_asc');
      expect(component.searchFilter().sortBy).toBe('distance_asc');
      expect(mockRouter.navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({
          queryParams: expect.objectContaining({
            userLatitude: 10.7725,
            userLongitude: 106.698,
            maxDistanceMeters: 1500,
            minPrice: 200000,
            maxPrice: 500000,
            sortBy: 'distance_asc',
          }),
        })
      );

      // Arrange mixed direct + out-of-radius + expanded nearby properties
      component.minPrice.set(null);
      component.maxPrice.set(null);
      component.maxDistanceMeters.set(1000);
      component.properties.set([
        {
          ...sampleProperties[0],
          propertyId: 'prop-expanded-far',
          distanceMeters: 4200,
          isExpandedNearbySuggestion: true,
        },
        {
          ...sampleProperties[0],
          propertyId: 'prop-direct-far',
          distanceMeters: 2500,
          isExpandedNearbySuggestion: false,
        },
        {
          ...sampleProperties[0],
          propertyId: 'prop-direct-near',
          distanceMeters: 600,
          isExpandedNearbySuggestion: false,
        },
      ]);

      // Assert: out-of-radius non-expanded property filtered out; expanded nearby kept and placed after direct matches
      expect(component.filteredProperties().map((p) => p.propertyId)).toEqual([
        'prop-direct-near',
        'prop-expanded-far',
      ]);
      expect(component.filteredProperties()[1].isExpandedNearbySuggestion).toBe(true);
    });

    it('removes partner CTA banner/button, uses 4 hero tags without skipped h3, and renders retry UI on loadError', () => {
      mockBookingService.getProperties.mockReturnValue(throwError(() => new Error('Network error')));
      component.ngOnInit();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('app-hotelier-cta-banner')).toBeNull();
      expect(el.textContent).not.toContain('Đăng ký đối tác lưu trú mới');
      expect(el.querySelectorAll('[data-testid="home-property-type-tab"]').length).toBe(0);

      const errorBox = el.querySelector('[data-testid="booking-load-error"]');
      expect(errorBox).not.toBeNull();
      const retryBtn = errorBox?.querySelector('button') as HTMLButtonElement | null;
      expect(retryBtn).not.toBeNull();
      expect(retryBtn?.textContent).toContain('Thử lại');

      mockBookingService.getProperties.mockReturnValue(of(sampleProperties));
      retryBtn?.click();
      fixture.detectChanges();

      expect(component.loadError()).toBe(false);
      expect(el.querySelector('[data-testid="booking-load-error"]')).toBeNull();
      // Hero showcase property name should use <p> rather than <h3> so headings stay h1 -> h2 -> h3
      const heroSection = el.querySelector('section');
      expect(heroSection?.querySelectorAll('h3').length).toBe(0);
    });
  });

  describe('1b. PopularDestinationsComponent & VIETNAM_34_PROVINCES', () => {
    let fixture: ComponentFixture<PopularDestinationsComponent>;
    let component: PopularDestinationsComponent;

    beforeEach(async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [PopularDestinationsComponent],
      }).compileComponents();

      fixture = TestBed.createComponent(PopularDestinationsComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('sums north + central + highlands + south accurately to 34 provinces with valid local images', () => {
      expect(VIETNAM_34_PROVINCES.length).toBe(34);
      expect(
        component.northCount() +
        component.centralCount() +
        component.highlandsCount() +
        component.southCount()
      ).toBe(34);
      expect(VIETNAM_34_PROVINCES.every((p) => /^\/images\/.+\.png$/.test(p.imageUrl))).toBe(true);
    });

    it('renders accessible search label and swaps broken image src once without hiding the img', () => {
      const el = fixture.nativeElement as HTMLElement;
      const input = el.querySelector('#popular-destinations-search') as HTMLInputElement | null;
      const label = el.querySelector('label[for="popular-destinations-search"]');
      expect(input).not.toBeNull();
      expect(input?.getAttribute('name')).toBe('destinationSearch');
      expect(label?.textContent?.trim()).toBe('Tìm kiếm địa danh');

      const img = document.createElement('img');
      img.setAttribute('src', '/images/missing-destination.png');
      component.onDestinationImageError({ target: img } as unknown as Event);
      expect(img.getAttribute('src')).toBe('/images/hanoi-old-quarter-hotel.png');
      expect(img.style.display).not.toBe('none');
      expect(img.dataset['fallbackApplied']).toBe('true');
    });
  });

  // =========================================================================
  // 2. BOOKING HOLD PAGE (10-MINUTE SOFT-HOLD & VOUCHER)
  // =========================================================================
  describe('2. BookingHoldPage — Guest Hold & Voucher', () => {
    let fixture: ComponentFixture<BookingHoldPage>;
    let component: BookingHoldPage;

    beforeEach(async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [BookingHoldPage],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: Router, useValue: mockRouter },
          {
            provide: ActivatedRoute,
            useValue: {
              snapshot: {
                queryParams: {
                  propertySlug: 'da-lat-pine-resort',
                  roomTypeId: 'rt-pine-deluxe',
                  rentalType: 'Daily',
                  checkInDate: '2099-10-20',
                  checkOutDate: '2099-10-22',
                  guests: 4
                },
                paramMap: { get: () => 'tok-hold-abc-123' }
              }
            }
          }
        ]
      }).compileComponents();

      fixture = TestBed.createComponent(BookingHoldPage);
      component = fixture.componentInstance;
    });

    it('should load booking hold detail by route param token', () => {
      component.ngOnInit();
      expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-hold-abc-123');
      expect(component.booking()).toEqual(sampleBookingDetail);
    });

    it('should format countdown timer correctly', () => {
      expect(component.formatCountdown(125)).toBe('02:05');
      expect(component.formatCountdown(600)).toBe('10:00');
    });

    it('should validate customer fields before confirmation', () => {
      component.guestName = '';
      component.guestPhone = '';
      component.confirmBooking();

      expect(mockAlertService.error).not.toHaveBeenCalled();
      expect(component.toast()).toBeNull();
      expect(mockBookingService.createHold).not.toHaveBeenCalled();
      expect(component.fieldError('name')).toBe('Vui lòng nhập họ và tên.');
      expect(component.fieldError('phone')).toBe('Vui lòng nhập số điện thoại.');
    });

    function prepareQuote(): void {
      component.property.set({ ...sampleProperties[0], allowedRentalTypes: ['Daily'], checkInTime: '14:00', checkOutTime: '12:00' });
      component.quote.set({ totalAmount: 1900000, expiresAtUtc: '2099-10-19T00:00:00Z' } as QuoteDto);
      component.guestName = 'Nguyễn Văn Khách';
      component.guestPhone = '0909123456';
      component.guestEmail = 'guest@example.vn';
      component.verifiedFirebaseIdToken.set('mock-firebase-token');
    }

    it('creates a real hold using the chosen dates, guests and Daily enum', () => {
      prepareQuote();
      component.guestName = 'Nguyễn Văn Khách';
      component.guestPhone = '0909123456';
      component.guestEmail = 'guest@example.vn';
      component.confirmBooking();

      expect(mockBookingService.createHold).toHaveBeenCalled();
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ['/booking/hold', 'tok-hold-abc-123'],
        { queryParams: { paymentMethod: 'VietQR' } }
      );
      expect(mockBookingService.createHold.mock.calls[0][0]).toMatchObject({ rentalType: 3, numberOfGuests: 4,
        startAtUtc: '2099-10-20T07:00:00.000Z', endAtUtc: '2099-10-22T05:00:00.000Z', expectedTotalAmount: 1900000 });
    });

    it('keeps failed requests on the form and reuses the idempotency key', () => {
      prepareQuote();
      mockBookingService.createHold.mockReturnValue(throwError(() => new Error('Network')));
      component.confirmBooking();
      const key = mockBookingService.createHold.mock.calls[0][0].idempotencyKey;
      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(component.error()).not.toBe('');
      expect(component.isSubmitting()).toBe(false);
      component.confirmBooking();
      expect(mockBookingService.createHold.mock.calls[1][0].idempotencyKey).toBe(key);
    });

    it('rejects an expired quote without sending or navigating', () => {
      prepareQuote();
      component.quote.set({ totalAmount: 1900000, expiresAtUtc: '2000-01-01T00:00:00Z' } as QuoteDto);
      component.confirmBooking();
      expect(mockBookingService.createHold).not.toHaveBeenCalled();
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });
  });

  // =========================================================================
  // 3. BOOKING STATUS PAGE
  // =========================================================================
  describe('3. BookingStatusPage — Reservation Confirmation & Lookup', () => {
    let fixture: ComponentFixture<BookingStatusPage>;
    let component: BookingStatusPage;

    beforeEach(async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [BookingStatusPage],
        providers: [
          { provide: PublicBookingService, useValue: mockBookingService },
          { provide: AlertService, useValue: mockAlertService },
          { provide: Router, useValue: mockRouter },
          {
            provide: ActivatedRoute,
            useValue: {
              paramMap: of({ get: () => 'tok-hold-abc-123' }),
              snapshot: { paramMap: { get: () => 'tok-hold-abc-123' } }
            }
          }
        ]
      }).compileComponents();

      fixture = TestBed.createComponent(BookingStatusPage);
      component = fixture.componentInstance;
    });

    it('should load reservation details by token on init', () => {
      component.ngOnInit();
      expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-hold-abc-123');
      expect(component.booking()).toEqual(sampleBookingDetail);
    });

    it('should allow search by new token input', () => {
      component.searchToken = 'tok-new-search-999';
      component.onSearch();

      expect(mockBookingService.getBookingByToken).toHaveBeenCalledWith('tok-new-search-999');
    });
  });
});
