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
import { CuratedBentoGridComponent } from './components/curated-bento-grid/curated-bento-grid.component';
import { FlashDealsBannerComponent } from './components/flash-deals-banner/flash-deals-banner.component';
import { TrustPillarsComponent } from './components/trust-pillars/trust-pillars.component';
import { BookingDatePickerComponent } from '../../shared/components/booking-date-picker/booking-date-picker.component';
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

    it('omits a one-brand filter when it would return the same stays as All', () => {
      mockBookingService.getProperties.mockReturnValue(of(Array.from({ length: 6 }, (_, index) => ({
        ...sampleProperties[0], propertyId: 'stay-' + index, slug: 'stay-' + index,
      }))));
      fixture.detectChanges();
      expect(component.displayedProperties()).toHaveLength(6);
      expect(component.visibleBrandFacets()).toHaveLength(1);
      expect(fixture.nativeElement.querySelector('[data-testid="home-brand-chip-strip"]')).toBeNull();
    });

    it('keeps search and filtered navigation available with a two-stay phone preview', () => {
      const compact = vi.spyOn(component, 'compactHome').mockReturnValue(true);
      mockBookingService.getProperties.mockReturnValue(of(Array.from({ length: 6 }, (_, index) => ({
        ...sampleProperties[index < 4 ? 0 : 1], propertyId: 'stay-' + index, slug: 'stay-' + index,
      }))));
      fixture.detectChanges();
      const home = fixture.nativeElement as HTMLElement;
      const featured = home.querySelector('#featuredAccommodationsSection')!;
      expect(component.displayedProperties()).toHaveLength(6);
      expect(featured.querySelectorAll('article')).toHaveLength(2);
      expect(featured.querySelector('article')?.textContent).not.toContain('Pine Group');
      expect(home.querySelector('app-booking-filter-bar')?.closest('details')).toBeNull();
      expect(home.querySelectorAll('.home-discovery details:not([open]) > summary')).toHaveLength(3);
      const summary = home.querySelector<HTMLDetailsElement>('app-trust-pillars')!.closest('details')!;
      summary.querySelector('summary')!.click();
      fixture.detectChanges();
      expect(summary.open).toBe(true);
      expect(summary.textContent).toContain('15 phút');
      featured.querySelectorAll<HTMLButtonElement>('[data-testid="home-brand-chip-strip"] button')[1].click();
      fixture.detectChanges();
      expect(component.detailQueryParams()['selectedTenantId']).toBe(sampleProperties[0].tenantId);
      expect(featured.querySelectorAll('article')).toHaveLength(2);
      compact.mockRestore();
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

    it('serializes sidebar changes and resets them in place without navigating away', () => {
      component.ngOnInit();
      component.selectTenantBrand('tenant-pine-1');
      component.setMaxDistance(1000);
      component.applyPriceRange('200_500', 200000, 500000);
      component.onSortChange('price_desc');
      expect(mockRouter.navigate).toHaveBeenLastCalledWith([], expect.objectContaining({
        queryParams: expect.objectContaining({ selectedTenantId: 'tenant-pine-1',
          maxDistanceMeters: 1000, minPrice: 200000, maxPrice: 500000, sortBy: 'price_desc' }),
      }));

      mockRouter.url = '/booking?selectedTenantId=tenant-pine-1';
      mockRouter.navigate.mockClear();
      mockBookingService.getProperties.mockClear();

      component.resetSidebarFilters();

      expect(mockRouter.navigate).not.toHaveBeenCalled();
      expect(mockBookingService.getProperties).toHaveBeenCalledTimes(1);
      expect(component.selectedTenantId()).toBeNull();
      expect(component.selectedPropertyType()).toBe('ALL');
      expect(component.maxDistanceMeters()).toBeNull();
      expect(component.minPrice()).toBeNull();
      expect(component.maxPrice()).toBeNull();
      expect(component.sortBy()).toBe('recommended');
      expect(component.searchFilter().propertyTypes).toEqual([]);
      expect(component.searchFilter().tenantSlug).toBeNull();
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

    it('dedupes repeated ward/province in addresses and removes dead property-type tab signals', () => {
      component.ngOnInit();
      fixture.detectChanges();
      expect((component as unknown as Record<string, unknown>)['propertyTypeTabs']).toBeUndefined();
      expect((component as unknown as Record<string, unknown>)['visiblePropertyTypeTabs']).toBeUndefined();

      expect(component.getPropertyAddress({
        ...sampleProperties[0],
        addressLine: '21/4 Trung Street, Phường Vĩnh Phú, Tỉnh Bình Dương',
        wardName: 'Phường Vĩnh Phú',
        provinceName: 'Bình Dương',
      })).toBe('21/4 Đường Trung, Phường Vĩnh Phú, TP. Hồ Chí Minh');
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

    it('keeps partner registration out of the stay showcase through load errors and retries', () => {
      mockBookingService.getProperties.mockReturnValue(throwError(() => new Error('Network error')));
      component.ngOnInit();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('app-hotelier-cta-banner')).toBeNull();
      expect(el.textContent).not.toContain('Đăng ký đối tác lưu trú mới');
      expect(el.querySelector('.stay-hero')?.textContent).not.toContain('Trở thành đối tác');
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
      expect(el.querySelector('.stay-hero')?.textContent).not.toContain('Trở thành đối tác');
      // Hero showcase property name should use <p> rather than <h3> so headings stay h1 -> h2 -> h3
      const heroSection = el.querySelector('section');
      expect(heroSection?.querySelectorAll('h3').length).toBe(0);
    });

    it('aligns Daily unit labels to / đêm, keeps a single bottom explore link, and omits 0-review card clutter', () => {
      mockBookingService.getProperties.mockReturnValue(of([
        { ...sampleProperties[0], reviewCount: 0, ratingAverage: 0 },
        sampleProperties[1],
      ]));
      component.ngOnInit();
      fixture.detectChanges();

      expect(component.getPriceUnitShort('Daily')).toBe('đêm');
      expect(component.getPriceUnitShort('Overnight')).toBe('đêm qua đêm');
      expect(component.getPriceUnitShort('Hourly')).toBe('giờ');

      const el = fixture.nativeElement as HTMLElement;
      const featuredSection = el.querySelector('#featuredAccommodationsSection')!;
      const exploreLinks = Array.from(featuredSection.querySelectorAll('a'))
        .filter(a => a.textContent?.includes('Xem tất cả trên bộ lọc & bản đồ'));
      expect(exploreLinks.length).toBe(1);

      const gridCardsText = Array.from(featuredSection.querySelectorAll('article'))
        .map(card => card.textContent ?? '')
        .join(' ');
      expect(gridCardsText).toContain('/ đêm');
      expect(gridCardsText).not.toContain('/ ngày');
      expect(gridCardsText).not.toContain('Chưa có đánh giá');
    });

    it('omits "Ảnh minh họa không gian" badges on Home and uses clean Vietnamese property-type labels', () => {
      mockBookingService.getProperties.mockReturnValue(of([
        sampleProperties[0],
        {
          ...sampleProperties[1],
          thumbnailUrl: 'https://cdn.luxestay.vn/uploads/real-hotel.jpg',
          galleryUrls: ['https://cdn.luxestay.vn/uploads/real-hotel.jpg'],
        },
      ]));
      component.ngOnInit();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('[data-testid="hero-photo-source-badge"]')).toBeNull();
      expect(el.querySelectorAll('[data-testid="property-photo-source-badge"]').length).toBe(0);

      // F16: Hero h1 renders roman Lora 700 without italic on "Di Sản Việt Nam"
      const h1Span = el.querySelector('h1 span');
      expect(h1Span?.textContent?.trim()).toBe('Di Sản Việt Nam');
      expect(h1Span?.className).not.toContain('italic');

      // F6: Card #0 uses bundled /images/*.webp illustration so "Xem ảnh" is hidden; Card #1 uses real custom upload so "Xem ảnh" is shown
      const articles = Array.from(el.querySelectorAll('#featuredAccommodationsSection article'));
      expect(articles[0]?.textContent).not.toContain('Xem ảnh');
      expect(articles[1]?.textContent).toContain('Xem ảnh');

      expect(component.getPropertyTypeLabel('Hotel')).toBe('Khách sạn');
      expect(component.getPropertyTypeLabel('Resort')).toBe('Resort nghỉ dưỡng');
      expect(component.getPropertyTypeLabel('Villa')).toBe('Biệt thự');
      expect(component.getPropertyTypeLabel('Apartment')).toBe('Căn hộ dịch vụ');
      expect(component.getPropertyTypeLabel('Motel')).toBe('Nhà nghỉ');
      expect(component.getPropertyTypeLabel('Hostel')).toBe('Hostel / Dorm');
      expect(component.getPropertyTypeLabel('BedAndBreakfast')).toBe('Nhà khách (B&B)');

      // F2: Hero section allows destination dropdown to extend below hero border without overflow-hidden clipping
      const heroSection = el.querySelector('section');
      expect(heroSection?.className).toContain('relative');
      expect(heroSection?.className).toContain('z-20');
      expect(heroSection?.className).not.toContain('overflow-hidden');

      // Keep the brand strip scrollbar hidden and the featured stay's name, link and stars together.
      const brandStrip = el.querySelector('[data-testid="home-brand-chip-strip"]');
      expect(brandStrip?.className).toContain('[scrollbar-width:none]');
      expect(brandStrip?.className).toContain('[&::-webkit-scrollbar]:hidden');
      const heroCaption = heroSection?.querySelector('.stay-caption');
      const link = heroCaption?.querySelector('.stay-link');
      expect(link?.textContent).toContain(component.featuredProperty()!.name);
      expect(link?.tagName).toBe('A');
      expect(link?.getAttribute('aria-label')).toContain(component.featuredProperty()!.name);
      expect(heroCaption?.querySelector('.stay-meta')).not.toBeNull();
      expect(heroCaption?.innerHTML).not.toContain('shadow-xl');
      expect(heroCaption?.textContent).toContain('Resort nghỉ dưỡng · 4★');
      expect(el.textContent).toContain('Resort nghỉ dưỡng · 4★');
      expect(component.destinationSuggestions().filter((s) => s.type === 'Province').length).toBe(34);

      expect(component.getRoomMetadata(sampleProperties[0].availableRoomTypes[0])).toContain('32 m²');
      expect(component.getRoomMetadata(sampleProperties[0].availableRoomTypes[0])).not.toContain('32m²');

      component.openPhotoGallery({
        ...sampleProperties[0],
        propertyType: 'Villa',
        propertyTypeName: undefined,
      });
      expect(component.selectedGalleryPhotos()[0].category).toBe('Biệt thự');
    });

    it('keeps featuredProperty included in Home 6-card grid, preserves propertyTypeName, shows up to 4 brand pills, keeps <= 2 thumbnail overlays, and renders hero skeleton while loading (F8, F10)', () => {
      const pendingProps = new Subject<PublicPropertyDto[]>();
      mockBookingService.getProperties.mockReturnValue(pendingProps);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const heroSkeleton = el.querySelector('[data-testid="hero-showcase-skeleton"]');
      expect(heroSkeleton).not.toBeNull();
      expect(heroSkeleton?.getAttribute('aria-live')).toBe('polite');
      expect(heroSkeleton?.getAttribute('aria-hidden')).toBeNull();
      expect(heroSkeleton?.textContent).toContain('Đang tải dữ liệu chỗ nghỉ...');
      expect(el.textContent).not.toContain('Hệ Thống Đặt Phòng Trực Tuyến');

      const eightProps = Array.from({ length: 8 }, (_, idx) => ({
        ...sampleProperties[idx % 2],
        propertyId: `prop-${idx + 1}`,
        tenantId: `tenant-${(idx % 5) + 1}`,
        tenantBrandName: `Brand ${(idx % 5) + 1}`,
        slug: `prop-${idx + 1}`,
        name: `Property ${idx + 1}`,
        propertyTypeName: idx % 2 === 0 ? 'Resort nghỉ dưỡng' : 'Khách sạn',
        galleryUrls: idx === 0
          ? ['/images/dalat-pine-resort.webp', '/images/riverside-garden-retreat.webp']
          : sampleProperties[idx % 2].galleryUrls,
        starRating: 5,
      }));
      pendingProps.next(eightProps);
      pendingProps.complete();
      fixture.detectChanges();

      const featuredSection = el.querySelector('#featuredAccommodationsSection')!;
      expect(featuredSection.className).toContain('scroll-mt-20');
      expect(el.querySelector('[data-testid="hero-showcase-skeleton"]')).toBeNull();
      expect(component.featuredProperty()?.propertyId).toBe('prop-1');
      expect(component.displayedProperties().length).toBe(6);
      // When catalog has > 6 properties (8 > 6), Hero Showcase property (prop-1) is excluded from the 6-card grid
      expect(component.displayedProperties().some(p => p.propertyId === 'prop-1')).toBe(false);
      expect(component.displayedProperties()[0].propertyId).toBe('prop-2');
      expect(component.displayedProperties()[1].propertyTypeName).toBe('Resort nghỉ dưỡng');
      expect(featuredSection.querySelectorAll('article').length).toBe(6);
      expect(el.textContent).not.toContain('Điểm nhấn nổi bật');
      expect(el.textContent).not.toContain('Đề xuất #1');
      expect(el.textContent).toContain('(120 đánh giá)');
      expect(el.textContent).not.toContain('đánh giá thực tế');
      const heroFooter = el.querySelector('[data-testid="hero-showcase-province"]')?.parentElement;
      expect(heroFooter?.className).toContain('gap-2.5');
      expect(heroFooter?.className).toContain('flex-wrap');

      const heroImg = el.querySelector('section img[fetchpriority="high"]') as HTMLImageElement | null;
      expect(heroImg).not.toBeNull();
      expect(heroImg?.getAttribute('decoding')).toBe('sync');
      const firstCardImg = featuredSection.querySelector('article img') as HTMLImageElement | null;
      expect(firstCardImg).not.toBeNull();
      expect(heroImg?.getAttribute('src')).not.toBe(firstCardImg?.getAttribute('src'));

      const brandStrip = featuredSection.querySelector('[data-testid="home-brand-chip-strip"]')!;
      expect(brandStrip.className).toContain('flex-nowrap');
      expect(brandStrip.className).toContain('overflow-x-auto');
      expect(brandStrip.className).toContain('sm:flex-wrap');
      const brandButtons = brandStrip.querySelectorAll('button');
      expect(brandButtons.length).toBe(3); // Tất cả + 2 top brands when total brands > 3
      expect(brandStrip.querySelectorAll('button, a').length).toBe(4); // Strictly <= 4 interactive pills including +N link

      const firstCardThumb = featuredSection.querySelector('article .h-48')!;
      expect(firstCardThumb.textContent).not.toContain('5 sao');
      expect(firstCardThumb.textContent).not.toContain('Ảnh minh họa không gian');
      expect(firstCardThumb.textContent).toContain('Khách sạn · 5★');
      const secondCardThumb = featuredSection.querySelectorAll('article .h-48')[1]!;
      expect(secondCardThumb.textContent).toContain('Resort nghỉ dưỡng · 5★');
      const firstCardBody = featuredSection.querySelector('article .sm\\:p-5')!;
      expect(firstCardBody.textContent).not.toContain('5 sao');
      expect(firstCardBody.textContent).not.toContain('Được yêu thích');
      expect(firstCardBody.textContent).not.toContain('Đề xuất #1');
      expect(firstCardBody.textContent).not.toContain('Ảnh minh họa không gian');
      expect(firstCardBody.querySelector('h3')?.className).toContain('font-display');

      const exploreLink = Array.from(featuredSection.querySelectorAll('a'))
        .find(a => a.textContent?.includes('Xem tất cả trên bộ lọc & bản đồ'))!;
      expect(exploreLink.className).toContain('border-[var(--brand-primary)]');
      expect(exploreLink.className).not.toContain('bg-[var(--text-primary)]');

      const unifiedBadgeClass = 'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]';
      expect(component.getPropertyTypeBadgeClass('Motel')).toBe(unifiedBadgeClass);
      expect(component.getPropertyTypeBadgeClass('Hotel')).toBe(unifiedBadgeClass);
      expect(component.getPropertyTypeBadgeClass('Motel')).not.toContain('bg-amber-500');

      // When 0 properties match and !isLoading(), render fallback box
      mockBookingService.getProperties.mockReturnValue(of([]));
      component.ngOnInit();
      fixture.detectChanges();
      expect(el.querySelector('[data-testid="hero-showcase-skeleton"]')).toBeNull();
      expect(el.textContent).toContain('Hệ Thống Đặt Phòng Trực Tuyến');
    });

    it('avoids repeating Featured Card #1 image in Hero showcase when galleryUrls has <= 1 entry', () => {
      mockBookingService.getProperties.mockReturnValue(of([
        {
          ...sampleProperties[0],
          galleryUrls: ['/images/dalat-pine-resort.png'],
          availableRoomTypes: [
            {
              ...sampleProperties[0].availableRoomTypes[0],
              images: ['/images/deluxe-double-pine.png'],
            },
          ],
        },
        sampleProperties[1],
      ]));
      component.ngOnInit();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const heroImg = el.querySelector('section img[fetchpriority="high"]') as HTMLImageElement | null;
      const card1Img = el.querySelector('#featuredAccommodationsSection article img') as HTMLImageElement | null;
      expect(heroImg?.getAttribute('src')).toBe('/images/deluxe-double-pine.webp');
      expect(card1Img?.getAttribute('src')).toBe('/images/dalat-pine-resort.webp');
      expect(heroImg?.getAttribute('src')).not.toBe(card1Img?.getAttribute('src'));
    });

    it('never borrows another property thumbnail for Hero showcase and renders honest monogram placeholder instead of repeating fallback card thumbnails (F2)', () => {
      const anLam: PublicPropertyDto = {
        ...sampleProperties[0],
        propertyId: 'prop-an-lam',
        tenantId: 'tenant-an-lam',
        tenantBrandName: 'An Lâm Retreats',
        name: 'An Lâm Retreats Saigon River',
        slug: 'an-lam-retreats-saigon-river',
        propertyType: 'Resort',
        provinceName: 'Bình Dương',
        addressLine: '21/4 Trung Street, Thuận An, Bình Dương',
        thumbnailUrl: '/images/riverside-garden-retreat.webp',
        galleryUrls: ['/images/riverside-garden-retreat.webp'],
        availableRoomTypes: [],
      };
      const danangResort: PublicPropertyDto = {
        ...sampleProperties[1],
        propertyId: 'prop-danang',
        tenantId: 'tenant-danang',
        tenantBrandName: 'Ocean Collection',
        name: 'Đà Nẵng Ocean Suites',
        slug: 'da-nang-ocean-suites',
        propertyType: 'Hotel',
        provinceName: 'Đà Nẵng',
        addressLine: '120 Võ Nguyên Giáp, Đà Nẵng',
        thumbnailUrl: '/images/danang-ocean-suites.webp',
        galleryUrls: ['/images/danang-ocean-suites.webp'],
        availableRoomTypes: [],
      };
      const secondRetreat: PublicPropertyDto = {
        ...anLam,
        propertyId: 'prop-retreat-2',
        name: 'Azerai Can Tho Resort',
        slug: 'azerai-can-tho-resort',
        provinceName: 'Cần Thơ',
        addressLine: 'Cồn Ấu, Phường Hưng Phú, TP. Cần Thơ',
      };

      mockBookingService.getProperties.mockReturnValue(of([anLam, secondRetreat, danangResort]));
      component.ngOnInit();
      fixture.detectChanges();

      const thumbs = component.displayedCardThumbnails();
      expect(component.featuredProperty()?.propertyId).toBe('prop-an-lam');
      const heroUrl = component.heroShowcaseImageUrl(anLam);
      expect(heroUrl).toBe('');
      expect(heroUrl).not.toBe(thumbs[0]);
      expect(heroUrl).not.toBe('/images/danang-ocean-suites.webp');

      // F6: With <= 6 items in recommended sort, photographed properties take priority ahead of monogram-only items;
      // Card #0 keeps an-lam's canonical .webp while Hero renders monogram ('') instead of repeating!
      expect(thumbs[0]).toBe('/images/riverside-garden-retreat.webp');
      expect(thumbs[1]).toBe('/images/danang-ocean-suites.webp');
      expect(thumbs[2]).toBe('');

      const el = fixture.nativeElement as HTMLElement;
      const monograms = el.querySelectorAll('[data-testid="property-monogram-placeholder"]');
      expect(monograms.length).toBe(1);
      expect(monograms[0].textContent).toContain('AC');
      expect(monograms[0].textContent).toContain('Chưa có ảnh thực tế từ cơ sở');

      // F8 (Option 2A): Hero showcase & featured card location badge pair <Locality> · <34-Province> while address normalizes pre-merger province suffix
      expect(el.querySelector('[data-testid="hero-showcase-province"]')?.textContent?.trim()).toBe('Thuận An · TP. Hồ Chí Minh');
      expect(el.querySelector('[data-testid="featured-card-province-badge"]')?.textContent?.trim()).toBe('Thuận An · TP. Hồ Chí Minh');
      expect(component.getPropertyAddress(anLam)).toContain('TP. Hồ Chí Minh');
      expect(component.getPropertyAddress(anLam)).not.toContain('Bình Dương');

      // When catalog has > 6 properties, An Lâm Hero Showcase uses its true canonical /images/riverside-garden-retreat.webp
      // and is excluded from the 6-card Featured grid so zero two <img> tags collide!
      const sevenCatalogProps: PublicPropertyDto[] = [
        anLam,
        danangResort,
        secondRetreat,
        ...Array.from({ length: 4 }, (_, idx) => ({
          ...secondRetreat,
          propertyId: `prop-extra-${idx + 1}`,
          slug: 'ben-tre-riverside-resort',
          name: `Ben Tre Extra ${idx + 1}`,
        })),
      ];
      mockBookingService.getProperties.mockReturnValue(of(sevenCatalogProps));
      component.ngOnInit();
      fixture.detectChanges();
      expect(component.heroShowcaseImageUrl(anLam)).toBe('/images/riverside-garden-retreat.webp');
      expect(component.displayedProperties().length).toBe(6);
      expect(component.displayedProperties().some((p) => p.slug === 'an-lam-retreats-saigon-river')).toBe(false);
      expect(component.displayedCardThumbnails()[0]).toBe('/images/danang-ocean-suites.webp');
    });

    it('uses eager loading on featured cards, smooth dark hero gradient, inline more-brands pill inside horizontal strip with fade, and 0 duplicate .webp photos (F2, F10)', () => {
      const fiveBrandProps = Array.from({ length: 5 }, (_, idx) => ({
        ...sampleProperties[idx % 2],
        propertyId: `prop-b-${idx + 1}`,
        tenantId: `tenant-b-${idx + 1}`,
        tenantBrandName: idx === 0 ? 'Vietnam Eco & Heritage Resorts' : `Brand ${idx + 1}`,
        slug: `prop-b-${idx + 1}`,
        name: `Hotel ${idx + 1}`,
      }));
      mockBookingService.getProperties.mockReturnValue(of(fiveBrandProps));
      component.ngOnInit();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const heroSection = el.querySelector('section')!;
      expect(heroSection.className).toContain('to-[var(--surface-canvas)]');
      expect(heroSection.className).toContain('dark:to-[var(--surface-canvas)]');
      expect(heroSection.className).not.toContain('dark:to-[#0B1412]');

      const featuredSection = el.querySelector('#featuredAccommodationsSection')!;
      const cardImages = Array.from(featuredSection.querySelectorAll('article img')) as HTMLImageElement[];
      expect(cardImages.length).toBeGreaterThan(0);
      expect(cardImages.every(img => img.getAttribute('loading') === 'eager')).toBe(true);
      expect(cardImages.every(img => img.getAttribute('decoding') === 'sync')).toBe(true);
      const renderedSrcs = cardImages.map(img => img.getAttribute('src'));
      expect(new Set(renderedSrcs).size).toBe(renderedSrcs.length);
      const heroImgSrc = el.querySelector('section img[fetchpriority="high"]')?.getAttribute('src');
      expect(renderedSrcs.includes(heroImgSrc ?? '')).toBe(false);

      const brandStrip = featuredSection.querySelector('[data-testid="home-brand-chip-strip"]')!;
      expect(brandStrip.querySelectorAll('button, a').length).toBe(4);
      const moreBrandsPill = brandStrip.querySelector('[data-testid="home-more-brands-pill"]');
      expect(moreBrandsPill).not.toBeNull();
      expect(moreBrandsPill?.textContent).toContain('+3 thương hiệu');
      const brandNameSpan = brandStrip.querySelector('button:nth-of-type(2) span');
      expect(brandNameSpan?.className).toContain('max-w-[180px]');
      expect(brandNameSpan?.className).toContain('sm:max-w-none');
      expect(brandNameSpan?.className).toContain('truncate');
      const stripFade = featuredSection.querySelector('[data-testid="home-brand-strip-fade"]');
      expect(stripFade).not.toBeNull();
      expect(stripFade?.className).toContain('w-10');
      expect(stripFade?.className).toContain('from-[var(--surface-canvas)]');
      const exploreBrandsLink = Array.from(featuredSection.querySelectorAll('a'))
        .find(a => a.textContent?.includes('Khám phá thương hiệu')) ?? null;
      expect(exploreBrandsLink).not.toBeNull();
    });

    it('prioritizes 6/6 photographed flagship resorts ahead of monogram listings in Home recommended showcase and caps brand strip to <= 4 pills (F6, F14)', () => {
      const makeLiveProp = (
        slug: string,
        name: string,
        tenantIdx: number,
        dailyPrice: number
      ): PublicPropertyDto => ({
        ...sampleProperties[0],
        propertyId: `live-${slug}`,
        slug,
        name,
        tenantId: `tenant-live-${tenantIdx}`,
        tenantBrandName: `Thương hiệu ${tenantIdx}`,
        dailyPriceFrom: dailyPrice,
        startingPriceForSelectedMode: dailyPrice,
        thumbnailUrl: '/images/dalat-pine-resort.webp',
        galleryUrls: ['/images/dalat-pine-resort.webp'],
        availableRoomTypes: [],
      } as unknown as PublicPropertyDto);

      // Alphabetical catalog with 4 monogram-only non-flagship resorts appearing early before 6 photographed flagships
      const mixedLiveCatalog: PublicPropertyDto[] = [
        makeLiveProp('an-lam-retreats-saigon-river', 'An Lâm Retreats Saigon River', 1, 4500000),
        makeLiveProp('anantara-hoi-an-resort', 'Anantara Hội An Resort', 1, 3800000),
        makeLiveProp('azerai-can-tho-resort', 'Azerai Cần Thơ Resort', 2, 700000),
        makeLiveProp('azerai-la-residence-hue', 'Azerai La Residence Huế', 2, 750000),
        makeLiveProp('bai-sau-cliffside-villa-vung-tau', 'Bãi Sau Cliffside Villa', 3, 800000),
        makeLiveProp('ben-tre-riverside-resort', 'Bến Tre Riverside Resort', 3, 850000),
        makeLiveProp('anantara-quy-nhon-villas', 'Anantara Quy Nhơn Villas', 1, 4100000),
        makeLiveProp('dalat-edensee-lake-resort-spa', 'Dalat Edensee Lake Resort', 2, 2200000),
        makeLiveProp('hotel-de-la-coupole-mgallery-sa-pa', 'Hotel de la Coupole Sa Pa', 3, 3200000),
        makeLiveProp('sofitel-legend-metropole-hanoi', 'Sofitel Legend Metropole Hà Nội', 4, 5200000),
        makeLiveProp('six-senses-ninh-van-bay', 'Six Senses Ninh Vân Bay', 4, 6800000),
      ];

      mockBookingService.getProperties.mockReturnValue(of(mixedLiveCatalog));
      component.ngOnInit();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const heroProp = component.featuredProperty()!;
      expect(heroProp.slug).toBe('an-lam-retreats-saigon-river');
      const heroImg = component.heroShowcaseImageUrl(heroProp);
      expect(heroImg).toBe('/images/riverside-garden-retreat.webp');

      const cardThumbs = component.displayedCardThumbnails();
      expect(cardThumbs.length).toBe(6);
      expect(cardThumbs.every((url) => url.endsWith('.webp'))).toBe(true);
      expect(new Set([heroImg, ...cardThumbs]).size).toBe(7); // 7/7 distinct photographs on Home
      expect(el.querySelectorAll('[data-testid="property-monogram-placeholder"]').length).toBe(0);

      // F14: 4 brands (> 3) -> Tất cả + 2 top brands + "+2 thương hiệu ->" = strictly 4 interactive pills
      const brandStrip = el.querySelector('[data-testid="home-brand-chip-strip"]')!;
      expect(brandStrip.querySelectorAll('button').length).toBe(3);
      expect(brandStrip.querySelector('[data-testid="home-more-brands-pill"]')?.textContent).toContain('+2 thương hiệu');
      expect(brandStrip.querySelectorAll('button, a').length).toBe(4);

      // Explicit price_asc sort respects cheapest monogram items without forcing photographed items first
      component.sortBy.set('price_asc');
      fixture.detectChanges();
      expect(component.displayedProperties()[0].slug).toBe('azerai-can-tho-resort');

      // F14: <= 3 brands -> Tất cả + all 3 brands = 4 buttons, 0 "+N" pill
      mockBookingService.getProperties.mockReturnValue(
        of(mixedLiveCatalog.filter((p) => p.tenantId !== 'tenant-live-4'))
      );
      component.sortBy.set('recommended');
      component.ngOnInit();
      fixture.detectChanges();
      const threeBrandStrip = el.querySelector('[data-testid="home-brand-chip-strip"]')!;
      expect(threeBrandStrip.querySelectorAll('button').length).toBe(4);
      expect(threeBrandStrip.querySelector('[data-testid="home-more-brands-pill"]')).toBeNull();
    });

    it('keeps the featured stay visible when its demo cover is repeated on a later card', () => {
      const tower = '/images/saigon-riverside-tower.png';
      const garden = '/images/riverside-garden-retreat.webp';
      const other = '/images/standard-twin-heritage.webp';
      const first = {
        ...sampleProperties[0],
        slug: 'an-lam-retreats-saigon-river',
        name: 'An Lâm Retreats Saigon River',
        thumbnailUrl: tower,
        hasRoomGallery: true,
        galleryUrls: [tower, other],
        availableRoomTypes: [],
      };
      const cards = Array.from({length: 6}, (_, i) => ({
        ...first,
        slug: 'stay-' + i,
        propertyId: 'card-' + i,
        thumbnailUrl: i === 2 ? tower : '/uploads/stay-' + i + '.jpg',
        galleryUrls: [],
      }));
      mockBookingService.getProperties.mockReturnValue(of([first, ...cards]));
      component.ngOnInit();
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const hero = () => el.querySelector<HTMLImageElement>('.stay-hero img');
      const thumbnails = component.displayedCardThumbnails();
      expect(thumbnails[2]).toBe('/images/saigon-riverside-tower.webp');
      expect(hero()?.getAttribute('src')).toBe(garden);
      expect(hero()?.getAttribute('srcset')).toContain('riverside-garden-retreat.png 1376w');
      expect(thumbnails).not.toContain(garden);
      expect(component.heroSlides()[0].property.slug).toBe(first.slug);
      hero()!.dispatchEvent(new window.Event('error'));
      fixture.detectChanges();
      expect(hero()?.getAttribute('src')).toBe(other);
      expect(component.displayedCardThumbnails()).toEqual(thumbnails);
      expect(component.activeHero().property.slug).toBe(first.slug);
      expect(hero()?.getAttribute('srcset')).toBeNull();
      hero()!.dispatchEvent(new window.Event('error'));
      fixture.detectChanges();
      expect(hero()?.getAttribute('src')).toBe('/images/saigon-riverside-tower.webp');
      hero()!.dispatchEvent(new window.Event('error'));
      fixture.detectChanges();
      expect(hero()).toBeNull();
      expect(el.querySelector('.stay-link')?.textContent).toContain(first.name);
    });

    it('prioritizes real uploads and keeps the only property visible with one gallery photo', () => {
      const upload = '/uploads/property/one.jpg';
      const second = '/uploads/property/two.jpg';
      const first = {
        ...sampleProperties[0],
        slug: 'an-lam-retreats-saigon-river',
        hasRoomGallery: true,
        thumbnailUrl: upload,
        galleryUrls: [upload, second, '/images/standard-twin-heritage.png'],
        availableRoomTypes: [],
      };
      mockBookingService.getProperties.mockReturnValue(of([first]));
      component.ngOnInit();
      fixture.detectChanges();
      expect(component.activeHero().image).toBe(second);
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.stay-hero')?.textContent).not.toContain('Ảnh minh họa');
      mockBookingService.getProperties.mockReturnValue(of([{...first, galleryUrls: [upload]}]));
      component.ngOnInit();
      fixture.detectChanges();
      expect(component.heroSlides()).toHaveLength(1);
      expect(component.activeHero().image).toBe(upload);
      expect(el.querySelector('.stay-controls button')).toBeNull();
      expect(el.querySelector('.stay-hero img')?.getAttribute('src')).toBe(upload);
    });

    it('keeps hero controls manual and shows the selected property without replacing the results', () => {
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const first = component.activeHero();
      const cards = component.displayedCardThumbnails();
      expect(first.property.slug).toBe(sampleProperties[0].slug);
      el.querySelector<HTMLButtonElement>('button[aria-label="Chỗ nghỉ tiếp theo"]')!.click();
      fixture.detectChanges();
      const second = component.activeHero();
      expect(second.property.slug).toBe(sampleProperties[1].slug);
      expect(el.querySelector('.stay-link')?.textContent).toContain(second.property.name);
      expect(component.displayedCardThumbnails()).toEqual(cards);
      expect(cards).not.toContain(second.image);
      el.querySelector('.stay-hero img')!.dispatchEvent(new window.Event('error'));
      fixture.detectChanges();
      expect(el.querySelector('.stay-hero img')).toBeNull();
      component.moveHero(-1);
      fixture.detectChanges();
      expect(el.querySelector('.stay-hero img')?.getAttribute('src')).toBe(first.image);
    });

    it('clears incompatible GPS and landmark filters when picking a quick destination', () => {
      mockRouter.url = '/booking';
      fixture.detectChanges();
      component.maxDistanceMeters.set(5000);
      component.searchFilter.update(f => ({
        ...f, userLatitude: 10, userLongitude: 106, gpsAccuracyMeters: 20,
        landmarkSlug: 'old-place', provinceCode: '79', page: 4, guests: 3
      }));
      component.onPopularDestinationClick('Đà Lạt');
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/booking/explore'], expect.objectContaining({
        queryParams: expect.objectContaining({
          userLatitude: null, userLongitude: null, gpsAccuracyMeters: null, maxDistanceMeters: null,
          landmarkSlug: null, provinceCode: null, page: 1, guests: 3, destinationKeyword: 'Đà Lạt'
        })
      }));
    });

    it('renders mobile 3-mode strip above compact search launcher and includes active mode in summary (F18)', () => {
      component.ngOnInit();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(component.mobileSearchExpanded()).toBe(true);
      expect(el.querySelector('app-booking-filter-bar')?.parentElement?.classList.contains('hidden')).toBe(false);
      el.querySelector<HTMLButtonElement>('[data-testid="home-mobile-search-collapse"]')!.click();
      fixture.detectChanges();
      expect(component.mobileSearchExpanded()).toBe(false);
      const modeStrip = el.querySelector('[data-testid="home-mobile-rental-mode-strip"]');
      expect(modeStrip).not.toBeNull();
      const modeButtons = Array.from(modeStrip!.querySelectorAll('button'));
      expect(modeButtons.map(b => b.textContent?.trim())).toEqual(['Theo ngày', 'Theo giờ', 'Qua đêm']);
      expect(modeButtons.every(b => b.className.includes('min-h-11'))).toBe(true);

      const modeHint = el.querySelector('[data-testid="home-mobile-mode-window-hint"]');
      expect(modeHint).not.toBeNull();
      expect(modeHint?.className).toContain('md:hidden');
      expect(modeHint?.textContent?.trim()).toBe('Nhận phòng từ 14:00 · Trả phòng trước 12:00 trưa hôm sau');

      const launcher = el.querySelector('[data-testid="home-mobile-search-launcher"]');
      expect(launcher).not.toBeNull();
      expect(launcher?.textContent).not.toContain('Theo ngày ·');
      expect(launcher?.textContent).toContain('1 đêm · 2 khách');
      expect(launcher?.textContent).toContain('Sửa tìm kiếm');
      expect(launcher?.querySelectorAll('svg[aria-hidden="true"]').length).toBe(2);
      expect(launcher?.querySelector('.pi-map-marker, .pi-search')).toBeNull();
      expect(el.querySelector('[data-testid="mobile-quick-destination-tags"]')).toBeNull();
      expect(el.querySelector('[data-testid="mobile-trust-micro-chips"]')).toBeNull();

      // Switch to Theo giờ from mobile strip without navigating away (F1: snaps same-day afternoon 16:30 to 17:00)
      vi.useFakeTimers();
      vi.setSystemTime(new Date(`${component.searchFilter().checkInDate}T16:30:00+07:00`));
      try {
        modeButtons[1].click();
        fixture.detectChanges();
        expect(component.searchFilter().rentalType).toBe('Hourly');
        expect(component.searchFilter().checkInTime).toBe('17:00');
        expect(launcher?.textContent).not.toContain('Theo giờ ·');
        expect(launcher?.textContent).toContain('2 giờ (17:00) · 2 khách');
        expect(modeHint?.textContent?.trim()).toBe('Chọn giờ nhận linh hoạt · Nghỉ ngắn trong ngày theo số giờ');
      } finally {
        vi.useRealTimers();
      }

      // Switch to Qua đêm and verify window hint & checkInTime reset when switching back
      modeButtons[2].click();
      fixture.detectChanges();
      expect(component.searchFilter().rentalType).toBe('Overnight');
      expect(component.searchFilter().checkInTime).toBe('21:00');
      expect(modeHint?.textContent?.trim()).toBe('Nhận phòng từ 21:00 tối · Trả phòng trước 10:00 sáng hôm sau');

      modeButtons[0].click();
      fixture.detectChanges();
      expect(component.searchFilter().checkInTime).toBe('14:00');

      const expandBtn = launcher?.querySelector('button') as HTMLButtonElement | null;
      expect(expandBtn?.className).toContain('min-h-12');
      expandBtn?.click();
      fixture.detectChanges();

      expect(component.mobileSearchExpanded()).toBe(true);
      expect(el.querySelector('[data-testid="home-mobile-rental-mode-strip"]')).toBeNull();
      expect(el.querySelector('[data-testid="home-mobile-search-launcher"]')).toBeNull();
      expect(el.querySelector('[data-testid="mobile-quick-destination-tags"]')).not.toBeNull();
      expect(el.querySelector('[data-testid="mobile-trust-micro-chips"]')).not.toBeNull();

      const collapseBtn = el.querySelector('[data-testid="home-mobile-search-collapse"]') as HTMLButtonElement | null;
      expect(collapseBtn).not.toBeNull();
      expect(collapseBtn?.className).toContain('min-h-11');
      collapseBtn?.click();
      fixture.detectChanges();

      expect(component.mobileSearchExpanded()).toBe(false);
      expect(el.querySelector('[data-testid="home-mobile-search-launcher"]')).not.toBeNull();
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
      expect(VIETNAM_34_PROVINCES.every((p) => /^\/images\/.+\.(png|webp)$/.test(p.imageUrl))).toBe(true);
      const byId = new Map(VIETNAM_34_PROVINCES.map((p) => [p.id, p.imageUrl]));
      expect(byId.get('tuyenquang')).toBe('/images/dalat-pine-resort.webp');
      expect(byId.get('dienbien')).toBe('/images/dalat-pine-resort.webp');
      expect(byId.get('sonla')).toBe('/images/dalat-pine-resort.webp');
      expect(byId.get('thainguyen')).toBe('/images/riverside-garden-retreat.webp');
      expect(byId.get('bacninh')).toBe('/images/riverside-garden-retreat.webp');
      expect(byId.get('haiphong')).toBe('/images/danang-ocean-suites.webp');
    });

    it('keeps the search label and uses a neutral map if a destination photo fails', () => {
      const el = fixture.nativeElement as HTMLElement;
      const input = el.querySelector('#popular-destinations-search') as HTMLInputElement | null;
      const label = el.querySelector('label[for="popular-destinations-search"]');
      expect(input).not.toBeNull();
      expect(input?.getAttribute('name')).toBe('destinationSearch');
      expect(label?.textContent?.trim()).toBe('Tìm kiếm địa danh');

      const img = document.createElement('img');
      img.setAttribute('src', '/images/missing-destination.png');
      component.onDestinationImageError({ target: img } as unknown as Event);
      expect(img.getAttribute('src')).toBe('/travel/map.webp');
      expect(img.alt).toBe('');
      expect(img.hidden).toBe(false);
      expect(img.dataset['fallbackApplied']).toBe('true');
      component.onDestinationImageError({ target: img } as unknown as Event);
      expect(img.hidden).toBe(true);

      expect(component.resolveDestinationImageUrl('/images/danang-ocean-suites.png')).toBe('/images/danang-ocean-suites.webp');
    });

    it('paginates expansion by +8 provinces per click and shows min-h-11 collapse button in header when expanded (F19)', () => {
      const el = fixture.nativeElement as HTMLElement;
      expect(component.displayedDestinations().length).toBe(4);
      expect(el.querySelector('[data-testid="popular-destinations-collapse-header"]')).toBeNull();

      const showMoreBtn = el.querySelector('[data-testid="popular-destinations-show-more"]') as HTMLButtonElement | null;
      expect(showMoreBtn).not.toBeNull();
      showMoreBtn!.click();
      fixture.detectChanges();

      expect(component.visibleLimit()).toBe(12);
      expect(component.displayedDestinations().length).toBe(12);
      const headerCollapseBtn = el.querySelector('[data-testid="popular-destinations-collapse-header"]') as HTMLButtonElement | null;
      expect(headerCollapseBtn).not.toBeNull();
      expect(headerCollapseBtn?.className).toContain('min-h-11');
      expect(headerCollapseBtn?.textContent).toContain('Thu gọn');

      showMoreBtn!.click();
      fixture.detectChanges();
      expect(component.visibleLimit()).toBe(20);
      expect(component.displayedDestinations().length).toBe(20);

      headerCollapseBtn!.click();
      fixture.detectChanges();
      expect(component.visibleLimit()).toBe(4);
      expect(component.displayedDestinations().length).toBe(4);
      expect(el.querySelector('[data-testid="popular-destinations-collapse-header"]')).toBeNull();
    });

    it('renders 4 curated initial hubs across 3 regions with <= 4 region toggle buttons (role="group" + aria-pressed) and omits raw province codes (F11, F13)', () => {
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('#popularDestinationsSection [role="tablist"]')).toBeNull();
      const tabs = el.querySelectorAll(
        '#popularDestinationsSection [role="group"][aria-label="Lọc điểm đến theo vùng miền"] button[aria-pressed]'
      );
      expect(tabs.length).toBe(4);
      expect(tabs[0].getAttribute('aria-pressed')).toBe('true');
      expect(tabs[1].getAttribute('aria-pressed')).toBe('false');
      expect(Array.from(tabs).map(t => t.textContent?.trim())).toEqual([
        expect.stringContaining('Tất cả'),
        expect.stringContaining('Miền Bắc'),
        expect.stringContaining('Miền Trung & Tây Nguyên'),
        expect.stringContaining('Miền Nam'),
      ]);

      expect(component.initialLimit).toBe(4);
      expect(component.displayedDestinations().length).toBe(4);
      expect(component.displayedDestinations().map(d => d.id)).toEqual([
        'danang',
        'hcm',
        'hanoi',
        'lamdong',
      ]);
      const grid = el.querySelector('#popularDestinationsSection .grid');
      expect(grid?.className).toContain('lg:grid-cols-4');
      expect(grid?.className).not.toContain('xl:grid-cols-6');
      const firstCard = grid?.querySelector('button');
      expect(firstCard?.textContent).not.toContain('#48');
      expect(firstCard?.textContent).not.toContain('#01');
      const cardBody = firstCard?.querySelector('.p-3\\.5');
      expect(cardBody?.textContent).toContain(component.displayedDestinations()[0].tag);

      const topImgs = Array.from(grid?.querySelectorAll('img') ?? []);
      expect(topImgs.length).toBe(4);
      expect(topImgs.every(img => img.getAttribute('loading') === 'eager')).toBe(true);
      expect(topImgs.every(img => img.getAttribute('decoding') === 'sync')).toBe(true);
    });

    it('renders app-empty-state when destination search has no matches and resets on action click', () => {
      const el = fixture.nativeElement as HTMLElement;
      component.searchQuery.set('khong-ton-tai-xyz');
      fixture.detectChanges();

      const emptyState = el.querySelector('app-empty-state');
      expect(emptyState).not.toBeNull();
      expect(el.querySelector('.border-dashed')).toBeNull();
      const resetBtn = emptyState?.querySelector('button') as HTMLButtonElement | null;
      expect(resetBtn?.textContent).toContain('Xem toàn bộ 34 tỉnh thành');
      resetBtn?.click();
      fixture.detectChanges();
      expect(component.searchQuery()).toBe('');
      expect(el.querySelector('app-empty-state')).toBeNull();
    });
  });

  describe('1b-2. CuratedBentoGridComponent & BookingDatePickerComponent', () => {
    it('renders asymmetric lg:grid-cols-12 Indochine bento grid with block host, 4 distinct .webp images non-overlapping PopularDestinations top 4, dark scrims, and font-display titles', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [CuratedBentoGridComponent, PopularDestinationsComponent],
      }).compileComponents();
      const popFixture = TestBed.createComponent(PopularDestinationsComponent);
      popFixture.detectChanges();
      expect((popFixture.nativeElement as HTMLElement).classList.contains('block')).toBe(true);
      const popTopImgs = new Set(
        Array.from((popFixture.nativeElement as HTMLElement).querySelectorAll('img')).map(img => img.getAttribute('src'))
      );

      const fixture = TestBed.createComponent(CuratedBentoGridComponent);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.classList.contains('block')).toBe(true);
      const grid = el.querySelector('.lg\\:grid-cols-12');
      expect(grid).not.toBeNull();
      const buttons = Array.from(el.querySelectorAll('button'));
      expect(buttons.length).toBe(4);
      const imgs = Array.from(el.querySelectorAll('img')).map(img => img.getAttribute('src'));
      expect(imgs.length).toBe(4);
      expect(new Set(imgs).size).toBe(4);
      expect(imgs.every(src => src?.endsWith('.webp'))).toBe(true);
      expect(imgs.every(src => !popTopImgs.has(src))).toBe(true);
      expect(Array.from(el.querySelectorAll('img')).every(img => img.getAttribute('loading') === 'eager')).toBe(true);
      expect(Array.from(el.querySelectorAll('img')).every(img => img.getAttribute('decoding') === 'sync')).toBe(true);
      expect(buttons.every(btn => btn.className.includes('bg-[var(--surface-subtle)]') && !btn.className.includes('bg-slate-900'))).toBe(true);
      expect(el.querySelectorAll('h3.font-display').length).toBe(4);
      expect(el.querySelectorAll('.from-slate-950\\/90').length).toBe(4);
      expect(el.querySelectorAll('span.rounded-full').length).toBe(0);

      const emitted: string[] = [];
      fixture.componentInstance.selectCategory.subscribe(type => emitted.push(type));
      buttons[0].click();
      expect(emitted).toEqual(['Resort']);
    });

    it('uses pi-calendar instead of pi-calendar-times, shows Trước 12:00 on Check-Out, and groups Hourly selects into optgroups (F13)', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [BookingDatePickerComponent],
      }).compileComponents();
      const fixture = TestBed.createComponent(BookingDatePickerComponent);
      fixture.detectChanges();
      expect(fixture.componentInstance.checkInTime()).toBe('14:00');
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.pi-calendar-times')).toBeNull();
      expect(el.querySelectorAll('.pi-calendar').length).toBe(2);
      expect(el.textContent).toContain('Từ 14:00');
      expect(el.textContent).toContain('Trước 12:00');

      fixture.componentRef.setInput('rentalType', 'Hourly');
      fixture.detectChanges();
      const timeOptgroups = Array.from(el.querySelectorAll('select[name="bookingCheckInTime"] optgroup')).map(g => g.getAttribute('label'));
      expect(timeOptgroups).toEqual(['Buổi sáng', 'Buổi chiều', 'Buổi tối']);
      const durationOptgroups = Array.from(el.querySelectorAll('select[name="bookingDurationHours"] optgroup')).map(g => g.getAttribute('label'));
      expect(durationOptgroups).toEqual(['Gói phổ biến (1–4 giờ)', 'Lưu trú dài hơn (5–12 giờ)']);
    });

    it('hides FlashDealsBannerComponent host when loading is false and deals are empty (F9)', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [FlashDealsBannerComponent],
        providers: [{ provide: PublicBookingService, useValue: { getPromotions: () => of([]) } }],
      }).compileComponents();
      const fixture = TestBed.createComponent(FlashDealsBannerComponent);
      fixture.detectChanges();
      const hostEl = fixture.nativeElement as HTMLElement;
      expect(hostEl.classList.contains('hidden')).toBe(true);
    });
  });

  describe('1c. TrustPillarsComponent', () => {
    it('uses semantic design tokens, font-display titles, and omits uppercase eyebrow pill badges', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [TrustPillarsComponent],
      }).compileComponents();
      const fixture = TestBed.createComponent(TrustPillarsComponent);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.classList.contains('block')).toBe(true);
      expect(el.textContent).not.toContain('Cập nhật trực tiếp từ cơ sở');
      expect(el.querySelectorAll('span.uppercase').length).toBe(0);
      expect(el.innerHTML).not.toContain('bg-teal-50');
      expect(el.innerHTML).not.toContain('bg-amber-50');
      expect(el.querySelectorAll('h3.font-display').length).toBe(4);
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
          {
            provide: Router,
            useValue: {
              ...mockRouter,
              url: '/booking/lookup',
              events: of(),
              createUrlTree: vi.fn(),
              serializeUrl: vi.fn(() => ''),
            },
          },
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
        ['/booking/status', 'tok-hold-abc-123'],
        { queryParams: { paymentMethod: 'VietQR', paymentScope: 'deposit' } }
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
          {
            provide: Router,
            useValue: {
              ...mockRouter,
              url: '/booking/lookup',
              events: of(),
              createUrlTree: vi.fn(),
              serializeUrl: vi.fn(() => ''),
            },
          },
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
