import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { readPublicStay } from '../../core/models/public-stay-context';
import { resolvePropertyThumbnail } from '../../core/utils/hotel-image.util';
import {
  MapMarker,
  OsmTileMapComponent,
  isValidMapCoordinate,
} from '../../shared/components/google-map-picker/osm-tile-map.component';
import {
  formatDedupedAddress,
  formatMapPriceLabel,
  getEffectiveDistanceMeters,
  isSyntheticLoadTestListing,
  normalizePublicDisplayName,
  resolvePropertyCoordinates,
  spreadApproximateCoordinate,
} from './public-booking-display.util';
import {
  buildDefaultDestinationSuggestions,
  mergeLiveDestinationCatalog,
} from '../../core/utils/destination-suggestions.util';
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
  SuggestedFilterChipDto,
  TouristZoneDto,
  normalizeCanonicalPropertyType,
} from '../../core/models/public-booking.model';
import { LocationService } from '../../core/services/location.service';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  LoadingSpinnerComponent,
  PaginationComponent,
  PhotoGalleryModalComponent,
  VndCurrencyPipe,
  GalleryPhotoItem,
} from '../../shared';

interface TenantBrandFacet {
  tenantId: string;
  tenantBrandName: string;
  tenantSlug?: string;
  branchCount: number;
}

@Component({
  selector: 'app-explore-search-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    BookingFilterBarComponent,
    AiSmartSearchBarComponent,
    LoadingSpinnerComponent,
    PaginationComponent,
    PhotoGalleryModalComponent,
    VndCurrencyPipe,
    OsmTileMapComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-[var(--surface-canvas)] font-sans pb-20">
      <!-- 1. TOP HEADER & SEARCH BAR BANNER -->
      <div class="bg-[var(--surface-card)] text-[var(--text-primary)] py-3 sm:py-5 px-4 sm:px-6 lg:px-8 border-b border-[var(--border-subtle)]">
        <div class="max-w-7xl mx-auto space-y-2 sm:space-y-3">
          <!-- Breadcrumb -->
          <nav class="flex items-center gap-2 text-xs text-[var(--text-muted)]" aria-label="Đường dẫn">
            <a routerLink="/booking" class="hover:text-[var(--brand-primary)] transition-colors">Trang chủ</a>
            <span aria-hidden="true">/</span>
            <span class="text-[var(--brand-primary)] font-semibold">Tìm kiếm &amp; Lọc Chỗ Nghỉ</span>
          </nav>

          <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div>
              <h1 class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {{ pageTitle() }}
              </h1>
              <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                Tìm thấy <span class="tabular-nums font-semibold text-[var(--text-primary)]">{{ totalResultCount() }}</span> cơ sở lưu trú phù hợp với tiêu chí của bạn
              </p>
            </div>
            <a
              routerLink="/booking"
              class="hidden sm:inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-semibold border border-[var(--border-subtle)] transition-colors"
            >
              <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
              <span>Về Trang Chủ</span>
            </a>
          </div>

          <!-- Component Thanh Tìm Kiếm -->
          <div>
            <app-booking-filter-bar
              [initialFilter]="searchFilter()"
              [suggestions]="destinationSuggestions()"
              (filterChange)="onFilterBarChange($event)"
            />
          </div>

          <details
            [open]="!!aiFilterError()"
            data-testid="ai-search-disclosure"
            class="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4"
          >
            <summary class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)]">
              <span class="inline-flex items-center gap-2">
                <i class="pi pi-sparkles text-[var(--brand-primary)]" aria-hidden="true"></i>
                <span>Tìm nhanh bằng câu tiếng Việt với Trợ lý AI</span>
              </span>
              <i class="pi pi-chevron-down text-xs transition-transform group-open:rotate-180" aria-hidden="true"></i>
            </summary>
            <div class="pb-3 pt-1">
              <app-ai-smart-search-bar
                [userLatitude]="searchFilter().userLatitude ?? null"
                [userLongitude]="searchFilter().userLongitude ?? null"
                (filtersApply)="onAiFiltersApply($event)"
              />
            </div>
          </details>
          @if (aiFilterError(); as message) {
            <p role="alert" class="text-sm text-[var(--status-danger-fg)]">{{ message }}</p>
          }
        </div>
      </div>

      <!-- 2. MAIN 2-COLUMN SEARCH LAYOUT -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <!-- SMART AI FILTER CHIPS ROW -->
        @if (smartFilterChips().length > 0) {
          <div
            class="mb-4 bg-[var(--surface-card)] px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] shadow-2xs flex items-center gap-2 overflow-x-auto"
            aria-label="Gợi ý bộ lọc thông minh AI"
          >
            <div class="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] shrink-0 mr-1">
              <i class="pi pi-sparkles text-[var(--brand-primary)]" aria-hidden="true"></i>
              <span>Gợi ý nhanh:</span>
            </div>
            <div class="flex items-center gap-2 flex-nowrap">
              @for (chip of smartFilterChips(); track chip.id) {
                <button
                  type="button"
                  (click)="onSmartChipClick(chip)"
                  class="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap"
                  [class.bg-[var(--brand-primary)]]="isChipActive(chip)"
                  [class.text-[var(--brand-primary-fg)]]="isChipActive(chip)"
                  [class.border-[var(--brand-primary)]]="isChipActive(chip)"
                  [class.bg-[var(--surface-subtle)]]="!isChipActive(chip)"
                  [class.text-[var(--text-secondary)]]="!isChipActive(chip)"
                  [class.border-[var(--border-subtle)]]="!isChipActive(chip)"
                  [class.hover:bg-[var(--border-subtle)]]="!isChipActive(chip)"
                >
                  <span>{{ chip.label }}</span>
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

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          @if (mobileFiltersOpen()) {
            <div
              data-testid="mobile-filters-backdrop"
              (click)="mobileFiltersOpen.set(false)"
              class="lg:hidden fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px]"
              aria-hidden="true"
            ></div>
          }

          <!-- CỘT TRÁI: SIDEBAR BỘ LỌC CHUYÊN SÂU (desktop sidebar / mobile bottom-sheet drawer) -->
          <aside
            id="explore-filters-panel"
            [class.hidden]="!mobileFiltersOpen()"
            (keydown.escape)="mobileFiltersOpen.set(false)"
            class="lg:block lg:col-span-3 min-w-0 bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl border border-[var(--border-subtle)] p-5 space-y-5 lg:sticky lg:top-6 shadow-2xs max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-50 max-lg:max-h-[82dvh] max-lg:overflow-y-auto max-lg:rounded-t-3xl max-lg:rounded-b-none max-lg:shadow-2xl"
          >
            <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 gap-2">
              <h2 class="font-bold text-[var(--text-primary)] text-sm flex items-center gap-2">
                <i class="pi pi-sliders-h text-[var(--brand-primary)]" aria-hidden="true"></i>
                <span>Bộ lọc chuyên sâu</span>
              </h2>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  (click)="resetSidebarFilters()"
                  class="min-h-11 px-2 inline-flex items-center text-xs text-[var(--brand-primary)] hover:underline font-medium cursor-pointer"
                >
                  Đặt lại
                </button>
                <button
                  type="button"
                  (click)="mobileFiltersOpen.set(false)"
                  aria-label="Đóng bộ lọc"
                  class="lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <i class="pi pi-times text-xs" aria-hidden="true"></i>
                </button>
              </div>
            </div>

            <!-- 1. Chuỗi Thương hiệu (Parent Tenant) -->
            @if (tenantBrandFacets().length > 0) {
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  Chuỗi thương hiệu
                </h3>
                <div class="space-y-1 max-h-52 overflow-y-auto pr-1">
                  <label
                    for="tenant-brand-all"
                    class="min-h-11 px-2 rounded-lg flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                  >
                    <span class="flex items-center gap-2 min-w-0">
                      <input
                        id="tenant-brand-all"
                        type="radio"
                        name="tenantBrand"
                        [checked]="selectedTenantId() === null"
                        (change)="selectTenantBrand(null)"
                        class="accent-[var(--brand-primary)] focus:ring-[var(--focus-ring)] shrink-0"
                      />
                      <span>Tất cả chuỗi</span>
                    </span>
                    @if (!hasPartialFacetCounts()) {
                      <span class="text-[var(--text-muted)] font-semibold tabular-nums shrink-0">{{ allBrandsFacetCount() }}</span>
                    }
                  </label>
                  @for (tenant of tenantBrandFacets(); track tenant.tenantId) {
                    <label
                      [for]="'tenant-brand-' + $index"
                      class="min-h-11 px-2 rounded-lg flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                    >
                      <span class="flex items-center gap-2 min-w-0">
                        <input
                          [id]="'tenant-brand-' + $index"
                          type="radio"
                          name="tenantBrand"
                          [checked]="selectedTenantId() === tenant.tenantId"
                          (change)="selectTenantBrand(tenant.tenantId)"
                          class="accent-[var(--brand-primary)] focus:ring-[var(--focus-ring)] shrink-0"
                        />
                        <span class="truncate">{{ tenant.tenantBrandName }}</span>
                      </span>
                      @if (!hasPartialFacetCounts()) {
                        <span class="text-[var(--text-muted)] font-semibold tabular-nums shrink-0">{{ tenant.branchCount }}</span>
                      }
                    </label>
                  }
                </div>
              </div>
            }

            <!-- 2. Loại hình Chỗ nghỉ -->
            <div>
              <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Loại hình lưu trú
              </h3>
              <div class="space-y-1">
                @for (type of visiblePropertyTypes(); track type.value) {
                  <label
                    [for]="'property-type-' + type.value"
                    class="min-h-11 px-2 rounded-lg flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                    data-testid="sidebar-property-type"
                  >
                    <span class="flex items-center gap-2 min-w-0">
                      <input
                        [id]="'property-type-' + type.value"
                        [name]="'propertyType-' + type.value"
                        type="checkbox"
                        [checked]="isPropertyTypeSelected(type.value)"
                        (change)="togglePropertyType(type.value)"
                        class="rounded accent-[var(--brand-primary)] focus:ring-[var(--focus-ring)] shrink-0"
                      />
                      <span>{{ type.label }}</span>
                    </span>
                    @if (type.count > 0 && !hasPartialFacetCounts()) {
                      <span class="text-[var(--text-muted)] font-semibold tabular-nums shrink-0">{{ type.count }}</span>
                    }
                  </label>
                }
              </div>
            </div>

            <!-- 3. Khoảng giá dự kiến -->
            <div>
              <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Ngân sách dự kiến
              </h3>
              <div class="space-y-1">
                @for (range of priceRangeOptions; track range.key) {
                  <button
                    type="button"
                    (click)="applyPriceRange(range.key, range.min, range.max)"
                    class="min-h-11 w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center justify-between"
                    [class.bg-[var(--surface-subtle)]]="selectedPriceRangeKey() === range.key"
                    [class.text-[var(--brand-primary)]]="selectedPriceRangeKey() === range.key"
                    [class.font-bold]="selectedPriceRangeKey() === range.key"
                    [class.text-[var(--text-secondary)]]="selectedPriceRangeKey() !== range.key"
                    [class.hover:bg-[var(--surface-subtle)]]="selectedPriceRangeKey() !== range.key"
                  >
                    <span>{{ range.label }}</span>
                    @if (selectedPriceRangeKey() === range.key) {
                      <i class="pi pi-check text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                    }
                  </button>
                }
              </div>
            </div>

            <!-- 4. Khoảng cách tới Địa danh / GPS -->
            <div>
              <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                Bán kính vị trí
              </h3>
              <div class="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  (click)="setMaxDistance(null)"
                  class="min-h-11 px-2 py-2 rounded-lg border text-xs font-medium inline-flex items-center justify-center text-center transition-all cursor-pointer"
                  [class.bg-[var(--brand-primary)]]="maxDistanceMeters() === null"
                  [class.text-[var(--brand-primary-fg)]]="maxDistanceMeters() === null"
                  [class.border-[var(--brand-primary)]]="maxDistanceMeters() === null"
                  [class.border-[var(--border-subtle)]]="maxDistanceMeters() !== null"
                  [class.text-[var(--text-secondary)]]="maxDistanceMeters() !== null"
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  (click)="setMaxDistance(1000)"
                  class="min-h-11 px-2 py-2 rounded-lg border text-xs font-medium inline-flex items-center justify-center text-center transition-all cursor-pointer"
                  [class.bg-[var(--brand-primary)]]="maxDistanceMeters() === 1000"
                  [class.text-[var(--brand-primary-fg)]]="maxDistanceMeters() === 1000"
                  [class.border-[var(--brand-primary)]]="maxDistanceMeters() === 1000"
                  [class.border-[var(--border-subtle)]]="maxDistanceMeters() !== 1000"
                  [class.text-[var(--text-secondary)]]="maxDistanceMeters() !== 1000"
                >
                  &lt; 1 km
                </button>
                <button
                  type="button"
                  (click)="setMaxDistance(3000)"
                  class="min-h-11 px-2 py-2 rounded-lg border text-xs font-medium inline-flex items-center justify-center text-center transition-all cursor-pointer"
                  [class.bg-[var(--brand-primary)]]="maxDistanceMeters() === 3000"
                  [class.text-[var(--brand-primary-fg)]]="maxDistanceMeters() === 3000"
                  [class.border-[var(--brand-primary)]]="maxDistanceMeters() === 3000"
                  [class.border-[var(--border-subtle)]]="maxDistanceMeters() !== 3000"
                  [class.text-[var(--text-secondary)]]="maxDistanceMeters() !== 3000"
                >
                  &lt; 3 km
                </button>
              </div>
              <details
                class="mt-2 group border-t border-[var(--border-subtle)] pt-1"
                [open]="maxDistanceMeters() === 5000 || maxDistanceMeters() === 10000"
              >
                <summary class="flex min-h-11 cursor-pointer list-none items-center justify-between text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--brand-primary)]">
                  <span>Bán kính mở rộng (&lt; 5 km, &lt; 10 km)</span>
                  <i class="pi pi-chevron-down text-xs transition-transform group-open:rotate-180" aria-hidden="true"></i>
                </summary>
                <div class="grid grid-cols-2 gap-2 pb-2.5 pt-1">
                  <button
                    type="button"
                    (click)="setMaxDistance(5000)"
                    class="min-h-11 px-2.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center justify-center text-center transition-all cursor-pointer"
                    [class.bg-[var(--brand-primary)]]="maxDistanceMeters() === 5000"
                    [class.text-[var(--brand-primary-fg)]]="maxDistanceMeters() === 5000"
                    [class.border-[var(--brand-primary)]]="maxDistanceMeters() === 5000"
                    [class.bg-[var(--surface-card)]]="maxDistanceMeters() !== 5000"
                    [class.border-[var(--border-subtle)]]="maxDistanceMeters() !== 5000"
                    [class.text-[var(--text-secondary)]]="maxDistanceMeters() !== 5000"
                  >
                    &lt; 5 km
                  </button>
                  <button
                    type="button"
                    (click)="setMaxDistance(10000)"
                    class="min-h-11 px-2.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center justify-center text-center transition-all cursor-pointer"
                    [class.bg-[var(--brand-primary)]]="maxDistanceMeters() === 10000"
                    [class.text-[var(--brand-primary-fg)]]="maxDistanceMeters() === 10000"
                    [class.border-[var(--brand-primary)]]="maxDistanceMeters() === 10000"
                    [class.bg-[var(--surface-card)]]="maxDistanceMeters() !== 10000"
                    [class.border-[var(--border-subtle)]]="maxDistanceMeters() !== 10000"
                    [class.text-[var(--text-secondary)]]="maxDistanceMeters() !== 10000"
                  >
                    &lt; 10 km
                  </button>
                </div>
              </details>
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
                  <span>{{ isMapLocating() ? 'Đang định vị...' : 'Định vị GPS gần tôi' }}</span>
                </button>
                <p class="mt-1 text-xs text-[var(--text-muted)]">
                  Bật GPS để đo khoảng cách thực tế từ vị trí của bạn
                </p>
              }
              @if (mapGeoError()) {
                <p role="alert" data-testid="sidebar-geo-error" class="mt-2 text-xs text-[var(--status-danger-fg)] font-medium">
                  {{ mapGeoError() }}
                </p>
              }
            </div>

            <div class="lg:hidden pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                data-testid="mobile-filters-apply-btn"
                (click)="mobileFiltersOpen.set(false)"
                class="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold cursor-pointer transition-colors"
              >
                Xem {{ totalResultCount() }} kết quả
              </button>
            </div>
          </aside>

          <!-- CỘT PHẢI: KẾT QUẢ TÌM KIẾM & DANH SÁCH KHÁCH SẠN (9 CỘT) -->
          <main class="lg:col-span-9 min-w-0 space-y-4">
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
                      Đang áp dụng mã khuyến mãi: <span class="font-mono uppercase">{{ activePromo }}</span>
                    </p>
                    <p class="text-xs text-[var(--status-success-fg)] opacity-90">
                      Mã ưu đãi sẽ được tự động mang sang trang chi tiết và giữ phòng.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  (click)="clearPromoCode()"
                  aria-label="Xóa mã khuyến mãi"
                  class="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <i class="pi pi-times text-xs" aria-hidden="true"></i>
                  <span>Bỏ mã</span>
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
                    <p class="text-xs font-bold text-[var(--text-primary)] truncate">
                      {{ activeGeoLabel() || 'Đang tìm chỗ nghỉ gần vị trí GPS của bạn' }}
                    </p>
                    <div class="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <span>Khoảng cách đo theo đường chim bay · ưu tiên gần nhất</span>
                      @if (gpsAccuracyMeters() !== null) {
                        @if (gpsAccuracyMeters()! > 500) {
                          <span
                            data-testid="gps-accuracy-warning"
                            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] font-semibold"
                          >
                            Định vị qua Wi-Fi/IP (sai số ~±{{ (gpsAccuracyMeters()! / 1000).toFixed(1) }}km) — nên chọn trực tiếp quận/tỉnh nếu vị trí bị lệch
                          </span>
                        } @else if (gpsAccuracyMeters()! <= 150) {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] font-semibold tabular-nums">
                            GPS chính xác ~±{{ gpsAccuracyMeters() }}m
                          </span>
                        } @else {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] font-semibold tabular-nums">
                            Độ chính xác ~±{{ gpsAccuracyMeters() }}m
                          </span>
                        }
                      }
                    </div>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  @for (distOpt of [
                    { label: '< 1km', value: 1000 },
                    { label: '< 3km', value: 3000 },
                    { label: '< 5km', value: 5000 },
                    { label: '< 10km', value: 10000 },
                    { label: 'Tất cả', value: null }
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
                    (click)="locateNearbyOnMap()"
                    [disabled]="isMapLocating()"
                    class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--brand-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {{ isMapLocating() ? 'Đang định vị...' : 'Định vị lại' }}
                  </button>
                  <button
                    type="button"
                    (click)="clearGpsLocation()"
                    class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--status-danger-bg)] hover:opacity-90 text-[var(--status-danger-fg)] border border-[var(--status-danger-border)] transition-colors cursor-pointer"
                  >
                    Tắt định vị GPS
                  </button>
                </div>
              </div>
            }

            <!-- THANH ĐIỀU HƯỚNG KẾT QUẢ & SẮP XẾP -->
            <div
              class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs"
            >
              <div class="flex flex-wrap items-center gap-3">
                <div class="flex flex-wrap items-center gap-2">
                  @if (hasStrictRadiusFilter()) {
                    <span class="text-sm font-bold text-[var(--text-primary)] tabular-nums" data-testid="strict-radius-count">
                      {{ directFilteredProperties().length }} cơ sở lưu trú trong bán kính {{ formatRadiusLabel(maxDistanceMeters()!) }}
                    </span>
                    @if (!hasActiveGps() && !searchFilter().landmarkSlug) {
                      <span
                        data-testid="radius-landmark-fallback-badge"
                        class="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-md bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--brand-primary-200)]"
                      >
                        <span>Tính từ địa danh gần nhất</span>
                        <button
                          type="button"
                          (click)="locateNearbyOnMap()"
                          class="font-bold underline hover:opacity-80 cursor-pointer"
                        >
                          Bật GPS của tôi
                        </button>
                      </span>
                    }
                    @if (expandedNearbyProperties().length > 0) {
                      <span class="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] tabular-nums">
                        +{{ expandedNearbyProperties().length }} gợi ý ngoài bán kính
                      </span>
                    }
                  } @else {
                    <span class="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                      {{ totalResultCount() }} cơ sở lưu trú
                    </span>
                  }
                  <span class="hidden sm:inline text-xs text-[var(--text-muted)]" aria-hidden="true">|</span>
                  <span class="text-xs text-[var(--text-muted)]">
                    Chế độ: <strong class="text-[var(--brand-primary)]">{{ getRentalModeLabel(searchFilter().rentalType) }}</strong>
                  </span>
                </div>

                <!-- Mobile Filter Drawer Trigger + OpenStreetMap View Switcher -->
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="mobile-filters-toggle-btn"
                    [attr.aria-expanded]="mobileFiltersOpen()"
                    aria-controls="explore-filters-panel"
                    (click)="mobileFiltersOpen.set(!mobileFiltersOpen())"
                    class="lg:hidden min-h-11 px-3 py-1.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <i class="pi pi-sliders-h text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                    <span>Bộ lọc</span>
                    @if (activeSidebarFilterCount() > 0) {
                      <span
                        data-testid="mobile-filters-count-badge"
                        class="px-1.5 py-0.5 rounded-full text-xs font-bold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] tabular-nums"
                      >
                        {{ activeSidebarFilterCount() }}
                      </span>
                    }
                  </button>

                  <div class="inline-flex p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]" role="group" aria-label="Chế độ hiển thị">
                  <button
                    type="button"
                    (click)="switchViewMode('list')"
                    class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                    [class.bg-[var(--surface-card)]]="viewMode() === 'list'"
                    [class.text-[var(--brand-primary)]]="viewMode() === 'list'"
                    [class.shadow-2xs]="viewMode() === 'list'"
                    [class.text-[var(--text-muted)]]="viewMode() !== 'list'"
                    [class.hover:text-[var(--text-primary)]]="viewMode() !== 'list'"
                  >
                    <i class="pi pi-list text-xs" aria-hidden="true"></i>
                    <span>Danh sách</span>
                  </button>
                  <button
                    type="button"
                    (click)="switchViewMode('map')"
                    class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                    [class.bg-[var(--brand-primary)]]="viewMode() === 'map'"
                    [class.text-[var(--brand-primary-fg)]]="viewMode() === 'map'"
                    [class.shadow-2xs]="viewMode() === 'map'"
                    [class.text-[var(--text-muted)]]="viewMode() !== 'map'"
                    [class.hover:text-[var(--text-primary)]]="viewMode() !== 'map'"
                  >
                    <i class="pi pi-map text-xs" [class.text-amber-500]="viewMode() !== 'map'" aria-hidden="true"></i>
                    <span>Bản đồ</span>
                  </button>
                  </div>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <label for="sortBySelect" class="text-xs font-medium text-[var(--text-muted)] whitespace-nowrap">
                  Sắp xếp:
                </label>
                <select
                  id="sortBySelect"
                  name="sortBy"
                  [ngModel]="sortBy()"
                  (ngModelChange)="onSortChange($event)"
                  class="min-h-11 text-xs font-semibold text-[var(--text-primary)] bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] cursor-pointer shadow-2xs"
                >
                  <option value="recommended">Gợi ý hàng đầu</option>
                  <option value="price_asc">Giá: Thấp đến Cao</option>
                  <option value="price_desc">Giá: Cao đến Thấp</option>
                  <option value="rating_desc">Đánh giá cao nhất</option>
                  <option value="distance_asc">Khoảng cách gần nhất</option>
                </select>
              </div>
            </div>

            <!-- TRẠNG THÁI LOADING / ERROR / EMPTY -->
            @if (isLoading()) {
              <div class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] p-12 text-center">
                <app-loading-spinner [loading]="true" />
              </div>
            } @else if (loadError()) {
              <div class="bg-[var(--surface-card)] rounded-2xl border border-[var(--status-danger-border)] p-12 text-center space-y-3">
                <i class="pi pi-exclamation-circle text-[var(--status-danger-fg)] text-3xl" aria-hidden="true"></i>
                <h3 class="text-base font-bold text-[var(--text-primary)]">Không thể tải dữ liệu tìm kiếm</h3>
                <p class="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                  Đã có lỗi xảy ra trong quá trình truy vấn hệ thống. Vui lòng thử lại sau giây lát.
                </p>
                <button
                  type="button"
                  (click)="loadPublicProperties()"
                  class="min-h-11 px-4 py-2 bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] text-xs font-bold rounded-xl hover:bg-[var(--brand-primary-hover)] cursor-pointer"
                >
                  Tải lại
                </button>
              </div>
            } @else if (filteredProperties().length === 0) {
              <div class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] p-12 text-center space-y-4">
                <div class="w-16 h-16 rounded-full bg-[var(--surface-subtle)] text-[var(--brand-primary)] flex items-center justify-center mx-auto text-2xl">
                  <i class="pi pi-building text-2xl" aria-hidden="true"></i>
                </div>
                <h3 class="text-base font-bold text-[var(--text-primary)]">Chưa tìm thấy cơ sở phù hợp</h3>
                <p class="text-xs text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
                  Không có phòng nào đáp ứng trọn vẹn bộ lọc của bạn trong khoảng thời gian hoặc khu vực đã chọn. Quý khách vui lòng thử nới rộng bán kính, chọn ngày khác hoặc xóa bớt bộ lọc.
                </p>
                <button
                  type="button"
                  (click)="resetSidebarFilters()"
                  class="min-h-11 px-4 py-2.5 bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] text-xs font-bold rounded-xl hover:bg-[var(--brand-primary-hover)] transition-colors cursor-pointer"
                >
                  Xóa bộ lọc &amp; Xem tất cả
                </button>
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
                        Không có cơ sở lưu trú nào trong bán kính {{ formatRadiusLabel(maxDistanceMeters()!) }}
                      </p>
                      <p class="text-xs text-[var(--status-warning-fg)] opacity-90">
                        Bạn có thể nới rộng bán kính tìm kiếm hoặc xem các gợi ý lân cận gần nhất bên dưới.
                      </p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                      @if (maxDistanceMeters()! < 10000) {
                        <button
                          type="button"
                          (click)="setMaxDistance(10000)"
                          class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer transition-colors"
                        >
                          Mở rộng &lt; 10km
                        </button>
                      }
                      <button
                        type="button"
                        (click)="setMaxDistance(null)"
                        class="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] cursor-pointer transition-colors"
                      >
                        Xem tất cả quanh đây
                      </button>
                    </div>
                  </div>
                }
              </ng-template>

              <ng-template #propertyListCard let-property let-cardIndex="index">
                    <article
                      class="bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden shadow-2xs hover:shadow-md hover:border-[var(--brand-primary)] transition-all flex flex-col md:flex-row group"
                    >
                      <!-- Ảnh đại diện -->
                      <div class="relative md:w-72 h-52 md:h-auto shrink-0 overflow-hidden bg-[var(--surface-subtle)]">
                        @if (property.thumbnailUrl) {
                          <img
                            [src]="property.thumbnailUrl"
                            [alt]="property.name"
                            width="288"
                            height="208"
                            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            [attr.loading]="cardIndex < 4 ? 'eager' : 'lazy'"
                          />
                        } @else {
                          <div class="w-full h-full min-h-[180px] flex flex-col items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)] gap-1.5">
                            <i class="pi pi-building text-3xl text-[var(--text-muted)]" aria-hidden="true"></i>
                            <span class="text-xs font-semibold text-[var(--text-secondary)]">Chưa có ảnh cơ sở</span>
                          </div>
                        }
                        <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-900/80 backdrop-blur-xs text-white">
                            {{ sanitizeVn(property.propertyTypeName || getPropertyTypeLabel(property.propertyType)) }}
                          </span>
                          @if (property.starRating && property.starRating >= 4) {
                            <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-slate-950 flex items-center gap-1">
                              <i class="pi pi-star-fill text-xs" aria-hidden="true"></i>
                              <span>{{ property.starRating }} sao</span>
                            </span>
                          }
                        </div>

                        @if (property.galleryUrls?.length || property.thumbnailUrl) {
                          <button
                            type="button"
                            (click)="openGalleryModal(property)"
                            class="min-h-11 absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 backdrop-blur-xs text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                            title="Xem toàn bộ ảnh"
                          >
                            <i class="pi pi-images text-xs" aria-hidden="true"></i>
                            <span>Xem ảnh</span>
                          </button>
                        }
                      </div>

                      <!-- Thông tin chi tiết -->
                      <div class="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <!-- Chuỗi & Tên khách sạn -->
                          <div class="flex items-start justify-between gap-2">
                            <div>
                              <span class="text-xs font-semibold text-[var(--brand-primary)] uppercase tracking-wider">
                                {{ property.tenantBrandName }}
                              </span>
                              <h3 class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] transition-colors mt-0.5">
                                <a [routerLink]="['/booking/properties', property.slug]" [queryParams]="propertyLinkQueryParams()">
                                  {{ property.name }}
                                </a>
                              </h3>
                              <p class="text-xs text-[var(--text-secondary)] mt-1 flex items-center gap-1">
                                <i class="pi pi-map-marker text-[var(--text-muted)] shrink-0" aria-hidden="true"></i>
                                <span>{{ getPropertyAddress(property) }}</span>
                              </p>
                            </div>

                            <div class="shrink-0 text-right">
                              @if (property.reviewCount > 0 && property.ratingAverage > 0) {
                                <span class="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)] bg-[var(--surface-subtle)] px-2 py-0.5 rounded-md border border-[var(--border-subtle)] tabular-nums">
                                  <i class="pi pi-star-fill text-amber-500 text-xs" aria-hidden="true"></i>
                                  <span>{{ property.ratingAverage | number:'1.1-1' }}</span>
                                  <span class="text-xs text-[var(--text-muted)]">({{ property.reviewCount }})</span>
                                </span>
                              } @else {
                                <span class="text-xs text-[var(--text-muted)] font-medium">Chưa có đánh giá</span>
                              }
                            </div>
                          </div>

                          <!-- Huy hiệu Địa danh & Cự ly (Chuẩn UTF-8) -->
                          <div class="flex flex-wrap items-center gap-1.5 mt-2.5">
                            @if (property.distanceFormatted || property.distanceMeters != null) {
                              <span
                                data-testid="property-distance-badge"
                                class="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)] tabular-nums"
                              >
                                <i class="pi pi-map-marker text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                                <span>{{ property.distanceFormatted || ('Cách ' + formatDistance(property.distanceMeters)) }}</span>
                              </span>
                            }

                            @if (property.isExpandedNearbySuggestion) {
                              <span
                                data-testid="expanded-nearby-badge"
                                class="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]"
                              >
                                Gợi ý mở rộng lân cận
                              </span>
                            }

                            @if (property.touristZoneName) {
                              <span class="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                                <i class="pi pi-compass text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                                <span>{{ sanitizeVn(property.touristZoneName) }}</span>
                              </span>
                            }

                            @for (landmark of property.nearbyLandmarks; track (landmark.landmarkId || landmark.name || $index)) {
                              <span class="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)] tabular-nums">
                                <i class="pi pi-flag-fill text-xs text-[var(--text-muted)]" aria-hidden="true"></i>
                                <span>
                                  Cách {{ sanitizeVn(landmark.landmarkName || landmark.name) }}
                                  {{ formatDistance(landmark.distanceMeters) }}
                                </span>
                              </span>
                            }
                          </div>
                        </div>

                        <!-- Footer card: Giá & Nút Chọn phòng -->
                        <div class="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <span class="text-xs text-[var(--text-muted)] block">
                              Giá khởi điểm ({{ getRentalModeLabel(searchFilter().rentalType) }})
                            </span>
                            <div class="flex items-baseline gap-1">
                              @if (property.startingPriceForSelectedMode > 0) {
                                <span class="text-lg sm:text-xl font-sans tabular-nums font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                                  {{ property.startingPriceForSelectedMode | vndCurrency }}
                                </span>
                                <span class="text-xs text-[var(--text-muted)] whitespace-nowrap">/ {{ getPriceUnitShort(searchFilter().rentalType) }}</span>
                              } @else {
                                <span class="text-sm font-semibold text-[var(--text-secondary)]">Liên hệ báo giá</span>
                              }
                            </div>
                          </div>

                          <div class="flex items-center gap-2">
                            <button
                              type="button"
                              (click)="selectPropertyForMap(property); switchViewMode('map')"
                              class="min-h-11 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Xem vị trí trên bản đồ"
                            >
                              <i class="pi pi-map text-[var(--text-muted)] text-xs" aria-hidden="true"></i>
                              <span>Bản đồ</span>
                            </button>
                            <a
                              [routerLink]="['/booking/properties', property.slug]"
                              [queryParams]="propertyLinkQueryParams()"
                              class="min-h-11 px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-all cursor-pointer shadow-2xs hover:shadow-xs inline-flex items-center gap-1.5"
                            >
                              <span>Xem phòng &amp; Đặt ngay</span>
                              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
              </ng-template>

              @if (viewMode() === 'list') {
                <!-- DANH SÁCH THẺ KHÁCH SẠN (CARDS) -->
                <div class="space-y-4">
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
                          <span>Gợi ý gần nhất ngoài bán kính {{ formatRadiusLabel(maxDistanceMeters()!) }} ({{ expandedNearbyProperties().length }} cơ sở)</span>
                        } @else {
                          <span>Gợi ý lân cận gần nhất ({{ expandedNearbyProperties().length }} cơ sở)</span>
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
                  <div class="pt-6 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-2xs">
                    <app-pagination
                      [page]="currentPage()"
                      [pageSize]="pageSize()"
                      [totalCount]="totalResultCount()"
                      (pageChange)="onPageChange($event)"
                      (pageSizeChange)="onPageSizeChange($event)"
                    />
                  </div>
                }
              } @else {
                <!-- BẢN ĐỒ OPENSTREETMAP + DANH SÁCH (bản đồ hiển thị trước trên mobile) -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start" data-testid="map-split-view">
                  <!-- Cột danh sách cơ sở cuộn (5 cols) -->
                  <div class="order-2 lg:order-none lg:col-span-5 min-w-0 space-y-3 lg:max-h-[700px] lg:overflow-y-auto pr-1" data-testid="map-split-list">
                    <ng-template #propertyMapCard let-property let-cardIndex="index">
                      <button
                        type="button"
                        (click)="selectPropertyForMap(property)"
                        class="w-full text-left p-3 bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl border transition-all cursor-pointer space-y-2 hover:shadow-md"
                        [ngClass]="selectedMapProperty()?.propertyId === property.propertyId ? 'border-[var(--brand-cta)] ring-2 ring-[var(--focus-ring)]' : 'border-[var(--border-subtle)]'"
                      >
                        <div class="flex gap-3">
                          @if (property.thumbnailUrl) {
                            <img
                              [src]="property.thumbnailUrl"
                              [alt]="property.name"
                              width="80"
                              height="80"
                              class="w-20 h-20 rounded-xl object-cover shrink-0 bg-[var(--surface-subtle)]"
                              [attr.loading]="cardIndex < 4 ? 'eager' : 'lazy'"
                            />
                          } @else {
                            <div class="w-20 h-20 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                              <i class="pi pi-building text-xl" aria-hidden="true"></i>
                            </div>
                          }
                          <div class="flex-1 min-w-0">
                            <div class="flex items-center justify-between gap-1">
                              <span class="text-xs font-extrabold text-[var(--brand-cta)] uppercase tracking-wider truncate">
                                {{ property.tenantBrandName }}
                              </span>
                              @if (property.reviewCount > 0 && property.ratingAverage > 0) {
                                <span class="text-xs font-bold text-[var(--status-success-fg)] shrink-0 inline-flex items-center gap-0.5 tabular-nums">
                                  <i class="pi pi-star-fill text-xs text-amber-500" aria-hidden="true"></i>
                                  <span>{{ property.ratingAverage | number:'1.1-1' }} ({{ property.reviewCount }})</span>
                                </span>
                              } @else {
                                <span class="text-xs text-[var(--text-muted)] shrink-0">Chưa có đánh giá</span>
                              }
                            </div>
                            <h4 class="font-display text-sm font-bold text-[var(--text-primary)] truncate mt-0.5">
                              {{ property.name }}
                            </h4>
                            <p class="text-xs text-[var(--text-secondary)] truncate mt-0.5 flex items-center gap-1">
                              <i class="pi pi-map-marker text-[var(--brand-cta)] text-xs" aria-hidden="true"></i>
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
                                    <span>{{ property.distanceFormatted || ('Cách ' + formatDistance(property.distanceMeters)) }}</span>
                                  </span>
                                }
                                @if (property.isExpandedNearbySuggestion) {
                                  <span class="inline-flex items-center text-xs font-semibold px-1.5 py-0.5 rounded bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                                    Gợi ý mở rộng lân cận
                                  </span>
                                }
                              </div>
                            }
                            <div class="flex items-center justify-between mt-2">
                              <span class="text-xs font-mono tabular-nums font-bold text-[var(--brand-cta)] whitespace-nowrap">
                                {{ property.startingPriceForSelectedMode > 0 ? (property.startingPriceForSelectedMode | vndCurrency) : 'Báo giá' }}
                              </span>
                              <span
                                class="text-xs px-2 py-0.5 rounded-md font-semibold border"
                                [ngClass]="selectedMapProperty()?.propertyId === property.propertyId ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]' : 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]'"
                              >
                                {{ selectedMapProperty()?.propertyId === property.propertyId ? 'Đang hiển thị' : 'Định vị' }}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    </ng-template>

                    <ng-container *ngTemplateOutlet="strictRadiusNoticeTemplate" />

                    @for (property of directFilteredProperties(); track property.propertyId) {
                      <ng-container *ngTemplateOutlet="propertyMapCard; context: { $implicit: property, index: $index }" />
                    }

                    @if (expandedNearbyProperties().length > 0) {
                      <div
                        data-testid="expanded-nearby-section-header"
                        class="pt-1 pb-0.5 flex items-center gap-2 text-xs font-bold text-[var(--status-warning-fg)]"
                      >
                        <span class="px-2 py-0.5 rounded-md bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] inline-flex items-center gap-1">
                          <i class="pi pi-compass text-[var(--status-warning-fg)] text-xs" aria-hidden="true"></i>
                          @if (hasStrictRadiusFilter()) {
                            <span>Gợi ý ngoài bán kính {{ formatRadiusLabel(maxDistanceMeters()!) }} ({{ expandedNearbyProperties().length }})</span>
                          } @else {
                            <span>Gợi ý lân cận ({{ expandedNearbyProperties().length }})</span>
                          }
                        </span>
                        <div class="flex-1 h-px bg-[var(--status-warning-border)]"></div>
                      </div>

                      @for (property of expandedNearbyProperties(); track property.propertyId) {
                        <ng-container *ngTemplateOutlet="propertyMapCard; context: { $implicit: property, index: directFilteredProperties().length + $index }" />
                      }
                    }
                  </div>

                  <!-- Cột bản đồ (7 cols) — hiển thị trước danh sách trên mobile -->
                  <div class="order-1 lg:order-none lg:col-span-7 min-w-0 lg:sticky lg:top-24 space-y-3" data-testid="map-split-map">
                    <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] shadow-sm overflow-hidden flex flex-col">
                      <!-- Thanh công cụ bản đồ -->
                      <div class="p-3.5 bg-[var(--surface-subtle)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                            <i class="pi pi-map text-[var(--brand-primary)]" aria-hidden="true"></i>
                            <span>Bản đồ khu vực</span>
                          </span>
                          <span class="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] tabular-nums" data-testid="map-pin-count">
                            {{ mapMarkers().length }} vị trí
                          </span>
                          <button
                            type="button"
                            (click)="locateNearbyOnMap()"
                            [disabled]="isMapLocating()"
                            class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary-50)] hover:bg-[var(--brand-primary-100)] text-[var(--brand-primary)] border border-[var(--brand-primary-200)] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <i class="pi text-xs" [ngClass]="isMapLocating() ? 'pi-compass pi-spin' : 'pi-map-marker'" aria-hidden="true"></i>
                            <span>{{ isMapLocating() ? 'Đang định vị...' : 'Gần tôi' }}</span>
                          </button>
                        </div>
                        @if (selectedMapProperty(); as selected) {
                          <div class="flex items-center gap-2">
                            <a
                              [href]="getGoogleMapsDirectionsUrl(selected)"
                              target="_blank"
                              rel="noopener noreferrer"
                              class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                              title="Mở chỉ đường trên Google Maps"
                            >
                              <i class="pi pi-directions text-[var(--brand-primary-fg)] text-xs" aria-hidden="true"></i>
                              <span>Chỉ đường</span>
                            </a>
                            @if (selected.latitude && selected.longitude) {
                              <a
                                [href]="getGoogleMapsStreetViewUrl(selected)"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--status-warning-bg)] hover:opacity-90 text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                                title="Xem ảnh đường phố quanh cơ sở"
                              >
                                <i class="pi pi-eye text-xs" aria-hidden="true"></i>
                                <span>Xem phố</span>
                              </a>
                            }
                          </div>
                        }
                      </div>
                      @if (mapGeoError()) {
                        <p role="alert" class="px-3.5 py-2 bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] text-xs font-medium border-b border-[var(--status-danger-border)]">
                          {{ mapGeoError() }}
                        </p>
                      }

                      <!-- Bản đồ OpenStreetMap thật: mỗi cơ sở một ghim, chỉ gom nhóm khi chồng lên nhau -->
                      <div class="relative w-full h-[320px] sm:h-[400px] lg:h-[500px] bg-[var(--surface-subtle)]" data-testid="multi-pin-map-canvas">
                        @if (mapMarkers().length === 0) {
                          <div class="h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
                            <i class="pi pi-map-marker text-3xl text-[var(--text-muted)]" aria-hidden="true"></i>
                            <p class="text-xs font-bold text-[var(--text-secondary)]">Các cơ sở trong kết quả chưa có tọa độ để hiển thị trên bản đồ</p>
                          </div>
                        } @else {
                          <app-osm-tile-map
                            [markers]="mapMarkers()"
                            [selectedId]="selectedMapProperty()?.propertyId ?? null"
                            ariaLabel="Bản đồ vị trí các cơ sở lưu trú"
                            (markerSelect)="selectPropertyById($event)"
                          />
                        }
                        @if (propertiesWithoutCoordsCount() > 0) {
                          <div
                            data-testid="map-missing-coords-note"
                            class="absolute bottom-3 left-3 z-30 bg-[var(--surface-card)] px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] shadow-xs"
                          >
                            {{ propertiesWithoutCoordsCount() }} cơ sở hiển thị vị trí khu vực ước tính
                          </div>
                        }
                      </div>

                      <!-- Chi tiết nhanh cơ sở đang chọn trên bản đồ -->
                      @if (selectedMapProperty(); as selected) {
                        <div class="p-4 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                          <div class="min-w-0 flex-1">
                            <div class="text-xs uppercase font-bold text-[var(--brand-cta)] tracking-wider truncate">{{ selected.tenantBrandName }}</div>
                            <h4 class="font-display text-base font-bold text-[var(--text-primary)] truncate">{{ selected.name }}</h4>
                            <p class="text-xs text-[var(--text-secondary)] truncate mt-0.5">{{ getPropertyAddress(selected) }}</p>
                          </div>
                          <div class="flex items-center gap-2">
                            <a
                              [routerLink]="['/booking/properties', selected.slug]"
                              [queryParams]="propertyLinkQueryParams()"
                              class="min-h-11 px-4 py-2 rounded-xl bg-[var(--brand-cta)] hover:bg-[var(--brand-cta-hover)] text-[var(--brand-primary-fg)] text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap"
                            >
                              <span>Xem phòng &amp; Đặt</span>
                              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                            </a>
                          </div>
                        </div>
                      } @else {
                        <div class="p-3 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                          Chọn một cơ sở trong danh sách hoặc bấm vào ghim trên bản đồ để xem chi tiết.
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
  private readonly publicBookingService = inject(PublicBookingService);
  private readonly locationService = inject(LocationService, { optional: true });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal<boolean>(false);
  readonly loadError = signal<boolean>(false);
  readonly properties = signal<PublicPropertyDto[]>([]);
  readonly liveZones = signal<TouristZoneDto[]>([]);
  readonly liveLandmarks = signal<LandmarkDto[]>([]);
  readonly destinationSuggestions = signal<DestinationSuggestionDto[]>([]);
  readonly smartFilterChips = signal<SuggestedFilterChipDto[]>([]);
  protected readonly aiFilterError = signal('');
  private readonly minStarRating = signal<number | null>(null);
  readonly activeGeoLabel = signal<string | null>(null);
  readonly gpsAccuracyMeters = signal<number | null>(null);
  readonly promoCode = signal<string | null>(null);
  readonly isMapLocating = signal<boolean>(false);
  readonly mapGeoError = signal<string | null>(null);

  readonly viewMode = signal<'list' | 'map'>('list');
  readonly mobileFiltersOpen = signal<boolean>(false);
  readonly activeSidebarFilterCount = computed<number>(() => {
    const filter = this.searchFilter();
    return (
      (this.selectedTenantId() !== null ? 1 : 0) +
      filter.propertyTypes.length +
      (this.minPrice() !== null || this.maxPrice() !== null ? 1 : 0) +
      (this.maxDistanceMeters() !== null ? 1 : 0) +
      (this.minStarRating() !== null ? 1 : 0)
    );
  });
  readonly selectedMapProperty = signal<PublicPropertyDto | null>(null);
  readonly serverTotalCount = signal<number | null>(null);
  readonly usedServerPagination = signal<boolean>(false);
  readonly serverFacets = signal<PublicPropertyFacetsDto | null>(null);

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
        label: formatMapPriceLabel(p.startingPriceForSelectedMode, p.name),
        title: resolved.approximate ? `${p.name} (vị trí khu vực ước tính)` : p.name,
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

  selectPropertyForMap(property: PublicPropertyDto): void {
    this.selectedMapProperty.set(property);
  }

  switchViewMode(mode: 'list' | 'map'): void {
    const previous = this.viewMode();
    this.viewMode.set(mode);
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

  readonly availablePropertyTypes: { label: string; value: PropertyType }[] = [
    { label: 'Khách sạn (Hotel)', value: 'Hotel' },
    { label: 'Resort nghỉ dưỡng', value: 'Resort' },
    { label: 'Homestay', value: 'Homestay' },
    { label: 'Biệt thự (Villa)', value: 'Villa' },
    { label: 'Căn hộ dịch vụ (Apartment)', value: 'Apartment' },
    { label: 'Nhà nghỉ / Nhà khách (Motel)', value: 'Motel' },
    { label: 'Hostel / Dorm', value: 'Hostel' },
    { label: 'Bed & Breakfast', value: 'BedAndBreakfast' },
  ];

  /**
   * Property-type facets with live counts. Types with 0 results are hidden unless already
   * selected (or while a type filter narrows the server result, where counts are partial).
   */
  readonly visiblePropertyTypes = computed<{ label: string; value: PropertyType; count: number }[]>(() => {
    const selected = this.searchFilter().propertyTypes;
    const facets = this.serverFacets();
    const counts = new Map<PropertyType, number>();
    if (facets && facets.propertyTypes.length > 0) {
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
    if (!facets && (selected.length > 0 || this.properties().length === 0)) return withCounts;
    return withCounts.filter((t) => t.count > 0 || selected.includes(t.value));
  });

  readonly radiusBasisHint = computed<string>(() => {
    const filter = this.searchFilter();
    if (filter.userLatitude != null && filter.userLongitude != null) {
      return 'Tính theo khoảng cách đường chim bay từ vị trí GPS của bạn.';
    }
    return 'Tính theo khoảng cách tới địa danh gần nhất của từng cơ sở.';
  });

  readonly priceRangeOptions = [
    { key: 'all', label: 'Tất cả mức giá', min: null, max: null },
    { key: 'under_500k', label: 'Dưới 500.000đ', min: null, max: 500000 },
    { key: '500k_1000k', label: '500.000đ - 1.000.000đ', min: 500000, max: 1000000 },
    { key: '1000k_2000k', label: '1.000.000đ - 2.000.000đ', min: 1000000, max: 2000000 },
    { key: 'above_2000k', label: 'Trên 2.000.000đ', min: 2000000, max: null },
  ];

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
    checkInTime: '12:00',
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
    if (kw) return `Kết quả tìm kiếm cho "${kw}"`;
    if (filter.userLatitude != null && filter.userLongitude != null) {
      const label = this.activeGeoLabel();
      return label ? `Chỗ nghỉ gần ${label}` : 'Chỗ nghỉ gần vị trí của bạn';
    }
    return 'Khám phá Chỗ Nghỉ & Khách Sạn';
  });

  readonly propertyLinkQueryParams = computed<Record<string, unknown>>(() => {
    const code = this.promoCode();
    return code ? { ...this.searchFilter(), promoCode: code } : { ...this.searchFilter() };
  });

  readonly tenantBrandFacets = computed<TenantBrandFacet[]>(() => {
    const facets = this.serverFacets();
    if (facets && facets.tenantBrands.length > 0) {
      return facets.tenantBrands
        .filter((b) => !isSyntheticLoadTestListing({ name: b.tenantBrandName, tenantBrandName: b.tenantBrandName, slug: b.tenantSlug }))
        .map((b) => ({
          tenantId: b.tenantId,
          tenantBrandName: normalizePublicDisplayName(b.tenantBrandName) || 'Thương hiệu độc lập',
          tenantSlug: b.tenantSlug,
          branchCount: b.branchCount,
        }));
    }

    const map = new Map<string, TenantBrandFacet>();
    for (const p of this.properties()) {
      if (!p.tenantId && !p.tenantSlug) continue;
      const key = p.tenantId || p.tenantSlug || '';
      const existing = map.get(key);
      if (existing) {
        existing.branchCount++;
        if (!existing.tenantSlug && p.tenantSlug) {
          existing.tenantSlug = p.tenantSlug;
        }
      } else {
        map.set(key, {
          tenantId: p.tenantId,
          tenantBrandName: p.tenantBrandName || 'Thương hiệu độc lập',
          tenantSlug: p.tenantSlug,
          branchCount: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.branchCount - a.branchCount);
  });

  readonly allBrandsFacetCount = computed<number>(() => {
    const facets = this.tenantBrandFacets();
    if (this.serverFacets() && facets.length > 0) {
      return facets.reduce((sum, b) => sum + b.branchCount, 0);
    }
    return this.serverFacets() ? this.totalResultCount() : this.properties().length;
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

  readonly totalResultCount = computed<number>(() => {
    const serverTotal = this.serverTotalCount();
    if (this.usedServerPagination() && serverTotal !== null) {
      return serverTotal;
    }
    return this.filteredProperties().length;
  });

  readonly hasPartialFacetCounts = computed<boolean>(
    () => this.serverFacets() === null && this.totalResultCount() > this.properties().length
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
        const resolvedSort: BookingSortOption = validSorts.includes(rawSort as BookingSortOption)
          ? (rawSort as BookingSortOption)
          : (hasCoords ? 'distance_asc' : 'recommended');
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
        this.selectedPriceRangeKey.set(matchedRange ? matchedRange.key : 'custom');
        this.sortBy.set(resolvedSort);
        this.currentPage.set(resolvedPage);
        this.pageSize.set(resolvedPageSize);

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
    this.activeGeoLabel.set('Đang tìm chỗ nghỉ gần vị trí GPS của bạn');
    this.locationService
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

    request$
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

            const resolvedThumb = resolvePropertyThumbnail(
              p.name,
              `${p.addressLine || p.address || ''} ${p.provinceName || p.city || ''} ${p.touristZoneName || ''}`,
              p.thumbnailUrl || p.imageUrl,
              p.propertyType
            );
            const verifiedGallery = (p.galleryUrls ?? []).filter(
              url => typeof url === 'string' && url.trim().length > 0 && !url.toLowerCase().includes('images.unsplash.com')
            );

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
              thumbnailUrl: resolvedThumb,
              galleryUrls: verifiedGallery.length > 0 ? verifiedGallery : (resolvedThumb ? [resolvedThumb] : []),
            };
          });
          this.usedServerPagination.set(serverPaged);
          this.serverTotalCount.set(serverPaged ? Math.max(mapped.length, totalCount - syntheticFilteredOut) : null);
          this.serverFacets.set(serverPaged ? (facets ?? null) : null);
          this.properties.set(mapped);
          this.generateDynamicChips(mapped);
          this.refreshDestinationSuggestions(mapped);
          if (this.viewMode() === 'map') {
            this.ensureMapSelection(this.filteredProperties());
          }
        },
        error: () => {
          this.isLoading.set(false);
          this.loadError.set(true);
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
    this.syncUrlQueryParams();
  }

  /** Applies AI suggestions through the same shareable URL as the booking filters. */
  protected onAiFiltersApply(selection: AiSmartSearchFilterSelection): void {
    try {
      readPublicStay({ ...this.searchFilter(), ...selection });
      this.aiFilterError.set('');
      this.syncUrlQueryParams({ ...selection, page: 1 });
    } catch (error) {
      this.aiFilterError.set((error as Error).message);
    }
  }

  selectTenantBrand(id: string | null): void {
    this.selectedTenantId.set(id);
    if (!id) {
      this.searchFilter.update((f) => ({ ...f, tenantSlug: null }));
    } else {
      const facet = this.tenantBrandFacets().find(t => t.tenantId === id);
      if (facet?.tenantSlug) {
        this.searchFilter.update((f) => ({ ...f, tenantSlug: facet.tenantSlug ?? null }));
      }
    }
    this.currentPage.set(1);
    this.syncUrlQueryParams();
  }

  isPropertyTypeSelected(type: PropertyType): boolean {
    return this.searchFilter().propertyTypes.includes(type);
  }

  togglePropertyType(type: PropertyType): void {
    const cur = this.searchFilter().propertyTypes;
    const next = cur.includes(type) ? cur.filter((t) => t !== type) : [...cur, type];
    this.searchFilter.update((f) => ({ ...f, propertyTypes: next }));
    this.currentPage.set(1);
    this.onFilterBarChange(this.searchFilter());
  }

  getPropertyTypeLabel(type: PropertyType): string {
    switch (type) {
      case 'Hotel':
        return 'Khách sạn';
      case 'Resort':
        return 'Resort';
      case 'Homestay':
        return 'Homestay';
      case 'Villa':
        return 'Biệt thự (Villa)';
      case 'Apartment':
        return 'Căn hộ dịch vụ';
      case 'Motel':
        return 'Nhà nghỉ / Motel';
      case 'Guesthouse':
        return 'Nhà khách';
      case 'Hostel':
        return 'Hostel';
      case 'BedAndBreakfast':
        return 'Bed & Breakfast';
      default:
        return 'Cơ sở lưu trú';
    }
  }

  applyPriceRange(key: string, min: number | null, max: number | null): void {
    this.selectedPriceRangeKey.set(key);
    this.minPrice.set(min);
    this.maxPrice.set(max);
    this.searchFilter.update((f) => ({ ...f, minPrice: min, maxPrice: max }));
    this.currentPage.set(1);
    this.syncUrlQueryParams();
  }

  setMaxDistance(dist: number | null): void {
    this.maxDistanceMeters.set(dist);
    this.searchFilter.update((f) => ({ ...f, maxDistanceMeters: dist }));
    this.currentPage.set(1);
    this.syncUrlQueryParams();
  }

  onSortChange(sort: BookingSortOption): void {
    this.sortBy.set(sort);
    this.searchFilter.update((f) => ({ ...f, sortBy: sort }));
    this.currentPage.set(1);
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
    this.syncUrlQueryParams();
  }

  onSmartChipClick(chip: SuggestedFilterChipDto): void {
    if (chip.filterKey === 'maxDistanceMeters') {
      const val = Number(chip.filterValue);
      this.setMaxDistance(this.maxDistanceMeters() === val ? null : val);
    } else if (chip.filterKey === 'destinationKeyword') {
      const kw = String(chip.filterValue ?? '');
      this.searchFilter.update((f) => ({
        ...f,
        destinationKeyword: f.destinationKeyword === kw ? '' : kw,
      }));
      this.syncUrlQueryParams();
    } else if (chip.filterKey === 'maxPrice') {
      const maxP = Number(chip.filterValue);
      this.applyPriceRange(this.maxPrice() === maxP ? 'all' : 'custom', null, this.maxPrice() === maxP ? null : maxP);
    } else if (chip.filterKey === 'rentalType') {
      const rt = chip.filterValue as RentalType;
      this.searchFilter.update((f) => ({ ...f, rentalType: rt }));
      this.syncUrlQueryParams();
    }
  }

  isChipActive(chip: SuggestedFilterChipDto): boolean {
    if (chip.filterKey === 'maxDistanceMeters') {
      return this.maxDistanceMeters() === chip.filterValue;
    }
    if (chip.filterKey === 'destinationKeyword') {
      return this.searchFilter().destinationKeyword === chip.filterValue;
    }
    if (chip.filterKey === 'maxPrice') {
      return this.maxPrice() === chip.filterValue;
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
        ...overrides,
        propertyTypes: (overrides.propertyTypes ?? filter.propertyTypes).join(','),
      },
    });
  }

  private generateDynamicChips(props: readonly PublicPropertyDto[]): void {
    const chips: SuggestedFilterChipDto[] = [];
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

    if (keyword || hasCoords) {
      const areaLabel = keyword || 'vị trí của bạn';
      chips.push({
        id: 'chip-near-1km',
        label: `Gần ${areaLabel} (< 1km)`,
        category: 'nearby',
        filterKey: 'maxDistanceMeters',
        filterValue: 1000,
      });
      chips.push({
        id: 'chip-near-3km',
        label: `Bán kính ${areaLabel} (< 3km)`,
        category: 'nearby',
        filterKey: 'maxDistanceMeters',
        filterValue: 3000,
      });
    }

    if (hasLocationScope) {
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
        .slice(0, 2);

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

    const validPrices = props
      .map((p) => p.startingPriceForSelectedMode)
      .filter((p) => p > 0);

    if (validPrices.length > 0) {
      if (filter.rentalType === 'Hourly') {
        chips.push({
          id: 'chip-price-hourly-200k',
          label: 'Dưới 200k / 2h',
          category: 'price',
          filterKey: 'maxPrice',
          filterValue: 200000,
        });
      } else {
        chips.push({
          id: 'chip-price-500k',
          label: 'Dưới 500k / đêm',
          category: 'price',
          filterKey: 'maxPrice',
          filterValue: 500000,
        });
        chips.push({
          id: 'chip-price-1000k',
          label: 'Dưới 1 triệu / đêm',
          category: 'price',
          filterKey: 'maxPrice',
          filterValue: 1000000,
        });
      }
    }

    this.smartFilterChips.set(chips.slice(0, 4));
  }

  onPageChange(page: number): void {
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
    const urls = (property.galleryUrls?.length ? property.galleryUrls : (property.thumbnailUrl ? [property.thumbnailUrl] : []))
      .filter(u => typeof u === 'string' && u.trim().length > 0 && !u.toLowerCase().includes('images.unsplash.com'));
    if (urls.length === 0) return;

    const photos: GalleryPhotoItem[] = urls.map((url, idx) => ({
      url,
      title: `${property.name} - Ảnh ${idx + 1}`,
      category: 'Exterior',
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
      case 'Hourly': return 'Theo giờ';
      case 'Overnight': return 'Qua đêm';
      default: return 'Theo ngày';
    }
  }

  getPriceUnitShort(mode: RentalType): string {
    switch (mode) {
      case 'Hourly': return 'giờ';
      case 'Overnight': return 'đêm qua đêm';
      default: return 'đêm';
    }
  }

  formatDistance(meters?: number): string {
    if (meters == null) return '';
    return meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1)}km`;
  }

  getPropertyAddress(property: PublicPropertyDto): string {
    const mainAddr = property.addressLine || property.address || '';
    const address = formatDedupedAddress([mainAddr, property.wardName, property.city || property.provinceName]);
    return this.sanitizeVn(address || 'Chưa công bố địa chỉ');
  }

  getPropertyShortAddress(property: PublicPropertyDto): string {
    return this.sanitizeVn(formatDedupedAddress([property.wardName, property.city || property.provinceName]));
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
    this.destinationSuggestions.set(buildDefaultDestinationSuggestions());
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
