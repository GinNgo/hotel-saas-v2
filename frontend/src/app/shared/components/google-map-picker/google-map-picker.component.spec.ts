import '@angular/compiler';
import { SimpleChange } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GoogleMapPickerComponent } from './google-map-picker.component';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window: browser.window, document: browser.window.document, HTMLElement: browser.window.HTMLElement, Node: browser.window.Node });
}
try { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); } catch {}

describe('GoogleMapPickerComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GoogleMapPickerComponent]
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should create the component', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should initialize with default coordinates for Ho Chi Minh City', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.currentLat()).toBe(10.7769);
    expect(component.currentLng()).toBe(106.7009);
    expect(component.mapEmbedUrl()).toBeTruthy();
    expect(component.externalGoogleMapsUrl()).toContain('10.7769,106.7009');
  });

  it('should select preset and emit locationSelected', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.locationSelected, 'emit');
    const daLatPreset = component.presets.find(p => p.provinceCode === '68')!;
    expect(daLatPreset).toBeDefined();

    component.selectPreset(daLatPreset);

    expect(component.currentLat()).toBe(daLatPreset.lat);
    expect(component.currentLng()).toBe(daLatPreset.lng);
    expect(component.currentAddress()).toBe(daLatPreset.address);
    expect(emitSpy).toHaveBeenCalledWith(expect.objectContaining({
      address: daLatPreset.address,
      latitude: daLatPreset.lat,
      longitude: daLatPreset.lng,
      provinceCode: '68'
    }));
  });

  it('should filter suggestions based on query', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.onSearchQueryChange('nha trang');
    expect(component.showSuggestions()).toBe(true);
    expect(component.suggestions().length).toBeGreaterThan(0);
    expect(component.suggestions()[0].provinceName).toContain('Khánh Hòa');

    component.onSearchQueryChange('a'); // < 2 characters
    expect(component.showSuggestions()).toBe(false);
    expect(component.suggestions().length).toBe(0);
  });

  it('should apply suggestion and emit location', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.locationSelected, 'emit');
    const vungTauPreset = component.searchableCatalog.find(p => p.name.includes('Vũng Tàu') && p.provinceCode === '79')!;

    component.applySuggestion(vungTauPreset);

    expect(component.currentAddress()).toBe(vungTauPreset.address);
    expect(emitSpy).toHaveBeenCalledWith(expect.objectContaining({
      address: vungTauPreset.address,
      latitude: vungTauPreset.lat,
      longitude: vungTauPreset.lng
    }));
  });

  it('should search across all 34 Vietnam provinces including Sa Pa and Hoi An', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.onSearchQueryChange('sa pa');
    expect(component.showSuggestions()).toBe(true);
    expect(component.suggestions().some(s => s.provinceName.includes('Lào Cai') && s.lat > 22)).toBe(true);

    component.onSearchQueryChange('hoi an');
    expect(component.showSuggestions()).toBe(true);
    expect(component.suggestions().some(s => s.provinceName.includes('Đà Nẵng') && s.lat > 15 && s.lng > 108)).toBe(true);
  });

  it('should parse raw coordinates and Google Maps URLs and emit on click or Enter', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.locationSelected, 'emit');

    component.onSearchQueryChange('10.7725, 106.6980');
    expect(component.showSuggestions()).toBe(true);
    expect(component.suggestions()[0].name).toContain('Ghim tọa độ GPS');

    const enterEvent = { preventDefault: vi.fn() } as unknown as Event;
    component.onSearchEnter(enterEvent);
    expect(enterEvent.preventDefault).toHaveBeenCalled();
    expect(component.currentLat()).toBe(10.7725);
    expect(component.currentLng()).toBe(106.6980);
    expect(emitSpy).toHaveBeenCalledWith(expect.objectContaining({
      latitude: 10.7725,
      longitude: 106.6980
    }));

    component.onSearchQueryChange('https://www.google.com/maps/place/Da+Nang/@16.0601,108.2464,15z');
    expect(component.suggestions()[0].lat).toBe(16.0601);
    expect(component.suggestions()[0].lng).toBe(108.2464);
    component.applySuggestion(component.suggestions()[0]);
    expect(component.currentLat()).toBe(16.0601);
    expect(component.currentLng()).toBe(108.2464);

    component.onSearchQueryChange('https://maps.google.com/?q=11.9404,108.4452');
    expect(component.suggestions()[0].lat).toBe(11.9404);
    expect(component.suggestions()[0].lng).toBe(108.4452);

    component.onSearchQueryChange('95.0, 200.0');
    expect(component.suggestions().some(s => s.isRawCoord)).toBe(false);
  });

  it('should emit locationSelected when manual lat/lng inputs change with valid coordinates', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.locationSelected, 'emit');

    component.onManualLatChange(16.4637);
    expect(component.currentLat()).toBe(16.4637);
    expect(emitSpy).toHaveBeenLastCalledWith(expect.objectContaining({
      latitude: 16.4637,
      longitude: 106.7009
    }));

    component.onManualLngChange(107.5909);
    expect(component.currentLng()).toBe(107.5909);
    expect(emitSpy).toHaveBeenLastCalledWith(expect.objectContaining({
      latitude: 16.4637,
      longitude: 107.5909
    }));

    // Out-of-bounds input must be ignored
    component.onManualLatChange(120);
    expect(component.currentLat()).toBe(16.4637);
  });

  it('should sync updated inputs via ngOnChanges when switching branches in modal', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.initialLat = 11.9404;
    component.initialLng = 108.4452;
    component.initialAddress = '22 Bùi Thị Xuân, Đà Lạt';
    component.ngOnChanges({
      initialLat: new SimpleChange(10.7769, 11.9404, false),
      initialLng: new SimpleChange(106.7009, 108.4452, false),
      initialAddress: new SimpleChange('', '22 Bùi Thị Xuân, Đà Lạt', false)
    });

    expect(component.currentLat()).toBe(11.9404);
    expect(component.currentLng()).toBe(108.4452);
    expect(component.currentAddress()).toBe('22 Bùi Thị Xuân, Đà Lạt');
    expect(component.searchQuery()).toBe('22 Bùi Thị Xuân, Đà Lạt');
  });

  it('should locate user via 2-stage GPS fallback and show inline geoError on denial', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.locationSelected, 'emit');
    const getCurrentPosition = vi
      .fn()
      .mockImplementationOnce((_ok: PositionCallback, err: PositionErrorCallback) => {
        err({ code: 3, message: 'Timeout', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
      })
      .mockImplementationOnce((ok: PositionCallback) => {
        ok({
          coords: { latitude: 10.8231, longitude: 106.6297 }
        } as GeolocationPosition);
      });

    Object.defineProperty(globalThis.navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition }
    });

    component.useCurrentLocation();

    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(component.currentLat()).toBe(10.8231);
    expect(component.currentLng()).toBe(106.6297);
    expect(component.geoError()).toBeNull();
    expect(emitSpy).toHaveBeenCalledWith(expect.objectContaining({
      latitude: 10.8231,
      longitude: 106.6297
    }));

    // Permission denied -> inline error
    const deniedMock = vi.fn((_ok: PositionCallback, err: PositionErrorCallback) => {
      err({ code: 1, message: 'Denied', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
    });
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: deniedMock }
    });

    component.useCurrentLocation();
    expect(component.geoError()).toContain('Quyền truy cập vị trí');
  });

  it('enforces >= 12px text-xs floor, semantic contrast tokens, placeholder contrast, and overflow-safe GPS readout (F14)', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    component.onSearchQueryChange('nha trang');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.innerHTML).not.toMatch(/text-\[(9|10|11)px\]/);
    expect(host.innerHTML).not.toContain('text-slate-400');
    expect(host.innerHTML).not.toContain('text-slate-500');
    expect(host.innerHTML).not.toMatch(/\bindigo-|\bemerald-/);

    const searchInput = host.querySelector('input[type="text"]') as HTMLInputElement | null;
    expect(searchInput?.getAttribute('role')).toBe('combobox');
    expect(searchInput?.getAttribute('aria-label')).toBe('Tìm địa chỉ hoặc dán tọa độ, link Google Maps');
    expect(searchInput?.className).toContain('placeholder:text-[var(--text-muted)]');
    expect(searchInput?.className).toContain('placeholder:opacity-100');

    const clearBtn = host.querySelector('button[aria-label="Xóa tìm kiếm"]') as HTMLButtonElement | null;
    expect(clearBtn).not.toBeNull();
    expect(clearBtn?.className).toContain('min-w-11');
    expect(clearBtn?.className).toContain('min-h-11');

    const infoBar = host.querySelector('[data-testid="map-picker-info-bar"]') as HTMLElement | null;
    expect(infoBar).not.toBeNull();
    expect(infoBar?.className).not.toContain('absolute');
    expect(infoBar?.className).toContain('flex-wrap');
    // Unpinned initial state hides fake GPS readout and fake center pin (Run-13 F6 Option 2A)
    expect(host.querySelector('[data-testid="map-picker-gps-readout"]')).toBeNull();
    expect(host.querySelector('[data-testid="map-pin-marker"]')).toBeNull();
    const latInput = host.querySelector<HTMLInputElement>('#map-picker-lat');
    const lngInput = host.querySelector<HTMLInputElement>('#map-picker-lng');
    expect(latInput?.getAttribute('placeholder')).toBe('Chưa ghim');
    expect(lngInput?.getAttribute('placeholder')).toBe('Chưa ghim');
    expect(latInput?.value).toBe('');
    expect(lngInput?.value).toBe('');

    // Once pinned, GPS readout renders overflow-safely
    component.onMapCanvasClick({ lat: 12.2388, lng: 109.1967 });
    fixture.detectChanges();
    const gpsReadout = host.querySelector('[data-testid="map-picker-gps-readout"]') as HTMLElement | null;
    expect(gpsReadout).not.toBeNull();
    expect(gpsReadout?.className).toContain('text-xs');
    expect(gpsReadout?.className).toContain('text-[var(--text-secondary)]');
    expect(gpsReadout?.className).toContain('truncate');
    expect(gpsReadout?.className).toContain('max-w-full');

    // Ensures map canvas reserves >= h-72 (288px) and suppresses duplicate offline "Chỉ đường" link
    const mapEl = host.querySelector('app-osm-tile-map') as HTMLElement | null;
    expect(mapEl?.parentElement?.className).toContain('h-72');
    expect(mapEl?.parentElement?.className).toContain('sm:h-80');
    const viewport = host.querySelector('[data-testid="osm-map-viewport"]') as HTMLElement | null;
    expect(viewport?.className).toContain('min-h-[11rem]');

    // F10: <= 4 concise wrapping city presets without horizontal clipping + 2-line mobile status wrapping
    expect(component.presets.map(p => p.name)).toEqual(['TP.HCM', 'Hà Nội', 'Đà Nẵng', 'Đà Lạt']);
    const presetsRow = host.querySelector('[data-testid="map-picker-presets-row"]') as HTMLElement | null;
    expect(presetsRow?.className).toContain('flex-wrap');
    expect(presetsRow?.className).not.toContain('overflow-x-auto');
    expect(host.querySelectorAll('[data-testid="map-picker-city-preset"]').length).toBe(4);
    const statusText = host.querySelector('[data-testid="map-picker-status-text"]') as HTMLElement | null;
    expect(statusText?.className).toContain('leading-snug');
    expect(statusText?.className).toContain('text-pretty');
    expect(statusText?.className).not.toContain('truncate');
    expect(host.textContent).not.toContain('Đã ghim vị trí trên Google Maps');
  });

  it('moves pin, sets hasUserPinned, updates truthful status copy, and emits coordinates when map canvas is clicked (F5)', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const statusEl = host.querySelector('[data-testid="map-picker-status-text"]')!;
    expect(component.hasUserPinned()).toBe(false);
    expect(statusEl.textContent?.trim()).toBe(
      'Chạm lên bản đồ, dán link Google Maps hoặc tìm địa chỉ để ghim tọa độ'
    );

    const emitSpy = vi.spyOn(component.locationSelected, 'emit');
    component.onMapCanvasClick({ lat: 16.0601, lng: 108.2464 });
    fixture.detectChanges();

    expect(component.hasUserPinned()).toBe(true);
    expect(component.currentLat()).toBe(16.0601);
    expect(component.currentLng()).toBe(108.2464);
    expect(statusEl.textContent?.trim()).toContain('Đã ghim tọa độ vị trí cơ sở');
    expect(emitSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        latitude: 16.0601,
        longitude: 108.2464,
        provinceCode: '48'
      })
    );
  });

  it('pans viewCenter on focusProvinceName without pinning or emitting, closes suggestions on Escape & outside mousedown, and passes truthful offlineHint (Run-13 F6, F14)', () => {
    const fixture = TestBed.createComponent(GoogleMapPickerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.locationSelected, 'emit');
    const host = fixture.nativeElement as HTMLElement;

    // 1. Selecting a province pans viewCenter while keeping hasUserPinned=false and zero emitted coords
    component.focusProvinceName = 'Thành phố Hà Nội';
    component.ngOnChanges({
      focusProvinceName: new SimpleChange(undefined, 'Thành phố Hà Nội', false)
    });
    fixture.detectChanges();

    expect(component.hasUserPinned()).toBe(false);
    expect(component.viewCenter()).toEqual({ lat: 21.0285, lng: 105.8542 });
    expect(emitSpy).not.toHaveBeenCalled();
    expect(host.querySelector('[data-testid="map-pin-marker"]')).toBeNull();
    expect(host.querySelector('[data-testid="map-picker-gps-readout"]')).toBeNull();

    // 2. Escape and outside mousedown close open suggestions dropdown
    component.onSearchQueryChange('đà nẵng');
    fixture.detectChanges();
    expect(component.showSuggestions()).toBe(true);
    const searchInput = host.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    searchInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(component.showSuggestions()).toBe(false);

    component.onSearchQueryChange('đà lạt');
    fixture.detectChanges();
    expect(component.showSuggestions()).toBe(true);
    document.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(component.showSuggestions()).toBe(false);

    // 3. Geo error dismiss button is >= 44x44px and offline hint matches interactive picker context
    component.geoError.set('Không thể định vị.');
    fixture.detectChanges();
    const dismissGeoBtn = host.querySelector('button[aria-label="Đóng thông báo lỗi vị trí"]');
    expect(dismissGeoBtn?.className).toContain('min-w-11');
    expect(dismissGeoBtn?.className).toContain('min-h-11');

    const probeImg = host.querySelector('img[src^="https://tile.openstreetmap.org/"]');
    probeImg?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    const fallback = fixture.debugElement.query(By.css('app-open-free-map-layer'));
    expect(fallback).toBeTruthy();
    fallback.triggerEventHandler('failed');
    fixture.detectChanges();
    const offlinePill = host.querySelector('[data-testid="osm-offline-pill"]');
    expect(offlinePill?.textContent).toContain(
      'Không tải được nền bản đồ — chạm chọn trên khung phác thảo hoặc dán link Google Maps'
    );
    expect(offlinePill?.textContent).not.toContain('Chỉ đường Google Maps');
  });
});
