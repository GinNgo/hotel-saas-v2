import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { JSDOM } from 'jsdom';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideRouter, Router } from '@angular/router';
import { BookingFilterBarComponent } from './booking-filter-bar.component';
import { FlashDealsBannerComponent } from '../flash-deals-banner/flash-deals-banner.component';
import { LocationService } from '../../../../core/services/location.service';
import { PromotionDealDto, PublicBookingSearchFilter } from '../../../../core/models/public-booking.model';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window: browser.window, document: browser.window.document,
    HTMLElement: browser.window.HTMLElement, Node: browser.window.Node });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

describe('Destination picker dismissal', () => {
  afterEach(() => TestBed.resetTestingModule());

  function setup() {
    TestBed.configureTestingModule({ imports: [BookingFilterBarComponent] });
    const fixture = TestBed.createComponent(BookingFilterBarComponent);
    fixture.componentRef.setInput('suggestions', [{ id: 'dalat', name: 'Đà Lạt', slug: 'da-lat',
      type: 'Province', provinceCode: '68', provinceName: 'Lâm Đồng' }]);
    fixture.detectChanges();
    fixture.componentInstance.showSuggestionsDropdown.set(true);
    fixture.detectChanges();
    return fixture;
  }

  it('keeps hourly edits through change detection until the next parent search (KH03)', () => {
    const fixture = setup();
    const bar = fixture.componentInstance;
    const searches: PublicBookingSearchFilter[] = [];
    bar.filterChange.subscribe(filter => searches.push(filter));
    const initial = {
      rentalType: 'Hourly', checkInDate: '2099-01-01', checkOutDate: '2099-01-01',
      checkInTime: '12:00', durationHours: 2,
    };
    fixture.componentRef.setInput('initialFilter', initial);
    fixture.detectChanges();
    for (const date of ['2099-01-13', '2099-01-16']) {
      bar.onCheckInDateChange(date);
      fixture.detectChanges();
      bar.checkInTime.set('14:00');
      fixture.detectChanges();
      bar.emitSearch();
      expect(searches.at(-1)).toMatchObject({
        ...initial, checkInDate: date, checkOutDate: date, checkInTime: '14:00',
      });
    }
    fixture.componentRef.setInput('initialFilter', { ...initial });
    fixture.detectChanges();
    expect(bar.checkInDate()).toBe(initial.checkInDate);
    expect(bar.checkInTime()).toBe(initial.checkInTime);
  });

  it('updates labels and existing errors in place without changing the booking search', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const root: HTMLElement = fixture.nativeElement;
    const searches: PublicBookingSearchFilter[] = [];
    component.filterChange.subscribe(filter => searches.push(filter));
    component.destinationKeyword.set('Đà Lạt');
    component.guests.set(3);
    component.checkInDate.set('2099-10-22');
    component.checkOutDate.set('2099-10-20');
    component.emitSearch();
    const locale = component.i18n.locale();
    try {
      component.i18n.setLocale('en');
      fixture.detectChanges();
      expect(root.querySelector('[role="combobox"]')?.getAttribute('aria-label')).toBe('Destination, landmark or property');
      expect(root.textContent).toContain('3 guests');
      expect(root.querySelector('[role="alert"]')?.textContent).toContain('Check-out must be after check-in.');
      component.i18n.setLocale('vi');
      fixture.detectChanges();
      expect(root.textContent).toContain('3 khách');
      expect(root.querySelector('[role="alert"]')?.textContent).toContain('Ngày trả phòng');
      expect(component.destinationKeyword()).toBe('Đà Lạt');
      expect(component.checkInDate()).toBe('2099-10-22');
      expect(component.checkOutDate()).toBe('2099-10-20');
      expect(searches).toEqual([]);
    } finally {
      component.i18n.setLocale(locale);
    }
  });

  it('uses the province or landmark as destination without labeling its center as device GPS', () => {
    const component = setup().componentInstance;
    const searches: PublicBookingSearchFilter[] = [];
    component.filterChange.subscribe(filter => searches.push(filter));
    component.userCoords.set({ lat: 10, lng: 106 });
    component.selectSuggestion({
      id: '48', type: 'Province', name: 'Thành phố Đà Nẵng', slug: 'da-nang',
      provinceCode: '48', provinceName: 'Thành phố Đà Nẵng', latitude: 16.05, longitude: 108.2,
    });
    expect(searches[0]).toMatchObject({
      provinceCode: '48', landmarkSlug: null, userLatitude: null, userLongitude: null, sortBy: 'recommended',
    });
    component.selectQuickLandmark({
      name: 'Chợ Bến Thành', slug: 'cho-ben-thanh', provinceCode: '79', latitude: 10.77, longitude: 106.69,
    });
    expect(searches[1]).toMatchObject({
      provinceCode: '79', landmarkSlug: 'cho-ben-thanh', userLatitude: null, userLongitude: null,
    });
  });

  it('closes on outside pointer down without submitting a search', () => {
    const fixture = setup();
    const searches: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe(filter => searches.push(filter));
    document.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
    expect(fixture.componentInstance.showSuggestionsDropdown()).toBe(false);
    expect(searches).toEqual([]);
  });

  it('closes when focus leaves the destination field group', () => {
    const fixture = setup();
    const element: HTMLElement = fixture.nativeElement;
    const outsideTarget = element.querySelector('app-booking-date-picker, button, input:not([role="combobox"])') ?? document.body;
    outsideTarget.dispatchEvent(new window.FocusEvent('focusin', { bubbles: true }));
    expect(fixture.componentInstance.showSuggestionsDropdown()).toBe(false);
  });

  it('closes with Escape and retains the typed destination', () => {
    const fixture = setup();
    fixture.componentInstance.destinationKeyword.set('Đà Lạt');
    const element: HTMLElement = fixture.nativeElement;
    element.querySelector('input[type="text"]')!.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(fixture.componentInstance.showSuggestionsDropdown()).toBe(false);
    expect(fixture.componentInstance.destinationKeyword()).toBe('Đà Lạt');
  });

  it('selects a suggestion with ArrowDown and Enter, keeps GPS coords while typing non-empty text, and clears them when emptied (F14)', () => {
    const fixture = setup();
    fixture.componentInstance.userCoords.set({ lat: 10, lng: 106 });
    fixture.componentInstance.onDestinationInput('Đà');
    expect(fixture.componentInstance.userCoords()).toEqual({ lat: 10, lng: 106 });
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector('input[type="text"]')!;
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(input.getAttribute('aria-activedescendant')).toBe('destination-option-0');
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(fixture.componentInstance.destinationKeyword()).toBe('Đà Lạt');
    expect(fixture.componentInstance.showSuggestionsDropdown()).toBe(false);

    fixture.componentInstance.userCoords.set({ lat: 10, lng: 106 });
    fixture.componentInstance.onDestinationInput('');
    expect(fixture.componentInstance.userCoords()).toBeNull();
  });

  it('ignores composition keystrokes and drops the highlighted suggestion on Escape', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance;
    const emitted: PublicBookingSearchFilter[] = [];
    cmp.filterChange.subscribe(filter => emitted.push(filter));
    cmp.onDestinationInput('Đà');
    cmp.onDestinationKeydown(new window.KeyboardEvent('keydown', { key: 'ArrowDown' }));
    cmp.onDestinationKeydown(new window.KeyboardEvent('keydown', { key: 'Enter', isComposing: true }));
    expect(cmp.destinationKeyword()).toBe('Đà');
    expect(emitted).toHaveLength(0);
    cmp.dismissDestination();
    expect(cmp.activeSuggestion()).toBe(-1);
  });

  it('retains a manually typed destination when GPS finishes late', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance;
    const previous = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const callbacks: PositionCallback[] = [];
    const emitted: PublicBookingSearchFilter[] = [];
    cmp.filterChange.subscribe(filter => emitted.push(filter));
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (success: PositionCallback) => callbacks.push(success) },
    });
    try {
      cmp.useCurrentLocation();
      cmp.useCurrentLocation();
      expect(callbacks).toHaveLength(1);
      cmp.onDestinationInput('Đà Nẵng');
      callbacks[0]({ coords: { latitude: 10.77, longitude: 106.69 } } as GeolocationPosition);
      expect(cmp.destinationKeyword()).toBe('Đà Nẵng');
      expect(cmp.isLocating()).toBe(false);
      expect(cmp.userCoords()).toBeNull();
      expect(emitted).toHaveLength(0);
    } finally {
      if (previous) Object.defineProperty(navigator, 'geolocation', previous);
      else Reflect.deleteProperty(navigator, 'geolocation');
    }
  });

  it('rejects invalid stay dates before emitting a search', () => {
    const fixture = setup();
    const searches: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe(filter => searches.push(filter));
    fixture.componentInstance.checkInDate.set('2099-10-22');
    fixture.componentInstance.checkOutDate.set('2099-10-20');
    fixture.componentInstance.emitSearch();
    expect(searches).toEqual([]);
    expect(fixture.componentInstance.searchError()).toContain('Ngày trả phòng');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const alertEl = el.querySelector('p[role="alert"]');
    expect(alertEl?.className).toContain('var(--status-danger-fg)');
    expect(alertEl?.className).toContain('var(--status-danger-bg)');
    expect(alertEl?.className).toContain('var(--status-danger-border)');
    expect(el.innerHTML).not.toContain('rose-');
  });

  it('does not reuse stale place filters for a recent keyword', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance;
    const emitted: PublicBookingSearchFilter[] = [];
    cmp.filterChange.subscribe(filter => emitted.push(filter));
    cmp.selectedProvinceCode.set('79');
    cmp.selectedLandmarkSlug.set('cho-ben-thanh');
    cmp.selectRecentSearch({ id: 'recent', keyword: 'Nha Trang', label: 'Nha Trang', timestamp: 1 });
    expect(emitted[0]).toMatchObject({
      destinationKeyword: 'Nha Trang', provinceCode: null, landmarkSlug: null, touristZoneSlug: null,
    });
  });

  it('starts ArrowUp at the last suggestion', () => {
    const fixture = setup();
    fixture.componentInstance.activeSuggestion.set(-1);
    fixture.componentInstance.onDestinationKeydown(new window.KeyboardEvent('keydown', { key: 'ArrowUp' }) as KeyboardEvent);
    expect(fixture.componentInstance.activeSuggestion()).toBe(fixture.componentInstance.filteredSuggestions().length - 1);
  });

  it('does not dismiss before an inside suggestion click can select it', () => {
    const fixture = setup();
    const element: HTMLElement = fixture.nativeElement;
    const suggestion = Array.from(element.querySelectorAll('button')).find(button => button.textContent?.includes('Đà Lạt') && button.textContent?.includes('Lâm Đồng'))!;
    suggestion.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
    expect(fixture.componentInstance.showSuggestionsDropdown()).toBe(true);
    suggestion.click();
    expect(fixture.componentInstance.destinationKeyword()).toBe('Đà Lạt');
    expect(fixture.componentInstance.showSuggestionsDropdown()).toBe(false);
  });

  it('saves searches to recent search history and allows clearing', () => {
    const fixture = setup();
    const comp = fixture.componentInstance;
    comp.saveSearchToHistory('Hà Nội', 'Hà Nội', 'Province', 'Hà Nội');
    expect(comp.recentSearches().length).toBeGreaterThan(0);
    expect(comp.recentSearches()[0].keyword).toBe('Hà Nội');

    const fakeEvent = new window.Event('click');
    comp.clearAllRecentSearches(fakeEvent);
    expect(comp.recentSearches().length).toBe(0);
  });

  it('supports fuzzy search for condensed names and accents', () => {
    const fixture = setup();
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('suggestions', [
      { id: 'sapa', name: 'Sa Pa', slug: 'sa-pa', type: 'TouristZone', provinceCode: '15', provinceName: 'Lào Cai' },
      { id: 'dalat', name: 'Đà Lạt', slug: 'da-lat', type: 'Province', provinceCode: '68', provinceName: 'Lâm Đồng' },
      { id: 'phuquoc', name: 'Phú Quốc', slug: 'phu-quoc', type: 'Province', provinceCode: '91', provinceName: 'An Giang' },
    ]);
    fixture.detectChanges();

    // Query 'sapa' matches 'Sa Pa'
    comp.onDestinationInput('sapa');
    expect(comp.filteredSuggestions().some(s => s.name === 'Sa Pa')).toBe(true);

    // Query 'dalat' matches 'Đà Lạt'
    comp.onDestinationInput('dalat');
    expect(comp.filteredSuggestions().some(s => s.name === 'Đà Lạt')).toBe(true);

    // Query 'phuquoc' matches 'Phú Quốc'
    comp.onDestinationInput('phuquoc');
    expect(comp.filteredSuggestions().some(s => s.name === 'Phú Quốc')).toBe(true);
  });

  it('uses LocationService.reverseGeocode on GPS success, strips GPS placeholder on emitSearch, and never calls window.alert', () => {
    const reverseGeocodeMock = vi.fn().mockReturnValue(
      of({ displayLabel: 'Gần Chợ Bến Thành, TP. Hồ Chí Minh (250m)' })
    );
    TestBed.configureTestingModule({
      imports: [BookingFilterBarComponent],
      providers: [{ provide: LocationService, useValue: { reverseGeocode: reverseGeocodeMock } }],
    });
    const fixture = TestBed.createComponent(BookingFilterBarComponent);
    fixture.detectChanges();

    const emitted: PublicBookingSearchFilter[] = [];
    fixture.componentInstance.filterChange.subscribe(f => emitted.push(f));

    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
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
      fixture.componentInstance.useCurrentLocation();
      expect(alertSpy).not.toHaveBeenCalled();
      expect(reverseGeocodeMock).toHaveBeenCalledWith(10.7725, 106.698);
      expect(fixture.componentInstance.destinationKeyword()).toBe(
        'Gần Chợ Bến Thành, TP. Hồ Chí Minh (250m)'
      );
      expect(fixture.componentInstance.gpsDisplayLabel()).toBe(
        'Gần Chợ Bến Thành, TP. Hồ Chí Minh (250m)'
      );

      fixture.componentInstance.emitSearch();
      const latest = emitted[emitted.length - 1];
      expect(latest.destinationKeyword).toBe('');
      expect(latest.userLatitude).toBe(10.7725);
      expect(latest.userLongitude).toBe(106.698);
      expect(latest.sortBy).toBe('distance_asc');
    } finally {
      alertSpy.mockRestore();
      if (originalGeolocation) {
        Object.defineProperty(navigator, 'geolocation', originalGeolocation);
      } else {
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
      }
    }
  });

  it('falls back to low-accuracy geolocation on timeout (code 3) and sets inline searchError on failure without alert', () => {
    const fixture = setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

    const callOptions: PositionOptions[] = [];
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, error?: PositionErrorCallback | null, options?: PositionOptions) => {
        if (options) callOptions.push(options);
        if (callOptions.length === 1) {
          error?.({ code: 3, message: 'Timeout' } as GeolocationPositionError);
        } else {
          error?.({ code: 1, message: 'Permission denied' } as GeolocationPositionError);
        }
      }
    );
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    try {
      fixture.componentInstance.useCurrentLocation();
      expect(getCurrentPosition).toHaveBeenCalledTimes(2);
      expect(callOptions[0].enableHighAccuracy).toBe(true);
      expect(callOptions[1].enableHighAccuracy).toBe(false);
      expect(alertSpy).not.toHaveBeenCalled();
      expect(fixture.componentInstance.searchError()).toContain('từ chối quyền định vị');
    } finally {
      alertSpy.mockRestore();
      if (originalGeolocation) {
        Object.defineProperty(navigator, 'geolocation', originalGeolocation);
      } else {
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
      }
    }
  });

  it('preserves gpsDisplayLabel when initialFilter passes coordinates with empty destinationKeyword', () => {
    const fixture = setup();
    fixture.componentInstance.gpsDisplayLabel.set('Gần Chợ Bến Thành (250m)');
    fixture.componentRef.setInput('initialFilter', {
      destinationKeyword: '',
      userLatitude: 10.7725,
      userLongitude: 106.698,
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.destinationKeyword()).toBe('Gần Chợ Bến Thành (250m)');
    expect(fixture.componentInstance.userCoords()).toEqual({ lat: 10.7725, lng: 106.698 });
  });

  it('uses canonical 34-province 2-tier quick picks and normalizes Guesthouse to Motel', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance;

    const baiSau = cmp.quickLandmarkPicks.find((p) => p.slug === 'bai-sau-vung-tau');
    expect(baiSau?.provinceCode).toBe('79');
    expect(cmp.quickLandmarkPicks.some((p) => p.name.includes('Quận 1'))).toBe(false);
    expect(cmp.propertyTypeChips.some((c) => c.type === 'Guesthouse')).toBe(false);
    expect(cmp.propertyTypeChips.some((c) => c.type === 'Motel')).toBe(true);

    fixture.componentRef.setInput('initialFilter', {
      propertyTypes: ['Guesthouse', 'Hotel'],
    });
    fixture.detectChanges();

    expect(cmp.selectedPropertyTypes()).toEqual(['Motel', 'Hotel']);
  });

  it('emits draftFilterChange instead of filterChange on toggles when autoEmitOnToggle is false', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance;
    fixture.componentRef.setInput('autoEmitOnToggle', false);
    fixture.detectChanges();

    const submitted: PublicBookingSearchFilter[] = [];
    const drafted: PublicBookingSearchFilter[] = [];
    cmp.filterChange.subscribe((f) => submitted.push(f));
    cmp.draftFilterChange.subscribe((f) => drafted.push(f));

    cmp.selectRentalType('Hourly');
    cmp.togglePropertyType('Hotel');
    cmp.clearPropertyTypes();
    cmp.destinationKeyword.set('Đà Lạt');
    cmp.clearDestination();

    expect(submitted).toEqual([]);
    expect(drafted.length).toBe(4);
    expect(drafted[0].rentalType).toBe('Hourly');
    expect(drafted[1].propertyTypes).toEqual(['Hotel']);
    expect(drafted[2].propertyTypes).toEqual([]);
    expect(drafted[3].destinationKeyword).toBe('');

    cmp.emitSearch();
    expect(submitted.length).toBe(1);
    expect(cmp.hourlyDurationOptions).toEqual([1, 2, 3, 4, 5, 6, 8, 12]);
  });

  it('hides secondary property-type and landmark chips by default and reveals them when showSecondaryChips is true', () => {
    const fixture = setup();
    const element: HTMLElement = fixture.nativeElement;
    expect(fixture.componentInstance.showSecondaryChips).toBe(false);
    expect(element.querySelector('[data-testid="booking-filter-secondary-chips"]')).toBeNull();

    fixture.componentRef.setInput('showSecondaryChips', true);
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="booking-filter-secondary-chips"]')).not.toBeNull();
    expect(element.textContent).toContain('Tất cả loại hình');
  });

  it('uses compact right padding on destination input when empty and expands to pr-11 when clear button is visible', () => {
    const fixture = setup();
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector('#booking-destination') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.className).toContain('pr-3');
    expect(input.className).not.toContain('pr-11');

    fixture.componentInstance.onDestinationInput('Đà Lạt');
    fixture.detectChanges();
    expect(input.className).toContain('pr-11');
    expect(input.className).not.toContain('pr-3');
  });

  it('describes Hourly mode neutrally without motel-only copy', () => {
    const fixture = setup();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Linh hoạt theo giờ (theo khung giờ từng cơ sở)');
    expect(element.textContent).not.toContain('Nhà nghỉ, Motel linh hoạt 1h - 6h');
  });

  it('keeps the near-me GPS button compact on mobile while retaining accessible text and hides redundant bottom captions in compact mode', () => {
    const fixture = setup();
    const element: HTMLElement = fixture.nativeElement;
    const nearMeBtn = element.querySelector('[data-testid="locate-near-me-btn"]') as HTMLButtonElement | null;
    expect(nearMeBtn).not.toBeNull();
    expect(nearMeBtn?.className).toContain('min-w-11');
    expect(nearMeBtn?.className).toContain('min-h-11');
    expect(nearMeBtn?.querySelector('span')?.className).toContain('sr-only');
    expect(nearMeBtn?.querySelector('span')?.className).toContain('sm:not-sr-only');
    expect(element.querySelector('section')?.className).toContain('compact-filter-bar');

    // F9 + F14: BookingDatePicker uses compact=true input styling (min-h-6 mb-1) with items-baseline justify-start gap-1.5 proximity grouping
    // and hides bottom captions when showSecondaryChips=false, while rental tabs omit noisy LINH HOẠT / TIẾT KIỆM pills.
    const datePickerLabels = element.querySelectorAll('app-booking-date-picker div.flex.items-baseline.justify-start');
    expect(datePickerLabels.length).toBeGreaterThan(0);
    expect(datePickerLabels[0].className).toContain('min-h-6');
    expect(datePickerLabels[0].className).toContain('mb-1');
    expect(element.querySelector('app-booking-date-picker p.h-4')).toBeNull();
    const modeGroup = element.querySelector('[role="group"][aria-label="Chọn hình thức lưu trú"]');
    expect(modeGroup).not.toBeNull();
    expect(element.querySelector('[role="tablist"]')).toBeNull();
    expect(element.querySelector('[role="tab"]')).toBeNull();
    const modeGroupText = modeGroup?.textContent ?? '';
    expect(modeGroupText).not.toContain('Tiết kiệm');

    const staySummary = element.querySelector('[data-testid="filter-stay-summary"]');
    expect(staySummary).not.toBeNull();
    expect(staySummary?.className).not.toContain('border');
    expect(staySummary?.className).not.toContain('rounded-xl');
  });

  it('caps filteredSuggestions at 6 rows to keep autocomplete scannable', () => {
    const fixture = setup();
    const many = Array.from({ length: 12 }, (_, idx) => ({
      id: `dest-${idx}`,
      name: `Đà Điểm ${idx}`,
      slug: `da-diem-${idx}`,
      type: 'Province' as const,
      provinceCode: String(idx + 1).padStart(2, '0'),
      provinceName: `Tỉnh ${idx}`,
    }));
    fixture.componentRef.setInput('suggestions', many);
    fixture.componentInstance.onDestinationInput('');
    expect(fixture.componentInstance.filteredSuggestions().length).toBe(6);

    fixture.componentInstance.onDestinationInput('Đà');
    expect(fixture.componentInstance.filteredSuggestions().length).toBe(6);
  });

  it('aligns 4 columns with min-h-6 headers, omits guest stepper shadow-2xs, caps quickLandmarkPicks <= 4, defaults checkInTime to 14:00, and renders mobile mode window hints (F14, F18)', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;

    expect(cmp.checkInTime()).toBe('14:00');
    expect(cmp.quickLandmarkPicks.length).toBeLessThanOrEqual(4);

    const destLabel = el.querySelector('label[for="booking-destination"]');
    const guestsLabel = el.querySelector('label[for="booking-guests-value"]');
    expect(destLabel?.className).toContain('leading-normal');
    expect(destLabel?.className).toContain('py-0.5');
    expect(destLabel?.className).not.toContain('truncate');
    expect(guestsLabel?.className).toContain('leading-normal');
    expect(guestsLabel?.className).not.toContain('truncate');

    const destHeader = destLabel?.parentElement;
    const guestsHeader = guestsLabel?.parentElement;
    expect(destHeader?.className).toContain('min-h-6');
    expect(guestsHeader?.className).toContain('min-h-6');

    const stepper = el.querySelector('[role="group"][aria-label="Số khách, một phòng"]');
    expect(stepper).not.toBeNull();
    expect(stepper?.className).not.toContain('shadow-2xs');

    const hint = el.querySelector('[data-testid="filter-mobile-mode-window-hint"]');
    expect(hint).not.toBeNull();
    expect(hint?.className).toContain('md:hidden');
    expect(hint?.textContent?.trim()).toBe('Nhận từ 14:00 · Trả trước 12:00 · 1 đêm');
    cmp.onCheckOutDateChange('2099-05-10');
    cmp.onCheckInDateChange('2099-05-07');
    fixture.detectChanges();
    expect(hint?.textContent?.trim()).toBe('Nhận từ 14:00 · Trả trước 12:00 · 3 đêm');

    cmp.selectRentalType('Hourly');
    fixture.detectChanges();
    expect(hint?.textContent).toContain('14:00 → Trả 16:00 (2 giờ)');
    cmp.checkInTime.set('23:00');
    fixture.detectChanges();
    expect(hint?.textContent).toContain('23:00 → Trả 01:00 (hôm sau) (2 giờ)');

    cmp.selectRentalType('Overnight');
    fixture.detectChanges();
    expect(hint?.textContent?.trim()).toBe('Nhận từ 21:00 · Trả trước 10:00 hôm sau');
    expect(el.querySelector('app-booking-date-picker output')?.textContent).toContain('Trước 10:00');

    const submitBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Tìm phòng'));
    expect(submitBtn).not.toBeUndefined();
    expect(submitBtn?.className).toContain('bg-[var(--brand-cta)]');
    expect(submitBtn?.className).toContain('hover:bg-[var(--brand-cta-hover)]');
    expect(submitBtn?.className).toContain('text-[var(--brand-cta-fg,#FFFFFF)]');
    expect(submitBtn?.className).not.toContain('text-[var(--brand-primary-fg)]');
    expect(el.innerHTML).not.toMatch(/text-\[(9|10|11)px\]/);
  });

  it('auto-advances same-day afternoon 16:30 Hourly selection to 17:00 and disables elapsed hour options (F1, F11)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-18T16:30:00+07:00'));
    try {
      const fixture = setup();
      const cmp = fixture.componentInstance;
      const el: HTMLElement = fixture.nativeElement;

      cmp.selectRentalType('Hourly');
      fixture.detectChanges();

      expect(cmp.checkInDate()).toBe('2026-10-18');
      expect(cmp.checkInTime()).toBe('17:00');

      const modeBtns = Array.from(
        el.querySelectorAll<HTMLButtonElement>('[role="group"][aria-label="Chọn hình thức lưu trú"] button')
      );
      expect(modeBtns.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);

      const options = Array.from(el.querySelectorAll<HTMLOptionElement>('select[name="bookingCheckInTime"] option'));
      const opt14 = options.find((o) => o.value === '14:00');
      const opt16 = options.find((o) => o.value === '16:00');
      const opt17 = options.find((o) => o.value === '17:00');
      expect(opt14?.disabled).toBe(true);
      expect(opt16?.disabled).toBe(true);
      expect(opt17?.disabled).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ranks Đà Lạt and TP. Đà Nẵng at the top for "Đà", defensively reclassifies Đặc khu/Đảo/Vịnh entries, and uses semantic CSS token badges (F8, F11)', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance;
    fixture.componentRef.setInput('suggestions', [
      { id: 'dak-lak', name: 'Đắk Lắk', slug: 'dak-lak', type: 'Province', provinceCode: '66', provinceName: 'Đắk Lắk' },
      { id: 'hoang-sa', name: 'Đặc khu Hoàng Sa', slug: 'dac-khu-hoang-sa', type: 'Province', provinceCode: '48', provinceName: 'TP. Đà Nẵng' },
      { id: 'vinh-ha-long', name: 'Vịnh Hạ Long', slug: 'vinh-ha-long', type: 'Province', provinceCode: '22', provinceName: 'Quảng Ninh' },
      { id: 'da-nang-zone-dup', name: 'Đà Nẵng', slug: 'da-nang-zone', type: 'TouristZone', provinceCode: '48', provinceName: '', touristZoneName: 'Đà Nẵng' },
      { id: 'cho-dem-dl', name: 'Chợ đêm Đà Lạt', slug: 'cho-dem-da-lat', type: 'Landmark', provinceCode: '68', provinceName: 'Lâm Đồng' },
      { id: 'prop-dl', name: 'LuxeStay Đà Lạt Villa', slug: 'luxestay-da-lat-villa', type: 'Property', provinceCode: '68', provinceName: 'Lâm Đồng' },
      { id: 'da-lat', name: 'Đà Lạt', slug: 'da-lat', type: 'TouristZone', provinceCode: '68', provinceName: '', touristZoneName: 'Đà Lạt' },
      { id: 'da-nang', name: 'Thành phố Đà Nẵng', slug: 'da-nang', type: 'Province', provinceCode: '48', provinceName: 'Thành phố Đà Nẵng' },
    ]);
    cmp.onDestinationInput('Đà');
    fixture.detectChanges();

    const results = cmp.filteredSuggestions();
    const topTwoNames = results.slice(0, 2).map((r) => r.name);
    expect(topTwoNames).toEqual(['Thành phố Đà Nẵng', 'Đà Lạt']);
    expect(results.some((r) => r.id === 'da-nang-zone-dup')).toBe(false);

    // No orphan leading "•" when provinceName is empty and touristZoneName equals name
    const daLatItem = results.find((r) => r.id === 'da-lat')!;
    expect(cmp.getSuggestionSubtitle(daLatItem)).toBe('Điểm đến du lịch');
    expect(cmp.getSuggestionSubtitle(daLatItem).startsWith('•')).toBe(false);

    // Clicking or mousedown on the datepicker column dismisses destination dropdown
    expect(cmp.showSuggestionsDropdown()).toBe(true);
    const datePickerEl = (fixture.nativeElement as HTMLElement).querySelector('app-booking-date-picker')!;
    datePickerEl.dispatchEvent(new window.Event('mousedown', { bubbles: true }));
    expect(cmp.showSuggestionsDropdown()).toBe(false);

    const dacKhu = results.find((r) => r.id === 'hoang-sa');
    expect(dacKhu?.type).toBe('TouristZone');

    cmp.onDestinationInput('Vịnh Hạ Long');
    fixture.detectChanges();
    expect(cmp.filteredSuggestions()[0]?.type).toBe('Landmark');

    cmp.onDestinationInput('Đà');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.innerHTML).not.toMatch(/\bbg-blue-50\b|\bbg-amber-50\b|\bbg-teal-50\b|\bbg-blue-100\b|\bbg-amber-100\b|\bbg-teal-100\b/);
    expect(cmp.getSuggestionTypePillClass('Province')).toContain('var(--brand-primary-50)');
    expect(cmp.getSuggestionTypePillClass('Landmark')).toContain('var(--status-warning-bg)');
    expect(cmp.getSuggestionTypePillClass('Property')).toContain('var(--surface-subtle)');
  });

  it('allocates lg:col-span-3 to destination and lg:col-span-5 to date-picker in Hourly mode (3 + 5 + 2 + 2 = 12) (Run-13 F7)', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;

    const mainGrid = el.querySelector('div.grid.lg\\:grid-cols-12')!;
    const gridCols = Array.from(mainGrid.children) as HTMLElement[];
    expect(gridCols.length).toBe(4);

    // Daily default: 4 + 4 + 2 + 2 = 12
    expect(gridCols[0].className).toContain('lg:col-span-4');
    expect(gridCols[1].className).toContain('lg:col-span-4');
    expect(gridCols[2].className).toContain('lg:col-span-2');
    expect(gridCols[3].className).toContain('lg:col-span-2');

    // Hourly mode: 3 + 5 + 2 + 2 = 12
    cmp.selectRentalType('Hourly');
    fixture.detectChanges();
    expect(gridCols[0].className).toContain('lg:col-span-3');
    expect(gridCols[0].className).not.toContain('lg:col-span-4');
    expect(gridCols[1].className).toContain('lg:col-span-5');
    expect(gridCols[1].className).not.toContain('lg:col-span-4');
    expect(gridCols[2].className).toContain('lg:col-span-2');
    expect(gridCols[3].className).toContain('lg:col-span-2');
  });
});

describe('FlashDealsBannerComponent (Run-13 F8)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('delegates navigation to observed (applyCode) parent handler without overwriting query params, and falls back to router.navigate only when unobserved', () => {
    TestBed.configureTestingModule({
      imports: [FlashDealsBannerComponent],
      providers: [provideRouter([])],
    });
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(FlashDealsBannerComponent);
    const cmp = fixture.componentInstance;
    const deal = { id: 'd1', code: 'LUXE20', discountBadge: '-20%' } as PromotionDealDto;

    // Case 1: Parent (BookingPage) observes applyCode -> emit only, no bare navigate overwrite
    const emitted: string[] = [];
    const sub = cmp.applyCode.subscribe((code) => emitted.push(code));
    cmp.applyDeal(deal);
    expect(emitted).toEqual(['LUXE20']);
    expect(navSpy).not.toHaveBeenCalled();

    // Case 2: Unobserved standalone banner -> falls back to /booking/explore?promoCode=LUXE20
    sub.unsubscribe();
    cmp.applyDeal(deal);
    expect(navSpy).toHaveBeenCalledWith(['/booking/explore'], {
      queryParams: { promoCode: 'LUXE20' },
    });
  });
});
