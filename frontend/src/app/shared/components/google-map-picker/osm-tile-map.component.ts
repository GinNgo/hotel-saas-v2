import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

/**
 * Lightweight, dependency-free slippy map rendering real OpenStreetMap raster tiles.
 * Works under the site CSP (img-src https:) without any API key; one pin per marker,
 * pins are only grouped into a cluster when they overlap on screen.
 */
export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  /** Short label rendered inside the pin (e.g. price "1.2tr"). */
  label: string;
  /** Accessible name / tooltip (e.g. property name). */
  title: string;
}

export interface MapCluster {
  key: string;
  x: number;
  y: number;
  markers: MapMarker[];
}

export interface MapTile {
  key: string;
  url: string;
  left: number;
  top: number;
}

export const OSM_TILE_SIZE = 256;
export const OSM_MIN_ZOOM = 3;
export const OSM_MAX_ZOOM = 18;
const MAX_LAT = 85.05112878;

export function isValidMapCoordinate(lat: number | null | undefined, lng: number | null | undefined): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

/** Web Mercator projection: lat/lng → absolute world pixel at the given zoom. */
export function latLngToWorldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = OSM_TILE_SIZE * Math.pow(2, zoom);
  const clampedLat = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
  const sin = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

/** Inverse Web Mercator projection. */
export function worldPxToLatLng(x: number, y: number, zoom: number): { lat: number; lng: number } {
  const scale = OSM_TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

/** Largest zoom at which every marker fits inside the viewport (minus padding). */
export function fitMarkersView(
  markers: readonly Pick<MapMarker, 'lat' | 'lng'>[],
  width: number,
  height: number,
  options: { padding?: number; singleZoom?: number; minZoom?: number; maxZoom?: number } = {}
): { zoom: number; center: { lat: number; lng: number } } | null {
  if (markers.length === 0) return null;
  const padding = options.padding ?? 48;
  const minZoom = options.minZoom ?? OSM_MIN_ZOOM;
  const maxZoom = options.maxZoom ?? 16;
  const lats = markers.map((m) => m.lat);
  const lngs = markers.map((m) => m.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  if (markers.length === 1 || (maxLat - minLat < 1e-6 && maxLng - minLng < 1e-6)) {
    return { zoom: options.singleZoom ?? 15, center: { lat: markers[0].lat, lng: markers[0].lng } };
  }

  const availW = Math.max(64, width - padding * 2);
  const availH = Math.max(64, height - padding * 2);
  let zoom = minZoom;
  for (let z = maxZoom; z >= minZoom; z--) {
    const tl = latLngToWorldPx(maxLat, minLng, z);
    const br = latLngToWorldPx(minLat, maxLng, z);
    if (br.x - tl.x <= availW && br.y - tl.y <= availH) {
      zoom = z;
      break;
    }
  }
  const tl = latLngToWorldPx(maxLat, minLng, zoom);
  const br = latLngToWorldPx(minLat, maxLng, zoom);
  return { zoom, center: worldPxToLatLng((tl.x + br.x) / 2, (tl.y + br.y) / 2, zoom) };
}

/** Greedy screen-space clustering: markers closer than `radiusPx` share one pin. */
export function clusterScreenPoints(
  points: readonly { marker: MapMarker; x: number; y: number }[],
  radiusPx = 36
): MapCluster[] {
  const clusters: { sumX: number; sumY: number; x: number; y: number; markers: MapMarker[] }[] = [];
  for (const p of points) {
    const hit = clusters.find((c) => Math.hypot(c.x - p.x, c.y - p.y) < radiusPx);
    if (hit) {
      hit.markers.push(p.marker);
      hit.sumX += p.x;
      hit.sumY += p.y;
      hit.x = hit.sumX / hit.markers.length;
      hit.y = hit.sumY / hit.markers.length;
    } else {
      clusters.push({ sumX: p.x, sumY: p.y, x: p.x, y: p.y, markers: [p.marker] });
    }
  }
  return clusters.map((c) => ({
    key: c.markers.map((m) => m.id).join('|'),
    x: c.x,
    y: c.y,
    markers: c.markers,
  }));
}

/** Visible OSM tiles for a viewport centred on `center` at integer `zoom`. */
export function computeVisibleTiles(
  center: { lat: number; lng: number },
  zoom: number,
  width: number,
  height: number
): MapTile[] {
  const n = Math.pow(2, zoom);
  const c = latLngToWorldPx(center.lat, center.lng, zoom);
  const originX = c.x - width / 2;
  const originY = c.y - height / 2;
  const x0 = Math.floor(originX / OSM_TILE_SIZE);
  const x1 = Math.floor((originX + width) / OSM_TILE_SIZE);
  const y0 = Math.max(0, Math.floor(originY / OSM_TILE_SIZE));
  const y1 = Math.min(n - 1, Math.floor((originY + height) / OSM_TILE_SIZE));
  const tiles: MapTile[] = [];
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const wrappedX = ((tx % n) + n) % n;
      tiles.push({
        key: `${zoom}/${tx}/${ty}`,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
        left: Math.round(tx * OSM_TILE_SIZE - originX),
        top: Math.round(ty * OSM_TILE_SIZE - originY),
      });
    }
  }
  return tiles;
}

@Component({
  selector: 'app-osm-tile-map',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block relative w-full h-full' },
  template: `
    <div
      #viewport
      data-testid="osm-map-viewport"
      role="region"
      [attr.aria-label]="ariaLabel()"
      class="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#ede9df] via-[#e6e2d6] to-[#dbe7ec] select-none cursor-grab active:cursor-grabbing"
      style="touch-action: none;"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="onPointerUp($event)"
      (dblclick)="zoomBy(1)"
    >
      <svg
        data-testid="osm-fallback-surface"
        class="absolute inset-0 w-full h-full pointer-events-none text-stone-400/40"
        aria-hidden="true"
      >
        <defs>
          <pattern [attr.id]="gridPatternId" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M 64 0 L 0 0 0 64" fill="none" stroke="currentColor" stroke-width="0.75" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" [attr.fill]="'url(#' + gridPatternId + ')'" />
      </svg>

      @for (tile of renderedTiles(); track tile.key) {
        @if (!failedTileKeys().has(tile.key)) {
          <img
            [src]="tile.url"
            alt=""
            aria-hidden="true"
            width="256"
            height="256"
            draggable="false"
            decoding="async"
            (load)="onTileLoad(tile.key)"
            (error)="onTileError(tile.key)"
            class="absolute max-w-none pointer-events-none"
            [style.left.px]="tile.left"
            [style.top.px]="tile.top"
            [style.width.px]="256"
            [style.height.px]="256"
          />
        }
      }

      @for (cluster of clusters(); track cluster.key) {
        @if (cluster.markers.length === 1) {
          <button
            type="button"
            data-testid="map-pin-marker"
            class="absolute -translate-x-1/2 -translate-y-full min-h-9 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums shadow-md border transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
            [class]="cluster.markers[0].id === selectedId()
              ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-white z-20'
              : 'bg-white text-slate-900 border-slate-300 hover:bg-slate-50 z-10'"
            [style.left.px]="cluster.x"
            [style.top.px]="cluster.y"
            [attr.aria-label]="cluster.markers[0].title"
            [attr.aria-pressed]="cluster.markers[0].id === selectedId()"
            [title]="cluster.markers[0].title"
            (pointerdown)="$event.stopPropagation()"
            (dblclick)="$event.stopPropagation()"
            (click)="markerSelect.emit(cluster.markers[0].id)"
          >
            <i class="pi pi-map-marker text-[10px]" aria-hidden="true"></i>
            <span>{{ cluster.markers[0].label }}</span>
          </button>
        } @else {
          <button
            type="button"
            data-testid="map-cluster-marker"
            class="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full text-xs font-bold tabular-nums shadow-md border-2 border-white bg-slate-900/85 text-white cursor-pointer z-10 flex items-center justify-center"
            [style.left.px]="cluster.x"
            [style.top.px]="cluster.y"
            [attr.aria-label]="cluster.markers.length + ' cơ sở ở gần nhau, bấm để phóng to'"
            [title]="clusterTitle(cluster)"
            (pointerdown)="$event.stopPropagation()"
            (dblclick)="$event.stopPropagation()"
            (click)="onClusterClick(cluster)"
          >
            {{ cluster.markers.length }}
          </button>
        }
      }

      <div class="absolute top-3 right-3 z-30 flex flex-col rounded-lg overflow-hidden border border-slate-300 bg-white shadow-sm">
        <button
          type="button"
          class="w-9 h-9 text-slate-800 hover:bg-slate-100 cursor-pointer text-base font-bold disabled:opacity-40"
          aria-label="Phóng to bản đồ"
          [disabled]="zoom() >= maxZoom"
          (pointerdown)="$event.stopPropagation()"
          (dblclick)="$event.stopPropagation()"
          (click)="zoomBy(1)"
        >+</button>
        <button
          type="button"
          class="w-9 h-9 text-slate-800 hover:bg-slate-100 cursor-pointer text-base font-bold border-t border-slate-200 disabled:opacity-40"
          aria-label="Thu nhỏ bản đồ"
          [disabled]="zoom() <= minZoom"
          (pointerdown)="$event.stopPropagation()"
          (dblclick)="$event.stopPropagation()"
          (click)="zoomBy(-1)"
        >−</button>
        @if (markers().length > 0) {
          <button
            type="button"
            class="w-9 h-9 text-slate-800 hover:bg-slate-100 cursor-pointer border-t border-slate-200"
            aria-label="Xem tất cả vị trí"
            title="Xem tất cả vị trí"
            (pointerdown)="$event.stopPropagation()"
            (dblclick)="$event.stopPropagation()"
            (click)="fitToMarkers()"
          >
            <i class="pi pi-expand text-xs" aria-hidden="true"></i>
          </button>
        }
      </div>

      <div class="absolute bottom-0 right-0 z-30 bg-white/85 px-2 py-0.5 text-xs text-slate-700 rounded-tl">
        ©
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          class="underline"
          (pointerdown)="$event.stopPropagation()"
        >OpenStreetMap</a>
      </div>
    </div>
  `,
})
export class OsmTileMapComponent {
  private static nextInstanceId = 0;
  readonly gridPatternId = `osm-fallback-grid-${++OsmTileMapComponent.nextInstanceId}`;

  readonly markers = input<readonly MapMarker[]>([]);
  readonly selectedId = input<string | null>(null);
  readonly ariaLabel = input<string>('Bản đồ vị trí');
  /** Zoom used when only one marker is shown. */
  readonly singleZoom = input<number>(15);

  readonly markerSelect = output<string>();

  readonly minZoom = OSM_MIN_ZOOM;
  readonly maxZoom = OSM_MAX_ZOOM;

  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly destroyRef = inject(DestroyRef);

  readonly zoom = signal<number>(6);
  readonly center = signal<{ lat: number; lng: number }>({ lat: 16.0, lng: 106.5 });
  readonly size = signal<{ width: number; height: number }>({ width: 640, height: 400 });
  readonly failedTileKeys = signal<ReadonlySet<string>>(new Set());
  readonly tileLayerState = signal<'probing' | 'ready' | 'offline'>('probing');
  readonly probeTimeoutMs = 3500;
  private probeTimer: ReturnType<typeof setTimeout> | null = null;

  onTileLoad(_key: string): void {
    this.clearProbeTimer();
    if (this.tileLayerState() === 'probing') {
      this.tileLayerState.set('ready');
    }
  }

  onTileError(key: string): void {
    const prev = this.failedTileKeys();
    const next = prev.has(key) ? prev : new Set([...prev, key]);
    if (next !== prev) {
      this.failedTileKeys.set(next);
    }

    if (this.tileLayerState() === 'probing') {
      this.clearProbeTimer();
      this.tileLayerState.set('offline');
      return;
    }

    const currentTiles = this.tiles();
    if (this.tileLayerState() === 'ready' && currentTiles.length > 0 && currentTiles.every((t) => next.has(t.key))) {
      this.tileLayerState.set('offline');
    }
  }

  private clearProbeTimer(): void {
    if (this.probeTimer !== null) {
      clearTimeout(this.probeTimer);
      this.probeTimer = null;
    }
  }

  private startProbeTimer(): void {
    this.clearProbeTimer();
    if (typeof window === 'undefined' || this.tileLayerState() !== 'probing') return;
    this.probeTimer = setTimeout(() => {
      if (this.tileLayerState() === 'probing') {
        this.tileLayerState.set('offline');
      }
    }, this.probeTimeoutMs);
  }

  private dragStart: { pointerId: number; x: number; y: number; centerPx: { x: number; y: number } } | null = null;
  private userMovedMap = false;

  private readonly validMarkers = computed<MapMarker[]>(() =>
    this.markers().filter((m) => isValidMapCoordinate(m.lat, m.lng))
  );

  private readonly markersSignature = computed<string>(() =>
    this.validMarkers()
      .map((m) => `${m.id}:${m.lat.toFixed(5)},${m.lng.toFixed(5)}`)
      .join(';')
  );

  readonly tiles = computed<MapTile[]>(() => {
    const { width, height } = this.size();
    return computeVisibleTiles(this.center(), this.zoom(), width, height);
  });

  readonly probeTile = computed<MapTile | null>(() => {
    const currentTiles = this.tiles();
    if (currentTiles.length === 0) return null;
    const { width, height } = this.size();
    const centerX = width / 2;
    const centerY = height / 2;
    let best = currentTiles[0];
    let bestDist = Infinity;
    for (const tile of currentTiles) {
      const dist = Math.hypot(tile.left + OSM_TILE_SIZE / 2 - centerX, tile.top + OSM_TILE_SIZE / 2 - centerY);
      if (dist < bestDist) {
        bestDist = dist;
        best = tile;
      }
    }
    return best;
  });

  readonly renderedTiles = computed<MapTile[]>(() => {
    const state = this.tileLayerState();
    if (state === 'offline') return [];
    const failed = this.failedTileKeys();
    if (state === 'probing') {
      const probe = this.probeTile();
      return probe && !failed.has(probe.key) ? [probe] : [];
    }
    return this.tiles().filter((t) => !failed.has(t.key));
  });

  readonly clusters = computed<MapCluster[]>(() => {
    const zoom = this.zoom();
    const { width, height } = this.size();
    const c = latLngToWorldPx(this.center().lat, this.center().lng, zoom);
    const originX = c.x - width / 2;
    const originY = c.y - height / 2;
    const points = this.validMarkers().map((marker) => {
      const p = latLngToWorldPx(marker.lat, marker.lng, zoom);
      return { marker, x: p.x - originX, y: p.y - originY };
    });
    return clusterScreenPoints(points);
  });

  constructor() {
    effect(() => {
      this.markersSignature();
      untracked(() => {
        this.userMovedMap = false;
        this.fitToMarkers();
      });
    });

    effect(() => {
      const id = this.selectedId();
      if (!id) return;
      untracked(() => this.revealMarker(id));
    });

    afterNextRender(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        this.tileLayerState.set('offline');
      } else {
        this.startProbeTimer();
      }

      if (typeof window !== 'undefined') {
        const handleOnline = () => {
          if (this.tileLayerState() === 'offline') {
            this.failedTileKeys.set(new Set());
            this.tileLayerState.set('probing');
            this.startProbeTimer();
          }
        };
        window.addEventListener('online', handleOnline);
        this.destroyRef.onDestroy(() => {
          window.removeEventListener('online', handleOnline);
          this.clearProbeTimer();
        });
      } else {
        this.destroyRef.onDestroy(() => this.clearProbeTimer());
      }

      const el = this.viewport()?.nativeElement;
      if (!el) return;
      this.measure(el);
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure(el));
      observer.observe(el);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  fitToMarkers(): void {
    const { width, height } = this.size();
    const view = fitMarkersView(this.validMarkers(), width, height, { singleZoom: this.singleZoom() });
    if (!view) return;
    this.zoom.set(view.zoom);
    this.center.set(view.center);
  }

  zoomBy(delta: number): void {
    const next = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom() + delta));
    if (next === this.zoom()) return;
    this.userMovedMap = true;
    this.zoom.set(next);
  }

  onClusterClick(cluster: MapCluster): void {
    if (this.zoom() >= this.maxZoom) {
      this.markerSelect.emit(cluster.markers[0].id);
      return;
    }
    const { width, height } = this.size();
    const view = fitMarkersView(cluster.markers, width, height, { maxZoom: this.maxZoom, singleZoom: this.maxZoom });
    this.userMovedMap = true;
    if (view) {
      this.zoom.set(Math.max(this.zoom() + 1, Math.min(this.maxZoom, view.zoom)));
      this.center.set(view.center);
    }
  }

  clusterTitle(cluster: MapCluster): string {
    return cluster.markers.map((m) => m.title).join(' · ');
  }

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    const c = this.center();
    this.dragStart = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      centerPx: latLngToWorldPx(c.lat, c.lng, this.zoom()),
    };
    const target = event.currentTarget as HTMLElement | null;
    target?.setPointerCapture?.(event.pointerId);
  }

  onPointerMove(event: PointerEvent): void {
    const start = this.dragStart;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) < 2) return;
    this.userMovedMap = true;
    const zoom = this.zoom();
    const worldSize = OSM_TILE_SIZE * Math.pow(2, zoom);
    const y = Math.max(0, Math.min(worldSize, start.centerPx.y - dy));
    this.center.set(worldPxToLatLng(start.centerPx.x - dx, y, zoom));
  }

  onPointerUp(event: PointerEvent): void {
    if (this.dragStart?.pointerId === event.pointerId) {
      const target = event.currentTarget as HTMLElement | null;
      target?.releasePointerCapture?.(event.pointerId);
      this.dragStart = null;
    }
  }

  private revealMarker(id: string): void {
    const marker = this.validMarkers().find((m) => m.id === id);
    if (!marker) return;
    const zoom = this.zoom();
    const { width, height } = this.size();
    const c = latLngToWorldPx(this.center().lat, this.center().lng, zoom);
    const p = latLngToWorldPx(marker.lat, marker.lng, zoom);
    const margin = 40;
    const inside =
      Math.abs(p.x - c.x) < width / 2 - margin && Math.abs(p.y - c.y) < height / 2 - margin;
    if (!inside) {
      this.center.set({ lat: marker.lat, lng: marker.lng });
    }
  }

  private measure(el: HTMLElement): void {
    const width = Math.round(el.clientWidth);
    const height = Math.round(el.clientHeight);
    if (width <= 0 || height <= 0) return;
    const prev = this.size();
    if (prev.width === width && prev.height === height) return;
    this.size.set({ width, height });
    if (!this.userMovedMap) {
      this.fitToMarkers();
    }
  }
}
