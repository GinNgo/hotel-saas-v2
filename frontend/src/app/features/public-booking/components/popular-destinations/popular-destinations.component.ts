import { ChangeDetectionStrategy, Component, inject, Output, EventEmitter, signal, computed } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VIETNAM_34_PROVINCES, VietnamProvinceDestination, VietnamRegion } from '../../../../core/data/vietnam-provinces.data';
import { toWebpLocalImageUrl } from '../../../../core/utils/hotel-image.util';
import { EmptyStateComponent } from '../../../../shared';

export type PopularRegionTab = VietnamRegion | 'central-highlands';

const CURATED_HUB_PRIORITY: readonly string[] = [
  'danang',
  'hcm',
  'hanoi',
  'lamdong',
  'khanhhoa',
  'angiang',
];

@Component({
  selector: 'app-popular-destinations',
  standalone: true,
  imports: [CommonModule, FormsModule, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  styles: [`
    img[data-fallback-applied] { object-fit: contain; padding: 1.75rem 1rem 1rem; }
  `],
  template: `
    <section class="scroll-mt-20" id="popularDestinationsSection">
      <!-- Header Section with Title, Slogan & Region Filter Tabs -->
      <div class="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 class="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight font-display text-balance">
            {{ i18n.pick('Khám Phá Địa Danh & Resort Nghỉ Dưỡng', 'Explore destinations and resorts') }}
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl leading-relaxed text-pretty">
            {{ i18n.pick('Khám phá mạng lưới điểm đến theo chuẩn địa giới 34 tỉnh/thành phố từ địa đầu Lũng Cú đến Mũi Cà Mau.', 'Discover all 34 provinces and cities of Vietnam, from Lũng Cú in the north to Cà Mau in the south.') }}
          </p>
        </div>

        <!-- Search & Filter Controls -->
        <div class="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full md:w-auto">
          @if (visibleLimit() > initialLimit && !searchQuery().trim()) {
            <button
              type="button"
              data-testid="popular-destinations-collapse-header"
              (click)="collapseDestinations()"
              class="min-h-11 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 transition-colors"
            >
              <i class="pi pi-chevron-up text-xs" aria-hidden="true"></i>
              <span>{{ i18n.pick('Thu gọn', 'Collapse') }}</span>
            </button>
          }
          <!-- Live Search Input -->
          <div class="relative w-full sm:w-64">
            <label for="popular-destinations-search" class="sr-only">{{ i18n.pick('Tìm kiếm địa danh', 'Search destinations') }}</label>
            <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] text-xs" aria-hidden="true"></i>
            <input
              id="popular-destinations-search"
              name="destinationSearch"
              type="text"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              [placeholder]="i18n.pick('Tìm tỉnh, vịnh, đèo, chợ...', 'Find a province, bay, pass or market...')"
              class="w-full min-h-11 pl-8 pr-11 py-2 rounded-xl text-xs bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)] focus:outline-none transition-all placeholder:text-[var(--text-muted)] placeholder:opacity-100 font-medium"
            />
            @if (searchQuery()) {
              <button
                type="button"
                (click)="searchQuery.set('')"
                [attr.aria-label]="i18n.pick('Xóa từ khóa tìm kiếm điểm đến', 'Clear destination search')"
                class="min-w-11 min-h-11 flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs cursor-pointer"
              >
                <i class="pi pi-times-circle" aria-hidden="true"></i>
              </button>
            }
          </div>
        </div>
      </div>

      <!-- Region Filter Group (<= 4 streamlined toggle pills across 3 regions) -->
      <div class="flex flex-wrap items-center gap-2 pb-3 mb-6 text-xs font-semibold" role="group" [attr.aria-label]="i18n.pick('Lọc điểm đến theo vùng miền', 'Filter destinations by region')">
        <button
          type="button"
          [attr.aria-pressed]="selectedRegion() === 'all'"
          (click)="selectRegion('all')"
          [class]="selectedRegion() === 'all' ? activeTabClass : inactiveTabClass"
          class="min-h-11 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer shadow-2xs"
        >
          <span>{{ i18n.pick('Tất cả', 'All') }}</span>
          <span class="text-xs px-2 py-0.5 rounded-full font-bold tabular-nums" [class]="selectedRegion() === 'all' ? 'bg-black/15 dark:bg-white/25 text-[var(--brand-primary-fg)]' : 'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'">{{ totalCount() }}</span>
        </button>

        <button
          type="button"
          [attr.aria-pressed]="selectedRegion() === 'north'"
          (click)="selectRegion('north')"
          [class]="selectedRegion() === 'north' ? activeTabClass : inactiveTabClass"
          class="min-h-11 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer shadow-2xs"
        >
          <span>{{ i18n.pick('Miền Bắc', 'Northern Vietnam') }}</span>
          <span class="text-xs px-2 py-0.5 rounded-full font-bold tabular-nums" [class]="selectedRegion() === 'north' ? 'bg-black/15 dark:bg-white/25 text-[var(--brand-primary-fg)]' : 'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'">{{ northCount() }}</span>
        </button>

        <button
          type="button"
          [attr.aria-pressed]="selectedRegion() === 'central-highlands'"
          (click)="selectRegion('central-highlands')"
          [class]="selectedRegion() === 'central-highlands' ? activeTabClass : inactiveTabClass"
          class="min-h-11 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer shadow-2xs"
        >
          <span>{{ i18n.pick('Miền Trung & Tây Nguyên', 'Central Vietnam and the Central Highlands') }}</span>
          <span class="text-xs px-2 py-0.5 rounded-full font-bold tabular-nums" [class]="selectedRegion() === 'central-highlands' ? 'bg-black/15 dark:bg-white/25 text-[var(--brand-primary-fg)]' : 'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'">{{ centralHighlandsCount() }}</span>
        </button>

        <button
          type="button"
          [attr.aria-pressed]="selectedRegion() === 'south'"
          (click)="selectRegion('south')"
          [class]="selectedRegion() === 'south' ? activeTabClass : inactiveTabClass"
          class="min-h-11 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer shadow-2xs"
        >
          <span>{{ i18n.pick('Miền Nam', 'Southern Vietnam') }}</span>
          <span class="text-xs px-2 py-0.5 rounded-full font-bold tabular-nums" [class]="selectedRegion() === 'south' ? 'bg-black/15 dark:bg-white/25 text-[var(--brand-primary-fg)]' : 'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]'">{{ southCount() }}</span>
        </button>
      </div>

      <!-- Responsive Grid of Destinations (Bright Photo-Top Cards) -->
      @if (filteredDestinations().length > 0) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          @for (dest of displayedDestinations(); track dest.id) {
            <button
              type="button"
              (click)="onSelect(dest)"
              class="group text-left rounded-2xl overflow-hidden bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] shadow-2xs hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)] flex flex-col cursor-pointer"
            >
              <!-- Local Asset Image -->
              <div class="relative h-36 sm:h-40 w-full overflow-hidden bg-[var(--surface-subtle)] shrink-0">
                @if (dest.imageUrl) {
                  <img
                    [src]="resolveDestinationImageUrl(dest.imageUrl)"
                    [alt]="dest.name"
                    width="512"
                    height="512"
                    [attr.loading]="$index < 4 ? 'eager' : 'lazy'"
                    [attr.decoding]="$index < 4 ? 'sync' : 'async'"
                    (error)="onDestinationImageError($event)"
                    class="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                } @else {
                  <img src="/travel/map.webp" alt="" class="w-full h-full object-contain pt-7 px-4 pb-4" />
                }

                <!-- Top Badge (Region) -->
                <div class="absolute top-2.5 left-2.5 flex items-center">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-tight bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xs">
                    {{ i18n.pick(dest.regionName, regions[dest.region]) }}
                  </span>
                </div>
              </div>

              <!-- Bottom Card Content Details -->
              <div class="p-3.5 flex-1 flex flex-col justify-between bg-[var(--surface-card)] w-full min-w-0">
                <div>
                  <h3 class="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight leading-snug group-hover:text-[var(--brand-primary)] transition-colors font-display text-balance">
                    {{ dest.shortName }}
                  </h3>
                  <p class="text-xs font-semibold text-[var(--brand-primary)] mt-1 truncate">
                    {{ i18n.pick(dest.tag, englishTags[dest.tag] ?? dest.tag) }}
                  </p>

                  @if (formatDestinationZone(dest); as zoneSummary) {
                    <p class="text-xs text-[var(--text-secondary)] font-medium line-clamp-2 leading-relaxed mt-0.5">
                      {{ zoneSummary }}
                    </p>
                  }

                  <!-- Hot Landmark Snippet -->
                  <div class="mt-1 flex items-center gap-1 text-xs text-[var(--text-muted)] truncate">
                    <i class="pi pi-map-marker text-xs text-[var(--brand-primary)] shrink-0" aria-hidden="true"></i>
                    <span class="truncate">{{ dest.hotLandmarks[0] }}</span>
                  </div>
                </div>

                <!-- Action Footer -->
                <div class="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-1">
                  <span class="text-xs font-semibold text-[var(--brand-primary)]">{{ i18n.pick('Xem cơ sở lưu trú', 'View stays') }}</span>
                  <div class="w-6 h-6 rounded-full bg-[var(--surface-subtle)] group-hover:bg-[var(--brand-primary)] group-hover:text-[var(--brand-primary-fg)] text-[var(--text-secondary)] flex items-center justify-center transition-colors shrink-0">
                    <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                  </div>
                </div>
              </div>
            </button>
          }
        </div>

        <!-- Paginated Show More (+8 per click) / Collapse Button -->
        @if (!searchQuery().trim() && filteredDestinations().length > initialLimit && (remainingCount() > 0 || visibleLimit() > initialLimit)) {
          <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
            @if (remainingCount() > 0) {
              <button
                type="button"
                data-testid="popular-destinations-show-more"
                (click)="showMore()"
                class="min-h-11 inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl text-xs font-bold bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-2xs hover:shadow-sm transition-all cursor-pointer tabular-nums"
              >
                <span>{{ i18n.pick('Xem Thêm ' + nextBatchCount() + ' Tỉnh Thành (' + remainingCount() + ' còn lại)', 'Show ' + nextBatchCount() + ' more (' + remainingCount() + ' left)') }}</span>
                <i class="pi pi-chevron-down" aria-hidden="true"></i>
              </button>
            }
            @if (visibleLimit() > initialLimit) {
              <button
                type="button"
                data-testid="popular-destinations-collapse-footer"
                (click)="collapseDestinations()"
                class="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-all cursor-pointer"
              >
                <span>{{ i18n.pick('Thu gọn', 'Collapse') }}</span>
                <i class="pi pi-chevron-up" aria-hidden="true"></i>
              </button>
            }
          </div>
        }
      } @else {
        <!-- Empty Search State -->
        <div class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] shadow-2xs">
          <app-empty-state
            illustration="map"
            [title]="emptySearchTitle()"
            [description]="i18n.pick('Vui lòng thử tìm kiếm với từ khóa khác như &quot;Hà Nội&quot;, &quot;Đà Lạt&quot;, &quot;Vịnh Hạ Long&quot;, v.v.', 'Try another search, such as Hà Nội, Đà Lạt or Hạ Long Bay.')"
            [actionLabel]="i18n.pick('Xem toàn bộ 34 tỉnh thành', 'View all 34 provinces and cities')"
            (actionClick)="searchQuery.set('')"
          />
        </div>
      }
    </section>
  `
})
export class PopularDestinationsComponent {
  readonly i18n = inject(I18nService);

  @Output() selectDestination = new EventEmitter<string>();

  readonly regions: Readonly<Record<VietnamRegion, string>> = {
    all: 'All',
    north: 'Northern Vietnam',
    central: 'Central Vietnam',
    south: 'Southern Vietnam',
    highlands: 'Central Highlands',
  };

  readonly englishTags: Readonly<Partial<Record<string, string>>> = {
    'Thủ Đô Ngàn Năm': 'A thousand years of history',
    'Thác Nước Hùng Vĩ': 'Majestic waterfalls',
    'Cực Bắc Hùng Vĩ': 'The northern frontier',
    'Chiến Trường Xưa': 'Historic battlefields',
    'Biên Ải Tây Bắc': 'Northwestern borderlands',
    'Thiên Đường Săn Mây': 'Above the clouds',
    'Săn Mây & Mùa Vàng': 'Clouds and golden rice terraces',
    'Hồ Ngọc Đại Ngàn': 'A jewel among the mountains',
    'Xứ Lạng Biên Cương': 'The Lạng Sơn frontier',
    'Kỳ Quan & Đặc Khu': 'Natural wonders and islands',
    'Kinh Bắc Di Sản': 'Kinh Bắc heritage',
    'Đất Tổ & Nghỉ Dưỡng': 'Ancestral lands and retreats',
    'Thành Phố Cảng & Đặc Khu': 'Port city and islands',
    'Phố Hiến & Đồng Bằng': 'Phố Hiến and the delta',
    'Di Sản Kép UNESCO': 'UNESCO cultural and natural heritage',
    'Biển & Đại Ngàn': 'Coast and highlands',
    'Xứ Nghệ Nghĩa Tình': 'A warm welcome in Nghệ An',
    'Biển Thiên Cầm': 'Thiên Cầm Beach',
    'Hang Động & Đặc Khu': 'Caves and islands',
    'Di Sản Cố Đô': 'The imperial capital',
    'Đô Thị Biển & Di Sản': 'Coastal city and heritage',
    'Đặc Khu Biển & Đại Ngàn': 'Islands and mountain forests',
    'Thiên Đường Vịnh Biển': 'Scenic bays',
    'Rừng Vàng Biển Bạc': 'Forests and coastline',
    'Cà Phê & Biển Xanh': 'Coffee and blue seas',
    'Ngàn Hoa, Resort & Đảo': 'Flowers, resorts and islands',
    'Sinh Thái Cận Đô': 'Nature near the city',
    'Siêu Đô Thị & Biển Đảo': 'City life and islands',
    'Nóc Nhà Nam Bộ': 'The highest peak in the south',
    'Đất Sen Hồng': 'Land of pink lotuses',
    'Xứ Dừa & Miệt Vườn': 'Coconut groves and orchards',
    'Đảo Ngọc & Tâm Linh': 'Island retreats and sacred sites',
    'Thủ Phủ Miền Tây': 'Heart of the Mekong Delta',
    'Cực Nam Tổ Quốc': 'The southern tip of Vietnam',
  };

  readonly allDestinations: readonly VietnamProvinceDestination[] = [...VIETNAM_34_PROVINCES].sort((a, b) => {
    const idxA = CURATED_HUB_PRIORITY.indexOf(a.id);
    const idxB = CURATED_HUB_PRIORITY.indexOf(b.id);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return 0;
  });
  readonly initialLimit = 4;
  readonly pageIncrement = 8;

  readonly totalCount = computed(() => this.allDestinations.length);
  readonly northCount = computed(() => this.allDestinations.filter(d => d.region === 'north').length);
  readonly centralCount = computed(() => this.allDestinations.filter(d => d.region === 'central').length);
  readonly highlandsCount = computed(() => this.allDestinations.filter(d => d.region === 'highlands').length);
  readonly centralHighlandsCount = computed(() => this.centralCount() + this.highlandsCount());
  readonly southCount = computed(() => this.allDestinations.filter(d => d.region === 'south').length);

  readonly selectedRegion = signal<PopularRegionTab>('all');
  readonly searchQuery = signal<string>('');
  readonly visibleLimit = signal<number>(this.initialLimit);
  readonly emptySearchTitle = computed<string>(
    () => this.i18n.isEnglish()
      ? `No destinations found for “${this.searchQuery()}”`
      : `Không tìm thấy địa danh nào phù hợp với "${this.searchQuery()}"`
  );

  readonly activeTabClass = 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] font-semibold shadow-2xs';
  readonly inactiveTabClass = 'bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]';

  readonly filteredDestinations = computed(() => {
    const reg = this.selectedRegion();
    const query = this.searchQuery().trim().toLowerCase();

    return this.allDestinations.filter(d => {
      const matchRegion =
        reg === 'all' ||
        (reg === 'central-highlands'
          ? d.region === 'central' || d.region === 'highlands'
          : d.region === reg);
      if (!matchRegion) return false;

      if (!query) return true;

      const inName = d.name.toLowerCase().includes(query) || d.shortName.toLowerCase().includes(query);
      const inZone = d.touristZone.toLowerCase().includes(query);
      const inLandmark = d.hotLandmarks.some(l => l.toLowerCase().includes(query));
      const inTag = d.tag.toLowerCase().includes(query) || (this.englishTags[d.tag] ?? '').toLowerCase().includes(query);

      return inName || inZone || inLandmark || inTag;
    });
  });

  readonly displayedDestinations = computed(() => {
    const list = this.filteredDestinations();
    if (this.searchQuery().trim().length > 0) {
      return list;
    }
    return list.slice(0, this.visibleLimit());
  });

  readonly remainingCount = computed(() =>
    Math.max(0, this.filteredDestinations().length - this.displayedDestinations().length)
  );

  readonly nextBatchCount = computed(() =>
    Math.min(this.pageIncrement, this.remainingCount())
  );

  selectRegion(region: PopularRegionTab): void {
    this.selectedRegion.set(region);
    this.visibleLimit.set(this.initialLimit);
  }

  showMore(): void {
    this.visibleLimit.update(v => v + this.pageIncrement);
  }

  collapseDestinations(): void {
    this.visibleLimit.set(this.initialLimit);
  }

  resolveDestinationImageUrl(url: string): string {
    return toWebpLocalImageUrl(url);
  }

  formatDestinationZone(dest: VietnamProvinceDestination): string {
    const rawZone = (dest.touristZone || '').trim();
    if (!rawZone) return '';
    const landmark = (dest.hotLandmarks?.[0] || '').trim().toLowerCase();
    const parts = rawZone
      .split(/\s*[,&]\s*/)
      .map(p => p.trim())
      .filter(Boolean)
      .filter(p => !landmark || p.toLowerCase() !== landmark);
    const deduped = parts.join(' · ');
    if (!deduped) return rawZone;
    if (deduped.toLowerCase() === (dest.tag || '').trim().toLowerCase()) {
      return '';
    }
    return deduped;
  }

  onSelect(destination: VietnamProvinceDestination): void {
    this.selectDestination.emit(destination.searchTerm);
  }

  onDestinationImageError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) return;
    // A photo of a different city would misrepresent this destination.
    if (img.dataset['fallbackApplied'] || img.getAttribute('src') === '/travel/map.webp') {
      img.hidden = true;
      return;
    }
    img.dataset['fallbackApplied'] = 'true';
    img.alt = '';
    img.src = '/travel/map.webp';
  }
}
