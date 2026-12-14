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
            aria-label="Đang tải danh sách thương hiệu đối tác"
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
                    Chuỗi Thương Hiệu &amp; Cơ Sở Đối Tác Toàn&nbsp;Quốc
                  </h1>
                  <p
                    class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed text-pretty"
                  >
                    Khám phá các chuỗi khách sạn đa chi nhánh cùng cơ sở lưu trú độc lập xác thực —
                    đồng bộ phòng trống trực tiếp theo giờ, qua đêm hoặc theo&nbsp;ngày.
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
                    <span>Tìm phòng tất cả thương hiệu</span>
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
                    Hệ Thống Thương Hiệu Đang Hoạt&nbsp;Động
                  </h2>
                  <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 text-pretty">
                    Đang hiển thị
                    <strong class="text-[var(--text-primary)] tabular-nums">{{
                      filteredBrands().length
                    }}</strong>
                    thương hiệu đối tác lưu trú trên khắp Việt&nbsp;Nam.
                  </p>
                </div>
              </div>

              <!-- Bộ lọc loại hình trên trang thương hiệu -->
              <div
                class="flex flex-wrap items-center gap-2 pb-4 border-b border-[var(--border-subtle)]"
                role="group"
                aria-label="Lọc thương hiệu theo loại hình lưu trú"
              >
                <span
                  class="text-xs font-bold text-[var(--text-secondary)] mr-1 inline-flex items-center gap-1.5"
                >
                  <i class="pi pi-filter text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                  <span>Loại hình:</span>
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
                                    ? '1 cơ sở lưu trú'
                                    : brand.totalProperties + ' chi nhánh đang hoạt động'
                                }}
                              </span>
                              @if (brand.totalProperties === 1) {
                                <span
                                  class="px-2 py-1 rounded-full text-xs font-semibold bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
                                >
                                  Đối tác độc lập
                                </span>
                              }
                            </div>
                          </div>
                        </div>

                        <p class="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3 text-pretty">
                          {{ formatBrandDescription(brand.description) }}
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
                              Khu vực có mặt:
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
                                  +{{ brand.provinces.length - brandCardProvinceCap }} tỉnh thành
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
                            <span class="text-[var(--text-muted)]">Chưa có đánh giá</span>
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
                              ? 'Xem cơ sở'
                              : 'Xem ' + brand.totalProperties + ' chi nhánh'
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
                    title="Chưa có thương hiệu phù hợp với loại hình đang&nbsp;chọn"
                    description="Quý khách vui lòng chọn loại hình lưu trú khác hoặc xem toàn bộ danh mục đối&nbsp;tác."
                    actionLabel="Hiển thị tất cả thương hiệu"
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
                      {{ formatBrandDescription(brand.description) }}
                    </p>

                    <!-- Metadata tags placed cleanly BELOW H1 & description -->
                    <div class="flex flex-wrap items-center gap-2 pt-1">
                      <span
                        class="px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--status-success-bg)] text-[var(--status-success-fg)]"
                      >
                        {{
                          brand.totalProperties === 1
                            ? 'Cơ sở đối tác xác thực'
                            : 'Chuỗi thương hiệu xác thực'
                        }}
                      </span>
                      @if (brand.reviewCount > 0 && brand.ratingAverage > 0) {
                        <span
                          class="text-xs text-[var(--status-success-fg)] bg-[var(--status-success-bg)] px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 tabular-nums"
                        >
                          <i class="pi pi-star-fill text-xs" aria-hidden="true"></i>
                          <span>{{ brand.ratingAverage | number: '1.1-1' }}</span>
                          <span class="font-medium">({{ brand.reviewCount }} đánh giá)</span>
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
                    <span>Xem trên bản đồ</span>
                  </a>
                  <a
                    [routerLink]="['/booking/brands']"
                    [queryParams]="stayQueryParams()"
                    class="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] font-bold transition-colors"
                  >
                    <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
                    <span>Danh sách thương hiệu</span>
                  </a>
                </div>
              </div>

              <!-- BỘ LỌC TỈNH THÀNH (CAPPED TO 3 + TOGGLE) & LOẠI HÌNH -->
              <div class="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                @if (brand.provinces.length > 0) {
                  <div
                    class="flex flex-wrap items-center gap-2"
                    role="group"
                    aria-label="Lọc chi nhánh theo tỉnh thành"
                  >
                    <span class="text-xs font-bold text-[var(--text-secondary)] mr-1">
                      Lọc theo Tỉnh/Thành:
                    </span>
                    <button
                      type="button"
                      (click)="selectedProvince.set(null)"
                      class="min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border"
                      [class]="selectedProvince() === null ? activeFilterClass : inactiveFilterClass"
                    >
                      Tất cả (<span class="tabular-nums">{{ brand.totalProperties }}</span>)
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
                          <span>Thu gọn tỉnh thành</span>
                        } @else {
                          <span>+{{ brand.provinces.length - displayedDetailProvinces().length }} tỉnh thành khác</span>
                        }
                      </button>
                    }
                  </div>
                }

                @if ((brand.propertyTypes?.length ?? 0) > 1) {
                  <div
                    class="flex flex-wrap items-center gap-2"
                    role="group"
                    aria-label="Lọc chi nhánh theo loại hình lưu trú"
                  >
                    <span class="text-xs font-bold text-[var(--text-secondary)] mr-1">
                      Loại hình lưu trú:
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
                      Tất cả loại hình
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
                Danh sách cơ sở thuộc thương hiệu (<span class="tabular-nums">{{
                  filteredProperties().length
                }}</span>
                cơ&nbsp;sở)
              </h2>

              @if (filteredProperties().length === 0) {
                <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)]">
                  <app-empty-state
                    icon="pi-building"
                    title="Chưa có chi nhánh phù hợp bộ lọc đang&nbsp;chọn"
                    description="Quý khách vui lòng đặt lại bộ lọc tỉnh thành hoặc loại hình để xem toàn bộ chi&nbsp;nhánh."
                    actionLabel="Xem tất cả chi nhánh"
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
                              Chưa có ảnh thực tế từ cơ sở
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

                        @if (prop.nearbyLandmarks && prop.nearbyLandmarks.length > 0) {
                          <div
                            class="text-xs text-[var(--text-secondary)] bg-[var(--surface-subtle)] px-3 py-2 rounded-xl flex items-center gap-1.5"
                          >
                            <i
                              class="pi pi-map-marker text-xs text-[var(--brand-primary)] shrink-0"
                              aria-hidden="true"
                            ></i>
                            <span class="truncate">
                              Gần
                              <strong class="text-[var(--text-primary)]">{{
                                prop.nearbyLandmarks[0].landmarkName || prop.nearbyLandmarks[0].name
                              }}</strong>
                              ({{
                                prop.nearbyLandmarks[0].distanceFormatted ||
                                  formatDistance(prop.nearbyLandmarks[0].distanceMeters)
                              }})
                            </span>
                          </div>
                        }

                        <div
                          class="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2"
                        >
                          <div>
                            <span class="text-xs text-[var(--text-muted)] block">Giá từ</span>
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
                                Liên hệ xem phòng
                              </span>
                            }
                          </div>

                          <a
                            [routerLink]="['/booking/properties', prop.slug]"
                            [queryParams]="stayQueryParams()"
                            data-testid="brand-property-cta"
                            class="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] transition-colors shrink-0 inline-flex items-center gap-1.5"
                          >
                            <span>Đặt phòng</span>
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
                Không Tìm Thấy Hồ Sơ Thương&nbsp;Hiệu
              </h1>
              <h2 class="sr-only">Điều hướng quay lại danh mục đối tác</h2>
              <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-8 text-center space-y-4">
                <p class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto text-pretty">
                  Thương hiệu bạn đang tìm có thể đã cập nhật đường dẫn hoặc chưa mở đặt phòng công&nbsp;khai.
                </p>
                <div>
                  <a
                    [routerLink]="['/booking/brands']"
                    [queryParams]="stayQueryParams()"
                    class="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors"
                  >
                    <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
                    <span>Quay lại danh sách thương hiệu</span>
                  </a>
                </div>
              </div>
            </section>
          }

          <!-- CALM SUBTLE PARTNER ONBOARDING FOOTER NOTE (DEMOTED FROM HERO) -->
          <aside
            data-testid="partner-onboarding-note"
            aria-label="Dành cho đơn vị vận hành lưu trú"
            class="pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--text-secondary)]"
          >
            <p class="text-pretty">
              Bạn đang vận hành khách sạn, resort hoặc chuỗi lưu trú và muốn kết nối đặt phòng trực&nbsp;tiếp?
            </p>
            <a
              routerLink="/auth/partner-register"
              data-testid="partner-onboarding-link"
              class="min-h-11 inline-flex items-center gap-1.5 font-semibold text-[var(--brand-primary)] hover:underline shrink-0"
            >
              <span>Đăng ký hợp tác dành cho chủ cơ sở</span>
              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
            </a>
          </aside>
        }
      </div>
    </div>
  `,
})
export class TenantBrandPageComponent implements OnInit {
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
        { label: 'Trang chủ', url: '/booking', icon: 'pi pi-home', isLast: false, queryParams: qp },
        {
          label: 'Thương hiệu & Hệ thống đối tác',
          url: '/booking/brands',
          icon: 'pi pi-star',
          isLast: true,
        },
      ];
    }
    return [
      { label: 'Trang chủ', url: '/booking', icon: 'pi pi-home', isLast: false, queryParams: qp },
      {
        label: 'Thương hiệu & Đối tác',
        url: '/booking/brands',
        icon: 'pi pi-star',
        isLast: false,
        queryParams: qp,
      },
      {
        label: this.activeBrand()?.name || 'Hồ sơ đối tác',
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
      { value: 'ALL', label: 'Tất cả' },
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
      if (!isSystemFallbackImageUrl(resolved)) {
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

            const fallbackDescription =
              normalizedProvinces.length > 0
                ? `Hệ thống lưu trú gồm ${b.totalProperties || properties.length} cơ sở tại ${normalizedProvinces.slice(0, 3).join(', ')}${normalizedProvinces.length > 3 ? ' và nhiều địa phương khác' : ''}, hỗ trợ đặt phòng linh hoạt trực\u00A0tuyến.`
                : `Hệ thống lưu trú gồm ${b.totalProperties || properties.length} cơ sở hoạt động, hỗ trợ đặt phòng linh hoạt trực\u00A0tuyến.`;

            const normalizedDescription = b.description?.trim()
              ? normalizeProseTo34Provinces(b.description)
              : fallbackDescription;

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

  formatBrandDescription(description?: string | null): string {
    return normalizeProseTo34Provinces(description);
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
    return formatCanonicalPropertyTypeLabel(type);
  }

  getPropertyPriceInfo(prop: PublicPropertyDto): BrandPropertyPriceDisplay {
    const stay = this.activeStay();
    const hourly = prop.hourlyStartingPrice ?? prop.hourlyPriceFrom ?? 0;
    const overnight = prop.overnightStartingPrice ?? prop.overnightPriceFrom ?? 0;
    const daily = prop.dailyStartingPrice ?? prop.dailyPriceFrom ?? 0;

    if (stay.rentalType === 'Hourly' && hourly > 0) {
      return { amount: hourly, unitLabel: '/ giờ' };
    }
    if (stay.rentalType === 'Overnight' && overnight > 0) {
      return { amount: overnight, unitLabel: '/ đêm qua đêm' };
    }
    if (daily > 0) {
      return { amount: daily, unitLabel: '/ đêm' };
    }

    const genericPrice = prop.startingPriceForSelectedMode || prop.startingPrice || 0;
    if (
      genericPrice > 0 &&
      !(hourly > 0 && genericPrice === hourly && prop.allowDailyBooking === false)
    ) {
      return { amount: genericPrice, unitLabel: '/ đêm' };
    }
    if (hourly > 0) {
      return { amount: hourly, unitLabel: '/ giờ' };
    }
    if (overnight > 0) {
      return { amount: overnight, unitLabel: '/ đêm qua đêm' };
    }
    return { amount: 0, unitLabel: '/ đêm' };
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
      ]) || 'Chưa công bố địa chỉ'
    );
  }

  formatDistance(meters?: number): string {
    if (!meters || meters <= 0) return 'Gần đây';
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
