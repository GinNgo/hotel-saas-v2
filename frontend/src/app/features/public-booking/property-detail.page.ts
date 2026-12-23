import { SavePropertyComponent } from './save-property.component';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, ParamMap, Params, Router } from '@angular/router';
import { SafeResourceUrl, Title } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest, of, Subscription, first, timeout } from 'rxjs';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { BreadcrumbItem } from '../../core/services/breadcrumb.utils';
import { PublicPropertyDto, PublicQuoteDto, PublicRoomTypeAvailabilityDto, RentalType, PropertyReviewsSummaryDto, GuestReviewDto } from '../../core/models/public-booking.model';
import { PublicStayContext, publicStayInterval, readPublicStay } from '../../core/models/public-stay-context';
import { hasQuoteTotal } from './public-quote.util';
import { BookingDatePickerComponent, BreadcrumbComponent, GalleryPhotoItem, PhotoGalleryModalComponent } from '../../shared';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { isSystemFallbackImageUrl, resolvePropertyGallery, resolveRoomThumbnail } from '../../core/utils';
import { getPropertyMonogram } from '../../core/utils/hotel-image.util';
import { environment } from '../../../environments/environment';
import {
  MapMarker,
  OsmTileMapComponent,
  isValidMapCoordinate,
} from '../../shared/components/google-map-picker/osm-tile-map.component';
import {
  formatBreakdownDescription,
  formatCanonicalPropertyTypeLabel,
  formatDedupedAddress,
  formatPropertyLocationBadge,
  isLiveSeededCatalogPropertySlug,
  normalizePublicDisplayName,
  resolveInvariantPropertyCardMedia,
  resolvePropertyCoordinates,
  translateLandmarkCategory,
} from './public-booking-display.util';

@Component({
  selector: 'app-property-detail',
  standalone: true,
  imports: [SavePropertyComponent, CommonModule, FormsModule, BreadcrumbComponent, PhotoGalleryModalComponent, BookingDatePickerComponent, VndCurrencyPipe, OsmTileMapComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-[var(--surface-canvas)] pt-2 sm:pt-4 pb-40 lg:pb-24 font-sans text-[var(--text-primary)]">
      <main class="max-w-7xl mx-auto px-4 sm:px-6 space-y-3 sm:space-y-4">
      <!-- 1. TOP NAV: BREADCRUMB -->
      <div class="pb-1.5 sm:pb-2 border-b border-[var(--border-subtle)]">
        <app-breadcrumb [compactOnMobile]="true" [customItems]="breadcrumbItems()" [showBackButton]="true" [backQueryParams]="returnQueryParams()" />
      </div>

      <!-- ALERT MESSAGE NẾU CÓ LỖI -->
      @if (error()) {
        <div role="alert" class="bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-fg)] p-4 rounded-2xl flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <i class="pi pi-exclamation-triangle text-[var(--status-danger-fg)]" aria-hidden="true"></i>
            <span class="text-xs sm:text-sm font-medium">{{ error() }}</span>
          </div>
          <button type="button" (click)="refresh()" class="min-h-11 px-4 py-1.5 rounded-xl bg-[var(--status-danger-fg)] text-[var(--surface-card)] text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0">
            Thử lại
          </button>
        </div>
      }

      @if (loading()) {
        <div
          role="status"
          data-testid="property-detail-skeleton"
          aria-label="Đang tải hồ sơ chỗ nghỉ"
          class="space-y-6 sm:space-y-8 animate-pulse"
        >
          <span class="sr-only">Đang tải hồ sơ chỗ nghỉ &amp; biểu giá…</span>
          <div class="space-y-3">
            <div class="flex items-center gap-2">
              <div class="h-5 w-24 rounded-full bg-[var(--surface-subtle)]"></div>
              <div class="h-5 w-28 rounded-full bg-[var(--surface-subtle)]"></div>
            </div>
            <div class="h-10 sm:h-12 w-3/4 max-w-xl rounded-2xl bg-[var(--surface-subtle)]"></div>
            <div class="h-4 w-2/3 max-w-md rounded-lg bg-[var(--surface-subtle)]"></div>
          </div>

          <div class="rounded-2xl sm:rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1.5 sm:p-2">
            <div class="grid grid-cols-1 md:grid-cols-4 gap-2">
              <div class="md:col-span-2 md:row-span-2 h-40 sm:h-52 md:h-[260px] rounded-xl sm:rounded-2xl bg-[var(--surface-subtle)]"></div>
              <div class="hidden md:block h-[126px] rounded-xl sm:rounded-2xl bg-[var(--surface-subtle)]"></div>
              <div class="hidden md:block h-[126px] rounded-xl sm:rounded-2xl bg-[var(--surface-subtle)]"></div>
              <div class="hidden md:block h-[126px] rounded-xl sm:rounded-2xl bg-[var(--surface-subtle)]"></div>
              <div class="hidden md:block h-[126px] rounded-xl sm:rounded-2xl bg-[var(--surface-subtle)]"></div>
            </div>
          </div>

          <div class="grid lg:grid-cols-3 gap-8 items-start pt-2">
            <div class="lg:col-span-2 space-y-6">
              <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-7 space-y-4">
                <div class="h-6 w-56 rounded-lg bg-[var(--surface-subtle)]"></div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div class="h-11 rounded-xl bg-[var(--surface-subtle)]"></div>
                  <div class="h-11 rounded-xl bg-[var(--surface-subtle)]"></div>
                  <div class="h-11 rounded-xl bg-[var(--surface-subtle)]"></div>
                  <div class="h-11 rounded-xl bg-[var(--surface-subtle)]"></div>
                </div>
                <div class="h-11 w-48 rounded-xl bg-[var(--surface-subtle)]"></div>
              </div>

              @for (idx of [1, 2]; track idx) {
                <div class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
                  <div class="flex flex-col sm:flex-row items-start gap-4">
                    <div class="w-full sm:w-44 h-32 rounded-2xl bg-[var(--surface-subtle)] shrink-0"></div>
                    <div class="flex-1 w-full space-y-3">
                      <div class="h-6 w-2/3 rounded-lg bg-[var(--surface-subtle)]"></div>
                      <div class="h-4 w-1/2 rounded-lg bg-[var(--surface-subtle)]"></div>
                      <div class="flex gap-2">
                        <div class="h-6 w-20 rounded-lg bg-[var(--surface-subtle)]"></div>
                        <div class="h-6 w-24 rounded-lg bg-[var(--surface-subtle)]"></div>
                      </div>
                    </div>
                  </div>
                </div>
              }
            </div>

            <div class="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-3xl p-6 space-y-4">
              <div class="h-6 w-40 rounded-lg bg-[var(--surface-subtle)]"></div>
              <div class="h-4 w-full rounded-lg bg-[var(--surface-subtle)]"></div>
              <div class="h-10 w-44 rounded-xl bg-[var(--surface-subtle)]"></div>
              <div class="h-12 w-full rounded-xl bg-[var(--surface-subtle)]"></div>
            </div>
          </div>
        </div>
      }

      @if (property(); as hotel) {
        <!-- 2. HOTEL HEADER: EDITORIAL TYPOGRAPHY & RATINGS -->
        <header class="flex flex-wrap lg:flex-nowrap items-center gap-x-6 gap-y-1 [overflow-wrap:anywhere]">
          <div class="flex-1 min-w-0 basis-full lg:basis-auto space-y-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <app-save-property class="order-last ml-auto" [property]="hotel" />
            @if (hotel.tenantBrandName) {
              <span class="text-xs font-extrabold text-[var(--brand-primary)] uppercase tracking-widest">
                {{ hotel.tenantBrandName }}
              </span>
              <span class="text-[var(--text-muted)]">&bull;</span>
            }
            <span
              data-testid="property-type-badge"
              class="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
            >
              {{ formatPropertyTypeLabel(hotel) }}
            </span>
            @if (hotel.starRating && hotel.starRating >= 3) {
              <span class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border border-[var(--status-warning-border)]">
                <i class="pi pi-star-fill text-xs text-amber-500" aria-hidden="true"></i>
                <span>{{ hotel.starRating }} sao</span>
              </span>
            }
          </div>

          <h1 class="font-display text-xl sm:text-3xl lg:text-4xl font-bold text-[var(--text-primary)] tracking-tight leading-[1.15] text-balance">
            {{ hotel.name }}
          </h1>

          <div class="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs sm:text-sm text-[var(--text-secondary)]">
            @if (formatLocationBadge(hotel); as locationBadge) {
              <span
                data-testid="property-location-badge"
                [class]="formatPropertyAddress(hotel).includes(locationBadge) ? 'max-sm:hidden' : ''" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--brand-primary-50)] text-[var(--brand-primary)] text-xs font-semibold"
              >
                <i class="pi pi-compass text-xs" aria-hidden="true"></i>
                <span>{{ locationBadge }}</span>
              </span>
            }
            <a
              [href]="googleMapsDirectionsUrl()"
              target="_blank"
              rel="noopener noreferrer"
              class="min-h-11 flex items-center gap-1.5 text-[var(--text-primary)] hover:text-[var(--brand-primary)] transition-colors group cursor-pointer"
              title="Xem vị trí & chỉ đường trên Google Maps"
            >
              <i class="pi pi-map-marker text-[var(--brand-primary)]" aria-hidden="true"></i>
              <span
                data-testid="property-hero-address"
                class="underline decoration-[var(--border-strong)] underline-offset-2 group-hover:decoration-[var(--brand-primary)]"
              >
                {{ formatPropertyAddress(hotel) }}
              </span>
              <i class="pi pi-external-link text-xs text-[var(--text-muted)] group-hover:text-[var(--brand-primary)]" aria-hidden="true"></i>
            </a>
          </div>
          </div>
          <div class="flex shrink-0 flex-wrap max-w-full items-center gap-x-4 gap-y-2">
            @if ((reviewsSummary()?.totalReviews ?? hotel.reviewCount) > 0 && (reviewsSummary()?.averageRating ?? hotel.ratingAverage) > 0) {
              <button type="button" (click)="scrollToSection('reviews-section-title')"
                data-testid="property-review-link"
                class="min-h-11 inline-flex items-center gap-2 text-sm text-[var(--text-primary)] hover:underline underline-offset-4">
                <span class="inline-flex items-center gap-1 rounded-lg rounded-bl-none px-2 py-1.5 bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] font-bold tabular-nums">
                  <i class="pi pi-star-fill text-xs" aria-hidden="true"></i>
                  {{ (reviewsSummary()?.averageRating ?? hotel.ratingAverage) | number:'1.1-1' }}
                </span>
                <span>{{ reviewsSummary()?.totalReviews ?? hotel.reviewCount }} đánh giá xác thực</span>
                <i class="pi pi-angle-right text-[var(--brand-primary)]" aria-hidden="true"></i>
              </button>
            } @else if (!reviewsLoading()) {
              <p class="text-xs text-[var(--text-muted)]">Chưa có đánh giá</p>
            }
            <button type="button" (click)="scrollToSection('location-map-title')"
              class="min-h-11 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)] hover:underline underline-offset-4">
              <i class="pi pi-map" aria-hidden="true"></i>Bản đồ
            </button>
          </div>
          @if (rooms().length) {
            <button type="button" (click)="scrollToRoomsSection()"
              class="hidden lg:inline-flex items-center justify-center gap-2 px-5 min-h-12 text-sm rounded-xl font-bold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] hover:bg-[var(--brand-primary-hover)]">
              Chọn phòng <i class="pi pi-angle-down" aria-hidden="true"></i>
            </button>
          }
        </header>

        <!-- 3. HONEST EDITORIAL GALLERY MOSAIC (NO STOCK PLACEHOLDERS) -->
        <section aria-label="Bộ sưu tập ảnh chỗ nghỉ" class="rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm border border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
          @if (propertyGalleryUrls(hotel); as galleryUrls) {
            @if (galleryUrls.length > 0) {
              <div
                data-testid="property-gallery-grid"
                class="grid grid-cols-1 gap-2 p-1.5 sm:p-2"
                [ngClass]="{
                  'md:grid-cols-12 md:gap-2.5': galleryUrls.length === 1,
                  'md:grid-cols-2': galleryUrls.length === 2,
                  'md:grid-cols-3': galleryUrls.length === 3,
                  'md:grid-cols-4': galleryUrls.length >= 4
                }"
              >
                @if (galleryUrls.length <= 1) {
                  <button
                    type="button"
                    data-testid="hero-photo-container"
                    (click)="openGallery(0)"
                    aria-label="Phóng to ảnh cơ sở"
                    class="relative md:col-span-8 h-40 sm:h-52 md:h-[260px] rounded-xl sm:rounded-2xl overflow-hidden group cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                  >
                    <img
                      [src]="galleryUrls[0]"
                      [alt]="hotel.name"
                      (error)="onImageError(galleryUrls[0])"
                      width="800"
                      height="260"
                      loading="eager"
                      decoding="sync"
                      fetchpriority="high"
                      class="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500"
                    />
                    <span
                      data-testid="single-photo-zoom-hint"
                      aria-hidden="true"
                      class="pointer-events-none absolute bottom-3 right-3 w-9 h-9 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                    >
                      <i class="pi pi-search-plus text-xs" aria-hidden="true"></i>
                    </span>
                  </button>
                } @else {
                  <button
                    type="button"
                    (click)="openGallery(0)"
                    [class]="galleryUrls.length === 2
                      ? 'relative h-40 sm:h-52 md:h-[260px] rounded-xl sm:rounded-2xl overflow-hidden group cursor-pointer text-left focus-visible:outline-[var(--focus-ring)]'
                      : 'relative md:col-span-2 md:row-span-2 h-40 sm:h-52 md:h-[260px] rounded-xl sm:rounded-2xl overflow-hidden group cursor-pointer text-left focus-visible:outline-[var(--focus-ring)]'"
                    aria-label="Xem ảnh chính cơ sở"
                  >
                    <img
                      [src]="galleryUrls[0]"
                      [alt]="hotel.name"
                      (error)="onImageError(galleryUrls[0])"
                      width="800"
                      height="260"
                      loading="eager"
                      decoding="sync"
                      fetchpriority="high"
                      class="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500"
                    />
                    <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"></div>
                    <!-- Mobile photo counter positioned top-right to keep bottom-right clear of AI FAB at 390x844 -->
                    <span
                      data-testid="mobile-gallery-count-pill"
                      class="sm:hidden absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md text-white text-xs font-semibold border border-white/20 tabular-nums"
                    >
                      1 / {{ galleryUrls.length }} ảnh
                    </span>
                    <div class="absolute bottom-3 left-3 right-3 flex items-center justify-end gap-2 text-white">
                      <span
                        data-testid="desktop-gallery-view-all-pill"
                        class="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-black/60 px-3 py-1.5 rounded-lg tabular-nums"
                      >
                        <i class="pi pi-images text-xs" aria-hidden="true"></i>
                        <span>Xem tất cả {{ galleryUrls.length }} ảnh</span>
                      </span>
                    </div>
                  </button>
                }

                @if (galleryUrls.length === 1) {
                  <div
                    data-testid="single-photo-highlights"
                    class="hidden md:flex md:col-span-4 h-[260px] rounded-xl sm:rounded-2xl bg-[var(--surface-card)] p-4 flex-col justify-between gap-2.5"
                  >
                    <div class="space-y-2 min-w-0">
                      <div class="text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                        Điểm nổi bật tại cơ sở
                      </div>
                      <ul class="space-y-1.5 text-xs text-[var(--text-secondary)]">
                        <li class="flex items-start gap-2">
                          <i class="pi pi-clock text-[var(--brand-primary)] text-xs mt-0.5 shrink-0" aria-hidden="true"></i>
                          <span class="tabular-nums text-pretty">Nhận phòng từ {{ formatTimeHm(hotel.checkInTime, '14:00') }} &middot; Trả phòng trước {{ formatTimeHm(hotel.checkOutTime, '12:00') }}</span>
                        </li>
                        <li class="flex items-start gap-2">
                          <i class="pi pi-calendar text-[var(--brand-primary)] text-xs mt-0.5 shrink-0" aria-hidden="true"></i>
                          <span class="text-pretty">{{ supportedModesSummary() }}</span>
                        </li>
                        @if (nearestLandmarkSummary(hotel); as landmarkFact) {
                          <li class="flex items-start gap-2">
                            <i class="pi pi-compass text-[var(--brand-primary)] text-xs mt-0.5 shrink-0" aria-hidden="true"></i>
                            <span class="tabular-nums text-pretty">{{ landmarkFact }}</span>
                          </li>
                        }
                        <li class="flex items-start gap-2">
                          <i class="pi pi-star text-[var(--brand-primary)] text-xs mt-0.5 shrink-0" aria-hidden="true"></i>
                          <span class="tabular-nums text-pretty">{{ verifiedRatingHighlight(hotel) }}</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      (click)="scrollToRoomsSection()"
                      class="min-h-11 w-full px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                    >
                      <span>Xem hạng phòng &amp; biểu giá</span>
                      <i class="pi pi-arrow-down text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                    </button>
                  </div>
                }

                @for (auxUrl of galleryUrls.slice(1, 5); track auxUrl; let auxIdx = $index) {
                  <button
                    type="button"
                    (click)="openGallery(auxIdx + 1)"
                    [class]="galleryUrls.length === 2
                      ? 'relative hidden md:block h-[260px] rounded-xl sm:rounded-2xl overflow-hidden group cursor-pointer text-left focus-visible:outline-[var(--focus-ring)]'
                      : (galleryUrls.length === 4 && auxIdx === 0
                        ? 'relative hidden md:block md:col-span-2 h-[126px] rounded-xl sm:rounded-2xl overflow-hidden group cursor-pointer text-left focus-visible:outline-[var(--focus-ring)]'
                        : 'relative hidden md:block h-[126px] rounded-xl sm:rounded-2xl overflow-hidden group cursor-pointer text-left focus-visible:outline-[var(--focus-ring)]')"
                    [attr.aria-label]="'Xem ảnh ' + (auxIdx + 2)"
                  >
                    <img
                      [src]="auxUrl"
                      [alt]="hotel.name + ' - Ảnh ' + (auxIdx + 2)"
                      (error)="onImageError(auxUrl)"
                      width="400"
                      height="126"
                      class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    @if (auxIdx === 3 && galleryUrls.length > 5) {
                      <span class="absolute bottom-2 right-2 bg-black/70 rounded-lg text-white px-3 py-2 text-xs font-bold">
                        +{{ galleryUrls.length - 5 }} ảnh
                      </span>
                    }
                  </button>
                }
              </div>
            } @else {
              <div
                data-testid="hero-monogram-fallback"
                class="h-40 sm:h-52 flex flex-col items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)] p-6 text-center gap-2.5"
              >
                <span
                  data-testid="hero-monogram-badge"
                  class="w-12 h-12 rounded-2xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-display text-base font-bold tracking-wider flex items-center justify-center shrink-0 border border-[var(--border-subtle)]"
                  aria-hidden="true"
                >
                  {{ getHotelMonogram(hotel) }}
                </span>
                <div class="space-y-0.5">
                  <p class="text-sm font-semibold text-[var(--text-primary)]">Cơ sở chưa tải lên hình ảnh thực tế</p>
                  <p class="text-xs text-[var(--text-muted)]">Thông tin hạng phòng, lịch trống và báo giá bên dưới được đồng bộ trực tiếp từ hệ thống.</p>
                </div>
              </div>
            }
          }
        </section>

        <!-- 4. MAIN CONTENT (2 COLUMNS: LEFT ROOMS & POLICIES / RIGHT STICKY QUOTE) -->
        <div class="grid lg:grid-cols-3 gap-5 lg:gap-7 items-start pt-0">
          <!-- CỘT TRÁI: STAY BAR & ROOM LIST (2 CỘT) -->
          <div class="lg:col-span-2 min-w-0 space-y-4">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <h2 id="rooms-title" tabindex="-1" class="scroll-mt-24 font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                  Chọn hạng phòng
                </h2>
                @if (rooms().length > 0 && !stayDirtySinceCheck() && !availabilityLoading()) {
                  <span class="text-xs font-semibold text-[var(--text-secondary)] bg-[var(--surface-subtle)] px-3 py-1 rounded-full border border-[var(--border-subtle)] tabular-nums">
                    {{ rooms().length }} hạng phù hợp
                  </span>
                }
              </div>
                  @if (selectedRoom(); as selected) {
                    @if (selected.amenities?.length) {
                      <div data-testid="selected-room-features" class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)] lg:hidden">
                        <span class="font-semibold [overflow-wrap:anywhere]">{{ selected.name || selected.roomTypeName || selected.code }}</span>
                        @for (feature of (selected.amenities || []).slice(0, 3); track $index) {
                          <span class="inline-flex items-center gap-1 [overflow-wrap:anywhere]"><i aria-hidden="true" class="pi pi-check text-[var(--brand-primary)]"></i>{{ feature }}</span>
                        }
                      </div>
                    }
                  }
            <!-- COMPACT 1-LINE STAY SUMMARY BAR / INLINE EDITOR -->
            @if (!isStayEditorOpen()) {
              <section
                data-testid="stay-summary-bar"
                aria-label="Tóm tắt lịch lưu trú"
                class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
              >
                <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--text-primary)] min-w-0">
                  <span data-testid="stay-summary-mode" class="inline-flex items-center gap-1.5 font-bold text-[var(--brand-primary)] shrink-0">
                    <i class="pi pi-calendar-clock text-xs" aria-hidden="true"></i>
                    <span>{{ stayModeLabel() }}</span>
                  </span>
                  <span class="text-[var(--border-strong)]" aria-hidden="true">&bull;</span>
                  <span data-testid="stay-summary-window" class="font-semibold tabular-nums truncate">{{ stayWindowSummary() }}</span>
                  <span class="hidden sm:inline text-[var(--border-strong)]" aria-hidden="true">&bull;</span>
                  <span data-testid="stay-summary-guests" class="font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">{{ stayGuestsSummary() }}</span>
                </div>

                <button
                  type="button"
                  data-testid="toggle-stay-editor-btn"
                  [attr.aria-expanded]="isStayEditorOpen()"
                  (click)="toggleStayEditor()"
                  class="min-h-11 px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-xs font-bold text-[var(--brand-primary)] inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <i class="pi pi-sliders-h text-xs" aria-hidden="true"></i>
                  <span>Đổi lịch &amp; khách</span>
                </button>
              </section>
            } @else {
              <section
                data-testid="stay-editor-panel"
                class="bg-[var(--surface-card)] rounded-3xl border border-[var(--border-subtle)] shadow-xs p-4 sm:p-6 space-y-4"
                aria-labelledby="stay-title"
              >
                <div class="flex items-center justify-between gap-3 pb-2.5 border-b border-[var(--border-subtle)]">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-9 h-9 rounded-xl bg-[var(--surface-subtle)] text-[var(--brand-primary)] flex items-center justify-center font-bold text-sm shrink-0">
                      <i class="pi pi-calendar-clock" aria-hidden="true"></i>
                    </div>
                    <div class="min-w-0">
                      <h2 id="stay-title" class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] text-balance">Chọn Lịch &amp; Kiểm Tra Phòng Trống</h2>
                      <p class="text-xs text-[var(--text-muted)] text-pretty">Kiểm tra phòng trống và báo giá trực tiếp từ cơ&nbsp;sở</p>
                    </div>
                  </div>

                  <div class="hidden sm:flex items-center gap-1.5 text-xs text-[var(--text-secondary)] shrink-0">
                    <i class="pi pi-check-circle text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>Khóa phòng tự động</span>
                  </div>
                </div>

                <!-- Mode tabs & guest stepper -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span class="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                      Hình thức thuê
                    </span>
                    <div
                      data-testid="stay-mode-tabs"
                      role="group"
                      aria-label="Hình thức thuê"
                      class="flex flex-wrap gap-2"
                    >
                      @for (mode of supportedModes(); track mode) {
                        <button
                          type="button"
                          (click)="updateStay('rentalType', mode)"
                          [attr.aria-pressed]="stay().rentalType === mode"
                          class="min-h-11 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer text-left"
                          [class.bg-[var(--brand-primary)]]="stay().rentalType === mode"
                          [class.text-[var(--brand-primary-fg)]]="stay().rentalType === mode"
                          [class.border-[var(--brand-primary)]]="stay().rentalType === mode"
                          [class.bg-[var(--surface-canvas)]]="stay().rentalType !== mode"
                          [class.text-[var(--text-primary)]]="stay().rentalType !== mode"
                          [class.border-[var(--border-strong)]]="stay().rentalType !== mode"
                        >
                          <span class="block">
                            {{ mode === 'Daily' ? 'Theo ngày' : mode === 'Hourly' ? 'Theo giờ' : 'Qua đêm' }}
                          </span>
                          <span
                            class="block text-xs font-medium opacity-90 tabular-nums"
                          >
                            {{ mode === 'Daily' ? 'Nhận ' + formatTimeHm(hotel.checkInTime, '14:00') + ' - Trả ' + formatTimeHm(hotel.checkOutTime, '12:00') : mode === 'Hourly' ? 'Linh hoạt theo giờ' : formatTimeHm(hotel.overnightCheckInTime, '21:00') + ' - ' + formatTimeHm(hotel.overnightCheckOutTime, '10:00') }}
                          </span>
                        </button>
                      }
                    </div>
                  </div>

                  <div>
                    <label for="stay-guests" class="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                      Số khách (một phòng)
                    </label>
                    <div
                      class="flex items-center border border-[var(--border-strong)] rounded-xl px-0.5 min-h-11 bg-[var(--surface-canvas)] hover:border-[var(--brand-primary)] transition-colors"
                      role="group"
                      aria-label="Số khách (một phòng)"
                    >
                      <button
                        type="button"
                        data-testid="stay-guests-decrease"
                        (click)="adjustGuests(-1)"
                        [disabled]="stay().guests <= 1"
                        aria-label="Giảm số khách"
                        class="min-w-11 min-h-11 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] font-bold flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        -
                      </button>
                      <output
                        id="stay-guests"
                        aria-label="Số khách (một phòng)"
                        aria-live="polite"
                        aria-atomic="true"
                        class="flex-1 text-center text-xs sm:text-sm font-semibold text-[var(--text-primary)] whitespace-nowrap px-2 tabular-nums"
                      >
                        {{ stay().guests }} khách
                      </output>
                      <button
                        type="button"
                        data-testid="stay-guests-increase"
                        (click)="adjustGuests(1)"
                        [disabled]="stay().guests >= 20"
                        aria-label="Tăng số khách"
                        class="min-w-11 min-h-11 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] font-bold flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div class="sm:col-span-2">
                    <app-booking-date-picker
                      [rentalType]="stay().rentalType"
                      [compact]="true"
                      [showCaptions]="false"
                      [checkInDate]="stay().checkInDate"
                      [checkOutDate]="stay().checkOutDate"
                      [checkInTime]="stay().checkInTime"
                      [durationHours]="stay().durationHours"
                      [checkInTimeHint]="formatTimeHm(hotel.checkInTime, '14:00')"
                      [checkOutTimeHint]="stay().rentalType === 'Overnight' ? formatTimeHm(hotel.overnightCheckOutTime, '10:00') : formatTimeHm(hotel.checkOutTime, '12:00')"
                      [overnightWindowHint]="formatTimeHm(hotel.overnightCheckInTime, '21:00') + ' - ' + formatTimeHm(hotel.overnightCheckOutTime, '10:00')"
                      (checkInDateChange)="updateStay('checkInDate', $event)"
                      (checkOutDateChange)="updateStay('checkOutDate', $event)"
                      (checkInTimeChange)="updateStay('checkInTime', $event)"
                      (durationHoursChange)="onDurationHoursChange($event)"
                    />
                  </div>
                </div>

                <!-- Note -->
                <div class="p-3 rounded-xl bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)] flex items-center gap-2">
                  <i class="pi pi-clock text-[var(--brand-primary)]" aria-hidden="true"></i>
                  <span class="tabular-nums">Giờ Việt Nam &bull; nhận {{ formatTimeHm(hotel.checkInTime, '14:00') }} / trả {{ formatTimeHm(hotel.checkOutTime, '12:00') }} theo cấu hình cơ sở. Tồn phòng được kiểm tra trực tiếp.</span>
                </div>

                <!-- Editor actions -->
                <div class="flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    (click)="checkAvailability()"
                    [disabled]="loading() || availabilityLoading()"
                    class="w-full sm:w-auto min-h-11 px-6 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:cursor-not-allowed"
                  >
                    @if (availabilityLoading()) {
                      <i class="pi pi-spin pi-spinner text-sm" aria-hidden="true"></i>
                      <span>Đang cập nhật giá…</span>
                    } @else {
                      <i class="pi pi-search text-sm" aria-hidden="true"></i>
                      <span>Cập nhật giá</span>
                    }
                  </button>

                  <button
                    type="button"
                    data-testid="toggle-stay-editor-btn"
                    [attr.aria-expanded]="isStayEditorOpen()"
                    (click)="toggleStayEditor()"
                    class="w-full sm:w-auto min-h-11 px-4 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <i class="pi pi-chevron-up text-xs" aria-hidden="true"></i>
                    <span>Thu gọn</span>
                  </button>
                </div>
              </section>
            }

            <!-- ROOMS LISTING -->
            <section aria-labelledby="rooms-title" class="space-y-3">
              @if (rooms().length > 0) {
                <!-- Chính sách giữ chỗ & hủy phòng minh bạch (hiển thị 1 lần cho toàn bộ hạng phòng) -->
                <div
                  data-testid="room-policy-badges"
                  class="p-2.5 sm:p-3 rounded-xl bg-[var(--surface-subtle)] space-y-1 text-xs"
                >
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success-fg)] font-semibold">
                      <i class="pi pi-clock text-xs" aria-hidden="true"></i>
                      <span>Giữ phòng tạm thời 15 phút</span>
                    </span>
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-card)] text-[var(--text-primary)] font-semibold">
                      <i class="pi pi-shield text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                      <span>Miễn phí hủy trước {{ freeCancellationHours() }} giờ</span>
                    </span>
                  </div>
                  <p class="text-xs text-[var(--text-secondary)]">
                    Phí hủy muộn {{ lateCancellationFeePercent() }}% &bull; Hủy lượt giữ phòng chưa thanh toán 0đ &bull; Xem trước phí hủy theo chính sách cơ sở
                  </p>
                </div>
              }

              @if (availabilityLoading() && rooms().length > 0) {
                <div
                  role="status"
                  data-testid="rooms-refreshing-indicator"
                  class="bg-[var(--surface-subtle)] rounded-2xl px-4 py-3 border border-[var(--border-subtle)] flex items-center gap-2.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  <i class="pi pi-spin pi-spinner text-sm text-[var(--brand-primary)]" aria-hidden="true"></i>
                  <span>Đang cập nhật phòng trống và báo giá theo lịch mới…</span>
                </div>
              } @else if (availabilityLoading()) {
                <div role="status" class="bg-[var(--surface-card)] rounded-3xl p-10 border border-[var(--border-subtle)] text-center flex flex-col items-center gap-2 shadow-sm">
                  <i class="pi pi-spin pi-spinner text-2xl text-[var(--brand-primary)]" aria-hidden="true"></i>
                  <p class="text-xs font-medium text-[var(--text-muted)]">Đang đối soát tình trạng phòng từ cơ sở…</p>
                </div>
              } @else if (stayDirtySinceCheck() && !isRecheckScheduled() && !availabilityLoading()) {
                <div
                  data-testid="stay-changed-recheck-notice"
                  class="bg-[var(--status-warning-bg)] p-6 sm:p-8 rounded-3xl border border-[var(--status-warning-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
                >
                  <div class="space-y-1">
                    <p class="text-sm font-bold text-[var(--status-warning-fg)]">Lịch lưu trú hoặc số khách đã thay đổi</p>
                    <p class="text-xs text-[var(--status-warning-fg)]">
                      Bấm kiểm tra lại để cập nhật danh sách phòng trống và tính lại báo giá cho lịch mới.
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="checkAvailability()"
                    class="min-h-11 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-xs"
                  >
                    <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
                    <span>Kiểm tra lại phòng trống</span>
                  </button>
                </div>
              } @else if (availabilityChecked() && rooms().length === 0) {
                <div class="bg-[var(--surface-card)] p-10 rounded-3xl border border-[var(--border-subtle)] text-center space-y-2 shadow-sm">
                  <i class="pi pi-calendar-times text-4xl text-[var(--text-muted)]" aria-hidden="true"></i>
                  <p class="text-sm font-bold text-[var(--text-primary)]">Không có phòng phù hợp lịch và số khách đã chọn.</p>
                  <p class="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                    Hãy thử đổi khoảng thời gian nhận/trả phòng hoặc giảm bớt số lượng khách để tìm kiếm các lựa chọn phòng trống khác.
                  </p>
                </div>
              }

              @if (autoSwitchedRoomNotice(); as roomNotice) {
                <div
                  role="status"
                  data-testid="auto-switched-room-notice"
                  class="bg-[var(--status-info-bg)] text-[var(--status-info-fg)] border border-[var(--status-info-border)] px-4 py-3 rounded-2xl flex items-center gap-2.5 text-xs font-medium shadow-2xs"
                >
                  <i class="pi pi-info-circle text-sm shrink-0" aria-hidden="true"></i>
                  <span>{{ roomNotice }}</span>
                </div>
              }

              @for (room of rooms(); track room.roomTypeId) {
                <article
                  class="p-3.5 sm:p-4 bg-[var(--surface-card)] rounded-2xl border transition-all space-y-4 shadow-2xs"
                  [class.border-[var(--brand-primary)]]="selectedRoom()?.roomTypeId === room.roomTypeId"
                  [class.ring-1]="selectedRoom()?.roomTypeId === room.roomTypeId"
                  [class.ring-[var(--brand-primary)]]="selectedRoom()?.roomTypeId === room.roomTypeId"
                  [class.border-[var(--border-subtle)]]="selectedRoom()?.roomTypeId !== room.roomTypeId"
                >
                  <div class="flex flex-col sm:flex-row items-start gap-4">
                    <div class="w-full sm:w-40 h-40 sm:h-32 rounded-xl overflow-hidden shrink-0 bg-[var(--surface-subtle)]">
                      @if (getRoomPhoto(room, $index); as roomPhotoUrl) {
                        <button type="button" (click)="openRoomGallery(room, roomPhotoUrl)"
                          data-testid="room-photo-zoom"
                          [attr.aria-label]="'Phóng to ảnh ' + (room.name || room.roomTypeName || 'phòng')"
                          class="relative block w-full h-full cursor-zoom-in group">
                          <img [src]="roomPhotoUrl" [alt]="room.name || room.roomTypeName"
                            (error)="onImageError(roomPhotoUrl)" width="176" height="128" loading="lazy"
                            class="w-full h-full object-cover motion-safe:group-hover:scale-105 transition-transform duration-500" />
                          <i class="pi pi-search-plus absolute right-2 bottom-2 p-2 rounded-lg bg-black/60 text-white" aria-hidden="true"></i>
                        </button>
                      } @else {
                        <div
                          data-testid="room-monogram-fallback"
                          class="w-full h-full flex flex-col items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)] gap-1.5 p-3 text-center"
                        >
                          <span
                            data-testid="room-monogram-badge"
                            class="w-10 h-10 rounded-xl bg-[var(--brand-primary-50)] text-[var(--brand-primary)] font-display text-xs font-bold tracking-wider flex items-center justify-center shrink-0"
                            aria-hidden="true"
                          >
                            {{ getRoomMonogram(room) }}
                          </span>
                          <span class="text-xs font-medium text-[var(--text-secondary)]">Chưa có ảnh phòng</span>
                        </div>
                      }
                    </div>
                    <div class="flex-1 min-w-0 w-full space-y-2 [overflow-wrap:anywhere]">
                      <div class="flex items-center gap-2 flex-wrap">
                        <h3 class="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                          {{ room.name || room.roomTypeName }}
                        </h3>
                        <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] tabular-nums">
                          Còn {{ room.availableRoomsCount ?? room.availableRooms }} phòng trống
                        </span>
                      </div>
                      <p class="text-sm text-[var(--text-secondary)] flex flex-wrap items-center gap-1.5">
                        @if (room.maxGuests || room.maxOccupancy) {
                          <span class="inline-flex items-center gap-1">
                            <i class="pi pi-users text-[var(--text-muted)]" aria-hidden="true"></i>
                            <span>{{ room.maxGuests || room.maxOccupancy }} khách</span>
                          </span>
                        }
                        @if (room.areaSqm || room.squareMeters) {
                          <span>&bull;</span>
                          <span>{{ room.areaSqm || room.squareMeters }} m²</span>
                        }
                        @if (room.bedConfiguration || room.bedType) {
                          <span>&bull;</span>
                          <span>{{ room.bedConfiguration || room.bedType }}</span>
                        }
                      </p>
                      @if (room.amenities?.length || room.description) {
                        <details class="text-sm">
                          <summary class="inline-flex items-center gap-2 cursor-pointer min-h-11 text-[var(--brand-primary)] font-semibold hover:underline">
                            <i class="pi pi-info-circle text-xs" aria-hidden="true"></i>
                            {{ room.amenities?.length ? 'Xem tiện nghi (' + room.amenities.length + ')' : 'Chi tiết phòng' }}
                          </summary>
                          @if (room.description) {
                            <p class="text-[var(--text-secondary)] mb-2">{{ room.description }}</p>
                          }
                          <ul class="flex flex-wrap gap-2 text-[var(--text-secondary)]">
                            @for (amenity of room.amenities; track $index) {
                              <li class="inline-flex items-center gap-1.5"><i class="pi pi-check text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>{{ amenity }}</li>
                            }
                          </ul>
                        </details>
                      }
                    </div>
                  </div>
                  <div class="pt-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="min-w-0 space-y-1">
                      @if (!stayDirtySinceCheck() && !availabilityLoading()) {
                        @if (quote()?.roomTypeId === room.roomTypeId && !quoteExpired()) {
                          <div data-testid="room-quoted-total" class="flex flex-wrap items-baseline gap-x-2">
                            <span class="text-lg font-bold tabular-nums">{{ quote()?.totalAmount | vndCurrency }}</span>
                            <span class="text-xs text-[var(--text-secondary)]">{{ stayTotalClarityLabel() }}</span>
                          </div>
                        }
                        @if (startingPrice(room); as basePrice) {
                          <p class="text-xs text-[var(--text-muted)] tabular-nums">
                            Giá cơ bản {{ basePrice | vndCurrency }}
                            <span data-testid="room-base-price-unit">{{ roomPriceUnit(room) }}</span>
                          </p>
                        } @else if (room.calculatedQuoteTotal > 0 && quote()?.roomTypeId !== room.roomTypeId) {
                          <p class="text-sm font-medium tabular-nums">Tạm tính cả kỳ nghỉ {{ room.calculatedQuoteTotal | vndCurrency }}</p>
                        } @else if (quote()?.roomTypeId !== room.roomTypeId) {
                          <p class="text-sm text-[var(--text-muted)]">Báo giá theo lịch</p>
                        }
                      }
                    </div>
                    <button
                      type="button"
                      (click)="onUserSelectRoom(room)"
                      [attr.aria-pressed]="selectedRoom()?.roomTypeId === room.roomTypeId"
                      [attr.aria-label]="(selectedRoom()?.roomTypeId === room.roomTypeId ? 'Đang chọn hạng phòng này' : 'Chọn phòng & xem báo giá') + ' · ' + (room.name || room.roomTypeName || room.code || '')"
                      [disabled]="availabilityLoading() || stayDirtySinceCheck()"
                      class="min-h-11 sm:shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                      [class.bg-[var(--brand-primary)]]="selectedRoom()?.roomTypeId === room.roomTypeId"
                      [class.text-[var(--brand-primary-fg)]]="selectedRoom()?.roomTypeId === room.roomTypeId"
                      [class.shadow-sm]="selectedRoom()?.roomTypeId === room.roomTypeId"
                      [class.bg-[var(--surface-subtle)]]="selectedRoom()?.roomTypeId !== room.roomTypeId"
                      [class.text-[var(--text-primary)]]="selectedRoom()?.roomTypeId !== room.roomTypeId"
                      [class.border]="selectedRoom()?.roomTypeId !== room.roomTypeId"
                      [class.border-[var(--border-strong)]]="selectedRoom()?.roomTypeId !== room.roomTypeId"
                    >
                      @if (selectedRoom()?.roomTypeId === room.roomTypeId) {
                        <i class="pi pi-check-circle text-xs text-[var(--brand-primary-fg)]" aria-hidden="true"></i>
                        <span>Đang chọn hạng phòng này</span>
                      } @else {
                        <span>Chọn phòng &amp; xem báo giá</span>
                        <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                      }
                    </button>
                  </div>
                  @if (selectedRoom(); as chosen) {
                    @if (chosen.roomTypeId !== room.roomTypeId && availabilityChecked() && !stayDirtySinceCheck() && !availabilityLoading()) {
                      @let comparing = comparison()?.room === room;
                      <div class="border-t border-[var(--border-subtle)] text-sm text-[var(--text-primary)]">
                        <button type="button" data-testid="compare-room"
                          class="min-h-11 text-[var(--brand-primary)] font-semibold hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:-outline-offset-2 mb-1"
                          [attr.aria-expanded]="comparing"
                          [attr.aria-label]="(comparing ? 'Ẩn so sánh' : 'So sánh tổng giá') + ' · ' + (room.name || room.roomTypeName || room.code) + ' và ' + (chosen.name || chosen.roomTypeName || chosen.code)"
                          (click)="comparing ? clearComparison() : compareRoom(room)">
                          {{ comparing ? 'Ẩn so sánh' : 'So sánh tổng giá với phòng đang chọn' }}
                        </button>
                        <div role="status" aria-atomic="true">
                          @if (comparing) {
                            <div data-testid="room-comparison" class="pb-2 space-y-2">
                              <p class="text-xs text-[var(--text-secondary)] tabular-nums">Tổng tiền · {{ stayWindowSummary() }} · {{ stayGuestsSummary() }}</p>
                              @if (quoteInterval(); as interval) {
                                <p class="text-xs text-[var(--text-secondary)] tabular-nums">
                                  Nhận {{ interval.startAtUtc | date:'HH:mm dd/MM':'+0700' }} · Trả {{ interval.endAtUtc | date:'HH:mm dd/MM':'+0700' }}
                                </p>
                              }
                              <dl class="grid grid-cols-2 gap-x-3 gap-y-1 [overflow-wrap:anywhere]">
                                <dt>{{ chosen.name || chosen.roomTypeName || chosen.code }} (đang chọn)</dt>
                                <dd class="row-start-2 col-start-1 font-bold tabular-nums">
                                  @if (quoteLoading()) {
                                    Đang lấy báo giá…
                                  } @else if (quote() && !quoteExpired()) {
                                    {{ quote()?.totalAmount | vndCurrency }}
                                  } @else {
                                    {{ quoteExpired() ? 'Báo giá hết hạn' : 'Chưa có báo giá' }}
                                    <button type="button" class="block min-h-11 underline text-[var(--brand-primary)]" (click)="refreshSelectedQuote()">Lấy lại giá phòng đang chọn</button>
                                  }
                                </dd>
                                <dt class="col-start-2 row-start-1">{{ room.name || room.roomTypeName || room.code }}</dt>
                                <dd class="row-start-2 col-start-2 font-bold tabular-nums">
                                  @if (comparison()?.pending) {
                                    Đang lấy báo giá…
                                  } @else if (comparison()?.price; as alternative) {
                                    {{ alternative.totalAmount | vndCurrency }}
                                  } @else {
                                    {{ comparison()?.expired ? 'Báo giá hết hạn' : 'Chưa có báo giá' }}
                                    <button type="button" class="block min-h-11 underline text-[var(--brand-primary)]" (click)="compareRoom(room)">Thử lại</button>
                                  }
                                </dd>
                              </dl>
                              @if (comparison()?.price) {
                                <button type="button" data-testid="choose-compared-room"
                                  class="min-h-11 w-full px-3 py-2 border border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold rounded-xl"
                                  (click)="onUserSelectRoom(room)">
                                  Chọn {{ room.name || room.roomTypeName || room.code }}
                                </button>
                              }
                            </div>
                          }
                        </div>
                      </div>
                    }
                  }
                </article>
              }
            </section>

            <!-- VỊ TRÍ & BẢN ĐỒ -->
            <section
              class="p-6 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-3xl space-y-5 shadow-2xs"
              aria-labelledby="location-map-title"
            >
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-10 h-10 shrink-0 rounded-2xl bg-[var(--status-success-bg)] text-[var(--status-success-fg)] flex items-center justify-center font-bold text-lg border border-[var(--status-success-border)]">
                    <i class="pi pi-map" aria-hidden="true"></i>
                  </div>
                  <div class="min-w-0">
                    <h2 tabindex="-1" id="location-map-title" class="scroll-mt-24 font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                      Vị trí &amp; bản đồ
                    </h2>
                    <p class="text-xs text-[var(--text-muted)]" data-testid="property-location-address">
                      {{ formatPropertyAddress(hotel) }}
                    </p>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  @if (hotel.latitude && hotel.longitude) {
                    <button
                      type="button"
                      data-testid="copy-coordinates-btn"
                      (click)="copyCoordinates(hotel.latitude, hotel.longitude)"
                      class="min-h-11 px-3 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      [attr.aria-label]="'Sao chép tọa độ GPS ' + formatCoordinate(hotel.latitude) + ', ' + formatCoordinate(hotel.longitude)"
                      title="Sao chép tọa độ GPS"
                    >
                      <i class="pi pi-compass text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      <span class="font-mono tabular-nums text-[var(--text-primary)]">{{ formatCoordinate(hotel.latitude) }}, {{ formatCoordinate(hotel.longitude) }}</span>
                      <span class="text-[var(--border-strong)]" aria-hidden="true">|</span>
                      <span class="font-sans font-semibold text-[var(--brand-primary)]">{{ copiedCoordinates() ? 'Đã sao chép!' : 'Sao chép' }}</span>
                    </button>
                  }
                  <a
                    [href]="googleMapsDirectionsUrl()"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="min-h-11 px-3.5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                    title="Mở chỉ đường trên Google Maps"
                  >
                    <i class="pi pi-directions text-[var(--brand-primary-fg)] text-xs" aria-hidden="true"></i>
                    <span>Chỉ đường</span>
                  </a>
                  @if (hasGpsCoordinates()) {
                    <a
                      [href]="googleMapsStreetViewUrl()"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="min-h-11 px-3.5 py-2 rounded-xl bg-[var(--status-warning-bg)] hover:opacity-90 text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      title="Xem ảnh đường phố quanh cơ sở"
                    >
                      <i class="pi pi-eye text-xs" aria-hidden="true"></i>
                      <span>Xem phố</span>
                    </a>
                  }
                </div>
              </div>

              <!-- Bản đồ OpenStreetMap thật (tọa độ chính xác hoặc tâm khu vực) -->
              <div class="relative w-full h-[300px] sm:h-[360px] lg:h-[400px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-subtle)] shadow-inner" data-testid="property-location-map">
                @if (locationMarkers().length > 0) {
                  <app-osm-tile-map
                    [markers]="locationMarkers()"
                    [selectedId]="locationMarkers()[0].id"
                    [singleZoom]="hasGpsCoordinates() ? 16 : 13"
                    [showDirectionsFallback]="false"
                    ariaLabel="Bản đồ vị trí cơ sở lưu trú"
                  />
                } @else {
                  <div class="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2 text-[var(--text-secondary)]">
                    <i class="pi pi-map-marker text-2xl text-[var(--text-muted)]" aria-hidden="true"></i>
                    <p class="text-xs font-semibold">Vị trí chi tiết đang được cập nhật — bấm Chỉ đường để mở bản đồ ngoài.</p>
                  </div>
                }
                @if (!hasGpsCoordinates() && locationMarkers().length > 0) {
                  <div
                    data-testid="property-approximate-location-pill"
                    class="absolute top-3 left-3 z-30 bg-[var(--surface-card)] backdrop-blur-md px-3 py-1 rounded-xl border border-[var(--border-subtle)] shadow-sm text-xs font-medium text-[var(--text-primary)]"
                  >
                    Vị trí khu vực ước tính theo địa chỉ
                  </div>
                }
              </div>

              <!-- Địa danh xung quanh -->
              @if (hotel.nearbyLandmarks?.length) {
                <div class="space-y-2 pt-1">
                  <div class="flex flex-wrap items-center justify-between gap-1 text-xs text-[var(--text-primary)] font-semibold">
                    <span class="flex items-center gap-1.5">
                      <i class="pi pi-map-marker text-[var(--brand-primary)]" aria-hidden="true"></i>
                      <span>Địa danh &amp; điểm tham quan xung quanh</span>
                    </span>
                    <span class="text-xs text-[var(--text-muted)] font-normal">Khoảng cách đường chim bay</span>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    @for (landmark of hotel.nearbyLandmarks; track (landmark.landmarkId || landmark.name || $index)) {
                      <div class="p-3 rounded-xl bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                        <div class="truncate">
                          <p class="text-xs font-bold text-[var(--text-primary)] truncate">{{ landmark.landmarkName || landmark.name }}</p>
                          <p class="text-xs text-[var(--text-muted)]">{{ translateLandmarkCategory(landmark.category) }}</p>
                        </div>
                        @if (landmark.distanceMeters) {
                          <span class="shrink-0 text-xs font-sans font-bold px-2 py-1 rounded-lg bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] tabular-nums">
                            {{ formatDistance(landmark.distanceMeters) }}
                          </span>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Chính sách nhận phòng & tiện ích lưu trú -->
              <div class="p-4 rounded-xl bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
                <div class="font-bold text-[var(--text-primary)] mb-1 flex items-center gap-1.5">
                  <i class="pi pi-shield text-[var(--brand-primary)]" aria-hidden="true"></i>
                  <span>Chính sách nhận phòng &amp; lưu trú:</span>
                </div>
                <span>
                  Nhận phòng từ <strong>{{ formatTimeHm(hotel.checkInTime, '14:00') }}</strong> &bull; Trả phòng trước <strong>{{ formatTimeHm(hotel.checkOutTime, '12:00') }}</strong> theo giờ chuẩn Việt Nam.
                  Vui lòng xuất trình giấy tờ tùy thân (CCCD / Hộ chiếu) hợp lệ khi làm thủ tục tại quầy tiếp tân.
                </span>
              </div>
            </section>

            <!-- 5. GUEST REVIEWS & VERIFIED RATINGS SECTION (ĐÁNH GIÁ TỪ KHÁCH THỰC TẾ) -->
            <section class="p-6 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-3xl space-y-6 shadow-2xs" aria-labelledby="reviews-section-title">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-2xl bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] flex items-center justify-center font-bold text-lg border border-[var(--status-warning-border)]">
                    <i class="pi pi-star-fill text-amber-500" aria-hidden="true"></i>
                  </div>
                  <div>
                    <h2 tabindex="-1" id="reviews-section-title" class="scroll-mt-24 font-display text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 flex-wrap">
                      <span>Đánh Giá Từ Khách Hàng Lưu Trú Thực Tế</span>
                      <span class="text-xs px-2 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] whitespace-nowrap">
                        Đã xác thực
                      </span>
                    </h2>
                    <p class="text-xs text-[var(--text-muted)]">Đánh giá xác thực từ các khách hàng đã đặt và trải nghiệm lưu trú</p>
                  </div>
                </div>

                <div class="flex items-center gap-3">
                  @if ((reviewsSummary()?.totalReviews ?? hotel.reviewCount ?? 0) > 0 && (reviewsSummary()?.averageRating ?? hotel.ratingAverage ?? 0) > 0) {
                    <span class="text-2xl sm:text-3xl font-sans font-bold text-[var(--brand-primary)] tabular-nums">
                      {{ (reviewsSummary()?.averageRating ?? hotel.ratingAverage) | number:'1.1-1' }}
                    </span>
                    <div class="text-xs">
                      <div class="flex items-center text-amber-500 text-xs">
                        @for (star of [1, 2, 3, 4, 5]; track star) {
                          <i class="pi" [class.pi-star-fill]="star <= Math.round(reviewsSummary()?.averageRating ?? hotel.ratingAverage ?? 0)" [class.pi-star]="star > Math.round(reviewsSummary()?.averageRating ?? hotel.ratingAverage ?? 0)" aria-hidden="true"></i>
                        }
                      </div>
                      <span class="text-[var(--text-muted)] font-medium tabular-nums">({{ reviewsSummary()?.totalReviews ?? hotel.reviewCount }} đánh giá)</span>
                    </div>
                  } @else {
                    <div class="text-right">
                      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs font-semibold border border-[var(--border-subtle)]">
                        Chưa có đánh giá
                      </span>
                    </div>
                  }
                </div>
              </div>

              <!-- Sub-ratings Grid (only displayed when real sub-ratings exist) -->
              @if ((reviewsSummary()?.totalReviews ?? hotel.reviewCount ?? 0) > 0) {
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  @if ((reviewsSummary()?.cleanlinessAverage ?? 0) > 0) {
                    <div class="p-3.5 rounded-xl bg-[var(--surface-subtle)] space-y-1">
                      <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">Vệ sinh phòng</span>
                      <div class="flex items-baseline justify-between">
                        <span class="text-base font-sans font-bold text-[var(--brand-primary)] tabular-nums">
                          {{ reviewsSummary()!.cleanlinessAverage | number:'1.1-1' }}/5
                        </span>
                        <i class="pi pi-sparkles text-[var(--status-success-fg)] text-xs" aria-hidden="true"></i>
                      </div>
                      <div class="w-full bg-[var(--surface-card)] rounded-full h-1.5 overflow-hidden">
                        <div class="bg-[var(--brand-primary)] h-1.5 rounded-full" [style.width.%]="(reviewsSummary()!.cleanlinessAverage / 5) * 100"></div>
                      </div>
                    </div>
                  }

                  @if ((reviewsSummary()?.locationAverage ?? 0) > 0) {
                    <div class="p-3.5 rounded-xl bg-[var(--surface-subtle)] space-y-1">
                      <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">Vị trí thuận tiện</span>
                      <div class="flex items-baseline justify-between">
                        <span class="text-base font-sans font-bold text-[var(--brand-primary)] tabular-nums">
                          {{ reviewsSummary()!.locationAverage | number:'1.1-1' }}/5
                        </span>
                        <i class="pi pi-map-marker text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      </div>
                      <div class="w-full bg-[var(--surface-card)] rounded-full h-1.5 overflow-hidden">
                        <div class="bg-[var(--brand-primary)] h-1.5 rounded-full" [style.width.%]="(reviewsSummary()!.locationAverage / 5) * 100"></div>
                      </div>
                    </div>
                  }

                  @if ((reviewsSummary()?.serviceAverage ?? 0) > 0) {
                    <div class="p-3.5 rounded-xl bg-[var(--surface-subtle)] space-y-1">
                      <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">Dịch vụ lễ tân</span>
                      <div class="flex items-baseline justify-between">
                        <span class="text-base font-sans font-bold text-[var(--brand-primary)] tabular-nums">
                          {{ reviewsSummary()!.serviceAverage | number:'1.1-1' }}/5
                        </span>
                        <i class="pi pi-heart text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      </div>
                      <div class="w-full bg-[var(--surface-card)] rounded-full h-1.5 overflow-hidden">
                        <div
                          class="h-1.5 rounded-full"
                          [ngClass]="reviewsSummary()!.serviceAverage < 3.5 ? 'bg-[var(--status-warning-fg)]' : 'bg-[var(--brand-primary)]'"
                          [style.width.%]="(reviewsSummary()!.serviceAverage / 5) * 100"
                        ></div>
                      </div>
                    </div>
                  }

                  @if ((reviewsSummary()?.valueAverage ?? 0) > 0) {
                    <div class="p-3.5 rounded-xl bg-[var(--surface-subtle)] space-y-1">
                      <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">Đáng giá tiền</span>
                      <div class="flex items-baseline justify-between">
                        <span class="text-base font-sans font-bold text-[var(--brand-primary)] tabular-nums">
                          {{ reviewsSummary()!.valueAverage | number:'1.1-1' }}/5
                        </span>
                        <i class="pi pi-tag text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      </div>
                      <div class="w-full bg-[var(--surface-card)] rounded-full h-1.5 overflow-hidden">
                        <div
                          class="h-1.5 rounded-full"
                          [ngClass]="reviewsSummary()!.valueAverage < 3.5 ? 'bg-[var(--status-warning-fg)]' : 'bg-[var(--brand-primary)]'"
                          [style.width.%]="(reviewsSummary()!.valueAverage / 5) * 100"
                        ></div>
                      </div>
                    </div>
                  }
                </div>
              }

              <!-- Review Cards List -->
              @if (reviewsLoading()) {
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="reviews-loading-skeleton"
                  class="pt-4 border-t border-[var(--border-subtle)] space-y-4 animate-pulse"
                >
                  <p class="text-xs font-medium text-[var(--text-muted)]">Đang tải nhận xét từ khách lưu trú...</p>
                  <div class="space-y-4 divide-y divide-[var(--border-subtle)]">
                    @for (skeletonRow of [1, 2]; track skeletonRow) {
                      <div class="pt-4 first:pt-0 space-y-2.5">
                        <div class="flex items-center justify-between gap-3">
                          <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-full bg-[var(--surface-subtle)] shrink-0"></div>
                            <div class="space-y-1.5">
                              <div class="h-3.5 w-32 rounded-md bg-[var(--surface-subtle)]"></div>
                              <div class="h-3 w-24 rounded-md bg-[var(--surface-subtle)]"></div>
                            </div>
                          </div>
                          <div class="h-3.5 w-20 rounded-md bg-[var(--surface-subtle)]"></div>
                        </div>
                        <div class="pl-13 space-y-1.5">
                          <div class="h-3.5 w-full rounded-md bg-[var(--surface-subtle)]"></div>
                          <div class="h-3.5 w-3/4 rounded-md bg-[var(--surface-subtle)]"></div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              } @else if (reviews().length > 0) {
                <div class="space-y-4 divide-y divide-[var(--border-subtle)]">
                  @for (rev of reviews(); track rev.id) {
                    <article class="pt-4 first:pt-0 space-y-2.5">
                      <div class="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                        <div class="flex items-center gap-3 min-w-0">
                          <div class="w-10 h-10 rounded-full bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                            {{ rev.guestName.substring(0, 2).toUpperCase() }}
                          </div>
                          <div class="min-w-0">
                            <div class="flex items-center gap-2 flex-wrap">
                              <span class="text-xs font-bold text-[var(--text-primary)]">{{ rev.guestName }}</span>
                              <span class="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                                <i class="pi pi-check text-xs" aria-hidden="true"></i>
                                <span>Đã lưu trú</span>
                              </span>
                            </div>
                            <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)] mt-0.5">
                              <span>{{ rev.createdAt | date:'dd/MM/yyyy' }}</span>
                              <span aria-hidden="true">&bull;</span>
                              <span>{{ rev.roomTypeName || 'Tiêu chuẩn' }}</span>
                            </div>
                          </div>
                        </div>

                        <!-- Rating Stars -->
                        <div class="flex items-center gap-1 text-amber-500 text-xs shrink-0">
                          @for (star of [1,2,3,4,5]; track star) {
                            <i class="pi" [ngClass]="star <= rev.rating ? 'pi-star-fill' : 'pi-star text-[var(--border-strong)]'" aria-hidden="true"></i>
                          }
                        </div>
                      </div>

                      @if (rev.comment) {
                        <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed pl-13">
                          "{{ rev.comment }}"
                        </p>
                      }

                      @if (rev.ownerReply) {
                        <div class="ml-13 p-3.5 rounded-xl bg-[var(--surface-subtle)] text-xs space-y-1">
                          <div class="flex items-center gap-1.5 font-bold text-[var(--brand-primary)]">
                            <i class="pi pi-reply text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                            <span>Phản hồi từ Ban quản lý:</span>
                          </div>
                          <p class="text-[var(--text-secondary)] leading-relaxed">{{ rev.ownerReply }}</p>
                        </div>
                      }
                    </article>
                  }
                </div>
              } @else {
                <!-- Empty State (flattened divider block instead of dashed card-in-card) -->
                <div data-testid="reviews-empty-state" class="py-6 px-4 text-center space-y-2 border-t border-[var(--border-subtle)]">
                  <i class="pi pi-comments text-3xl text-[var(--text-muted)]" aria-hidden="true"></i>
                  @if ((hotel.reviewCount || reviewsSummary()?.totalReviews || 0) > 0) {
                    <p class="text-xs font-bold text-[var(--text-primary)]">Khách hàng chỉ chấm điểm sao (chưa để lại nhận xét văn bản)</p>
                    <p class="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                      Các lượt chấm điểm sao đã được tổng hợp vào điểm đánh giá trung bình ở trên.
                    </p>
                  } @else {
                    <p class="text-xs font-bold text-[var(--text-primary)]">Chưa có bình luận nào cho cơ sở này</p>
                    <p class="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                      Hãy hoàn tất kỳ nghỉ và chia sẻ cảm nhận của bạn để giúp các du khách khác chọn được phòng ưng ý nhất!
                    </p>
                  }
                </div>
              }
            </section>
          </div>

          <!-- CỘT PHẢI: STICKY LIVE QUOTE SUMMARY (ASIDE) (1 CỘT) -->
          <aside tabindex="-1" id="propertyQuoteAside" class="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-2xl scroll-mt-24 min-w-0 p-4 sm:p-5 space-y-4 shadow-xs lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto [overflow-wrap:anywhere]" aria-label="Báo giá">
            <div class="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
              <div class="w-9 h-9 rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)] flex items-center justify-center font-bold text-sm">
                <i class="pi pi-receipt" aria-hidden="true"></i>
              </div>
              <div>
                <h2 class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">Chi phí lưu trú</h2>
                <p class="text-xs text-[var(--text-muted)]">{{ stayWindowSummary() }} · {{ stayGuestsSummary() }}</p>
              </div>
            </div>

            @if (promoCode(); as activePromo) {
              <div
                data-testid="detail-promo-pill"
                class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] text-xs text-[var(--status-success-fg)]"
              >
                <span class="inline-flex items-center gap-1.5 font-semibold">
                  <i class="pi pi-ticket text-xs" aria-hidden="true"></i>
                  <span>Mã ưu đãi: <strong class="font-mono uppercase">{{ activePromo }}</strong></span>
                </span>
                @if ((quote()?.promoDiscountAmount ?? 0) > 0) {
                  <span class="font-semibold tabular-nums">Giảm {{ quote()?.promoDiscountAmount | vndCurrency }}</span>
                } @else {
                  <span>{{ quote() ? 'Chưa giảm giá' : 'Chờ báo giá' }}</span>
                }
              </div>
            }

            @if (autoSwitchedRoomNotice(); as roomNotice) {
              <div
                role="status"
                data-testid="sticky-quote-auto-switched-notice"
                class="flex items-start gap-2 px-3 py-2 rounded-xl bg-[var(--status-info-bg)] border border-[var(--status-info-border)] text-xs font-medium text-[var(--status-info-fg)]"
              >
                <i class="pi pi-info-circle text-xs shrink-0 mt-0.5" aria-hidden="true"></i>
                <span>{{ roomNotice }}</span>
              </div>
            }

            <ng-template #quoteSummaryContent let-price let-stale="stale">
              <div class="space-y-4">
                <div class="pb-3 border-b border-[var(--border-subtle)]">
                  <div class="text-xs uppercase font-semibold text-[var(--text-muted)] tracking-wider">Hạng phòng đã chọn</div>
                  <div class="text-sm font-bold text-[var(--text-primary)] mt-0.5 font-display">{{ price.roomTypeName || (!stale ? selectedRoom()?.name : null) }}</div>
                </div>

                <div class="space-y-1.5 text-xs divide-y divide-[var(--border-subtle)]">
                  @for (line of price.breakdown; track $index) {
                    <div class="flex justify-between items-center text-[var(--text-secondary)] pt-1.5">
                      <span class="min-w-0 pr-2">{{ formatBreakdownDescription(line.description) }}</span>
                      <span class="font-sans font-semibold text-[var(--text-primary)] shrink-0 tabular-nums whitespace-nowrap">{{ line.amount | vndCurrency }}</span>
                    </div>
                  }
                </div>

                <div class="pt-3 border-t border-[var(--border-strong)] space-y-2">
                  <span class="text-xs uppercase font-semibold text-[var(--text-secondary)] tracking-wider block">Tổng thanh toán dự kiến</span>
                  <div class="text-2xl sm:text-3xl font-sans font-bold tracking-tight text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                    {{ price.totalAmount | vndCurrency }}
                  </div>
                  <div data-testid="sticky-quote-deposit-row" class="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
                    <span class="font-semibold text-[var(--text-secondary)]">Đặt cọc giữ chỗ ({{ price.depositRatePercent ?? 30 }}%):</span>
                    <span class="font-sans font-bold text-[var(--brand-primary)] tabular-nums whitespace-nowrap">{{ computeQuoteDeposit(price) | vndCurrency }}</span>
                  </div>
                  <div data-testid="sticky-quote-balance-row" class="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span>Còn lại sau khi đặt cọc</span>
                    <span class="font-bold tabular-nums">{{ Math.max(0, price.totalAmount - computeQuoteDeposit(price)) | vndCurrency }}</span>
                  </div>
                  @if ((hotel.taxRatePercent ?? 0) > 0 || (hotel.serviceFeeRatePercent ?? 0) > 0) {
                    <p class="text-xs text-[var(--text-muted)] tabular-nums">
                      Giá niêm yết đã bao gồm thuế VAT {{ hotel.taxRatePercent ?? 0 }}% và phí dịch vụ {{ hotel.serviceFeeRatePercent ?? 0 }}% (không phát sinh phụ thu ẩn).
                    </p>
                  } @else {
                    <p class="text-xs text-[var(--text-muted)]">Giá niêm yết đã bao gồm thuế phí theo chính sách cơ sở.</p>
                  }
                </div>

                <!-- Chính sách hủy & giữ chỗ minh bạch -->
                <div data-testid="sticky-quote-cancellation-policy" class="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1">
                  <div class="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <i class="pi pi-shield text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>Chính sách hủy &amp; giữ phòng</span>
                  </div>
                  <ul class="space-y-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    <li>&bull; Miễn phí hủy trước <strong class="text-[var(--text-primary)]">{{ price.freeCancellationHoursBeforeCheckIn ?? (stay().rentalType === 'Hourly' ? 2 : 24) }} giờ</strong> trước giờ nhận phòng</li>
                    <li>&bull; Phí hủy muộn sau thời hạn: <strong class="text-[var(--text-primary)]">{{ price.lateCancellationFeePercent ?? 30 }}%</strong></li>
                    <li>&bull; Hủy lượt giữ phòng chưa thanh toán: <strong class="text-[var(--status-success-fg)]">0đ</strong></li>
                  </ul>
                </div>

                <!-- Live SignalR & Payment Guarantees -->
                <div class="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1">
                  <div class="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <i class="pi pi-bolt text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>{{ showVnpay ? 'Xác nhận tức thì qua VietQR / VNPay' : 'Xác nhận tức thì qua VietQR (SePay)' }}</span>
                  </div>
                  <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                    Thông báo trực tiếp đến quầy lễ tân ngay khi thanh toán thành công.
                  </p>
                </div>

                @if (!stale && price.expiresAtUtc) {
                  <div data-testid="quote-expiry-countdown" class="text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    @if (quoteRemainingSeconds() > 0) {
                      <span class="inline-flex items-center gap-1.5">
                        <i class="pi pi-clock text-xs" aria-hidden="true"></i>
                        <span>Hiệu lực báo giá: Còn <strong class="font-semibold text-[var(--text-primary)]">{{ formatQuoteCountdown(quoteRemainingSeconds()) }}</strong> (đến {{ price.expiresAtUtc | date:'HH:mm':'+0700' }})</span>
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1.5 text-[var(--status-danger-fg)] font-semibold">
                        <i class="pi pi-exclamation-circle text-xs" aria-hidden="true"></i>
                        <span>Báo giá đã hết hạn (lúc {{ price.expiresAtUtc | date:'HH:mm':'+0700' }})</span>
                      </span>
                      <button
                        type="button"
                        data-testid="refresh-expired-quote-btn"
                        (click)="refreshSelectedQuote()"
                        [disabled]="quoteLoading() || availabilityLoading()"
                        class="min-h-11 px-3.5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:cursor-not-allowed"
                      >
                        <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
                        <span>Làm mới báo giá</span>
                      </button>
                    }
                  </div>
                }
              </div>
            </ng-template>

            @if (quote(); as price) {
              <ng-container *ngTemplateOutlet="quoteSummaryContent; context: { $implicit: price, stale: false }" />
            } @else if ((stayDirtySinceCheck() || availabilityLoading() || quoteLoading()) && stalePreviewQuote(); as stalePrice) {
              <div class="space-y-3">
                <div
                  role="status"
                  data-testid="sticky-quote-updating-indicator"
                  class="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]"
                >
                  <i class="pi pi-spin pi-spinner text-sm text-[var(--brand-primary)] shrink-0" aria-hidden="true"></i>
                  <span>Đang cập nhật báo giá…</span>
                </div>
                <div
                  data-testid="sticky-quote-stale-preview"
                  aria-busy="true"
                  class="opacity-55 pointer-events-none select-none transition-opacity"
                >
                  <ng-container *ngTemplateOutlet="quoteSummaryContent; context: { $implicit: stalePrice, stale: true }" />
                </div>
              </div>
            } @else if (quoteLoading() || availabilityLoading()) {
              <div role="status" class="p-6 text-center text-xs text-[var(--text-muted)] flex flex-col items-center gap-2">
                <i class="pi pi-spin pi-spinner text-xl text-[var(--brand-primary)]" aria-hidden="true"></i>
                <span>{{ availabilityLoading() ? 'Đang cập nhật phòng trống & báo giá…' : 'Đang tính giá phòng…' }}</span>
              </div>
            } @else if (selectedRoom() && error() && !stayDirtySinceCheck()) {
              <div class="text-sm space-y-2 text-[var(--status-danger-fg)]">
                <p>{{ error() }}</p>
                <button type="button" (click)="refreshSelectedQuote()" class="min-h-11 text-[var(--brand-primary)] font-bold underline">Thử lại báo giá</button>
              </div>
            } @else {
              <div class="p-6 rounded-xl bg-[var(--surface-subtle)] text-center space-y-2.5">
                <i class="pi pi-info-circle text-xl text-[var(--text-muted)]" aria-hidden="true"></i>
                <p class="text-xs font-bold text-[var(--text-primary)]">
                  {{ stayDirtySinceCheck() ? 'Lịch lưu trú vừa thay đổi' : 'Chưa chọn hạng phòng' }}
                </p>
                <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                  {{
                    stayDirtySinceCheck()
                      ? 'Bấm kiểm tra phòng trống để cập nhật danh sách phòng và tính lại báo giá.'
                      : 'Kiểm tra lịch và chọn một hạng phòng trong danh sách để xem bảng báo giá chi tiết.'
                  }}
                </p>
                @if (!stayDirtySinceCheck() && rooms().length > 0) {
                  <button
                    type="button"
                    data-testid="quote-scroll-to-rooms-btn"
                    (click)="scrollToRoomsSection()"
                    class="min-h-11 px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] text-xs font-semibold text-[var(--brand-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Chọn hạng phòng</span>
                    <i class="pi pi-arrow-up text-xs" aria-hidden="true"></i>
                  </button>
                }
              </div>
            }

            <button
              type="button"
              (click)="proceedToHold()"
              [disabled]="!quote() || quoteExpired() || stayDirtySinceCheck() || quoteLoading() || availabilityLoading()"
              class="hidden lg:flex sticky bottom-0 w-full min-h-12 px-4 py-3 rounded-xl bg-[var(--brand-cta)] hover:bg-[var(--brand-cta-hover)] text-[var(--brand-cta-fg,#FFFFFF)] font-bold text-sm shadow-sm hover:shadow transition-all items-center justify-center gap-2 cursor-pointer disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed"
            >
              <span>Tiếp tục giữ phòng &amp; đặt ngay</span>
              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
            </button>
          </aside>
        </div>

        <!-- MOBILE STICKY QUOTE & CTA BAR -->
        <div
          data-testid="mobile-sticky-quote-bar"
          class="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-luxury"
        >
          <div class="max-w-7xl mx-auto space-y-2">
            @if (autoSwitchedRoomNotice(); as roomNotice) {
              <div
                role="status"
                data-testid="mobile-sticky-auto-switched-notice"
                class="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--status-info-bg)] border border-[var(--status-info-border)] text-xs font-medium text-[var(--status-info-fg)]"
              >
                <i class="pi pi-info-circle text-xs shrink-0 mt-0.5" aria-hidden="true"></i>
                <span class="line-clamp-2 [overflow-wrap:anywhere]">{{ roomNotice }}</span>
              </div>
            }
            <div class="flex items-center gap-2.5">
                <div class="flex-1 min-w-0">
                  @if (selectedRoom(); as selected) {
                    <button type="button" data-testid="mobile-selected-room" class="flex w-full min-h-11 items-center justify-between gap-1 text-left text-xs font-semibold text-[var(--text-primary)]"
                      (click)="scrollToRoomsSection()" [attr.aria-label]="'Xem hoặc đổi hạng phòng · ' + (selected.name || selected.roomTypeName || selected.code)">
                      <span data-testid="mobile-selected-room-name" class="min-w-0 whitespace-normal [overflow-wrap:anywhere] leading-4">{{ selected.name || selected.roomTypeName || selected.code }}</span>
                      <span class="shrink-0 text-xs font-semibold underline underline-offset-2">Đổi hạng</span>
                    </button>
                  }
              <a href="#propertyQuoteAside" data-testid="mobile-scroll-to-quote-btn"
                (click)="scrollToQuoteAside($event)"
                class="w-full min-w-0 min-h-11 text-left inline-flex flex-col justify-center gap-0.5 cursor-pointer">
                @if (quoteLoading() || availabilityLoading() || isRecheckScheduled()) {
                  <span role="status" data-testid="mobile-sticky-quote-loading" class="text-xs text-[var(--text-muted)]">
                    {{ isRecheckScheduled() ? 'Lịch lưu trú vừa thay đổi' : 'Đang tính giá trực tiếp...' }}
                  </span>
                } @else if (quoteExpired()) {
                  <span class="text-sm font-semibold text-[var(--status-danger-fg)]">Báo giá đã hết hạn</span>
                } @else if (quote(); as price) {
                  <span class="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                    <span data-testid="mobile-sticky-quote-duration">{{ stayTotalClarityLabel() }}</span>
                    <i aria-hidden="true" class="pi pi-angle-up"></i>
                  </span>
                  <span class="text-base sm:text-lg font-bold tabular-nums">{{ price.totalAmount | vndCurrency }}</span>
                  <span class="text-xs text-[var(--brand-primary)] font-semibold tabular-nums">
                    Cọc {{ computeQuoteDeposit(price) | vndCurrency }}
                  </span>
                } @else if (stayDirtySinceCheck()) {
                  <span class="text-xs font-bold">Lịch vừa thay đổi</span>
                } @else if (selectedRoom() && error()) {
                  <span class="text-xs font-bold text-[var(--status-danger-fg)]">Chưa có báo giá</span>
                } @else if (lowestAvailableRoomPrice(); as minRoomPrice) {
                  <span class="text-xs text-[var(--text-muted)]">Giá phòng từ</span>
                  <span class="text-sm font-bold tabular-nums">
                    {{ minRoomPrice | vndCurrency }}
                    <span data-testid="mobile-sticky-base-price-unit" class="text-xs font-medium text-[var(--text-muted)]">{{ roomPriceUnit(lowestPricedRoom()) }}</span>
                  </span>
                } @else {
                  <span class="text-xs font-bold">{{ rooms().length ? 'Chọn hạng phòng' : 'Chưa có phòng phù hợp' }}</span>
                }
                <span [class.sr-only]="!!quote()" class="text-xs font-semibold text-[var(--brand-primary)]">Xem chi tiết giá</span>
              </a>
                </div>

              @if (quoteLoading() || availabilityLoading() || isRecheckScheduled()) {
                <button type="button" disabled data-testid="mobile-sticky-loading-cta"
                  class="min-h-12 w-[47%] p-2 rounded-xl bg-[var(--surface-subtle)] text-[var(--text-muted)] text-xs font-bold">
                  Đang cập nhật...
                </button>
              } @else if (quoteExpired() || (selectedRoom() && error() && !stayDirtySinceCheck())) {
                <button type="button" data-testid="mobile-refresh-quote" (click)="refreshSelectedQuote()"
                  class="min-h-12 w-[47%] p-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold">
                  Làm mới báo giá
                </button>
              } @else if (quote()) {
                <button
                  type="button"
                  (click)="proceedToHold()"
                  [disabled]="!quote() || quoteLoading() || availabilityLoading()"
                  class="min-h-12 w-[47%] px-2 py-2.5 rounded-xl bg-[var(--brand-cta)] hover:bg-[var(--brand-cta-hover)] text-[var(--brand-cta-fg,#FFFFFF)] text-sm font-bold inline-flex items-center justify-center cursor-pointer  disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:cursor-not-allowed"
                >
                  <span>Giữ phòng ngay<span class="block text-xs font-medium">Trong 15 phút</span></span>
                </button>
              } @else if (stayDirtySinceCheck()) {
                <button
                  type="button"
                  (click)="checkAvailability()"
                  class="min-h-12 w-[47%] px-2 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold inline-flex items-center justify-center cursor-pointer "
                >
                  Kiểm tra lại
                </button>
              } @else {
                <button
                  type="button"
                  (click)="scrollToRoomsSection()"
                  class="min-h-12 w-[47%] px-2 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold inline-flex items-center justify-center cursor-pointer "
                >
                  {{ rooms().length ? 'Chọn phòng' : 'Đổi lịch & khách' }}
                </button>
              }
            </div>
          </div>
        </div>

        <!-- FULL-SCREEN PHOTO GALLERY MODAL -->
        @if (galleryOpen()) {
          <app-photo-gallery-modal
            [isOpen]="true"
            [photos]="galleryPhotos()"
            [activeIndex]="galleryActiveIndex()"
            [title]="roomPhoto()?.title || hotel.name"
            (close)="galleryOpen.set(false)"
          />
        }
      }
      </main>
    </div>
  `,
})
export class PropertyDetailPageComponent implements OnInit {
  protected readonly Math = Math;
  protected readonly translateLandmarkCategory = translateLandmarkCategory;
  readonly showVnpay = environment.enableVnpay;
  readonly failedImageUrls = signal<ReadonlySet<string>>(new Set());

  onImageError(url?: string | null): void {
    const trimmed = (url ?? '').trim();
    if (!trimmed) return;
    this.failedImageUrls.update(prev => {
      if (prev.has(trimmed)) return prev;
      const next = new Set(prev);
      next.add(trimmed);
      return next;
    });
  }

  getHotelMonogram(hotel: PublicPropertyDto): string {
    return getPropertyMonogram(hotel.name);
  }

  getRoomMonogram(room: PublicRoomTypeAvailabilityDto): string {
    return getPropertyMonogram(room.name || room.roomTypeName || 'Phòng');
  }

  private resolveRawRoomPhoto(
    room: PublicRoomTypeAvailabilityDto,
    index: number,
    p: PublicPropertyDto | null,
    failed: ReadonlySet<string>
  ): string {
    const rawCandidates = [room.imageUrl, ...(room.images ?? [])].filter(
      (u): u is string => typeof u === 'string' && u.trim().length > 0 && !failed.has(u.trim())
    );
    const addressCtx = p ? (p.addressLine || p.address || p.provinceName || p.city) : undefined;
    for (const raw of rawCandidates) {
      const resolved = resolveRoomThumbnail(
        room.name || room.roomTypeName,
        index,
        raw,
        p?.propertyType,
        p?.name,
        addressCtx
      );
      if (resolved && !failed.has(resolved)) {
        return resolved;
      }
    }
    return '';
  }

  private resolveCanonicalPropertyMedia(hotel: PublicPropertyDto) {
    return resolveInvariantPropertyCardMedia({
      slug: hotel.slug,
      propertyId: hotel.propertyId,
      id: hotel.id,
      name: hotel.name,
      address: hotel.address,
      addressLine: hotel.addressLine,
      city: hotel.city,
      provinceName: hotel.provinceName,
      touristZoneName: hotel.touristZoneName,
      propertyType: hotel.propertyType,
      thumbnailUrl: hotel.thumbnailUrl,
      imageUrl: hotel.imageUrl,
      galleryUrls: hotel.galleryUrls,
      availableRoomTypes: hotel.availableRoomTypes,
    });
  }

  getRoomPhoto(room: PublicRoomTypeAvailabilityDto, index: number = 0): string {
    const p = this.property();
    const failed = this.failedImageUrls();
    const resolved = this.resolveRawRoomPhoto(room, index, p, failed);
    if (!resolved) {
      return '';
    }
    if (!isSystemFallbackImageUrl(resolved)) {
      return resolved;
    }
    if (p && isLiveSeededCatalogPropertySlug(p.slug)) {
      const canonical = this.resolveCanonicalPropertyMedia(p);
      if (!canonical.imageUrl || resolved !== canonical.imageUrl) {
        return '';
      }
      const allRooms = this.rooms();
      for (let i = 0; i < index && i < allRooms.length; i++) {
        if (this.resolveRawRoomPhoto(allRooms[i], i, p, failed) === canonical.imageUrl) {
          return '';
        }
      }
    }
    return resolved;
  }
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(PublicBookingService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly titleService = inject(Title);

  readonly property = signal<PublicPropertyDto | null>(null);
  readonly stay = signal<PublicStayContext>(readPublicStay({}));
  readonly promoCode = signal<string>('');
  readonly rooms = signal<PublicRoomTypeAvailabilityDto[]>([]);
  readonly selectedRoom = signal<PublicRoomTypeAvailabilityDto | null>(null);
  readonly quote = signal<PublicQuoteDto | null>(null);
  readonly comparison = signal<{
    room: PublicRoomTypeAvailabilityDto;
    pending: boolean;
    price?: PublicQuoteDto;
    expired?: boolean;
  } | null>(null);
  private comparisonRequest?: Subscription;
  readonly quoteInterval = signal<ReturnType<typeof publicStayInterval> | null>(null);
  private comparisonTimer?: ReturnType<typeof setInterval>;
  readonly stalePreviewQuote = signal<PublicQuoteDto | null>(null);
  readonly loading = signal(false);
  readonly availabilityLoading = signal(false);
  readonly availabilityChecked = signal(false);
  readonly quoteLoading = signal(false);
  readonly galleryOpen = signal(false);
  readonly galleryActiveIndex = signal(0);
  readonly error = signal('');
  readonly copiedCoordinates = signal(false);
  readonly reviewsSummary = signal<PropertyReviewsSummaryDto | null>(null);
  readonly reviews = computed<GuestReviewDto[]>(() => this.reviewsSummary()?.reviews ?? []);
  readonly reviewsLoading = signal(false);
  readonly stayDirtySinceCheck = signal(false);
  readonly isRecheckScheduled = signal(false);
  readonly autoSwitchedRoomNotice = signal<string | null>(null);
  readonly isStayEditorOpen = signal(false);
  private latestQueryParamMap: ParamMap | null = null;
  readonly rawQueryParams = signal<Params>({});
  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => {
    const p = this.property();
    const qp = this.returnQueryParams();
    return [
      { label: 'Trang chủ', url: '/booking', icon: 'pi pi-home', isLast: false, queryParams: qp },
      { label: 'Tìm phòng', url: '/booking/explore', icon: 'pi pi-search', isLast: false, queryParams: qp },
      { label: p?.name || 'Chi tiết cơ sở', url: p?.slug ? `/booking/properties/${p.slug}` : '/booking/properties', isLast: true },
    ];
  });
  readonly isMobileViewport = signal<boolean>(this.detectMobileViewport());
  readonly quoteRemainingSeconds = signal<number>(0);
  readonly quoteExpired = computed(() => this.quote() !== null && this.quoteRemainingSeconds() <= 0);
  readonly stayModeLabel = computed<string>(() => {
    switch (this.stay().rentalType) {
      case 'Hourly':
        return 'Theo giờ';
      case 'Overnight':
        return 'Qua đêm';
      default:
        return 'Theo ngày';
    }
  });
  readonly stayGuestsSummary = computed<string>(() => {
    const guests = Number(this.stay().guests);
    const count = Number.isFinite(guests) && guests >= 1 ? guests : 1;
    return `${count} khách`;
  });
  readonly stayWindowSummary = computed<string>(() => {
    const s = this.stay();
    const inDm = this.formatShortDayMonth(s.checkInDate);
    if (s.rentalType === 'Hourly') {
      const hours = Number(s.durationHours);
      const durationLabel = Number.isFinite(hours) && hours >= 1 ? `${hours} giờ` : 'theo giờ';
      const timeLabel = s.checkInTime || '14:00';
      return `${inDm} · ${timeLabel} (${durationLabel})`;
    }
    const outDm = this.formatShortDayMonth(s.checkOutDate);
    if (s.rentalType === 'Overnight') {
      return `${inDm} – ${outDm} · 1 đêm`;
    }
    const inMs = Date.parse(`${s.checkInDate}T00:00:00Z`);
    const outMs = Date.parse(`${s.checkOutDate}T00:00:00Z`);
    const nights = Number.isFinite(inMs) && Number.isFinite(outMs) && outMs > inMs
      ? Math.max(1, Math.round((outMs - inMs) / 86400000))
      : 1;
    return `${inDm} – ${outDm} · ${nights} đêm`;
  });
  toggleStayEditor(): void {
    this.isStayEditorOpen.update(open => !open);
  }
  private formatShortDayMonth(isoDate?: string | null): string {
    if (!isoDate) return '--/--';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) return isoDate;
    return `${match[3]}/${match[2]}`;
  }
  readonly stayUnitLabel = computed<string>(() => {
    const s = this.stay();
    switch (s.rentalType) {
      case 'Hourly': {
        const hours = Number(s.durationHours);
        return Number.isFinite(hours) && hours >= 1 ? `/ ${hours} giờ` : '/ giờ';
      }
      case 'Overnight':
        return '/ đêm qua đêm';
      default:
        return '/ đêm';
    }
  });
  readonly stayTotalClarityLabel = computed<string>(() => {
    const s = this.stay();
    switch (s.rentalType) {
      case 'Hourly': {
        const hours = Number(s.durationHours);
        return Number.isFinite(hours) && hours >= 1 ? `Tổng • ${hours} giờ` : 'Tổng • theo giờ';
      }
      case 'Overnight':
        return 'Tổng • đêm qua đêm';
      default: {
        const inMs = Date.parse(`${s.checkInDate}T00:00:00Z`);
        const outMs = Date.parse(`${s.checkOutDate}T00:00:00Z`);
        const nights = Number.isFinite(inMs) && Number.isFinite(outMs) && outMs > inMs
          ? Math.max(1, Math.round((outMs - inMs) / 86400000))
          : 1;
        return `Tổng • ${nights} đêm`;
      }
    }
  });
  readonly freeCancellationHours = computed<number>(
    () => this.quote()?.freeCancellationHoursBeforeCheckIn ?? (this.stay().rentalType === 'Hourly' ? 2 : 24)
  );
  readonly lateCancellationFeePercent = computed<number>(
    () => this.quote()?.lateCancellationFeePercent ?? 30
  );
  readonly depositRatePercent = computed<number>(
    () => this.quote()?.depositRatePercent ?? 30
  );
  readonly quoteDepositRequired = computed<number>(() => {
    const q = this.quote();
    return q ? this.computeQuoteDeposit(q) : 0;
  });

  computeQuoteDeposit(q: PublicQuoteDto): number {
    if (q.depositRequired !== undefined && q.depositRequired !== null) return q.depositRequired;
    return Math.round(q.totalAmount * ((q.depositRatePercent ?? 30) / 100));
  }

  adjustGuests(delta: number): void {
    const current = Number(this.stay().guests);
    const base = Number.isFinite(current) ? current : 1;
    const next = Math.min(20, Math.max(1, base + delta));
    if (next !== this.stay().guests) {
      this.updateStay('guests', next);
    }
  }

  onDurationHoursChange(hours: number | string): void {
    const parsed = Number(hours);
    if (Number.isFinite(parsed)) {
      this.updateStay('durationHours', parsed);
    }
  }
  readonly lowestPricedRoom = computed(() => {
    let lowest: PublicRoomTypeAvailabilityDto | null = null;
    for (const room of this.rooms()) {
      const base = this.startingPrice(room);
      if (base !== null && (!lowest || base < (this.startingPrice(lowest) ?? Infinity))) lowest = room;
    }
    return lowest;
  });
  readonly lowestAvailableRoomPrice = computed(() => {
    const room = this.lowestPricedRoom();
    return room ? this.startingPrice(room) : null;
  });

  constructor() {
    this.registerViewportListeners();
    this.destroyRef.onDestroy(() => {
      this.clearComparison();
      this.clearStayRecheckTimer();
      this.clearQuoteCountdownTimer();
    });
  }

  private detectMobileViewport(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(max-width: 767px)').matches;
    }
    return window.innerWidth < 768;
  }

  private registerViewportListeners(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (typeof window.matchMedia === 'function') {
      const mediaQuery = window.matchMedia('(max-width: 767px)');
      const handleMediaChange = (event: MediaQueryListEvent) => {
        this.isMobileViewport.set(event.matches);
      };
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleMediaChange);
        this.destroyRef.onDestroy(() => mediaQuery.removeEventListener('change', handleMediaChange));
      }
    }
    const handleResize = () => {
      this.isMobileViewport.set(this.detectMobileViewport());
    };
    window.addEventListener('resize', handleResize, { passive: true });
    this.destroyRef.onDestroy(() => window.removeEventListener('resize', handleResize));
  }

  readonly hasGpsCoordinates = computed<boolean>(() => {
    const p = this.property();
    return !!p && isValidMapCoordinate(p.latitude, p.longitude);
  });

  /** Single real OSM pin for the property (exact GPS when stored, or area centroid fallback). */
  readonly locationMarkers = computed<MapMarker[]>(() => {
    const p = this.property();
    if (!p) return [];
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
    if (!resolved) return [];
    return [{
      id: p.propertyId || p.slug,
      lat: resolved.lat,
      lng: resolved.lng,
      label: p.name,
      title: resolved.approximate ? `${p.name} (vị trí khu vực ước tính)` : p.name,
    }];
  });

  formatLocationBadge(p: PublicPropertyDto): string {
    return formatPropertyLocationBadge(p);
  }

  formatPropertyTypeLabel(p: PublicPropertyDto): string {
    return formatCanonicalPropertyTypeLabel(p.propertyType || p.propertyTypeName);
  }

  formatPropertyAddress(p: PublicPropertyDto): string {
    return formatDedupedAddress([p.addressLine || p.address, p.wardName, p.provinceName || p.city]);
  }

  formatHotelAddress(p: PublicPropertyDto): string {
    return this.formatPropertyAddress(p);
  }

  /** Legacy helper retained as null when OSM marker is rendered. */
  readonly googleMapEmbedUrl = computed<SafeResourceUrl | null>(() => null);

  readonly googleMapsDirectionsUrl = computed<string>(() => {
    const p = this.property();
    if (!p) return 'https://www.google.com/maps?utm_campaign=gmp_git_agentskills_v1';
    if (p.latitude && p.longitude && p.latitude !== 0 && p.longitude !== 0) {
      return `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}&utm_campaign=gmp_git_agentskills_v1`;
    }
    const dest = encodeURIComponent(`${p.name}, ${p.addressLine || p.address || ''}`);
    return `https://www.google.com/maps/dir/?api=1&destination=${dest}&utm_campaign=gmp_git_agentskills_v1`;
  });

  readonly googleMapsStreetViewUrl = computed<string>(() => {
    const p = this.property();
    if (!p || !p.latitude || !p.longitude) return 'https://www.google.com/maps?utm_campaign=gmp_git_agentskills_v1';
    return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p.latitude},${p.longitude}&utm_campaign=gmp_git_agentskills_v1`;
  });

  copyCoordinates(lat?: number, lng?: number): void {
    if (lat == null || lng == null) return;
    const text = `${lat}, ${lng}`;
    navigator.clipboard?.writeText(text).then(() => {
      this.copiedCoordinates.set(true);
      setTimeout(() => this.copiedCoordinates.set(false), 2000);
    });
  }

  formatDistance(meters?: number): string {
    if (meters == null) return '';
    return meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1)}km`;
  }

  formatCoordinate(value?: number | null): string {
    return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(4) : '';
  }

  formatBreakdownDescription(description?: string | null): string {
    return formatBreakdownDescription(description);
  }

  private generation = 0;
  private reviewsGeneration = 0;
  private quoteGeneration = 0;
  private requestedRoomTypeId: string | null = null;
  private preferredRoomTypeId: string | null = null;
  private stayRecheckTimer: ReturnType<typeof setTimeout> | null = null;
  private quoteCountdownTimer: ReturnType<typeof setInterval> | null = null;

  private clearStayRecheckTimer(): void {
    if (this.stayRecheckTimer !== null) {
      clearTimeout(this.stayRecheckTimer);
      this.stayRecheckTimer = null;
    }
    this.isRecheckScheduled.set(false);
  }

  private clearQuoteCountdownTimer(): void {
    if (this.quoteCountdownTimer !== null) {
      clearInterval(this.quoteCountdownTimer);
      this.quoteCountdownTimer = null;
    }
  }

  private startQuoteCountdown(expiresAtUtc?: string): void {
    this.clearQuoteCountdownTimer();
    const expireMs = expiresAtUtc ? new Date(expiresAtUtc).getTime() : NaN;
    if (!Number.isFinite(expireMs)) {
      this.quoteRemainingSeconds.set(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((expireMs - Date.now()) / 1000));
      this.quoteRemainingSeconds.set(diff);
      if (diff <= 0) {
        this.clearQuoteCountdownTimer();
      }
    };
    tick();
    if (this.quoteRemainingSeconds() > 0) {
      this.quoteCountdownTimer = setInterval(tick, 1000);
    }
  }

  formatQuoteCountdown(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
    if (seconds >= 86400) {
      return '>24 giờ';
    }
    if (seconds >= 3600) {
      const hrs = Math.floor(seconds / 3600);
      const mins = Math.floor((seconds % 3600) / 60);
      const secs = Math.floor(seconds % 60);
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  supportedModes(): RentalType[] {
    const property = this.property();
    if (!property) return [];
    if (property.allowedRentalTypes?.length) return property.allowedRentalTypes;
    return (['Hourly', 'Overnight', 'Daily'] as RentalType[]).filter(mode =>
      mode === 'Hourly' ? property.allowHourlyBooking :
      mode === 'Overnight' ? property.allowOvernightBooking :
      property.allowDailyBooking
    );
  }

  supportedModesSummary(): string {
    const modes = this.supportedModes();
    const ordered = (['Hourly', 'Overnight', 'Daily'] as RentalType[]).filter(m => modes.includes(m));
    const active = ordered.length > 0 ? ordered : (['Daily'] as RentalType[]);
    const labels = active.map(mode =>
      mode === 'Hourly' ? 'Theo giờ' : mode === 'Overnight' ? 'Qua đêm' : 'Theo ngày'
    );
    return `Hỗ trợ thuê ${labels.join(' · ')}`;
  }

  nearestLandmarkSummary(hotel: PublicPropertyDto): string {
    const landmarks = (hotel.nearbyLandmarks ?? []).filter(
      lm => Boolean((lm.landmarkName || lm.name || '').trim())
    );
    if (landmarks.length === 0) return '';
    const sorted = [...landmarks].sort((a, b) => {
      const da = typeof a.distanceMeters === 'number' && Number.isFinite(a.distanceMeters) && a.distanceMeters > 0
        ? a.distanceMeters
        : Number.POSITIVE_INFINITY;
      const db = typeof b.distanceMeters === 'number' && Number.isFinite(b.distanceMeters) && b.distanceMeters > 0
        ? b.distanceMeters
        : Number.POSITIVE_INFINITY;
      return da - db;
    });
    const nearest = sorted[0];
    const name = (nearest.landmarkName || nearest.name || '').trim();
    if (typeof nearest.distanceMeters === 'number' && Number.isFinite(nearest.distanceMeters) && nearest.distanceMeters > 0) {
      return `Gần ${name} (${this.formatDistance(nearest.distanceMeters)})`;
    }
    return `Gần ${name}`;
  }

  verifiedRatingHighlight(hotel: PublicPropertyDto): string {
    const count = this.reviewsSummary()?.totalReviews ?? hotel.reviewCount ?? 0;
    const avg = this.reviewsSummary()?.averageRating ?? hotel.ratingAverage ?? 0;
    if (count > 0 && avg > 0) {
      return `Đánh giá xác thực ${avg.toFixed(1)}/5 từ ${count} lượt lưu trú`;
    }
    return 'Đối soát phòng trống & biểu giá trực tiếp từ cơ sở';
  }

  startingPrice(room: PublicRoomTypeAvailabilityDto): number | null {
    const mode = this.stay().rentalType;
    const price = (mode === 'Hourly' ? room.hourlyBasePrice ?? room.hourlyRate
      : mode === 'Overnight' ? room.overnightPrice ?? room.overnightRate
      : room.dailyPrice ?? room.dailyRate);
    return typeof price === 'number' && Number.isFinite(price) && price > 0 ? price : null;
  }

  roomPriceUnit(room: PublicRoomTypeAvailabilityDto | null): string {
    return this.stay().rentalType === 'Hourly' && room?.hourlyBaseHours && room.hourlyBaseHours > 0
      ? `/ ${room.hourlyBaseHours} giờ đầu`
      : this.stayUnitLabel();
  }

  isFallbackHeroImage(url?: string | null): boolean {
    return isSystemFallbackImageUrl(url);
  }

  propertyGalleryUrls(hotel: PublicPropertyDto): string[] {
    const failed = this.failedImageUrls();
    const normalized = resolvePropertyGallery(
      hotel.name,
      hotel.thumbnailUrl,
      hotel.galleryUrls,
      hotel.propertyType,
      hotel.addressLine || hotel.address || hotel.provinceName || hotel.city
    ).filter(url => !failed.has(url));

    if (isLiveSeededCatalogPropertySlug(hotel.slug)) {
      const uploadedUrls = normalized.filter(url => !isSystemFallbackImageUrl(url));
      if (uploadedUrls.length > 0) {
        return uploadedUrls;
      }
      const canonical = this.resolveCanonicalPropertyMedia(hotel);
      return canonical.imageUrl && !failed.has(canonical.imageUrl) ? [canonical.imageUrl] : [];
    }

    return normalized;
  }

  readonly roomPhoto = signal<GalleryPhotoItem | null>(null);
  readonly galleryPhotos = computed<GalleryPhotoItem[]>(() => {
    const photo = this.roomPhoto();
    if (photo) return [photo];
    const hotel = this.property();
    return hotel ? this.propertyGalleryUrls(hotel).map(url => ({ url, title: hotel.name })) : [];
  });

  openRoomGallery(room: PublicRoomTypeAvailabilityDto, url: string): void {
    this.roomPhoto.set({ url, title: room.name || room.roomTypeName || 'Ảnh phòng', category: 'room' });
    this.galleryActiveIndex.set(0);
    this.galleryOpen.set(true);
  }

  getPhotoUrl(hotel: PublicPropertyDto, index: number): string {
    const urls = this.propertyGalleryUrls(hotel);
    return urls[index] ?? '';
  }

  totalPhotosCount(hotel: PublicPropertyDto): number {
    return this.propertyGalleryUrls(hotel).length;
  }

  scrollToSection(id: string): void {
    if (typeof document === 'undefined') return;
    const target = document.getElementById(id);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
  }

  scrollToRoomsSection(): void {
    this.scrollToSection('rooms-title');
  }

  scrollToQuoteAside(event?: Event): void {
    event?.preventDefault();
    this.scrollToSection('propertyQuoteAside');
  }

  returnQueryParams(): Params {
    const params: Params = {
      ...(this.route.snapshot?.queryParams ?? {}),
      ...this.rawQueryParams(),
    };
    const discoveryKeys = [
      'destinationKeyword', 'provinceCode', 'touristZoneSlug', 'landmarkSlug', 'propertyTypes',
      'selectedTenantId', 'tenantSlug', 'maxDistanceMeters', 'minPrice', 'maxPrice', 'minStarRating', 'sortBy', 'userLatitude', 'userLongitude', 'view'
    ] as const;
    const promo = this.promoCode();
    return {
      ...this.stay(),
      ...(promo ? { promoCode: promo } : {}),
      ...Object.fromEntries(
        discoveryKeys
          .filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
          .map(key => [key, params[key]])
      )
    };
  }

  openGallery(index: number = 0): void {
    this.roomPhoto.set(null);
    this.galleryActiveIndex.set(index);
    this.galleryOpen.set(true);
  }

  refreshSelectedQuote(): void {
    const room = this.selectedRoom();
    if (room) {
      this.selectRoom(room);
      return;
    }
    this.checkAvailability();
  }

  private extractParamsFromMap(map: ParamMap | null): Params {
    if (!map) return {};
    const out: Params = {};
    for (const key of map.keys) {
      const all = map.getAll(key);
      if (all.length > 1) {
        out[key] = all;
      } else {
        const single = map.get(key);
        if (single !== null) {
          out[key] = single;
        }
      }
    }
    return out;
  }

  ngOnInit(): void {
    const queryParamMap$ = this.route.queryParamMap ?? of(convertToParamMap(this.route.snapshot.queryParams));
    combineLatest([this.route.paramMap, queryParamMap$])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([, params]) => {
        this.latestQueryParamMap = this.route.queryParamMap ? params : null;
        this.promoCode.set(params.get('promoCode')?.trim() ?? '');
        this.requestedRoomTypeId = params.get('roomTypeId');
        this.preferredRoomTypeId = this.requestedRoomTypeId;
        this.autoSwitchedRoomNotice.set(null);
        this.refresh();
      });
  }

  refresh(): void {
    this.clearComparison();
    this.galleryOpen.set(false);
    this.roomPhoto.set(null);
    this.clearStayRecheckTimer();
    this.clearQuoteCountdownTimer();
    this.quoteRemainingSeconds.set(0);
    const slug = this.route.snapshot.paramMap.get('slug');
    if (!slug) {
      this.error.set('Không có cơ sở được chọn.');
      return;
    }
    const generation = ++this.generation;
    const reviewsGen = ++this.reviewsGeneration;
    ++this.quoteGeneration;
    this.failedImageUrls.set(new Set());
    this.property.set(null);
    this.rooms.set([]);
    this.selectedRoom.set(null);
    this.quote.set(null);
    this.stalePreviewQuote.set(null);
    this.availabilityChecked.set(false);
    this.availabilityLoading.set(false);
    this.quoteLoading.set(false);
    this.stayDirtySinceCheck.set(false);
    this.error.set('');
    this.loading.set(true);
    this.reviewsSummary.set(null);
    this.reviewsLoading.set(true);

    this.service.getPropertyReviewsSummary(slug).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: summary => {
        if (reviewsGen !== this.reviewsGeneration) return;
        this.reviewsSummary.set(summary);
        this.reviewsLoading.set(false);
      },
      error: () => {
        if (reviewsGen !== this.reviewsGeneration) return;
        this.reviewsLoading.set(false);
      }
    });

    try {
      const effectiveParams: Params = {
        ...(this.route.snapshot?.queryParams ?? {}),
        ...this.extractParamsFromMap(this.latestQueryParamMap),
      };
      this.rawQueryParams.set(effectiveParams);
      const snapPromo = effectiveParams['promoCode'];
      if (typeof snapPromo === 'string') {
        this.promoCode.set(snapPromo.trim());
      } else if (!this.route.queryParams && !this.route.queryParamMap) {
        this.promoCode.set('');
      }
      this.stay.set(readPublicStay(effectiveParams));
    } catch (error) {
      this.loading.set(false);
      this.error.set((error as Error).message);
      return;
    }

    this.service.getPropertyBySlug(slug).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: property => {
        if (generation !== this.generation) return;
        const normalizedName = normalizePublicDisplayName(property.name);
        this.property.set({
          ...property,
          name: normalizedName,
          tenantBrandName: normalizePublicDisplayName(property.tenantBrandName),
        });
        this.titleService.setTitle(`${normalizedName} — LuxeStay`);
        this.loading.set(false);
        this.checkAvailability({ seedFromPropertyRooms: true });
      },
      error: () => {
        if (generation !== this.generation) return;
        this.loading.set(false);
        this.error.set('Không tải được cơ sở. Vui lòng kiểm tra đường dẫn hoặc thử lại.');
      },
    });
  }

  updateStay(key: keyof PublicStayContext, value: string | number): void {
    this.clearComparison();
    const prevRoomId = this.selectedRoom()?.roomTypeId ?? this.preferredRoomTypeId ?? this.requestedRoomTypeId;
    this.preferredRoomTypeId = prevRoomId;
    this.requestedRoomTypeId = null;
    this.autoSwitchedRoomNotice.set(null);
    this.stay.update(stay => ({ ...stay, [key]: value }));
    ++this.generation;
    ++this.quoteGeneration;
    const currentQuote = this.quote();
    if (currentQuote) {
      this.stalePreviewQuote.set(currentQuote);
    }
    this.quote.set(null);
    this.clearQuoteCountdownTimer();
    this.quoteRemainingSeconds.set(0);
    this.selectedRoom.set(null);
    this.availabilityLoading.set(false);
    this.quoteLoading.set(false);
    this.stayDirtySinceCheck.set(true);
    this.error.set('');

    this.clearStayRecheckTimer();
    if (!this.property()) return;
    this.isRecheckScheduled.set(true);
    this.stayRecheckTimer = setTimeout(() => {
      this.stayRecheckTimer = null;
      this.isRecheckScheduled.set(false);
      const property = this.property();
      if (!property) return;
      try {
        const validStay = readPublicStay({ ...this.stay() });
        if (!this.supportedModes().includes(validStay.rentalType)) {
          return;
        }
        publicStayInterval(validStay, property);
      } catch {
        // Invalid or incomplete stay inputs: keep existing rooms & manual recheck prompt
        return;
      }
      this.checkAvailability();
    }, 300);
  }

  checkAvailability(options?: { seedFromPropertyRooms?: boolean }): void {
    this.clearComparison();
    this.clearStayRecheckTimer();
    const property = this.property();
    if (!property) return;
    const generation = ++this.generation;
    const originalPreferredRoomTypeId = this.preferredRoomTypeId;
    ++this.quoteGeneration;
    const currentQuote = this.quote();
    if (currentQuote) {
      this.stalePreviewQuote.set(currentQuote);
    }
    this.quote.set(null);
    this.clearQuoteCountdownTimer();
    this.quoteRemainingSeconds.set(0);
    this.selectedRoom.set(null);
    this.quoteLoading.set(false);
    this.stayDirtySinceCheck.set(false);
    this.error.set('');
    this.availabilityChecked.set(false);
    this.availabilityLoading.set(false);

    let preflightRoomId: string | null = null;

    try {
      const stay = readPublicStay({ ...this.stay() });
      this.stay.set(stay);
      if (!this.supportedModes().includes(stay.rentalType)) {
        throw new Error('Cơ sở không hỗ trợ hình thức thuê đã chọn. Vui lòng chọn hình thức khác.');
      }
      const interval = publicStayInterval(stay, property);
      this.availabilityLoading.set(true);
      this.availabilityChecked.set(false);

      if (options?.seedFromPropertyRooms && Array.isArray(property.availableRoomTypes) && property.availableRoomTypes.length > 0) {
        const seededRooms = property.availableRoomTypes.filter(
          room => (room.availableRoomsCount ?? room.availableRooms ?? 0) > 0 && (room.maxGuests || room.maxOccupancy || 0) >= stay.guests
        );
        if (seededRooms.length > 0) {
          this.rooms.set(seededRooms);
          const seededTarget = this.requestedRoomTypeId
            ? seededRooms.find(room => room.roomTypeId === this.requestedRoomTypeId)
            : (originalPreferredRoomTypeId
                ? seededRooms.find(room => room.roomTypeId === originalPreferredRoomTypeId) ?? seededRooms[0]
                : seededRooms[0]);
          if (seededTarget) {
            preflightRoomId = seededTarget.roomTypeId;
            this.selectRoom(seededTarget);
          }
        }
      }

      this.service.getAvailability(property.slug, interval).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: rooms => {
          if (generation !== this.generation) return;
          const availableRooms = rooms.filter(room => room.availableRoomsCount > 0 && (room.maxGuests || room.maxOccupancy || 0) >= stay.guests);
          this.rooms.set(availableRooms);
          this.availabilityLoading.set(false);
          this.availabilityChecked.set(true);

          let resolvedTarget: PublicRoomTypeAvailabilityDto | undefined;
          // Deep-linked roomTypeId must match an available room (never silently substitute another room).
          // When interactively editing stay criteria, auto-select the first compatible room with an inline notice if the prior choice no longer fits.
          if (this.requestedRoomTypeId) {
            this.autoSwitchedRoomNotice.set(null);
            resolvedTarget = availableRooms.find(room => room.roomTypeId === this.requestedRoomTypeId);
          } else {
            const preferredMatch = originalPreferredRoomTypeId
              ? availableRooms.find(room => room.roomTypeId === originalPreferredRoomTypeId)
              : undefined;
            if (preferredMatch) {
              this.autoSwitchedRoomNotice.set(null);
              resolvedTarget = preferredMatch;
            } else if (availableRooms.length > 0) {
              const fallbackRoom = availableRooms[0];
              if (originalPreferredRoomTypeId) {
                const roomLabel = fallbackRoom.roomTypeName || fallbackRoom.name || 'hạng phòng phù hợp';
                this.autoSwitchedRoomNotice.set(
                  `Hạng phòng trước đó không đáp ứng đủ ${stay.guests} khách hoặc lịch mới — hệ thống đã tự động chọn "${roomLabel}".`
                );
              } else {
                this.autoSwitchedRoomNotice.set(null);
              }
              this.preferredRoomTypeId = fallbackRoom.roomTypeId;
              resolvedTarget = fallbackRoom;
            } else {
              this.autoSwitchedRoomNotice.set(null);
            }
          }

          if (
            resolvedTarget &&
            preflightRoomId &&
            resolvedTarget.roomTypeId === preflightRoomId &&
            (this.quoteLoading() || this.quote()?.roomTypeId === preflightRoomId)
          ) {
            this.preferredRoomTypeId = resolvedTarget.roomTypeId;
            this.selectedRoom.set(resolvedTarget);
          } else if (resolvedTarget) {
            this.selectRoom(resolvedTarget);
          } else {
            ++this.quoteGeneration;
            this.selectedRoom.set(null);
            this.quote.set(null);
            this.quoteLoading.set(false);
            this.stalePreviewQuote.set(null);
            this.clearQuoteCountdownTimer();
            this.quoteRemainingSeconds.set(0);
          }
        },
        error: () => {
          if (generation !== this.generation) return;
          if (preflightRoomId) {
            ++this.quoteGeneration;
            this.rooms.set([]);
            this.selectedRoom.set(null);
            this.quote.set(null);
            this.quoteLoading.set(false);
            this.clearQuoteCountdownTimer();
            this.quoteRemainingSeconds.set(0);
          }
          this.stalePreviewQuote.set(null);
          this.availabilityLoading.set(false);
          this.stayDirtySinceCheck.set(true);
          this.error.set('Không kiểm tra được tình trạng phòng. Vui lòng thử lại.');
        },
      });
    } catch (error) {
      this.stalePreviewQuote.set(null);
      this.availabilityLoading.set(false);
      this.stayDirtySinceCheck.set(true);
      this.error.set((error as Error).message);
    }
  }

  onUserSelectRoom(room: PublicRoomTypeAvailabilityDto): void {
    if (this.availabilityLoading() || this.stayDirtySinceCheck()) return;
    if (this.quote()?.roomTypeId === room.roomTypeId && !this.quoteExpired()) {
      this.scrollToQuoteAside();
      return;
    }
    this.autoSwitchedRoomNotice.set(null);
    this.selectRoom(room);
  }

  clearComparison(): void {
    this.comparisonRequest?.unsubscribe();
    clearInterval(this.comparisonTimer);
    this.comparison.set(null);
  }

  private requestQuote(property: PublicPropertyDto, room: PublicRoomTypeAvailabilityDto, interval: ReturnType<typeof publicStayInterval>) {
    const promo = this.promoCode();
    return this.service.calculateQuote({
      propertySlug: property.slug,
      roomTypeId: room.roomTypeId,
      ...interval,
      ...(promo ? { promoCode: promo } : {})
    });
  }

  private matchesQuote(price: PublicQuoteDto, property: PublicPropertyDto, room: PublicRoomTypeAvailabilityDto): boolean {
    return hasQuoteTotal(price) && price.roomTypeId === room.roomTypeId &&
      (!price.propertyId || price.propertyId === property.propertyId) &&
      (!price.currency || price.currency === 'VND');
  }

  compareRoom(room: PublicRoomTypeAvailabilityDto): void {
    const property = this.property();
    const selected = this.selectedRoom();
    const interval = this.quoteInterval();
    if (!property || !selected || !interval || selected.roomTypeId === room.roomTypeId ||
        !this.availabilityChecked() || this.availabilityLoading() || this.stayDirtySinceCheck() ||
        !this.rooms().includes(room) || room.availableRoomsCount <= 0 ||
        (room.maxGuests || room.maxOccupancy || 0) < this.stay().guests ||
        (this.comparison()?.room === room && this.comparison()?.pending)) return;

    this.clearComparison();
    this.comparison.set({ room, pending: true });
    const failed = () => this.comparison.set({ room, pending: false });
    try {
      this.comparisonRequest = this.requestQuote(property, room, interval)
        .pipe(timeout(15000), first(), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: price => {
            if (!this.matchesQuote(price, property, room)) return failed();
            const expiry = Date.parse(price.expiresAtUtc);
            const expire = () => {
              if (expiry > Date.now()) return false;
              clearInterval(this.comparisonTimer);
              this.comparison.set({ room, pending: false, expired: true });
              return true;
            };
            if (expire()) return;
            this.comparison.set({ room, pending: false, price });
            this.comparisonTimer = setInterval(expire, 1000);
          },
          error: failed,
        });
    } catch {
      failed();
    }
  }

  selectRoom(room: PublicRoomTypeAvailabilityDto): void {
    const property = this.property();
    if (!property || !this.rooms().some(candidate => candidate.roomTypeId === room.roomTypeId)) return;
    if (!this.supportedModes().includes(this.stay().rentalType)) {
      this.quote.set(null);
      this.stalePreviewQuote.set(null);
      this.error.set('Cơ sở không hỗ trợ hình thức thuê đã chọn.');
      return;
    }
    if (room.roomTypeId !== this.selectedRoom()?.roomTypeId) this.clearComparison();
    this.preferredRoomTypeId = room.roomTypeId;
    const generation = ++this.quoteGeneration;
    this.selectedRoom.set(room);
    const currentQuote = this.quote();
    if (currentQuote) {
      this.stalePreviewQuote.set(currentQuote);
    }
    this.quote.set(null);
    this.quoteLoading.set(true);
    this.error.set('');

    try {
      // Same-day arrivals can shift with the clock. Compare the precise interval sent for the selected room.
      const interval = publicStayInterval(this.stay(), property);
      if (this.quoteInterval()?.startAtUtc !== interval.startAtUtc) this.clearComparison();
      this.quoteInterval.set(interval);
      this.requestQuote(property, room, interval).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: quote => {
          if (generation !== this.quoteGeneration) return;
          if (!this.matchesQuote(quote, property, room)) {
            this.stalePreviewQuote.set(null);
            this.quoteLoading.set(false);
            this.error.set('Chưa có tổng tiền cho phòng này. Vui lòng chọn lại phòng để thử lại.');
            return;
          }
          this.quote.set(quote);
          this.stalePreviewQuote.set(null);
          this.quoteLoading.set(false);
          this.startQuoteCountdown(quote.expiresAtUtc);
        },
        error: () => {
          if (generation !== this.quoteGeneration) return;
          this.stalePreviewQuote.set(null);
          this.quoteLoading.set(false);
          this.error.set('Không lấy được báo giá. Vui lòng chọn lại phòng để thử lại.');
        },
      });
    } catch (error) {
      this.stalePreviewQuote.set(null);
      this.quoteLoading.set(false);
      this.error.set((error as Error).message);
    }
  }

  formatTimeHm(value?: string | null, fallback = '14:00'): string {
    const raw = (value || fallback).trim();
    return raw.length >= 5 ? raw.slice(0, 5) : raw;
  }

  proceedToHold(): void {
    const price = this.quote(), property = this.property(), room = this.selectedRoom();
    if (!price || !property || !room || this.stayDirtySinceCheck() || this.quoteLoading() || this.availabilityLoading()) return;
    if (!this.supportedModes().includes(this.stay().rentalType) || !this.rooms().some(candidate => candidate.roomTypeId === room.roomTypeId)) {
      this.quote.set(null);
      this.stalePreviewQuote.set(null);
      this.selectedRoom.set(null);
      this.error.set('Lựa chọn phòng không còn hợp lệ. Vui lòng kiểm tra phòng trống lại.');
      return;
    }
    if (!Number.isFinite(new Date(price.expiresAtUtc).getTime()) || new Date(price.expiresAtUtc).getTime() <= Date.now()) {
      this.quote.set(null);
      this.stalePreviewQuote.set(null);
      this.error.set('Báo giá đã hết hiệu lực. Vui lòng chọn lại phòng.');
      return;
    }
    const promo = this.promoCode();
    this.router.navigate(['/booking/hold'], {
      queryParams: {
        propertySlug: property.slug,
        roomTypeId: room.roomTypeId,
        ...this.stay(),
        ...(promo ? { promoCode: promo } : {})
      }
    });
  }
}
