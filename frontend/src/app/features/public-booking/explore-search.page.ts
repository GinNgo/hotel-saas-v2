import { GuestIconComponent } from '../../shared/components/guest-icon/guest-icon.component';
import { SavePropertyComponent } from './save-property.component';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { I18nService } from '../../core/i18n/i18n.service';
import { BreadcrumbItem } from '../../core/services/breadcrumb.utils';
import { readPublicStay } from '../../core/models/public-stay-context';
import {
  getPropertyMonogram,
  getRegionalPropertyImagePool,
  isSystemFallbackImageUrl,
  normalizeImageForPropertyType,
  resolvePropertyThumbnail,
} from '../../core/utils/hotel-image.util';
import {
  MapMarker,
  OsmTileMapComponent,
  isValidMapCoordinate,
} from '../../shared/components/google-map-picker/osm-tile-map.component';
import {
  assignedPropertyPhotos,
  InvariantPropertyCardMedia,
  formatCanonicalPropertyTypeLabel,
  formatDedupedAddress,
  formatMapPriceLabel,
  formatPropertyLocationBadge,
  getEffectiveDistanceMeters,
  isLiveSeededCatalogPropertySlug,
  isSyntheticLoadTestListing,
  mergeLiveDestinationCatalog,
  normalizePublicDisplayName,
  resolveInvariantPropertyCardMedia,
  resolvePropertyCoordinates,
  spreadApproximateCoordinate,
} from './public-booking-display.util';
import { buildDefaultDestinationSuggestions } from '../../core/utils/destination-suggestions.util';
import { BookingFilterBarComponent } from './components/booking-filter-bar/booking-filter-bar.component';
import {
  AiSmartSearchBarComponent,
  AiSmartSearchFilterSelection,
} from '../../shared/components/ai-smart-search-bar/ai-smart-search-bar.component';
import {
  ALL_PROPERTY_TYPES,
  BookingSortOption,
  DestinationSuggestionDto,
  LandmarkDto,
  PropertyType,
  PublicBookingSearchFilter,
  PublicPropertiesFilter,
  PublicPropertyDto,
  PublicPropertyFacetsDto,
  RentalType,
  SuggestedFilterChipBaseDto,
  SuggestedFilterChipDto,
  TenantBrandDto,
  TouristZoneDto,
  normalizeCanonicalPropertyType,
} from '../../core/models/public-booking.model';
import { LocationService } from '../../core/services/location.service';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { of, Subscription } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  BreadcrumbComponent,
  PaginationComponent,
  PhotoGalleryModalComponent,
  EmptyStateComponent,
  VndCurrencyPipe,
  GalleryPhotoItem,
} from '../../shared';

const GPS_SEARCH_LABEL = 'Đang tìm chỗ nghỉ gần vị trí GPS của bạn';

// Localize known display values only. Keep search terms and API filter values untouched.
const EXPLORE_EN = new Map<string, string>([
  ['Tất cả hạng sao', 'All star ratings'],
  ['5 sao', '5 stars'],
  ['Từ 4 sao', '4 stars & up'],
  ['Từ 3 sao', '3 stars & up'],
  ['Tất cả', 'All'],
  ['Tất cả mức giá', 'All prices'],
  ['Dưới 800k', 'Under VND 800k'],
  ['800k – 2 triệu', 'VND 800k – 2M'],
  ['Trên 2 triệu', 'Over VND 2M'],
  ['Theo giờ linh hoạt', 'Flexible hourly stays'],
  ['Nghỉ qua đêm', 'Overnight stays'],
  ['Gần tôi', 'Near me'],
  ['Thương hiệu độc lập', 'Independent property'],
  ['Chuỗi đã chọn', 'Selected chain'],
  ['Thương hiệu đang chọn', 'Selected brand'],
  ['Khách sạn & Lưu trú', 'Hotel & lodging'],
  ['Khách sạn', 'Hotel'],
  ['Resort nghỉ dưỡng', 'Resort'],
  ['Biệt thự', 'Villa'],
  ['Căn hộ dịch vụ', 'Serviced apartment'],
  ['Khách sạn Boutique', 'Boutique hotel'],
  ['Nhà khách (B&B)', 'Bed & breakfast'],
  ['Nhà nghỉ', 'Motel'],
  ['Căn hộ', 'Apartment'],
  ['Hiện mỗi lượt đặt hỗ trợ một phòng.', 'Only one room per booking is supported.'],
  ['Hình thức thuê không hợp lệ.', 'Invalid stay type.'],
  ['Ngày lưu trú không hợp lệ.', 'Invalid stay dates.'],
  ['Giờ nhận phòng không hợp lệ.', 'Invalid check-in time.'],
  ['Số khách phải từ 1 đến 20.', 'Select between 1 and 20 guests.'],
  ['Số giờ thuê không hợp lệ.', 'Invalid number of hours.'],
  ['Ngày trả phòng phải sau ngày nhận phòng.', 'Check-out must be after check-in.'],
  ['Ngày nhận phòng không được ở quá khứ.', 'Check-in cannot be in the past.'],
  ['Trình duyệt không hỗ trợ định vị GPS.', 'Your browser does not support geolocation.'],
  ['Bạn đã từ chối quyền định vị GPS.', 'Location access was denied.'],
  ['Không thể lấy vị trí GPS hiện tại. Vui lòng thử lại.', 'We could not find your location. Please try again.'],
  ['Đặt theo giờ', 'Hourly booking'],
  ['Đặt qua đêm', 'Overnight booking'],
  ['Lưu trú theo đêm', 'Nightly stay'],
  ['Đánh giá nổi bật', 'Highly rated'],
  ['Cơ sở đã xác minh', 'Verified property'],
  ['Hồ bơi', 'Pool'],
  ['Bể bơi', 'Pool'],
  ['Hồ bơi ngoài trời', 'Outdoor pool'],
  ['Điều hòa', 'Air conditioning'],
  ['Điều hoà', 'Air conditioning'],
  ['Máy lạnh', 'Air conditioning'],
  ['Bãi đỗ xe', 'Parking'],
  ['Chỗ đậu xe', 'Parking'],
  ['Bãi đậu xe miễn phí', 'Free parking'],
  ['Wifi miễn phí', 'Free Wi-Fi'],
  ['WiFi miễn phí', 'Free Wi-Fi'],
  ['Wi-Fi miễn phí', 'Free Wi-Fi'],
  ['Bữa sáng', 'Breakfast'],
  ['Bao gồm bữa sáng', 'Breakfast included'],
  ['Bữa sáng miễn phí', 'Free breakfast'],
  ['Ban công', 'Balcony'],
  ['Hướng biển', 'Sea view'],
  ['Tầm nhìn ra biển', 'Sea view'],
  ['Phòng tắm riêng', 'Private bathroom'],
  ['Bồn tắm', 'Bathtub'],
  ['Máy sấy tóc', 'Hair dryer'],
  ['Tủ lạnh', 'Fridge'],
  ['Phòng gym', 'Gym'],
  ['Trung tâm thể dục', 'Fitness centre'],
  ['Nhà hàng', 'Restaurant'],
  ['Phòng không hút thuốc', 'Non-smoking room'],
  ['Dịch vụ phòng', 'Room service'],
  ['Đưa đón sân bay', 'Airport shuttle'],
  ['Bàn làm việc', 'Desk'],
  ['Két an toàn', 'Safe'],
  ['Lễ tân 24/7', '24-hour reception'],
  ['Dọn phòng hàng ngày', 'Daily housekeeping'],
  ['Thang máy', 'Lift'],
  ['Ấm đun nước', 'Kettle'],
  ['Nước uống miễn phí', 'Free drinking water'],
  ['Tivi', 'TV'],
  ['Truyền hình cáp', 'Cable TV'],
  ['Tủ quần áo', 'Wardrobe'],
  ['Phòng gia đình', 'Family room'],
]);

interface TenantBrandFacet {
  tenantId: string;
  tenantBrandName: string;
  tenantSlug?: string;
  branchCount: number;
}

interface ActiveFilterPill {
  id: string;
  label: string;
  kind: 'propertyType' | 'price' | 'starRating' | 'brand' | 'distance';
  propertyType?: PropertyType;
}

export type ExploreSmartChip =
  | SuggestedFilterChipDto
  | (SuggestedFilterChipBaseDto & {
      filterKey: 'locateGps';
      filterValue: 'gps';
    })
  | (SuggestedFilterChipBaseDto & {
      filterKey: 'propertyType';
      filterValue: PropertyType;
    });

@Component({
  selector: 'app-explore-search-page',
  standalone: true,
  imports: [
    GuestIconComponent,
    SavePropertyComponent,
    CommonModule,
    FormsModule,
    RouterLink,
    A11yModule,
    BookingFilterBarComponent,
    AiSmartSearchBarComponent,
    BreadcrumbComponent,
    EmptyStateComponent,
    PaginationComponent,
    PhotoGalleryModalComponent,
    VndCurrencyPipe,
    OsmTileMapComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .stay-card { overflow-wrap: anywhere; }
    .stay-card h3 { font-size: clamp(1.125rem, 1rem + .4vw, 1.375rem); }
    .stay-card h3 a { max-width: 100%; }
    .stay-card .stay-media { isolation: isolate; }
    .stay-media > img { position: absolute; inset: 0; }
    .stay-card .stay-footer { display: flex; align-items: center; flex-wrap: wrap; gap: .75rem; }
    .stay-card .stay-actions { margin-inline-start: auto; flex-wrap: wrap; justify-content: end; }
    .stay-card .stay-price { font-size: clamp(1.125rem, 1rem + .35vw, 1.375rem); }
    .result-count { font: 700 clamp(1.125rem, 1rem + .4vw, 1.375rem)/1.3 var(--font-display); }
    @media (min-width: 768px) {
      .stay-card .stay-media {
        margin: .75rem 0 .75rem .75rem;
        border-radius: var(--radius-md);
        width: 32%;
        min-height: 13rem;
      }
    }
    @media (max-width: 639px) {
      .view-actions { width: 100%; justify-content: space-between; flex-wrap: wrap; }
      .stay-card .stay-media { height: clamp(10rem, 44vw, 13rem); }
    }
    @media (prefers-reduced-motion: reduce) {
      .stay-card:hover .stay-media > img { transform: none; scale: none; }
    }
  `],
  template: `
    <div class="min-h-screen bg-[var(--surface-canvas)] font-sans pb-20">
      <!-- 1. TOP HEADER & SEARCH BAR BANNER (3-bar compressed chrome F2, F3, F21) -->
      <div class="bg-[var(--surface-card)] text-[var(--text-primary)] py-1.5 sm:py-2.5 px-4 sm:px-6 lg:px-8 border-b border-[var(--border-subtle)]">
        <div class="max-w-7xl mx-auto space-y-1 sm:space-y-1.5">
          <app-breadcrumb
            [customItems]="exploreBreadcrumbItems()"
            [showBackButton]="false"
          />

          <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0 flex-1">
              <h1 class="w-full [overflow-wrap:anywhere] sm:w-auto font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight leading-tight">
                {{ pageTitle() }}
              </h1>
              <p class="hidden sm:block text-xs text-[var(--text-secondary)] shrink-0">
                @if (isLoading()) {
                  <span data-testid="header-loading-count">{{ i18n.pick('Đang tìm chỗ nghỉ phù hợp…', 'Finding matching stays…') }}</span>
                } @else if (!loadError()) {
                  <span class="tabular-nums font-semibold text-[var(--text-primary)]">{{ totalResultCount() }}</span> {{ i18n.pick('cơ sở lưu trú phù hợp', 'matching stays') }}
                }
              </p>
            </div>
            <button
              type="button"
              data-testid="ai-search-toggle-btn"
              [attr.aria-expanded]="aiSearchOpen() || !!aiFilterError()"
              aria-controls="ai-smart-search-panel"
              (click)="aiSearchOpen.set(!aiSearchOpen())"
              class="hidden sm:inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              [class.bg-[var(--brand-primary)]]="aiSearchOpen() || !!aiFilterError()"
              [class.text-[var(--brand-primary-fg)]]="aiSearchOpen() || !!aiFilterError()"
              [class.border-[var(--brand-primary)]]="aiSearchOpen() || !!aiFilterError()"
              [class.bg-[var(--surface-subtle)]]="!aiSearchOpen() && !aiFilterError()"
              [class.text-[var(--text-secondary)]]="!aiSearchOpen() && !aiFilterError()"
              [class.border-[var(--border-subtle)]]="!aiSearchOpen() && !aiFilterError()"
              [class.hover:border-[var(--brand-primary)]]="!aiSearchOpen() && !aiFilterError()"
              [class.hover:text-[var(--brand-primary)]]="!aiSearchOpen() && !aiFilterError()"
            >
              <i class="pi pi-sparkles text-xs" aria-hidden="true"></i>
              <span>{{ i18n.pick('Tìm bằng AI', 'Search with AI') }}</span>
            </button>
          </div>

          <!-- Mobile full-width 2-line search summary bar (< lg) -->
          <button
            type="button"
            data-testid="mobile-search-summary-btn"
            [attr.aria-expanded]="mobileSearchExpanded()"
            (click)="mobileSearchExpanded.set(!mobileSearchExpanded())"
            class="lg:hidden w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] flex flex-col gap-1 text-left text-xs cursor-pointer transition-colors"
          >
            <span class="w-full flex items-center justify-between gap-2 min-w-0">
              <span class="flex items-center gap-1.5 min-w-0 flex-1">
                <app-guest-icon name="search" [size]="17" class="text-[var(--brand-primary)]" />
                <span class="font-semibold text-[var(--text-primary)] truncate">{{ mobileSummaryDestination() }}</span>
              </span>
              <span class="shrink-0 px-2.5 py-0.5 rounded-full bg-[var(--brand-primary-50)] font-bold text-[var(--brand-primary)] whitespace-nowrap">
                @if (mobileSearchExpanded()) {
                  {{ i18n.pick('Thu gọn', 'Collapse') }}
                } @else {
                  {{ i18n.pick('Sửa tìm kiếm', 'Edit search') }}
                }
              </span>
            </span>
            <span
              data-testid="mobile-search-summary-meta"
              class="w-full text-xs text-[var(--text-secondary)] tabular-nums truncate pl-5"
            >
              {{ mobileSummarySecondLine() }}
            </span>
          </button>

          <!-- Component Thanh Tìm Kiếm (collapsible on < lg) -->
          <div
            data-testid="explore-search-controls-wrapper"
            #searchControls
            [class.max-lg:hidden]="!mobileSearchExpanded()"
          >
            <app-booking-filter-bar
              [initialFilter]="searchFilter()"
              [suggestions]="destinationSuggestions()"
              (filterChange)="onFilterBarChange($event)"
            />
            <div class="sm:hidden pt-1.5 flex justify-end">
              <button
                type="button"
                data-testid="drawer-ai-search-toggle-btn"
                [attr.aria-expanded]="aiSearchOpen() || !!aiFilterError()"
                aria-controls="ai-smart-search-panel"
                (click)="aiSearchOpen.set(!aiSearchOpen())"
                class="sm:hidden min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap"
                [class.bg-[var(--brand-primary)]]="aiSearchOpen() || !!aiFilterError()"
                [class.text-[var(--brand-primary-fg)]]="aiSearchOpen() || !!aiFilterError()"
                [class.border-[var(--brand-primary)]]="aiSearchOpen() || !!aiFilterError()"
                [class.bg-[var(--surface-subtle)]]="!aiSearchOpen() && !aiFilterError()"
                [class.text-[var(--text-primary)]]="!aiSearchOpen() && !aiFilterError()"
                [class.border-[var(--border-subtle)]]="!aiSearchOpen() && !aiFilterError()"
              >
                <i
                  class="pi pi-sparkles text-xs shrink-0"
                  [class.text-[var(--brand-primary-fg)]]="aiSearchOpen() || !!aiFilterError()"
                  [class.text-[var(--brand-primary)]]="!aiSearchOpen() && !aiFilterError()"
                  aria-hidden="true"
                ></i>
                <span>{{ i18n.pick('Tìm bằng AI', 'Search with AI') }}</span>
              </button>
            </div>
          </div>

          @if (aiSearchOpen() || aiFilterError()) {
            <div id="ai-smart-search-panel" data-testid="ai-search-panel" class="pt-1">
              <app-ai-smart-search-bar
                [userLatitude]="searchFilter().userLatitude ?? null"
                [userLongitude]="searchFilter().userLongitude ?? null"
                (filtersApply)="onAiFiltersApply($event)"
              />
            </div>
          }
          @if (aiFilterError(); as message) {
            <p role="alert" class="text-sm text-[var(--status-danger-fg)]">{{ displayLabel(message) }}</p>
          }
        </div>
      </div>

      <!-- 2. MAIN 2-COLUMN SEARCH LAYOUT -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-1 sm:pt-2">

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
          @if (mobileFiltersOpen()) {
            <div
              data-testid="mobile-filters-backdrop"
              (click)="closeMobileFilters()"
              class="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
              aria-hidden="true"
            ></div>
          }

          <!-- CỘT TRÁI: SIDEBAR BỘ LỌC CHUYÊN SÂU (desktop sidebar / mobile bottom-sheet drawer) -->
          <aside
            id="explore-filters-panel"
            [class.hidden]="!mobileFiltersOpen()"
            [attr.role]="mobileFiltersOpen() ? 'dialog' : null"
            [attr.aria-modal]="mobileFiltersOpen() ? 'true' : null"
            [attr.aria-labelledby]="mobileFiltersOpen() ? 'explore-filters-heading' : null"
            cdkTrapFocus
            [cdkTrapFocus]="mobileFiltersOpen()"
            [cdkTrapFocusAutoCapture]="mobileFiltersOpen()"
            (keydown.escape)="closeMobileFilters()"
            class="lg:block lg:col-span-3 min-w-0 bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl border border-[var(--border-subtle)] p-5 max-lg:pb-2 space-y-5 lg:sticky lg:top-6 shadow-2xs max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-50 max-lg:max-h-[82dvh] max-lg:overflow-y-auto max-lg:rounded-t-3xl max-lg:rounded-b-none max-lg:shadow-2xl"
          >
            <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 gap-2">
              <h2 id="explore-filters-heading" class="font-bold text-[var(--text-primary)] text-sm flex items-center gap-2">
                <app-guest-icon name="filters" [size]="20" class="text-[var(--brand-primary)]" />
                <span>{{ i18n.pick('Bộ lọc chuyên sâu', 'More filters') }}</span>
              </h2>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  (click)="resetSidebarFilters()"
                  class="min-h-11 px-2 inline-flex items-center text-xs text-[var(--brand-primary)] hover:underline font-medium cursor-pointer"
                >
                  {{ i18n.pick('Đặt lại', 'Reset') }}
                </button>
                <button
                  type="button"
                  (click)="closeMobileFilters()"
                  [attr.aria-label]="i18n.pick('Đóng bộ lọc', 'Close filters')"
                  class="lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <i class="pi pi-times text-xs" aria-hidden="true"></i>
                </button>
              </div>
            </div>

            @if (smartFilterChips().length > 0) {
              <div class="sm:hidden" data-testid="mobile-drawer-quick-presets">
                <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  {{ i18n.pick('Gợi ý nhanh', 'Quick picks') }}
                </h3>
                <div class="flex flex-wrap gap-1.5">
                  @for (chip of smartFilterChips(); track chip.id) {
                    <button
                      type="button"
                      (click)="onSmartChipClick(chip)"
                      class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border"
                      [class.bg-[var(--brand-primary)]]="isChipActive(chip)"
                      [class.text-[var(--brand-primary-fg)]]="isChipActive(chip)"
                      [class.border-[var(--brand-primary)]]="isChipActive(chip)"
                      [class.bg-[var(--surface-subtle)]]="!isChipActive(chip)"
                      [class.text-[var(--text-secondary)]]="!isChipActive(chip)"
                      [class.border-[var(--border-subtle)]]="!isChipActive(chip)"
                    >
                      <span>{{ chipLabel(chip) }}</span>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- 1. Loại hình Chỗ nghỉ (core) -->
            @if (visiblePropertyTypes().length > 0) {
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  {{ i18n.pick('Loại hình lưu trú', 'Property type') }}
                </h3>
                <div class="space-y-1">
                  @for (type of displayedPropertyTypes(); track type.value) {
                    <label
                      [for]="'property-type-' + type.value"
                      class="min-h-11 px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer text-xs"
                      [class.bg-[var(--brand-primary-50)]]="isPropertyTypeSelected(type.value)"
                      [class.text-[var(--brand-primary)]]="isPropertyTypeSelected(type.value)"
                      [class.font-semibold]="isPropertyTypeSelected(type.value)"
                      [class.text-[var(--text-secondary)]]="!isPropertyTypeSelected(type.value)"
                      [class.font-medium]="!isPropertyTypeSelected(type.value)"
                      [class.hover:bg-[var(--surface-subtle)]]="!isPropertyTypeSelected(type.value)"
                      data-testid="sidebar-property-type"
                    >
                      <span class="flex items-center gap-2 min-w-0">
                        <input
                          [id]="'property-type-' + type.value"
                          [name]="'propertyType-' + type.value"
                          type="checkbox"
                          [checked]="isPropertyTypeSelected(type.value)"
                          (change)="togglePropertyType(type.value)"
                          class="w-[18px] h-[18px] rounded accent-[var(--brand-primary)] focus:ring-[var(--focus-ring)] shrink-0 cursor-pointer"
                        />
                        <span>{{ getPropertyTypeLabel(type.value) }}</span>
                      </span>
                      @if (type.count > 0 && !hasPartialFacetCounts()) {
                        <span class="text-[var(--text-muted)] font-semibold tabular-nums shrink-0">{{ type.count }}</span>
                      }
                    </label>
                  }
                </div>
                @if (visiblePropertyTypes().length > 4) {
                  <button
                    type="button"
                    data-testid="toggle-all-property-types-btn"
                    (click)="showAllPropertyTypes.set(!showAllPropertyTypes())"
                    class="mt-1 min-h-11 px-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
                  >
                    <span>
                      {{ showAllPropertyTypes() ? i18n.pick('Thu gọn loại hình', 'Show fewer types') : i18n.pick('Xem thêm loại hình', 'Show more types') }}
                    </span>
                    <i class="pi text-xs" [ngClass]="showAllPropertyTypes() ? 'pi-chevron-up' : 'pi-chevron-down'" aria-hidden="true"></i>
                  </button>
                }
              </div>
            }

            <!-- 2. Khoảng giá dự kiến (core) -->
            <div data-testid="sidebar-budget-group">
              <h3 id="sidebar-budget-heading" class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                {{ i18n.pick('Ngân sách dự kiến', 'Budget') }}
              </h3>
              <div role="radiogroup" aria-labelledby="sidebar-budget-heading" class="space-y-1">
                @for (range of budgetPresets; track range.key) {
                  <label
                    [for]="'budget-range-' + range.key"
                    class="min-h-11 px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer text-xs"
                    [class.bg-[var(--brand-primary-50)]]="isBudgetPresetActive(range)"
                    [class.text-[var(--brand-primary)]]="isBudgetPresetActive(range)"
                    [class.font-semibold]="isBudgetPresetActive(range)"
                    [class.text-[var(--text-secondary)]]="!isBudgetPresetActive(range)"
                    [class.font-medium]="!isBudgetPresetActive(range)"
                    [class.hover:bg-[var(--surface-subtle)]]="!isBudgetPresetActive(range)"
                  >
                    <span class="flex items-center gap-2 min-w-0">
                      <input
                        [id]="'budget-range-' + range.key"
                        type="radio"
                        role="radio"
                        name="budgetPreset"
                        [attr.aria-checked]="isBudgetPresetActive(range)"
                        [checked]="isBudgetPresetActive(range)"
                        (change)="applyPriceRange(range.key, range.min, range.max)"
                        class="w-[18px] h-[18px] accent-[var(--brand-primary)] focus:ring-[var(--focus-ring)] shrink-0 cursor-pointer"
                      />
                      <span>{{ displayLabel(range.label) }}</span>
                    </span>
                    @if (isBudgetPresetActive(range)) {
                      <i class="pi pi-check text-xs text-[var(--brand-primary)] shrink-0" aria-hidden="true"></i>
                    }
                  </label>
                }
              </div>
            </div>

            <!-- 3. Hạng sao (secondary progressive disclosure) -->
            <details
              data-testid="sidebar-star-rating-group"
              [attr.open]="selectedMinStar() !== null ? '' : null"
              class="group border-t border-[var(--border-subtle)] pt-3"
            >
              <summary class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--brand-primary)]">
                <span>{{ i18n.pick('Hạng sao', 'Star rating') }}</span>
                <span class="inline-flex items-center gap-1.5 normal-case font-semibold text-[var(--brand-primary)]">
                  @if (selectedMinStar() !== null) {
                    <span>{{ starLabel(selectedMinStar()!) }}</span>
                  }
                  <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] transition-transform group-open:rotate-180" aria-hidden="true"></i>
                </span>
              </summary>
              <div role="radiogroup" [attr.aria-label]="i18n.pick('Hạng sao', 'Star rating')" class="mt-2 space-y-1">
                @for (opt of starRatingOptions; track opt.label) {
                  <label
                    [for]="'star-rating-' + (opt.value ?? 'all')"
                    class="min-h-11 px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer text-xs"
                    [class.bg-[var(--brand-primary-50)]]="minStarRating() === opt.value"
                    [class.text-[var(--brand-primary)]]="minStarRating() === opt.value"
                    [class.font-semibold]="minStarRating() === opt.value"
                    [class.text-[var(--text-secondary)]]="minStarRating() !== opt.value"
                    [class.font-medium]="minStarRating() !== opt.value"
                    [class.hover:bg-[var(--surface-subtle)]]="minStarRating() !== opt.value"
                  >
                    <span class="flex items-center gap-2 min-w-0">
                      <input
                        [id]="'star-rating-' + (opt.value ?? 'all')"
                        type="radio"
                        role="radio"
                        name="minStarRating"
                        [attr.aria-checked]="minStarRating() === opt.value"
                        [checked]="minStarRating() === opt.value"
                        (change)="selectMinStarRating(opt.value)"
                        class="w-[18px] h-[18px] accent-[var(--brand-primary)] focus:ring-[var(--focus-ring)] shrink-0 cursor-pointer"
                      />
                      <span>{{ displayLabel(opt.label) }}</span>
                    </span>
                    @if (minStarRating() === opt.value) {
                      <i class="pi pi-check text-xs text-[var(--brand-primary)] shrink-0" aria-hidden="true"></i>
                    }
                  </label>
                }
              </div>
            </details>

            <!-- 4. Chuỗi Thương hiệu (secondary progressive disclosure) -->
            @if (tenantBrandFacets().length > 0 || isAnyTenantBrandSelected()) {
              <details
                data-testid="sidebar-brands-disclosure"
                [attr.open]="hasActiveBrandOrGps() ? '' : null"
                class="group border-t border-[var(--border-subtle)] pt-3"
              >
                <summary class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--brand-primary)]">
                  <span>{{ i18n.pick('Chuỗi thương hiệu', 'Hotel chains') }}</span>
                  <span class="inline-flex items-center gap-1.5 normal-case font-semibold text-[var(--brand-primary)]">
                    @if (isAnyTenantBrandSelected()) {
                      <span>{{ i18n.pick('Đang lọc', 'Active') }}</span>
                    }
                    <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] transition-transform group-open:rotate-180" aria-hidden="true"></i>
                  </span>
                </summary>
                <div class="mt-2 space-y-1">
                  <label
                    for="tenant-brand-all"
                    class="min-h-11 px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer text-xs"
                    [class.bg-[var(--brand-primary-50)]]="!isAnyTenantBrandSelected()"
                    [class.text-[var(--brand-primary)]]="!isAnyTenantBrandSelected()"
                    [class.font-semibold]="!isAnyTenantBrandSelected()"
                    [class.text-[var(--text-secondary)]]="isAnyTenantBrandSelected()"
                    [class.font-medium]="isAnyTenantBrandSelected()"
                    [class.hover:bg-[var(--surface-subtle)]]="isAnyTenantBrandSelected()"
                  >
                    <span class="flex items-center gap-2 min-w-0">
                      <input
                        id="tenant-brand-all"
                        type="radio"
                        name="tenantBrand"
                        [checked]="!isAnyTenantBrandSelected()"
                        (change)="selectTenantBrand(null)"
                        class="w-[18px] h-[18px] accent-[var(--brand-primary)] focus:ring-[var(--focus-ring)] shrink-0 cursor-pointer"
                      />
                      <span>{{ i18n.pick('Tất cả chuỗi', 'All chains') }}</span>
                    </span>
                    <span class="flex items-center gap-1.5 shrink-0">
                      @if (!hasPartialFacetCounts()) {
                        <span class="text-[var(--text-muted)] font-semibold tabular-nums">{{ allBrandsFacetCount() }}</span>
                      }
                      @if (!isAnyTenantBrandSelected()) {
                        <i class="pi pi-check text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                      }
                    </span>
                  </label>
                  @for (tenant of visibleTenantBrandFacets(); track tenant.tenantId || tenant.tenantSlug || $index) {
                    <label
                      [for]="'tenant-brand-' + $index"
                      class="min-h-11 px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer text-xs"
                      [class.bg-[var(--brand-primary-50)]]="isTenantBrandSelected(tenant)"
                      [class.text-[var(--brand-primary)]]="isTenantBrandSelected(tenant)"
                      [class.font-semibold]="isTenantBrandSelected(tenant)"
                      [class.text-[var(--text-secondary)]]="!isTenantBrandSelected(tenant)"
                      [class.font-medium]="!isTenantBrandSelected(tenant)"
                      [class.hover:bg-[var(--surface-subtle)]]="!isTenantBrandSelected(tenant)"
                    >
                      <span class="flex items-center gap-2 min-w-0">
                        <input
                          [id]="'tenant-brand-' + $index"
                          type="radio"
                          name="tenantBrand"
                          [checked]="isTenantBrandSelected(tenant)"
                          (change)="selectTenantBrand(tenant.tenantId || null, tenant.tenantSlug ?? null)"
                          class="w-[18px] h-[18px] accent-[var(--brand-primary)] focus:ring-[var(--focus-ring)] shrink-0 cursor-pointer"
                        />
                        <span class="truncate">{{ displayLabel(tenant.tenantBrandName) }}</span>
                      </span>
                      <span class="flex items-center gap-1.5 shrink-0">
                        @if (!hasPartialFacetCounts() && (serverFacets() !== null || tenant.branchCount > 0)) {
                          <span class="text-[var(--text-muted)] font-semibold tabular-nums">{{ tenant.branchCount }}</span>
                        }
                        @if (isTenantBrandSelected(tenant)) {
                          <i class="pi pi-check text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                        }
                      </span>
                    </label>
                  }
                </div>
                @if (tenantBrandFacets().length > 3) {
                  <button
                    type="button"
                    data-testid="toggle-all-brands-btn"
                    (click)="showAllBrands.set(!showAllBrands())"
                    class="mt-1 min-h-11 px-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
                  >
                    <span>
                      {{ showAllBrands() ? i18n.pick('Thu gọn danh sách chuỗi', 'Show fewer chains') : i18n.pick('Xem thêm ' + (tenantBrandFacets().length - 3) + ' chuỗi', 'Show more chains (' + (tenantBrandFacets().length - 3) + ')') }}
                    </span>
                    <i class="pi text-xs" [ngClass]="showAllBrands() ? 'pi-chevron-up' : 'pi-chevron-down'" aria-hidden="true"></i>
                  </button>
                }
              </details>
            }

            <!-- 5. Khoảng cách (secondary progressive disclosure, all 4 radius options directly visible) -->
            <details
              data-testid="sidebar-distance-disclosure"
              [attr.open]="hasActiveBrandOrGps() ? '' : null"
              class="group border-t border-[var(--border-subtle)] pt-3"
            >
              <summary class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--brand-primary)]">
                <span>{{ i18n.pick('Khoảng cách', 'Distance') }}</span>
                <span class="inline-flex items-center gap-1.5 normal-case font-semibold text-[var(--brand-primary)]">
                  @if (maxDistanceMeters() !== null) {
                    <span>{{ formatRadiusLabel(maxDistanceMeters()!) }}</span>
                  } @else if (hasActiveGps()) {
                    <span>{{ i18n.pick('GPS bật', 'GPS on') }}</span>
                  }
                  <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] transition-transform group-open:rotate-180" aria-hidden="true"></i>
                </span>
              </summary>
              <div class="mt-2 space-y-1">
                @for (opt of distanceOptions; track opt.label) {
                  <button
                    type="button"
                    (click)="setMaxDistance(opt.value)"
                    [attr.aria-pressed]="maxDistanceMeters() === opt.value"
                    class="min-h-11 w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer text-xs"
                    [class.bg-[var(--brand-primary-50)]]="maxDistanceMeters() === opt.value"
                    [class.text-[var(--brand-primary)]]="maxDistanceMeters() === opt.value"
                    [class.font-semibold]="maxDistanceMeters() === opt.value"
                    [class.text-[var(--text-secondary)]]="maxDistanceMeters() !== opt.value"
                    [class.font-medium]="maxDistanceMeters() !== opt.value"
                    [class.hover:bg-[var(--surface-subtle)]]="maxDistanceMeters() !== opt.value"
                  >
                    <span>{{ displayLabel(opt.label) }}</span>
                    @if (maxDistanceMeters() === opt.value) {
                      <i class="pi pi-check text-xs text-[var(--brand-primary)] shrink-0" aria-hidden="true"></i>
                    }
                  </button>
                }
              </div>
              <p class="mt-2 text-xs text-[var(--text-muted)]" data-testid="radius-basis-hint">
                {{ radiusBasisHint() }}
              </p>
              @if (searchFilter().userLatitude == null || searchFilter().userLongitude == null) {
                <button
                  type="button"
                  data-testid="sidebar-locate-gps-btn"
                  (click)="locateNearbyOnMap()"
                  [disabled]="isMapLocating()"
                  class="mt-2.5 w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--brand-primary-50)] hover:bg-[var(--brand-primary-100)] text-[var(--brand-primary)] border border-[var(--brand-primary-200)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <i class="pi text-xs" [ngClass]="isMapLocating() ? 'pi-compass pi-spin' : 'pi-map-marker'" aria-hidden="true"></i>
                  <span>{{ isMapLocating() ? i18n.pick('Đang định vị...', 'Locating...') : i18n.pick('Định vị GPS gần tôi', 'Use my location') }}</span>
                </button>
                <p class="mt-1 text-xs text-[var(--text-muted)]">
                  {{ i18n.pick('Bật GPS để đo khoảng cách thực tế từ vị trí của bạn', 'Enable GPS to measure distance from your location') }}
                </p>
              }
              @if (mapGeoError()) {
                <p role="alert" data-testid="sidebar-geo-error" class="mt-2 text-xs text-[var(--status-danger-fg)] font-medium">
                  {{ displayLabel(mapGeoError()) }}
                </p>
              }
            </details>

            <div class="lg:hidden sticky bottom-0 z-10 bg-[var(--surface-card)] pt-3 pb-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                data-testid="mobile-filters-apply-btn"
                (click)="closeMobileFilters()"
                class="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold cursor-pointer transition-colors"
              >
                  @if (isLoading()) {
                    {{ i18n.pick('Đóng bộ lọc · Đang tìm…', 'Close filters · Searching…') }}
                  } @else if (loadError()) {
                    {{ i18n.pick('Đóng bộ lọc', 'Close filters') }}
                  } @else {
                    {{ i18n.pick('Xem', 'View') }} {{ totalResultCount() }} {{ i18n.pick('kết quả', 'results') }}
                  }
              </button>
            </div>
          </aside>

          <!-- CỘT PHẢI: KẾT QUẢ TÌM KIẾM & DANH SÁCH KHÁCH SẠN (9 CỘT) -->
          <main class="lg:col-span-9 min-w-0 space-y-1.5 sm:space-y-2.5">
            <h2 class="sr-only">{{ i18n.pick('Danh sách chỗ nghỉ phù hợp', 'Matching properties') }}</h2>
            @if (promoCode(); as activePromo) {
              <div
                data-testid="active-promo-banner"
                class="bg-[var(--status-success-bg)] border border-[var(--status-success-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-8 h-8 rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center shrink-0">
                    <i class="pi pi-ticket text-sm" aria-hidden="true"></i>
                  </span>
                  <div class="min-w-0">
                    <p class="text-xs font-bold text-[var(--status-success-fg)] truncate">
                      {{ i18n.pick('Đang áp dụng mã khuyến mãi:', 'Applied promo code:') }} <span class="font-mono uppercase">{{ activePromo }}</span>
                    </p>
                    <p class="text-xs text-[var(--status-success-fg)] opacity-90">
                      {{ i18n.pick('Mã ưu đãi sẽ được tự động mang sang trang chi tiết và giữ phòng.', 'Your promo code will carry over to the property and reservation pages.') }}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="clearPromoCode()"
                  [attr.aria-label]="i18n.pick('Xóa mã khuyến mãi', 'Remove promo code')"
                  class="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <i class="pi pi-times text-xs" aria-hidden="true"></i>
                  <span>{{ i18n.pick('Bỏ mã', 'Remove code') }}</span>
                </button>
              </div>
            }

            @if (hasActiveGps()) {
              <div
                data-testid="active-gps-banner"
                class="bg-[var(--brand-primary-50)] border border-[var(--brand-primary-200)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-8 h-8 rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] flex items-center justify-center shrink-0">
                    <i class="pi pi-compass text-sm" aria-hidden="true"></i>
                  </span>
                  <div class="min-w-0 space-y-0.5">
                    <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <p class="text-xs font-bold text-[var(--text-primary)] truncate">
                        {{ geoLabel() }}
                      </p>
                      <button
                        type="button"
                        data-testid="gps-relocate-btn"
                        (click)="locateNearbyOnMap()"
                        [disabled]="isMapLocating()"
                        class="min-h-11 px-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <i class="pi text-xs" [ngClass]="isMapLocating() ? 'pi-spin pi-compass' : 'pi-refresh'" aria-hidden="true"></i>
                        <span>{{ isMapLocating() ? i18n.pick('Đang định vị...', 'Locating...') : i18n.pick('Định vị lại', 'Refresh location') }}</span>
                      </button>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <span>{{ i18n.pick('Khoảng cách đo theo đường chim bay · ưu tiên gần nhất', 'Straight-line distance · nearest first') }}</span>
                      @if (gpsAccuracyMeters() !== null) {
                        @if (gpsAccuracyMeters()! > 500) {
                          <span
                            data-testid="gps-accuracy-warning"
                            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] font-semibold"
                          >
                            {{ i18n.pick('Định vị qua Wi-Fi/IP (sai số ~±' + (gpsAccuracyMeters()! / 1000).toFixed(1) + 'km) — nên chọn trực tiếp quận/tỉnh nếu vị trí bị lệch',
                    'Wi-Fi/IP location (accuracy ±' + (gpsAccuracyMeters()! / 1000).toFixed(1) + ' km). Select your district or province if the location is inaccurate.') }}
                          </span>
                        } @else if (gpsAccuracyMeters()! <= 150) {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] font-semibold tabular-nums">
                            {{ i18n.pick('GPS chính xác', 'GPS accuracy') }} ~±{{ gpsAccuracyMeters() }}m
                          </span>
                        } @else {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] font-semibold tabular-nums">
                            {{ i18n.pick('Độ chính xác', 'Accuracy') }} ~±{{ gpsAccuracyMeters() }}m
                          </span>
                        }
                      }
                    </div>
                  </div>
                </div>
                <div data-testid="gps-banner-controls" class="flex flex-wrap items-center gap-1.5">
                  @for (distOpt of [
                    { label: '< 1km', value: 1000 },
                    { label: '< 3km', value: 3000 },
                    { label: '< 5km', value: 5000 }
                  ]; track distOpt.label) {
                    <button
                      type="button"
                      (click)="setMaxDistance(distOpt.value)"
                      class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer"
                      [class.bg-[var(--brand-primary)]]="maxDistanceMeters() === distOpt.value"
                      [class.text-[var(--brand-primary-fg)]]="maxDistanceMeters() === distOpt.value"
                      [class.border-[var(--brand-primary)]]="maxDistanceMeters() === distOpt.value"
                      [class.bg-[var(--surface-card)]]="maxDistanceMeters() !== distOpt.value"
                      [class.text-[var(--text-secondary)]]="maxDistanceMeters() !== distOpt.value"
                      [class.border-[var(--border-subtle)]]="maxDistanceMeters() !== distOpt.value"
                    >
                      {{ distOpt.label }}
                    </button>
                  }
                  <button
                    type="button"
                    (click)="clearGpsLocation()"
                    class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--status-danger-bg)] hover:opacity-90 text-[var(--status-danger-fg)] border border-[var(--status-danger-border)] transition-colors cursor-pointer"
                  >
                    {{ i18n.pick('Tắt GPS', 'Turn off GPS') }}
                  </button>
                </div>
              </div>
            }

            <!-- THANH ĐIỀU HƯỚNG KẾT QUẢ, GỢI Ý NHANH & SẮP XẾP -->
            <div
              data-testid="explore-results-toolbar"
              class="py-2.5 sm:py-3 border-b border-[var(--border-subtle)]"
            >
              <div
                data-testid="explore-toolbar-actions"
                class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-2 sm:gap-3"
              >
                <div role="status" aria-atomic="true" class="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">
                  @if (isLoading()) {
                    <span class="text-xs sm:text-sm font-semibold text-[var(--text-secondary)] whitespace-nowrap" data-testid="toolbar-loading-count">
                      {{ i18n.pick('Đang tìm chỗ nghỉ phù hợp…', 'Searching for places to stay…') }}
                    </span>
                  } @else if (loadError()) {
                    <span class="text-sm font-semibold text-[var(--text-secondary)]">{{ i18n.pick('Chưa tải được kết quả', 'Could not load results') }}</span>
                  } @else if (hasStrictRadiusFilter()) {
                    <span class="text-xs sm:text-sm font-bold text-[var(--text-primary)] tabular-nums" data-testid="strict-radius-count">
                      {{ directFilteredProperties().length }} {{ i18n.pick('cơ sở lưu trú trong bán kính', directFilteredProperties().length === 1 ? 'property within' : 'properties within') }} {{ formatRadiusLabel(maxDistanceMeters()!) }}
                    </span>
                    @if (!hasActiveGps() && !searchFilter().landmarkSlug) {
                      <span
                        data-testid="radius-landmark-fallback-badge"
                        class="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-md bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--brand-primary-200)]"
                      >
                        <span>{{ i18n.pick('Tính từ địa danh gần nhất', 'From the nearest landmark') }}</span>
                        <button
                          type="button"
                          (click)="locateNearbyOnMap()"
                          class="min-h-11 inline-flex items-center px-2 font-bold underline hover:opacity-80 cursor-pointer"
                        >
                          {{ i18n.pick('Bật GPS của tôi', 'Enable GPS') }}
                        </button>
                      </span>
                    }
                    @if (expandedNearbyProperties().length > 0) {
                      <span class="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] tabular-nums">
                        +{{ expandedNearbyProperties().length }} {{ i18n.pick('gợi ý ngoài bán kính', 'more nearby options outside this radius') }}
                      </span>
                    }
                  } @else {
                    <span class="result-count text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                      {{ i18n.pick('Tìm thấy', 'Found') }} {{ totalResultCount() }} {{ i18n.pick('chỗ nghỉ', 'stays') }}
                    </span>
                  }
                  <span class="hidden sm:inline text-xs text-[var(--text-muted)]" aria-hidden="true">·</span>
                  <span class="hidden sm:inline text-xs text-[var(--text-muted)] whitespace-nowrap">
                    <strong class="text-[var(--brand-primary)]">{{ getRentalModeLabel(searchFilter().rentalType) }}</strong>
                  </span>
                </div>

                <!-- Mobile Filter Drawer Trigger + Symmetric List/Map Switcher -->
                <div class="view-actions flex items-center gap-1.5 shrink-0 sm:ml-auto">
                  <button
                    #mobileFiltersToggleBtn
                    type="button"
                    data-testid="mobile-filters-toggle-btn"
                    [attr.aria-expanded]="mobileFiltersOpen()"
                    aria-controls="explore-filters-panel"
                    (click)="toggleMobileFilters()"
                    class="lg:hidden min-h-11 px-2 sm:px-3 py-1.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    <app-guest-icon name="filters" [size]="17" class="text-[var(--brand-primary)]" />
                    <span>{{ i18n.pick('Bộ lọc', 'Filters') }}</span>
                    @if (activeSidebarFilterCount() > 0) {
                      <span
                        data-testid="mobile-filters-count-badge"
                        class="px-1.5 py-0.5 rounded-full text-xs font-bold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] tabular-nums"
                      >
                        {{ activeSidebarFilterCount() }}
                      </span>
                    }
                  </button>

                  <div class="inline-flex p-0.5 sm:p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] shrink-0" role="group" [attr.aria-label]="i18n.pick('Chế độ hiển thị', 'View mode')">
                    <button
                      type="button"
                      data-testid="view-mode-list-btn"
                      [attr.aria-pressed]="viewMode() === 'list'"
                      (click)="switchViewMode('list')"
                      class="min-h-11 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      [class.bg-[var(--brand-primary)]]="viewMode() === 'list'"
                      [class.text-[var(--brand-primary-fg)]]="viewMode() === 'list'"
                      [class.shadow-2xs]="viewMode() === 'list'"
                      [class.text-[var(--text-secondary)]]="viewMode() !== 'list'"
                      [class.hover:text-[var(--text-primary)]]="viewMode() !== 'list'"
                    >
                      <app-guest-icon name="list" [size]="17" class="hidden sm:inline-flex" />
                      <span>{{ i18n.pick('Danh sách', 'List') }}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="view-mode-map-btn"
                      [attr.aria-pressed]="viewMode() === 'map'"
                      (click)="switchViewMode('map')"
                      class="min-h-11 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      [class.bg-[var(--brand-primary)]]="viewMode() === 'map'"
                      [class.text-[var(--brand-primary-fg)]]="viewMode() === 'map'"
                      [class.shadow-2xs]="viewMode() === 'map'"
                      [class.text-[var(--text-secondary)]]="viewMode() !== 'map'"
                      [class.hover:text-[var(--text-primary)]]="viewMode() !== 'map'"
                    >
                      <app-guest-icon name="map" [size]="17" class="hidden sm:inline-flex" />
                      <span>{{ i18n.pick('Bản đồ', 'Map') }}</span>
                    </button>
                  </div>
                </div>

                <!-- Row 2 on < sm: Sort + conditional active-filter clear pill -->
                <div class="flex items-center justify-between gap-2 w-full sm:w-auto min-w-0 shrink-0">
                  <div class="flex items-center gap-1.5 flex-1 sm:flex-none min-w-0">
                    <label for="sortBySelect" class="text-xs font-medium text-[var(--text-muted)] whitespace-nowrap shrink-0">
                      {{ i18n.pick('Sắp xếp:', 'Sort by:') }}
                    </label>
                    <select
                      id="sortBySelect"
                      name="sortBy"
                      [ngModel]="sortBy()"
                      (ngModelChange)="onSortChange($event)"
                      [attr.aria-label]="i18n.pick('Sắp xếp kết quả', 'Sort results')"
                      class="min-h-11 flex-1 sm:flex-none w-full sm:w-auto min-w-0 text-xs font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-2.5 sm:px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] cursor-pointer shadow-2xs truncate"
                    >
                      @if (hasActiveGps() || sortBy() === 'distance_asc') {
                        <option value="distance_asc">{{ i18n.pick('Gần tôi nhất', 'Nearest to me') }}</option>
                      } @else {
                        <option value="recommended">{{ i18n.pick('Phù hợp nhất', 'Recommended') }}</option>
                      }
                      <option value="price_asc">{{ i18n.pick('Giá thấp đến cao', 'Price: low to high') }}</option>
                      <option value="price_desc">{{ i18n.pick('Giá cao đến thấp', 'Price: high to low') }}</option>
                      <option value="rating_desc">{{ i18n.pick('Đánh giá cao nhất', 'Top rated') }}</option>
                    </select>
                  </div>
                  @if (activeSidebarFilterCount() > 0) {
                    <button
                      type="button"
                      data-testid="toolbar-clear-filters-btn"
                      (click)="resetSidebarFilters()"
                      class="sm:hidden min-h-11 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--brand-primary-200)] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{{ i18n.pick('Xóa lọc', 'Clear filters') }} ({{ activeSidebarFilterCount() }})</span>
                      <span aria-hidden="true" class="font-bold leading-none">×</span>
                    </button>
                  }
                </div>
              </div>

              @if (!loadError() && smartFilterChips().length > 0) {
                <div
                  data-testid="smart-filter-chips-bar"
                  class="hidden sm:flex items-center gap-2 pt-2.5 mt-2.5 border-t border-[var(--border-subtle)] overflow-x-auto"
                  [attr.aria-label]="i18n.pick('Gợi ý bộ lọc thông minh AI', 'AI filter suggestions')"
                >
                  <span class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] shrink-0">
                    <i class="pi pi-sparkles text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Gợi ý nhanh:', 'Quick picks:') }}</span>
                  </span>
                  <div class="flex items-center gap-1.5 flex-nowrap">
                    @for (chip of smartFilterChips().slice(0, 4); track chip.id) {
                      <button
                        type="button"
                        (click)="onSmartChipClick(chip)"
                        class="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap"
                        [class.bg-[var(--brand-primary)]]="isChipActive(chip)"
                        [class.text-[var(--brand-primary-fg)]]="isChipActive(chip)"
                        [class.border-[var(--brand-primary)]]="isChipActive(chip)"
                        [class.bg-[var(--surface-subtle)]]="!isChipActive(chip)"
                        [class.text-[var(--text-secondary)]]="!isChipActive(chip)"
                        [class.border-[var(--border-subtle)]]="!isChipActive(chip)"
                        [class.hover:bg-[var(--border-subtle)]]="!isChipActive(chip)"
                      >
                        <span>{{ chipLabel(chip) }}</span>
                        @if (chip.count && !hasPartialFacetCounts()) {
                          <span
                            class="text-xs px-1.5 py-0.5 rounded-full tabular-nums"
                            [ngClass]="isChipActive(chip)
                              ? 'bg-black/15 dark:bg-white/25 text-[var(--brand-primary-fg)]'
                              : 'bg-[var(--border-subtle)] text-[var(--text-secondary)]'"
                          >
                            {{ chip.count }}
                          </span>
                        }
                      </button>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- MOBILE ACTIVE FILTER PILLS (F18) -->
            @if (activeFilterPills().length > 0) {
              <div
                data-testid="mobile-active-filter-pills"
                class="sm:hidden flex flex-wrap gap-1.5"
                [attr.aria-label]="i18n.pick('Bộ lọc đang áp dụng', 'Active filters')"
              >
                @for (pill of activeFilterPills(); track pill.id) {
                  <button
                    type="button"
                    [attr.data-testid]="'dismiss-filter-' + pill.id"
                    (click)="clearActiveFilterPill(pill)"
                    [attr.aria-label]="i18n.pick('Bỏ lọc ', 'Remove filter: ') + pill.label"
                    class="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--brand-primary-200)] hover:bg-[var(--brand-primary-100)] transition-colors cursor-pointer"
                  >
                    <span>{{ pill.label }}</span>
                    <span aria-hidden="true" class="font-bold leading-none">×</span>
                  </button>
                }
              </div>
            }

            <!-- TRẠNG THÁI LOADING / ERROR / EMPTY -->
            @if (isLoading()) {
              <div
                role="status"
                [attr.aria-label]="i18n.pick('Đang tải danh sách chỗ nghỉ', 'Loading properties')"
                data-testid="explore-loading-skeleton"
                class="space-y-3"
              >
                <span class="sr-only">{{ i18n.pick('Đang tải danh sách chỗ nghỉ...', 'Loading properties...') }}</span>
                @for (item of [1, 2, 3]; track item) {
                  <div
                    class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden flex flex-col md:flex-row animate-pulse"
                    aria-hidden="true"
                  >
                    <div class="md:w-64 h-40 sm:h-52 shrink-0 bg-[var(--surface-subtle)]"></div>
                    <div class="p-3.5 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div class="space-y-2.5">
                        <div class="flex items-start justify-between gap-3">
                          <div class="space-y-2 flex-1">
                            <div class="h-3 w-24 rounded bg-[var(--surface-subtle)]"></div>
                            <div class="h-5 w-3/4 rounded bg-[var(--surface-subtle)]"></div>
                            <div class="h-3 w-1/2 rounded bg-[var(--surface-subtle)]"></div>
                          </div>
                          <div class="h-6 w-16 rounded-md bg-[var(--surface-subtle)] shrink-0"></div>
                        </div>
                        <div class="flex gap-1.5 pt-1">
                          <div class="h-5 w-20 rounded-md bg-[var(--surface-subtle)]"></div>
                          <div class="h-5 w-24 rounded-md bg-[var(--surface-subtle)]"></div>
                        </div>
                      </div>
                      <div class="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                        <div class="space-y-1.5">
                          <div class="h-3 w-20 rounded bg-[var(--surface-subtle)]"></div>
                          <div class="h-6 w-32 rounded bg-[var(--surface-subtle)]"></div>
                        </div>
                        <div class="h-11 w-36 rounded-xl bg-[var(--surface-subtle)]"></div>
                      </div>
                    </div>
                  </div>
                }
              </div>
            } @else if (loadError()) {
              <div role="alert" data-testid="explore-load-error" class="bg-[var(--surface-card)] rounded-2xl border border-[var(--status-danger-border)] p-5 sm:p-10 text-center space-y-3">
                <i class="pi pi-exclamation-circle text-[var(--status-danger-fg)] text-3xl" aria-hidden="true"></i>
                <h3 class="text-base font-bold text-[var(--text-primary)]">{{ i18n.pick('Không thể tải dữ liệu tìm kiếm', 'Unable to load search results') }}</h3>
                <p class="text-xs text-[var(--text-muted)] max-w-md mx-auto text-pretty">
                  {{ i18n.pick('Lịch lưu trú và bộ lọc của bạn vẫn được giữ nguyên. Vui lòng thử lại sau giây&nbsp;lát.', 'Your dates and filters are saved. Please try again shortly.') }}
                </p>
                <button
                  type="button"
                  data-testid="retry-search" (click)="loadPublicProperties()"
                  class="min-h-11 px-4 py-2 bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] text-xs font-bold rounded-xl hover:bg-[var(--brand-primary-hover)] cursor-pointer"
                >
                  {{ i18n.pick('Tải lại', 'Retry') }}
                </button>
              </div>
            } @else if (filteredProperties().length === 0) {
              <div data-testid="explore-empty" class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)]">
                <app-empty-state
                  illustration="map"
                  [title]="i18n.pick('Chưa tìm thấy cơ sở phù hợp', 'No matching stays')"
                  [description]="activeSidebarFilterCount()
                    ? i18n.pick('Thử bỏ bớt bộ lọc. Điểm đến và lịch lưu trú của bạn sẽ được giữ nguyên.', 'Remove some filters. Your destination and dates will stay the same.')
                    : i18n.pick('Thử thay đổi điểm đến, ngày lưu trú hoặc số khách để tìm thêm chỗ nghỉ.', 'Try a different destination, dates or guest count.')"
                  [actionLabel]="activeSidebarFilterCount() ? i18n.pick('Xóa bộ lọc', 'Clear filters') : i18n.pick('Đổi tìm kiếm', 'Change search')"
                  (actionClick)="activeSidebarFilterCount() ? resetSidebarFilters() : editSearch()"
                />
              </div>
            } @else {
              <ng-template #strictRadiusNoticeTemplate>
                @if (hasStrictRadiusFilter() && directFilteredProperties().length === 0) {
                  <div
                    data-testid="strict-radius-empty-notice"
                    class="rounded-2xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div class="space-y-0.5">
                      <p class="text-xs font-bold text-[var(--status-warning-fg)]">
                        {{ i18n.pick('Không có cơ sở lưu trú nào trong bán kính', 'No properties within') }} {{ formatRadiusLabel(maxDistanceMeters()!) }}
                      </p>
                      <p class="text-xs text-[var(--status-warning-fg)] opacity-90">
                        {{ i18n.pick('Bạn có thể nới rộng bán kính tìm kiếm hoặc xem các gợi ý lân cận gần nhất bên dưới.', 'Try a wider search radius or browse nearby options below.') }}
                      </p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                      @if (maxDistanceMeters()! < 10000) {
                        <button
                          type="button"
                          (click)="setMaxDistance(10000)"
                          class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer transition-colors"
                        >
                          {{ i18n.pick('Mở rộng &lt; 10km', 'Expand to &lt; 10 km') }}
                        </button>
                      }
                      <button
                        type="button"
                        (click)="setMaxDistance(null)"
                        class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] cursor-pointer transition-colors"
                      >
                        {{ i18n.pick('Xem tất cả quanh đây', 'Show all nearby') }}
                      </button>
                    </div>
                  </div>
                }
              </ng-template>

              <ng-template #propertyListCard let-property let-cardIndex="index">
                    <article
                      class="stay-card bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden hover:shadow-md hover:border-[var(--brand-primary)] transition-all flex flex-col md:flex-row group"
                    >
                      <!-- Ảnh đại diện -->
                      <div class="stay-media relative md:w-64 h-40 sm:h-52 md:h-auto shrink-0 overflow-hidden bg-[var(--surface-subtle)]">
                        @if (getCardThumbnailUrl(property); as cardThumb) {
                          <img
                            [src]="cardThumb"
                            [alt]="property.name"
                            (error)="markMapThumbBroken(property.id || property.slug || property.propertyId)"
                            width="288"
                            height="208"
                            class="w-full h-full object-cover bg-[var(--surface-subtle)] group-hover:scale-105 transition-transform duration-500"
                            [attr.loading]="cardIndex < 10 ? 'eager' : 'lazy'"
                            [attr.decoding]="cardIndex < 10 ? 'sync' : 'async'"
                          />
                        } @else {
                          <div
                            data-testid="property-monogram-placeholder"
                            class="w-full h-full min-h-[160px] sm:min-h-[208px] px-4 pt-11 pb-4 flex flex-col items-center justify-center text-center bg-[var(--surface-subtle)] gap-2"
                          >
                            <span
                              data-testid="property-monogram-badge"
                              class="w-12 h-12 rounded-2xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-display text-base font-bold tracking-wider flex items-center justify-center shrink-0"
                              aria-hidden="true"
                            >
                              {{ getMonogram(property) }}
                            </span>
                            <div class="space-y-0.5 max-w-[208px]">
                              <span class="block text-xs font-semibold text-[var(--text-secondary)] leading-snug">
                                {{ i18n.pick('Chưa có ảnh thực tế từ cơ sở', 'No property photos yet') }}
                              </span>
                              @if (getPropertyCompactLocation(property); as placeholderLoc) {
                                <span class="block text-xs text-[var(--text-muted)] truncate">
                                  {{ placeholderLoc }}
                                </span>
                              }
                            </div>
                          </div>
                        }
                        <app-save-property class="absolute top-2 right-2 z-10" [property]="property" [mode]="searchFilter().rentalType" />
                        <div class="absolute top-3 left-3 max-w-[calc(100%-4.5rem)]">
                          <span
                            data-testid="property-type-badge"
                            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xs"
                          >
                            {{ getCombinedTypeAndStarLabel(property) }}
                          </span>
                        </div>

                        @if (getCardThumbnailUrl(property)) {
                          @if (isCardIllustration(property)) {
                            <span class="absolute bottom-2 left-2 px-2 py-1 text-xs rounded-lg bg-black/70 text-white">{{ i18n.pick('Ảnh minh họa', 'Illustration') }}</span>
                          }
                          @if (property.hasRoomGallery || !isCardIllustration(property)) {
                            <button
                              type="button"
                              data-testid="property-view-gallery-btn"
                              (click)="openGalleryModal(property)"
                              class="min-h-11 absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-black/75 hover:bg-black/90 backdrop-blur-xs text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                              [attr.aria-label]="i18n.pick('Xem ảnh ', 'View photos of ') + property.name" [title]="i18n.pick('Xem toàn bộ ảnh', 'View all photos')"
                            >
                              <i class="pi pi-images text-xs" aria-hidden="true"></i>
                              <span>{{ i18n.pick('Xem ảnh', 'Photos') }}</span>
                            </button>
                          }
                        }
                      </div>

                      <!-- Thông tin chi tiết (<= 4 clusters: Title+Rating, Single Location+Distance, Price+CTA) -->
                      <div class="p-3.5 sm:p-5 flex-1 min-w-0 flex flex-col justify-between space-y-2 sm:space-y-2.5">
                        <div>
                          <!-- Cluster 2: Property Title + Rating -->
                          <div class="flex flex-wrap items-start justify-between gap-2">
                            <h3 class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] transition-colors min-w-0">
                              <a
                                [routerLink]="['/booking/properties', property.slug]"
                                [queryParams]="propertyLinkQueryParams()"
                                class="inline-flex items-center min-h-11 leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md"
                              >
                                {{ property.name }}
                              </a>
                            </h3>

                            <div class="text-right self-center">
                              @if (property.reviewCount > 0 && property.ratingAverage > 0) {
                                <span class="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)] bg-[var(--surface-subtle)] px-2 py-0.5 rounded-md border border-[var(--border-subtle)] tabular-nums">
                                  <i class="pi pi-star-fill text-amber-500 text-xs" aria-hidden="true"></i>
                                  <span>{{ property.ratingAverage | number:'1.1-1' }}</span>
                                  <span class="text-xs text-[var(--text-muted)]">({{ property.reviewCount }})</span>
                                </span>
                              } @else {
                                <span class="text-xs text-[var(--text-muted)] font-medium">{{ i18n.pick('Chưa có đánh giá', 'No reviews yet') }}</span>
                              }
                            </div>
                          </div>

                          <!-- Cluster 3: Single non-redundant distance-first location line -->
                          @if (getPropertyPrimaryDistanceLabel(property) || getPropertyCompactLocation(property) || property.isExpandedNearbySuggestion) {
                            <div
                              data-testid="property-meta-row"
                              class="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)] min-w-0"
                            >
                              <i class="pi pi-map-marker text-xs text-[var(--brand-primary)] shrink-0" aria-hidden="true"></i>
                              @if (getPropertyPrimaryDistanceLabel(property); as distLabel) {
                                <span
                                  data-testid="property-distance-badge"
                                  class="font-semibold text-[var(--text-primary)] tabular-nums min-w-0 [overflow-wrap:anywhere]"
                                >
                                  {{ distLabel }}
                                </span>
                              }
                              @if (getPropertyPrimaryDistanceLabel(property) && getPropertyCompactLocation(property)) {
                                <span class="text-[var(--text-muted)] shrink-0" aria-hidden="true"> · </span>
                              }
                              @if (getPropertyCompactLocation(property); as compactLoc) {
                                <span class="min-w-0 [overflow-wrap:anywhere]">{{ compactLoc }}</span>
                              }
                              @if (property.isExpandedNearbySuggestion) {
                                <span
                                  data-testid="expanded-nearby-badge"
                                  class="shrink-0 inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]"
                                >
                                  {{ i18n.pick('Gợi ý mở rộng lân cận', 'Nearby suggestion') }}
                                </span>
                              }
                            </div>
                          }

                          @if (getPropertyAmenityPreview(property); as amenityPreview) {
                            <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                              @for (amenity of amenityPreview; track amenity) {
                                <span class="px-2 py-0.5 rounded-md text-xs font-medium bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                                  {{ displayLabel(amenity) }}
                                </span>
                              }
                            </div>
                          }
                        </div>

                        <!-- Cluster 4: Clean Price & Primary CTA footer -->
                        <div class="pt-2.5 sm:pt-3 border-t border-[var(--border-subtle)] stay-footer">
                          <div class="min-w-0">
                            @if (property.startingPriceForSelectedMode > 0) {
                              <span class="text-xs text-[var(--text-muted)] block">{{ i18n.pick('Giá khởi điểm', 'Starting price') }}</span>
                              <div class="flex flex-wrap items-baseline gap-x-1">
                                <span class="stay-price font-sans tabular-nums font-bold tracking-tight text-[var(--text-primary)]">
                                  {{ property.startingPriceForSelectedMode | vndCurrency }}
                                </span>
                                <span class="text-xs text-[var(--text-muted)]">/ {{ getPriceUnitShort(searchFilter().rentalType) }}</span>
                              </div>
                            } @else {
                              <span class="text-sm font-semibold text-[var(--text-secondary)]">{{ i18n.pick('Liên hệ báo giá', 'Contact for rates') }}</span>
                            }
                            <span data-testid="stay-context" class="block text-xs tabular-nums text-[var(--text-secondary)] mt-1">
                              {{ stayContext() }}
                            </span>
                          </div>

                          <div class="stay-actions flex items-center gap-2">
                            <button
                              type="button"
                              (click)="selectPropertyForMap(property); switchViewMode('map')"
                              class="hidden sm:inline-flex min-h-11 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors items-center gap-1 cursor-pointer"
                              [title]="i18n.pick('Xem vị trí trên bản đồ', 'View location on the map')"
                            >
                              <app-guest-icon name="map" [size]="16" class="text-[var(--text-muted)]" />
                              <span>{{ i18n.pick('Bản đồ', 'Map') }}</span>
                            </button>
                            <a
                              [routerLink]="['/booking/properties', property.slug]"
                              [queryParams]="propertyLinkQueryParams()"
                              [attr.aria-label]="i18n.pick('Xem phòng tại ', 'View rooms at ') + property.name" data-testid="property-card-cta-link"
                              class="min-h-11 px-3.5 sm:px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-all cursor-pointer shadow-2xs hover:shadow-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <span>{{ i18n.pick('Xem phòng', 'View rooms') }}</span>
                              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
              </ng-template>

              @if (viewMode() === 'list') {
                <!-- DANH SÁCH THẺ KHÁCH SẠN (CARDS) -->
                <div class="space-y-3">
                  <ng-container *ngTemplateOutlet="strictRadiusNoticeTemplate" />

                  @for (property of directPaginatedProperties(); track property.propertyId) {
                    <ng-container *ngTemplateOutlet="propertyListCard; context: { $implicit: property, index: $index }" />
                  }

                  @if (expandedPaginatedProperties().length > 0) {
                    <div
                      data-testid="expanded-nearby-section-header"
                      class="pt-2 pb-1 flex items-center gap-2 text-xs font-bold text-[var(--status-warning-fg)]"
                    >
                      <span class="px-2.5 py-1 rounded-lg bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] inline-flex items-center gap-1.5">
                        <i class="pi pi-compass text-[var(--status-warning-fg)]" aria-hidden="true"></i>
                        @if (hasStrictRadiusFilter()) {
                          <span>{{ i18n.pick('Gợi ý gần nhất ngoài bán kính', 'Nearest stays outside the radius of') }} {{ formatRadiusLabel(maxDistanceMeters()!) }} ({{ expandedNearbyProperties().length }} {{ i18n.pick('cơ sở', expandedNearbyProperties().length === 1 ? 'property' : 'properties') }})</span>
                        } @else {
                          <span>{{ i18n.pick('Gợi ý lân cận gần nhất', 'Closest nearby stays') }} ({{ expandedNearbyProperties().length }} {{ i18n.pick('cơ sở', expandedNearbyProperties().length === 1 ? 'property' : 'properties') }})</span>
                        }
                      </span>
                      <div class="flex-1 h-px bg-[var(--status-warning-border)]"></div>
                    </div>

                    @for (property of expandedPaginatedProperties(); track property.propertyId) {
                      <ng-container *ngTemplateOutlet="propertyListCard; context: { $implicit: property, index: directPaginatedProperties().length + $index }" />
                    }
                  }
                </div>

                <!-- PHÂN TRANG (PAGINATION) -->
                @if (totalResultCount() > 0) {
                  <nav
                    [attr.aria-label]="i18n.pick('Phân trang di động', 'Mobile pagination')"
                    data-testid="mobile-pagination-bar"
                    class="sm:hidden mt-4 px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-2xs flex flex-nowrap items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      data-testid="mobile-pagination-prev"
                      (click)="onPageChange(currentPage() - 1)"
                      [disabled]="currentPage() <= 1"
                      class="min-h-11 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <i class="pi pi-angle-left text-xs" aria-hidden="true"></i>
                      <span>{{ i18n.pick('Trước', 'Previous') }}</span>
                    </button>
                    <span
                      data-testid="mobile-pagination-badge"
                      class="px-3 py-1.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap"
                    >
                      {{ i18n.pick('Trang', 'Page') }} {{ currentPage() }} / {{ totalPages() > 0 ? totalPages() : 1 }}
                    </span>
                    <button
                      type="button"
                      data-testid="mobile-pagination-next"
                      (click)="onPageChange(currentPage() + 1)"
                      [disabled]="currentPage() >= (totalPages() > 0 ? totalPages() : 1)"
                      class="min-h-11 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <span>{{ i18n.pick('Sau', 'Next') }}</span>
                      <i class="pi pi-angle-right text-xs" aria-hidden="true"></i>
                    </button>
                  </nav>

                  <div class="hidden sm:block mt-4 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-2xs">
                    <app-pagination
                      [english]="i18n.isEnglish()"
                      [page]="currentPage()"
                      [pageSize]="pageSize()"
                      [totalCount]="totalResultCount()"
                      [unitLabel]="i18n.pick('cơ sở lưu trú', 'properties')"
                      [pageSizeLabel]="i18n.pick('Hiển thị:', 'Show:')"
                      (pageChange)="onPageChange($event)"
                      (pageSizeChange)="onPageSizeChange($event)"
                    />
                  </div>
                }
              } @else {
                <!-- BẢN ĐỒ OPENSTREETMAP + DANH SÁCH (bản đồ hiển thị trước trên mobile) -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start" data-testid="map-split-view">
                  <!-- Cột danh sách cơ sở cuộn (5 cols) -->
                  <div class="order-2 lg:order-none lg:col-span-5 min-w-0 space-y-3 lg:max-h-[640px] lg:overflow-y-auto pr-1 relative" data-testid="map-split-list">
                    <ng-template #propertyMapCard let-property let-cardIndex="index">
                      <div
                        data-testid="map-property-card"
                        class="w-full p-3 bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl border transition-all space-y-2 hover:shadow-md"
                        [ngClass]="isMapPropertySelected(property) ? 'border-[var(--brand-primary)] ring-2 ring-[var(--focus-ring)]' : 'border-[var(--border-subtle)]'"
                      >
                        <button
                          type="button"
                          data-testid="map-card-select-btn"
                          (click)="selectPropertyForMap(property)"
                          class="w-full text-left flex gap-3 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                        >
                          @if (getCardThumbnailUrl(property); as mapCardThumb) {
                            <img
                              [src]="mapCardThumb"
                              [alt]="property.name"
                              (error)="markMapThumbBroken(property.id || property.slug || property.propertyId)"
                              width="80"
                              height="80"
                              class="w-20 h-20 rounded-xl object-cover shrink-0 bg-[var(--surface-subtle)]"
                              [attr.loading]="cardIndex < 10 ? 'eager' : 'lazy'"
                              [attr.decoding]="cardIndex < 10 ? 'sync' : 'async'"
                            />
                          } @else {
                            <div
                              data-testid="map-card-monogram-placeholder"
                              class="w-20 h-20 rounded-xl bg-[var(--surface-subtle)] flex items-center justify-center shrink-0"
                            >
                              <span class="w-9 h-9 rounded-lg bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-display text-xs font-bold tracking-wider flex items-center justify-center" aria-hidden="true">
                                {{ getMonogram(property) }}
                              </span>
                            </div>
                          }
                          <div class="flex-1 min-w-0">
                            <div class="flex flex-wrap items-start justify-between gap-x-2 gap-y-0.5">
                              <span
                                data-testid="map-card-brand-label"
                                class="text-xs font-extrabold text-[var(--brand-primary)] uppercase tracking-wider leading-snug break-words"
                              >
                                {{ displayLabel(property.tenantBrandName) }}
                              </span>
                              @if (property.reviewCount > 0 && property.ratingAverage > 0) {
                                <span class="text-xs font-bold text-[var(--status-success-fg)] shrink-0 inline-flex items-center gap-0.5 tabular-nums">
                                  <i class="pi pi-star-fill text-xs text-amber-500" aria-hidden="true"></i>
                                  <span>{{ property.ratingAverage | number:'1.1-1' }} ({{ property.reviewCount }})</span>
                                </span>
                              } @else {
                                <span class="text-xs text-[var(--text-muted)] shrink-0">{{ i18n.pick('Chưa có đánh giá', 'No reviews yet') }}</span>
                              }
                            </div>
                            <h3 class="font-display text-sm font-bold text-[var(--text-primary)] truncate mt-0.5">
                              {{ property.name }}
                            </h3>
                            <p class="text-xs text-[var(--text-secondary)] truncate mt-0.5 flex items-center gap-1">
                              <i class="pi pi-map-marker text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                              <span>{{ getPropertyShortAddress(property) }}</span>
                            </p>
                            @if (property.distanceFormatted || property.distanceMeters != null || property.isExpandedNearbySuggestion) {
                              <div class="flex flex-wrap items-center gap-1 mt-1">
                                @if (property.distanceFormatted || property.distanceMeters != null) {
                                  <span
                                    data-testid="map-property-distance-badge"
                                    class="inline-flex items-center gap-0.5 text-xs font-bold px-1.5 py-0.5 rounded bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--brand-primary-200)] tabular-nums"
                                  >
                                    <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
                                    <span>{{ propertyDistance(property) }}</span>
                                  </span>
                                }
                                @if (property.isExpandedNearbySuggestion) {
                                  <span class="inline-flex items-center text-xs font-semibold px-1.5 py-0.5 rounded bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                                    {{ i18n.pick('Gợi ý mở rộng lân cận', 'Nearby suggestion') }}
                                  </span>
                                }
                              </div>
                            }
                          </div>
                        </button>
                        <div class="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                          <span class="text-xs font-sans tabular-nums font-bold text-[var(--brand-primary)] whitespace-nowrap">
                            @if (property.startingPriceForSelectedMode > 0) {
                              {{ i18n.pick('Từ', 'From') }} {{ property.startingPriceForSelectedMode | vndCurrency }}
                              <span data-testid="map-card-price-unit" class="text-[var(--text-muted)] font-normal"> / {{ getPriceUnitShort(searchFilter().rentalType) }}</span>
                            } @else {
                              {{ i18n.pick('Báo giá', 'Get a quote') }}
                            }
                          </span>
                          <div class="flex flex-wrap items-center gap-2 ml-auto">
                            <button
                              type="button"
                              data-testid="map-card-locate-btn"
                              (click)="selectPropertyForMap(property)"
                              [attr.aria-pressed]="isMapPropertySelected(property)"
                              class="min-h-11 px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                              [ngClass]="isMapPropertySelected(property)
                                ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]'
                                : 'bg-[var(--surface-subtle)] hover:bg-[var(--brand-primary-50)] text-[var(--text-primary)] hover:text-[var(--brand-primary)] border-[var(--border-strong)]'"
                            >
                              <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
                              <span>{{ isMapPropertySelected(property) ? i18n.pick('Đang hiển thị', 'Selected') : i18n.pick('Định vị', 'Locate') }}</span>
                            </button>
                            <a
                              [routerLink]="['/booking/properties', property.slug]"
                              [queryParams]="propertyLinkQueryParams()"
                              data-testid="map-card-view-rooms-link"
                              class="min-h-11 px-3 py-1.5 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <span>{{ i18n.pick('Xem phòng', 'View rooms') }}</span>
                              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                            </a>
                          </div>
                        </div>
                      </div>
                    </ng-template>

                    <ng-container *ngTemplateOutlet="strictRadiusNoticeTemplate" />

                    @for (property of displayedDirectMapProperties(); track property.propertyId) {
                      <ng-container *ngTemplateOutlet="propertyMapCard; context: { $implicit: property, index: $index }" />
                    }

                    @if (displayedExpandedMapProperties().length > 0) {
                      <div
                        data-testid="expanded-nearby-section-header"
                        class="pt-1 pb-0.5 flex items-center gap-2 text-xs font-bold text-[var(--status-warning-fg)]"
                      >
                        <span class="px-2 py-0.5 rounded-md bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] inline-flex items-center gap-1">
                          <i class="pi pi-compass text-[var(--status-warning-fg)] text-xs" aria-hidden="true"></i>
                          @if (hasStrictRadiusFilter()) {
                            <span>{{ i18n.pick('Gợi ý ngoài bán kính', 'Suggestions beyond') }} {{ formatRadiusLabel(maxDistanceMeters()!) }} ({{ expandedNearbyProperties().length }})</span>
                          } @else {
                            <span>{{ i18n.pick('Gợi ý lân cận', 'Nearby suggestions') }} ({{ expandedNearbyProperties().length }})</span>
                          }
                        </span>
                        <div class="flex-1 h-px bg-[var(--status-warning-border)]"></div>
                      </div>

                      @for (property of displayedExpandedMapProperties(); track property.propertyId) {
                        <ng-container *ngTemplateOutlet="propertyMapCard; context: { $implicit: property, index: displayedDirectMapProperties().length + $index }" />
                      }
                    }

                    @if (isMobileMapViewport() && remainingMobileMapCount() > 0) {
                      <button
                        type="button"
                        data-testid="mobile-map-show-more-btn"
                        (click)="showMoreMobileMapCards()"
                        class="lg:hidden w-full min-h-11 px-4 py-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--brand-primary)] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs"
                      >
                        <i class="pi pi-plus-circle text-xs" aria-hidden="true"></i>
                        <span>{{ i18n.pick('Xem thêm ' + remainingMobileMapCount() + ' chỗ nghỉ trên bản đồ', 'Show more stays on map (' + remainingMobileMapCount() + ')') }}</span>
                      </button>
                    }

                    @if (filteredProperties().length > 3) {
                      <div
                        data-testid="map-split-scroll-cue"
                        aria-hidden="true"
                        class="pointer-events-none sticky bottom-0 h-8 bg-gradient-to-t from-[var(--surface-canvas)] to-transparent hidden lg:block"
                      ></div>
                    }
                  </div>

                  <!-- Cột bản đồ (7 cols) — hiển thị trước danh sách trên mobile -->
                  <div class="order-1 lg:order-none lg:col-span-7 min-w-0 lg:sticky lg:top-24 space-y-3" data-testid="map-split-map">
                    <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] shadow-sm overflow-hidden flex flex-col">
                      <!-- Thanh công cụ bản đồ -->
                      <div class="p-3.5 bg-[var(--surface-subtle)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                            <app-guest-icon name="map" [size]="19" class="text-[var(--brand-primary)]" />
                            <span>{{ i18n.pick('Bản đồ khu vực', 'Area map') }}</span>
                          </span>
                          <span class="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] tabular-nums" data-testid="map-pin-count">
                            {{ mapMarkers().length }} {{ i18n.pick('vị trí', mapMarkers().length === 1 ? 'location' : 'locations') }}
                          </span>
                        </div>
                        <button
                          type="button"
                          (click)="locateNearbyOnMap()"
                          [disabled]="isMapLocating()"
                          class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary-50)] hover:bg-[var(--brand-primary-100)] text-[var(--brand-primary)] border border-[var(--brand-primary-200)] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <i class="pi text-xs" [ngClass]="isMapLocating() ? 'pi-compass pi-spin' : 'pi-map-marker'" aria-hidden="true"></i>
                          <span>{{ isMapLocating() ? i18n.pick('Đang định vị...', 'Locating...') : i18n.pick('Gần tôi', 'Near me') }}</span>
                        </button>
                      </div>
                      @if (mapGeoError()) {
                        <p role="alert" class="px-3.5 py-2 bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs font-medium border-b border-[var(--status-danger-border)]">
                          {{ displayLabel(mapGeoError()) }}
                        </p>
                      }

                      <!-- Bản đồ OpenStreetMap thật: mỗi cơ sở một ghim, chỉ gom nhóm khi chồng lên nhau -->
                      <div class="relative w-full h-[320px] sm:h-[400px] lg:h-[500px] bg-[var(--surface-subtle)]" data-testid="multi-pin-map-canvas">
                        @if (mapMarkers().length === 0) {
                          <div class="h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
                            <i class="pi pi-map-marker text-3xl text-[var(--text-muted)]" aria-hidden="true"></i>
                            <p class="text-xs font-bold text-[var(--text-secondary)]">{{ i18n.pick('Các cơ sở trong kết quả chưa có tọa độ để hiển thị trên bản đồ', 'No location data is available for these properties.') }}</p>
                          </div>
                        } @else {
                          <app-osm-tile-map
                            [markers]="mapMarkers()"
                            [selectedId]="activeMapProperty()?.propertyId ?? null"
                            [showDirectionsFallback]="false"
                            [ariaLabel]="i18n.pick('Bản đồ vị trí các cơ sở lưu trú', 'Map of property locations')"
                            (markerSelect)="selectPropertyById($event)"
                          />
                        }
                      </div>

                      @if (propertiesWithoutCoordsCount() > 0) {
                        <div
                          data-testid="map-missing-coords-note"
                          class="px-4 py-2 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] flex items-center gap-1.5 tabular-nums"
                        >
                          <i class="pi pi-info-circle text-xs text-[var(--text-muted)] shrink-0" aria-hidden="true"></i>
                          <span>{{ propertiesWithoutCoordsCount() }} {{ i18n.pick('cơ sở hiển thị vị trí khu vực ước tính', propertiesWithoutCoordsCount() === 1 ? 'property with an approximate location' : 'properties with approximate locations') }}</span>
                        </div>
                      }

                      <!-- Chi tiết nhanh cơ sở đang chọn trên bản đồ -->
                      @if (activeMapProperty(); as selected) {
                        <div
                          data-testid="map-preview-dock"
                          class="p-4 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3"
                        >
                          <div class="min-w-[12rem] flex-1">
                            @if (selected.tenantBrandName) {
                              <div class="text-xs uppercase font-bold text-[var(--brand-primary)] tracking-wider leading-snug break-words">{{ displayLabel(selected.tenantBrandName) }}</div>
                            }
                            <h3 data-testid="map-preview-dock-title" class="font-display text-base font-bold text-[var(--text-primary)] line-clamp-2 leading-snug">{{ selected.name }}</h3>
                            <p class="text-xs text-[var(--text-secondary)] truncate mt-0.5">{{ getPropertyAddress(selected) }}</p>
                          </div>
                          <div class="flex flex-wrap items-center gap-2">
                            <a
                              [href]="getGoogleMapsDirectionsUrl(selected)"
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid="map-preview-directions-link"
                              class="min-h-11 px-3 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--brand-primary-50)] text-[var(--text-primary)] hover:text-[var(--brand-primary)] border border-[var(--border-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                              [title]="i18n.pick('Mở chỉ đường trên Google Maps', 'Get directions in Google Maps')"
                            >
                              <i class="pi pi-directions text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                              <span>{{ i18n.pick('Chỉ đường', 'Directions') }}</span>
                            </a>
                            @if (selected.latitude && selected.longitude) {
                              <a
                                [href]="getGoogleMapsStreetViewUrl(selected)"
                                target="_blank"
                                rel="noopener noreferrer"
                                data-testid="map-preview-street-link"
                                class="min-h-11 px-3 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--brand-primary-50)] text-[var(--text-primary)] hover:text-[var(--brand-primary)] border border-[var(--border-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                                [title]="i18n.pick('Xem ảnh đường phố quanh cơ sở', 'View streets near the property')"
                              >
                                <i class="pi pi-eye text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                                <span>{{ i18n.pick('Xem phố', 'Street View') }}</span>
                              </a>
                            }
                            <a
                              [routerLink]="['/booking/properties', selected.slug]"
                              [queryParams]="propertyLinkQueryParams()"
                              class="min-h-11 px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap"
                            >
                              <span>{{ i18n.pick('Xem phòng &amp; Đặt', 'View rooms & book') }}</span>
                              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                            </a>
                          </div>
                        </div>
                      } @else {
                        <div class="p-3 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                          {{ i18n.pick('Chọn một cơ sở trong danh sách hoặc bấm vào ghim trên bản đồ để xem chi tiết.', 'Choose a property from the list or select a map pin to see details.') }}
                        </div>
                      }
                    </div>
                  </div>
                </div>
              }
            }
          </main>
        </div>
      </div>

      <!-- MODAL: PHOTO GALLERY -->
      <app-photo-gallery-modal
        [isOpen]="!!selectedGalleryModal()"
        [title]="selectedGalleryModal()?.title ?? ''"
        [photos]="selectedGalleryModal()?.photos ?? []"
        (close)="closeGalleryModal()"
      />
    </div>
  `
})
export class ExploreSearchPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly publicBookingService = inject(PublicBookingService);
  private readonly locationService = inject(LocationService, { optional: true });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private activePropertiesSub?: Subscription;
  private activeGeoSub?: Subscription;
  private previousBodyOverflow: string | null = null;
  private hasInitializedQueryParams = false;

  readonly isLoading = signal<boolean>(false);
  readonly loadError = signal<boolean>(false);
  readonly properties = signal<PublicPropertyDto[]>([]);
  readonly liveZones = signal<TouristZoneDto[]>([]);
  readonly liveLandmarks = signal<LandmarkDto[]>([]);
  readonly destinationSuggestions = signal<DestinationSuggestionDto[]>([]);
  readonly smartFilterChips = signal<ExploreSmartChip[]>([]);
  protected readonly aiFilterError = signal('');
  readonly minStarRating = signal<number | null>(null);
  readonly selectedMinStar = this.minStarRating;
  readonly starRatingOptions: readonly { value: number | null; label: string }[] = [
    { value: null, label: 'Tất cả hạng sao' },
    { value: 5, label: '5 sao' },
    { value: 4, label: 'Từ 4 sao' },
    { value: 3, label: 'Từ 3 sao' },
  ];
  readonly activeGeoLabel = signal<string | null>(null);
  readonly gpsAccuracyMeters = signal<number | null>(null);
  readonly promoCode = signal<string | null>(null);
  readonly isMapLocating = signal<boolean>(false);
  readonly mapGeoError = signal<string | null>(null);

  readonly viewMode = signal<'list' | 'map'>('list');
  readonly mobileMapVisibleLimit = signal<number>(6);
  readonly isMobileMapViewport = signal<boolean>(this.detectBelowLgViewport());
  readonly brokenMapThumbKeys = signal<ReadonlySet<string>>(new Set());
  readonly aiSearchOpen = signal<boolean>(false);
  readonly mobileFiltersOpen = signal<boolean>(false);
  readonly mobileSearchExpanded = signal<boolean>(false);
  readonly showAllBrands = signal<boolean>(false);
  readonly showAllPropertyTypes = signal<boolean>(false);
  readonly exploreBreadcrumbItems = computed<BreadcrumbItem[]>(() => [
    { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', isLast: false },
    { label: this.i18n.pick('Tìm phòng', 'Find a room'), url: '/booking/explore', isLast: true },
  ]);
  readonly distanceOptions: readonly { label: string; value: number | null }[] = [
    { label: 'Tất cả', value: null },
    { label: '< 2 km', value: 2000 },
    { label: '< 5 km', value: 5000 },
    { label: '< 10 km', value: 10000 },
  ];
  private readonly mobileFiltersToggleBtn = viewChild<ElementRef<HTMLButtonElement>>('mobileFiltersToggleBtn');
  private readonly searchControls = viewChild<ElementRef<HTMLElement>>('searchControls');

  protected editSearch(): void {
    this.mobileSearchExpanded.set(true);
    // Wait for the collapsed search panel to become visible before focusing.
    this.document.defaultView?.requestAnimationFrame?.(() => {
      const panel = this.searchControls()?.nativeElement;
      panel?.scrollIntoView?.({ block: 'center' });
      panel?.querySelector<HTMLElement>('input:not([type="hidden"]):not(:disabled), button:not(:disabled)')?.focus({ preventScroll: true });
    });
  }

  constructor() {
    this.registerMapViewportListeners();
    effect(() => {
      this.syncBodyScrollLock(this.mobileFiltersOpen());
    });
    this.destroyRef.onDestroy(() => {
      this.syncBodyScrollLock(false);
    });
  }

  private detectBelowLgViewport(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(max-width: 1023px)').matches;
    }
    return window.innerWidth < 1024;
  }

  private registerMapViewportListeners(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (typeof window.matchMedia === 'function') {
      const mediaQuery = window.matchMedia('(max-width: 1023px)');
      const handleMediaChange = (event: MediaQueryListEvent) => {
        this.isMobileMapViewport.set(event.matches);
      };
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleMediaChange);
        this.destroyRef.onDestroy(() => mediaQuery.removeEventListener('change', handleMediaChange));
      }
    }
    const handleResize = () => {
      this.isMobileMapViewport.set(this.detectBelowLgViewport());
    };
    window.addEventListener('resize', handleResize, { passive: true });
    this.destroyRef.onDestroy(() => window.removeEventListener('resize', handleResize));
  }

  markMapThumbBroken(key?: string | null): void {
    const trimmed = (key ?? '').trim();
    if (!trimmed) return;
    this.brokenMapThumbKeys.update((prev) => {
      if (prev.has(trimmed)) return prev;
      const next = new Set(prev);
      next.add(trimmed);
      return next;
    });
  }

  showMoreMobileMapCards(): void {
    this.mobileMapVisibleLimit.update((current) => current + 6);
  }

  private syncBodyScrollLock(locked: boolean): void {
    const body = this.document?.body;
    if (!body) return;
    if (locked) {
      if (this.previousBodyOverflow === null) {
        this.previousBodyOverflow = body.style.overflow;
      }
      body.style.overflow = 'hidden';
    } else if (this.previousBodyOverflow !== null) {
      body.style.overflow = this.previousBodyOverflow;
      this.previousBodyOverflow = null;
    }
  }

  toggleMobileFilters(): void {
    const next = !this.mobileFiltersOpen();
    this.mobileFiltersOpen.set(next);
    this.syncBodyScrollLock(next);
  }

  closeMobileFilters(): void {
    this.mobileFiltersOpen.set(false);
    this.syncBodyScrollLock(false);
    queueMicrotask(() => {
      this.mobileFiltersToggleBtn()?.nativeElement?.focus();
    });
  }
  readonly activeSidebarFilterCount = computed<number>(() => {
    const filter = this.searchFilter();
    return (
      (this.isAnyTenantBrandSelected() ? 1 : 0) +
      filter.propertyTypes.length +
      (this.minPrice() !== null || this.maxPrice() !== null ? 1 : 0) +
      (this.maxDistanceMeters() !== null ? 1 : 0) +
      (this.minStarRating() !== null ? 1 : 0)
    );
  });
  readonly hasActiveBrandOrGps = computed<boolean>(
    () =>
      this.isAnyTenantBrandSelected() ||
      this.hasActiveGps() ||
      this.maxDistanceMeters() !== null ||
      !!this.mapGeoError()
  );
  readonly activeFilterPills = computed<ActiveFilterPill[]>(() => {
    const pills: ActiveFilterPill[] = [];
    for (const type of this.searchFilter().propertyTypes) {
      pills.push({
        id: `type-${type}`,
        label: this.getPropertyTypeLabel(type),
        kind: 'propertyType',
        propertyType: type,
      });
    }
    const minP = this.minPrice();
    const maxP = this.maxPrice();
    if (minP !== null || maxP !== null) {
      const matched = this.priceRangeOptions.find((r) => r.key === this.selectedPriceRangeKey());
      const label =
        (matched ? this.displayLabel(matched.label) : undefined) ??
        (minP !== null && maxP !== null
          ? `${(minP / 1000).toLocaleString(this.i18n.pick('vi-VN', 'en-US'))}k – ${(maxP / 1000).toLocaleString(this.i18n.pick('vi-VN', 'en-US'))}k`
          : minP !== null
            ? `${this.i18n.pick('Từ', 'From')} ${(minP / 1000).toLocaleString(this.i18n.pick('vi-VN', 'en-US'))}k`
            : `${this.i18n.pick('Dưới', 'Under')} ${(maxP! / 1000).toLocaleString(this.i18n.pick('vi-VN', 'en-US'))}k`);
      pills.push({ id: 'price', label, kind: 'price' });
    }
    const stars = this.minStarRating();
    if (stars !== null) {
      pills.push({
        id: 'stars',
        label: this.starLabel(stars),
        kind: 'starRating',
      });
    }
    if (this.isAnyTenantBrandSelected()) {
      const matchedBrand = this.tenantBrandFacets().find((b) => this.isTenantBrandSelected(b));
      pills.push({
        id: 'brand',
        label: this.displayLabel(matchedBrand?.tenantBrandName ?? this.searchFilter().tenantSlug ?? 'Chuỗi đã chọn'),
        kind: 'brand',
      });
    }
    const dist = this.maxDistanceMeters();
    if (dist !== null) {
      pills.push({
        id: 'distance',
        label: this.formatRadiusLabel(dist),
        kind: 'distance',
      });
    }
    return pills;
  });

  clearActiveFilterPill(pill: ActiveFilterPill): void {
    switch (pill.kind) {
      case 'propertyType':
        if (pill.propertyType) this.togglePropertyType(pill.propertyType);
        break;
      case 'price':
        this.applyPriceRange('all', null, null);
        break;
      case 'starRating':
        this.selectMinStarRating(null);
        break;
      case 'brand':
        this.selectTenantBrand(null);
        break;
      case 'distance':
        this.setMaxDistance(null);
        break;
    }
  }
  readonly selectedMapProperty = signal<PublicPropertyDto | null>(null);
  readonly serverTotalCount = signal<number | null>(null);
  readonly usedServerPagination = signal<boolean>(false);
  readonly serverFacets = signal<PublicPropertyFacetsDto | null>(null);
  private readonly knownBrands = signal<Record<string, TenantBrandFacet>>({});
  private readonly knownPropertyTypes = signal<PropertyType[]>([]);

  /**
   * One marker per property: exact GPS coordinates when stored, or deterministic
   * district/province centroid spread so properties missing DB lat/lng still appear as individual pins.
   */
  readonly mapMarkers = computed<MapMarker[]>(() => {
    const centroidOccurrences = new Map<string, number>();
    const markers: MapMarker[] = [];

    for (const p of this.filteredProperties()) {
      const resolved = resolvePropertyCoordinates({
        latitude: p.latitude,
        longitude: p.longitude,
        provinceCode: p.provinceCode,
        provinceName: p.provinceName,
        city: p.city,
        wardName: p.wardName,
        address: p.addressLine || p.address,
        name: p.name,
      });
      if (!resolved) continue;

      let { lat, lng } = resolved;
      if (resolved.approximate) {
        const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
        const seen = centroidOccurrences.get(key) ?? 0;
        centroidOccurrences.set(key, seen + 1);
        const spread = spreadApproximateCoordinate(lat, lng, seen);
        lat = spread.lat;
        lng = spread.lng;
      }

      markers.push({
        id: p.propertyId,
        lat,
        lng,
        label: this.mapPrice(p),
        title: resolved.approximate ? `${p.name} (${this.i18n.pick('vị trí khu vực ước tính', 'approximate location')})` : p.name,
      });
    }

    return markers;
  });

  readonly propertiesWithoutCoordsCount = computed<number>(
    () => this.filteredProperties().filter((p) => !isValidMapCoordinate(p.latitude, p.longitude)).length
  );

  selectPropertyById(propertyId: string): void {
    const match = this.filteredProperties().find((p) => p.propertyId === propertyId);
    if (match) this.selectedMapProperty.set(match);
  }
  getGoogleMapsDirectionsUrl(property?: PublicPropertyDto | null): string {
    if (!property) return 'https://www.google.com/maps?utm_campaign=gmp_git_agentskills_v1';
    if (property.latitude && property.longitude && property.latitude !== 0 && property.longitude !== 0) {
      return `https://www.google.com/maps/dir/?api=1&destination=${property.latitude},${property.longitude}&utm_campaign=gmp_git_agentskills_v1`;
    }
    const dest = encodeURIComponent(`${property.name}, ${property.addressLine || property.address || ''}`);
    return `https://www.google.com/maps/dir/?api=1&destination=${dest}&utm_campaign=gmp_git_agentskills_v1`;
  }

  getGoogleMapsStreetViewUrl(property?: PublicPropertyDto | null): string {
    if (!property || !property.latitude || !property.longitude) return 'https://www.google.com/maps?utm_campaign=gmp_git_agentskills_v1';
    return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${property.latitude},${property.longitude}&utm_campaign=gmp_git_agentskills_v1`;
  }

  readonly activeMapProperty = computed<PublicPropertyDto | null>(() => {
    const list = this.filteredProperties();
    if (list.length === 0) return null;
    const current = this.selectedMapProperty();
    if (current) {
      const curKey = current.propertyId || current.id || current.slug;
      const match = list.find((p) => (p.propertyId || p.id || p.slug) === curKey);
      if (match) return match;
    }
    return (
      list.find((p) => p.latitude != null && p.longitude != null && p.latitude !== 0 && p.longitude !== 0) ??
      list[0] ??
      null
    );
  });

  selectPropertyForMap(property: PublicPropertyDto): void {
    this.selectedMapProperty.set(property);
  }

  isMapPropertySelected(property: PublicPropertyDto): boolean {
    const selected = this.activeMapProperty();
    if (!selected) return false;
    const selKey = selected.propertyId || selected.id || selected.slug;
    const propKey = property.propertyId || property.id || property.slug;
    return Boolean(selKey && propKey && selKey === propKey);
  }

  isSystemIllustrationUrl(url: string | null | undefined): boolean {
    return isSystemFallbackImageUrl(url);
  }

  switchViewMode(mode: 'list' | 'map'): void {
    const previous = this.viewMode();
    this.viewMode.set(mode);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { view: mode === 'map' ? 'map' : null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
    if (mode === 'map') {
      this.ensureMapSelection();
      if (previous !== 'map' && this.usedServerPagination()) {
        this.loadPublicProperties();
      }
    } else if (previous !== 'list' && typeof this.publicBookingService.getPropertiesPaged === 'function') {
      this.loadPublicProperties();
    }
  }

  private ensureMapSelection(list: readonly PublicPropertyDto[] = this.filteredProperties()): void {
    const current = this.selectedMapProperty();
    if (current && list.some(p => p.propertyId === current.propertyId)) {
      return;
    }
    const firstWithCoord = list.find(
      p => p.latitude != null && p.longitude != null && p.latitude !== 0 && p.longitude !== 0
    ) ?? list[0] ?? null;
    this.selectedMapProperty.set(firstWithCoord);
  }

  readonly selectedTenantId = signal<string | null>(null);
  readonly maxDistanceMeters = signal<number | null>(null);
  readonly selectedPriceRangeKey = signal<string>('all');
  readonly minPrice = signal<number | null>(null);
  readonly maxPrice = signal<number | null>(null);
  readonly sortBy = signal<BookingSortOption>('recommended');

  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(10);

  readonly selectedGalleryModal = signal<{ title: string; photos: GalleryPhotoItem[] } | null>(null);

  readonly availablePropertyTypes: { label: string; value: PropertyType }[] = ALL_PROPERTY_TYPES.map((value) => ({
    label: formatCanonicalPropertyTypeLabel(value),
    value,
  }));

  /**
   * Property-type facets with live counts. Types with 0 results are hidden unless already
   * selected (or while a type filter narrows the server result, where counts are partial).
   */
  readonly visiblePropertyTypes = computed<{ label: string; value: PropertyType; count: number }[]>(() => {
    const selected = this.searchFilter().propertyTypes;
    const facets = this.serverFacets();
    const counts = new Map<PropertyType, number>();
    if (facets !== null) {
      for (const entry of facets.propertyTypes) {
        const canonical = normalizeCanonicalPropertyType(entry.propertyType);
        counts.set(canonical, (counts.get(canonical) ?? 0) + entry.count);
      }
    } else {
      for (const p of this.properties()) {
        const canonical = normalizeCanonicalPropertyType(p.propertyType);
        counts.set(canonical, (counts.get(canonical) ?? 0) + 1);
      }
    }
    const withCounts = this.availablePropertyTypes.map((t) => ({ ...t, count: counts.get(t.value) ?? 0 }));
    if (facets !== null) {
      return withCounts.filter((t) => t.count > 0 || selected.includes(t.value));
    }
    const known = this.knownPropertyTypes();
    if (selected.length > 0) {
      return known.length > 0
        ? withCounts.filter((t) => t.count > 0 || selected.includes(t.value) || known.includes(t.value))
        : withCounts;
    }
    if (this.hasPartialFacetCounts() && known.length > 0) {
      return withCounts.filter((t) => t.count > 0 || known.includes(t.value));
    }
    return withCounts.filter((t) => t.count > 0);
  });

  readonly displayedPropertyTypes = computed<{ label: string; value: PropertyType; count: number }[]>(() => {
    const all = this.visiblePropertyTypes();
    if (this.showAllPropertyTypes() || all.length <= 4) {
      return all;
    }
    const selected = this.searchFilter().propertyTypes;
    const selectedBeyond = all.slice(4).filter((t) => selected.includes(t.value));
    if (selectedBeyond.length === 0) {
      return all.slice(0, 4);
    }
    const topSelected = all.slice(0, 4).filter((t) => selected.includes(t.value));
    const topUnselected = all.slice(0, 4).filter((t) => !selected.includes(t.value));
    const unselectedSlots = Math.max(0, 4 - selectedBeyond.length - topSelected.length);
    const keepSet = new Set<PropertyType>([
      ...topSelected.map((t) => t.value),
      ...topUnselected.slice(0, unselectedSlots).map((t) => t.value),
      ...selectedBeyond.map((t) => t.value),
    ]);
    return all.filter((t) => keepSet.has(t.value));
  });

  readonly radiusBasisHint = computed<string>(() => {
    const filter = this.searchFilter();
    if (filter.userLatitude != null && filter.userLongitude != null) {
      return this.i18n.pick('Tính theo khoảng cách đường chim bay từ vị trí GPS của bạn.', 'Straight-line distance from your GPS location.');
    }
    return this.i18n.pick('Tính theo khoảng cách tới địa danh gần nhất của từng cơ sở.', 'Distance from each property to its nearest landmark.');
  });

  readonly budgetPresets = [
    { key: 'all', label: 'Tất cả mức giá', min: null, max: null },
    { key: 'under_800k', label: 'Dưới 800k', min: null, max: 799999 },
    { key: '800k_2000k', label: '800k – 2 triệu', min: 800000, max: 2000000 },
    { key: 'above_2000k', label: 'Trên 2 triệu', min: 2000001, max: null },
  ];
  readonly priceRangeOptions = this.budgetPresets;

  isBudgetPresetActive(range: { key: string; min: number | null; max: number | null }): boolean {
    if (range.key === 'all') {
      return this.minPrice() === null && this.maxPrice() === null;
    }
    return this.selectedPriceRangeKey() === range.key;
  }

  readonly searchFilter = signal<PublicBookingSearchFilter>({
    rentalType: 'Daily',
    destinationKeyword: '',
    provinceCode: null,
    touristZoneSlug: null,
    landmarkSlug: null,
    tenantSlug: null,
    propertyTypes: [],
    checkInDate: this.getTodayDateString(),
    checkOutDate: this.getNextDayDateString(),
    checkInTime: '14:00',
    durationHours: 2,
    guests: 2,
    roomsCount: 1,
    maxDistanceMeters: null,
    minPrice: null,
    maxPrice: null,
    sortBy: 'recommended',
    page: 1,
    pageSize: 10,
  });

  readonly pageTitle = computed<string>(() => {
    const filter = this.searchFilter();
    const kw = filter.destinationKeyword;
    if (kw) return this.i18n.pick(`Kết quả tìm kiếm cho "${kw}"`, `Search results for "${kw}"`);
    if (filter.userLatitude != null && filter.userLongitude != null) {
      const label = this.activeGeoLabel()?.trim().replace(/^gần\s+/iu, '');
      if (this.i18n.isEnglish()) {
        return label && label !== GPS_SEARCH_LABEL ? `Stays near ${label}` : 'Stays near you';
      }
      return label ? `Chỗ nghỉ gần ${label}` : 'Chỗ nghỉ gần vị trí của bạn';
    }
    return this.i18n.pick('Khám phá Chỗ Nghỉ & Khách Sạn', 'Explore hotels and stays');
  });

  readonly mobileSummaryDestination = computed<string>(() => {
    const kw = this.searchFilter().destinationKeyword?.trim();
    if (kw) return kw;
    if (this.hasActiveGps()) {
      return this.activeGeoLabel()?.trim() ? this.geoLabel() : this.i18n.pick('Gần vị trí của bạn', 'Near you');
    }
    return this.i18n.pick('Tất cả điểm đến', 'All destinations');
  });

  readonly mobileSummaryDates = computed<string>(() => {
    const filter = this.searchFilter();
    const formatShort = (iso: string): string => {
      if (!iso) return '';
      const parts = iso.trim().split('-');
      return parts.length === 3 ? `${parts[2]}/${parts[1]}` : iso.trim();
    };
    if (filter.rentalType === 'Hourly') {
      const datePart = formatShort(filter.checkInDate);
      const timePart = filter.checkInTime?.trim() || '14:00';
      const hoursPart = `${filter.durationHours || 2} ${this.i18n.pick('giờ', filter.durationHours === 1 ? 'hour' : 'hours')}`;
      return [datePart, timePart, hoursPart].filter(Boolean).join(' · ');
    }
    if (filter.rentalType === 'Overnight') {
      return formatShort(filter.checkInDate);
    }
    const start = formatShort(filter.checkInDate);
    const end = formatShort(filter.checkOutDate);
    return [start, end].filter(Boolean).join(' - ');
  });

  // List prices are per unit. Only the room quote can confirm the total for a stay.
  readonly stayContext = computed(() => {
    const stay = this.searchFilter();
    const nights = (Date.parse(stay.checkOutDate) - Date.parse(stay.checkInDate)) / 86_400_000;
    const duration = stay.rentalType === 'Hourly'
      ? `${stay.durationHours} ${this.i18n.pick('giờ', stay.durationHours === 1 ? 'hour' : 'hours')}`
      : stay.rentalType === 'Overnight'
        ? this.i18n.pick('Qua đêm', 'Overnight')
        : Number.isInteger(nights) && nights > 0 ? `${nights} ${this.i18n.pick('đêm', nights === 1 ? 'night' : 'nights')}` : this.i18n.pick('Theo ngày', 'Daily');
    return `${duration} · ${stay.guests} ${this.i18n.pick('khách', stay.guests === 1 ? 'guest' : 'guests')}`;
  });

  readonly mobileSummarySecondLine = computed<string>(() => {
    const filter = this.searchFilter();
    const modeLabel = this.getRentalModeLabel(filter.rentalType);
    const datesLabel = this.mobileSummaryDates();
    const guestsLabel = filter.guests > 0 ? `${filter.guests} ${this.i18n.pick('khách', filter.guests === 1 ? 'guest' : 'guests')}` : '';
    return [modeLabel, datesLabel, guestsLabel].filter(Boolean).join(' · ');
  });

  readonly propertyLinkQueryParams = computed<Record<string, unknown>>(() => {
    const code = this.promoCode();
    return {
      ...this.searchFilter(),
      ...(code ? { promoCode: code } : {}),
      ...(this.viewMode() === 'map' ? { view: 'map' } : {}),
    };
  });

  readonly tenantBrandFacets = computed<TenantBrandFacet[]>(() => {
    const facets = this.serverFacets();
    let list: TenantBrandFacet[];
    if (facets !== null) {
      list = facets.tenantBrands
        .filter((b) => !isSyntheticLoadTestListing({ name: b.tenantBrandName, tenantBrandName: b.tenantBrandName, slug: b.tenantSlug }))
        .map((b) => ({
          tenantId: b.tenantId,
          tenantBrandName: normalizePublicDisplayName(b.tenantBrandName) || 'Thương hiệu độc lập',
          tenantSlug: b.tenantSlug,
          branchCount: b.branchCount,
        }))
        .filter((b) => b.branchCount > 0 || this.isTenantBrandSelected(b));
    } else {
      const knownMap = this.knownBrands();
      const brandMap = new Map<string, TenantBrandFacet>();
      const propertyCounts = new Map<string, number>();

      const resolveKey = (tenantId?: string, tenantSlug?: string): string => {
        if (tenantId) return `id:${tenantId}`;
        if (tenantSlug) return `slug:${tenantSlug.trim().toLowerCase()}`;
        return '';
      };

      const findExistingKey = (tenantId?: string, tenantSlug?: string): string | null => {
        const slugNorm = tenantSlug?.trim().toLowerCase();
        for (const [key, item] of brandMap.entries()) {
          if (
            (Boolean(tenantId) && item.tenantId === tenantId) ||
            (Boolean(slugNorm) && item.tenantSlug?.trim().toLowerCase() === slugNorm)
          ) {
            return key;
          }
        }
        return null;
      };

      for (const p of this.properties()) {
        if (!p.tenantId && !p.tenantSlug) continue;
        const resolvedSlug = p.tenantSlug || (p.tenantId ? knownMap[p.tenantId]?.tenantSlug : undefined);
        const existingKey = findExistingKey(p.tenantId, resolvedSlug) ?? resolveKey(p.tenantId, resolvedSlug);
        if (!existingKey) continue;
        propertyCounts.set(existingKey, (propertyCounts.get(existingKey) ?? 0) + 1);
        const existing = brandMap.get(existingKey);
        if (existing) {
          if (!existing.tenantId && p.tenantId) existing.tenantId = p.tenantId;
          if (!existing.tenantSlug && resolvedSlug) existing.tenantSlug = resolvedSlug;
        } else {
          brandMap.set(existingKey, {
            tenantId: p.tenantId,
            tenantBrandName: p.tenantBrandName || 'Thương hiệu độc lập',
            tenantSlug: resolvedSlug,
            branchCount: 0,
          });
        }
      }

      for (const kb of Object.values(knownMap)) {
        if (
          isSyntheticLoadTestListing({
            name: kb.tenantBrandName,
            tenantBrandName: kb.tenantBrandName,
            slug: kb.tenantSlug,
          })
        ) {
          continue;
        }
        const existingKey = findExistingKey(kb.tenantId, kb.tenantSlug);
        const key = existingKey ?? resolveKey(kb.tenantId, kb.tenantSlug);
        if (!key) continue;
        const propCount = propertyCounts.get(key) ?? 0;
        const effectiveCount = propCount > 0 ? propCount : kb.branchCount;
        const tempFacet: TenantBrandFacet = {
          tenantId: kb.tenantId,
          tenantBrandName: kb.tenantBrandName || 'Thương hiệu độc lập',
          tenantSlug: kb.tenantSlug,
          branchCount: effectiveCount,
        };
        if (effectiveCount <= 0 && !this.isTenantBrandSelected(tempFacet)) {
          continue;
        }
        if (!brandMap.has(key)) {
          brandMap.set(key, tempFacet);
        }
      }

      for (const [key, item] of brandMap.entries()) {
        const count = propertyCounts.get(key) ?? 0;
        const knownCount =
          (item.tenantId ? knownMap[item.tenantId]?.branchCount : undefined) ??
          (item.tenantSlug ? knownMap[item.tenantSlug.toLowerCase()]?.branchCount : undefined) ??
          0;
        item.branchCount = !this.isAnyTenantBrandSelected()
          ? (count > 0 ? count : knownCount)
          : (knownCount > 0 ? knownCount : count);
      }

      list = Array.from(brandMap.values()).filter((b) => b.branchCount > 0 || this.isTenantBrandSelected(b));
    }

    if (this.isAnyTenantBrandSelected() && !list.some((b) => this.isTenantBrandSelected(b))) {
      const activeId = this.selectedTenantId();
      const activeSlug = this.searchFilter().tenantSlug?.toLowerCase();
      const knownMap = this.knownBrands();
      const known =
        (activeId ? knownMap[activeId] : undefined) ??
        (activeSlug ? knownMap[activeSlug] : undefined);
      list.push({
        tenantId: known?.tenantId ?? (activeId ?? ''),
        tenantBrandName: known?.tenantBrandName ?? (this.searchFilter().tenantSlug ?? 'Thương hiệu đang chọn'),
        tenantSlug: known?.tenantSlug ?? this.searchFilter().tenantSlug ?? undefined,
        branchCount: 0,
      });
    }

    // Keep deterministic alphabetical order so clicking a brand radio never reshuffles the list.
    return [...list].sort((a, b) => a.tenantBrandName.localeCompare(b.tenantBrandName, 'vi'));
  });

  readonly visibleTenantBrandFacets = computed<TenantBrandFacet[]>(() => {
    const all = this.tenantBrandFacets();
    if (this.showAllBrands() || all.length <= 3) {
      return all;
    }
    const top = all.slice(0, 3);
    const selectedBeyond = all.slice(3).find((b) => this.isTenantBrandSelected(b));
    if (selectedBeyond) {
      return [...top.slice(0, 2), selectedBeyond];
    }
    return top;
  });

  readonly allBrandsFacetCount = computed<number>(() => {
    const facets = this.tenantBrandFacets();
    if (this.serverFacets() !== null) {
      const sum = facets.reduce((s, b) => s + b.branchCount, 0);
      return sum > 0 ? sum : this.totalResultCount();
    }
    return this.properties().length;
  });

  readonly filteredProperties = computed<PublicPropertyDto[]>(() => {
    const raw = this.properties();
    const filter = this.searchFilter();
    const tenantId = this.selectedTenantId();
    const selectedTypes = filter.propertyTypes;
    const filterTenantSlug = filter.tenantSlug;
    const maxDist = this.maxDistanceMeters();
    const minP = this.minPrice();
    const maxP = this.maxPrice();
    const minStars = this.minStarRating();
    const sort = this.sortBy();

    const list = raw.filter((prop) => {
      if (selectedTypes.length > 0 && !selectedTypes.includes(prop.propertyType)) {
        return false;
      }
      if (tenantId && prop.tenantId !== tenantId) return false;
      if (!tenantId && filterTenantSlug && prop.tenantSlug !== filterTenantSlug) return false;
      if (minStars !== null && (prop.starRating ?? 0) < minStars) return false;
      if (maxDist !== null && !prop.isExpandedNearbySuggestion) {
        const effectiveDist = getEffectiveDistanceMeters(prop);
        if (effectiveDist === null || effectiveDist > maxDist) return false;
      }
      const price = prop.startingPriceForSelectedMode;
      if ((minP !== null || maxP !== null) && !(price > 0)) return false;
      if (minP !== null && price < minP) return false;
      if (maxP !== null && price > maxP) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (a.isExpandedNearbySuggestion !== b.isExpandedNearbySuggestion) {
        return a.isExpandedNearbySuggestion ? 1 : -1;
      }
      if (sort === 'price_asc') return (a.startingPriceForSelectedMode || 0) - (b.startingPriceForSelectedMode || 0);
      if (sort === 'price_desc') return (b.startingPriceForSelectedMode || 0) - (a.startingPriceForSelectedMode || 0);
      if (sort === 'rating_desc') return (b.ratingAverage || 0) - (a.ratingAverage || 0);
      if (sort === 'distance_asc') {
        return (getEffectiveDistanceMeters(a) ?? 999999) - (getEffectiveDistanceMeters(b) ?? 999999);
      }
      return 0;
    });
  });

  readonly hasActiveGps = computed<boolean>(
    () => this.searchFilter().userLatitude != null && this.searchFilter().userLongitude != null
  );

  readonly hasStrictRadiusFilter = computed<boolean>(() => this.maxDistanceMeters() !== null);

  readonly directFilteredProperties = computed<PublicPropertyDto[]>(() =>
    this.filteredProperties().filter((p) => !p.isExpandedNearbySuggestion)
  );

  readonly expandedNearbyProperties = computed<PublicPropertyDto[]>(() =>
    this.filteredProperties().filter((p) => p.isExpandedNearbySuggestion === true)
  );

  private getMapCardIdentity(property: PublicPropertyDto): string {
    return (property.propertyId || property.id || property.slug || '').trim();
  }

  private readonly mobileVisibleMapSet = computed<{ keys: ReadonlySet<string>; remaining: number }>(() => {
    const combined = [...this.directFilteredProperties(), ...this.expandedNearbyProperties()];
    const limit = Math.max(6, this.mobileMapVisibleLimit());
    if (combined.length <= limit) {
      return {
        keys: new Set(combined.map((p) => this.getMapCardIdentity(p))),
        remaining: 0,
      };
    }
    let slice = combined.slice(0, limit);
    const selected = this.selectedMapProperty();
    if (selected) {
      const selKey = this.getMapCardIdentity(selected);
      const existsInCombined = combined.some((p) => this.getMapCardIdentity(p) === selKey);
      const existsInSlice = slice.some((p) => this.getMapCardIdentity(p) === selKey);
      if (selKey && existsInCombined && !existsInSlice) {
        slice = [selected, ...slice.slice(0, Math.max(0, limit - 1))];
      }
    }
    return {
      keys: new Set(slice.map((p) => this.getMapCardIdentity(p))),
      remaining: Math.max(0, combined.length - slice.length),
    };
  });

  readonly displayedDirectMapProperties = computed<PublicPropertyDto[]>(() => {
    const direct = this.directFilteredProperties();
    if (!this.isMobileMapViewport()) return direct;
    const allowed = this.mobileVisibleMapSet().keys;
    return direct.filter((p) => allowed.has(this.getMapCardIdentity(p)));
  });

  readonly displayedExpandedMapProperties = computed<PublicPropertyDto[]>(() => {
    const expanded = this.expandedNearbyProperties();
    if (!this.isMobileMapViewport()) return expanded;
    const allowed = this.mobileVisibleMapSet().keys;
    return expanded.filter((p) => allowed.has(this.getMapCardIdentity(p)));
  });

  readonly remainingMobileMapCount = computed<number>(() =>
    this.isMobileMapViewport() ? this.mobileVisibleMapSet().remaining : 0
  );

  readonly totalResultCount = computed<number>(() => {
    const serverTotal = this.serverTotalCount();
    if (this.usedServerPagination() && serverTotal !== null) {
      return serverTotal;
    }
    return this.filteredProperties().length;
  });

  private readonly hasKnownBrandsBeyondCurrentResults = computed<boolean>(() => {
    if (this.serverFacets() !== null) return false;
    const currentKeys = new Set<string>();
    for (const p of this.properties()) {
      if (p.tenantId) currentKeys.add(`id:${p.tenantId}`);
      if (p.tenantSlug) currentKeys.add(`slug:${p.tenantSlug.toLowerCase()}`);
    }
    for (const brand of Object.values(this.knownBrands())) {
      if (
        isSyntheticLoadTestListing({
          name: brand.tenantBrandName,
          tenantBrandName: brand.tenantBrandName,
          slug: brand.tenantSlug,
        })
      ) {
        continue;
      }
      const hasId = Boolean(brand.tenantId && currentKeys.has(`id:${brand.tenantId}`));
      const hasSlug = Boolean(brand.tenantSlug && currentKeys.has(`slug:${brand.tenantSlug.toLowerCase()}`));
      if (!hasId && !hasSlug) {
        return true;
      }
    }
    return false;
  });

  readonly hasPartialFacetCounts = computed<boolean>(
    () =>
      this.serverFacets() === null &&
      (this.totalResultCount() > this.properties().length ||
        this.isAnyTenantBrandSelected() ||
        this.hasKnownBrandsBeyondCurrentResults())
  );

  readonly totalPages = computed<number>(() => {
    return Math.ceil(this.totalResultCount() / this.pageSize());
  });

  readonly paginatedProperties = computed<PublicPropertyDto[]>(() => {
    if (this.usedServerPagination()) {
      return this.filteredProperties();
    }
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredProperties().slice(start, start + this.pageSize());
  });

  readonly directPaginatedProperties = computed<PublicPropertyDto[]>(() =>
    this.paginatedProperties().filter((p) => !p.isExpandedNearbySuggestion)
  );

  readonly expandedPaginatedProperties = computed<PublicPropertyDto[]>(() =>
    this.paginatedProperties().filter((p) => p.isExpandedNearbySuggestion === true)
  );

  readonly resolvedCardMedia = computed<ReadonlyMap<string, InvariantPropertyCardMedia>>(() => {
    const props = this.viewMode() === 'list' ? this.paginatedProperties() : this.filteredProperties();
    const resolved = new Map<string, InvariantPropertyCardMedia>();
    const usedSystemFallbacks = new Set<string>();

    // First reserve canonical 1-to-1 flagship assets so synthetic test items never steal a flagship's invariant photo
    for (const prop of props) {
      if (!prop.hasRoomGallery && !isLiveSeededCatalogPropertySlug(prop.slug)) continue;
      const media = this.resolvePropertyInvariantMedia(prop);
      if (media.imageUrl && media.isIllustration) {
        usedSystemFallbacks.add(media.imageUrl);
      }
      resolved.set(prop.propertyId, media);
    }

    for (const prop of props) {
      if (resolved.has(prop.propertyId)) continue;
      const media = this.resolvePropertyInvariantMedia(prop);
      if (!media.imageUrl) {
        resolved.set(prop.propertyId, { imageUrl: '', isIllustration: false });
        continue;
      }
      if (!media.isIllustration && !isSystemFallbackImageUrl(media.imageUrl)) {
        resolved.set(prop.propertyId, { imageUrl: media.imageUrl, isIllustration: false });
        continue;
      }
      if (!usedSystemFallbacks.has(media.imageUrl)) {
        usedSystemFallbacks.add(media.imageUrl);
        resolved.set(prop.propertyId, { imageUrl: media.imageUrl, isIllustration: true });
      } else {
        const unusedRegional = this.getPropertyRegionalPool(prop).find((u) => !usedSystemFallbacks.has(u));
        if (unusedRegional) {
          usedSystemFallbacks.add(unusedRegional);
          resolved.set(prop.propertyId, { imageUrl: unusedRegional, isIllustration: true });
        } else {
          resolved.set(prop.propertyId, { imageUrl: '', isIllustration: false });
        }
      }
    }
    return resolved;
  });

  getCardThumbnailUrl(property: PublicPropertyDto): string {
    const broken = this.brokenMapThumbKeys();
    const keys = [property.propertyId, property.id, property.slug]
      .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
      .map((k) => k.trim());
    if (keys.some((k) => broken.has(k))) {
      return '';
    }
    if (this.resolvedCardMedia().has(property.propertyId)) {
      return this.resolvedCardMedia().get(property.propertyId)?.imageUrl ?? '';
    }
    return this.resolvePropertyInvariantMedia(property).imageUrl;
  }

  isCardIllustration(property: PublicPropertyDto): boolean {
    const entry = this.resolvedCardMedia().get(property.propertyId) ?? this.resolvePropertyInvariantMedia(property);
    return entry.isIllustration || isSystemFallbackImageUrl(entry.imageUrl);
  }

  getMonogram(property: PublicPropertyDto): string {
    return getPropertyMonogram(property.name);
  }

  private getPropertyRegionalPool(property: PublicPropertyDto): string[] {
    return getRegionalPropertyImagePool({
      slug: property.slug,
      propertyId: property.propertyId,
      id: property.id,
      name: property.name,
      address: property.address,
      addressLine: property.addressLine,
      city: property.city,
      provinceName: property.provinceName,
      touristZoneName: property.touristZoneName,
      propertyType: property.propertyType,
    });
  }

  private resolvePropertyInvariantMedia(property: PublicPropertyDto): InvariantPropertyCardMedia {
    return resolveInvariantPropertyCardMedia({
      slug: property.slug,
      propertyId: property.propertyId,
      id: property.id,
      name: property.name,
      address: property.address,
      addressLine: property.addressLine,
      city: property.city,
      provinceName: property.provinceName,
      touristZoneName: property.touristZoneName,
      propertyType: property.propertyType,
      thumbnailUrl: property.thumbnailUrl,
      imageUrl: property.imageUrl,
      hasRoomGallery: property.hasRoomGallery,
      galleryUrls: property.galleryUrls,
      availableRoomTypes: property.availableRoomTypes,
    });
  }

  private sanitizeCandidateImageUrl(url: string | null | undefined, property: PublicPropertyDto): string {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    const lower = trimmed.toLowerCase();
    if (lower.includes('placeholder') || lower.includes('images.unsplash.com')) return '';

    const context = `${property.addressLine || property.address || ''} ${property.wardName || ''} ${property.districtName || ''} ${property.provinceName || property.city || ''} ${property.touristZoneName || ''}`.trim();
    return normalizeImageForPropertyType(trimmed, property.propertyType, property.name, context);
  }

  formatRadiusLabel(meters: number): string {
    return meters < 1000 ? `< ${meters}m` : `< ${Math.round((meters / 1000) * 10) / 10}km`;
  }

  ngOnInit(): void {
    this.seedDefaultDestinationSuggestions();
    this.loadLiveDestinationCatalog();
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const nonNegative = (value: unknown): number | null => {
          if (value == null || value === '') return null;
          const parsed = Number(value);
          return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
        };
        const finiteCoord = (value: unknown): number | null => {
          if (value == null || value === '') return null;
          const parsed = Number(value);
          return Number.isFinite(parsed) ? parsed : null;
        };

        const stay = readPublicStay(params);
        const promoParam =
          typeof params['promoCode'] === 'string' && params['promoCode'].trim()
            ? params['promoCode'].trim()
            : null;
        this.promoCode.set(promoParam);
        const rawKw = String(params['destinationKeyword'] ?? params['destination'] ?? params['search'] ?? '');
        const isGpsText =
          rawKw.includes('GPS') ||
          rawKw.includes('Vị trí hiện tại') ||
          rawKw.includes('Gần vị trí');
        const effectiveKw = isGpsText ? '' : rawKw;
        const selectedTenantParam =
          typeof params['selectedTenantId'] === 'string' && params['selectedTenantId']
            ? params['selectedTenantId']
            : null;
        const tenantSlugParam =
          typeof params['tenantSlug'] === 'string' && params['tenantSlug']
            ? params['tenantSlug']
            : null;
        const parsedPropertyTypes = Array.from(
          new Set(
            String(params['propertyTypes'] ?? '')
              .split(',')
              .map((t) => t.trim())
              .map((t) => (t === 'Guesthouse' ? 'Motel' : t))
              .filter((t): t is PropertyType => ALL_PROPERTY_TYPES.includes(t as PropertyType))
          )
        );

        const userLat = finiteCoord(params['userLatitude'] ?? params['lat']);
        const userLng = finiteCoord(params['userLongitude'] ?? params['lng']);
        const hasCoords = userLat !== null && userLng !== null;

        const maxDistParam = nonNegative(params['maxDistanceMeters'] ?? params['maxDistance']);
        const minStars = nonNegative(params['minStarRating']);
        let minP = nonNegative(params['minPrice']);
        let maxP = nonNegative(params['maxPrice']);
        if (minP !== null && maxP !== null && minP > maxP) {
          minP = null;
          maxP = null;
        }
        const matchedRange = this.priceRangeOptions.find(r => r.min === minP && r.max === maxP);
        const rawSort = String(params['sortBy'] ?? '');
        const validSorts: readonly BookingSortOption[] = ['recommended', 'price_asc', 'price_desc', 'rating_desc', 'distance_asc'];
        const resolvedSort: BookingSortOption =
          hasCoords && (!validSorts.includes(rawSort as BookingSortOption) || rawSort === 'recommended')
            ? 'distance_asc'
            : validSorts.includes(rawSort as BookingSortOption)
              ? (rawSort as BookingSortOption)
              : 'recommended';
        const pageParam = nonNegative(params['page']);
        const pageSizeParam = nonNegative(params['pageSize']);
        const resolvedPage = pageParam && pageParam >= 1 ? Math.floor(pageParam) : 1;
        const resolvedPageSize = pageSizeParam && pageSizeParam >= 1 ? Math.floor(pageSizeParam) : 10;

        this.selectedTenantId.set(selectedTenantParam);
        this.minStarRating.set(minStars !== null && minStars >= 1 && minStars <= 5 ? minStars : null);
        this.aiFilterError.set('');
        this.maxDistanceMeters.set(maxDistParam);
        this.minPrice.set(minP);
        this.maxPrice.set(maxP);
        this.selectedPriceRangeKey.set(
          matchedRange ? matchedRange.key : minP === null && maxP === null ? 'all' : 'custom'
        );
        this.sortBy.set(resolvedSort);
        this.currentPage.set(resolvedPage);
        this.pageSize.set(resolvedPageSize);
        this.mobileMapVisibleLimit.set(6);
        if (params['view'] !== undefined) {
          this.viewMode.set(params['view'] === 'map' ? 'map' : 'list');
        } else if (this.hasInitializedQueryParams) {
          this.viewMode.set('list');
        }
        this.hasInitializedQueryParams = true;

        this.searchFilter.update((f) => ({
          ...f,
          ...stay,
          destinationKeyword: effectiveKw,
          provinceCode: params['provinceCode'] || params['province'] || null,
          touristZoneSlug: params['touristZoneSlug'] || params['zone'] || null,
          landmarkSlug: params['landmarkSlug'] || params['landmark'] || null,
          tenantSlug: tenantSlugParam,
          userLatitude: userLat,
          userLongitude: userLng,
          maxDistanceMeters: maxDistParam,
          minPrice: minP,
          maxPrice: maxP,
          sortBy: resolvedSort,
          page: resolvedPage,
          pageSize: resolvedPageSize,
          propertyTypes: parsedPropertyTypes,
        }));

        if (hasCoords) {
          this.resolveActiveGeoLabel(userLat!, userLng!);
        } else {
          this.activeGeoLabel.set(null);
        }

        this.loadPublicProperties();
      });
  }

  private resolveActiveGeoLabel(lat: number, lng: number): void {
    this.activeGeoLabel.set(GPS_SEARCH_LABEL);
    this.activeGeoSub?.unsubscribe();
    this.activeGeoSub = this.locationService
      ?.reverseGeocode(lat, lng)
      ?.pipe(takeUntilDestroyed(this.destroyRef))
      ?.subscribe((info) => {
        const filter = this.searchFilter();
        if (filter.userLatitude !== lat || filter.userLongitude !== lng) return;
        if (info?.displayLabel) {
          this.activeGeoLabel.set(info.displayLabel.trim());
        }
      });
  }

  loadPublicProperties(): void {
    this.isLoading.set(true);
    this.loadError.set(false);

    const filter = this.searchFilter();
    const rawKw = filter.destinationKeyword?.trim() || '';
    const isGpsText =
      rawKw.includes('GPS') ||
      rawKw.includes('Vị trí hiện tại') ||
      rawKw.includes('Gần vị trí');
    const effectiveSearch = isGpsText ? undefined : (rawKw || undefined);

    const isListPaged =
      this.viewMode() === 'list' &&
      // The public properties API has no star filter. Filter the unpaged results before paginating.
      this.minStarRating() === null &&
      // The API accepts a brand slug only. A URL with just an ID needs the full catalog.
      (!this.selectedTenantId() || !!filter.tenantSlug) &&
      // The API ignores the radius unless GPS coordinates are sent; the strict radius is applied
      // client-side, so it must run on the full result set (not on one server page).
      this.maxDistanceMeters() === null &&
      typeof this.publicBookingService.getPropertiesPaged === 'function';

    const serviceFilter: PublicPropertiesFilter = {
      search: effectiveSearch,
      destinationKeyword: effectiveSearch,
      tenantSlug: filter.tenantSlug || undefined,
      provinceCode: filter.provinceCode || undefined,
      propertyTypes: filter.propertyTypes.length > 0 ? filter.propertyTypes : undefined,
      rentalType: filter.rentalType === 'Hourly' ? 1 : filter.rentalType === 'Overnight' ? 2 : 3,
      touristZoneSlug: filter.touristZoneSlug || undefined,
      landmarkSlug: filter.landmarkSlug || undefined,
      maxDistanceKm: filter.maxDistanceMeters ? filter.maxDistanceMeters / 1000 : undefined,
      maxDistanceMeters: filter.maxDistanceMeters ?? undefined,
      userLatitude: filter.userLatitude ?? undefined,
      userLongitude: filter.userLongitude ?? undefined,
      latitude: filter.userLatitude ?? undefined,
      longitude: filter.userLongitude ?? undefined,
      minPrice: this.minPrice() ?? undefined,
      maxPrice: this.maxPrice() ?? undefined,
      guests: filter.guests > 0 ? filter.guests : undefined,
      checkInDate: filter.checkInDate || undefined,
      checkOutDate: filter.checkOutDate || undefined,
      sortBy: this.sortBy(),
      page: isListPaged ? this.currentPage() : undefined,
      pageSize: isListPaged ? this.pageSize() : undefined,
    };

    const request$ = isListPaged
      ? this.publicBookingService.getPropertiesPaged(serviceFilter).pipe(
          map(res => ({ items: res.items, totalCount: res.totalCount, facets: res.facets ?? null, serverPaged: true }))
        )
      : this.publicBookingService.getProperties(serviceFilter).pipe(
          map(items => ({ items: items || [], totalCount: (items || []).length, facets: null, serverPaged: false }))
        );

    this.activePropertiesSub?.unsubscribe();
    this.activePropertiesSub = request$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items, totalCount, facets, serverPaged }) => {
          this.isLoading.set(false);
          const rawItems = items || [];
          const cleanedItems = rawItems.filter((p) => !isSyntheticLoadTestListing(p));
          const syntheticFilteredOut = rawItems.length - cleanedItems.length;
          const mapped: PublicPropertyDto[] = cleanedItems
            .map((p) => {
            let price = p.dailyStartingPrice ?? p.startingPriceForSelectedMode ?? p.startingPrice ?? 0;
            if (filter.rentalType === 'Hourly') price = p.hourlyStartingPrice ?? price;
            if (filter.rentalType === 'Overnight') price = p.overnightStartingPrice ?? price;

            const context = `${p.addressLine || p.address || ''} ${p.provinceName || p.city || ''} ${p.touristZoneName || ''}`.trim();
            const rawThumb = resolvePropertyThumbnail(
              p.name,
              context,
              p.thumbnailUrl || p.imageUrl,
              p.propertyType
            );
            const resolvedThumb = this.sanitizeCandidateImageUrl(rawThumb, p);
            const verifiedGallery = (p.galleryUrls ?? [])
              .map((url) =>
                this.sanitizeCandidateImageUrl(
                  resolvePropertyThumbnail(p.name, context, url, p.propertyType),
                  p
                )
              )
              .filter((url, idx, arr) => url.length > 0 && arr.indexOf(url) === idx);

            return {
              ...p,
              name: normalizePublicDisplayName(p.name),
              tenantBrandName: normalizePublicDisplayName(p.tenantBrandName),
              propertyId: p.propertyId || p.id || '',
              nearbyLandmarks: p.nearbyLandmarks ?? [],
              allowedRentalTypes: p.allowedRentalTypes ?? [],
              startingPriceForSelectedMode: price,
              ratingAverage: p.ratingAverage ?? 0,
              reviewCount: p.reviewCount ?? 0,
              thumbnailUrl: p.hasRoomGallery ? p.thumbnailUrl : resolvedThumb,
              galleryUrls: p.hasRoomGallery ? p.galleryUrls : verifiedGallery.length > 0 ? verifiedGallery : (resolvedThumb ? [resolvedThumb] : []),
            };
          });
          if (facets?.tenantBrands) {
            this.recordKnownBrands(
              facets.tenantBrands.map((b) => ({
                tenantId: b.tenantId,
                tenantBrandName: normalizePublicDisplayName(b.tenantBrandName) || 'Thương hiệu độc lập',
                tenantSlug: b.tenantSlug,
                branchCount: b.branchCount,
              })),
              true
            );
          }
          this.recordKnownBrands(
            mapped
              .filter((p) => Boolean(p.tenantId || p.tenantSlug))
              .map((p) => ({
                tenantId: p.tenantId,
                tenantBrandName: p.tenantBrandName || 'Thương hiệu độc lập',
                tenantSlug: p.tenantSlug,
                branchCount: 1,
              })),
            false
          );
          if (facets?.propertyTypes) {
            this.recordKnownPropertyTypes(
              facets.propertyTypes
                .filter((entry) => entry.count > 0)
                .map((entry) => normalizeCanonicalPropertyType(entry.propertyType))
            );
          } else if (filter.propertyTypes.length === 0) {
            this.recordKnownPropertyTypes(mapped.map((p) => normalizeCanonicalPropertyType(p.propertyType)));
          }
          this.usedServerPagination.set(serverPaged);
          this.serverTotalCount.set(serverPaged ? Math.max(mapped.length, totalCount - syntheticFilteredOut) : null);
          this.serverFacets.set(serverPaged ? (facets ?? null) : null);
          this.properties.set(mapped);
          // A shared link may point beyond the last page after filters or inventory change.
          if (this.viewMode() === 'list' && this.currentPage() > Math.max(1, this.totalPages())) {
            this.currentPage.set(1);
            this.searchFilter.update(f => ({ ...f, page: 1 }));
            this.router.navigate([], {
              relativeTo: this.route, queryParams: { page: 1 }, queryParamsHandling: 'merge', replaceUrl: true,
            });
          }
          this.generateDynamicChips(mapped);
          this.refreshDestinationSuggestions(mapped);
          if (this.viewMode() === 'map') {
            this.ensureMapSelection(this.filteredProperties());
          }
        },
        error: () => {
          this.isLoading.set(false);
          this.loadError.set(true);
          this.properties.set([]);
          this.serverTotalCount.set(null);
          this.serverFacets.set(null);
          this.smartFilterChips.set([]);
        },
      });
  }

  onFilterBarChange(filter: PublicBookingSearchFilter): void {
    const hasCoords = filter.userLatitude != null && filter.userLongitude != null;
    if (!hasCoords) {
      this.gpsAccuracyMeters.set(null);
    } else if (filter.gpsAccuracyMeters !== undefined) {
      this.gpsAccuracyMeters.set(filter.gpsAccuracyMeters ?? null);
    }
    const nextSort: BookingSortOption = hasCoords
      ? (filter.sortBy === 'recommended' ? 'distance_asc' : filter.sortBy)
      : (this.sortBy() === 'distance_asc' ? 'recommended' : this.sortBy());

    this.sortBy.set(nextSort);
    this.searchFilter.set({
      ...filter,
      maxDistanceMeters: this.maxDistanceMeters(),
      minPrice: this.minPrice(),
      maxPrice: this.maxPrice(),
      sortBy: nextSort,
    });
    this.currentPage.set(1);
    this.mobileMapVisibleLimit.set(6);
    this.mobileSearchExpanded.set(false);
    this.syncUrlQueryParams();
  }

  /** Applies AI suggestions through the same shareable URL as the booking filters. */
  protected onAiFiltersApply(selection: AiSmartSearchFilterSelection): void {
    try {
      readPublicStay({ ...this.searchFilter(), ...selection });
      this.aiFilterError.set('');
      this.mobileSearchExpanded.set(false);
      this.syncUrlQueryParams({ ...selection, page: 1 });
    } catch (error) {
      this.aiFilterError.set((error as Error).message);
    }
  }

  isAnyTenantBrandSelected(): boolean {
    return this.selectedTenantId() !== null || Boolean(this.searchFilter().tenantSlug);
  }

  isTenantBrandSelected(tenant: TenantBrandFacet): boolean {
    const selectedId = this.selectedTenantId();
    if (selectedId !== null) {
      return tenant.tenantId === selectedId;
    }
    const slug = this.searchFilter().tenantSlug?.trim().toLowerCase();
    return Boolean(slug && tenant.tenantSlug && tenant.tenantSlug.toLowerCase() === slug);
  }

  selectTenantBrand(id: string | null, slug?: string | null): void {
    if (!id && !slug) {
      this.selectedTenantId.set(null);
      this.searchFilter.update((f) => ({ ...f, tenantSlug: null }));
    } else {
      this.selectedTenantId.set(id || null);
      const resolvedSlug =
        slug ??
        this.tenantBrandFacets().find((t) => (id ? t.tenantId === id : false))?.tenantSlug ??
        null;
      this.searchFilter.update((f) => ({ ...f, tenantSlug: resolvedSlug }));
    }
    this.currentPage.set(1);
    this.mobileMapVisibleLimit.set(6);
    this.syncUrlQueryParams();
  }

  isPropertyTypeSelected(type: PropertyType): boolean {
    return this.searchFilter().propertyTypes.includes(type);
  }

  selectMinStarRating(stars: number | null): void {
    this.minStarRating.set(stars);
    this.currentPage.set(1);
    this.mobileMapVisibleLimit.set(6);
    this.syncUrlQueryParams();
  }

  togglePropertyType(type: PropertyType): void {
    const cur = this.searchFilter().propertyTypes;
    const next = cur.includes(type) ? cur.filter((t) => t !== type) : [...cur, type];
    this.searchFilter.update((f) => ({ ...f, propertyTypes: next }));
    this.currentPage.set(1);
    this.onFilterBarChange(this.searchFilter());
  }

  protected displayLabel(value?: string | null): string {
    if (!value) return '';
    return this.i18n.isEnglish() ? EXPLORE_EN.get(value) ?? value : value;
  }

  protected chipLabel(chip: ExploreSmartChip): string {
    if (chip.filterKey === 'destinationKeyword') return chip.label;
    if (this.i18n.isEnglish() && chip.id === 'chip-near-1km') {
      return `Near ${this.searchFilter().destinationKeyword?.trim() || 'you'} (< 1 km)`;
    }
    return this.displayLabel(chip.label);
  }

  protected starLabel(stars: number): string {
    return stars === 5
      ? this.i18n.pick('5 sao', '5 stars')
      : this.i18n.pick(`Từ ${stars} sao`, `${stars} stars & up`);
  }

  protected geoLabel(): string {
    const label = this.activeGeoLabel()?.trim() || GPS_SEARCH_LABEL;
    if (this.i18n.isVietnamese()) return label;
    return label === GPS_SEARCH_LABEL ? 'Searching for stays near you' : label.replace(/^gần\s+/iu, 'Near ');
  }

  protected propertyDistance(property: PublicPropertyDto): string {
    const distance = property.distanceFormatted || this.formatDistance(property.distanceMeters);
    return this.i18n.pick(
      property.distanceFormatted || `Cách ${distance}`,
      `${distance.replace(/^cách\s+/iu, '')} away`,
    );
  }

  private mapPrice(property: PublicPropertyDto): string {
    const price = property.startingPriceForSelectedMode;
    const label = formatMapPriceLabel(price, property.name);
    return this.i18n.isEnglish() && price != null && price >= 1_000_000 ? label.replace(/tr$/, 'M') : label;
  }

  getPropertyTypeLabel(type?: PropertyType | string | null): string {
    return this.displayLabel(formatCanonicalPropertyTypeLabel(type));
  }

  applyPriceRange(key: string, min: number | null, max: number | null): void {
    const isTogglingOff = key !== 'all' && this.selectedPriceRangeKey() === key;
    const nextKey = isTogglingOff ? 'all' : key;
    const nextMin = isTogglingOff ? null : min;
    const nextMax = isTogglingOff ? null : max;
    this.selectedPriceRangeKey.set(nextKey);
    this.minPrice.set(nextMin);
    this.maxPrice.set(nextMax);
    this.searchFilter.update((f) => ({ ...f, minPrice: nextMin, maxPrice: nextMax }));
    this.currentPage.set(1);
    this.mobileMapVisibleLimit.set(6);
    this.syncUrlQueryParams();
  }

  setMaxDistance(dist: number | null): void {
    this.maxDistanceMeters.set(dist);
    this.searchFilter.update((f) => ({ ...f, maxDistanceMeters: dist }));
    this.currentPage.set(1);
    this.mobileMapVisibleLimit.set(6);
    this.syncUrlQueryParams();
  }

  onSortChange(sort: BookingSortOption): void {
    this.sortBy.set(sort);
    this.searchFilter.update((f) => ({ ...f, sortBy: sort }));
    this.currentPage.set(1);
    this.mobileMapVisibleLimit.set(6);
    this.syncUrlQueryParams();
  }

  clearGpsLocation(): void {
    this.activeGeoLabel.set(null);
    this.gpsAccuracyMeters.set(null);
    this.maxDistanceMeters.set(null);
    const nextSort: BookingSortOption = this.sortBy() === 'distance_asc' ? 'recommended' : this.sortBy();
    this.sortBy.set(nextSort);
    this.searchFilter.update((f) => ({
      ...f,
      userLatitude: null,
      userLongitude: null,
      maxDistanceMeters: null,
      sortBy: nextSort,
    }));
    this.currentPage.set(1);
    this.mobileMapVisibleLimit.set(6);
    this.syncUrlQueryParams();
  }

  locateNearbyOnMap(): void {
    this.mapGeoError.set(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.mapGeoError.set('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }

    this.isMapLocating.set(true);

    const onSuccess = (pos: GeolocationPosition): void => {
      this.isMapLocating.set(false);
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const acc = Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : null;
      this.gpsAccuracyMeters.set(acc);
      this.sortBy.set('distance_asc');
      this.searchFilter.update((f) => ({
        ...f,
        destinationKeyword: '',
        provinceCode: null,
        touristZoneSlug: null,
        landmarkSlug: null,
        userLatitude: lat,
        userLongitude: lng,
        sortBy: 'distance_asc',
      }));
      this.resolveActiveGeoLabel(lat, lng);
      this.currentPage.set(1);
      this.syncUrlQueryParams();
    };

    const onFinalError = (err: GeolocationPositionError): void => {
      this.isMapLocating.set(false);
      this.mapGeoError.set(
        err.code === 1
          ? 'Bạn đã từ chối quyền định vị GPS.'
          : 'Không thể lấy vị trí GPS hiện tại. Vui lòng thử lại.'
      );
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (stage1Err) => {
        if (stage1Err.code === 2 || stage1Err.code === 3) {
          navigator.geolocation.getCurrentPosition(onSuccess, onFinalError, {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 60000,
          });
          return;
        }
        onFinalError(stage1Err);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  resetSidebarFilters(): void {
    this.selectedTenantId.set(null);
    this.minStarRating.set(null);
    this.maxDistanceMeters.set(null);
    this.selectedPriceRangeKey.set('all');
    this.minPrice.set(null);
    this.maxPrice.set(null);
    this.sortBy.set('recommended');
    this.searchFilter.update((f) => ({
      ...f,
      propertyTypes: [],
      tenantSlug: null,
      maxDistanceMeters: null,
      minPrice: null,
      maxPrice: null,
      sortBy: 'recommended',
    }));
    this.currentPage.set(1);
    this.mobileMapVisibleLimit.set(6);
    this.syncUrlQueryParams();
  }

  onSmartChipClick(chip: ExploreSmartChip): void {
    if (chip.filterKey === 'locateGps') {
      if (this.hasActiveGps()) {
        this.clearGpsLocation();
      } else {
        this.locateNearbyOnMap();
      }
    } else if (chip.filterKey === 'propertyType') {
      this.togglePropertyType(chip.filterValue);
    } else if (chip.filterKey === 'maxDistanceMeters') {
      const val = Number(chip.filterValue);
      this.setMaxDistance(this.maxDistanceMeters() === val ? null : val);
    } else if (chip.filterKey === 'destinationKeyword') {
      const kw = String(chip.filterValue ?? '');
      this.searchFilter.update((f) => ({
        ...f,
        destinationKeyword: f.destinationKeyword === kw ? '' : kw,
      }));
      this.currentPage.set(1);
      this.syncUrlQueryParams();
    } else if (chip.filterKey === 'maxPrice') {
      if (chip.id === 'chip-price-800k-2000k') {
        this.applyPriceRange('800k_2000k', 800000, 2000000);
        return;
      }
      const maxP = chip.id === 'chip-price-800k' ? 799999 : Number(chip.filterValue);
      const matched = this.priceRangeOptions.find((r) => r.min === null && r.max === maxP);
      const isAlreadyActive = this.minPrice() === null && this.maxPrice() === maxP;
      this.applyPriceRange(
        isAlreadyActive ? 'all' : (matched?.key ?? 'custom'),
        null,
        isAlreadyActive ? null : maxP
      );
    } else if (chip.filterKey === 'minStarRating') {
      const stars = Number(chip.filterValue);
      this.selectMinStarRating(this.minStarRating() === stars ? null : stars);
    } else if (chip.filterKey === 'rentalType') {
      const rt = chip.filterValue as RentalType;
      const nextMode: RentalType = this.searchFilter().rentalType === rt ? 'Daily' : rt;
      this.searchFilter.update((f) => ({ ...f, rentalType: nextMode }));
      this.currentPage.set(1);
      this.syncUrlQueryParams();
    }
  }

  isChipActive(chip: ExploreSmartChip): boolean {
    if (chip.filterKey === 'locateGps') {
      return this.hasActiveGps();
    }
    if (chip.filterKey === 'propertyType') {
      return this.isPropertyTypeSelected(chip.filterValue);
    }
    if (chip.filterKey === 'maxDistanceMeters') {
      return this.maxDistanceMeters() === chip.filterValue;
    }
    if (chip.filterKey === 'destinationKeyword') {
      return this.searchFilter().destinationKeyword === chip.filterValue;
    }
    if (chip.filterKey === 'maxPrice') {
      if (chip.id === 'chip-price-800k-2000k') {
        return this.minPrice() === 800000 && this.maxPrice() === 2000000;
      }
      return this.minPrice() === null && this.maxPrice() === (chip.id === 'chip-price-800k' ? 799999 : chip.filterValue);
    }
    if (chip.filterKey === 'minStarRating') {
      return this.minStarRating() === chip.filterValue;
    }
    if (chip.filterKey === 'rentalType') {
      return this.searchFilter().rentalType === chip.filterValue;
    }
    return false;
  }

  clearPromoCode(): void {
    this.promoCode.set(null);
    this.syncUrlQueryParams();
  }

  private syncUrlQueryParams(overrides: AiSmartSearchFilterSelection & { page?: number } = {}): void {
    const filter = this.searchFilter();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        ...filter,
        selectedTenantId: this.selectedTenantId(),
        maxDistanceMeters: this.maxDistanceMeters(),
        minPrice: this.minPrice(),
        maxPrice: this.maxPrice(),
        sortBy: this.sortBy(),
        page: this.currentPage(),
        pageSize: this.pageSize(),
        minStarRating: this.minStarRating(),
        promoCode: this.promoCode() || null,
        ...(this.viewMode() === 'map' ? { view: 'map' } : {}),
        ...overrides,
        propertyTypes: (overrides.propertyTypes ?? filter.propertyTypes).join(','),
      },
    });
  }

  private generateDynamicChips(props: readonly PublicPropertyDto[]): void {
    const chips: ExploreSmartChip[] = [];
    const filter = this.searchFilter();
    const keyword = filter.destinationKeyword?.trim() || '';
    const hasCoords = filter.userLatitude != null && filter.userLongitude != null;
    const hasLocationScope = Boolean(
      filter.provinceCode ||
      filter.touristZoneSlug ||
      filter.landmarkSlug ||
      keyword ||
      hasCoords
    );

    const hasHourly =
      filter.rentalType === 'Hourly' ||
      props.some((p) => p.allowedRentalTypes?.includes('Hourly') || p.allowHourlyBooking === true);
    if (hasHourly) {
      chips.push({
        id: 'chip-rental-hourly',
        label: 'Theo giờ linh hoạt',
        category: 'rentalType',
        filterKey: 'rentalType',
        filterValue: 'Hourly',
      });
    }

    const hasOvernight =
      filter.rentalType === 'Overnight' ||
      props.some((p) => p.allowedRentalTypes?.includes('Overnight') || p.allowOvernightBooking === true);
    if (hasOvernight) {
      chips.push({
        id: 'chip-rental-overnight',
        label: 'Nghỉ qua đêm',
        category: 'rentalType',
        filterKey: 'rentalType',
        filterValue: 'Overnight',
      });
    }

    if (keyword || hasCoords) {
      const areaLabel = keyword || 'vị trí của bạn';
      chips.push({
        id: 'chip-near-1km',
        label: `Gần ${areaLabel} (< 1km)`,
        category: 'nearby',
        filterKey: 'maxDistanceMeters',
        filterValue: 1000,
      });
    } else {
      chips.push({
        id: 'chip-locate-gps',
        label: 'Gần tôi',
        category: 'nearby',
        filterKey: 'locateGps',
        filterValue: 'gps',
      });
    }

    const hasResort =
      filter.propertyTypes.includes('Resort') ||
      props.some((p) => normalizeCanonicalPropertyType(p.propertyType) === 'Resort');
    if (hasResort) {
      chips.push({
        id: 'chip-type-resort',
        label: 'Resort nghỉ dưỡng',
        category: 'amenity',
        filterKey: 'propertyType',
        filterValue: 'Resort',
      });
    }

    if (hasLocationScope && chips.length < 4) {
      const landmarkCounts = new Map<string, number>();
      for (const p of props) {
        for (const lm of p.nearbyLandmarks ?? []) {
          const name = lm.landmarkName || lm.name;
          if (!name) continue;
          landmarkCounts.set(name, (landmarkCounts.get(name) ?? 0) + 1);
        }
      }
      const topLandmarks = Array.from(landmarkCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4 - chips.length);

      for (const [name, count] of topLandmarks) {
        chips.push({
          id: `chip-lm-${name.toLowerCase().replace(/\s+/g, '-')}`,
          label: name,
          category: 'nearby',
          filterKey: 'destinationKeyword',
          filterValue: name,
          count,
        });
      }
    }

    if (chips.length < 4 && (this.minStarRating() !== null || props.some((p) => (p.starRating ?? 0) >= 4))) {
      chips.push({
        id: 'chip-stars-4',
        label: 'Từ 4 sao',
        category: 'rating',
        filterKey: 'minStarRating',
        filterValue: 4,
      });
    }

    this.smartFilterChips.set(chips.slice(0, 4));
  }

  onPageChange(page: number): void {
    const maxPage = Math.max(1, this.totalPages());
    if (page < 1 || page > maxPage) return;
    this.currentPage.set(page);
    this.searchFilter.update(f => ({ ...f, page }));
    this.syncUrlQueryParams();
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  onPageSizeChange(size: number): void {
    const nextSize = Number(size) > 0 ? Number(size) : 10;
    this.pageSize.set(nextSize);
    this.currentPage.set(1);
    this.searchFilter.update(f => ({ ...f, page: 1, pageSize: nextSize }));
    this.syncUrlQueryParams();
  }

  openGalleryModal(property: PublicPropertyDto): void {
    const resolvedCardThumb = this.getCardThumbnailUrl(property);
    const urls = property.hasRoomGallery
      ? assignedPropertyPhotos(property)
      : (property.galleryUrls?.length ? property.galleryUrls : (resolvedCardThumb ? [resolvedCardThumb] : []))
          .filter(u => typeof u === 'string' && u.trim().length > 0 && !u.toLowerCase().includes('images.unsplash.com'));
    if (urls.length === 0) return;

    const photos: GalleryPhotoItem[] = urls.map((url, idx) => ({
      url,
      title: `${property.name} - ${this.i18n.pick('Ảnh', 'Photo')} ${idx + 1}` + (isSystemFallbackImageUrl(url) ? this.i18n.pick(' · Ảnh minh họa', ' · Illustration') : ''),
      category: this.i18n.pick('Ảnh cơ sở', 'Property photos'),
    }));
    this.selectedGalleryModal.set({
      title: property.name,
      photos,
    });
  }

  closeGalleryModal(): void {
    this.selectedGalleryModal.set(null);
  }

  getRentalModeLabel(mode: RentalType): string {
    switch (mode) {
      case 'Hourly': return this.i18n.pick('Theo giờ', 'Hourly');
      case 'Overnight': return this.i18n.pick('Qua đêm', 'Overnight');
      default: return this.i18n.pick('Theo ngày', 'Daily');
    }
  }

  getPriceUnitShort(mode: RentalType): string {
    switch (mode) {
      case 'Hourly': return this.i18n.pick('giờ', 'hour');
      case 'Overnight': return this.i18n.pick('lượt qua đêm', 'overnight stay');
      default: return this.i18n.pick('đêm', 'night');
    }
  }

  formatDistance(meters?: number): string {
    if (meters == null) return '';
    return meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1)}km`;
  }

  getPropertyAddress(property: PublicPropertyDto): string {
    const mainAddr = property.addressLine || property.address || '';
    const address = formatDedupedAddress([mainAddr, property.wardName, property.city || property.provinceName]);
    return this.sanitizeVn(address || this.i18n.pick('Chưa công bố địa chỉ', 'Address unavailable'));
  }

  getPropertyShortAddress(property: PublicPropertyDto): string {
    return this.getPropertyCompactLocation(property);
  }

  getCombinedTypeAndStarLabel(property: PublicPropertyDto): string {
    const typeLabel = this.getPropertyTypeLabel(property.propertyTypeName || property.propertyType);
    const stars = property.starRating ?? 0;
    return stars > 0 ? `${typeLabel} · ${stars}★` : typeLabel;
  }

  getPropertyPrimaryDistanceLabel(property: PublicPropertyDto): string {
    if (this.hasActiveGps() && (property.distanceFormatted || property.distanceMeters != null)) {
      return this.sanitizeVn(this.propertyDistance(property)).trim();
    }
    const primaryLandmark = property.nearbyLandmarks?.[0];
    if (primaryLandmark) {
      const lmName = this.sanitizeVn(primaryLandmark.landmarkName || primaryLandmark.name).trim();
      const lmDist = primaryLandmark.distanceFormatted?.trim() || this.formatDistance(primaryLandmark.distanceMeters);
      if (lmName && lmDist) {
        if (this.i18n.isEnglish()) return `${lmDist.replace(/^cách\s+/iu, '')} from ${lmName}`;
        return lmDist.toLowerCase().startsWith('cách') ? `${lmDist} ${lmName}` : `Cách ${lmName} ${lmDist}`;
      }
      if (lmName) return `${this.i18n.pick('Gần', 'Near')} ${lmName}`;
    }
    if (property.distanceFormatted || property.distanceMeters != null) {
      return this.sanitizeVn(this.propertyDistance(property)).trim();
    }
    return '';
  }

  private stripDuplicateProvincePrefix(area: string, province: string): string {
    const cleanArea = area.trim();
    const cleanProvince = province.trim();
    if (!cleanArea || !cleanProvince) return cleanArea;
    const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const stripAdminPrefix = (s: string): string => s.replace(/^(TP\.?|Thành phố|Tỉnh)\s+/i, '').trim();
    const candidates = Array.from(new Set([cleanProvince, stripAdminPrefix(cleanProvince)].filter(Boolean)));
    for (const candidate of candidates) {
      const prefixRe = new RegExp(`^${escapeRegex(candidate)}\\s*[-–,]\\s*`, 'i');
      if (prefixRe.test(cleanArea)) {
        return cleanArea.replace(prefixRe, '').trim();
      }
    }
    return cleanArea;
  }

  getPropertyCompactLocation(property: PublicPropertyDto): string {
    const badge = formatPropertyLocationBadge({
      city: this.sanitizeVn(property.city),
      wardName: this.sanitizeVn(property.wardName),
      districtName: this.sanitizeVn(property.districtName),
      address: this.sanitizeVn(property.address),
      addressLine: this.sanitizeVn(property.addressLine),
      provinceName: this.sanitizeVn(property.provinceName),
      touristZoneName: this.sanitizeVn(property.touristZoneName),
    });
    if (badge) {
      return badge;
    }
    const province = this.sanitizeVn(property.provinceName || property.city || '').trim();
    const rawSubArea = this.sanitizeVn(
      property.touristZoneName || property.districtName || property.wardName || ''
    ).trim();
    const subArea = this.stripDuplicateProvincePrefix(rawSubArea, province);
    return this.sanitizeVn(formatDedupedAddress([subArea, province]));
  }

  getPropertyAmenityPreview(property: PublicPropertyDto): string[] {
    const set = new Set<string>();
    const pushHighlight = (text: string | null | undefined): boolean => {
      const clean = this.sanitizeVn(text).trim();
      if (!clean || clean.toLowerCase().includes('theo ngày')) return false;
      set.add(clean);
      return set.size >= 2;
    };

    for (const room of property.availableRoomTypes ?? []) {
      for (const amenity of room.amenities ?? []) {
        if (pushHighlight(amenity)) return Array.from(set);
      }
    }

    const maxCapacity = Math.max(
      0,
      ...(property.availableRoomTypes ?? []).map((r) => r.maxGuests ?? r.maxOccupancy ?? 0)
    );
    if (maxCapacity > 0 && pushHighlight(this.i18n.pick(`Tối đa ${maxCapacity} khách`, `Up to ${maxCapacity} ${maxCapacity === 1 ? 'guest' : 'guests'}`))) {
      return Array.from(set);
    }

    const supportsHourly =
      property.allowedRentalTypes?.includes('Hourly') || property.allowHourlyBooking === true;
    const supportsOvernight =
      property.allowedRentalTypes?.includes('Overnight') || property.allowOvernightBooking === true;
    const supportsDaily =
      property.allowedRentalTypes?.includes('Daily') || property.allowDailyBooking === true;

    if (supportsHourly && pushHighlight('Đặt theo giờ')) return Array.from(set);
    if (supportsOvernight && pushHighlight('Đặt qua đêm')) return Array.from(set);

    const brand = this.sanitizeVn(property.tenantBrandName).trim();
    if (
      brand &&
      brand.toLowerCase() !== 'thương hiệu độc lập' &&
      brand.toLowerCase() !== this.sanitizeVn(property.name).trim().toLowerCase() &&
      pushHighlight(this.i18n.pick(`Chuỗi ${brand}`, `${brand} chain`))
    ) {
      return Array.from(set);
    }

    if (supportsDaily && pushHighlight('Lưu trú theo đêm')) return Array.from(set);
    if (property.ratingAverage >= 4.5 && property.reviewCount > 0) {
      if (pushHighlight('Đánh giá nổi bật')) return Array.from(set);
    }
    pushHighlight('Cơ sở đã xác minh');

    return Array.from(set);
  }

  getPropertyHighlightMeta(property: PublicPropertyDto): string {
    return [this.getPropertyPrimaryDistanceLabel(property), this.getPropertyCompactLocation(property)]
      .filter(Boolean)
      .join(' · ');
  }

  sanitizeVn(text: string | null | undefined): string {
    if (!text) return '';
    return text
      .replace(/TP\.\s*H\?\s*Ch\?\s*Minh/gi, 'TP. Hồ Chí Minh')
      .replace(/H\?\s*Ch\?\s*Minh/gi, 'Hồ Chí Minh')
      .replace(/H\?\s*Ch\s*Minh/gi, 'Hồ Chí Minh')
      .replace(/Qu\?n\s*1/gi, 'Quận 1')
      .replace(/Trung\s*T\?m/gi, 'Trung Tâm')
      .replace(/S\?n\s*bay\s*Qu\?c\s*t\?\s*T\?n\s*S\?n\s*Nh\?t/gi, 'Sân bay Quốc tế Tân Sơn Nhất')
      .replace(/T\?n\s*S\?n\s*Nh\?t/gi, 'Tân Sơn Nhất')
      .replace(/S\?n\s*bay/gi, 'Sân bay')
      .replace(/Ch\?\s*B\?n\s*Th\?nh/gi, 'Chợ Bến Thành')
      .replace(/Khch\s*s\?n|Kh\?ch\s*s\?n/gi, 'Khách sạn')
      .replace(/Nh\s*ngh\?|Nh\?\s*ngh\?/gi, 'Nhà nghỉ');
  }

  private getTodayDateString(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  }

  private getNextDayDateString(): string {
    const today = this.getTodayDateString();
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  }

  private seedDefaultDestinationSuggestions(): void {
    this.destinationSuggestions.set(mergeLiveDestinationCatalog(buildDefaultDestinationSuggestions()));
  }

  private loadLiveDestinationCatalog(): void {
    this.publicBookingService
      .getTouristZones?.()
      ?.pipe(
        catchError(() => of([] as TouristZoneDto[])),
        takeUntilDestroyed(this.destroyRef)
      )
      ?.subscribe((zones) => {
        this.liveZones.set(zones ?? []);
        this.refreshDestinationSuggestions();
      });

    this.publicBookingService
      .getLandmarks?.()
      ?.pipe(
        catchError(() => of([] as LandmarkDto[])),
        takeUntilDestroyed(this.destroyRef)
      )
      ?.subscribe((landmarks) => {
        this.liveLandmarks.set(landmarks ?? []);
        this.refreshDestinationSuggestions();
      });

    if (typeof this.publicBookingService.getPublicBrands === 'function') {
      this.publicBookingService
        .getPublicBrands(false)
        .pipe(
          catchError(() => of([] as TenantBrandDto[])),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe((brands) => {
          const validBrands = (brands ?? []).filter(
            (b) =>
              !isSyntheticLoadTestListing({ name: b.name, slug: b.slug, tenantSlug: b.slug }) &&
              (b.totalProperties ?? 0) > 0
          );
          if (validBrands.length === 0) return;

          this.recordKnownBrands(
            validBrands.map((b) => ({
              tenantId: b.tenantId || '',
              tenantBrandName: normalizePublicDisplayName(b.name) || 'Thương hiệu độc lập',
              tenantSlug: b.slug || undefined,
              branchCount: b.totalProperties ?? 0,
            })),
            false
          );

          const brandTypes: PropertyType[] = [];
          for (const b of validBrands) {
            for (const pt of b.propertyTypes ?? []) {
              brandTypes.push(normalizeCanonicalPropertyType(pt));
            }
          }
          this.recordKnownPropertyTypes(brandTypes);
        });
    }
  }

  private recordKnownBrands(entries: readonly TenantBrandFacet[], overwriteCounts: boolean): void {
    if (entries.length === 0) return;
    this.knownBrands.update((current) => {
      const next: Record<string, TenantBrandFacet> = { ...current };
      for (const entry of entries) {
        if (
          isSyntheticLoadTestListing({
            name: entry.tenantBrandName,
            tenantBrandName: entry.tenantBrandName,
            slug: entry.tenantSlug,
          })
        ) {
          continue;
        }
        if (!entry.tenantId && !entry.tenantSlug) continue;
        const idKey = entry.tenantId || undefined;
        const slugKey = entry.tenantSlug?.trim().toLowerCase() || undefined;
        const existing = (idKey ? next[idKey] : undefined) ?? (slugKey ? next[slugKey] : undefined);
        const merged: TenantBrandFacet = {
          tenantId: entry.tenantId || existing?.tenantId || '',
          tenantBrandName: entry.tenantBrandName || existing?.tenantBrandName || 'Thương hiệu độc lập',
          tenantSlug: entry.tenantSlug ?? existing?.tenantSlug,
          branchCount: overwriteCounts ? entry.branchCount : (existing?.branchCount ?? entry.branchCount),
        };
        if (merged.tenantId) {
          next[merged.tenantId] = merged;
        }
        if (merged.tenantSlug) {
          next[merged.tenantSlug.toLowerCase()] = merged;
        }
      }
      return next;
    });
  }

  private recordKnownPropertyTypes(types: readonly PropertyType[]): void {
    if (types.length === 0) return;
    this.knownPropertyTypes.update((current) => {
      const set = new Set<PropertyType>(current);
      for (const t of types) {
        set.add(t);
      }
      return Array.from(set);
    });
  }

  private refreshDestinationSuggestions(loadedProps: readonly PublicPropertyDto[] = this.properties()): void {
    this.destinationSuggestions.set(
      mergeLiveDestinationCatalog(
        buildDefaultDestinationSuggestions(),
        this.liveZones(),
        this.liveLandmarks(),
        loadedProps
      )
    );
  }
}
