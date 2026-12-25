import { GuestIconComponent } from '../../shared/components/guest-icon/guest-icon.component';
import { BreakpointObserver } from '@angular/cdk/layout';
import { SavePropertyComponent } from './save-property.component';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  formatVnIsoDate,
  isElapsedHourlySlot,
  readPublicStay,
  resolveNextValidHourlySlot,
} from '../../core/models/public-stay-context';
import {
  getPropertyMonogram,
  getRegionalPropertyImagePool,
  hotelImageSrcset,
  isSystemFallbackImageUrl,
  resolvePropertyGallery,
  resolvePropertyThumbnail,
  resolveRoomThumbnail,
  toWebpLocalImageUrl,
} from '../../core/utils/hotel-image.util';
import {
  formatCanonicalPropertyTypeLabel,
  formatDedupedAddress,
  formatPropertyLocationBadge,
  getPropertyIllustration,
  InvariantPropertyCardMedia,
  isLiveSeededCatalogPropertySlug,
  isSyntheticLoadTestListing,
  mergeLiveDestinationCatalog,
  normalizePublicDisplayName,
  resolveInvariantPropertyCardMedia,
} from './public-booking-display.util';
import { buildDefaultDestinationSuggestions } from '../../core/utils/destination-suggestions.util';
import { BookingFilterBarComponent } from './components/booking-filter-bar/booking-filter-bar.component';
import { PopularDestinationsComponent } from './components/popular-destinations/popular-destinations.component';
import { FlashDealsBannerComponent } from './components/flash-deals-banner/flash-deals-banner.component';
import { TrustPillarsComponent } from './components/trust-pillars/trust-pillars.component';
import { CuratedBentoGridComponent } from './components/curated-bento-grid/curated-bento-grid.component';
import {
  ALL_PROPERTY_TYPES,
  BookingSortOption,
  DestinationSuggestionDto,
  LandmarkDto,
  NearbyLandmarkBadgeDto,
  PropertyType,
  PublicBookingSearchFilter,
  PublicPropertyDto,
  PublicRoomTypeAvailabilityDto,
  RentalType,
  SuggestedFilterChipDto,
  TouristZoneDto,
} from '../../core/models/public-booking.model';
import { PublicBookingService } from '../../core/services/public-booking.service';
import {
  EmptyStateComponent,
  PhotoGalleryModalComponent,
  RoomDetailModalComponent,
  VndCurrencyPipe,
  GalleryPhotoItem,
} from '../../shared';

const ENGLISH_PROPERTY_TYPES: Readonly<Record<string, string>> = {
  'Khách sạn & Lưu trú': 'Accommodation',
  'Khách sạn': 'Hotel',
  'Resort nghỉ dưỡng': 'Resort',
  'Biệt thự': 'Villa',
  'Căn hộ dịch vụ': 'Serviced apartment',
  'Khách sạn Boutique': 'Boutique hotel',
  'Nhà khách (B&B)': 'Bed and breakfast',
  'Nhà nghỉ': 'Motel',
};

interface TenantBrandFacet {
  tenantId: string;
  tenantBrandName: string;
  tenantSlug?: string;
  branchCount: number;
}

interface RawBookingLandmarkInput {
  landmarkId?: string;
  landmarkName?: string;
  name?: string;
  landmarkSlug?: string;
  slug?: string;
  category?: NearbyLandmarkBadgeDto['category'];
  distanceMeters?: number;
  distanceKm?: number;
}

interface RawBookingRoomTypeInput extends Partial<PublicRoomTypeAvailabilityDto> {
  id?: string;
}

interface RawBookingPropertyInput extends Omit<Partial<PublicPropertyDto>, 'propertyType' | 'nearbyLandmarks' | 'availableRoomTypes'> {
  propertyType?: PropertyType | number | string;
  nearbyLandmarks?: RawBookingLandmarkInput[];
  availableRoomTypes?: RawBookingRoomTypeInput[];
  bufferMinutes?: number;
}

@Component({
  selector: 'app-booking-page',
  standalone: true,
  imports: [
    GuestIconComponent,
    SavePropertyComponent,
    CommonModule,
    FormsModule,
    RouterLink,
    BookingFilterBarComponent,
    PopularDestinationsComponent,
    FlashDealsBannerComponent,
    TrustPillarsComponent,
    CuratedBentoGridComponent,
    EmptyStateComponent,
    PhotoGalleryModalComponent,
    RoomDetailModalComponent,
    VndCurrencyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './booking.page.css',
  template: `
    <div class="min-h-screen overflow-x-clip bg-[var(--surface-canvas)] pb-8 sm:pb-16 font-sans text-[var(--text-primary)]">
      <section class="relative z-20 bg-gradient-to-b from-[var(--surface-subtle)] to-[var(--surface-canvas)] dark:to-[var(--surface-canvas)]" [attr.aria-label]="i18n.pick('Tìm chỗ nghỉ', 'Find a stay')">
        <div class="stay-hero relative isolate text-white" role="group" [attr.aria-label]="i18n.pick('Chỗ nghỉ gợi ý', 'Suggested stays')">
          @if (activeHero(); as slide) {
            @if (slide.image) {
              <img
                sizes="100vw"
                [attr.srcset]="hotelImageSrcset(slide.image)"
                [src]="slide.image"
                alt=""
                width="1600"
                height="500"
                decoding="sync"
                fetchpriority="high"
                (error)="onHeroImageError(slide.image)"
                class="absolute inset-0 w-full h-full object-cover -z-20"
              />
            }
          }
          <div class="stay-scrim absolute inset-0 -z-10" aria-hidden="true"></div>
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <h1 class="stay-title font-display font-bold tracking-tight">{{ i18n.pick('Khám phá', 'Explore') }} <span class="block">{{ i18n.pick('Di Sản Việt Nam', 'Vietnamese heritage') }}</span></h1>
            @if (activeHero(); as slide) {
              @let heroProp = slide.property;
              <div class="stay-caption">
                <div class="stay-info min-w-0" aria-live="polite" aria-atomic="true">
                  <div class="flex items-center gap-3 min-w-0">
                    <a
                      [routerLink]="['/booking/properties', heroProp.slug]"
                      [queryParams]="detailQueryParams()"
                      class="stay-link min-h-11 inline-flex items-center gap-2 min-w-0 font-semibold"
                      [attr.aria-label]="i18n.pick('Xem phòng tại ', 'View rooms at ') + heroProp.name"
                    >
                      <span class="truncate">{{ heroProp.name }}</span>
                      <i class="pi pi-arrow-right shrink-0 text-sm" aria-hidden="true"></i>
                    </a>
                    <span class="hidden lg:inline text-sm shrink-0">{{ getCardTypeBadgeLabel(heroProp) }}</span>
                  </div>
                  <div class="stay-meta flex flex-wrap items-center gap-2.5 text-xs sm:text-sm tabular-nums">
                    <div data-testid="hero-showcase-province" class="flex items-center gap-1.5 min-w-0">
                      <app-guest-icon name="pin" [size]="16" />
                      <span class="truncate">{{ getDisplayProvinceName(heroProp) }}</span>
                    </div>
                    @if (heroProp.startingPriceForSelectedMode > 0) {
                      <span>{{ i18n.pick('Từ', 'From') }} <strong>{{ heroProp.startingPriceForSelectedMode | vndCurrency }}</strong> / {{ getPriceUnitShort(searchFilter().rentalType) }}</span>
                    } @else {
                      <span>{{ i18n.pick('Liên hệ báo giá', 'Contact for rates') }}</span>
                    }
                    @if (heroProp.reviewCount > 0 && heroProp.ratingAverage > 0) {
                      <span><i class="pi pi-star-fill text-xs text-amber-300" aria-hidden="true"></i>
                        {{ heroProp.ratingAverage | number:'1.1-1' }}/5 ({{ heroProp.reviewCount }} {{ i18n.pick('đánh giá', 'reviews') }})</span>
                    }
                  </div>
                </div>
                <div class="stay-actions">
                  @if (slide.image && isIllustration(slide.image)) {
                    <span class="text-xs">{{ i18n.pick('Ảnh minh họa', 'Illustration') }}</span>
                  }
                  @if (heroSlides().length > 1) {
                    <div class="stay-controls">
                      <button type="button" [attr.aria-label]="i18n.pick('Chỗ nghỉ trước', 'Previous stay')" (click)="moveHero(-1)">
                        <i class="pi pi-arrow-left" aria-hidden="true"></i>
                      </button>
                      <span class="hidden sm:inline tabular-nums text-sm font-semibold" aria-hidden="true">
                        {{ heroPosition() + 1 }} / {{ heroSlides().length }}
                      </span>
                      <button type="button" [attr.aria-label]="i18n.pick('Chỗ nghỉ tiếp theo', 'Next stay')" (click)="moveHero(1)">
                        <i class="pi pi-arrow-right" aria-hidden="true"></i>
                      </button>
                    </div>
                  }
                </div>
              </div>
            } @else if (isLoading()) {
              <p data-testid="hero-showcase-skeleton" role="status" aria-live="polite" class="text-sm font-medium">
                {{ i18n.pick('Đang tải dữ liệu chỗ nghỉ...', 'Loading stays...') }}
              </p>
            } @else {
              <p class="text-sm font-semibold">{{ i18n.pick('Hệ Thống Đặt Phòng Trực Tuyến', 'Online booking') }}</p>
              <a routerLink="/booking/destinations" class="stay-link inline-flex items-center gap-2 min-h-11 text-sm font-semibold">
                {{ i18n.pick('Khám phá điểm đến', 'Explore destinations') }} <i class="pi pi-arrow-right" aria-hidden="true"></i>
              </a>
            }
          </div>
        </div>

        <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-16">
          <!-- Keep a compact summary available after guests collapse the full form. -->
          @if (!mobileSearchExpanded()) {
            <div class="sm:hidden mb-1.5">
              <div
                data-testid="home-mobile-rental-mode-strip"
                class="grid grid-cols-3 gap-1.5 bg-[var(--surface-subtle)] p-1 rounded-xl border border-[var(--border-subtle)]"
                role="group"
                [attr.aria-label]="i18n.pick('Chọn hình thức lưu trú', 'Choose a stay type')"
              >
                @for (mode of rentalModeQuickOptions(); track mode.type) {
                  <button
                    type="button"
                    (click)="selectMobileRentalType(mode.type)"
                    [attr.aria-pressed]="searchFilter().rentalType === mode.type"
                    class="min-h-11 px-2 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap truncate"
                    [class]="searchFilter().rentalType === mode.type
                      ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] shadow-2xs'
                      : 'text-[var(--text-primary)] hover:bg-[var(--surface-card)]'"
                  >
                    {{ mode.label }}
                  </button>
                }
              </div>
              <p
                data-testid="home-mobile-mode-window-hint"
                class="md:hidden text-xs text-[var(--text-secondary)] mt-1.5 px-1"
              >
                {{ mobileRentalModeWindowHint() }}
              </p>
            </div>

            <div
              data-testid="home-mobile-search-launcher"
              class="sm:hidden bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] p-2.5 shadow-md flex items-center justify-between gap-3"
            >
              <div class="min-w-0 flex-1 space-y-0.5">
                <div class="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)] truncate">
                  <svg class="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span class="truncate">{{ mobileSearchDestinationSummary() }}</span>
                </div>
                <p class="text-xs text-[var(--text-secondary)] truncate tabular-nums">
                  {{ mobileSearchStaySummary() }}
                </p>
              </div>
              <button
                type="button"
                (click)="mobileSearchExpanded.set(true)"
                class="min-h-12 px-3.5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold shrink-0 cursor-pointer transition-colors shadow-2xs inline-flex items-center gap-1.5"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <span>{{ i18n.pick('Sửa tìm kiếm', 'Edit search') }}</span>
              </button>
            </div>
          }

          <!-- Component Thanh Tìm Kiếm (always visible on sm+; toggled on < sm) -->
          <div [class]="mobileSearchExpanded() ? 'block space-y-2' : 'hidden sm:block'">
            <app-booking-filter-bar
              [initialFilter]="searchFilter()"
              [suggestions]="destinationSuggestions()"
              [autoEmitOnToggle]="false"
              (draftFilterChange)="onFilterDraftChange($event)"
              (filterChange)="onFilterBarChange($event)"
            />
            @if (mobileSearchExpanded()) {
              <div class="sm:hidden flex justify-between items-center gap-2" data-testid="mobile-trust-micro-chips">
                <span class="text-xs text-[var(--text-secondary)]"><i class="pi pi-clock" aria-hidden="true"></i> {{ i18n.pick('Giữ phòng 15 phút', '15-minute hold') }}</span>
                <button
                  type="button"
                  data-testid="home-mobile-search-collapse"
                  (click)="mobileSearchExpanded.set(false)"
                  class="min-h-11 px-4 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <i class="pi pi-chevron-up text-xs" aria-hidden="true"></i>
                  <span>{{ i18n.pick('Thu gọn', 'Collapse') }}</span>
                </button>
              </div>
            }
          </div>

          <div class="flex items-center justify-between gap-3 mt-1 sm:mt-3" [attr.data-testid]="mobileSearchExpanded() ? 'mobile-quick-destination-tags' : null">
            <div class="flex items-center gap-x-5 sm:gap-x-6 text-xs sm:text-sm overflow-x-auto min-w-0 whitespace-nowrap [scrollbar-width:none]">
              <span class="hidden sm:inline font-semibold">{{ i18n.pick('Tìm nhanh', 'Quick search') }}</span>
              @for (place of quickDestinations; track place) {
                <button
                  type="button"
                  class="min-h-11 text-[var(--brand-primary)] hover:underline underline-offset-4 font-medium px-0.5"
                  (click)="onPopularDestinationClick(place)"
                >
                  {{ place }}
                </button>
              }
            </div>
            <a class="hidden md:inline-flex gap-2 items-center shrink-0 text-sm hover:underline min-h-11 text-[var(--text-secondary)]"
               routerLink="/booking/deals" [queryParams]="detailQueryParams()">
              <app-guest-icon name="offers" /> {{ i18n.pick('Xem ưu đãi', 'View offers') }}
              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      </section>

      <!-- 2. NỘI DUNG CHÍNH (STREAMLINED & CUSTOMER FOCUS) -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-5 space-y-6 md:space-y-12">

        <!-- SECTION 1: BỘ SƯU TẬP CƠ SỞ NGHỈ DƯỠNG NỔI BẬT (FOCUS CHÍNH CỦA KHÁCH HÀNG) -->
        <section id="featuredAccommodationsSection" class="scroll-mt-20" [attr.aria-label]="i18n.pick('Khách sạn và khu nghỉ dưỡng nổi bật', 'Featured hotels and resorts')">
          <div class="mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-x-3">
            <div class="min-w-0">
              <h2 class="text-xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight font-display text-balance">
                {{ i18n.pick('Chỗ nghỉ nổi bật', 'Featured stays') }}
              </h2>
            </div>

            @if (selectedPropertyType() !== 'ALL' || selectedTenantId() || searchFilter().propertyTypes.length > 0 || tenantBrandFacets().length > 0) {
              <div class="flex items-center flex-wrap gap-x-3">
                @if (selectedPropertyType() !== 'ALL' || selectedTenantId() || searchFilter().propertyTypes.length > 0) {
                  <button
                    type="button"
                    (click)="resetSidebarFilters()"
                    class="min-h-11 px-2 text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {{ i18n.pick('Đặt lại bộ lọc', 'Reset filters') }}
                  </button>
                }
                @if (tenantBrandFacets().length > 0) {
                  <a
                    routerLink="/booking/brands"
                    class="inline-flex min-h-11 text-xs font-semibold text-[var(--brand-primary)] hover:underline items-center gap-1 whitespace-nowrap"
                  >
                    <span class="hidden sm:inline">{{ i18n.pick('Khám phá thương hiệu', 'Explore brands') }}</span><span class="sm:hidden">{{ i18n.pick('Thương hiệu', 'Brands') }}</span>
                    <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                  </a>
                }
              </div>
            }
          </div>

          <!-- Compact Brand Chip Strip (Tất cả + <= 2 brands + +N link, or Tất cả + <= 3 brands = strictly <= 4 interactive pills) -->
          @if (visibleBrandFacets().length > 0 && (
                visibleBrandFacets().length > 1 || selectedTenantId() || searchFilter().tenantSlug ||
                visibleBrandFacets()[0].branchCount !== activeModePropertiesCount() || remainingBrandCount() > 0
              )) {
            <div class="relative mb-2.5 sm:mb-6 max-w-full">
              <div
                data-testid="home-brand-chip-strip"
                class="flex flex-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1 pr-10 sm:pr-0 sm:pb-0 sm:flex-wrap items-center gap-2 max-w-full min-w-0"
                role="group"
                [attr.aria-label]="i18n.pick('Lọc nhanh theo thương hiệu đối tác', 'Filter by brand')"
              >
                <button
                  type="button"
                  (click)="filterByTenantBrandInline(null)"
                  [attr.aria-pressed]="!selectedTenantId() && !searchFilter().tenantSlug"
                  class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer tabular-nums shrink-0 whitespace-nowrap"
                  [class]="!selectedTenantId() && !searchFilter().tenantSlug
                    ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)] shadow-2xs'
                    : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'"
                >
                  {{ i18n.pick('Tất cả', 'All') }} ({{ activeModePropertiesCount() }})
                </button>

                @for (brand of visibleBrandFacets(); track brand.tenantId) {
                  <button
                    type="button"
                    (click)="filterByTenantBrandInline(brand)"
                    [attr.aria-pressed]="isBrandFacetActive(brand)"
                    class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                    [class]="isBrandFacetActive(brand)
                      ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)] shadow-2xs'
                      : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'"
                  >
                    <span class="max-w-[180px] sm:max-w-none truncate">{{ brand.tenantBrandName }}</span>
                    <span
                      class="px-1.5 py-0.5 rounded-full text-xs font-bold tabular-nums shrink-0"
                      [class]="isBrandFacetActive(brand) ? 'bg-black/15 dark:bg-white/25 text-[var(--brand-primary-fg)]' : 'bg-[var(--surface-subtle)] text-[var(--text-primary)]'"
                    >
                      {{ brand.branchCount }}
                    </span>
                  </button>
                }

                @if (remainingBrandCount() > 0) {
                  <a
                    routerLink="/booking/brands"
                    data-testid="home-more-brands-pill"
                    class="min-h-11 px-3.5 py-2 rounded-full text-xs font-semibold border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)] text-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-all cursor-pointer inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap tabular-nums"
                  >
                    <span>+{{ remainingBrandCount() }} {{ i18n.pick('thương hiệu', remainingBrandCount() === 1 ? 'brand' : 'brands') }}</span>
                    <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                  </a>
                }
              </div>
              <div
                aria-hidden="true"
                data-testid="home-brand-strip-fade"
                class="w-10 bg-gradient-to-l from-[var(--surface-canvas)] to-transparent pointer-events-none sm:hidden absolute inset-y-0 right-0"
              ></div>
            </div>
          }

          <!-- Grid các thẻ khách sạn nổi bật -->
          @if (isLoading()) {
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              @for (item of compactHome() ? [1, 2] : [1, 2, 3, 4, 5, 6]; track item) {
                <div class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden shadow-xs animate-pulse motion-reduce:animate-none">
                  <div class="h-48 max-md:max-h-40 md:h-52 bg-[var(--surface-subtle)]"></div>
                  <div class="p-5 space-y-3">
                    <div class="h-4 bg-[var(--surface-subtle)] rounded w-1/3"></div>
                    <div class="h-6 bg-[var(--surface-subtle)] rounded w-3/4"></div>
                    <div class="h-4 bg-[var(--surface-subtle)] rounded w-1/2"></div>
                    <div class="pt-3 border-t border-[var(--border-subtle)] flex justify-between items-center">
                      <div class="h-5 bg-[var(--surface-subtle)] rounded w-1/3"></div>
                      <div class="h-8 bg-[var(--surface-subtle)] rounded w-1/4"></div>
                    </div>
                  </div>
                </div>
              }
            </div>
          } @else if (loadError()) {
            <div
              class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] shadow-2xs"
              data-testid="booking-load-error"
            >
              <app-empty-state
                icon="pi-exclamation-triangle"
                [title]="i18n.pick('Không thể tải danh sách cơ sở lưu trú', 'Unable to load properties')"
                [description]="i18n.pick('Hệ thống tạm thời gián đoạn hoặc thông tin tìm kiếm chưa hợp lệ. Vui lòng thử tải lại.', 'The service may be temporarily unavailable or the search details may be invalid. Please try again.')"
                [actionLabel]="i18n.pick('Thử lại', 'Try again')"
                actionIcon="pi pi-refresh"
                (actionClick)="retryProperties()"
              />
            </div>
          } @else if (displayedProperties().length > 0) {
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              @for (property of previewProperties(); track property.propertyId; let cardIndex = $index) {
                <article
                  class="min-w-0 bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden shadow-2xs hover:shadow-md hover:border-[var(--border-strong)] transition-all duration-200 flex flex-col group"
                >
                  <!-- Ảnh Thumbnail (<= 2 overlays: loại hình + sao + Xem ảnh) -->
                  <div class="relative h-48 max-md:max-h-40 md:h-52 w-full overflow-hidden bg-[var(--surface-subtle)]">
                    @if (getCardThumbnailUrl(property, cardIndex); as cardThumbUrl) {
                      <img
                        [src]="cardThumbUrl"
                        [alt]="property.name"
                        width="400"
                        height="208"
                        class="w-full h-full object-cover motion-safe:group-hover:scale-105 transition-transform duration-500 ease-out"
                        [attr.loading]="$index < 6 ? 'eager' : 'lazy'"
                        [attr.decoding]="$index < 6 ? 'sync' : 'async'"
                        (error)="onPropertyImageError($event, property)"
                      />
                      <div class="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none"></div>
                      @if (isCardIllustration(property, cardIndex)) {
                        <span class="absolute bottom-2 left-2 px-2 py-1 text-xs rounded-lg bg-black/70 text-white">{{ i18n.pick('Ảnh minh họa', 'Illustration') }}</span>
                      }
                    } @else {
                      <div
                        data-testid="property-monogram-placeholder"
                        class="w-full h-full flex flex-col items-center justify-center bg-[var(--surface-subtle)] px-4 text-center gap-2"
                      >
                        <span
                          data-testid="property-monogram-badge"
                          class="w-12 h-12 rounded-2xl bg-[var(--brand-primary-50)] border border-[var(--border-subtle)] text-[var(--brand-primary)] font-display text-base font-bold tracking-wider flex items-center justify-center"
                        >
                          {{ getPropertyMonogram(property.name) }}
                        </span>
                        <span class="text-xs font-medium text-[var(--text-secondary)]">
                          {{ i18n.pick('Chưa có ảnh thực tế từ cơ sở', 'No property photos yet') }}
                        </span>
                      </div>
                    }

                    <!-- Top Badge (Property Type + Star Rating) -->
                    <app-save-property class="absolute top-2 right-2 z-10" [property]="property" [mode]="searchFilter().rentalType" />
                    <div class="absolute top-3 left-3 max-w-[calc(100%-4.5rem)] flex items-center">
                      <span
                        class="px-2.5 py-1 rounded-full text-xs font-semibold shadow-2xs tabular-nums"
                        [class]="getPropertyTypeBadgeClass(property.propertyType)"
                      >
                        {{ getCardTypeBadgeLabel(property) }}
                      </span>
                    </div>

                    @if (getCardThumbnailUrl(property, cardIndex) && (property.hasRoomGallery || !isCardIllustration(property, cardIndex)) && (property.galleryUrls?.length || property.thumbnailUrl)) {
                      <button
                        type="button"
                        (click)="openPhotoGallery(property)"
                        [attr.aria-label]="i18n.pick('Xem ảnh ', 'View photos of ') + property.name"
                        class="min-h-11 absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900/90 backdrop-blur-xs text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                        [title]="i18n.pick('Xem toàn bộ album ảnh', 'View all photos')"
                      >
                        <i class="pi pi-images text-xs" aria-hidden="true"></i>
                        <span>{{ i18n.pick('Xem ảnh', 'View photos') }}</span>
                      </button>
                    }
                  </div>

                  <!-- Nội dung Thẻ Khách Sạn -->
                  <div class="p-3 sm:p-5 flex-1 flex flex-col justify-between space-y-2 sm:space-y-4">
                    <div class="space-y-1">
                      <div class="flex items-start justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0 text-xs font-semibold text-[var(--text-muted)]">
                          @if (property.provinceName || property.city || property.addressLine || property.address) {
                            <span data-testid="featured-card-province-badge" class="text-[var(--text-secondary)] truncate max-w-full">
                              {{ getDisplayProvinceName(property) }}
                            </span>
                          }
                        </div>
                        @if (property.reviewCount > 0 && property.ratingAverage > 0) {
                          <span class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] bg-[var(--surface-subtle)] px-2 py-0.5 rounded-md border border-[var(--border-subtle)] tabular-nums shrink-0">
                            <i class="pi pi-star-fill text-amber-500 text-xs" aria-hidden="true"></i>
                            <span>{{ property.ratingAverage | number:'1.1-1' }}</span>
                            <span class="text-xs text-[var(--text-muted)]">({{ property.reviewCount }})</span>
                          </span>
                        }
                      </div>

                      <h3 class="font-display text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] transition-colors break-words">
                        <a
                          [routerLink]="['/booking/properties', property.slug]"
                          [queryParams]="detailQueryParams()"
                          class="flex items-center min-h-11 leading-snug focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md"
                        >
                          {{ property.name }}
                        </a>
                      </h3>

                      <p class="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 line-clamp-1">
                        <app-guest-icon name="pin" [size]="16" class="text-[var(--text-muted)]" />
                        <span>{{ getPropertyAddress(property) }}</span>
                      </p>
                    </div>

                    <!-- Chân thẻ: Giá & Nút Đặt Phòng -->
                    <div class="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        @if (property.startingPriceForSelectedMode > 0) {
                          <span class="text-xs text-[var(--text-secondary)] block font-medium">{{ i18n.pick('Giá từ', 'From') }}</span>
                          <div class="flex flex-wrap items-baseline gap-1">
                            <span class="font-sans text-lg font-bold tracking-tight text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                              {{ property.startingPriceForSelectedMode | vndCurrency }}
                            </span>
                            <span class="text-xs text-[var(--text-muted)] whitespace-nowrap">
                              / {{ getPriceUnitShort(searchFilter().rentalType) }}
                            </span>
                          </div>
                        } @else {
                          <span class="text-xs text-[var(--text-muted)] italic">{{ i18n.pick('Liên hệ xem phòng', 'Contact for availability') }}</span>
                        }
                      </div>

                      <a
                        [routerLink]="['/booking/properties', property.slug]"
                        [queryParams]="detailQueryParams()"
                        class="min-h-11 px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors cursor-pointer shadow-2xs shrink-0 flex items-center gap-1"
                      >
                        <span>{{ i18n.pick('Xem phòng', 'View rooms') }}<span class="sr-only"> {{ i18n.pick('tại', 'at') }} {{ property.name }}</span></span>
                        <i class="pi pi-chevron-right text-xs" aria-hidden="true"></i>
                      </a>
                    </div>
                  </div>
                </article>
              }
            </div>

            <!-- Thanh điều hướng sang Explore -->
            <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs text-[var(--text-secondary)] font-medium tabular-nums">
                <span class="font-bold text-[var(--text-primary)]">{{ previewProperties().length }}</span>
                /
                <span class="font-bold text-[var(--text-primary)]">{{ filteredProperties().length }}</span>
                {{ i18n.pick('chỗ nghỉ', 'stays') }}
              </p>

              <div class="flex flex-wrap items-center gap-3">
                <a
                  routerLink="/booking/explore"
                  [queryParams]="detailQueryParams()"
                  class="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--brand-primary)] bg-[var(--surface-card)] text-[var(--brand-primary)] hover:bg-[var(--brand-primary-50)] text-xs font-bold transition-all cursor-pointer"
                >
                  <span>{{ i18n.pick('Xem tất cả trên bộ lọc & bản đồ', 'View all with filters and map') }}</span>
                  <app-guest-icon name="map" [size]="16" />
                </a>
              </div>
            </div>
          } @else {
            <div class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] shadow-2xs">
              <app-empty-state
                illustration="map"
                [title]="i18n.pick('Chưa tìm thấy chỗ nghỉ', 'No stays found')"
                [description]="i18n.pick('Chưa có cơ sở nào khớp với tiêu chí lọc hiện tại. Hãy thử thay đổi điểm đến hoặc đặt lại bộ lọc.', 'No stays match your filters. Change the destination or reset your filters.')"
                [actionLabel]="i18n.pick('Đặt lại bộ lọc tìm kiếm', 'Reset search filters')"
                actionIcon="pi pi-refresh"
                (actionClick)="resetSidebarFilters()"
              />
            </div>
          }
        </section>

        <app-flash-deals-banner (applyCode)="onApplyPromoCode($event)" />

        <div class="home-discovery">
          <details [open]="!compactHome()">
            <summary>
              <span>{{ i18n.pick('Tìm theo tỉnh, thành phố', 'Search by province or city') }}</span>
              <i class="pi pi-chevron-down" aria-hidden="true"></i>
            </summary>
            <app-popular-destinations (selectDestination)="onPopularDestinationClick($event)" />
          </details>
          <details [open]="!compactHome()">
            <summary>
              <span>{{ i18n.pick('Khám phá theo loại chỗ nghỉ', 'Explore by property type') }}</span>
              <i class="pi pi-chevron-down" aria-hidden="true"></i>
            </summary>
            <app-curated-bento-grid (selectCategory)="onSelectCuratedCategory($event)" />
          </details>
          <details [open]="!compactHome()">
            <summary>
              <span>{{ i18n.pick('Giữ phòng 15 phút, giá và chính sách hủy', '15-minute holds, rates and cancellation policies') }}</span>
              <i class="pi pi-chevron-down" aria-hidden="true"></i>
            </summary>
            <app-trust-pillars />
          </details>
        </div>
      </div>

      <!-- MODAL BỘ SƯU TẬP ẢNH CƠ SỞ -->
      <app-photo-gallery-modal
        [isOpen]="isGalleryOpen()"
        [title]="selectedGalleryTitle()"
        [photos]="selectedGalleryPhotos()"
        (close)="closePhotoGallery()"
      />

      <!-- MODAL CHI TIẾT HẠNG PHÒNG & CHÍNH SÁCH PHỤ THU -->
      <app-room-detail-modal
        [isOpen]="isRoomDetailOpen()"
        [roomType]="selectedRoomDetail()"
        [displayPrice]="selectedRoomDetail() ? getRoomDisplayPrice(selectedRoomDetail()!) : 0"
        [propertyName]="selectedRoomPropertyName()"
        (close)="closeRoomDetailModal()"
        (select)="onRoomSelectedFromModal($event)"
      />
    </div>
  `,
})
export class BookingPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  protected readonly hotelImageSrcset = hotelImageSrcset;
  protected readonly isIllustration = isSystemFallbackImageUrl;
  readonly stayTypes: readonly PropertyType[] = ALL_PROPERTY_TYPES;
  private readonly publicBookingService = inject(PublicBookingService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // --- SIGNALS TRẠNG THÁI TRANG ---
  readonly compactHome = toSignal(
    inject(BreakpointObserver).observe('(max-width: 767.98px)').pipe(map(state => state.matches)),
    { initialValue: false },
  );
  readonly previewProperties = computed(() =>
    this.compactHome() ? this.displayedProperties().slice(0, 2) : this.displayedProperties()
  );
  readonly mobileSearchExpanded = signal(true);
  readonly isLoading = signal<boolean>(false);
  readonly properties = signal<PublicPropertyDto[]>([]);
  readonly liveBrands = signal<TenantBrandFacet[]>([]);
  readonly liveZones = signal<TouristZoneDto[]>([]);
  readonly liveLandmarks = signal<LandmarkDto[]>([]);
  readonly destinationSuggestions = signal<DestinationSuggestionDto[]>([]);
  readonly selectedTenantId = signal<string | null>(null);
  readonly selectedPropertyType = signal<PropertyType | 'ALL'>('ALL');
  readonly maxDistanceMeters = signal<number | null>(null);
  readonly loadError = signal(false);
  readonly selectedPriceRangeKey = signal<string>('all');
  readonly minPrice = signal<number | null>(null);
  readonly maxPrice = signal<number | null>(null);
  readonly sortBy = signal<BookingSortOption>('recommended');
  readonly smartFilterChips = signal<SuggestedFilterChipDto[]>([]);

  // --- SIGNALS QUẢN LÝ MODAL ---
  readonly isGalleryOpen = signal<boolean>(false);
  readonly selectedGalleryTitle = signal<string>('');
  readonly selectedGalleryPhotos = signal<GalleryPhotoItem[]>([]);

  readonly isRoomDetailOpen = signal<boolean>(false);
  readonly selectedRoomDetail = signal<PublicRoomTypeAvailabilityDto | null>(null);
  readonly selectedRoomPropertyName = signal<string>('');
  readonly selectedRoomPropertyId = signal<string>('');
  private readonly destroyRef = inject(DestroyRef);
  private requestGeneration = 0;

  readonly searchFilter = signal<PublicBookingSearchFilter>({
    rentalType: 'Daily',
    destinationKeyword: '',
    provinceCode: null,
    touristZoneSlug: null,
    landmarkSlug: null,
    tenantSlug: null,
    propertyTypes: [],
    checkInDate: getTodayVnDateString(),
    checkOutDate: addDaysToDateString(getTodayVnDateString(), 1),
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

  readonly rentalModeQuickOptions = computed<ReadonlyArray<{ type: RentalType; label: string }>>(() => [
    { type: 'Daily', label: this.i18n.pick('Theo ngày', 'Daily') },
    { type: 'Hourly', label: this.i18n.pick('Theo giờ', 'Hourly') },
    { type: 'Overnight', label: this.i18n.pick('Qua đêm', 'Overnight') },
  ]);

  // --- COMPUTED SIGNALS ---
  readonly brokenCardImageKeys = signal<ReadonlySet<string>>(new Set());

  readonly getPropertyMonogram = getPropertyMonogram;

  getDisplayProvinceName(
    prop: Pick<
      PublicPropertyDto,
      'provinceName' | 'city' | 'wardName' | 'districtName' | 'address' | 'addressLine' | 'touristZoneName'
    >
  ): string {
    return formatPropertyLocationBadge(prop) || this.i18n.pick('Việt Nam', 'Vietnam');
  }

  readonly featuredProperty = computed<PublicPropertyDto | null>(() => {
    const props = this.filteredProperties();
    if (!props.length) return null;
    return (
      props.find((p) => Boolean(this.resolveCandidateCardMedia(p).imageUrl)) ??
      props.find((p) => Boolean(p.thumbnailUrl)) ??
      props[0]
    );
  });

  private getPropertyImageKey(prop: PublicPropertyDto): string {
    return (prop.propertyId || prop.id || prop.slug || prop.name || '').trim();
  }

  private resolveCandidateCardMedia(prop: PublicPropertyDto): InvariantPropertyCardMedia {
    if (this.brokenCardImageKeys().has(this.getPropertyImageKey(prop))) {
      return { imageUrl: '', isIllustration: false };
    }
    if (!prop.thumbnailUrl && !prop.imageUrl && !(prop.galleryUrls?.length)) {
      return { imageUrl: '', isIllustration: false };
    }
    return resolveInvariantPropertyCardMedia(prop);
  }

  readonly displayedCardMedia = computed<InvariantPropertyCardMedia[]>(() => {
    const props = this.displayedProperties();
    if (props.length === 0) return [];

    const usedImages = new Set<string>();
    const firstCardMedia = this.resolveCandidateCardMedia(props[0]);
    if (firstCardMedia.imageUrl) {
      usedImages.add(firstCardMedia.imageUrl);
    }

    const heroProp = this.featuredProperty();
    if (heroProp) {
      const heroImg = this.computeHeroShowcaseImage(heroProp, firstCardMedia.imageUrl);
      if (heroImg && isSystemFallbackImageUrl(heroImg)) {
        usedImages.add(heroImg);
      }
    }

    return props.map((prop, index) => {
      if (index === 0) {
        return firstCardMedia;
      }
      const media = this.resolveCandidateCardMedia(prop);
      if (!media.imageUrl) {
        return { imageUrl: '', isIllustration: false };
      }
      if (!prop.hasRoomGallery && usedImages.has(media.imageUrl)) {
        return { imageUrl: '', isIllustration: false };
      }
      usedImages.add(media.imageUrl);
      return media;
    });
  });

  readonly displayedCardThumbnails = computed<string[]>(() =>
    this.displayedCardMedia().map((m) => m.imageUrl)
  );

  getCardThumbnailUrl(prop: PublicPropertyDto, index: number): string {
    const list = this.displayedCardMedia();
    return index < list.length ? list[index].imageUrl : this.resolveCandidateCardMedia(prop).imageUrl;
  }

  isCardIllustration(prop: PublicPropertyDto, index: number): boolean {
    const list = this.displayedCardMedia();
    return index < list.length
      ? list[index].isIllustration
      : this.resolveCandidateCardMedia(prop).isIllustration;
  }

  getCardTypeBadgeLabel(prop: PublicPropertyDto): string {
    const typeLabel = this.getPropertyTypeLabel(prop.propertyTypeName || prop.propertyType);
    return prop.starRating && prop.starRating > 0
      ? `${typeLabel} · ${prop.starRating}★`
      : typeLabel;
  }

  heroShowcaseImageUrl(prop: PublicPropertyDto): string {
    const firstCard = this.displayedProperties()[0];
    const firstCardImage = firstCard
      ? this.resolveCandidateCardMedia(firstCard).imageUrl
      : this.resolveCandidateCardMedia(prop).imageUrl;
    return this.computeHeroShowcaseImage(prop, firstCardImage);
  }

  private galleryHeroImages(prop: PublicPropertyDto): string[] {
    // A seeded room cover can appear on several cards. Prefer a real upload or
    // the property's own landscape illustration for the full-width banner.
    const uploads = new Set<string>();
    const illustrations = new Set<string>();
    const landscape = getPropertyIllustration(prop.slug);
    if (landscape) illustrations.add(landscape);

    const location = this.buildLocationContext(prop);
    const add = (url?: string | null) => {
      if (!url || /placeholder|images\.unsplash\.com|^\/images\/.*banner/i.test(url.trim())) return;
      if (isSystemFallbackImageUrl(url)) {
        illustrations.add(toWebpLocalImageUrl(url));
      } else {
        const image = resolvePropertyThumbnail(prop.name, location, url, prop.propertyType);
        if (image) uploads.add(image);
      }
    };
    add(prop.thumbnailUrl);
    add(prop.imageUrl);
    prop.galleryUrls?.forEach(add);
    for (const room of prop.availableRoomTypes ?? []) {
      add(room.imageUrl);
      room.images?.forEach(add);
    }
    return uploads.size ? [...uploads] : [...illustrations];
  }

  private computeHeroShowcaseImage(prop: PublicPropertyDto, firstCardImage: string): string {
    if (prop.hasRoomGallery) {
      const photos = this.galleryHeroImages(prop);
      return photos.find(url => url !== firstCardImage) ?? photos[0] ?? '';
    }
    const locationContext = this.buildLocationContext(prop);
    const detPrimary = this.resolveCandidateCardMedia(prop).imageUrl;
    const isLiveCatalogProp = isLiveSeededCatalogPropertySlug(prop.slug);

    // 1. When Hero Showcase property is excluded from the 6-card grid (> 6 catalog items),
    // use its true canonical media directly (`An Lâm Retreats` -> `/images/riverside-garden-retreat.webp`)!
    if (detPrimary && detPrimary !== firstCardImage) {
      return detPrimary;
    }

    // 2. When <= 6 properties keep Card #0 in the grid (`detPrimary === firstCardImage`),
    // prefer a distinct verified gallery/room photo without borrowing live flagship system .webp assets
    for (const rawUrl of prop.galleryUrls ?? []) {
      const candidate = resolvePropertyThumbnail(prop.name, locationContext, rawUrl, prop.propertyType);
      if (
        candidate &&
        (!isLiveCatalogProp || !isSystemFallbackImageUrl(candidate)) &&
        candidate !== firstCardImage &&
        candidate !== detPrimary
      ) {
        return candidate;
      }
    }

    for (let i = 0; i < (prop.availableRoomTypes ?? []).length; i++) {
      const rt = prop.availableRoomTypes[i];
      const roomImgs = rt.images?.length ? rt.images : rt.imageUrl ? [rt.imageUrl] : [];
      for (const rawRoomImg of roomImgs) {
        const candidate = resolveRoomThumbnail(rt.name, i, rawRoomImg, prop.propertyType, prop.name, locationContext);
        if (
          candidate &&
          (!isLiveCatalogProp || !isSystemFallbackImageUrl(candidate)) &&
          candidate !== firstCardImage &&
          candidate !== detPrimary
        ) {
          return candidate;
        }
      }
    }

    if (isLiveCatalogProp) {
      return '';
    }

    if (detPrimary && isSystemFallbackImageUrl(detPrimary)) {
      const pool = getRegionalPropertyImagePool(prop);
      const distinctRegional = pool.find((asset) => asset !== firstCardImage);
      if (distinctRegional) {
        return distinctRegional;
      }
      return '';
    }

    return '';
  }

  readonly quickDestinations = ['Đà Nẵng', 'Đà Lạt', 'Hà Nội', 'Nha Trang', 'Phú Quốc', 'TP. Hồ Chí Minh'];
  readonly brokenHeroImages = signal<ReadonlySet<string>>(new Set());
  private readonly heroIndex = signal(0);

  // Keep slide order and the card grid stable, even when a photo fails to load.
  readonly heroSlides = computed(() => {
    const slides: { property: PublicPropertyDto; image: string; alternatives: string[] }[] = [];
    const first = this.featuredProperty();
    if (!first || this.isLoading()) return slides;

    const seen = new Set(this.displayedCardThumbnails());
    const append = (property: PublicPropertyDto) => {
      if (property.hasRoomGallery) {
        const photos = this.galleryHeroImages(property);
        const fresh = photos.filter(url => !seen.has(url));
        // Reusing the only cover is preferable to hiding the featured stay.
        const image = fresh[0] ?? (property === first ? photos[0] : '');
        if (!image && property !== first) return;
        const alternatives = [...fresh.slice(1), ...photos.filter(url => seen.has(url) && url !== image)];
        slides.push({ property, image: image ?? '', alternatives });
        if (image) seen.add(image);
        return;
      }

      const thumbnail = this.resolveCandidateCardMedia(property).imageUrl;
      const candidate = property === first
        ? this.heroShowcaseImageUrl(property)
        : thumbnail && !seen.has(thumbnail)
          ? thumbnail
          : this.computeHeroShowcaseImage(property, thumbnail);
      const image = seen.has(candidate) ? '' : candidate;
      if (image || property === first) {
        slides.push({ property, image, alternatives: [] });
        seen.add(image);
      }
    };
    append(first);
    for (const property of this.filteredProperties()) {
      if (property !== first) append(property);
      if (slides.length === 3) break;
    }
    return slides;
  });

  readonly heroPosition = computed(() => this.heroIndex() % (this.heroSlides().length || 1));
  readonly activeHero = computed(() => {
    const slide = this.heroSlides()[this.heroPosition()];
    const failed = this.brokenHeroImages();
    if (!slide || !failed.has(slide.image)) return slide;
    const image = slide.alternatives.find(url => !failed.has(url)) ?? '';
    return { ...slide, image };
  });

  moveHero(direction: 1 | -1): void {
    const count = this.heroSlides().length;
    if (count > 1) this.heroIndex.set((this.heroPosition() + direction + count) % count);
  }

  onHeroImageError(image: string): void {
    this.brokenHeroImages.update(images => new Set([...images, image]));
  }

  onPropertyImageError(_event: Event, prop: PublicPropertyDto): void {
    const key = this.getPropertyImageKey(prop);
    if (!key) return;
    const prev = this.brokenCardImageKeys();
    if (!prev.has(key)) {
      this.brokenCardImageKeys.set(new Set([...prev, key]));
    }
  }

  private buildLocationContext(prop: PublicPropertyDto): string {
    return `${prop.addressLine || prop.address || ''} ${prop.provinceName || prop.city || ''} ${prop.touristZoneName || ''}`.trim();
  }

  selectMobileRentalType(type: RentalType): void {
    const current = this.searchFilter();
    if (current.rentalType === type) return;
    let nextCheckInDate = current.checkInDate;
    let nextCheckOutDate =
      type === 'Hourly'
        ? current.checkInDate
        : type === 'Overnight' || current.checkOutDate <= current.checkInDate
          ? addDaysToDateString(current.checkInDate, 1)
          : current.checkOutDate;
    let nextCheckInTime =
      type === 'Overnight'
        ? '21:00'
        : current.rentalType === 'Overnight' && current.checkInTime === '21:00'
          ? '14:00'
          : current.checkInTime;

    if (type === 'Hourly') {
      const todayVn = formatVnIsoDate();
      if (nextCheckInDate <= todayVn) {
        const nextSlot = resolveNextValidHourlySlot();
        nextCheckInDate = nextSlot.checkInDate;
        nextCheckOutDate = nextSlot.checkInDate;
        nextCheckInTime = nextSlot.checkInTime;
      }
    }

    this.onFilterDraftChange({
      ...current,
      rentalType: type,
      checkInDate: nextCheckInDate,
      checkOutDate: nextCheckOutDate,
      checkInTime: nextCheckInTime,
    });
  }

  readonly mobileRentalModeWindowHint = computed<string>(() => {
    const mode = this.searchFilter().rentalType;
    if (mode === 'Hourly') {
      return this.i18n.pick('Chọn giờ nhận linh hoạt · Nghỉ ngắn trong ngày theo số giờ', 'Choose a check-in time for a short stay by the hour');
    }
    if (mode === 'Overnight') {
      return this.i18n.pick('Nhận phòng từ 21:00 tối · Trả phòng trước 10:00 sáng hôm sau', 'Check in from 21:00 · Check out before 10:00 the next morning');
    }
    return this.i18n.pick('Nhận phòng từ 14:00 · Trả phòng trước 12:00 trưa hôm sau', 'Check in from 14:00 · Check out before noon the next day');
  });

  readonly mobileSearchDestinationSummary = computed<string>(() => {
    const keyword = this.searchFilter().destinationKeyword.trim();
    return keyword || this.i18n.pick('Tất cả điểm đến', 'All destinations');
  });

  readonly mobileSearchStaySummary = computed<string>(() => {
    const f = this.searchFilter();
    const guests = `${f.guests} ${this.i18n.pick('khách', f.guests === 1 ? 'guest' : 'guests')}`;
    if (f.rentalType === 'Hourly') {
      return `${f.durationHours} ${this.i18n.pick('giờ', 'hr')} (${f.checkInTime}) · ${guests}`;
    }
    if (f.rentalType === 'Overnight') {
      return `${this.formatShortDayMonth(f.checkInDate)} · ${guests}`;
    }
    const startMs = Date.parse(`${f.checkInDate}T00:00:00Z`);
    const endMs = Date.parse(`${f.checkOutDate}T00:00:00Z`);
    const nights =
      Number.isFinite(startMs) && Number.isFinite(endMs)
        ? Math.max(1, Math.round((endMs - startMs) / 86400000))
        : 1;
    return `${this.formatShortDayMonth(f.checkInDate)} - ${this.formatShortDayMonth(f.checkOutDate)} · ${nights} ${this.i18n.pick('đêm', nights === 1 ? 'night' : 'nights')} · ${guests}`;
  });

  readonly currentRentalModeLabel = computed<string>(() => {
    const mode = this.searchFilter().rentalType;
    if (mode === 'Hourly') return `${this.i18n.pick('Theo giờ', 'Hourly')} (${this.searchFilter().durationHours} ${this.i18n.pick('giờ', 'hr')})`;
    if (mode === 'Overnight') return this.i18n.pick('Qua đêm', 'Overnight');
    return this.i18n.pick('Theo ngày/đêm', 'Daily');
  });

  readonly activeModePropertiesCount = computed<number>(() => {
    const mode = this.searchFilter().rentalType;
    return this.properties().filter(p => p.allowedRentalTypes.includes(mode)).length;
  });

  /** Tổng hợp danh sách Chuỗi thương hiệu (Parent Tenant) từ kết quả thực tế theo chế độ thuê */
  readonly tenantBrandFacets = computed<TenantBrandFacet[]>(() => {
    const mode = this.searchFilter().rentalType;
    const slugByTenantId = new Map(
      this.liveBrands()
        .filter(b => !!b.tenantSlug)
        .map(b => [b.tenantId, b.tenantSlug!])
    );
    const map = new Map<string, TenantBrandFacet>();
    for (const prop of this.properties()) {
      if (!prop.allowedRentalTypes.includes(mode)) continue;
      if (!prop.tenantId || !prop.tenantBrandName) continue;
      const existing = map.get(prop.tenantId);
      if (existing) {
        existing.branchCount += 1;
        if (!existing.tenantSlug && prop.tenantSlug) {
          existing.tenantSlug = prop.tenantSlug;
        }
      } else {
        map.set(prop.tenantId, {
          tenantId: prop.tenantId,
          tenantBrandName: prop.tenantBrandName,
          tenantSlug: prop.tenantSlug || slugByTenantId.get(prop.tenantId),
          branchCount: 1,
        });
      }
    }
    return Array.from(map.values());
  });

  private readonly effectiveTotalBrandCount = computed<number>(() => {
    const all = this.tenantBrandFacets();
    if (all.length === 0) return 0;
    const facetBranchSum = all.reduce((sum, b) => sum + b.branchCount, 0);
    const unaccountedProps = Math.max(0, this.activeModePropertiesCount() - facetBranchSum);
    if (unaccountedProps > 0) {
      return Math.max(
        all.length,
        this.liveBrands().length > all.length ? this.liveBrands().length : all.length + unaccountedProps
      );
    }
    return all.length;
  });

  /**
   * Capped brand pills on Home to strictly obey the <= 4 interactive pill budget:
   * - When total brands <= 3: render Tất cả + all brands (<= 4 pills total, no +N pill).
   * - When total brands > 3: render Tất cả + 2 top brands + +(total - 2) thương hiệu -> (4 pills total).
   */
  readonly visibleBrandFacets = computed<TenantBrandFacet[]>(() => {
    const all = this.tenantBrandFacets();
    const total = this.effectiveTotalBrandCount();
    if (total <= 3) {
      return all;
    }
    const limit = 2;
    const sorted = [...all].sort((a, b) => b.branchCount - a.branchCount);
    const top = sorted.slice(0, limit);
    const active = all.find((b) => this.isBrandFacetActive(b));
    if (active && !top.some((b) => b.tenantId === active.tenantId)) {
      return [...sorted.slice(0, limit - 1), active];
    }
    return top;
  });

  /** Remaining brands omitted when Home caps visibleBrandFacets to top 2 (when total > 3). */
  readonly remainingBrandCount = computed<number>(() => {
    const visible = this.visibleBrandFacets();
    const total = this.effectiveTotalBrandCount();
    if (visible.length === 0 || total <= 3) return 0;
    return Math.max(0, total - visible.length);
  });

  /** Lọc và sắp xếp danh sách cơ sở theo thời gian thực bằng Signals */
  readonly filteredProperties = computed<PublicPropertyDto[]>(() => {
    const filter = this.searchFilter();
    const tenantId = this.selectedTenantId();
    const activeTabType = this.selectedPropertyType();
    const maxDist = this.maxDistanceMeters();
    const minP = this.minPrice();
    const maxP = this.maxPrice();
    const sort = this.sortBy();

    const activeTypes: readonly PropertyType[] =
      filter.propertyTypes.length > 0
        ? filter.propertyTypes
        : activeTabType !== 'ALL'
          ? (activeTabType === 'Hostel' ? ['Hostel', 'BedAndBreakfast'] : [activeTabType])
          : [];

    const list = this.properties().filter((prop) => {
      // 1. Cơ sở phải hỗ trợ chế độ thuê đang chọn (Hourly / Overnight / Daily)
      if (!prop.allowedRentalTypes.includes(filter.rentalType)) {
        return false;
      }
      // 2. Lọc theo loại hình (Hotel, Resort, Homestay, Villa, Apartment, Motel, Guesthouse, Hostel, BedAndBreakfast)
      if (activeTypes.length > 0 && !activeTypes.includes(prop.propertyType)) {
        return false;
      }
      // 3. Lọc theo Chuỗi thương hiệu (Tenant chính)
      if (tenantId && prop.tenantId !== tenantId) {
        return false;
      }
      if (!tenantId && filter.tenantSlug && prop.tenantSlug !== filter.tenantSlug) {
        return false;
      }
      // 4. Lọc theo khoảng cách tới địa danh gần nhất hoặc toạ độ GPS
      if (maxDist !== null && !prop.isExpandedNearbySuggestion) {
        if (prop.distanceMeters !== undefined && prop.distanceMeters !== null) {
          if (prop.distanceMeters > maxDist) return false;
        } else if (prop.nearbyLandmarks.length > 0) {
          const minLandmarkDist = Math.min(
            ...prop.nearbyLandmarks.map((l) => l.distanceMeters)
          );
          if (minLandmarkDist > maxDist) return false;
        } else return false;
      }
      // 5. Lọc theo ngân sách
      const price = prop.startingPriceForSelectedMode;
      if ((minP !== null || maxP !== null) && !(price > 0)) return false;
      if (minP !== null && price < minP) return false;
      if (maxP !== null && price > maxP) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      // Direct matches come before expanded suggestions
      if (a.isExpandedNearbySuggestion !== b.isExpandedNearbySuggestion) {
        return a.isExpandedNearbySuggestion ? 1 : -1;
      }
      if (sort === 'price_asc') {
        if (!(a.startingPriceForSelectedMode > 0)) return b.startingPriceForSelectedMode > 0 ? 1 : 0;
        if (!(b.startingPriceForSelectedMode > 0)) return -1;
        return a.startingPriceForSelectedMode - b.startingPriceForSelectedMode;
      }
      if (sort === 'price_desc') {
        if (!(a.startingPriceForSelectedMode > 0)) return b.startingPriceForSelectedMode > 0 ? 1 : 0;
        if (!(b.startingPriceForSelectedMode > 0)) return -1;
        return b.startingPriceForSelectedMode - a.startingPriceForSelectedMode;
      }
      if (sort === 'rating_desc') {
        return b.ratingAverage - a.ratingAverage;
      }
      if (sort === 'distance_asc') {
        const distA = a.distanceMeters ?? a.nearbyLandmarks[0]?.distanceMeters ?? 999999;
        const distB = b.distanceMeters ?? b.nearbyLandmarks[0]?.distanceMeters ?? 999999;
        return distA - distB;
      }
      return 0;
    });
  });

  /**
   * Danh sách nổi bật giới hạn tối đa 6 cơ sở trên trang Home:
   * - Khi danh mục > 6 cơ sở, loại trừ `featuredProperty()` (đã hiển thị ở Hero Showcase) để không lặp thẻ & ảnh.
   * - Khi `sortBy() === 'recommended'`, ưu tiên phân vùng ổn định (stable partition) các cơ sở có ảnh thực tế /
   *   ảnh đại diện hợp lệ lên trước các cơ sở chỉ có monogram để bộ sưu tập 6 thẻ nổi bật hiển thị trọn vẹn ảnh thật.
   */
  readonly displayedProperties = computed<PublicPropertyDto[]>(() => {
    const all = this.filteredProperties();
    const hero = all.length > 6 ? this.featuredProperty() : null;
    const heroKey = (hero?.slug || hero?.propertyId || hero?.id || '').trim();
    const candidates =
      all.length > 6 && heroKey
        ? all.filter((p) => (p.slug || p.propertyId || p.id || '').trim() !== heroKey)
        : all;

    if (this.sortBy() !== 'recommended') {
      return candidates.slice(0, 6);
    }

    const photographed: PublicPropertyDto[] = [];
    const monogramOnly: PublicPropertyDto[] = [];
    for (const prop of candidates) {
      if (this.resolveCandidateCardMedia(prop).imageUrl) {
        photographed.push(prop);
      } else {
        monogramOnly.push(prop);
      }
    }
    return [...photographed, ...monogramOnly].slice(0, 6);
  });

  ngOnInit(): void {
    this.seedDefaultDestinationSuggestions();
    this.loadLiveDestinationCatalog();
    (this.route.queryParams ?? of(this.route.snapshot.queryParams ?? {})).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      try {
        const nonNegative = (value: unknown): number | null => {
          if (value == null || value === '') return null;
          const parsed = Number(value);
          return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
        };
        this.selectedTenantId.set(typeof params['selectedTenantId'] === 'string' && params['selectedTenantId'] ? params['selectedTenantId'] : null);
        this.maxDistanceMeters.set(nonNegative(params['maxDistanceMeters']));
        this.minPrice.set(nonNegative(params['minPrice']));
        this.maxPrice.set(nonNegative(params['maxPrice']));
        if (this.minPrice() !== null && this.maxPrice() !== null && this.minPrice()! > this.maxPrice()!) {
          this.minPrice.set(null);
          this.maxPrice.set(null);
        }
        this.selectedPriceRangeKey.set(this.resolvePriceRangeKey(this.minPrice(), this.maxPrice()));
        const sort = params['sortBy'];
        this.sortBy.set(['recommended', 'price_asc', 'price_desc', 'rating_desc', 'distance_asc'].includes(sort) ? sort : 'recommended');
        const parsedTypes = Array.from(
          new Set(
            String(params['propertyTypes'] ?? '')
              .split(',')
              .map(t => t.trim())
              .map(t => (t === 'Guesthouse' ? 'Motel' : t))
              .filter((type): type is PropertyType => ALL_PROPERTY_TYPES.includes(type as PropertyType))
          )
        );
        const tenantSlugParam = typeof params['tenantSlug'] === 'string' && params['tenantSlug'] ? params['tenantSlug'] : null;

        const stay = readPublicStay(params);
        if (stay.rentalType === 'Hourly' && isElapsedHourlySlot(stay.checkInDate, stay.checkInTime)) {
          const nextSlot = resolveNextValidHourlySlot();
          stay.checkInDate = nextSlot.checkInDate;
          stay.checkOutDate = nextSlot.checkInDate;
          stay.checkInTime = nextSlot.checkInTime;
        }

        this.searchFilter.update(filter => ({ ...filter, ...stay, destinationKeyword: String(params['destinationKeyword'] ?? ''),
          maxDistanceMeters: this.maxDistanceMeters(), minPrice: this.minPrice(), maxPrice: this.maxPrice(), sortBy: this.sortBy(),
          touristZoneSlug: params['touristZoneSlug'] || null, landmarkSlug: params['landmarkSlug'] || null,
          provinceCode: params['provinceCode'] || null,
          tenantSlug: tenantSlugParam,
          propertyTypes: parsedTypes,
          userLatitude: params['userLatitude'] != null && Number.isFinite(Number(params['userLatitude'])) ? Number(params['userLatitude']) : null,
          userLongitude: params['userLongitude'] != null && Number.isFinite(Number(params['userLongitude'])) ? Number(params['userLongitude']) : null }));

        if (parsedTypes.length === 1) {
          const single = parsedTypes[0];
          this.selectedPropertyType.set(single === 'Guesthouse' ? 'Motel' : single === 'BedAndBreakfast' ? 'Hostel' : single);
        } else {
          this.selectedPropertyType.set('ALL');
        }
        this.loadPublicProperties();
      } catch {
        ++this.requestGeneration;
        this.isLoading.set(false);
        this.loadError.set(true);
        this.properties.set([]);
        this.smartFilterChips.set([]);
      }
    });
  }

  onFilterDraftChange(updatedFilter: PublicBookingSearchFilter): void {
    let normalizedDraft = updatedFilter;
    if (
      updatedFilter.rentalType === 'Hourly' &&
      isElapsedHourlySlot(updatedFilter.checkInDate, updatedFilter.checkInTime)
    ) {
      const nextSlot = resolveNextValidHourlySlot();
      normalizedDraft = {
        ...updatedFilter,
        checkInDate: nextSlot.checkInDate,
        checkOutDate: nextSlot.checkInDate,
        checkInTime: nextSlot.checkInTime,
      };
    }
    this.searchFilter.set({
      ...normalizedDraft,
      maxDistanceMeters: this.maxDistanceMeters(),
      minPrice: this.minPrice(),
      maxPrice: this.maxPrice(),
      sortBy: this.sortBy(),
    });
    if (updatedFilter.propertyTypes.length === 1) {
      const single = updatedFilter.propertyTypes[0];
      this.selectedPropertyType.set(
        single === 'Guesthouse' ? 'Motel' : single === 'BedAndBreakfast' ? 'Hostel' : single
      );
    } else {
      this.selectedPropertyType.set('ALL');
    }
    this.loadPublicProperties();
  }

  onFilterBarChange(updatedFilter: PublicBookingSearchFilter): void {
    const hasCoords = updatedFilter.userLatitude != null && updatedFilter.userLongitude != null;
    const nextSort: BookingSortOption = hasCoords
      ? (updatedFilter.sortBy === 'recommended' ? 'distance_asc' : updatedFilter.sortBy)
      : (this.sortBy() === 'distance_asc' ? 'recommended' : this.sortBy());

    this.sortBy.set(nextSort);
    this.searchFilter.set({
      ...updatedFilter,
      maxDistanceMeters: this.maxDistanceMeters(),
      minPrice: this.minPrice(),
      maxPrice: this.maxPrice(),
      sortBy: nextSort,
    });
    if (!this.route.queryParams) this.loadPublicProperties();

    // When user performs search on the Home page, navigate to dedicated explore search page
    const isHomePage = typeof this.router.url === 'string' && this.router.url.split('?')[0] === '/booking';
    const targetCommands = isHomePage ? ['/booking/explore'] : [];

    this.router.navigate(targetCommands, {
      relativeTo: targetCommands.length === 0 ? this.route : undefined,
      queryParams: {
        ...this.searchFilter(),
        selectedTenantId: this.selectedTenantId(),
        propertyTypes: this.searchFilter().propertyTypes.join(','),
      },
    });
  }

  detailQueryParams(): Record<string, string | number | null> {
    const filter = this.searchFilter();
    return {
      ...filter,
      propertyTypes: filter.propertyTypes.join(','),
      selectedTenantId: this.selectedTenantId(),
      maxDistanceMeters: this.maxDistanceMeters(),
      minPrice: this.minPrice(),
      maxPrice: this.maxPrice(),
      sortBy: this.sortBy(),
    };
  }

  onPopularDestinationClick(destinationKeyword: string): void {
    this.maxDistanceMeters.set(null);
    this.searchFilter.update((prev) => ({
      ...prev,
      destinationKeyword,
      provinceCode: null,
      touristZoneSlug: null,
      landmarkSlug: null,
      gpsAccuracyMeters: null,
      page: 1,
      userLatitude: null,
      userLongitude: null,
    }));
    this.onFilterBarChange(this.searchFilter());
  }

  selectTenantBrand(tenantId: string | null): void {
    this.selectedTenantId.set(tenantId);
    this.onFilterBarChange(this.searchFilter());
  }

  setMaxDistance(meters: number | null): void {
    this.maxDistanceMeters.set(meters);
    this.onFilterBarChange(this.searchFilter());
  }

  applyPriceRange(key: string, min: number | null, max: number | null): void {
    this.selectedPriceRangeKey.set(key);
    this.minPrice.set(min);
    this.maxPrice.set(max);
    this.onFilterBarChange(this.searchFilter());
  }

  onSortChange(sort: BookingSortOption): void {
    this.sortBy.set(sort);
    this.onFilterBarChange(this.searchFilter());
  }

  filterByTenantBrandInline(brand: TenantBrandFacet | null): void {
    if (!brand) {
      this.selectedTenantId.set(null);
      this.searchFilter.update(prev => ({ ...prev, tenantSlug: null, page: 1 }));
      return;
    }
    const isAlreadyActive = this.isBrandFacetActive(brand);
    if (isAlreadyActive) {
      this.selectedTenantId.set(null);
      this.searchFilter.update(prev => ({ ...prev, tenantSlug: null, page: 1 }));
    } else {
      this.selectedTenantId.set(brand.tenantId);
      this.searchFilter.update(prev => ({ ...prev, tenantSlug: brand.tenantSlug || null, page: 1 }));
    }
  }

  isBrandFacetActive(brand: TenantBrandFacet): boolean {
    return (
      this.selectedTenantId() === brand.tenantId ||
      (!!brand.tenantSlug && this.searchFilter().tenantSlug === brand.tenantSlug)
    );
  }

  resetSidebarFilters(): void {
    this.selectedTenantId.set(null);
    this.selectedPropertyType.set('ALL');
    this.maxDistanceMeters.set(null);
    this.selectedPriceRangeKey.set('all');
    this.minPrice.set(null);
    this.maxPrice.set(null);
    this.sortBy.set('recommended');
    this.searchFilter.update(prev => ({
      ...prev,
      destinationKeyword: '',
      provinceCode: null,
      touristZoneSlug: null,
      landmarkSlug: null,
      propertyTypes: [],
      tenantSlug: null,
      maxDistanceMeters: null,
      minPrice: null,
      maxPrice: null,
      sortBy: 'recommended',
      page: 1,
    }));
    this.loadPublicProperties();
  }

  // --- SMART AI FILTER CHIPS ---
  onSmartChipClick(chip: SuggestedFilterChipDto): void {
    if (chip.filterKey === 'maxDistanceMeters') {
      const current = this.maxDistanceMeters();
      this.maxDistanceMeters.set(current === chip.filterValue ? null : chip.filterValue);
    } else if (chip.filterKey === 'destinationKeyword') {
      this.searchFilter.update((f) => ({
        ...f,
        destinationKeyword: f.destinationKeyword === chip.filterValue ? '' : chip.filterValue,
      }));
    } else if (chip.filterKey === 'maxPrice') {
      const current = this.maxPrice();
      this.maxPrice.set(current === chip.filterValue ? null : chip.filterValue);
    } else if (chip.filterKey === 'rentalType') {
      this.searchFilter.update((f) => {
        if (chip.filterValue === 'Hourly' && f.checkInDate <= formatVnIsoDate()) {
          const nextSlot = resolveNextValidHourlySlot();
          return {
            ...f,
            rentalType: chip.filterValue,
            checkInDate: nextSlot.checkInDate,
            checkOutDate: nextSlot.checkInDate,
            checkInTime: nextSlot.checkInTime,
          };
        }
        return {
          ...f,
          rentalType: chip.filterValue,
        };
      });
    }
    this.onFilterBarChange(this.searchFilter());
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

  private generateDynamicChips(props: PublicPropertyDto[]): void {
    const chips: SuggestedFilterChipDto[] = [];
    const keyword = this.searchFilter().destinationKeyword;

    if (keyword) {
      chips.push({
        id: 'chip-near-1km',
        label: `${this.i18n.pick('Gần', 'Near')} ${keyword} (< 1km)`,
        category: 'nearby',
        filterKey: 'maxDistanceMeters',
        filterValue: 1000,
      });
      chips.push({
        id: 'chip-near-3km',
        label: `${this.i18n.pick('Bán kính', 'Around')} ${keyword} (< 3km)`,
        category: 'nearby',
        filterKey: 'maxDistanceMeters',
        filterValue: 3000,
      });
    }

    // Nearby landmarks appearing in results
    const landmarkCounts = new Map<string, number>();
    for (const p of props) {
      for (const lm of p.nearbyLandmarks) {
        landmarkCounts.set(lm.landmarkName, (landmarkCounts.get(lm.landmarkName) ?? 0) + 1);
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

    // Price chips
    const validPrices = props
      .map((p) => p.startingPriceForSelectedMode)
      .filter((p) => p > 0);

    if (validPrices.length > 0) {
      if (this.searchFilter().rentalType === 'Hourly') {
        chips.push({
          id: 'chip-price-hourly-120k',
          label: this.i18n.pick('Dưới 120k / 2h', 'Under 120k / 2h'),
          category: 'price',
          filterKey: 'maxPrice',
          filterValue: 120000,
        });
      } else {
        chips.push({
          id: 'chip-price-350k',
          label: this.i18n.pick('Dưới 350k / đêm', 'Under 350k / night'),
          category: 'price',
          filterKey: 'maxPrice',
          filterValue: 350000,
        });
        chips.push({
          id: 'chip-price-600k',
          label: this.i18n.pick('Dưới 600k / đêm', 'Under 600k / night'),
          category: 'price',
          filterKey: 'maxPrice',
          filterValue: 600000,
        });
      }
    }

    // Rental type chips
    if (this.searchFilter().rentalType !== 'Hourly' && props.some((p) => p.allowedRentalTypes.includes('Hourly'))) {
      chips.push({
        id: 'chip-mode-hourly',
        label: this.i18n.pick('Có cho thuê theo giờ', 'Hourly stays available'),
        category: 'rentalType',
        filterKey: 'rentalType',
        filterValue: 'Hourly',
      });
    }
    if (this.searchFilter().rentalType !== 'Overnight' && props.some((p) => p.allowedRentalTypes.includes('Overnight'))) {
      chips.push({
        id: 'chip-mode-overnight',
        label: this.i18n.pick('Thuê qua đêm', 'Overnight stays'),
        category: 'rentalType',
        filterKey: 'rentalType',
        filterValue: 'Overnight',
      });
    }

    this.smartFilterChips.set(chips);
  }

  // --- HIỂN THỊ GIÁ LINH HOẠT THEO CHẾ ĐỘ THUÊ ---
  getRoomDisplayPrice(roomType: PublicRoomTypeAvailabilityDto): number {
    const mode = this.searchFilter().rentalType;
    if (mode === 'Hourly') {
      if (roomType.calculatedQuoteTotal > 0) return roomType.calculatedQuoteTotal;
      const baseHours = roomType.hourlyBaseHours;
      const basePrice = roomType.hourlyBasePrice;
      if (!baseHours || !basePrice) return 0;
      const extraHours = Math.max(0, this.searchFilter().durationHours - baseHours);
      if (extraHours > 0 && roomType.hourlyExtraHourPrice == null) return 0;
      const extraPrice = extraHours * (roomType.hourlyExtraHourPrice ?? 0);
      return basePrice + extraPrice;
    }
    if (mode === 'Overnight') {
      return roomType.overnightPrice ?? roomType.calculatedQuoteTotal;
    }
    return roomType.dailyPrice ?? roomType.calculatedQuoteTotal;
  }

  getRoomPriceUnitLabel(roomType: PublicRoomTypeAvailabilityDto): string {
    const mode = this.searchFilter().rentalType;
    if (mode === 'Hourly') {
      if (this.i18n.isEnglish()) return `Estimated rate for ${this.searchFilter().durationHours} hr, confirmed at booking`;
      return `Giá tham khảo ${this.searchFilter().durationHours} giờ; xác nhận khi đặt`;
    }
    if (mode === 'Overnight') {
      return this.i18n.pick('Giá qua đêm; giờ nhận/trả theo cơ sở', 'Overnight rate, check-in and check-out times vary by property');
    }
    return this.i18n.pick('Giá mỗi đêm; tổng thanh toán xác nhận khi đặt', 'Nightly rate, total confirmed at booking');
  }

  getPropertyAddress(property: PublicPropertyDto): string {
    return (
      formatDedupedAddress([property.addressLine || property.address, property.wardName, property.provinceName || property.city]) ||
      this.i18n.pick('Chưa công bố địa chỉ', 'Address unavailable')
    );
  }

  getRoomMetadata(room: PublicRoomTypeAvailabilityDto): string {
    return [room.bedConfiguration, room.areaSqm ? `${room.areaSqm} m²` : '',
      room.maxGuests > 0 ? this.i18n.pick(`Tối đa ${room.maxGuests} khách`, `Up to ${room.maxGuests} ${room.maxGuests === 1 ? 'guest' : 'guests'}`) : ''].filter(Boolean).join(' • ') || this.i18n.pick('Chưa công bố thông tin phòng', 'Room details unavailable');
  }

  // --- ACTIONS: XEM CHI TIẾT & GIỮ PHÒNG (GUEST HOLD) ---
  createHoldAndProceed(
    property: PublicPropertyDto,
    roomType: PublicRoomTypeAvailabilityDto
  ): void {
    const f = this.searchFilter();
    this.router.navigate(['/booking/hold'], {
      queryParams: {
        propertySlug: property.slug,
        propertyId: property.propertyId,
        roomTypeId: roomType.roomTypeId,
        rentalType: f.rentalType,
        checkInDate: f.checkInDate,
        checkOutDate: f.checkOutDate,
        checkInTime: f.checkInTime,
        durationHours: f.durationHours,
        guests: f.guests,
      },
    });
  }

  openPhotoGallery(property: PublicPropertyDto): void {
    if (!property.galleryUrls?.length && !property.thumbnailUrl) return;
    const categoryLabel = this.getPropertyTypeLabel(property.propertyTypeName || property.propertyType);
    const photos: GalleryPhotoItem[] = (property.galleryUrls ?? []).map((url, i) => ({
      url,
      title: `${property.name} - ${this.i18n.pick('Ảnh', 'Photo')} ${i + 1}` + (isSystemFallbackImageUrl(url) ? this.i18n.pick(' · Ảnh minh họa', ' · Illustration') : ''),
      category: categoryLabel,
    }));
    this.selectedGalleryTitle.set(property.name);
    this.selectedGalleryPhotos.set(
      photos.length > 0 ? photos : [{ url: property.thumbnailUrl, title: property.name, category: categoryLabel }]
    );
    this.isGalleryOpen.set(true);
  }

  closePhotoGallery(): void {
    this.isGalleryOpen.set(false);
  }

  openRoomDetailModal(
    property: PublicPropertyDto,
    roomType: PublicRoomTypeAvailabilityDto
  ): void {
    this.selectedRoomPropertyName.set(property.name);
    this.selectedRoomPropertyId.set(property.propertyId);
    this.selectedRoomDetail.set(roomType);
    this.isRoomDetailOpen.set(true);
  }

  closeRoomDetailModal(): void {
    this.isRoomDetailOpen.set(false);
  }

  onRoomSelectedFromModal(roomType: PublicRoomTypeAvailabilityDto): void {
    this.isRoomDetailOpen.set(false);
    const prop = this.properties().find((p) => p.propertyId === this.selectedRoomPropertyId());
    if (prop) {
      this.createHoldAndProceed(prop, roomType);
    }
  }

  // --- UI FORMATTERS ---
  getPropertyTypeLabel(type?: PropertyType | string | null): string {
    const label = formatCanonicalPropertyTypeLabel(type);
    return this.i18n.pick(label, ENGLISH_PROPERTY_TYPES[label] ?? label);
  }

  getPropertyTypeBadgeClass(_type?: PropertyType): string {
    return 'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)]';
  }

  private formatShortDayMonth(dateStr: string): string {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}`;
  }

  getRentalModeTag(mode: RentalType): string {
    switch (mode) {
      case 'Hourly':
        return this.i18n.pick('Nhận theo giờ', 'Hourly stays');
      case 'Overnight':
        return this.i18n.pick('Nhận qua đêm', 'Overnight stays');
      case 'Daily':
        return this.i18n.pick('Nhận theo ngày', 'Daily stays');
    }
  }

  getPriceUnitShort(mode: RentalType): string {
    switch (mode) {
      case 'Hourly':
        return this.i18n.pick('giờ', 'hour');
      case 'Overnight':
        return this.i18n.pick('đêm qua đêm', 'overnight stay');
      default:
        return this.i18n.pick('đêm', 'night');
    }
  }

  formatDistance(meters: number): string {
    if (meters < 1000) {
      return `${meters}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  }

  retryProperties(): void {
    this.loadPublicProperties();
  }

  private loadPublicProperties(): void {
    const generation = ++this.requestGeneration;
    this.isLoading.set(true);
    this.loadError.set(false);
    this.brokenCardImageKeys.set(new Set());
    this.heroIndex.set(0);
    this.brokenHeroImages.set(new Set());
    const filter = this.searchFilter();

    const serviceFilter = {
      search: filter.destinationKeyword || undefined,
      destinationKeyword: filter.destinationKeyword || undefined,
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
      minPrice: this.minPrice() ?? undefined,
      maxPrice: this.maxPrice() ?? undefined,
      guests: filter.guests > 0 ? filter.guests : undefined,
      checkInDate: filter.checkInDate || undefined,
      checkOutDate: filter.checkOutDate || undefined,
    };

    this.publicBookingService.getProperties(serviceFilter).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (props) => {
        if (generation !== this.requestGeneration) return;
        if (props && props.length > 0) {
          const rawProps = (props as unknown as RawBookingPropertyInput[])
            .filter(p => !isSyntheticLoadTestListing(p));
          const mappedList: PublicPropertyDto[] = rawProps.map((p) => {
            const allowedModes: RentalType[] = p.allowedRentalTypes ?? [
              ...(p.allowDailyBooking === true ? ['Daily' as RentalType] : []),
              ...(p.allowHourlyBooking === true ? ['Hourly' as RentalType] : []),
              ...(p.allowOvernightBooking === true ? ['Overnight' as RentalType] : []),
            ];

            const landmarks: NearbyLandmarkBadgeDto[] = (p.nearbyLandmarks || [])
              .filter((landmark) =>
                Number.isFinite(
                  landmark.distanceMeters ?? (landmark.distanceKm != null ? landmark.distanceKm * 1000 : undefined)
                )
              )
              .map((l, idx) => ({
                landmarkId: l.landmarkId || `lm-${idx}`,
                landmarkName: l.name || l.landmarkName || this.i18n.pick('Địa danh', 'Landmark'),
                landmarkSlug: l.slug || l.landmarkSlug || 'dia-danh',
                category: l.category || 'Center',
                distanceMeters: l.distanceMeters ?? Math.round((l.distanceKm ?? 0) * 1000),
              }));

            const startPrice = (filter.rentalType === 'Hourly'
              ? p.hourlyStartingPrice ?? p.hourlyPriceFrom
              : filter.rentalType === 'Overnight'
                ? p.overnightStartingPrice ?? p.overnightPriceFrom
                : p.dailyStartingPrice ?? p.dailyPriceFrom) ?? p.startingPriceForSelectedMode ?? p.startingPrice ?? 0;

            const rawTypeStr = p.propertyType === 'Guesthouse' ? 'Motel' : p.propertyType;
            const pType: PropertyType = (typeof rawTypeStr === 'string' && ALL_PROPERTY_TYPES.includes(rawTypeStr as PropertyType)
              ? rawTypeStr
              : 'Hotel') as PropertyType;

            const locationContext = `${p.addressLine || p.address || ''} ${p.provinceName || p.city || ''} ${p.touristZoneName || ''}`;
            const resolvedThumb = resolvePropertyThumbnail(
              p.name || '',
              locationContext,
              p.thumbnailUrl || p.imageUrl,
              pType
            );
            const verifiedGallery = resolvePropertyGallery(
              p.name || '',
              p.thumbnailUrl || p.imageUrl,
              p.galleryUrls,
              pType,
              locationContext
            );

            return {
              propertyId: p.propertyId || p.id || '',
              id: p.id || p.propertyId,
              tenantId: p.tenantId || '',
              tenantBrandName: normalizePublicDisplayName(p.tenantBrandName || ''),
              ...(p.tenantSlug ? { tenantSlug: p.tenantSlug } : {}),
              name: normalizePublicDisplayName(p.name || ''),
              code: p.code || '',
              slug: p.slug || '',
              propertyType: pType,
              ...(p.propertyTypeName ? { propertyTypeName: p.propertyTypeName } : {}),
              starRating: p.starRating ?? 0,
              addressLine: p.addressLine || p.address || '',
              address: p.address || p.addressLine || '',
              wardName: p.wardName || '',
              city: p.city || '',
              provinceCode: p.provinceCode || '',
              provinceName: p.provinceName || p.city || '',
              touristZoneName: p.touristZoneName || '',
              touristZoneSlug: p.touristZoneSlug || '',
              latitude: p.latitude,
              longitude: p.longitude,
              thumbnailUrl: p.hasRoomGallery ? (p.thumbnailUrl ?? '') : resolvedThumb,
              imageUrl: p.imageUrl || p.thumbnailUrl,
              hasRoomGallery: p.hasRoomGallery,
              galleryUrls: p.hasRoomGallery ? (p.galleryUrls ?? []) : (verifiedGallery.length > 0 ? verifiedGallery : (resolvedThumb ? [resolvedThumb] : [])),
              allowedRentalTypes: allowedModes,
              allowHourlyBooking: p.allowHourlyBooking,
              allowOvernightBooking: p.allowOvernightBooking,
              allowDailyBooking: p.allowDailyBooking,
              overnightCheckInTime: p.overnightCheckInTime || '',
              overnightCheckOutTime: p.overnightCheckOutTime || '',
              cleaningBufferMinutes: p.cleaningBufferMinutes ?? p.bufferMinutes ?? 0,
              ratingAverage: p.ratingAverage ?? 0,
              reviewCount: p.reviewCount ?? 0,
              nearbyLandmarks: landmarks,
              startingPriceForSelectedMode: startPrice,
              startingPrice: startPrice,
              distanceMeters: p.distanceMeters,
              distanceFormatted: p.distanceFormatted,
              isExpandedNearbySuggestion: p.isExpandedNearbySuggestion ?? false,
              availableRoomTypes: (p.availableRoomTypes && p.availableRoomTypes.length > 0)
                ? p.availableRoomTypes.map((rt) => ({
                    roomTypeId: rt.roomTypeId || rt.id || '',
                    name: rt.name || rt.roomTypeName || this.i18n.pick('Hạng phòng chưa công bố tên', 'Unnamed room type'),
                    roomTypeName: rt.roomTypeName || rt.name,
                    code: rt.code,
                    maxGuests: rt.maxGuests ?? rt.maxOccupancy ?? 0,
                    maxOccupancy: rt.maxOccupancy ?? rt.maxGuests,
                    bedConfiguration: rt.bedConfiguration || rt.bedType,
                    bedType: rt.bedType || rt.bedConfiguration,
                    areaSqm: rt.areaSqm ?? rt.squareMeters,
                    squareMeters: rt.squareMeters ?? rt.areaSqm,
                    availableRoomsCount: rt.availableRoomsCount ?? rt.availableRooms ?? 0,
                    availableRooms: rt.availableRooms ?? rt.availableRoomsCount ?? 0,
                    totalRooms: rt.totalRooms,
                    isAvailable: rt.isAvailable,
                    amenities: rt.amenities || [],
                    images: rt.images || (rt.imageUrl ? [rt.imageUrl] : []),
                    imageUrl: rt.imageUrl,
                    hourlyBasePrice: rt.hourlyBasePrice ?? rt.hourlyRate,
                    hourlyBaseHours: rt.hourlyBaseHours,
                    hourlyExtraHourPrice: rt.hourlyExtraHourPrice,
                    overnightPrice: rt.overnightPrice ?? rt.overnightRate,
                    dailyPrice: rt.dailyPrice ?? rt.dailyRate,
                    calculatedQuoteTotal: rt.calculatedQuoteTotal ?? rt.estimatedPrice ?? 0,
                    estimatedPrice: rt.estimatedPrice,
                  }))
                : [],
            };
          });
          this.properties.set(mappedList);
          this.generateDynamicChips(mappedList);
          this.refreshDestinationSuggestions(mappedList);
        } else {
          this.properties.set([]);
          this.smartFilterChips.set([]);
          this.refreshDestinationSuggestions([]);
        }
        this.isLoading.set(false);
      },
      error: () => {
        if (generation !== this.requestGeneration) return;
        this.properties.set([]);
        this.smartFilterChips.set([]);
        this.loadError.set(true);
        this.isLoading.set(false);
      },
    });
  }


  private resolvePriceRangeKey(min: number | null, max: number | null): string {
    if (min === null && max === null) return 'all';
    if (min === 0 && max === 200000) return 'under_200';
    if (min === 200000 && max === 500000) return '200_500';
    if (min === 500000 && max === 1000000) return '500_1000';
    if (min === 1000000 && max === null) return 'above_1000';
    return 'custom';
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

    this.publicBookingService
      .getPublicBrands?.()
      ?.pipe(
        catchError(() => of([])),
        takeUntilDestroyed(this.destroyRef)
      )
      ?.subscribe((brands) => {
        this.liveBrands.set(
          (brands ?? [])
            .filter(b => !isSyntheticLoadTestListing({ name: b.name, slug: b.slug, tenantSlug: b.slug }))
            .map(b => ({
              tenantId: b.tenantId,
              tenantBrandName: normalizePublicDisplayName(b.name),
              tenantSlug: b.slug,
              branchCount: b.totalProperties,
            }))
        );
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

  selectStayTheme(type: PropertyType): void {
    this.selectedPropertyType.set(type === 'Guesthouse' ? 'Motel' : type === 'BedAndBreakfast' ? 'Hostel' : type);
    const current = this.searchFilter();
    this.onFilterBarChange({
      ...current,
      propertyTypes: [type]
    });
  }

  onApplyPromoCode(code: string): void {
    const trimmed = code.trim();
    if (!trimmed) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(trimmed).catch(() => {});
    }
    this.router.navigate(['/booking/explore'], {
      queryParams: {
        ...this.detailQueryParams(),
        promoCode: trimmed,
      },
    });
  }

  onSelectCuratedCategory(type: string): void {
    this.selectStayTheme(type as PropertyType);
  }
}

// --- ALIASES VÀ KIỂU DỮ LIỆU TƯƠNG THÍCH NGƯỢC ---
export { BookingPageComponent as BookingPage };

export function getTodayVnDateString(): string {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const vnDate = new Date(utc + 7 * 3600000);
  const y = vnDate.getFullYear();
  const m = String(vnDate.getMonth() + 1).padStart(2, '0');
  const d = String(vnDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface RoomImageRenderContext {
  readonly propertyId: string;
  readonly generation: number;
  readonly roomTypeId: string;
  readonly url: string;
  readonly retryAttempt: number;
}
