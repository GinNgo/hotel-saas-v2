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
import { ActivatedRoute, Params, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';
import { PublicBookingService } from '../../core/services/public-booking.service';
import {
  PropertyType,
  PublicPropertyDto,
  TenantBrandDto,
} from '../../core/models/public-booking.model';
import { PublicStayContext, readPublicStay } from '../../core/models/public-stay-context';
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
  isSyntheticLoadTestListing,
  normalizeProseTo34Provinces,
  normalizeProvinceTo34Standard,
  normalizePublicDisplayName,
  resolveInvariantPropertyCardMedia,
} from './public-booking-display.util';

interface BrandPropertyTypeFilterOption {
  readonly value: PropertyType | 'ALL';
  readonly label: string;
}

export interface BrandPropertyPriceDisplay {
  readonly amount: number;
  readonly unitLabel: string;
}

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

@Component({
  selector: 'app-tenant-brand',
  standalone: true,
  imports: [CommonModule, RouterLink, BreadcrumbComponent, EmptyStateComponent, VndCurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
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

        @if (isLoading()) {
          <div
            role="status"
            aria-live="polite"
            [attr.aria-label]="i18n.pick('Đang tải danh sách thương hiệu đối tác', 'Loading partner brands')"
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            @for (skeleton of [1, 2, 3]; track skeleton) {
              <div
                class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] p-6 space-y-4 animate-pulse motion-reduce:animate-none"
              >
                <div class="flex items-center gap-3">
                  <div class="w-12 h-12 rounded-2xl bg-[var(--surface-subtle)]"></div>
                  <div class="space-y-2 flex-1">
                    <div class="h-4 bg-[var(--surface-subtle)] rounded w-2/3"></div>
                    <div class="h-3 bg-[var(--surface-subtle)] rounded w-1/3"></div>
                  </div>
                </div>
                <div class="h-12 bg-[var(--surface-subtle)] rounded"></div>
                <div class="h-8 bg-[var(--surface-subtle)] rounded w-1/2"></div>
              </div>
            }
          </div>
        } @else {
          <!-- 2. NẾU KHÔNG CÓ SLUG: DANH SÁCH THƯƠNG HIỆU & ĐỐI TÁC -->
          @if (!currentSlug()) {
            <!-- WARM EDITORIAL HEADER (NO EYEBROW PILL, NO DARK SLAB, NO B2B AMBER HERO CTA) -->
            <header
              data-testid="brands-editorial-header"
              class="rounded-3xl bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 sm:p-10"
            >
              <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div class="max-w-2xl space-y-3">
                  <h1
                    class="font-display text-2xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight leading-tight text-balance"
                  >
                    {{ i18n.pick('Chuỗi Thương Hiệu & Cơ Sở Đối Tác Toàn\u00A0Quốc', 'Hotel brands & partner properties across Vietnam') }}
                  </h1>
                  <p
                    class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed text-pretty"
                  >
                    {{ i18n.pick('Khám phá các chuỗi khách sạn đa chi nhánh cùng cơ sở lưu trú độc lập xác thực — đồng bộ phòng trống trực tiếp theo giờ, qua đêm hoặc theo\u00A0ngày.', 'Explore hotel chains and verified independent stays with live availability for hourly, overnight or daily bookings.') }}
                  </p>
                </div>

                <div class="shrink-0">
                  <a
                    [routerLink]="['/booking/explore']"
                    [queryParams]="stayQueryParams()"
                    data-testid="brands-to-explore-link"
                    class="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors"
                  >
                    <i class="pi pi-search text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Tìm phòng tất cả thương hiệu', 'Find rooms across all brands') }}</span>
                  </a>
                </div>
              </div>
            </header>

            <!-- DANH MỤC THƯƠNG HIỆU -->
            <section aria-labelledby="brands-directory-heading" class="space-y-5">
              <div class="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    id="brands-directory-heading"
                    class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance"
                  >
                    {{ i18n.pick('Hệ Thống Thương Hiệu Đang Hoạt\u00A0Động', 'Active partner brands') }}
                  </h2>
                  <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 text-pretty">
                    {{ i18n.pick('Đang hiển thị', 'Showing') }}
                    <strong class="text-[var(--text-primary)] tabular-nums">{{
                      filteredBrands().length
                    }}</strong>
                    {{ i18n.pick('thương hiệu đối tác lưu trú trên khắp Việt\u00A0Nam.', filteredBrands().length === 1 ? 'partner brand across Vietnam.' : 'partner brands across Vietnam.') }}
                  </p>
                </div>
              </div>

              <!-- Bộ lọc loại hình trên trang thương hiệu -->
              <div
                class="flex flex-wrap items-center gap-2 pb-4 border-b border-[var(--border-subtle)]"
                role="group"
                [attr.aria-label]="i18n.pick('Lọc thương hiệu theo loại hình lưu trú', 'Filter brands by property type')"
              >
                <span
                  class="text-xs font-bold text-[var(--text-secondary)] mr-1 inline-flex items-center gap-1.5"
                >
                  <i class="pi pi-filter text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                  <span>{{ i18n.pick('Loại hình:', 'Property type:') }}</span>
                </span>
                @for (opt of propertyTypeFilterOptions(); track opt.value) {
                  <button
                    type="button"
                    (click)="selectedListPropertyType.set(opt.value)"
                    class="min-h-11 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer"
                    [class]="
                      selectedListPropertyType() === opt.value
                        ? activeFilterClass
                        : inactiveFilterClass
                    "
                  >
                    {{ opt.label }}
                  </button>
                }
              </div>

              <!-- Danh sách thương hiệu -->
              @if (filteredBrands().length > 0) {
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  @for (brand of filteredBrands(); track brand.slug || brand.tenantId) {
                    <article
                      data-testid="brand-card"
                      class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] overflow-hidden hover:shadow-md transition-all flex flex-col justify-between p-6 space-y-5"
                    >
                      <div class="space-y-4">
                        <div class="flex items-start gap-3.5">
                          <div
                            class="w-12 h-12 rounded-2xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-display font-bold text-base flex items-center justify-center shrink-0 overflow-hidden"
                          >
                            @if (resolveBrandLogoUrl(brand); as logoUrl) {
                              <img
                                [src]="logoUrl"
                                [alt]="brand.name"
                                width="96"
                                height="96"
                                decoding="async"
                                (error)="onBrandLogoError(brand)"
                                class="w-full h-full object-cover"
                              />
                            } @else {
                              {{ getMonogram(brand.name) }}
                            }
                          </div>
                          <div class="min-w-0 flex-1">
                            <h3
                              class="font-display font-bold text-base sm:text-lg text-[var(--text-primary)] leading-snug truncate text-balance"
                            >
                              {{ brand.name }}
                            </h3>
                            <div class="flex flex-wrap items-center gap-2 mt-1">
                              <span class="text-xs text-[var(--brand-primary)] font-semibold tabular-nums">
                                {{
                                  brand.totalProperties === 1
                                    ? i18n.pick('1 cơ sở lưu trú', '1 property')
                                    : brand.totalProperties + i18n.pick(' chi nhánh đang hoạt động', ' active properties')
                                }}
                              </span>
                              @if (brand.totalProperties === 1) {
                                <span
                                  class="px-2 py-1 rounded-full text-xs font-semibold bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
                                >
                                  {{ i18n.pick('Đối tác độc lập', 'Independent partner') }}
                                </span>
                              }
                            </div>
                          </div>
                        </div>

                        <p class="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3 text-pretty">
                          {{ formatBrandDescription(brand) }}
                        </p>

                        @if (brand.propertyTypes && brand.propertyTypes.length > 0) {
                          <div class="flex flex-wrap gap-1.5">
                            @for (pt of brand.propertyTypes; track pt) {
                              <span
                                class="px-2.5 py-1 rounded-full bg-[var(--brand-primary-50)] text-[var(--brand-primary)] text-xs font-semibold"
                              >
                                {{ getPropertyTypeLabel(pt) }}
                              </span>
                            }
                          </div>
                        }

                        @if (brand.provinces.length > 0) {
                          <div class="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                            <span class="text-xs font-semibold text-[var(--text-muted)] block">
                              {{ i18n.pick('Khu vực có mặt:', 'Locations:') }}
                            </span>
                            <div class="flex flex-wrap gap-1.5">
                              @for (
                                prov of brand.provinces.slice(0, brandCardProvinceCap);
                                track prov
                              ) {
                                <span
                                  data-testid="brand-province-pill"
                                  class="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs font-medium inline-flex items-center gap-1"
                                >
                                  <i
                                    class="pi pi-map-marker text-xs text-[var(--brand-primary)]"
                                    aria-hidden="true"
                                  ></i>
                                  <span>{{ prov }}</span>
                                </span>
                              }
                              @if (brand.provinces.length > brandCardProvinceCap) {
                                <span
                                  data-testid="brand-extra-provinces-badge"
                                  class="px-2.5 py-1 rounded-full bg-[var(--brand-primary-50)] text-[var(--brand-primary)] text-xs font-bold tabular-nums"
                                >
                                  +{{ brand.provinces.length - brandCardProvinceCap }} {{ i18n.pick('tỉnh thành', brand.provinces.length - brandCardProvinceCap === 1 ? 'location' : 'locations') }}
                                </span>
                              }
                            </div>
                          </div>
                        }
                      </div>

                      <div
                        class="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3"
                      >
                        <div class="flex items-center gap-1.5 text-xs">
                          @if (brand.reviewCount > 0 && brand.ratingAverage > 0) {
                            <span
                              class="inline-flex items-center gap-1 font-bold text-[var(--status-success-fg)] bg-[var(--status-success-bg)] px-2.5 py-1 rounded-full tabular-nums"
                            >
                              <i class="pi pi-star-fill text-xs" aria-hidden="true"></i>
                              <span>{{ brand.ratingAverage | number: '1.1-1' }}</span>
                            </span>
                            <span class="text-[var(--text-muted)] tabular-nums">
                              ({{ brand.reviewCount }})
                            </span>
                          } @else {
                            <span class="text-[var(--text-muted)]">{{ i18n.pick('Chưa có đánh giá', 'No reviews yet') }}</span>
                          }
                        </div>

                        <a
                          [routerLink]="['/booking/brands', brand.slug || brand.tenantId]"
                          [queryParams]="stayQueryParams()"
                          data-testid="brand-card-cta"
                          class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors shrink-0 inline-flex items-center gap-1.5 tabular-nums"
                        >
                          <span>{{
                            brand.totalProperties === 1
                              ? i18n.pick('Xem cơ sở', 'View property')
                              : i18n.pick('Xem ', 'View ') + brand.totalProperties + i18n.pick(' chi nhánh', ' properties')
                          }}</span>
                          <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                        </a>
                      </div>
                    </article>
                  }
                </div>
              } @else {
                <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)]">
                  <app-empty-state
                    icon="pi-building"
                    [title]="i18n.pick('Chưa có thương hiệu phù hợp với loại hình đang\u00A0chọn', 'No matching brands')"
                    [description]="i18n.pick('Quý khách vui lòng chọn loại hình lưu trú khác hoặc xem toàn bộ danh mục đối\u00A0tác.', 'Choose a different property type or browse all partner brands.')"
                    [actionLabel]="i18n.pick('Hiển thị tất cả thương hiệu', 'Show all brands')"
                    (actionClick)="selectedListPropertyType.set('ALL')"
                  />
                </div>
              }
            </section>
          }

          <!-- 3. NẾU CÓ SLUG: PROFILE CHUỖI / ĐỐI TÁC & DANH SÁCH CƠ SỞ -->
          @if (currentSlug() && activeBrand(); as brand) {
            <!-- HEADER PROFILE THƯƠNG HIỆU (H1 FIRST — ZERO EYEBROW PILL ABOVE H1) -->
            <header
              data-testid="brand-detail-header"
              class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 space-y-6"
            >
              <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
                <div class="flex items-start gap-4 max-w-2xl">
                  <div
                    class="w-16 h-16 rounded-2xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-display font-bold text-xl flex items-center justify-center shrink-0 overflow-hidden"
                  >
                    @if (resolveBrandLogoUrl(brand); as logoUrl) {
                      <img
                        [src]="logoUrl"
                        [alt]="brand.name"
                        width="128"
                        height="128"
                        decoding="async"
                        (error)="onBrandLogoError(brand)"
                        class="w-full h-full object-cover"
                      />
                    } @else {
                      {{ getMonogram(brand.name) }}
                    }
                  </div>
                  <div class="space-y-2 min-w-0">
                    <h1
                      class="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-tight text-balance"
                    >
                      {{ brand.name }}
                    </h1>
                    <p
                      class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed text-pretty"
                    >
                      {{ formatBrandDescription(brand) }}
                    </p>

                    <!-- Metadata tags placed cleanly BELOW H1 & description -->
                    <div class="flex flex-wrap items-center gap-2 pt-1">
                      <span
                        class="px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
                      >
                        {{
                          brand.totalProperties === 1
                            ? i18n.pick('Cơ sở đối tác xác thực', 'Verified property')
                            : i18n.pick('Chuỗi thương hiệu xác thực', 'Verified hotel chain')
                        }}
                      </span>
                      @if (brand.reviewCount > 0 && brand.ratingAverage > 0) {
                        <span
                          class="text-xs text-[var(--status-success-fg)] bg-[var(--status-success-bg)] px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 tabular-nums"
                        >
                          <i class="pi pi-star-fill text-xs" aria-hidden="true"></i>
                          <span>{{ brand.ratingAverage | number: '1.1-1' }}</span>
                          <span class="font-medium">({{ brand.reviewCount }} {{ i18n.pick('đánh giá', brand.reviewCount === 1 ? 'review' : 'reviews') }})</span>
                        </span>
                      }
                      @for (pt of brand.propertyTypes ?? []; track pt) {
                        <span
                          class="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--brand-primary-50)] text-[var(--brand-primary)]"
                        >
                          {{ getPropertyTypeLabel(pt) }}
                        </span>
                      }
                    </div>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    [routerLink]="['/booking/explore']"
                    [queryParams]="brandExploreQueryParams()"
                    class="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--surface-subtle)] hover:bg-[var(--brand-primary)] text-[var(--text-primary)] hover:text-[var(--brand-primary-fg)] transition-colors"
                  >
                    <i class="pi pi-map text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Xem trên bản đồ', 'View on map') }}</span>
                  </a>
                  <a
                    [routerLink]="['/booking/brands']"
                    [queryParams]="stayQueryParams()"
                    class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] font-bold transition-colors"
                  >
                    <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Danh sách thương hiệu', 'All brands') }}</span>
                  </a>
                </div>
              </div>

              <!-- BỘ LỌC TỈNH THÀNH (CAPPED TO 3 + TOGGLE) & LOẠI HÌNH -->
              <div class="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                @if (brand.provinces.length > 0) {
                  <div
                    class="flex flex-wrap items-center gap-2"
                    role="group"
                    [attr.aria-label]="i18n.pick('Lọc chi nhánh theo tỉnh thành', 'Filter properties by province or city')"
                  >
                    <span class="text-xs font-bold text-[var(--text-secondary)] mr-1">
                      {{ i18n.pick('Lọc theo Tỉnh/Thành:', 'Province or city:') }}
                    </span>
                    <button
                      type="button"
                      (click)="selectedProvince.set(null)"
                      class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border"
                      [class]="selectedProvince() === null ? activeFilterClass : inactiveFilterClass"
                    >
                      {{ i18n.pick('Tất cả', 'All') }} (<span class="tabular-nums">{{ brand.totalProperties }}</span>)
                    </button>

                    @for (prov of displayedDetailProvinces(); track prov) {
                      <button
                        type="button"
                        data-testid="detail-province-chip"
                        (click)="selectedProvince.set(prov)"
                        class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border inline-flex items-center gap-1.5"
                        [class]="
                          selectedProvince() === prov ? activeFilterClass : inactiveFilterClass
                        "
                      >
                        <i class="pi pi-map-marker text-xs" aria-hidden="true"></i>
                        <span>{{ prov }}</span>
                      </button>
                    }

                    @if (brand.provinces.length > detailProvinceExpandThreshold) {
                      <button
                        type="button"
                        data-testid="toggle-all-provinces-btn"
                        (click)="toggleDetailProvincesExpanded()"
                        class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[var(--brand-primary-50)] text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer tabular-nums"
                      >
                        @if (detailProvincesExpanded()) {
                          <span>{{ i18n.pick('Thu gọn tỉnh thành', 'Show fewer locations') }}</span>
                        } @else {
                          <span>+{{ brand.provinces.length - displayedDetailProvinces().length }} {{ i18n.pick('tỉnh thành khác', brand.provinces.length - displayedDetailProvinces().length === 1 ? 'more location' : 'more locations') }}</span>
                        }
                      </button>
                    }
                  </div>
                }

                @if ((brand.propertyTypes?.length ?? 0) > 1) {
                  <div
                    class="flex flex-wrap items-center gap-2"
                    role="group"
                    [attr.aria-label]="i18n.pick('Lọc chi nhánh theo loại hình lưu trú', 'Filter properties by type')"
                  >
                    <span class="text-xs font-bold text-[var(--text-secondary)] mr-1">
                      {{ i18n.pick('Loại hình lưu trú:', 'Property type:') }}
                    </span>
                    <button
                      type="button"
                      (click)="selectedDetailPropertyType.set('ALL')"
                      class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer border"
                      [class]="
                        selectedDetailPropertyType() === 'ALL'
                          ? activeFilterClass
                          : inactiveFilterClass
                      "
                    >
                      {{ i18n.pick('Tất cả loại hình', 'All property types') }}
                    </button>
                    @for (pt of brand.propertyTypes ?? []; track pt) {
                      <button
                        type="button"
                        (click)="selectedDetailPropertyType.set(pt)"
                        class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer border"
                        [class]="
                          selectedDetailPropertyType() === pt
                            ? activeFilterClass
                            : inactiveFilterClass
                        "
                      >
                        {{ getPropertyTypeLabel(pt) }}
                      </button>
                    }
                  </div>
                }
              </div>
            </header>

            <!-- DANH SÁCH CƠ SỞ THUỘC THƯƠNG HIỆU -->
            <section aria-labelledby="brand-properties-heading" class="space-y-4">
              <h2
                id="brand-properties-heading"
                class="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] text-balance"
              >
                {{ i18n.pick('Danh sách cơ sở thuộc thương hiệu', 'Brand properties') }} (<span class="tabular-nums">{{
                  filteredProperties().length
                }}</span>
                {{ i18n.pick('cơ\u00A0sở', filteredProperties().length === 1 ? 'property' : 'properties') }})
              </h2>

              @if (filteredProperties().length === 0) {
                <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)]">
                  <app-empty-state
                    icon="pi-building"
                    [title]="i18n.pick('Chưa có chi nhánh phù hợp bộ lọc đang\u00A0chọn', 'No matching properties')"
                    [description]="i18n.pick('Quý khách vui lòng đặt lại bộ lọc tỉnh thành hoặc loại hình để xem toàn bộ chi\u00A0nhánh.', 'Reset the location or property type filter to see all properties.')"
                    [actionLabel]="i18n.pick('Xem tất cả chi nhánh', 'View all properties')"
                    (actionClick)="resetDetailFilters()"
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
                      data-testid="brand-property-card"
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
                              {{ formatLocationBadge(prop) || brand.name }}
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
                                data-testid="brand-property-location-badge"
                                class="px-2.5 py-1 rounded-full bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-semibold inline-flex items-center gap-1"
                              >
                                <i class="pi pi-compass text-xs" aria-hidden="true"></i>
                                <span>{{ locationBadge }}</span>
                              </span>
                            }
                          </div>
                        </div>

                        @if (prop.latitude && prop.longitude && prop.nearbyLandmarks && prop.nearbyLandmarks.length > 0) {
                          <div
                            class="text-xs text-[var(--text-secondary)] bg-[var(--surface-subtle)] px-3 py-2 rounded-xl flex items-center gap-1.5"
                          >
                            <i
                              class="pi pi-map-marker text-xs text-[var(--brand-primary)] shrink-0"
                              aria-hidden="true"
                            ></i>
                            <span class="truncate">
                              {{ i18n.pick('Gần', 'Near') }}
                              <strong class="text-[var(--text-primary)]">{{
                                prop.nearbyLandmarks[0].landmarkName || prop.nearbyLandmarks[0].name
                              }}</strong>
                              ({{
                                (i18n.isEnglish() ? prop.nearbyLandmarks[0].distanceFormatted?.replace('Cách ', '') : prop.nearbyLandmarks[0].distanceFormatted) ||
                                  formatDistance(prop.nearbyLandmarks[0].distanceMeters)
                              }})
                            </span>
                          </div>
                        }

                        <div
                          class="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2"
                        >
                          <div>
                            <span class="text-xs text-[var(--text-muted)] block">{{ i18n.pick('Giá từ', 'From') }}</span>
                            @if (getPropertyPriceInfo(prop).amount > 0) {
                              <div class="flex items-baseline gap-1 flex-wrap">
                                <span
                                  data-testid="brand-property-starting-price"
                                  class="text-base font-extrabold text-[var(--brand-primary)] tabular-nums whitespace-nowrap"
                                >
                                  {{ getPropertyPriceInfo(prop).amount | vndCurrency }}
                                </span>
                                <span
                                  data-testid="brand-property-rate-unit"
                                  class="text-xs font-normal text-[var(--text-secondary)] whitespace-nowrap"
                                >
                                  {{ getPropertyPriceInfo(prop).unitLabel }}
                                </span>
                              </div>
                            } @else {
                              <span class="text-xs font-semibold text-[var(--text-secondary)]">
                                {{ i18n.pick('Liên hệ xem phòng', 'Contact for availability') }}
                              </span>
                            }
                          </div>

                          <a
                            [routerLink]="['/booking/properties', prop.slug]"
                            [queryParams]="stayQueryParams()"
                            data-testid="brand-property-cta"
                            class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors shrink-0 inline-flex items-center gap-1.5"
                          >
                            <span>{{ i18n.pick('Đặt phòng', 'Book now') }}</span>
                            <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                          </a>
                        </div>
                      </div>
                    </article>
                  }
                </div>
              }
            </section>
          } @else if (currentSlug() && !activeBrand()) {
            <section class="space-y-4">
              <h1
                class="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] text-balance"
              >
                {{ i18n.pick('Không Tìm Thấy Hồ Sơ Thương\u00A0Hiệu', 'Brand not found') }}
              </h1>
              <h2 class="sr-only">{{ i18n.pick('Điều hướng quay lại danh mục đối tác', 'Return to the partner directory') }}</h2>
              <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-8 text-center space-y-4">
                <p class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto text-pretty">
                  {{ i18n.pick('Thương hiệu bạn đang tìm có thể đã cập nhật đường dẫn hoặc chưa mở đặt phòng công\u00A0khai.', 'The brand may have changed its web address or may not accept public bookings yet.') }}
                </p>
                <div>
                  <a
                    [routerLink]="['/booking/brands']"
                    [queryParams]="stayQueryParams()"
                    class="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors"
                  >
                    <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Quay lại danh sách thương hiệu', 'Back to all brands') }}</span>
                  </a>
                </div>
              </div>
            </section>
          }

          <!-- CALM SUBTLE PARTNER ONBOARDING FOOTER NOTE (DEMOTED FROM HERO) -->
          <aside
            data-testid="partner-onboarding-note"
            [attr.aria-label]="i18n.pick('Dành cho đơn vị vận hành lưu trú', 'For hospitality partners')"
            class="pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--text-secondary)]"
          >
            <p class="text-pretty">
              {{ i18n.pick('Bạn đang vận hành khách sạn, resort hoặc chuỗi lưu trú và muốn kết nối đặt phòng trực\u00A0tiếp?', 'Do you run a hotel, resort or chain and want to accept direct bookings?') }}
            </p>
            <a
              routerLink="/auth/partner-register"
              data-testid="partner-onboarding-link"
              class="min-h-11 inline-flex items-center gap-1.5 font-semibold text-[var(--brand-primary)] hover:underline shrink-0"
            >
              <span>{{ i18n.pick('Đăng ký hợp tác dành cho chủ cơ sở', 'Register as a property partner') }}</span>
              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
            </a>
          </aside>
        }
      </div>
    </div>
  `,
})
export class TenantBrandPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicBookingService = inject(PublicBookingService);

  readonly brandCardProvinceCap = 4;
  readonly detailProvinceExpandThreshold = 3;
  readonly detailProvinceChipCap = 2;

  readonly activeFilterClass =
    'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]';
  readonly inactiveFilterClass =
    'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]';

  readonly isLoading = signal<boolean>(true);
  readonly currentSlug = signal<string | null>(null);
  readonly brands = signal<TenantBrandDto[]>([]);
  readonly selectedProvince = signal<string | null>(null);
  readonly detailProvincesExpanded = signal<boolean>(false);
  readonly selectedListPropertyType = signal<PropertyType | 'ALL'>('ALL');
  readonly selectedDetailPropertyType = signal<PropertyType | 'ALL'>('ALL');
  readonly rawQueryParams = signal<Params>({});

  private readonly erroredBrandKeys = signal<ReadonlySet<string>>(new Set());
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

  readonly brandExploreQueryParams = computed<Record<string, string | number>>(() => {
    const base = { ...this.stayQueryParams() };
    const brand = this.activeBrand();
    if (brand?.slug) {
      base['tenantSlug'] = brand.slug;
    }
    return base;
  });

  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => {
    const slug = this.currentSlug();
    const qp = this.stayQueryParams();
    if (!slug) {
      return [
        { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', icon: 'pi pi-home', isLast: false, queryParams: qp },
        {
          label: this.i18n.pick('Thương hiệu & Hệ thống đối tác', 'Brands & partner properties'),
          url: '/booking/brands',
          icon: 'pi pi-star',
          isLast: true,
        },
      ];
    }
    return [
      { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', icon: 'pi pi-home', isLast: false, queryParams: qp },
      {
        label: this.i18n.pick('Thương hiệu & Đối tác', 'Brands & partners'),
        url: '/booking/brands',
        icon: 'pi pi-star',
        isLast: false,
        queryParams: qp,
      },
      {
        label: this.activeBrand()?.name || this.i18n.pick('Hồ sơ đối tác', 'Partner profile'),
        url: `/booking/brands/${slug}`,
        icon: 'pi pi-building',
        isLast: true,
      },
    ];
  });

  readonly propertyTypeFilterOptions = computed<BrandPropertyTypeFilterOption[]>(() => {
    const presentTypes = new Set<PropertyType>();
    for (const brand of this.brands()) {
      for (const pt of brand.propertyTypes ?? []) {
        presentTypes.add(pt);
      }
    }
    const ordered: PropertyType[] = [
      'Hotel',
      'Resort',
      'Homestay',
      'Villa',
      'Apartment',
      'Motel',
      'Hostel',
      'BedAndBreakfast',
    ];
    return [
      { value: 'ALL', label: this.i18n.pick('Tất cả', 'All') },
      ...ordered
        .filter((type) => presentTypes.has(type))
        .map((type) => ({ value: type, label: this.getPropertyTypeLabel(type) })),
    ];
  });

  readonly filteredBrands = computed<TenantBrandDto[]>(() => {
    const selectedType = this.selectedListPropertyType();
    if (selectedType === 'ALL') return this.brands();
    return this.brands().filter((brand) => (brand.propertyTypes ?? []).includes(selectedType));
  });

  readonly activeBrand = computed<TenantBrandDto | null>(() => {
    const slug = this.currentSlug();
    if (!slug) return null;
    return this.brands().find((b) => b.slug === slug || b.tenantId === slug) ?? null;
  });

  readonly displayedDetailProvinces = computed<string[]>(() => {
    const all = this.activeBrand()?.provinces ?? [];
    if (this.detailProvincesExpanded() || all.length <= this.detailProvinceExpandThreshold) {
      return all;
    }
    const sliced = all.slice(0, this.detailProvinceChipCap);
    const active = this.selectedProvince();
    if (active && !sliced.includes(active) && all.includes(active)) {
      return [...sliced.slice(0, this.detailProvinceChipCap - 1), active];
    }
    return sliced;
  });

  readonly filteredProperties = computed<PublicPropertyDto[]>(() => {
    const brand = this.activeBrand();
    if (!brand) return [];
    const prov = this.selectedProvince();
    const pt = this.selectedDetailPropertyType();
    return brand.properties.filter((p) => {
      if (prov) {
        const normalizedPropProv = normalizeProvinceTo34Standard(p.provinceName || p.city);
        if (normalizedPropProv !== prov && p.provinceName !== prov && p.city !== prov) {
          return false;
        }
      }
      if (pt !== 'ALL' && p.propertyType !== pt) return false;
      return true;
    });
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

    const brands$ = this.publicBookingService.getPublicBrands
      ? this.publicBookingService.getPublicBrands()
      : this.publicBookingService.getTenantBrands();

    brands$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => {
        const cleaned = (list ?? [])
          .filter(
            (b) =>
              !isSyntheticLoadTestListing({ name: b.name, slug: b.slug, tenantSlug: b.slug })
          )
          .map((b) => {
            const properties = (b.properties ?? [])
              .filter((p) => !isSyntheticLoadTestListing(p))
              .map((p) => ({
                ...p,
                name: normalizePublicDisplayName(p.name),
                tenantBrandName: normalizePublicDisplayName(p.tenantBrandName),
              }));

            const normalizedProvinces = this.dedupeNormalizedProvinces([
              ...(b.provinces ?? []),
              ...properties.map((p) => p.provinceName || p.city),
            ]);

            const normalizedDescription = normalizeProseTo34Provinces(b.description);

            return {
              ...b,
              name: normalizePublicDisplayName(b.name),
              provinces: normalizedProvinces,
              description: normalizedDescription,
              properties,
            };
          });
        this.brands.set(cleaned);
        this.isLoading.set(false);
      },
      error: () => {
        this.brands.set([]);
        this.isLoading.set(false);
      },
    });

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const slug = params.get('tenantSlug');
      this.currentSlug.set(slug);
      this.selectedProvince.set(null);
      this.detailProvincesExpanded.set(false);
      this.selectedDetailPropertyType.set('ALL');
    });
  }

  toggleDetailProvincesExpanded(): void {
    this.detailProvincesExpanded.update((v) => !v);
  }

  resetDetailFilters(): void {
    this.selectedProvince.set(null);
    this.selectedDetailPropertyType.set('ALL');
  }

  getMonogram(name?: string | null): string {
    return getPropertyMonogram(name);
  }

  normalizeProvince(rawProvince?: string | null): string {
    return normalizeProvinceTo34Standard(rawProvince);
  }

  formatBrandDescription(brand: TenantBrandDto): string {
    if (brand.description) return brand.description;
    const total = brand.totalProperties || brand.properties.length;
    const places = brand.provinces.slice(0, 3).join(', ');
    const more = brand.provinces.length > 3;
    if (this.i18n.isEnglish()) {
      const location = places ? ' in ' + places + (more ? ' and other locations' : '') : '';
      return 'Book online with flexible options at ' + total + (total === 1 ? ' property' : ' properties') + location + '.';
    }
    const area = places ? 'tại ' + places + (more ? ' và nhiều địa phương khác' : '') : 'hoạt động';
    return 'Hệ thống lưu trú gồm ' + total + ' cơ sở ' + area + ', hỗ trợ đặt phòng linh hoạt trực\u00A0tuyến.';
  }

  resolveBrandLogoUrl(brand: TenantBrandDto): string {
    const key = brand.slug || brand.tenantId || brand.name;
    if (!brand.logoUrl || this.erroredBrandKeys().has(key)) {
      return '';
    }
    const webp = toWebpLocalImageUrl(brand.logoUrl);
    if (isSystemFallbackImageUrl(webp)) {
      // System room/hotel stock photos are not brand logos; render clean typographic brand monogram instead
      return '';
    }
    return webp;
  }

  onBrandLogoError(brand: TenantBrandDto): void {
    const key = brand.slug || brand.tenantId || brand.name;
    this.erroredBrandKeys.update((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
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

  getPropertyTypeLabel(type?: PropertyType | string | null): string {
    const label = formatCanonicalPropertyTypeLabel(type);
    return this.i18n.isEnglish() ? PROPERTY_LABELS_EN[label] ?? label : label;
  }

  getPropertyPriceInfo(prop: PublicPropertyDto): BrandPropertyPriceDisplay {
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

  getStartingPrice(prop: PublicPropertyDto): number {
    return this.getPropertyPriceInfo(prop).amount;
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

  formatDistance(meters?: number): string {
    if (!meters || meters <= 0) return this.i18n.pick('Gần đây', 'Nearby');
    if (meters < 1000) return `${meters} m`;
    return `${(meters / 1000).toFixed(1)} km`;
  }

  private dedupeNormalizedProvinces(rawList: ReadonlyArray<string | null | undefined>): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of rawList) {
      const normalized = normalizeProvinceTo34Standard(raw);
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      out.push(normalized);
    }
    return out;
  }

  private getPropertyKey(prop: PublicPropertyDto): string {
    return prop.propertyId || prop.id || prop.slug || prop.name;
  }
}
