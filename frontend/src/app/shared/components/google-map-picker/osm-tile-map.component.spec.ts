import '@angular/compiler';
import { JSDOM } from 'jsdom';

if (typeof document === 'undefined') {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    Node: dom.window.Node,
  });
}

import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MapMarker,
  OSM_TILE_HOSTS,
  OsmTileMapComponent,
  clusterScreenPoints,
  computeVisibleTiles,
  fitMarkersView,
  isValidMapCoordinate,
  latLngToWorldPx,
  worldPxToLatLng,
} from './osm-tile-map.component';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {}

const SAIGON: MapMarker[] = [
  { id: 'a', lat: 10.7725, lng: 106.698, label: '850k', title: 'Bến Thành Hotel' },
  { id: 'b', lat: 10.8035, lng: 106.7351, label: '1.4tr', title: 'Thảo Điền Resort' },
  { id: 'c', lat: 10.7626, lng: 106.6602, label: '600k', title: 'Chợ Lớn Inn' },
  { id: 'd', lat: 10.8231, lng: 106.6297, label: '700k', title: 'Tân Bình Stay' },
  { id: 'e', lat: 10.7769, lng: 106.7009, label: '2tr', title: 'Nguyễn Huệ Suites' },
];

describe('OsmTileMapComponent geometry helpers', () => {
  it('round-trips Web Mercator projection', () => {
    const p = latLngToWorldPx(10.7725, 106.698, 12);
    const back = worldPxToLatLng(p.x, p.y, 12);
    expect(back.lat).toBeCloseTo(10.7725, 5);
    expect(back.lng).toBeCloseTo(106.698, 5);
  });

  it('rejects missing or 0,0 coordinates', () => {
    expect(isValidMapCoordinate(0, 0)).toBe(false);
    expect(isValidMapCoordinate(null, 106)).toBe(false);
    expect(isValidMapCoordinate(Number.NaN, 106)).toBe(false);
    expect(isValidMapCoordinate(10.77, 106.69)).toBe(true);
  });

  it('fits all markers inside the viewport and zooms in close for a single marker', () => {
    const view = fitMarkersView(SAIGON, 640, 440)!;
    expect(view.zoom).toBeGreaterThanOrEqual(11);
    expect(view.zoom).toBeLessThanOrEqual(14);
    const c = latLngToWorldPx(view.center.lat, view.center.lng, view.zoom);
    for (const m of SAIGON) {
      const p = latLngToWorldPx(m.lat, m.lng, view.zoom);
      expect(Math.abs(p.x - c.x)).toBeLessThanOrEqual(320);
      expect(Math.abs(p.y - c.y)).toBeLessThanOrEqual(220);
    }
    expect(fitMarkersView([SAIGON[0]], 640, 440, { singleZoom: 16 })?.zoom).toBe(16);
    expect(fitMarkersView([], 640, 440)).toBeNull();
  });

  it('clusters markers whose wide price-pill bounding boxes overlap on screen while keeping spread markers separate (F3)', () => {
    const clusters = clusterScreenPoints([
      { marker: SAIGON[0], x: 100, y: 100 },
      { marker: SAIGON[1], x: 110, y: 105 },
      { marker: SAIGON[2], x: 400, y: 300 },
    ]);
    expect(clusters).toHaveLength(2);
    expect(clusters[0].markers.map((m) => m.id)).toEqual(['a', 'b']);
    expect(clusters[1].markers.map((m) => m.id)).toEqual(['c']);

    // Wide price pill ("6.5tr") 60px horizontally and 36px vertically from an existing cluster merges so it never occludes
    const mobileOverlapClusters = clusterScreenPoints([
      { marker: SAIGON[0], x: 150, y: 150 },
      { marker: SAIGON[1], x: 152, y: 152 },
      { marker: { id: 'pill', lat: 12.2, lng: 109.2, label: '6.5tr', title: 'Coastal Villa' }, x: 210, y: 186 },
    ]);
    expect(mobileOverlapClusters).toHaveLength(1);
    expect(mobileOverlapClusters[0].markers.map((m) => m.id)).toEqual(['a', 'b', 'pill']);
  });

  it('computes OSM tile URLs covering the viewport', () => {
    const tiles = computeVisibleTiles({ lat: 10.7725, lng: 106.698 }, 13, 512, 256);
    expect(tiles.length).toBeGreaterThanOrEqual(2);
    expect(tiles.every((t) => t.url.startsWith('https://tile.openstreetmap.org/13/'))).toBe(true);
  });
});

describe('OsmTileMapComponent rendering', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('renders one pin per spread-out property, real tiles, attribution, and emits selection', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', SAIGON);
    fixture.componentRef.setInput('selectedId', 'b');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const pins = host.querySelectorAll('[data-testid="map-pin-marker"]');
    const clusters = host.querySelectorAll('[data-testid="map-cluster-marker"]');
    const pinnedCount =
      pins.length +
      Array.from(clusters).reduce((sum, el) => sum + Number(el.textContent?.trim() || 0), 0);
    expect(pinnedCount).toBe(5);
    expect(pins.length).toBeGreaterThanOrEqual(3);
    expect(host.querySelector('img[src^="https://tile.openstreetmap.org/"]')).not.toBeNull();
    expect(host.textContent).toContain('OpenStreetMap');

    let selected: string | null = null;
    fixture.componentInstance.markerSelect.subscribe((id) => (selected = id));
    (pins[0] as HTMLButtonElement).click();
    expect(selected).not.toBeNull();
  });

  it('zoom buttons change zoom within bounds', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    expect(cmp.zoom()).toBe(15);
    cmp.zoomBy(1);
    expect(cmp.zoom()).toBe(16);
    cmp.zoomBy(10);
    expect(cmp.zoom()).toBe(cmp.maxZoom);
  });

  it('tries OpenFreeMap after a failed OSM probe, then shows offline guidance if both sources fail (F1)', async () => {
    expect(OSM_TILE_HOSTS).toEqual(['https://tile.openstreetmap.org']);

    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance.probeTimeoutMs).toBe(6500);
    const initialTiles = host.querySelectorAll('img[src^="https://tile.openstreetmap.org/"]');
    expect(initialTiles.length).toBe(1);
    expect(initialTiles[0].getAttribute('referrerpolicy')).toBe('origin');
    expect(fixture.componentInstance.tileLayerState()).toBe('probing');

    // The alternative source only loads after the raster probe fails.
    initialTiles[0].dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.componentInstance.tileLayerState()).toBe('probing');
    expect(host.querySelectorAll('img')).toHaveLength(0);
    expect(host.querySelector('[data-testid="osm-offline-pill"]')).toBeNull();
    const fallback = fixture.debugElement.query(By.css('app-open-free-map-layer'));
    expect(fallback).toBeTruthy();
    fallback.triggerEventHandler('failed');
    fixture.detectChanges();

    expect(fixture.componentInstance.tileLayerState()).toBe('offline');
    expect(host.querySelectorAll('img').length).toBe(0);
    expect(host.querySelector('[data-testid="osm-fallback-surface"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="map-pin-marker"]').length).toBe(1);

    const viewport = host.querySelector('[data-testid="osm-map-viewport"]') as HTMLElement | null;
    const offlinePill = host.querySelector('[data-testid="osm-offline-pill"]') as HTMLElement | null;
    expect(viewport).not.toBeNull();
    expect(offlinePill).not.toBeNull();
    // Offline strip renders as a dedicated footer bar BELOW the map canvas, never floating over markers
    expect(viewport?.contains(offlinePill!)).toBe(false);
    expect(offlinePill?.previousElementSibling).toBe(viewport);
    expect(offlinePill?.className).not.toContain('absolute');
    expect(offlinePill?.className).toContain('border-t');
    expect(offlinePill?.textContent).toContain('Không tải được nền bản đồ — dùng nút Chỉ đường Google Maps');

    const directionsLink = offlinePill?.querySelector('[data-testid="osm-directions-link"]') as HTMLAnchorElement | null;
    const retryBtn = offlinePill?.querySelector('[data-testid="osm-retry-tiles-btn"]') as HTMLButtonElement | null;
    expect(directionsLink).not.toBeNull();
    expect(directionsLink?.getAttribute('href')).toContain('https://www.google.com/maps/dir/?api=1&destination=');
    expect(directionsLink?.className).toContain('min-h-11');
    expect(directionsLink?.className).toContain('bg-[var(--surface-card)]');
    expect(directionsLink?.className).toContain('text-[var(--text-primary)]');
    expect(retryBtn?.className).toContain('bg-[var(--surface-card)]');
    expect(retryBtn?.className).toContain('text-[var(--text-primary)]');

    // Suppresses duplicate "Chỉ đường" link when showDirectionsFallback is false
    fixture.componentRef.setInput('showDirectionsFallback', false);
    fixture.detectChanges();
    expect(offlinePill?.querySelector('[data-testid="osm-directions-link"]')).toBeNull();
    expect(offlinePill?.querySelector('[data-testid="osm-retry-tiles-btn"]')).not.toBeNull();

    // Resizing / zooming while offline emits zero new external tile requests
    fixture.componentInstance.zoomBy(1);
    fixture.detectChanges();
    expect(host.querySelectorAll('img').length).toBe(0);
  });

  it('keeps the camera and selected pin while switching sources and ignores late raster events', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.componentRef.setInput('selectedId', 'a');
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-open-free-map-layer')).toBeNull();
    const probe = cmp.probeTile()!;
    const before = cmp.center();
    const zoom = cmp.zoom();
    cmp.onTileError(probe.key);
    fixture.detectChanges();
    expect(cmp.usingVectorMap()).toBe(true);
    cmp.onTileLoad(probe.key);
    cmp.onTileError(probe.key);
    expect(cmp.tileLayerState()).toBe('probing');
    const fallback = fixture.debugElement.query(By.css('app-open-free-map-layer'));
    fallback.triggerEventHandler('ready');
    fixture.detectChanges();
    expect(cmp.tileLayerState()).toBe('ready');
    expect(cmp.center()).toEqual(before);
    expect(cmp.zoom()).toBe(zoom);
    expect(host.querySelector('[data-testid="map-pin-marker"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('[data-testid="osm-probing-pill"]')).toBeNull();
    expect(host.querySelectorAll('[data-testid="osm-attribution-badge"] a')).toHaveLength(3);
    cmp.zoomBy(1);
    fixture.detectChanges();
    expect(cmp.zoom()).toBe(zoom + 1);
    expect(host.querySelectorAll('img')).toHaveLength(0);
    fallback.triggerEventHandler('failed');
    fixture.detectChanges();
    expect(cmp.tileLayerState()).toBe('offline');
    expect(host.querySelector('app-open-free-map-layer')).toBeNull();
  });

  it('skips the vector download when offline and retries the primary source when connectivity returns', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    // Run the afterNextRender hook that registers the online listener.
    TestBed.tick();
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    try {
      cmp.onTileError(cmp.probeTile()!.key);
      fixture.detectChanges();
      expect(cmp.tileLayerState()).toBe('offline');
      expect(cmp.usingVectorMap()).toBe(false);
      expect(cmp.renderedTiles()).toHaveLength(0);

      online.mockReturnValue(true);
      window.dispatchEvent(new Event('online'));
      fixture.detectChanges();
      expect(cmp.tileLayerState()).toBe('probing');
      expect(cmp.renderedTiles()).toHaveLength(1);
      cmp.onTileLoad(cmp.probeTile()!.key);
      expect(cmp.tileLayerState()).toBe('ready');
      expect(cmp.usingVectorMap()).toBe(false);
    } finally {
      online.mockRestore();
    }
  });

  it('expands from single probe tile to full viewport tile grid once probe loads', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const probeTiles = host.querySelectorAll('img[src^="https://tile.openstreetmap.org/"]');
    expect(probeTiles.length).toBe(1);
    expect(fixture.componentInstance.tileLayerState()).toBe('probing');

    probeTiles[0].dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(fixture.componentInstance.tileLayerState()).toBe('ready');
    expect(host.querySelectorAll('img[src^="https://tile.openstreetmap.org/"]').length).toBe(
      fixture.componentInstance.tiles().length
    );
    expect(fixture.componentInstance.tiles().length).toBeGreaterThan(1);
  });

  it('falls back after a stalled probe, then goes offline if the vector map also stalls', async () => {
    vi.useFakeTimers();
    try {
      await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
      const fixture = TestBed.createComponent(OsmTileMapComponent);
      fixture.componentRef.setInput('markers', [SAIGON[0]]);
      fixture.detectChanges();
      await Promise.resolve();

      expect(fixture.componentInstance.tileLayerState()).toBe('probing');
      vi.advanceTimersByTime(fixture.componentInstance.probeTimeoutMs + 50);
      fixture.detectChanges();
      expect(fixture.componentInstance.usingVectorMap()).toBe(true);
      expect(fixture.componentInstance.tileLayerState()).toBe('probing');
      vi.advanceTimersByTime(fixture.componentInstance.vectorTimeoutMs);
      fixture.detectChanges();

      expect(fixture.componentInstance.tileLayerState()).toBe('offline');
      expect((fixture.nativeElement as HTMLElement).querySelectorAll('img[src^="https://tile.openstreetmap.org/"]').length).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('enforces >= 44px touch targets on map controls, pins, clusters, and OSM attribution link (F9)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [
      { id: '1', lat: 10.7725, lng: 106.698, label: 'An Lâm Retreats Saigon River Sanctuary & Spa', title: 'An Lâm Retreats' },
      { id: '2', lat: 10.7726, lng: 106.6981, label: '900k', title: 'Cluster A' },
      { id: '3', lat: 10.9, lng: 106.8, label: '1.2tr', title: 'Standalone B' },
    ]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const zoomIn = host.querySelector('button[aria-label="Phóng to bản đồ"]') as HTMLButtonElement;
    const zoomOut = host.querySelector('button[aria-label="Thu nhỏ bản đồ"]') as HTMLButtonElement;
    const fitBtn = host.querySelector('button[aria-label="Xem tất cả vị trí"]') as HTMLButtonElement;
    const pinBtn = host.querySelector('[data-testid="map-pin-marker"]') as HTMLButtonElement;
    const clusterBtn = host.querySelector('[data-testid="map-cluster-marker"]') as HTMLButtonElement;
    const osmLink = host.querySelector('a[href="https://www.openstreetmap.org/copyright"]') as HTMLAnchorElement;

    expect(zoomIn.className).toContain('w-11');
    expect(zoomIn.className).toContain('h-11');
    expect(zoomOut.className).toContain('w-11');
    expect(zoomOut.className).toContain('h-11');
    expect(fitBtn.className).toContain('w-11');
    expect(fitBtn.className).toContain('h-11');
    expect(pinBtn.className).toContain('min-h-11');
    expect(clusterBtn.className).toContain('w-11');
    expect(clusterBtn.className).toContain('h-11');
    expect(osmLink.className).toContain('min-h-11');
  });

  it('stabilizes tile object references across resizes and switches to vectors if surrounding tiles fail after a cached probe (F12)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    const host = fixture.nativeElement as HTMLElement;

    const firstProbeRef = cmp.probeTile();
    const firstImgEl = host.querySelector('img[src^="https://tile.openstreetmap.org/"]');
    expect(firstProbeRef).not.toBeNull();
    expect(firstImgEl).not.toBeNull();

    // Resizing viewport during probing keeps the same probe tile key/url and reuses the exact DOM <img> element
    cmp.size.set({ width: 700, height: 400 });
    fixture.detectChanges();
    expect(cmp.probeTile()?.key).toBe(firstProbeRef?.key);
    expect(cmp.probeTile()?.url).toBe(firstProbeRef?.url);
    expect(host.querySelector('img[src^="https://tile.openstreetmap.org/"]')).toBe(firstImgEl);

    // Probe succeeds (e.g. cached), moving into ready state
    const probeImg = host.querySelector('img[src^="https://tile.openstreetmap.org/"]')!;
    probeImg.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(cmp.tileLayerState()).toBe('ready');

    const readyTilesBefore = cmp.tiles();
    // Same size/center/zoom keeps exact array and tile object identity
    cmp.size.set({ width: 700, height: 400 });
    expect(cmp.tiles()).toBe(readyTilesBefore);

    // A cached centre tile must not hide DNS failure.
    const imgs = Array.from(host.querySelectorAll('img[src^="https://tile.openstreetmap.org/"]'));
    expect(imgs.length).toBeGreaterThan(2);
    imgs[1].dispatchEvent(new Event('error'));
    imgs[2].dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(cmp.usingVectorMap()).toBe(true);
    expect(cmp.tileLayerState()).toBe('probing');
    expect(host.querySelectorAll('img').length).toBe(0);
  });

  it('implements roving tabindex, arrow-key navigation across markers, and +/- keyboard zoom (F12)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [
      { id: 'a', lat: 10.72, lng: 106.62, label: '850k', title: 'Marker A' },
      { id: 'b', lat: 10.78, lng: 106.7, label: '1.4tr', title: 'Marker B' },
      { id: 'c', lat: 10.84, lng: 106.78, label: '600k', title: 'Marker C' },
    ]);
    fixture.componentRef.setInput('selectedId', 'b');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const viewport = host.querySelector('[data-testid="osm-map-viewport"]') as HTMLElement;
    const markers = Array.from(
      host.querySelectorAll<HTMLButtonElement>('[data-testid="map-pin-marker"], [data-testid="map-cluster-marker"]')
    );
    expect(markers).toHaveLength(3);
    expect(markers.map((m) => m.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);

    // ArrowRight moves focus & roving tabindex from B -> C
    markers[1].focus();
    markers[1].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(markers[2]);
    expect(markers.map((m) => m.getAttribute('tabindex'))).toEqual(['-1', '-1', '0']);

    // ArrowDown wraps from C -> A
    markers[2].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(markers[0]);
    expect(markers.map((m) => m.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);

    // ArrowLeft wraps back from A -> C, and ArrowUp moves C -> B
    markers[0].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(markers[2]);

    markers[2].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(markers[1]);
    expect(markers.map((m) => m.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);

    // Keyboard zoom via +, =, and - on the viewport container
    const initialZoom = fixture.componentInstance.zoom();
    viewport.dispatchEvent(new window.KeyboardEvent('keydown', { key: '+', bubbles: true }));
    expect(fixture.componentInstance.zoom()).toBe(initialZoom + 1);

    viewport.dispatchEvent(new window.KeyboardEvent('keydown', { key: '=', bubbles: true }));
    expect(fixture.componentInstance.zoom()).toBe(initialZoom + 2);

    viewport.dispatchEvent(new window.KeyboardEvent('keydown', { key: '-', bubbles: true }));
    expect(fixture.componentInstance.zoom()).toBe(initialZoom + 1);
  });

  it('defaults roving tabindex=0 to the first marker when selectedId is null (F12)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [
      { id: 'a', lat: 10.72, lng: 106.62, label: '850k', title: 'Marker A' },
      { id: 'b', lat: 10.84, lng: 106.78, label: '1.4tr', title: 'Marker B' },
    ]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const markers = Array.from(
      host.querySelectorAll<HTMLButtonElement>('[data-testid="map-pin-marker"], [data-testid="map-cluster-marker"]')
    );
    expect(markers.map((m) => m.getAttribute('tabindex'))).toEqual(['0', '-1']);
  });

  it('keeps unloaded tile <img> opacity-0 until load fires, removes failed tiles, shows offline guidance + min-h-11 retry button without "Bản đồ khu vực", and retries probing on click (F5)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const probeImg = host.querySelector('img[src^="https://tile.openstreetmap.org/"]') as HTMLImageElement;
    expect(probeImg).not.toBeNull();
    expect(probeImg.classList.contains('opacity-0')).toBe(true);
    expect(probeImg.className).toContain('transition-opacity');
    expect(host.querySelector('[data-testid="osm-offline-pill"]')).toBeNull();

    probeImg.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(probeImg.classList.contains('opacity-0')).toBe(false);
    expect(fixture.componentInstance.tileLayerState()).toBe('ready');

    const readyImgs = Array.from(host.querySelectorAll<HTMLImageElement>('img[src^="https://tile.openstreetmap.org/"]'));
    const unloadedTileImg = readyImgs.find((img) => img !== probeImg)!;
    expect(unloadedTileImg).toBeDefined();
    expect(unloadedTileImg.classList.contains('opacity-0')).toBe(true);

    const beforeCount = readyImgs.length;
    unloadedTileImg.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(host.querySelectorAll('img').length).toBe(beforeCount - 1);

    const secondFailedImg = Array.from(host.querySelectorAll<HTMLImageElement>('img'))
      .find((img) => img !== probeImg)!;
    secondFailedImg.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    const fallback = fixture.debugElement.query(By.css('app-open-free-map-layer'));
    expect(fallback).toBeTruthy();
    fallback.triggerEventHandler('failed');
    fixture.detectChanges();

    expect(fixture.componentInstance.tileLayerState()).toBe('offline');
    const offlinePill = host.querySelector('[data-testid="osm-offline-pill"]');
    expect(offlinePill).not.toBeNull();
    expect(offlinePill?.textContent).toContain('Không tải được nền bản đồ — dùng nút Chỉ đường Google Maps');
    expect(offlinePill?.textContent).not.toContain('Bản đồ khu vực');

    const retryBtn = offlinePill?.querySelector('[data-testid="osm-retry-tiles-btn"]') as HTMLButtonElement | null;
    expect(retryBtn).not.toBeNull();
    expect(retryBtn?.className).toContain('min-h-11');
    expect(retryBtn?.textContent).toContain('Tải lại');

    retryBtn?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.tileLayerState()).toBe('probing');
    expect(host.querySelector('[data-testid="osm-offline-pill"]')).toBeNull();
    expect(host.querySelector('[data-testid="osm-probing-pill"]')?.textContent).toContain('Đang tải bản đồ...');
    expect(host.querySelectorAll('img[src^="https://tile.openstreetmap.org/"]').length).toBe(1);
  });

  it('shows non-blocking top-left probing status pill while tileLayerState is probing and hides it once ready or offline (F12, F17)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const probingPill = host.querySelector('[data-testid="osm-probing-pill"]');
    expect(probingPill).not.toBeNull();
    expect(probingPill?.getAttribute('role')).toBe('status');
    expect(probingPill?.className).toContain('pointer-events-none');
    expect(probingPill?.className).toContain('top-2.5');
    expect(probingPill?.className).toContain('left-2.5');
    expect(probingPill?.className).not.toContain('bottom-2');
    expect(probingPill?.textContent).toContain('Đang tải bản đồ...');

    const probeImg = host.querySelector('img[src^="https://tile.openstreetmap.org/"]') as HTMLImageElement;
    probeImg.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(fixture.componentInstance.tileLayerState()).toBe('ready');
    expect(host.querySelector('[data-testid="osm-probing-pill"]')).toBeNull();
  });

  it('projects stylized Vietnam SVG coastline and 5 anchor cities behind markers when offline and realigns on zoom/pan (F17)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', SAIGON);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const cmp = fixture.componentInstance;
    expect(host.querySelector('[data-testid="osm-vietnam-outline"]')).toBeNull();

    const probeImg = host.querySelector('img[src^="https://tile.openstreetmap.org/"]') as HTMLImageElement;
    probeImg.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    const fallback = fixture.debugElement.query(By.css('app-open-free-map-layer'));
    expect(fallback).toBeTruthy();
    fallback.triggerEventHandler('failed');
    fixture.detectChanges();

    expect(cmp.tileLayerState()).toBe('offline');
    const outlineSvg = host.querySelector('[data-testid="osm-vietnam-outline"]') as SVGElement | null;
    expect(outlineSvg).not.toBeNull();
    expect(outlineSvg?.getAttribute('aria-hidden')).toBe('true');
    expect(outlineSvg?.getAttribute('class')).toContain('pointer-events-none');
    expect(outlineSvg?.getAttribute('class')).toContain('opacity-55');

    const coastline = outlineSvg?.querySelector('[data-testid="osm-vietnam-coastline"]');
    expect(coastline?.getAttribute('stroke')).toBe('var(--border-strong)');
    const pathBeforeZoom = coastline?.getAttribute('d') ?? '';
    expect(pathBeforeZoom.startsWith('M ')).toBe(true);

    const anchors = Array.from(outlineSvg?.querySelectorAll('[data-testid="osm-vietnam-anchor"]') ?? []);
    expect(anchors.map((a) => a.textContent?.trim())).toEqual([
      'Hà Nội',
      'Đà Nẵng',
      'Đà Lạt',
      'TP.HCM',
      'Phú Quốc',
    ]);

    const hanoiBefore = cmp.project(21.0285, 105.8542);
    cmp.zoomBy(1);
    fixture.detectChanges();
    const hanoiAfter = cmp.project(21.0285, 105.8542);
    expect(coastline?.getAttribute('d')).not.toBe(pathBeforeZoom);
    expect(hanoiAfter).not.toEqual(hanoiBefore);
  });

  it('emits mapClick with Web Mercator { lat, lng } on stationary tap/click (<5px) but ignores drags (>=5px) and control clicks (F5)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [{ id: 'picker', lat: 10.7769, lng: 106.7009, label: 'Pin', title: 'Pin' }]);
    fixture.componentRef.setInput('interactivePin', true);
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    cmp.size.set({ width: 640, height: 400 });
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const viewport = host.querySelector('[data-testid="osm-map-viewport"]') as HTMLElement;
    expect(viewport.classList.contains('cursor-crosshair')).toBe(true);

    const clicks: Array<{ lat: number; lng: number }> = [];
    cmp.mapClick.subscribe((pt) => clicks.push(pt));

    // 1. Stationary tap 100px east and 60px north of viewport center (320, 200) -> (420, 140)
    cmp.onPointerDown({
      button: 0,
      pointerId: 1,
      clientX: 420,
      clientY: 140,
      target: viewport,
      currentTarget: viewport
    } as unknown as PointerEvent);
    cmp.onPointerUp({
      button: 0,
      pointerId: 1,
      clientX: 421,
      clientY: 141,
      target: viewport,
      currentTarget: viewport
    } as unknown as PointerEvent);

    expect(clicks).toHaveLength(1);
    expect(clicks[0].lng).toBeGreaterThan(106.7009);
    expect(clicks[0].lat).toBeGreaterThan(10.7769);

    // 2. Drag pan (>= 5px) must NOT emit mapClick
    cmp.onPointerDown({
      button: 0,
      pointerId: 2,
      clientX: 300,
      clientY: 200,
      target: viewport,
      currentTarget: viewport
    } as unknown as PointerEvent);
    cmp.onPointerMove({
      button: 0,
      pointerId: 2,
      clientX: 340,
      clientY: 230,
      target: viewport,
      currentTarget: viewport
    } as unknown as PointerEvent);
    cmp.onPointerUp({
      button: 0,
      pointerId: 2,
      clientX: 340,
      clientY: 230,
      target: viewport,
      currentTarget: viewport
    } as unknown as PointerEvent);

    expect(clicks).toHaveLength(1);

    // 3. Clicking zoom button or pin marker must NOT emit mapClick
    const zoomInBtn = host.querySelector('button[aria-label="Phóng to bản đồ"]') as HTMLButtonElement;
    zoomInBtn.click();
    const pinBtn = host.querySelector('[data-testid="map-pin-marker"]') as HTMLButtonElement;
    pinBtn.click();
    expect(clicks).toHaveLength(1);
  });

  it('hides marker pin when showCenterPin is false while still recentering camera on marker updates, and renders custom offlineHint (Run-13 F6, F14)', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [{ id: 'picker', lat: 10.7769, lng: 106.7009, label: 'Pin', title: 'Pin' }]);
    fixture.componentRef.setInput('interactivePin', true);
    fixture.componentRef.setInput('showCenterPin', false);
    fixture.componentRef.setInput(
      'offlineHint',
      'Không tải được nền bản đồ — chạm chọn trên khung phác thảo hoặc dán link Google Maps'
    );
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const cmp = fixture.componentInstance;
    expect(host.querySelector('[data-testid="map-pin-marker"]')).toBeNull();
    expect(cmp.center()).toEqual({ lat: 10.7769, lng: 106.7009 });

    // Panning camera to Hanoi via updated virtual marker keeps pin hidden while updating center
    fixture.componentRef.setInput('markers', [{ id: 'picker', lat: 21.0285, lng: 105.8542, label: 'Pin', title: 'Pin' }]);
    fixture.detectChanges();
    expect(cmp.center()).toEqual({ lat: 21.0285, lng: 105.8542 });
    expect(host.querySelector('[data-testid="map-pin-marker"]')).toBeNull();

    // Custom offlineHint renders when tile probe errors
    host.querySelector('img[src^="https://tile.openstreetmap.org/"]')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    const fallback = fixture.debugElement.query(By.css('app-open-free-map-layer'));
    expect(fallback).toBeTruthy();
    fallback.triggerEventHandler('failed');
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="osm-offline-pill"]')?.textContent).toContain(
      'Không tải được nền bản đồ — chạm chọn trên khung phác thảo hoặc dán link Google Maps'
    );
  });
});
