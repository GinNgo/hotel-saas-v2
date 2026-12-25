import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest, forkJoin, of } from 'rxjs';
import { catchError, finalize, shareReplay, switchMap, tap } from 'rxjs/operators';
import { I18nService } from '../../core/i18n/i18n.service';
import { PublicBookingService } from '../../core/services/public-booking.service';
import {
  TouristZoneDto,
  LandmarkDto,
  PropertyType,
  PublicPropertyDto,
  PublicPropertiesFilter,
} from '../../core/models/public-booking.model';
import { PublicStayContext, readPublicStay } from '../../core/models/public-stay-context';
import { VIETNAM_34_PROVINCES } from '../../core/data/vietnam-provinces.data';
import { BreadcrumbItem } from '../../core/services/breadcrumb.utils';
import {
  getPropertyMonogram,
  isSystemFallbackImageUrl,
  toWebpLocalImageUrl,
} from '../../core/utils/hotel-image.util';
import { BreadcrumbComponent, EmptyStateComponent, VndCurrencyPipe } from '../../shared';
import {
  formatCanonicalPropertyTypeLabel,
  formatDedupedAddress,
  formatPropertyLocationBadge,
  getEffectiveDistanceMeters,
  isSyntheticLoadTestListing,
  normalizeProvinceTo34Standard,
  normalizePublicDisplayName,
  resolveInvariantPropertyCardMedia,
  translateLandmarkCategory,
} from './public-booking-display.util';

export { translateLandmarkCategory } from './public-booking-display.util';

export interface PropertyPriceDisplay {
  readonly amount: number;
  readonly unitLabel: string;
}

const PROVINCE_CODE_TO_NAME: ReadonlyMap<string, string> = new Map(
  VIETNAM_34_PROVINCES.map((p) => [p.code, normalizeProvinceTo34Standard(p.name)])
);

const LEGACY_PROVINCE_CODE_ALIASES: Readonly<Record<string, string>> = {
  '02': '08',
  '10': '15',
  '22': '22',
  '37': '37',
  '44': '44',
  '46': '46',
  '48': '48',
  '49': '48',
  '51': '51',
  '52': '52',
  '54': '66',
  '56': '56',
  '58': '56',
  '60': '68',
  '62': '51',
  '64': '52',
  '66': '66',
  '68': '68',
  '74': '79',
  '77': '79',
  '79': '79',
  '83': '86',
  '91': '91',
  '92': '92',
};

const PROPERTY_LABELS_EN: Readonly<Record<string, string>> = {
  'Khách sạn': 'Hotel',
  'Resort nghỉ dưỡng': 'Resort',
  'Biệt thự': 'Villa',
  'Căn hộ dịch vụ': 'Serviced apartment',
  'Khách sạn Boutique': 'Boutique hotel',
  'Nhà khách (B&B)': 'Bed & breakfast',
  'Nhà nghỉ': 'Motel',
  'Khách sạn & Lưu trú': 'Accommodation',
};

const LANDMARK_LABELS_EN: Readonly<Record<string, string>> = {
  'Chợ đêm & Ẩm thực': 'Night markets & dining',
  'Bãi biển & Đảo': 'Beaches & islands',
  'Di sản & Phố cổ': 'Heritage & old towns',
  'Trung tâm thành phố': 'City centre',
  'Sân bay & Nhà ga': 'Airports & stations',
  'Công viên giải trí': 'Theme parks',
  'Núi & Cao nguyên': 'Mountains & highlands',
  'Sinh thái & Thiên nhiên': 'Nature & wildlife',
  'Điểm tham quan': 'Attractions',
  'Tâm linh & Chùa tháp': 'Religious sites',
  'Mua sắm': 'Shopping',
  'Bảo tàng': 'Museums & culture',
  'Hồ & Cảnh quan': 'Lakes & scenic spots',
  'Sông nước': 'Rivers & waterways',
};

@Component({
  selector: 'app-destination-explore',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    BreadcrumbComponent,
    EmptyStateComponent,
    VndCurrencyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host input::placeholder {
        color: var(--text-muted);
        opacity: 1;
      }
      :host ::ng-deep app-empty-state h3 {
        text-wrap: balance;
      }
      :host ::ng-deep app-empty-state p {
        text-wrap: pretty;
      }
    `,
  ],
  template: `
    <div
      data-shell="marketplace"
      class="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] py-6 sm:py-8 font-sans"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <!-- 1. BREADCRUMB -->
        <app-breadcrumb [customItems]="breadcrumbItems()" [showBackButton]="!!currentSlug()" [backQueryParams]="stayQueryParams()" />

        <!-- 2. NẾU KHÔNG CÓ SLUG: TRANG TỔNG HỢP TOÀN QUỐC -->
        @if (!currentSlug()) {
          <!-- WARM EDITORIAL HEADER (NO EYEBROW PILL, NO DARK SLAB) -->
          <header
            data-testid="destinations-editorial-header"
            class="rounded-3xl bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 sm:p-10"
          >
            <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div class="max-w-2xl space-y-3">
                <h1
                  class="font-display text-2xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight leading-tight text-balance"
                >
                  {{ i18n.pick('Khám Phá Lưu Trú Quanh Các Địa Danh Du\u00A0Lịch', 'Explore stays near popular landmarks') }}
                </h1>
                <p
                  class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed text-pretty"
                >
                  {{ i18n.pick('Tìm kiếm phòng nghỉ theo giờ, qua đêm hoặc theo ngày ngay sát bãi biển, chợ đêm, phố cổ và danh thắng hàng đầu Việt\u00A0Nam.', 'Find hourly, overnight or daily stays near beaches, night markets, historic towns and top sights across Vietnam.') }}
                </p>
              </div>

              <div class="shrink-0">
                <a
                  [routerLink]="['/booking/explore']"
                  [queryParams]="stayQueryParams()"
                  data-testid="destinations-to-explore-link"
                  class="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors"
                >
                  <i class="pi pi-search text-xs" aria-hidden="true"></i>
                  <span>{{ i18n.pick('Tìm phòng trên bản đồ', 'Find rooms on the map') }}</span>
                </a>
              </div>
            </div>
          </header>

          @if (!currentSlug() && catalogLoading()) {
            <div
              role="status"
              aria-live="polite"
              data-testid="destinations-overview-skeleton"
              [attr.aria-label]="i18n.pick('Đang tải danh mục khu du lịch và địa danh', 'Loading destinations and landmarks')"
              class="space-y-8"
            >
              <section aria-labelledby="tourist-zones-skeleton-heading" class="space-y-4">
                <div>
                  <h2
                    id="tourist-zones-skeleton-heading"
                    class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance"
                  >
                    {{ i18n.pick('Khu Du Lịch & Thành Phố Nổi\u00A0Bật', 'Featured destinations & cities') }}
                  </h2>
                  <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl text-pretty">
                    {{ i18n.pick('Đang tải danh mục điểm đến toàn\u00A0quốc...', 'Loading destinations across Vietnam...') }}
                  </p>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  @for (item of [1, 2, 3, 4, 5, 6]; track item) {
                    <div
                      class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden animate-pulse motion-reduce:animate-none"
                    >
                      <div class="h-40 w-full bg-[var(--surface-subtle)]"></div>
                      <div class="p-4 space-y-3">
                        <div class="h-4 bg-[var(--surface-subtle)] rounded w-2/3"></div>
                        <div class="h-3 bg-[var(--surface-subtle)] rounded w-1/2"></div>
                        <div class="h-3 bg-[var(--surface-subtle)] rounded w-full"></div>
                      </div>
                    </div>
                  }
                </div>
              </section>

              <section aria-labelledby="landmarks-skeleton-heading" class="space-y-4 pt-2">
                <div>
                  <h2
                    id="landmarks-skeleton-heading"
                    class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance"
                  >
                    {{ i18n.pick('Địa Danh & Thắng Cảnh Hút\u00A0Khách', 'Popular landmarks & attractions') }}
                  </h2>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  @for (item of [1, 2, 3, 4, 5, 6, 7, 8]; track item) {
                    <div
                      class="min-h-11 p-3.5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] flex items-center gap-3 animate-pulse motion-reduce:animate-none"
                    >
                      <div class="w-9 h-9 rounded-xl bg-[var(--surface-subtle)] shrink-0"></div>
                      <div class="flex-1 space-y-2">
                        <div class="h-3.5 bg-[var(--surface-subtle)] rounded w-3/4"></div>
                        <div class="h-3 bg-[var(--surface-subtle)] rounded w-1/2"></div>
                      </div>
                    </div>
                  }
                </div>
              </section>
            </div>
          } @else {
          <!-- A. DANH MỤC KHU DU LỊCH TRỌNG ĐIỂM -->
          <section aria-labelledby="tourist-zones-heading" class="space-y-4">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="tourist-zones-heading"
                  class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance"
                >
                  {{ i18n.pick('Khu Du Lịch & Thành Phố Nổi\u00A0Bật', 'Featured destinations & cities') }}
                </h2>
                <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl text-pretty">
                  {{ i18n.pick('Các điểm đến có mật độ cơ sở lưu trú và địa danh tham quan phong phú\u00A0nhất.', 'Discover destinations with plenty of places to stay and things to see.') }}
                </p>
              </div>
            </div>

            @if (displayedTouristZones().length > 0) {
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                @for (zone of displayedTouristZones(); track zone.slug) {
                  <a
                    [routerLink]="['/booking/destinations', zone.slug]"
                    [queryParams]="stayQueryParams()"
                    data-testid="tourist-zone-card"
                    class="group bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] overflow-hidden hover:shadow-md transition-all flex flex-col cursor-pointer"
                  >
                    <div class="h-40 w-full overflow-hidden relative bg-[var(--surface-subtle)] shrink-0">
                      @if (resolveZoneImageUrl(zone); as zoneImgUrl) {
                        <img
                          [src]="zoneImgUrl"
                          [alt]="zone.name"
                          width="512"
                          height="320"
                          loading="eager"
                          decoding="sync"
                          (error)="onZoneImageError(zone)"
                          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      } @else {
                        <div
                          data-testid="zone-monogram-fallback"
                          class="w-full h-full flex flex-col items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-secondary)] p-4 text-center"
                        >
                          <span
                            class="w-12 h-12 rounded-2xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-display font-bold text-base flex items-center justify-center mb-1.5"
                          >
                            {{ getMonogram(zone.name) }}
                          </span>
                          <span class="text-xs font-semibold text-[var(--text-primary)]">{{
                            resolveZoneProvince(zone)
                          }}</span>
                        </div>
                      }
                    </div>

                    <div class="p-4 flex-1 flex flex-col justify-between space-y-2.5">
                      <div>
                        <h3
                          class="font-display font-bold text-base text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] transition-colors leading-snug text-balance"
                        >
                          {{ zone.name }}
                        </h3>
                        <p class="text-xs font-semibold text-[var(--brand-primary)] mt-1 flex items-center gap-1.5 flex-wrap">
                          <span>{{ resolveZoneProvince(zone) }}</span>
                          @if (resolveZoneLandmarksCount(zone); as lmCount) {
                            <span aria-hidden="true">·</span>
                            <span class="tabular-nums">{{ lmCount }} {{ i18n.pick('địa danh', lmCount === 1 ? 'landmark' : 'landmarks') }}</span>
                          }
                        </p>
                        <p class="text-xs text-[var(--text-secondary)] line-clamp-2 mt-1.5 leading-relaxed text-pretty">
                          {{ zone.description || i18n.pick('Khám phá các điểm nghỉ chân thuận tiện gần danh\u00A0thắng.', 'Explore convenient stays near local sights.') }}
                        </p>
                      </div>

                      <div
                        class="flex items-center justify-between text-xs text-[var(--brand-primary)] font-semibold pt-2.5 border-t border-[var(--border-subtle)]"
                      >
                        <span>{{ i18n.pick('Xem khách sạn gần đó', 'View nearby hotels') }}</span>
                        <i
                          class="pi pi-arrow-right text-xs group-hover:translate-x-1 transition-transform"
                          aria-hidden="true"
                        ></i>
                      </div>
                    </div>
                  </a>
                }
              </div>

              @if (remainingZonesCount() > 0 || visibleZonesLimit() > initialZonesLimit) {
                <div class="pt-2 flex flex-wrap items-center justify-center gap-3">
                  @if (remainingZonesCount() > 0) {
                    <button
                      type="button"
                      data-testid="show-more-zones-btn"
                      (click)="showMoreZones()"
                      class="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] transition-colors cursor-pointer tabular-nums"
                    >
                      <span>{{ i18n.pick('Xem thêm', 'Show') }} {{ remainingZonesCount() }} {{ i18n.pick('điểm đến', remainingZonesCount() === 1 ? 'more destination' : 'more destinations') }}</span>
                      <i class="pi pi-chevron-down text-xs" aria-hidden="true"></i>
                    </button>
                  }
                  @if (visibleZonesLimit() > initialZonesLimit) {
                    <button
                      type="button"
                      data-testid="collapse-zones-btn"
                      (click)="collapseZones()"
                      class="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                    >
                      <span>{{ i18n.pick('Thu gọn', 'Show less') }}</span>
                      <i class="pi pi-chevron-up text-xs" aria-hidden="true"></i>
                    </button>
                  }
                </div>
              }
            }
          </section>

          <!-- B. DANH MỤC ĐỊA DANH NỔI TIẾNG (LANDMARKS) -->
          <section aria-labelledby="landmarks-heading" class="space-y-4 pt-2">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2
                  id="landmarks-heading"
                  class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance"
                >
                  {{ i18n.pick('Địa Danh & Thắng Cảnh Hút\u00A0Khách', 'Popular landmarks & attractions') }}
                </h2>
                <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl text-pretty">
                  {{ i18n.pick('Chọn địa danh để xem cơ sở lưu trú trong bán kính đi bộ dưới\u00A0500m.', 'Choose a landmark to find stays within a 500 m walk.') }}
                </p>
              </div>

              <!-- Quick Search Input -->
              <div class="relative w-full sm:w-72 shrink-0">
                <label for="destination-landmark-search" class="sr-only">
                  {{ i18n.pick('Tìm nhanh địa danh hoặc thắng cảnh', 'Search landmarks and attractions') }}
                </label>
                <i
                  class="pi pi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] text-xs pointer-events-none"
                  aria-hidden="true"
                ></i>
                <input
                  id="destination-landmark-search"
                  data-testid="landmark-quick-search"
                  type="text"
                  [ngModel]="landmarkSearchQuery()"
                  (ngModelChange)="onLandmarkSearchChange($event)"
                  [placeholder]="i18n.pick('Tìm chợ đêm, bãi biển, phố cổ...', 'Search night markets, beaches, historic towns...')"
                  class="w-full min-h-11 pl-9 pr-11 py-2 rounded-xl text-xs font-medium bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-strong)] focus:border-[var(--brand-primary)] focus:outline-none transition-colors placeholder:text-[var(--text-muted)] placeholder:opacity-100"
                />
                @if (landmarkSearchQuery()) {
                  <button
                    type="button"
                    (click)="onLandmarkSearchChange('')"
                    [attr.aria-label]="i18n.pick('Xóa từ khóa tìm địa danh', 'Clear landmark search')"
                    class="min-w-11 min-h-11 flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs cursor-pointer"
                  >
                    <i class="pi pi-times-circle text-xs" aria-hidden="true"></i>
                  </button>
                }
              </div>
            </div>

            @if (displayedLandmarks().length > 0) {
              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                @for (lm of displayedLandmarks(); track lm.slug) {
                  <a
                    [routerLink]="['/booking/destinations', lm.slug]"
                    [queryParams]="stayQueryParams()"
                    data-testid="landmark-card"
                    class="min-h-11 p-3.5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:shadow-sm transition-all flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div class="flex items-center gap-3 min-w-0">
                      <div
                        class="w-9 h-9 rounded-xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] flex items-center justify-center font-bold text-xs shrink-0"
                      >
                        <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
                      </div>
                      <div class="min-w-0">
                        <h3
                          class="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate group-hover:text-[var(--brand-primary)] transition-colors text-balance"
                        >
                          {{ lm.name }}
                        </h3>
                        <p class="text-xs text-[var(--text-secondary)] truncate">
                          {{ formatLandmarkCategory(lm.category) }}
                        </p>
                      </div>
                    </div>
                    <i
                      class="pi pi-angle-right text-xs text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] transition-colors shrink-0"
                      aria-hidden="true"
                    ></i>
                  </a>
                }
              </div>

              @if (
                !landmarkSearchQuery().trim() &&
                (remainingLandmarksCount() > 0 || visibleLandmarksLimit() > initialLandmarksLimit)
              ) {
                <div class="pt-2 flex flex-wrap items-center justify-center gap-3">
                  @if (remainingLandmarksCount() > 0) {
                    <button
                      type="button"
                      data-testid="show-more-landmarks-btn"
                      (click)="showMoreLandmarks()"
                      class="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] transition-colors cursor-pointer tabular-nums"
                    >
                      <span>{{ i18n.pick('Xem thêm', 'Show') }} {{ remainingLandmarksCount() }} {{ i18n.pick('địa danh', remainingLandmarksCount() === 1 ? 'more landmark' : 'more landmarks') }}</span>
                      <i class="pi pi-chevron-down text-xs" aria-hidden="true"></i>
                    </button>
                  }
                  @if (visibleLandmarksLimit() > initialLandmarksLimit) {
                    <button
                      type="button"
                      data-testid="collapse-landmarks-btn"
                      (click)="collapseLandmarks()"
                      class="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                    >
                      <span>{{ i18n.pick('Thu gọn', 'Show less') }}</span>
                      <i class="pi pi-chevron-up text-xs" aria-hidden="true"></i>
                    </button>
                  }
                </div>
              }
            } @else if (landmarkSearchQuery().trim()) {
              <div class="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
                <app-empty-state
                  illustration="map"
                  [title]="i18n.pick('Không tìm thấy địa danh phù\u00A0hợp', 'No matching landmarks')"
                  [description]="i18n.pick('Vui lòng thử từ khóa khác như Chợ Bến Thành, Mỹ Khê, Phố Cổ Hội An hoặc xóa bộ lọc tìm\u00A0kiếm.', 'Try Chợ Bến Thành, Mỹ Khê or Phố Cổ Hội An, or clear your search.')"
                  [actionLabel]="i18n.pick('Xem tất cả địa danh', 'View all landmarks')"
                  (actionClick)="onLandmarkSearchChange('')"
                />
              </div>
            }
          </section>
          }
        }

        <!-- 3. NẾU CÓ SLUG: XEM CƠ SỞ THEO BÁN KÍNH ĐỊA DANH / KHU DU LỊCH ĐÃ CHỌN -->
        @if (currentSlug()) {
          <!-- HEADER ĐỊA DANH ĐƯỢC CHỌN (NO EYEBROW PILL ABOVE H1) -->
          <header
            class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 space-y-5"
          >
            <div class="flex flex-wrap items-end justify-between gap-4">
              <div class="max-w-2xl space-y-2">
                <h1
                  class="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-tight text-balance"
                >
                  {{ i18n.pick('Lưu Trú Quanh', 'Stays near') }} {{ activeTitle() }}
                </h1>
                <p
                  class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed text-pretty"
                >
                  {{ i18n.pick('Hiển thị các cơ sở lưu trú gần nhất, đồng bộ mức giá theo chế độ thuê theo giờ, qua đêm và theo\u00A0ngày.', 'Browse the closest stays with hourly, overnight and daily rates.') }}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-3">
                <a
                  [routerLink]="['/booking/explore']"
                  [queryParams]="exploreDestinationQueryParams()"
                  data-testid="destination-detail-explore-link"
                  class="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--surface-subtle)] hover:bg-[var(--brand-primary)] text-[var(--text-primary)] hover:text-[var(--brand-primary-fg)] transition-colors"
                >
                  <i class="pi pi-map text-xs" aria-hidden="true"></i>
                  <span>{{ i18n.pick('Mở trên bản đồ', 'Open map') }}</span>
                </a>
                <a
                  [routerLink]="['/booking/destinations']"
                  [queryParams]="stayQueryParams()"
                  class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] font-bold transition-colors"
                >
                  <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
                  <span>{{ i18n.pick('Chọn địa danh khác', 'Choose another landmark') }}</span>
                </a>
              </div>
            </div>

            <!-- BỘ LỌC BÁN KÍNH & SẮP XẾP -->
            <div
              class="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4"
            >
              <!-- Bán kính pills -->
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-bold text-[var(--text-secondary)] mr-1">{{ i18n.pick('Bán kính:', 'Radius:') }}</span>
                <button
                  type="button"
                  (click)="setRadius(null)"
                  class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border"
                  [class]="selectedRadiusMeters() === null ? activeFilterClass : inactiveFilterClass"
                >
                  {{ i18n.pick('Tất cả', 'All') }}
                </button>
                <button
                  type="button"
                  (click)="setRadius(500)"
                  class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border inline-flex items-center gap-1.5"
                  [class]="selectedRadiusMeters() === 500 ? activeFilterClass : inactiveFilterClass"
                >
                  <i class="pi pi-directions-alt text-xs" aria-hidden="true"></i>
                  <span>{{ i18n.pick('Ngay sát (< 500m)', 'Very close (< 500 m)') }}</span>
                </button>
                <button
                  type="button"
                  (click)="setRadius(1000)"
                  class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border"
                  [class]="selectedRadiusMeters() === 1000 ? activeFilterClass : inactiveFilterClass"
                >
                  {{ i18n.pick('Đi bộ (< 1 km)', 'Walking distance (< 1 km)') }}
                </button>
                <button
                  type="button"
                  (click)="setRadius(3000)"
                  class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border"
                  [class]="selectedRadiusMeters() === 3000 ? activeFilterClass : inactiveFilterClass"
                >
                  {{ i18n.pick('Lân cận (< 3 km)', 'Nearby (< 3 km)') }}
                </button>
              </div>

              <!-- Sắp xếp -->
              <div class="flex items-center gap-2">
                <label
                  for="destination-sort-select"
                  class="text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {{ i18n.pick('Sắp xếp:', 'Sort by:') }}
                </label>
                <select
                  id="destination-sort-select"
                  [ngModel]="sortBy()"
                  (ngModelChange)="sortBy.set($event)"
                  [attr.aria-label]="i18n.pick('Sắp xếp kết quả cơ sở lưu trú', 'Sort properties')"
                  class="min-h-11 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                >
                  <option value="distance">{{ i18n.pick('Gần nhất', 'Nearest first') }}</option>
                  <option value="price_asc">{{ i18n.pick('Giá thấp nhất', 'Lowest price') }}</option>
                  <option value="rating">{{ i18n.pick('Đánh giá cao nhất', 'Top rated') }}</option>
                </select>
              </div>
            </div>
          </header>

          <!-- KẾT QUẢ TÌM THẤY -->
          <section aria-labelledby="destination-results-heading" class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h2
                id="destination-results-heading"
                class="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] text-balance"
              >
                @if (catalogLoading() || isLoading()) {
                  {{ i18n.pick('Đang tải cơ sở lưu trú phù\u00A0hợp...', 'Loading matching stays...') }}
                } @else {
                  {{ i18n.pick('Tìm thấy', 'Found') }} <span class="tabular-nums">{{ filteredProperties().length }}</span> {{ i18n.pick('cơ sở lưu trú phù\u00A0hợp', filteredProperties().length === 1 ? 'matching stay' : 'matching stays') }}
                }
              </h2>
            </div>

            @if (currentSlug() && (catalogLoading() || isLoading())) {
              <div
                role="status"
                aria-live="polite"
                data-testid="destinations-detail-skeleton"
                [attr.aria-label]="i18n.pick('Đang tải cơ sở lưu trú gần địa danh', 'Loading stays near this landmark')"
                class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                @for (item of [1, 2, 3]; track item) {
                  <div
                    class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden animate-pulse motion-reduce:animate-none"
                  >
                    <div class="h-48 bg-[var(--surface-subtle)]"></div>
                    <div class="p-5 space-y-3">
                      <div class="h-4 bg-[var(--surface-subtle)] rounded w-3/4"></div>
                      <div class="h-3 bg-[var(--surface-subtle)] rounded w-1/2"></div>
                    </div>
                  </div>
                }
              </div>
            } @else if (filteredProperties().length === 0) {
              <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)]">
                <app-empty-state
                  illustration="map"
                  [title]="i18n.pick('Chưa có cơ sở lưu trú trong bán kính\u00A0này', 'No stays within this radius')"
                  [description]="i18n.pick('Quý khách vui lòng mở rộng khoảng cách tìm kiếm hoặc xem toàn bộ khu vực lân\u00A0cận.', 'Try a wider search radius or view all nearby stays.')"
                  [actionLabel]="i18n.pick('Xem mọi khoảng cách', 'Show all distances')"
                  (actionClick)="setRadius(null)"
                />
              </div>
            } @else {
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                @for (
                  prop of filteredProperties();
                  track prop.propertyId || prop.id || prop.slug;
                  let propIdx = $index
                ) {
                  <article
                    data-testid="destination-property-card"
                    class="group bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] overflow-hidden hover:shadow-md transition-all flex flex-col"
                  >
                    <div class="h-48 overflow-hidden relative bg-[var(--surface-subtle)] shrink-0">
                      @if (getPropertyDisplayImage(prop); as propImgUrl) {
                        <img
                          [src]="propImgUrl"
                          [alt]="prop.name"
                          width="400"
                          height="192"
                          [attr.loading]="propIdx < 6 ? 'eager' : 'lazy'"
                          [attr.decoding]="propIdx < 6 ? 'sync' : 'async'"
                          (error)="onPropertyImageError(prop)"
                          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        @if (isIllustration(propImgUrl)) {
                          <span class="absolute bottom-2 left-2 px-2 py-1 text-xs rounded-lg bg-black/70 text-white">{{ i18n.pick('Ảnh minh họa', 'Illustration') }}</span>
                        }
                      } @else {
                        <div
                          data-testid="property-monogram-fallback"
                          class="w-full h-full flex flex-col items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-secondary)] p-4 text-center"
                        >
                          <span
                            class="w-12 h-12 rounded-2xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-display font-bold text-base flex items-center justify-center mb-2"
                          >
                            {{ getMonogram(prop.name) }}
                          </span>
                          <span class="text-xs font-semibold text-[var(--text-primary)]">
                            {{ i18n.pick('Chưa có ảnh thực tế từ cơ sở', 'No property photos available') }}
                          </span>
                          <span class="text-xs text-[var(--text-muted)] mt-0.5 truncate max-w-full">
                            {{ formatLocationBadge(prop) || i18n.pick('Đối tác LuxeStay', 'LuxeStay partner') }}
                          </span>
                        </div>
                      }
                    </div>

                    <div class="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3
                          class="font-display font-bold text-[var(--text-primary)] text-base leading-snug line-clamp-1 text-balance"
                        >
                          <a
                            [routerLink]="['/booking/properties', prop.slug]"
                            [queryParams]="stayQueryParams()"
                            class="hover:text-[var(--brand-primary)] transition-colors"
                          >
                            {{ prop.name }}
                          </a>
                        </h3>
                        <p class="text-xs text-[var(--text-secondary)] mt-1 line-clamp-1 text-pretty">
                          {{ formatPropertyAddress(prop) }}
                        </p>

                        <div class="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
                          <span
                            class="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)] font-semibold"
                          >
                            {{ getPropertyTypeLabel(prop.propertyTypeName || prop.propertyType) }}
                          </span>
                          @if (formatLocationBadge(prop); as locationBadge) {
                            <span
                              data-testid="property-location-badge"
                              class="px-2.5 py-1 rounded-full bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-semibold inline-flex items-center gap-1"
                            >
                              <i class="pi pi-compass text-xs" aria-hidden="true"></i>
                              <span>{{ locationBadge }}</span>
                            </span>
                          }
                          @if (prop.starRating && prop.starRating > 0) {
                            <span
                              class="px-2 py-1 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] font-bold tabular-nums inline-flex items-center gap-1"
                            >
                              <i class="pi pi-star-fill text-xs" aria-hidden="true"></i>
                              <span>{{ prop.starRating }} {{ i18n.pick('sao', prop.starRating === 1 ? 'star' : 'stars') }}</span>
                            </span>
                          }
                          @if (prop.distanceFormatted) {
                            <span
                              class="px-2.5 py-1 rounded-full bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-semibold tabular-nums inline-flex items-center gap-1"
                            >
                              <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
                              <span>{{ i18n.isEnglish() ? prop.distanceFormatted.replace('Cách ', '') : prop.distanceFormatted }}</span>
                            </span>
                          }
                          @if (prop.reviewCount && prop.reviewCount > 0 && prop.ratingAverage > 0) {
                            <span
                              class="inline-flex items-center gap-1 font-bold text-[var(--status-success-fg)] bg-[var(--status-success-bg)] px-2 py-1 rounded-full tabular-nums"
                            >
                              <span>{{ prop.ratingAverage.toFixed(1) }}</span>
                              <span class="font-medium">({{ prop.reviewCount }})</span>
                            </span>
                          } @else {
                            <span class="text-[var(--text-muted)]">{{ i18n.pick('Chưa có đánh giá', 'No reviews yet') }}</span>
                          }
                        </div>
                      </div>

                      <!-- Rental modes -->
                      <div class="flex flex-wrap gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                        @if (prop.allowHourlyBooking) {
                          <span
                            class="px-2 py-1 rounded-md bg-[var(--surface-subtle)] inline-flex items-center gap-1"
                          >
                            <i class="pi pi-clock text-xs" aria-hidden="true"></i>
                            <span>{{ i18n.pick('Theo giờ', 'Hourly') }}</span>
                          </span>
                        }
                        @if (prop.allowOvernightBooking) {
                          <span
                            class="px-2 py-1 rounded-md bg-[var(--surface-subtle)] inline-flex items-center gap-1"
                          >
                            <i class="pi pi-moon text-xs" aria-hidden="true"></i>
                            <span>{{ i18n.pick('Qua đêm', 'Overnight') }}</span>
                          </span>
                        }
                        @if (prop.allowDailyBooking) {
                          <span
                            class="px-2 py-1 rounded-md bg-[var(--surface-subtle)] inline-flex items-center gap-1"
                          >
                            <i class="pi pi-sun text-xs" aria-hidden="true"></i>
                            <span>{{ i18n.pick('Theo ngày', 'Daily') }}</span>
                          </span>
                        }
                      </div>

                      <div
                        class="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2"
                      >
                        <div>
                          <span class="text-xs text-[var(--text-muted)] block">{{ i18n.pick('Giá khởi điểm từ', 'Rates from') }}</span>
                          @if (getPropertyPriceInfo(prop).amount > 0) {
                            <div class="flex items-baseline gap-1 flex-wrap">
                              <span
                                data-testid="property-starting-price"
                                class="text-base font-extrabold text-[var(--brand-primary)] tabular-nums whitespace-nowrap"
                              >
                                {{ getPropertyPriceInfo(prop).amount | vndCurrency }}
                              </span>
                              <span
                                data-testid="property-rate-unit"
                                class="text-xs font-normal text-[var(--text-secondary)] whitespace-nowrap"
                              >
                                {{ getPropertyPriceInfo(prop).unitLabel }}
                              </span>
                            </div>
                          } @else {
                            <span class="text-xs font-semibold text-[var(--text-secondary)]">
                              {{ i18n.pick('Liên hệ báo giá', 'Contact for rates') }}
                            </span>
                          }
                        </div>

                        <a
                          [routerLink]="['/booking/properties', prop.slug]"
                          [queryParams]="stayQueryParams()"
                          data-testid="property-detail-cta"
                          class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors inline-flex items-center gap-1.5 shrink-0"
                        >
                          <span>{{ i18n.pick('Xem phòng', 'View rooms') }}</span>
                          <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                        </a>
                      </div>
                    </div>
                  </article>
                }
              </div>
            }
          </section>
        }
      </div>
    </div>
  `,
})
export class DestinationExplorePageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly publicBookingService = inject(PublicBookingService);
  private readonly destroyRef = inject(DestroyRef);

  readonly initialZonesLimit = 6;
  readonly initialLandmarksLimit = 8;

  readonly activeFilterClass =
    'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]';
  readonly inactiveFilterClass =
    'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]';

  readonly currentSlug = signal<string | null>(this.route.snapshot?.paramMap?.get('slug') ?? null);
  readonly catalogLoading = signal<boolean>(true);
  readonly isLoading = signal<boolean>(Boolean(this.route.snapshot?.paramMap?.get('slug')));
  readonly touristZones = signal<TouristZoneDto[]>([]);
  readonly landmarks = signal<LandmarkDto[]>([]);
  readonly allProperties = signal<PublicPropertyDto[]>([]);

  readonly visibleZonesLimit = signal<number>(this.initialZonesLimit);
  readonly visibleLandmarksLimit = signal<number>(this.initialLandmarksLimit);
  readonly landmarkSearchQuery = signal<string>('');

  readonly selectedRadiusMeters = signal<number | null>(null);
  readonly sortBy = signal<'distance' | 'price_asc' | 'rating'>('distance');
  readonly rawQueryParams = signal<Params>({});

  private readonly retriedZoneSlugs = signal<ReadonlySet<string>>(new Set());
  private readonly erroredZoneSlugs = signal<ReadonlySet<string>>(new Set());
  private readonly erroredPropertyKeys = signal<ReadonlySet<string>>(new Set());

  readonly activeStay = computed<PublicStayContext>(() => {
    try {
      return readPublicStay(this.rawQueryParams());
    } catch {
      return readPublicStay({});
    }
  });

  readonly stayQueryParams = computed<Record<string, string | number>>(() => {
    const stay = this.activeStay();
    const raw = this.rawQueryParams();
    const params: Record<string, string | number> = {
      rentalType: stay.rentalType,
      checkInDate: stay.checkInDate,
      checkOutDate: stay.checkOutDate,
      guests: stay.guests,
    };
    if (stay.rentalType === 'Hourly') {
      params['checkInTime'] = stay.checkInTime;
      params['durationHours'] = stay.durationHours;
    } else if (typeof raw['checkInTime'] === 'string' && raw['checkInTime']) {
      params['checkInTime'] = stay.checkInTime;
    }
    if (typeof raw['promoCode'] === 'string' && raw['promoCode'].trim()) {
      params['promoCode'] = raw['promoCode'].trim().toUpperCase();
    }
    return params;
  });

  readonly exploreDestinationQueryParams = computed<Record<string, string | number>>(() => {
    const base = { ...this.stayQueryParams() };
    const slug = this.currentSlug();
    if (!slug) return base;
    if (this.touristZones().some((z) => z.slug === slug)) {
      base['touristZoneSlug'] = slug;
    } else if (this.landmarks().some((l) => l.slug === slug)) {
      base['landmarkSlug'] = slug;
    } else {
      base['destinationKeyword'] = slug;
    }
    return base;
  });

  readonly activeTitle = computed<string>(() => {
    const slug = this.currentSlug();
    if (!slug) return this.i18n.pick('Khám phá Địa danh', 'Explore landmarks');

    const lm = this.landmarks().find((l) => l.slug === slug);
    if (lm) return lm.name;

    const z = this.touristZones().find((tz) => tz.slug === slug);
    if (z) return z.name;

    return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  });

  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => {
    const slug = this.currentSlug();
    const qp = this.stayQueryParams();
    if (!slug) {
      return [
        { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', icon: 'pi pi-home', isLast: false, queryParams: qp },
        {
          label: this.i18n.pick('Khám phá Địa danh & Khu du lịch', 'Explore landmarks & destinations'),
          url: '/booking/destinations',
          icon: 'pi pi-compass',
          isLast: true,
        },
      ];
    }
    return [
      { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', icon: 'pi pi-home', isLast: false, queryParams: qp },
      {
        label: this.i18n.pick('Địa danh & Khu du lịch', 'Landmarks & destinations'),
        url: '/booking/destinations',
        icon: 'pi pi-compass',
        isLast: false,
        queryParams: qp,
      },
      {
        label: this.activeTitle(),
        url: `/booking/destinations/${slug}`,
        icon: 'pi pi-map-marker',
        isLast: true,
      },
    ];
  });

  private readonly canonicalZoneImageMap = computed<ReadonlyMap<string, string>>(() => {
    const zones = this.touristZones();
    const map = new Map<string, string>();
    const usedSystemFallbacks = new Set<string>();

    // Pass 1: Let signature destination zones claim their exact city-matched exterior .webp first
    for (const zone of zones) {
      const signatureUrl = this.resolveSignatureZoneWebp(zone);
      if (signatureUrl && !usedSystemFallbacks.has(signatureUrl)) {
        usedSystemFallbacks.add(signatureUrl);
        map.set(zone.slug, signatureUrl);
      }
    }

    // Pass 2: Resolve remaining zones with strict single-use exterior .webp deduplication
    for (const zone of zones) {
      if (map.has(zone.slug)) continue;
      const candidate = this.resolveZoneCandidateUrl(zone);
      if (!candidate) {
        map.set(zone.slug, '');
        continue;
      }
      if (!isSystemFallbackImageUrl(candidate)) {
        map.set(zone.slug, candidate);
        continue;
      }
      if (!usedSystemFallbacks.has(candidate)) {
        usedSystemFallbacks.add(candidate);
        map.set(zone.slug, candidate);
      } else {
        map.set(zone.slug, '');
      }
    }

    return map;
  });

  readonly orderedTouristZones = computed<TouristZoneDto[]>(() => {
    const zones = this.touristZones();
    const imageMap = this.canonicalZoneImageMap();
    const withImage: TouristZoneDto[] = [];
    const withoutImage: TouristZoneDto[] = [];
    for (const zone of zones) {
      if (imageMap.get(zone.slug)) {
        withImage.push(zone);
      } else {
        withoutImage.push(zone);
      }
    }
    return [...withImage, ...withoutImage];
  });

  readonly displayedTouristZones = computed<TouristZoneDto[]>(() =>
    this.orderedTouristZones().slice(0, this.visibleZonesLimit())
  );

  readonly remainingZonesCount = computed<number>(() =>
    Math.max(0, this.orderedTouristZones().length - this.displayedTouristZones().length)
  );

  readonly filteredLandmarks = computed<LandmarkDto[]>(() => {
    const query = this.landmarkSearchQuery().trim().toLowerCase();
    if (!query) return this.landmarks();
    return this.landmarks().filter((lm) => {
      const catLabel = translateLandmarkCategory(lm.category);
      return (
        lm.name.toLowerCase().includes(query) ||
        catLabel.toLowerCase().includes(query) ||
        LANDMARK_LABELS_EN[catLabel]?.toLowerCase().includes(query) ||
        (lm.addressHint ?? '').toLowerCase().includes(query) ||
        (lm.slug ?? '').toLowerCase().includes(query)
      );
    });
  });

  readonly displayedLandmarks = computed<LandmarkDto[]>(() => {
    const list = this.filteredLandmarks();
    if (this.landmarkSearchQuery().trim().length > 0) {
      return list;
    }
    return list.slice(0, this.visibleLandmarksLimit());
  });

  readonly remainingLandmarksCount = computed<number>(() =>
    Math.max(0, this.filteredLandmarks().length - this.displayedLandmarks().length)
  );

  readonly filteredProperties = computed<PublicPropertyDto[]>(() => {
    let list = [...this.allProperties()];
    const radius = this.selectedRadiusMeters();
    if (radius !== null) {
      list = list.filter((p) => (getEffectiveDistanceMeters(p) ?? 999999) <= radius);
    }

    const sort = this.sortBy();
    if (sort === 'distance') {
      list.sort(
        (a, b) => (getEffectiveDistanceMeters(a) ?? 999999) - (getEffectiveDistanceMeters(b) ?? 999999)
      );
    } else if (sort === 'price_asc') {
      list.sort(
        (a, b) =>
          (this.getPropertyPriceInfo(a).amount || 999999999) -
          (this.getPropertyPriceInfo(b).amount || 999999999)
      );
    } else if (sort === 'rating') {
      list.sort(
        (a, b) => (b.ratingAverage || b.starRating || 0) - (a.ratingAverage || a.starRating || 0)
      );
    }

    return list;
  });

  readonly isIllustration = isSystemFallbackImageUrl;
  private readonly propertyDisplayImageMap = computed<ReadonlyMap<string, string>>(() => {
    const map = new Map<string, string>();
    const usedSystemFallbacks = new Set<string>();
    const errored = this.erroredPropertyKeys();

    for (const prop of this.filteredProperties()) {
      const key = this.getPropertyKey(prop);
      if (errored.has(key)) {
        map.set(key, '');
        continue;
      }
      const { imageUrl: resolved } = resolveInvariantPropertyCardMedia(prop);
      if (!resolved) {
        map.set(key, '');
        continue;
      }
      if (prop.hasRoomGallery || !isSystemFallbackImageUrl(resolved)) {
        map.set(key, resolved);
        continue;
      }
      if (!usedSystemFallbacks.has(resolved)) {
        usedSystemFallbacks.add(resolved);
        map.set(key, resolved);
      } else {
        map.set(key, '');
      }
    }
    return map;
  });

  ngOnInit(): void {
    const queryParams$ = this.route.queryParams ?? of(this.route.snapshot?.queryParams ?? {});
    queryParams$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((qp) => {
      this.rawQueryParams.set(qp ?? {});
    });

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const slug = params.get('slug');
      const prevSlug = this.currentSlug();
      this.currentSlug.set(slug);
      if (!slug) {
        this.allProperties.set([]);
        this.isLoading.set(false);
      } else {
        if (slug !== prevSlug) {
          this.allProperties.set([]);
        }
        this.isLoading.set(true);
      }
    });

    this.catalogLoading.set(true);
    const catalog$ = forkJoin({
      zones: this.publicBookingService
        .getTouristZones()
        .pipe(catchError(() => of([] as TouristZoneDto[]))),
      landmarks: this.publicBookingService
        .getLandmarks()
        .pipe(catchError(() => of([] as LandmarkDto[]))),
    }).pipe(
      tap(({ zones, landmarks }) => {
        this.touristZones.set(zones ?? []);
        this.landmarks.set(landmarks ?? []);
        this.catalogLoading.set(false);
      }),
      finalize(() => this.catalogLoading.set(false)),
      shareReplay({ bufferSize: 1, refCount: true })
    );

    combineLatest([catalog$, this.route.paramMap])
      .pipe(
        switchMap(([{ zones, landmarks }, params]) => {
          const slug = params.get('slug');
          this.currentSlug.set(slug);
          if (!slug) {
            this.allProperties.set([]);
            this.isLoading.set(false);
            return of(null);
          }

          this.isLoading.set(true);
          const filter: PublicPropertiesFilter = zones.some((z) => z.slug === slug)
            ? { touristZoneSlug: slug }
            : landmarks.some((l) => l.slug === slug)
              ? { landmarkSlug: slug }
              : { destinationKeyword: slug };

          return this.publicBookingService
            .getProperties(filter)
            .pipe(catchError(() => of([] as PublicPropertyDto[])));
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((props) => {
        if (props !== null) {
          this.allProperties.set(
            props
              .filter((p) => !isSyntheticLoadTestListing(p))
              .map((p) => ({
                ...p,
                name: normalizePublicDisplayName(p.name),
                tenantBrandName: normalizePublicDisplayName(p.tenantBrandName),
              }))
          );
          this.isLoading.set(false);
        }
      });
  }

  showMoreZones(): void {
    this.visibleZonesLimit.set(this.orderedTouristZones().length);
  }

  collapseZones(): void {
    this.visibleZonesLimit.set(this.initialZonesLimit);
  }

  showMoreLandmarks(): void {
    this.visibleLandmarksLimit.set(this.filteredLandmarks().length);
  }

  collapseLandmarks(): void {
    this.visibleLandmarksLimit.set(this.initialLandmarksLimit);
  }

  onLandmarkSearchChange(value: string): void {
    this.landmarkSearchQuery.set(value);
  }

  setRadius(meters: number | null): void {
    this.selectedRadiusMeters.set(meters);
  }

  formatLandmarkCategory(category?: string | null): string {
    const label = translateLandmarkCategory(category);
    return this.i18n.isEnglish() ? LANDMARK_LABELS_EN[label] ?? label : label;
  }

  getMonogram(name?: string | null): string {
    return getPropertyMonogram(name);
  }

  normalizeProvince(rawProvince?: string | null): string {
    return normalizeProvinceTo34Standard(rawProvince);
  }

  resolveZoneProvince(zone: TouristZoneDto): string {
    const rawName = zone.provinceName?.trim();
    if (rawName && !rawName.includes('&')) {
      return normalizeProvinceTo34Standard(rawName) || rawName;
    }
    const rawCode = (zone.provinceCode ?? '').trim().padStart(2, '0');
    const canonicalCode = LEGACY_PROVINCE_CODE_ALIASES[rawCode] ?? rawCode;
    const byCode = PROVINCE_CODE_TO_NAME.get(canonicalCode);
    if (byCode) {
      return byCode;
    }
    if (rawName) {
      return normalizeProvinceTo34Standard(rawName) || rawName;
    }
    return this.i18n.pick('Điểm đến', 'Destination');
  }

  resolveZoneLandmarksCount(zone: TouristZoneDto): number {
    if (typeof zone.landmarksCount === 'number' && zone.landmarksCount > 0) {
      return zone.landmarksCount;
    }
    return this.landmarks().filter((lm) => lm.touristZoneSlug === zone.slug).length;
  }

  resolveZoneImageUrl(zone: TouristZoneDto): string {
    if (this.erroredZoneSlugs().has(zone.slug)) {
      return '';
    }
    return this.canonicalZoneImageMap().get(zone.slug) ?? '';
  }

  onZoneImageError(zone: TouristZoneDto): void {
    const direct = toWebpLocalImageUrl(zone.imageUrl);
    if (
      direct &&
      !isSystemFallbackImageUrl(direct) &&
      !this.retriedZoneSlugs().has(zone.slug)
    ) {
      this.retriedZoneSlugs.update((prev) => {
        const next = new Set(prev);
        next.add(zone.slug);
        return next;
      });
      return;
    }
    this.erroredZoneSlugs.update((prev) => {
      const next = new Set(prev);
      next.add(zone.slug);
      return next;
    });
  }

  private resolveSignatureZoneWebp(zone: TouristZoneDto): string | null {
    const direct = this.retriedZoneSlugs().has(zone.slug) ? '' : toWebpLocalImageUrl(zone.imageUrl);
    if (direct && !isSystemFallbackImageUrl(direct)) {
      return null;
    }
    const zoneIdentity = `${zone.slug ?? ''} ${zone.name ?? ''}`.toLowerCase();
    if (/(hoi-an|hội an)/.test(zoneIdentity)) {
      return '/images/riverside-garden-retreat.webp';
    }
    if (/(ha-noi|hà nội|hoàn kiếm|hồ gươm)/.test(zoneIdentity)) {
      return '/images/hanoi-old-quarter-hotel.webp';
    }
    if (/(da-lat|đà lạt)/.test(zoneIdentity)) {
      return '/images/dalat-pine-resort.webp';
    }
    if (/(nha-trang|nha trang)/.test(zoneIdentity)) {
      return '/images/nhatrang-grand-hotel.webp';
    }
    if (/(da-nang|đà nẵng)/.test(zoneIdentity)) {
      return '/images/danang-ocean-suites.webp';
    }
    if (/(quan-1|tphcm|tp-hcm|ho-chi-minh|hồ chí minh|sài gòn|saigon)/.test(zoneIdentity)) {
      return '/images/saigon-riverside-tower.webp';
    }
    return null;
  }

  private resolveZoneCandidateUrl(zone: TouristZoneDto): string {
    const direct = this.retriedZoneSlugs().has(zone.slug) ? '' : toWebpLocalImageUrl(zone.imageUrl);
    if (direct && !isSystemFallbackImageUrl(direct)) {
      return direct;
    }
    // Strictly resolve from the 6 genuine exterior architectural .webp assets (never indoor bedroom or loyalty card photos)
    return this.resolveRegionalZoneWebp(zone);
  }

  private resolveRegionalZoneWebp(zone: TouristZoneDto): string {
    const zoneIdentity = `${zone.slug ?? ''} ${zone.name ?? ''}`.toLowerCase();
    const context = `${zoneIdentity} ${this.resolveZoneProvince(zone).toLowerCase()}`;
    if (/(ha-noi|hà nội|hoàn kiếm|hồ gươm)/.test(zoneIdentity)) {
      return '/images/hanoi-old-quarter-hotel.webp';
    }
    if (/(nha-trang|nha trang)/.test(zoneIdentity)) {
      return '/images/nhatrang-grand-hotel.webp';
    }
    if (/(quan-1|tphcm|tp-hcm|ho-chi-minh|hồ chí minh|sài gòn|saigon)/.test(zoneIdentity)) {
      return '/images/saigon-riverside-tower.webp';
    }
    if (
      /(hoi-an|hội an|huế|hue|ninh bình|ninh-binh|phong nha|phong-nha|tràng an|trang-an|cần thơ|can-tho|bến tre|ben-tre|mekong)/.test(
        context
      )
    ) {
      return '/images/riverside-garden-retreat.webp';
    }
    if (
      /(da-lat|đà lạt|sa-pa|sapa|ha-giang|hà giang|đồng văn|mộc châu|cao bằng|lai châu|lào cai|mang-den|măng đen|tây nguyên|lâm đồng)/.test(
        context
      )
    ) {
      return '/images/dalat-pine-resort.webp';
    }
    if (
      /(da-nang|đà nẵng|vung-tau|vũng tàu|ho-tram|hồ tràm|ha-long|hạ long|quy-nhon|quy nhơn|phú yên|phu-yen|mũi né|mui-ne|phan thiết|phu-quoc|phú quốc|côn đảo|con-dao|cát bà|cat-ba|khánh hòa|quảng ninh)/.test(
        context
      )
    ) {
      return '/images/danang-ocean-suites.webp';
    }
    return '';
  }

  getPropertyDisplayImage(prop: PublicPropertyDto): string {
    return this.propertyDisplayImageMap().get(this.getPropertyKey(prop)) ?? '';
  }

  onPropertyImageError(prop: PublicPropertyDto): void {
    const key = this.getPropertyKey(prop);
    this.erroredPropertyKeys.update((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }

  getPropertyPriceInfo(prop: PublicPropertyDto): PropertyPriceDisplay {
    const stay = this.activeStay();
    const hourly = prop.hourlyStartingPrice ?? prop.hourlyPriceFrom ?? 0;
    const overnight = prop.overnightStartingPrice ?? prop.overnightPriceFrom ?? 0;
    const daily = prop.dailyStartingPrice ?? prop.dailyPriceFrom ?? 0;

    if (stay.rentalType === 'Hourly' && hourly > 0) {
      return { amount: hourly, unitLabel: this.i18n.pick('/ giờ', '/ hour') };
    }
    if (stay.rentalType === 'Overnight' && overnight > 0) {
      return { amount: overnight, unitLabel: this.i18n.pick('/ đêm qua đêm', '/ overnight stay') };
    }
    if (daily > 0) {
      return { amount: daily, unitLabel: this.i18n.pick('/ đêm', '/ night') };
    }

    const genericPrice = prop.startingPriceForSelectedMode || prop.startingPrice || 0;
    if (
      genericPrice > 0 &&
      !(hourly > 0 && genericPrice === hourly && prop.allowDailyBooking === false)
    ) {
      return { amount: genericPrice, unitLabel: this.i18n.pick('/ đêm', '/ night') };
    }
    if (hourly > 0) {
      return { amount: hourly, unitLabel: this.i18n.pick('/ giờ', '/ hour') };
    }
    if (overnight > 0) {
      return { amount: overnight, unitLabel: this.i18n.pick('/ đêm qua đêm', '/ overnight stay') };
    }
    return { amount: 0, unitLabel: this.i18n.pick('/ đêm', '/ night') };
  }

  getPropertyTypeLabel(type?: PropertyType | string | null): string {
    const label = formatCanonicalPropertyTypeLabel(type);
    return this.i18n.isEnglish() ? PROPERTY_LABELS_EN[label] ?? label : label;
  }

  formatLocationBadge(prop: PublicPropertyDto): string {
    return formatPropertyLocationBadge(prop);
  }

  formatPropertyAddress(prop: PublicPropertyDto): string {
    return (
      formatDedupedAddress([
        prop.addressLine || prop.address,
        prop.wardName,
        prop.provinceName || prop.city,
      ]) || this.i18n.pick('Chưa công bố địa chỉ', 'Address unavailable')
    );
  }

  private getPropertyKey(prop: PublicPropertyDto): string {
    return prop.propertyId || prop.id || prop.slug || prop.name;
  }
}
