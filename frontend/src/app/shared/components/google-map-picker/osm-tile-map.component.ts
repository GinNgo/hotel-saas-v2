import { I18nService } from '../../../core/i18n/i18n.service';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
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
import { OpenFreeMapLayerComponent } from './open-free-map-layer.component';

/**
 * Interactive map with OpenStreetMap raster tiles and a lazy OpenFreeMap vector fallback.
 * No API key is needed. Each marker has one pin and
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
export const OSM_TILE_HOSTS = ['https://tile.openstreetmap.org'] as const;
const MAX_LAT = 85.05112878;

const VIETNAM_CONTOUR_POLYGONS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // Mainland Vietnam contour (Lũng Cú -> East Sea coast -> Mũi Cà Mau -> Western border -> Lũng Cú)
  [
    [23.39, 105.32],
    [22.95, 105.85],
    [22.85, 106.72],
    [21.97, 106.76],
    [21.53, 107.97],
    [20.95, 107.08],
    [20.72, 106.78],
    [20.25, 106.58],
    [19.88, 105.93],
    [18.8, 105.72],
    [18.1, 106.42],
    [17.48, 106.63],
    [17.02, 107.11],
    [16.55, 107.63],
    [16.12, 108.22],
    [15.88, 108.38],
    [15.15, 108.92],
    [14.42, 109.15],
    [13.77, 109.24],
    [12.9, 109.45],
    [12.24, 109.2],
    [11.58, 109.03],
    [10.93, 108.29],
    [10.34, 107.08],
    [10.4, 106.9],
    [9.95, 106.68],
    [9.48, 106.22],
    [9.12, 105.45],
    [8.6, 104.72],
    [9.2, 104.82],
    [10.01, 105.08],
    [10.38, 104.48],
    [10.72, 105.12],
    [10.9, 105.78],
    [11.12, 106.05],
    [11.72, 105.92],
    [11.98, 106.62],
    [12.35, 107.35],
    [13.3, 107.5],
    [14.05, 107.45],
    [14.7, 107.55],
    [15.55, 107.35],
    [16.62, 106.58],
    [17.65, 105.76],
    [18.38, 105.15],
    [19.42, 104.05],
    [20.32, 104.62],
    [20.78, 104.45],
    [21.15, 103.12],
    [22.38, 102.15],
    [22.75, 103.35],
    [22.5, 103.97],
    [22.8, 104.55],
  ],
  // Phú Quốc Island
  [
    [10.42, 103.86],
    [10.4, 104.05],
    [10.01, 104.03],
    [10.05, 103.95],
  ],
];

export interface OfflineMapAnchorCity {
  readonly id: string;
  readonly label: string;
  readonly lat: number;
  readonly lng: number;
  readonly dx: number;
  readonly dy: number;
  readonly anchor: 'start' | 'end';
}

export const VIETNAM_OFFLINE_ANCHOR_CITIES: ReadonlyArray<OfflineMapAnchorCity> = [
  { id: 'hanoi', label: 'Hà Nội', lat: 21.0285, lng: 105.8542, dx: 6, dy: 4, anchor: 'start' },
  { id: 'danang', label: 'Đà Nẵng', lat: 16.0601, lng: 108.2464, dx: 6, dy: 4, anchor: 'start' },
  { id: 'dalat', label: 'Đà Lạt', lat: 11.9404, lng: 108.4452, dx: 6, dy: 4, anchor: 'start' },
  { id: 'hcm', label: 'TP.HCM', lat: 10.7769, lng: 106.7009, dx: 6, dy: 4, anchor: 'start' },
  { id: 'phuquoc', label: 'Phú Quốc', lat: 10.1698, lng: 103.993, dx: -6, dy: 4, anchor: 'end' },
];

export function buildOsmTileUrl(zoom: number, wrappedX: number, ty: number, hostIndex = 0): string {
  const clampedIndex = Math.max(0, Math.min(OSM_TILE_HOSTS.length - 1, hostIndex));
  return `${OSM_TILE_HOSTS[clampedIndex]}/${zoom}/${wrappedX}/${ty}.png`;
}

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

function clusterHalfWidth(markers: readonly MapMarker[]): number {
  if (markers.length !== 1) {
    return 30;
  }
  const labelLen = (markers[0]?.label ?? '').trim().length;
  return Math.max(44, Math.min(104, Math.ceil((44 + labelLen * 7.5) / 2) + 8));
}

const CLUSTER_HALF_HEIGHT_PX = 26;

function boxesOverlap(
  a: { x: number; y: number; markers: readonly MapMarker[] },
  b: { x: number; y: number; markers: readonly MapMarker[] },
  radiusPx: number
): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  if (Math.hypot(dx, dy) < radiusPx) {
    return true;
  }
  return (
    Math.abs(dx) < clusterHalfWidth(a.markers) + clusterHalfWidth(b.markers) &&
    Math.abs(dy) < CLUSTER_HALF_HEIGHT_PX * 2
  );
}

/**
 * Screen-space clustering using axis-aligned pill/circle bounding boxes so wide VND price pills
 * never occlude neighboring pins or clusters.
 */
export function clusterScreenPoints(
  points: readonly { marker: MapMarker; x: number; y: number }[],
  radiusPx = 52
): MapCluster[] {
  const clusters: { sumX: number; sumY: number; x: number; y: number; markers: MapMarker[] }[] = [];
  for (const p of points) {
    const candidate = { x: p.x, y: p.y, markers: [p.marker] };
    const hit = clusters.find((c) => boxesOverlap(c, candidate, radiusPx));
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

  let merged = true;
  while (merged && clusters.length > 1) {
    merged = false;
    for (let i = 0; i < clusters.length && !merged; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        if (boxesOverlap(clusters[i], clusters[j], radiusPx)) {
          const target = clusters[i];
          const source = clusters[j];
          target.markers.push(...source.markers);
          target.sumX += source.sumX;
          target.sumY += source.sumY;
          target.x = target.sumX / target.markers.length;
          target.y = target.sumY / target.markers.length;
          clusters.splice(j, 1);
          merged = true;
          break;
        }
      }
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
        url: buildOsmTileUrl(zoom, wrappedX, ty),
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
  imports: [OpenFreeMapLayerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col relative w-full h-full' },
  template: `
    <div
      #viewport
      data-testid="osm-map-viewport"
      role="region"
      [attr.aria-label]="ariaLabel() || i18n.pick('Bản đồ vị trí', 'Location map')"
      class="relative flex-1 min-h-[11rem] w-full overflow-hidden bg-gradient-to-br from-[#FBF9F5] via-[#F3EFE6] to-[#E4EFEA] dark:from-[#13201E] dark:via-[#0F1917] dark:to-[#0B1412] select-none active:cursor-grabbing"
      [class.cursor-crosshair]="interactivePin()"
      [class.cursor-grab]="!interactivePin()"
      style="touch-action: none;"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="onPointerCancel($event)"
      (click)="onViewportClick($event)"
      (dblclick)="zoomBy(1)"
      (keydown)="onViewportKeydown($event)"
    >
      <svg
        data-testid="osm-fallback-surface"
        class="absolute inset-0 w-full h-full pointer-events-none text-stone-400/40 dark:text-stone-500/35"
        aria-hidden="true"
      >
        <defs>
          <pattern [attr.id]="gridPatternId" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M 64 0 L 0 0 0 64" fill="none" stroke="currentColor" stroke-width="0.75" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" [attr.fill]="'url(#' + gridPatternId + ')'" />
      </svg>

      @if (tileLayerState() === 'offline') {
        <svg
          data-testid="osm-vietnam-outline"
          class="absolute inset-0 w-full h-full pointer-events-none opacity-55"
          aria-hidden="true"
        >
          <path
            data-testid="osm-vietnam-coastline"
            [attr.d]="offlineVietnamPath()"
            fill="var(--surface-card)"
            fill-opacity="0.45"
            stroke="var(--border-strong)"
            stroke-width="1.25"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
          @for (anchor of offlineAnchorCities(); track anchor.id) {
            <g data-testid="osm-vietnam-anchor" [attr.transform]="'translate(' + anchor.x + ',' + anchor.y + ')'">
              <circle r="2.5" fill="var(--text-muted)" stroke="var(--surface-card)" stroke-width="1" />
              <text
                [attr.x]="anchor.dx"
                [attr.y]="anchor.dy"
                [attr.text-anchor]="anchor.anchor"
                fill="var(--text-secondary)"
                class="text-xs font-sans font-medium select-none"
              >{{ anchor.label }}</text>
            </g>
          }
        </svg>
      }

      @if (usingVectorMap()) {
        <app-open-free-map-layer
          [center]="center()"
          [zoom]="zoom()"
          [size]="size()"
          (ready)="onVectorReady()"
          (failed)="onVectorFailed()"
        />
      }

      @for (tile of renderedTiles(); track tile.key) {
        <img
          [src]="tile.url"
          alt=""
          aria-hidden="true"
          width="256"
          height="256"
          draggable="false"
          decoding="async"
          referrerpolicy="origin"
          (load)="onTileLoad(tile.key)"
          (error)="onTileError(tile.key)"
          class="absolute max-w-none pointer-events-none transition-opacity duration-200"
          [class.opacity-0]="!isTileLoaded(tile.key)"
          [style.left.px]="tile.left"
          [style.top.px]="tile.top"
          [style.width.px]="256"
          [style.height.px]="256"
        />
      }

      @if (tileLayerState() === 'probing') {
        <div
          data-testid="osm-probing-pill"
          role="status"
          aria-live="polite"
          class="pointer-events-none absolute top-2.5 left-2.5 z-30 max-w-[calc(100%-4.75rem)] px-3 py-1.5 rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <i class="pi pi-spinner pi-spin text-xs text-[var(--brand-primary)] shrink-0" aria-hidden="true"></i>
          <span>{{ i18n.pick('Đang tải bản đồ...', 'Loading map...') }}</span>
        </div>
      }

      @if (showCenterPin()) {
        @for (cluster of clusters(); track cluster.key) {
          @if (cluster.markers.length === 1) {
            <button
              type="button"
              data-testid="map-pin-marker"
              class="absolute -translate-x-1/2 -translate-y-1/2 min-h-11 max-w-[min(200px,100%-8rem)] sm:max-w-[min(260px,100%-8rem)] px-3 py-1.5 rounded-full text-xs font-bold tabular-nums shadow-md border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              [class]="cluster.markers[0].id === selectedId()
                ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-white z-20'
                : 'bg-[var(--surface-card)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] z-10'"
              [style.left.px]="cluster.x"
              [style.top.px]="cluster.y"
              [attr.aria-label]="cluster.markers[0].title"
              [attr.aria-pressed]="cluster.markers[0].id === selectedId()"
              [attr.tabindex]="cluster.key === activeClusterKey() ? 0 : -1"
              [title]="cluster.markers[0].title"
              (pointerdown)="$event.stopPropagation()"
              (dblclick)="$event.stopPropagation()"
              (focus)="focusedClusterKey.set(cluster.key)"
              (keydown)="onMarkerKeydown($event, cluster.key)"
              (click)="markerSelect.emit(cluster.markers[0].id)"
            >
              <i class="pi pi-map-marker text-xs shrink-0" aria-hidden="true"></i>
              <span class="min-w-0 truncate">{{ cluster.markers[0].label }}</span>
            </button>
          } @else {
            <button
              type="button"
              data-testid="map-cluster-marker"
              class="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full text-xs font-bold tabular-nums shadow-md border-2 border-white bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] cursor-pointer z-10 flex items-center justify-center"
              [style.left.px]="cluster.x"
              [style.top.px]="cluster.y"
              [attr.aria-label]="cluster.markers.length + i18n.pick(' cơ sở ở gần nhau, bấm để phóng to', ' nearby properties, zoom in')"
              [attr.tabindex]="cluster.key === activeClusterKey() ? 0 : -1"
              [title]="clusterTitle(cluster)"
              (pointerdown)="$event.stopPropagation()"
              (dblclick)="$event.stopPropagation()"
              (focus)="focusedClusterKey.set(cluster.key)"
              (keydown)="onMarkerKeydown($event, cluster.key)"
              (click)="onClusterClick(cluster)"
            >
              {{ cluster.markers.length }}
            </button>
          }
        }
      }

      <!-- Allow 4rem on each side of a centred pin for the 44px controls, border and inset. -->
      <div data-testid="map-zoom-controls" class="absolute top-3 right-3 z-30 flex flex-col rounded-lg overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-card)] shadow-sm">
        <button
          type="button"
          class="w-11 h-11 inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer text-base font-bold disabled:opacity-40"
          [attr.aria-label]="i18n.pick('Phóng to bản đồ', 'Zoom in')"
          [disabled]="zoom() >= maxZoom"
          (pointerdown)="$event.stopPropagation()"
          (dblclick)="$event.stopPropagation()"
          (click)="zoomBy(1)"
        >+</button>
        <button
          type="button"
          class="w-11 h-11 inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer text-base font-bold border-t border-[var(--border-subtle)] disabled:opacity-40"
          [attr.aria-label]="i18n.pick('Thu nhỏ bản đồ', 'Zoom out')"
          [disabled]="zoom() <= minZoom"
          (pointerdown)="$event.stopPropagation()"
          (dblclick)="$event.stopPropagation()"
          (click)="zoomBy(-1)"
        >−</button>
        @if (markers().length > 0) {
          <button
            type="button"
            class="w-11 h-11 inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer border-t border-[var(--border-subtle)]"
            [attr.aria-label]="i18n.pick('Xem tất cả vị trí', 'Show all locations')"
            [title]="i18n.pick('Xem tất cả vị trí', 'Show all locations')"
            (pointerdown)="$event.stopPropagation()"
            (dblclick)="$event.stopPropagation()"
            (click)="fitToMarkers()"
          >
            <i class="pi pi-expand text-xs" aria-hidden="true"></i>
          </button>
        }
      </div>

      <div
        data-testid="osm-attribution-badge"
        [class.max-sm:hidden]="tileLayerState() === 'offline'"
        [class.flex-wrap]="usingVectorMap()"
        [style.font-size.px]="usingVectorMap() && size().width < 270 ? 11 : null"
        class="absolute bottom-0 right-0 z-30 max-w-full justify-end bg-[var(--surface-card)] border-t border-l border-[var(--border-subtle)] px-2 text-xs text-[var(--text-secondary)] rounded-tl inline-flex items-center gap-1 shadow-xs"
      >
        @if (usingVectorMap()) {
          <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer"
             class="inline-flex items-center min-h-11 underline" (pointerdown)="$event.stopPropagation()">OpenFreeMap</a>
          <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer"
             class="inline-flex items-center min-h-11 underline" (pointerdown)="$event.stopPropagation()">© OpenMapTiles</a>
        }
        <a
          href="https://www.openstreetmap.org/copyright"
          aria-label="© OpenStreetMap"
          title="OpenStreetMap"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center min-h-11 px-0.5 text-[var(--text-primary)] underline font-medium hover:text-[var(--brand-primary)]"
          (pointerdown)="$event.stopPropagation()"
        >© {{ usingVectorMap() && size().width < 330 ? 'OSM' : 'OpenStreetMap' }}</a>
      </div>
    </div>

    @if (tileLayerState() === 'offline') {
      <div
        data-testid="osm-offline-pill"
        class="shrink-0 w-full px-3 py-2 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
      >
        <span class="inline-flex items-center gap-1.5 min-w-0">
          <i class="pi pi-exclamation-circle text-xs text-[var(--brand-primary)] shrink-0" aria-hidden="true"></i>
          <span class="leading-normal text-pretty">{{ offlineHint() || i18n.pick('Không tải được nền bản đồ — dùng nút Chỉ đường Google Maps', 'Map unavailable. Open directions in Google Maps.') }}</span>
        </span>
        <div class="inline-flex items-center gap-1.5 shrink-0 ml-auto">
          @if (showDirectionsFallback() && directionsUrl(); as gmapsUrl) {
            <a
              [href]="gmapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="osm-directions-link"
              (pointerdown)="$event.stopPropagation()"
              (dblclick)="$event.stopPropagation()"
              class="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
            >
              <i class="pi pi-compass text-xs" aria-hidden="true"></i>
              <span>{{ i18n.pick('Chỉ đường', 'Directions') }}</span>
            </a>
          }
          <button
            type="button"
            data-testid="osm-retry-tiles-btn"
            (pointerdown)="$event.stopPropagation()"
            (dblclick)="$event.stopPropagation()"
            (click)="retryTiles()"
            class="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
          >
            <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
            <span>{{ i18n.pick('Tải lại', 'Retry') }}</span>
          </button>
        </div>
      </div>
    }
  `,
})
export class OsmTileMapComponent {
  readonly i18n = inject(I18nService);
  private static nextInstanceId = 0;
  readonly gridPatternId = `osm-fallback-grid-${++OsmTileMapComponent.nextInstanceId}`;

  readonly markers = input<readonly MapMarker[]>([]);
  readonly selectedId = input<string | null>(null);
  readonly ariaLabel = input<string>('');
  /** Zoom used when only one marker is shown. */
  readonly singleZoom = input<number>(15);
  /** Whether to show the fallback Google Maps directions button inside the offline footer bar. */
  readonly showDirectionsFallback = input<boolean>(true);
  /** Whether clicking/tapping on the map canvas is used to pin coordinates interactively. */
  readonly interactivePin = input<boolean>(false);
  /** Whether marker pins should be rendered on the canvas (false when viewing an unpinned area). */
  readonly showCenterPin = input<boolean>(true);
  /** Custom guidance message shown in the offline footer bar when tile probing fails. */
  readonly offlineHint = input<string>('');

  readonly markerSelect = output<string>();
  readonly mapClick = output<{ lat: number; lng: number }>();

  readonly minZoom = OSM_MIN_ZOOM;
  readonly maxZoom = OSM_MAX_ZOOM;

  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private destroyed = false;

  readonly zoom = signal<number>(6);
  readonly center = signal<{ lat: number; lng: number }>({ lat: 16.0, lng: 106.5 });
  readonly size = signal<{ width: number; height: number }>({ width: 640, height: 400 });
  readonly failedTileKeys = signal<ReadonlySet<string>>(new Set());
  readonly usingVectorMap = signal(false);
  readonly tileLayerState = signal<'probing' | 'ready' | 'offline'>('probing');
  readonly focusedClusterKey = signal<string | null>(null);
  readonly probeTimeoutMs = 6500;
  readonly vectorTimeoutMs = 12000;
  private probeTimer: ReturnType<typeof setTimeout> | null = null;
  private activeProbeKey: string | null = null;
  readonly loadedTileKeys = signal<ReadonlySet<string>>(new Set());
  private readonly tileObjectCache = new Map<string, MapTile>();
  private lastTiles: MapTile[] = [];
  private lastRenderedTiles: MapTile[] = [];

  isTileLoaded(key: string): boolean {
    return this.loadedTileKeys().has(key);
  }

  onTileLoad(key: string): void {
    if (this.usingVectorMap() || this.tileLayerState() === 'offline') return;
    this.loadedTileKeys.update(keys => new Set(keys).add(key));
    if (this.tileLayerState() === 'probing') {
      this.clearProbeTimer();
      this.activeProbeKey = null;
      this.tileLayerState.set('ready');
    }
  }

  onTileError(key: string): void {
    if (this.usingVectorMap() || this.tileLayerState() === 'offline') return;
    if (this.tileLayerState() === 'probing' || !this.isOnline()) {
      this.tryVectorMap();
      return;
    }

    const failed = new Set(this.failedTileKeys()).add(key);
    this.failedTileKeys.set(failed);
    const visible = this.tiles();
    const errors = visible.filter(tile => failed.has(tile.key)).length;
    const loaded = visible.filter(tile => !failed.has(tile.key) && this.isTileLoaded(tile.key)).length;
    // A cached centre tile can succeed even when the rest of the viewport is unreachable.
    if (errors === visible.length || (errors >= 2 && loaded <= 1)) this.tryVectorMap();
  }

  private isOnline(): boolean {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  private tryVectorMap(): void {
    this.clearProbeTimer();
    this.activeProbeKey = null;
    if (!this.isOnline()) {
      this.tileLayerState.set('offline');
      return;
    }
    this.usingVectorMap.set(true);
    this.tileLayerState.set('probing');
    this.startProbeTimer();
  }

  onVectorReady(): void {
    if (!this.usingVectorMap()) return;
    this.clearProbeTimer();
    this.tileLayerState.set('ready');
  }

  onVectorFailed(): void {
    if (!this.usingVectorMap()) return;
    this.clearProbeTimer();
    this.usingVectorMap.set(false);
    this.tileLayerState.set('offline');
  }

  retryTiles(): void {
    if (!this.isOnline()) return;
    this.clearProbeTimer();
    this.activeProbeKey = null;
    this.usingVectorMap.set(false);
    this.loadedTileKeys.set(new Set());
    this.failedTileKeys.set(new Set());
    this.tileLayerState.set('probing');
    this.startProbeTimer();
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
      if (!this.destroyed && this.tileLayerState() === 'probing') {
        if (this.usingVectorMap()) {
          this.onVectorFailed();
        } else {
          this.tryVectorMap();
        }
        this.cdr.markForCheck();
      }
    }, this.usingVectorMap() ? this.vectorTimeoutMs : this.probeTimeoutMs);
  }

  private dragStart: {
    pointerId: number;
    x: number;
    y: number;
    maxDistance: number;
    centerPx: { x: number; y: number };
  } | null = null;
  private lastPointerTapAt = 0;
  private lastDragDistance = 0;
  private userMovedMap = false;
  private hasInitializedFit = false;

  private readonly validMarkers = computed<MapMarker[]>(() =>
    this.markers().filter((m) => isValidMapCoordinate(m.lat, m.lng))
  );

  readonly directionsUrl = computed<string | null>(() => {
    const valid = this.validMarkers();
    if (valid.length === 0) return null;
    const sel = this.selectedId();
    const target = (sel ? valid.find((m) => m.id === sel) : undefined) ?? valid[0];
    return `https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}`;
  });

  private readonly markersSignature = computed<string>(() =>
    this.validMarkers()
      .map((m) => `${m.id}:${m.lat.toFixed(5)},${m.lng.toFixed(5)}`)
      .join(';')
  );

  readonly tiles = computed<MapTile[]>(() => {
    const { width, height } = this.size();
    const computedTiles = computeVisibleTiles(this.center(), this.zoom(), width, height);
    const stabilized = computedTiles.map((tile) => {
      const cached = this.tileObjectCache.get(tile.key);
      if (cached && cached.left === tile.left && cached.top === tile.top) return cached;
      this.tileObjectCache.set(tile.key, tile);
      return tile;
    });
    if (
      stabilized.length === this.lastTiles.length &&
      stabilized.every((tile, index) => tile === this.lastTiles[index])
    ) {
      return this.lastTiles;
    }
    this.lastTiles = stabilized;
    return stabilized;
  });

  readonly probeTile = computed<MapTile | null>(() => {
    const currentTiles = this.tiles();
    if (currentTiles.length === 0) return null;
    if (this.activeProbeKey) {
      const existingProbe = currentTiles.find((t) => t.key === this.activeProbeKey);
      if (existingProbe) return existingProbe;
    }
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
    this.activeProbeKey = best.key;
    return best;
  });

  readonly renderedTiles = computed<MapTile[]>(() => {
    const state = this.tileLayerState();
    let next: MapTile[];
    if (state === 'offline' || this.usingVectorMap()) {
      next = [];
    } else {
      const failed = this.failedTileKeys();
      if (state === 'probing') {
        const probe = this.probeTile();
        next = probe && !failed.has(probe.key) ? [probe] : [];
      } else {
        next = this.tiles().filter((t) => !failed.has(t.key));
      }
    }
    if (
      next.length === this.lastRenderedTiles.length &&
      next.every((tile, index) => tile === this.lastRenderedTiles[index])
    ) {
      return this.lastRenderedTiles;
    }
    this.lastRenderedTiles = next;
    return next;
  });

  /** Projects geographic (lat, lng) into active viewport screen pixels aligned with zoom/pan. */
  project(lat: number, lng: number): { x: number; y: number } {
    const zoom = this.zoom();
    const { width, height } = this.size();
    const c = latLngToWorldPx(this.center().lat, this.center().lng, zoom);
    const p = latLngToWorldPx(lat, lng, zoom);
    return {
      x: Math.round((p.x - (c.x - width / 2)) * 10) / 10,
      y: Math.round((p.y - (c.y - height / 2)) * 10) / 10,
    };
  }

  readonly offlineVietnamPath = computed<string>(() =>
    VIETNAM_CONTOUR_POLYGONS.map((ring) => {
      const projected = ring.map(([lat, lng]) => this.project(lat, lng));
      return (
        projected
          .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
          .join(' ') + ' Z'
      );
    }).join(' ')
  );

  readonly offlineAnchorCities = computed<
    ReadonlyArray<OfflineMapAnchorCity & { x: number; y: number }>
  >(() =>
    VIETNAM_OFFLINE_ANCHOR_CITIES.map((city) => {
      const pt = this.project(city.lat, city.lng);
      return { ...city, x: pt.x, y: pt.y };
    })
  );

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

  readonly activeClusterKey = computed<string | null>(() => {
    const currentClusters = this.clusters();
    if (currentClusters.length === 0) return null;
    const focused = this.focusedClusterKey();
    if (focused && currentClusters.some((c) => c.key === focused)) {
      return focused;
    }
    const selected = this.selectedId();
    if (selected) {
      const match = currentClusters.find((c) => c.markers.some((m) => m.id === selected));
      if (match) return match.key;
    }
    return currentClusters[0].key;
  });

  constructor() {
    effect(() => {
      this.markersSignature();
      untracked(() => {
        if (this.interactivePin() && this.hasInitializedFit && this.validMarkers().length === 1) {
          if (!this.showCenterPin()) {
            const m = this.validMarkers()[0];
            this.center.set({ lat: m.lat, lng: m.lng });
          } else {
            this.revealMarker(this.validMarkers()[0].id);
          }
          return;
        }
        this.userMovedMap = false;
        this.fitToMarkers();
        if (this.validMarkers().length > 0) {
          this.hasInitializedFit = true;
        }
      });
    });

    effect(() => {
      const id = this.selectedId();
      if (!id) return;
      untracked(() => this.revealMarker(id));
    });

    effect(() => {
      this.tileLayerState();
      untracked(() => this.scheduleViewportRemeasure());
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
    });

    afterNextRender(() => {
      if (!this.isOnline()) {
        this.tileLayerState.set('offline');
        this.cdr.markForCheck();
      } else {
        this.startProbeTimer();
      }

      if (typeof window !== 'undefined') {
        const handleOnline = () => {
          if (!this.destroyed && this.tileLayerState() === 'offline') {
            this.retryTiles();
            this.cdr.markForCheck();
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

  onViewportKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      this.zoomBy(1);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      this.zoomBy(-1);
    }
  }

  onMarkerKeydown(event: KeyboardEvent, clusterKey: string): void {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    const currentClusters = this.clusters();
    if (currentClusters.length === 0) return;

    let targetIndex = -1;
    if (step !== 0) {
      const currentIndex = currentClusters.findIndex((c) => c.key === clusterKey);
      if (currentIndex === -1) return;
      targetIndex = (currentIndex + step + currentClusters.length) % currentClusters.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = currentClusters.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    const nextCluster = currentClusters[targetIndex];
    this.focusedClusterKey.set(nextCluster.key);
    const el = this.viewport()?.nativeElement;
    if (!el) return;
    const markerButtons = el.querySelectorAll<HTMLButtonElement>(
      '[data-testid="map-pin-marker"], [data-testid="map-cluster-marker"]'
    );
    markerButtons[targetIndex]?.focus();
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
    if (event.button !== 0 || this.isInteractiveControlTarget(event.target)) return;
    const c = this.center();
    this.dragStart = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      maxDistance: 0,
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
    const dist = Math.hypot(dx, dy);
    if (dist > start.maxDistance) {
      start.maxDistance = dist;
    }
    if (dist < 5) return;
    this.userMovedMap = true;
    const zoom = this.zoom();
    const worldSize = OSM_TILE_SIZE * Math.pow(2, zoom);
    const y = Math.max(0, Math.min(worldSize, start.centerPx.y - dy));
    this.center.set(worldPxToLatLng(start.centerPx.x - dx, y, zoom));
  }

  onPointerUp(event: PointerEvent): void {
    if (this.dragStart?.pointerId === event.pointerId) {
      const dist = Math.max(
        this.dragStart.maxDistance,
        Math.hypot(event.clientX - this.dragStart.x, event.clientY - this.dragStart.y)
      );
      this.lastDragDistance = dist;
      const target = event.currentTarget as HTMLElement | null;
      target?.releasePointerCapture?.(event.pointerId);
      this.dragStart = null;

      if (dist < 5 && event.button === 0 && !this.isInteractiveControlTarget(event.target)) {
        this.lastPointerTapAt = Date.now();
        this.emitMapClickAtClientPoint(event.clientX, event.clientY);
      }
    }
  }

  onPointerCancel(event: PointerEvent): void {
    if (this.dragStart?.pointerId === event.pointerId) {
      const target = event.currentTarget as HTMLElement | null;
      target?.releasePointerCapture?.(event.pointerId);
      this.dragStart = null;
    }
  }

  onViewportClick(event: MouseEvent): void {
    if (Date.now() - this.lastPointerTapAt < 400) {
      return;
    }
    if (this.lastDragDistance >= 5) {
      this.lastDragDistance = 0;
      return;
    }
    if (!this.isInteractiveControlTarget(event.target)) {
      this.emitMapClickAtClientPoint(event.clientX, event.clientY);
    }
  }

  private isInteractiveControlTarget(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;
    return Boolean(
      target.closest(
        'button, a, [data-testid="map-pin-marker"], [data-testid="map-cluster-marker"], [data-testid="osm-attribution-badge"]'
      )
    );
  }

  private emitMapClickAtClientPoint(clientX: number, clientY: number): void {
    const el = this.viewport()?.nativeElement;
    const rect = el?.getBoundingClientRect();
    const { width: sigW, height: sigH } = this.size();
    const width = rect && rect.width > 0 ? rect.width : sigW;
    const height = rect && rect.height > 0 ? rect.height : sigH;
    if (width <= 0 || height <= 0) return;

    const localX = rect && rect.width > 0 ? clientX - rect.left : clientX;
    const localY = rect && rect.height > 0 ? clientY - rect.top : clientY;
    const offsetX = localX - width / 2;
    const offsetY = localY - height / 2;

    const zoom = this.zoom();
    const worldSize = OSM_TILE_SIZE * Math.pow(2, zoom);
    const centerWorld = latLngToWorldPx(this.center().lat, this.center().lng, zoom);
    const targetWorldX = (((centerWorld.x + offsetX) % worldSize) + worldSize) % worldSize;
    const targetWorldY = Math.max(0, Math.min(worldSize, centerWorld.y + offsetY));
    const raw = worldPxToLatLng(targetWorldX, targetWorldY, zoom);

    const lat = Number(Math.max(-MAX_LAT, Math.min(MAX_LAT, raw.lat)).toFixed(6));
    const lng = Number(Math.max(-180, Math.min(180, raw.lng)).toFixed(6));
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      this.mapClick.emit({ lat, lng });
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

  private scheduleViewportRemeasure(): void {
    if (this.destroyed || typeof window === 'undefined') return;
    const run = () => {
      if (this.destroyed) return;
      const el = this.viewport()?.nativeElement;
      if (el) {
        this.measure(el);
      }
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(run);
    } else {
      Promise.resolve().then(run);
    }
  }

  private measure(el: HTMLElement): void {
    if (this.destroyed) return;
    const width = Math.round(el.clientWidth);
    const height = Math.round(el.clientHeight);
    if (width <= 0 || height <= 0) return;
    const prev = this.size();
    if (prev.width === width && prev.height === height) return;
    this.size.set({ width, height });
    if (!this.userMovedMap) {
      this.fitToMarkers();
    }
    this.cdr.markForCheck();
  }
}
