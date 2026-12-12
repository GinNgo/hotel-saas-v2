import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { removeVietnameseAccents } from '../../../core/models/location.model';
import { VIETNAM_34_PROVINCES } from '../../../core/data/vietnam-provinces.data';
import { LocationService } from '../../../core/services/location.service';
import { LoadingOverlayService } from '../../../core/services/loading-overlay.service';
import { MapMarker, OsmTileMapComponent } from './osm-tile-map.component';

export interface LocationPickerResult {
  address: string;
  latitude: number;
  longitude: number;
  provinceName?: string;
  provinceCode?: string;
  placeName?: string;
}

interface PopularLocationPreset {
  name: string;
  provinceName: string;
  provinceCode: string;
  address: string;
  lat: number;
  lng: number;
  keywords?: string;
  isRawCoord?: boolean;
}

const PROVINCE_COORDINATES: Readonly<Record<string, { lat: number; lng: number }>> = {
  hanoi: { lat: 21.0285, lng: 105.8542 },
  caobang: { lat: 22.8535, lng: 106.7224 },
  tuyenquang: { lat: 21.8236, lng: 105.2142 },
  dienbien: { lat: 21.3860, lng: 103.0230 },
  laichau: { lat: 22.3964, lng: 103.4582 },
  sonla: { lat: 20.8400, lng: 104.6431 },
  laocai: { lat: 22.3364, lng: 103.8438 },
  thainguyen: { lat: 21.5942, lng: 105.8482 },
  langson: { lat: 21.8537, lng: 106.7615 },
  quangninh: { lat: 20.9599, lng: 107.0425 },
  bacninh: { lat: 21.1861, lng: 106.0763 },
  phutho: { lat: 21.3227, lng: 105.4020 },
  haiphong: { lat: 20.7278, lng: 107.0482 },
  hungyen: { lat: 20.6464, lng: 106.0511 },
  ninhbinh: { lat: 20.2506, lng: 105.9745 },
  thanhhoa: { lat: 19.8067, lng: 105.7852 },
  nghean: { lat: 18.6796, lng: 105.6813 },
  hatinh: { lat: 18.3428, lng: 105.9057 },
  quangtri: { lat: 17.5526, lng: 106.2835 },
  hue: { lat: 16.4637, lng: 107.5909 },
  danang: { lat: 16.0601, lng: 108.2464 },
  quangngai: { lat: 15.3822, lng: 109.1180 },
  khanhhoa: { lat: 12.2388, lng: 109.1967 },
  gialai: { lat: 13.7830, lng: 109.2197 },
  daklak: { lat: 12.6667, lng: 108.0500 },
  lamdong: { lat: 11.9404, lng: 108.4452 },
  dongnai: { lat: 10.9574, lng: 106.8427 },
  hcm: { lat: 10.7725, lng: 106.6980 },
  tayninh: { lat: 11.3736, lng: 106.1763 },
  dongthap: { lat: 10.2921, lng: 105.7586 },
  vinhlong: { lat: 10.2537, lng: 105.9722 },
  angiang: { lat: 10.1698, lng: 103.9930 },
  cantho: { lat: 10.0452, lng: 105.7469 },
  camau: { lat: 8.6061, lng: 104.7250 }
};

@Component({
  selector: 'app-google-map-picker',
  standalone: true,
  imports: [CommonModule, FormsModule, OsmTileMapComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host input::placeholder {
        color: var(--text-muted);
        opacity: 1;
      }
    `
  ],
  template: `
    <div class="space-y-3">
      <!-- Search Input Bar with Google Maps Icon -->
      <div class="relative">
        <div class="relative flex items-center">
          <span class="absolute left-3 text-[var(--status-danger-fg)] flex items-center pointer-events-none">
            <i class="pi pi-map-marker text-base" aria-hidden="true"></i>
          </span>
          <input
            #searchBox
            type="text"
            role="combobox"
            aria-label="Tìm địa chỉ hoặc dán tọa độ, link Google Maps"
            aria-autocomplete="list"
            [attr.aria-expanded]="suggestions().length > 0 && showSuggestions()"
            [attr.aria-controls]="suggestions().length > 0 && showSuggestions() ? suggestionsListId : null"
            [ngModel]="searchQuery()"
            (ngModelChange)="onSearchQueryChange($event)"
            (keydown.enter)="onSearchEnter($event)"
            (keydown.escape)="onSearchEscape($event)"
            [ngModelOptions]="{standalone: true}"
            placeholder="Tìm 34 tỉnh/khu du lịch, dán tọa độ (10.77, 106.69) hoặc link Google Maps..."
            class="w-full min-h-11 pl-9 pr-28 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:opacity-100 border border-[var(--border-strong)] rounded-xl bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--focus-ring)] shadow-2xs transition-all"
          />
          <div class="absolute right-1.5 flex items-center gap-1">
            @if (searchQuery()) {
              <button
                type="button"
                (click)="clearSearch()"
                class="min-w-11 min-h-11 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-full cursor-pointer"
                title="Xóa tìm kiếm"
                aria-label="Xóa tìm kiếm"
              >
                <i class="pi pi-times text-xs" aria-hidden="true"></i>
              </button>
            }
            <span class="text-xs font-bold px-2 py-1 rounded-md bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              Maps
            </span>
          </div>
        </div>

        <!-- Autocomplete Suggestions Dropdown -->
        @if (suggestions().length > 0 && showSuggestions()) {
          <div
            [id]="suggestionsListId"
            role="listbox"
            aria-label="Gợi ý địa điểm bản đồ"
            class="absolute z-50 left-0 right-0 mt-1 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl shadow-xl overflow-hidden divide-y divide-[var(--border-subtle)] max-h-56 overflow-y-auto"
          >
            @for (sug of suggestions(); track sug.name + '-' + sug.lat + '-' + sug.lng) {
              <button
                type="button"
                role="option"
                (click)="applySuggestion(sug)"
                class="w-full min-h-11 text-left p-2.5 text-xs hover:bg-[var(--surface-subtle)] transition-colors flex items-start gap-2.5 cursor-pointer"
              >
                <i class="pi pi-map-marker text-[var(--status-danger-fg)] mt-0.5 shrink-0 text-xs" aria-hidden="true"></i>
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-[var(--text-primary)] truncate">{{ sug.name }}</div>
                  <div class="text-xs text-[var(--text-secondary)] truncate">{{ sug.address }}</div>
                </div>
                <span class="text-xs px-2 py-1 bg-[var(--surface-subtle)] text-[var(--text-secondary)] rounded-md shrink-0">
                  {{ sug.provinceName }}
                </span>
              </button>
            }
          </div>
        }
      </div>

      <!-- Quick Location Presets & GPS Row -->
      <div data-testid="map-picker-presets-row" class="flex flex-wrap items-center gap-1.5 text-xs">
        <button
          type="button"
          (click)="useCurrentLocation()"
          [disabled]="locatingGps()"
          class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--status-success-bg)] hover:opacity-90 text-[var(--status-success-fg)] border border-[var(--status-success-border)] text-xs font-semibold shrink-0 transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          @if (locatingGps()) {
            <i class="pi pi-spin pi-spinner text-xs" aria-hidden="true"></i>
            <span>Đang định vị...</span>
          } @else {
            <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
            <span>Vị trí hiện tại</span>
          }
        </button>
        <span class="text-xs text-[var(--text-secondary)] shrink-0 font-medium inline-flex items-center gap-1 ml-1 whitespace-nowrap">
          <i class="pi pi-bolt text-[var(--status-warning-fg)] text-xs" aria-hidden="true"></i>
          <span>Gợi ý nhanh:</span>
        </span>
        @for (preset of presets; track preset.name) {
          <button
            type="button"
            data-testid="map-picker-city-preset"
            (click)="selectPreset(preset)"
            class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--brand-primary-50)] hover:text-[var(--brand-primary)] text-[var(--text-primary)] text-xs font-medium shrink-0 transition-colors border border-[var(--border-subtle)] cursor-pointer whitespace-nowrap"
          >
            {{ preset.name }}
          </button>
        }
      </div>

      @if (geoError()) {
        <div role="alert" class="text-xs text-[var(--status-danger-fg)] bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] rounded-lg pl-3 pr-1 py-1 flex items-center justify-between gap-2">
          <span class="py-1">{{ geoError() }}</span>
          <button
            type="button"
            (click)="geoError.set(null)"
            class="min-w-11 min-h-11 inline-flex items-center justify-center text-[var(--status-danger-fg)] hover:opacity-80 rounded-lg cursor-pointer shrink-0"
            aria-label="Đóng thông báo lỗi vị trí"
          >
            <i class="pi pi-times text-xs" aria-hidden="true"></i>
          </button>
        </div>
      }

      <!-- Compact Numeric Coordinate Inputs -->
      <div class="grid grid-cols-2 gap-2.5">
        <div>
          <label class="block text-xs font-semibold text-[var(--text-secondary)] mb-1" for="map-picker-lat">
            Vĩ độ (Lat)
          </label>
          <input
            id="map-picker-lat"
            type="number"
            step="0.0001"
            min="-90"
            max="90"
            placeholder="Chưa ghim"
            [ngModel]="hasUserPinned() ? currentLat() : null"
            (ngModelChange)="onManualLatChange($event)"
            [ngModelOptions]="{standalone: true}"
            class="w-full min-h-11 px-3 py-2 text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:opacity-100 border border-[var(--border-strong)] rounded-lg bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-[var(--text-secondary)] mb-1" for="map-picker-lng">
            Kinh độ (Lng)
          </label>
          <input
            id="map-picker-lng"
            type="number"
            step="0.0001"
            min="-180"
            max="180"
            placeholder="Chưa ghim"
            [ngModel]="hasUserPinned() ? currentLng() : null"
            (ngModelChange)="onManualLngChange($event)"
            [ngModelOptions]="{standalone: true}"
            class="w-full min-h-11 px-3 py-2 text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:opacity-100 border border-[var(--border-strong)] rounded-lg bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
          />
        </div>
      </div>

      <!-- Interactive Map Frame & Non-Overlapping Footer Info Bar -->
      <div
        class="relative w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] overflow-hidden shadow-inner flex flex-col"
      >
        <!-- Map Canvas: Real OpenStreetMap Tiles -->
        <div class="relative w-full h-72 sm:h-80">
          <app-osm-tile-map
            [markers]="pickerMarkers()"
            [selectedId]="'picker'"
            [singleZoom]="15"
            [showDirectionsFallback]="false"
            [interactivePin]="true"
            [showCenterPin]="hasUserPinned()"
            [offlineHint]="'Không tải được nền bản đồ — chạm chọn trên khung phác thảo hoặc dán link Google Maps'"
            (mapClick)="onMapCanvasClick($event)"
            ariaLabel="Bản đồ vị trí cơ sở lưu trú"
          />
        </div>

        <!-- Map Info Footer Bar (non-overlapping below canvas & offline strip) -->
        <div
          data-testid="map-picker-info-bar"
          class="w-full bg-[var(--surface-card)] p-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div class="flex items-start sm:items-center gap-2 min-w-0 flex-1 basis-48">
            <div class="w-7 h-7 rounded-lg bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
            </div>
            <div class="flex flex-col gap-0.5 min-w-0 flex-1">
              <div
                data-testid="map-picker-status-text"
                class="font-bold text-[var(--text-primary)] leading-snug text-pretty break-words max-w-full text-xs"
              >
                {{ statusDisplayText() }}
              </div>
              @if (hasUserPinned()) {
                <div
                  data-testid="map-picker-gps-readout"
                  class="text-xs text-[var(--text-secondary)] font-mono break-words truncate max-w-full"
                >
                  GPS: {{ currentLat().toFixed(4) }}, {{ currentLng().toFixed(4) }}
                </div>
              } @else {
                <div
                  data-testid="map-picker-unpinned-hint"
                  class="text-xs text-[var(--text-muted)] truncate max-w-full"
                >
                  {{ unpinnedFooterHint() }}
                </div>
              }
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <a
              [href]="externalGoogleMapsUrl()"
              target="_blank"
              rel="noopener noreferrer"
              class="min-h-11 px-3 py-1.5 bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Mở toàn màn hình trong Google Maps"
            >
              <i class="pi pi-external-link text-xs" aria-hidden="true"></i>
              <span class="hidden sm:inline">Xem Google Maps</span>
              <span class="sm:hidden">Mở Maps</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  `
})
export class GoogleMapPickerComponent implements OnInit, OnChanges {
  private static nextPickerId = 0;
  private static readonly DEFAULT_VIEW_CENTER = { lat: 10.7769, lng: 106.7009 } as const;
  readonly suggestionsListId = `map-picker-suggestions-${++GoogleMapPickerComponent.nextPickerId}`;

  @Input() initialAddress = '';
  @Input() initialLat?: number | null;
  @Input() initialLng?: number | null;
  @Input() focusProvinceName?: string | null;

  @Output() locationSelected = new EventEmitter<LocationPickerResult>();

  readonly viewCenter = signal<{ lat: number; lng: number }>({
    lat: GoogleMapPickerComponent.DEFAULT_VIEW_CENTER.lat,
    lng: GoogleMapPickerComponent.DEFAULT_VIEW_CENTER.lng,
  });
  readonly currentLat = signal(10.7769);
  readonly currentLng = signal(106.7009);
  readonly currentAddress = signal('');
  readonly hasUserPinned = signal(false);
  readonly focusedProvinceLabel = signal<string | null>(null);
  readonly searchQuery = signal('');
  readonly showSuggestions = signal(false);
  readonly suggestions = signal<PopularLocationPreset[]>([]);
  readonly locatingGps = signal(false);
  readonly geoError = signal<string | null>(null);

  readonly statusDisplayText = computed<string>(() => {
    if (!this.hasUserPinned()) {
      return 'Chạm lên bản đồ, dán link Google Maps hoặc tìm địa chỉ để ghim tọa độ';
    }
    const addr = this.currentAddress().trim();
    return addr ? `Đã ghim tọa độ vị trí cơ sở · ${addr}` : 'Đã ghim tọa độ vị trí cơ sở';
  });

  readonly unpinnedFooterHint = computed<string>(() => {
    const prov = this.focusedProvinceLabel();
    return prov ? `Chưa ghim tọa độ · Khung nhìn: ${prov}` : 'Chưa ghim tọa độ GPS';
  });

  readonly presets: PopularLocationPreset[] = [
    {
      name: 'TP.HCM',
      provinceName: 'Thành phố Hồ Chí Minh',
      provinceCode: '79',
      address: 'Đường Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh',
      lat: 10.7725,
      lng: 106.6980,
      keywords: 'TP. Hồ Chí Minh Sài Gòn Bến Thành'
    },
    {
      name: 'Hà Nội',
      provinceName: 'Thành phố Hà Nội',
      provinceCode: '01',
      address: 'Phố Đinh Tiên Hoàng, Phường Hoàn Kiếm, Hà Nội',
      lat: 21.0285,
      lng: 105.8542,
      keywords: 'Hà Nội Hồ Gươm Hoàn Kiếm'
    },
    {
      name: 'Đà Nẵng',
      provinceName: 'Thành phố Đà Nẵng',
      provinceCode: '48',
      address: 'Đường Võ Nguyên Giáp, Phường An Hải, Đà Nẵng',
      lat: 16.0601,
      lng: 108.2464,
      keywords: 'Đà Nẵng Biển Mỹ Khê'
    },
    {
      name: 'Đà Lạt',
      provinceName: 'Tỉnh Lâm Đồng',
      provinceCode: '68',
      address: 'Đường Trần Quốc Toản, Phường Xuân Hương - Đà Lạt, Lâm Đồng',
      lat: 11.9404,
      lng: 108.4452,
      keywords: 'Đà Lạt Hồ Xuân Hương Lâm Đồng'
    }
  ];

  private readonly additionalSearchLandmarks: PopularLocationPreset[] = [
    {
      name: 'Nha Trang (Đường Trần Phú)',
      provinceName: 'Tỉnh Khánh Hòa',
      provinceCode: '56',
      address: 'Đường Trần Phú, Phường Nha Trang, Khánh Hòa',
      lat: 12.2388,
      lng: 109.1967,
      keywords: 'Nha Trang Trần Phú Khánh Hòa'
    },
    {
      name: 'Vũng Tàu (Bãi Sau)',
      provinceName: 'Thành phố Hồ Chí Minh',
      provinceCode: '79',
      address: 'Đường Thùy Vân, Phường Vũng Tàu, TP. Hồ Chí Minh',
      lat: 10.3347,
      lng: 107.0898,
      keywords: 'Vũng Tàu Bãi Sau Thùy Vân'
    },
    {
      name: 'Phú Quốc (Bãi Trường)',
      provinceName: 'Tỉnh An Giang',
      provinceCode: '91',
      address: 'Đường Trần Hưng Đạo, Đặc khu Phú Quốc, Tỉnh An Giang',
      lat: 10.1698,
      lng: 103.9930,
      keywords: 'Phú Quốc Bãi Trường An Giang'
    }
  ];

  readonly searchableCatalog: PopularLocationPreset[] = [
    ...this.presets,
    ...this.additionalSearchLandmarks,
    ...VIETNAM_34_PROVINCES.map((prov): PopularLocationPreset => {
      const coords = PROVINCE_COORDINATES[prov.id] ?? { lat: 10.7769, lng: 106.7009 };
      const label =
        prov.shortName !== prov.name
          ? `${prov.shortName} (${prov.name})`
          : `${prov.name} — ${prov.touristZone}`;
      return {
        name: label,
        provinceName: prov.name,
        provinceCode: prov.code,
        address: `${prov.touristZone}, ${prov.name}`,
        lat: coords.lat,
        lng: coords.lng,
        keywords: [prov.name, prov.shortName, prov.searchTerm, prov.touristZone, ...prov.hotLandmarks].join(' ')
      };
    })
  ];

  private readonly sanitizer = inject(DomSanitizer);
  private readonly elementRef: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly locationService = inject(LocationService, { optional: true });
  private readonly loadingOverlay = inject(LoadingOverlayService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      const tasks = this.loadingOverlay?.tasks() ?? [];
      for (const task of tasks) {
        if (task.url?.toLowerCase().includes('/locations/')) {
          untracked(() => this.loadingOverlay?.end(task.id));
        }
      }
    });
  }

  @HostListener('document:mousedown', ['$event'])
  onDocumentMouseDown(event: MouseEvent): void {
    if (this.showSuggestions() && !this.elementRef.nativeElement.contains(event.target as Node)) {
      this.showSuggestions.set(false);
    }
  }

  ngOnInit(): void {
    this.syncInitialCoords(true);
    if (this.initialAddress) {
      this.currentAddress.set(this.initialAddress);
      this.searchQuery.set(this.initialAddress);
    }
    if (!this.hasUserPinned() && this.focusProvinceName) {
      this.panViewToProvince(this.focusProvinceName);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialLat'] || changes['initialLng']) {
      const isFirst =
        (changes['initialLat']?.firstChange ?? true) && (changes['initialLng']?.firstChange ?? true);
      this.syncInitialCoords(isFirst);
    }
    if (changes['focusProvinceName'] && !this.hasUserPinned()) {
      this.panViewToProvince(this.focusProvinceName);
    }
    if (changes['initialAddress'] && this.initialAddress !== this.currentAddress()) {
      const addr = this.initialAddress ?? '';
      this.currentAddress.set(addr);
      this.searchQuery.set(addr);
      this.suggestions.set([]);
      this.showSuggestions.set(false);
    }
  }

  readonly pickerMarkers = computed<MapMarker[]>(() => {
    const pinned = this.hasUserPinned();
    const center = this.viewCenter();
    const lat = pinned ? this.currentLat() : center.lat;
    const lng = pinned ? this.currentLng() : center.lng;
    const addr = this.currentAddress() || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    return [{ id: 'picker', lat, lng, label: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, title: addr }];
  });

  readonly mapEmbedUrl = computed<SafeResourceUrl>(() => {
    const pinned = this.hasUserPinned();
    const center = this.viewCenter();
    const lat = pinned ? this.currentLat() : center.lat;
    const lng = pinned ? this.currentLng() : center.lng;
    const url = `https://maps.google.com/maps?q=${lat},${lng}&hl=vi&z=15&output=embed`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });

  readonly externalGoogleMapsUrl = computed(() => {
    const pinned = this.hasUserPinned();
    const center = this.viewCenter();
    const lat = pinned ? this.currentLat() : center.lat;
    const lng = pinned ? this.currentLng() : center.lng;
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  });

  onSearchQueryChange(query: string): void {
    this.searchQuery.set(query);
    const q = query.trim();
    if (q.length < 2) {
      this.suggestions.set([]);
      this.showSuggestions.set(false);
      return;
    }

    const parsedCoords = this.parseCoordinatesFromInput(q);
    const rawCoordSuggestion: PopularLocationPreset[] = parsedCoords
      ? [
          {
            name: `Ghim tọa độ GPS: ${parsedCoords.lat.toFixed(4)}, ${parsedCoords.lng.toFixed(4)}`,
            provinceName: 'Tọa độ GPS',
            provinceCode: '',
            address: `Vị trí GPS (${parsedCoords.lat.toFixed(4)}, ${parsedCoords.lng.toFixed(4)})`,
            lat: parsedCoords.lat,
            lng: parsedCoords.lng,
            isRawCoord: true
          }
        ]
      : [];

    const normQ = removeVietnameseAccents(q);
    const matched = this.searchableCatalog.filter(p => {
      const normName = removeVietnameseAccents(p.name);
      const normAddr = removeVietnameseAccents(p.address);
      const normProv = removeVietnameseAccents(p.provinceName);
      const normKeys = p.keywords ? removeVietnameseAccents(p.keywords) : '';
      return (
        normName.includes(normQ) ||
        normAddr.includes(normQ) ||
        normProv.includes(normQ) ||
        normKeys.includes(normQ)
      );
    });

    const combined = [...rawCoordSuggestion, ...matched].slice(0, 12);
    this.suggestions.set(combined);
    this.showSuggestions.set(combined.length > 0);
  }

  onSearchEnter(event: Event): void {
    const firstRaw = this.suggestions().find(s => s.isRawCoord);
    if (firstRaw) {
      event.preventDefault();
      this.applySuggestion(firstRaw);
    }
  }

  onSearchEscape(event: Event): void {
    if (this.showSuggestions()) {
      event.preventDefault();
      event.stopPropagation();
      this.showSuggestions.set(false);
    }
  }

  applySuggestion(item: PopularLocationPreset): void {
    this.selectPreset(item);
    this.showSuggestions.set(false);
  }

  selectPreset(preset: PopularLocationPreset): void {
    this.geoError.set(null);
    this.hasUserPinned.set(true);
    this.viewCenter.set({ lat: preset.lat, lng: preset.lng });
    this.currentLat.set(preset.lat);
    this.currentLng.set(preset.lng);
    this.currentAddress.set(preset.address);
    this.searchQuery.set(preset.address);
    this.showSuggestions.set(false);

    this.locationSelected.emit({
      address: preset.address,
      latitude: preset.lat,
      longitude: preset.lng,
      provinceName: preset.isRawCoord ? undefined : preset.provinceName,
      provinceCode: preset.provinceCode || undefined,
      placeName: preset.isRawCoord ? undefined : preset.name
    });
  }

  onMapCanvasClick(coords: { lat: number; lng: number }): void {
    const lat = Number(coords.lat.toFixed(6));
    const lng = Number(coords.lng.toFixed(6));
    if (!this.isValidCoord(lat, lng)) return;
    this.showSuggestions.set(false);
    this.updateCoordinates(lat, lng, true);
  }

  onManualLatChange(value: number | string | null): void {
    if (value === null || value === '') return;
    const parsed = typeof value === 'number' ? value : Number.parseFloat(String(value));
    const fallbackLng = this.hasUserPinned() ? this.currentLng() : this.viewCenter().lng;
    if (!this.isValidCoord(parsed, fallbackLng)) return;
    this.updateCoordinates(parsed, fallbackLng);
  }

  onManualLngChange(value: number | string | null): void {
    if (value === null || value === '') return;
    const parsed = typeof value === 'number' ? value : Number.parseFloat(String(value));
    const fallbackLat = this.hasUserPinned() ? this.currentLat() : this.viewCenter().lat;
    if (!this.isValidCoord(fallbackLat, parsed)) return;
    this.updateCoordinates(fallbackLat, parsed);
  }

  useCurrentLocation(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.geoError.set('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }

    this.geoError.set(null);
    this.locatingGps.set(true);

    const handleSuccess = (pos: GeolocationPosition): void => {
      this.locatingGps.set(false);
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      if (!this.isValidCoord(lat, lng)) {
        this.geoError.set('Tọa độ GPS trả về không hợp lệ.');
        return;
      }
      this.updateCoordinates(lat, lng, true);
    };

    const handleFinalError = (err: GeolocationPositionError): void => {
      this.locatingGps.set(false);
      if (err.code === 1) {
        this.geoError.set('Quyền truy cập vị trí đã bị từ chối. Vui lòng cấp quyền GPS trên trình duyệt.');
      } else if (err.code === 3) {
        this.geoError.set('Hết thời gian chờ định vị GPS. Vui lòng thử lại hoặc nhập tọa độ trực tiếp.');
      } else {
        this.geoError.set('Không thể xác định vị trí hiện tại. Vui lòng thử lại hoặc tìm tỉnh/thành trên bản đồ.');
      }
    };

    navigator.geolocation.getCurrentPosition(
      handleSuccess,
      (err: GeolocationPositionError) => {
        if (err.code === 2 || err.code === 3) {
          navigator.geolocation.getCurrentPosition(handleSuccess, handleFinalError, {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 300000
          });
        } else {
          handleFinalError(err);
        }
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
    );
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.suggestions.set([]);
    this.showSuggestions.set(false);
  }

  /**
   * Cập nhật vị trí từ địa chỉ người dùng gõ
   */
  updateLocationFromAddress(address: string): void {
    if (!address) return;
    this.currentAddress.set(address);
    const norm = removeVietnameseAccents(address);
    const match = this.searchableCatalog.find(
      p =>
        norm.includes(removeVietnameseAccents(p.provinceName)) ||
        (p.keywords ? removeVietnameseAccents(p.keywords).split(' ').some(k => k.length > 2 && norm.includes(k)) : false)
    );
    if (match) {
      this.viewCenter.set({ lat: match.lat, lng: match.lng });
      this.currentLat.set(match.lat);
      this.currentLng.set(match.lng);
    }
  }

  private updateCoordinates(lat: number, lng: number, shouldReverseGeocode = false): void {
    this.geoError.set(null);
    this.hasUserPinned.set(true);
    this.viewCenter.set({ lat, lng });
    this.currentLat.set(lat);
    this.currentLng.set(lng);

    const existingAddress = this.currentAddress().trim();
    const nearestProvince = this.findNearestProvince(lat, lng);

    this.locationSelected.emit({
      address: existingAddress,
      latitude: lat,
      longitude: lng,
      provinceCode: nearestProvince?.code,
      provinceName: nearestProvince?.name
    });

    if (shouldReverseGeocode && this.locationService?.reverseGeocode) {
      this.locationService
        .reverseGeocode(lat, lng)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((info) => {
          if (this.currentLat() !== lat || this.currentLng() !== lng || !info) {
            return;
          }
          const resolvedAddress = existingAddress || info.displayLabel?.trim() || '';
          if (resolvedAddress && !existingAddress) {
            this.currentAddress.set(resolvedAddress);
          }
          this.locationSelected.emit({
            address: resolvedAddress,
            latitude: lat,
            longitude: lng,
            provinceCode: info.provinceCode || nearestProvince?.code,
            provinceName: info.provinceName || nearestProvince?.name
          });
        });
    }
  }

  private findNearestProvince(lat: number, lng: number): { code: string; name: string } | null {
    let best: { code: string; name: string; dist: number } | null = null;
    for (const prov of VIETNAM_34_PROVINCES) {
      const coords = PROVINCE_COORDINATES[prov.id];
      if (!coords) continue;
      const dist = Math.hypot(lat - coords.lat, lng - coords.lng);
      if (dist <= 0.45 && (!best || dist < best.dist)) {
        best = { code: prov.code, name: prov.name, dist };
      }
    }
    return best ? { code: best.code, name: best.name } : null;
  }

  private panViewToProvince(provinceName?: string | null): void {
    const trimmed = (provinceName ?? '').trim();
    if (!trimmed) {
      this.focusedProvinceLabel.set(null);
      return;
    }
    const normInput = removeVietnameseAccents(trimmed);
    const matchedProvince =
      VIETNAM_34_PROVINCES.find(
        (p) =>
          removeVietnameseAccents(p.name) === normInput ||
          removeVietnameseAccents(p.shortName) === normInput
      ) ??
      VIETNAM_34_PROVINCES.find(
        (p) =>
          normInput.includes(removeVietnameseAccents(p.shortName)) ||
          removeVietnameseAccents(p.name).includes(normInput)
      );
    if (!matchedProvince) return;
    const coords = PROVINCE_COORDINATES[matchedProvince.id];
    if (!coords) return;
    this.focusedProvinceLabel.set(matchedProvince.shortName);
    this.viewCenter.set({ lat: coords.lat, lng: coords.lng });
    if (!this.hasUserPinned()) {
      this.currentLat.set(coords.lat);
      this.currentLng.set(coords.lng);
    }
  }

  private syncInitialCoords(isFirstChange: boolean): void {
    const lat = this.initialLat;
    const lng = this.initialLng;
    if (typeof lat === 'number' && typeof lng === 'number' && this.isValidCoord(lat, lng)) {
      this.viewCenter.set({ lat, lng });
      this.currentLat.set(lat);
      this.currentLng.set(lng);
      const isDefaultFallback =
        lat === GoogleMapPickerComponent.DEFAULT_VIEW_CENTER.lat &&
        lng === GoogleMapPickerComponent.DEFAULT_VIEW_CENTER.lng;
      if (!isFirstChange || !isDefaultFallback) {
        this.hasUserPinned.set(true);
      }
      return;
    }
    if (isFirstChange && !this.hasUserPinned()) {
      this.viewCenter.set({
        lat: GoogleMapPickerComponent.DEFAULT_VIEW_CENTER.lat,
        lng: GoogleMapPickerComponent.DEFAULT_VIEW_CENTER.lng,
      });
      this.currentLat.set(GoogleMapPickerComponent.DEFAULT_VIEW_CENTER.lat);
      this.currentLng.set(GoogleMapPickerComponent.DEFAULT_VIEW_CENTER.lng);
    }
  }

  private parseCoordinatesFromInput(input: string): { lat: number; lng: number } | null {
    // 1. Direct lat, lng input (e.g., "10.7725, 106.6980")
    const directMatch = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(input);
    if (directMatch) {
      const lat = Number.parseFloat(directMatch[1]);
      const lng = Number.parseFloat(directMatch[2]);
      return this.isValidCoord(lat, lng) ? { lat, lng } : null;
    }

    // 2. Google Maps URL with @lat,lng
    const atMatch = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(input);
    if (atMatch) {
      const lat = Number.parseFloat(atMatch[1]);
      const lng = Number.parseFloat(atMatch[2]);
      return this.isValidCoord(lat, lng) ? { lat, lng } : null;
    }

    // 3. Google Maps URL with q=lat,lng or query=lat,lng or ll=lat,lng
    const queryMatch = /[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(input);
    if (queryMatch) {
      const lat = Number.parseFloat(queryMatch[1]);
      const lng = Number.parseFloat(queryMatch[2]);
      return this.isValidCoord(lat, lng) ? { lat, lng } : null;
    }

    return null;
  }

  private isValidCoord(lat: number, lng: number): boolean {
    return (
      typeof lat === 'number' &&
      typeof lng === 'number' &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    );
  }
}
