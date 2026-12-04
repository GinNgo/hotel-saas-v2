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
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, describe, expect, it } from 'vitest';
import {
  MapMarker,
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

  it('only clusters markers that overlap on screen', () => {
    const clusters = clusterScreenPoints([
      { marker: SAIGON[0], x: 100, y: 100 },
      { marker: SAIGON[1], x: 110, y: 105 },
      { marker: SAIGON[2], x: 400, y: 300 },
    ]);
    expect(clusters).toHaveLength(2);
    expect(clusters[0].markers.map((m) => m.id)).toEqual(['a', 'b']);
    expect(clusters[1].markers.map((m) => m.id)).toEqual(['c']);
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

  it('hides failed tile <img> elements on error while keeping the fallback surface and pins crisp', async () => {
    await TestBed.configureTestingModule({ imports: [OsmTileMapComponent] }).compileComponents();
    const fixture = TestBed.createComponent(OsmTileMapComponent);
    fixture.componentRef.setInput('markers', [SAIGON[0]]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const initialTiles = host.querySelectorAll('img[src^="https://tile.openstreetmap.org/"]');
    expect(initialTiles.length).toBe(1);
    expect(fixture.componentInstance.tileLayerState()).toBe('probing');

    // Simulate transient DNS / rate-limit error on probe tile -> immediate offline circuit-breaker
    initialTiles.forEach((img) => img.dispatchEvent(new Event('error')));
    fixture.detectChanges();

    expect(fixture.componentInstance.tileLayerState()).toBe('offline');
    expect(host.querySelectorAll('img[src^="https://tile.openstreetmap.org/"]').length).toBe(0);
    expect(host.querySelector('[data-testid="osm-fallback-surface"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="map-pin-marker"]').length).toBe(1);

    // Resizing / zooming while offline emits zero new external tile requests
    fixture.componentInstance.zoomBy(1);
    fixture.detectChanges();
    expect(host.querySelectorAll('img[src^="https://tile.openstreetmap.org/"]').length).toBe(0);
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

  it('trips circuit-breaker to offline if probe tile times out without loading', async () => {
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

      expect(fixture.componentInstance.tileLayerState()).toBe('offline');
      expect((fixture.nativeElement as HTMLElement).querySelectorAll('img[src^="https://tile.openstreetmap.org/"]').length).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
