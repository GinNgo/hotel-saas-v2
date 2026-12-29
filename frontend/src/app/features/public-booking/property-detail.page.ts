import { SavePropertyComponent } from './save-property.component';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, ParamMap, Params, Router } from '@angular/router';
import { SafeResourceUrl, Title } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, of, Subject, switchMap, Subscription, first, timeout } from 'rxjs';
import { ReviewPhotosComponent } from '../../shared/components/review-photos/review-photos.component';
import { I18nService } from '../../core/i18n/i18n.service';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { BreadcrumbItem } from '../../core/services/breadcrumb.utils';
import { PublicPropertyDto, PublicQuoteDto, PublicRoomTypeAvailabilityDto, RentalType, PropertyReviewsSummaryDto, GuestReviewDto, PropertyReviewFilters } from '../../core/models/public-booking.model';
import { PublicStayContext, publicStayInterval, readPublicStay } from '../../core/models/public-stay-context';
import { cancellationLabel, hasQuoteTotal } from './public-quote.util';
import { tryCopyText } from './public-clipboard.util';
import { BookingDatePickerComponent, BreadcrumbComponent, GalleryPhotoItem, PhotoGalleryModalComponent, PaginationComponent, EmptyStateComponent } from '../../shared';
import { VndCurrencyPipe } from '../../shared/pipes/vnd-currency.pipe';
import { hotelImageSrcset, isSystemFallbackImageUrl, resolvePropertyGallery, resolveRoomThumbnail } from '../../core/utils';
import { assignedGalleryPhotos, getPropertyMonogram, retryHotelImagePreview } from '../../core/utils/hotel-image.util';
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
  assignedPropertyPhotos,
  isLiveSeededCatalogPropertySlug,
  normalizePublicDisplayName,
  resolveInvariantPropertyCardMedia,
  resolvePropertyCoordinates,
  translateLandmarkCategory,
} from './public-booking-display.util';

const PROPERTY_ERRORS_EN: Readonly<Record<string, string>> = {
  'Không có cơ sở được chọn.': 'No property selected.',
  'Không tải được cơ sở. Vui lòng kiểm tra đường dẫn hoặc thử lại.': 'Unable to load the property. Check the link or try again.',
  'Cơ sở không hỗ trợ hình thức thuê đã chọn. Vui lòng chọn hình thức khác.': 'This property does not offer the selected stay type. Choose another option.',
  'Không kiểm tra được tình trạng phòng. Vui lòng thử lại.': 'Unable to check availability. Please try again.',
  'Cơ sở không hỗ trợ hình thức thuê đã chọn.': 'This property does not offer the selected stay type.',
  'Không lấy được báo giá. Vui lòng chọn lại phòng để thử lại.': 'Unable to get a quote. Please select the room again.',
  'Lựa chọn phòng không còn hợp lệ. Vui lòng kiểm tra phòng trống lại.': 'Your room selection is no longer valid. Please check availability again.',
  'Báo giá đã hết hiệu lực. Vui lòng chọn lại phòng.': 'The quote has expired. Please select the room again.',
  'Hiện mỗi lượt đặt hỗ trợ một phòng.': 'You can book one room at a time.',
  'Hình thức thuê không hợp lệ.': 'Invalid stay type.',
  'Ngày lưu trú không hợp lệ.': 'Invalid stay dates.',
  'Giờ nhận phòng không hợp lệ.': 'Invalid check-in time.',
  'Số khách phải từ 1 đến 20.': 'Choose between 1 and 20 guests.',
  'Số giờ thuê không hợp lệ.': 'Invalid stay duration.',
  'Ngày trả phòng phải sau ngày nhận phòng.': 'Check-out must be after check-in.',
  'Ngày nhận phòng không được ở quá khứ.': 'Check-in cannot be in the past.',
  'Cơ sở không hỗ trợ hình thức thuê này.': 'This property does not offer this stay type.',
  'Cơ sở chưa công bố giờ nhận/trả phòng.': 'Check-in and check-out times are not yet available.',
  'Khoảng thời gian lưu trú không hợp lệ hoặc đã qua.': 'The stay period is invalid or has already passed.',
};

const PROPERTY_LABELS_EN: Readonly<Record<string, string>> = {
  'Khách sạn & Lưu trú': 'Accommodation',
  'Khách sạn': 'Hotel',
  'Biệt thự': 'Villa',
  'Resort nghỉ dưỡng': 'Resort',
  'Căn hộ dịch vụ': 'Serviced apartment',
  'Khách sạn Boutique': 'Boutique hotel',
  'Nhà khách (B&B)': 'Guesthouse (B&B)',
  'Nhà nghỉ': 'Motel',
  'Điểm tham quan': 'Attraction',
  'Chợ đêm & Ẩm thực': 'Night markets and dining',
  'Bãi biển & Đảo': 'Beaches and islands',
  'Di sản & Phố cổ': 'Heritage and old towns',
  'Trung tâm thành phố': 'City center',
  'Sân bay & Nhà ga': 'Airports and stations',
  'Công viên giải trí': 'Theme parks',
  'Núi & Cao nguyên': 'Mountains and highlands',
  'Sinh thái & Thiên nhiên': 'Nature and ecotourism',
  'Tâm linh & Chùa tháp': 'Temples and religious sites',
  'Mua sắm': 'Shopping',
  'Bảo tàng': 'Museums',
  'Hồ & Cảnh quan': 'Lakes and scenic spots',
  'Sông nước': 'Rivers and waterways',
  'Điều hòa': 'Air conditioning',
  'Máy lạnh': 'Air conditioning',
  'Wi-Fi miễn phí': 'Free Wi-Fi',
  'Wifi miễn phí': 'Free Wi-Fi',
  'Hồ bơi': 'Pool',
  'Bữa sáng': 'Breakfast',
  'Bao gồm bữa sáng': 'Breakfast included',
  'Bồn tắm': 'Bathtub',
  'Giường đôi': 'Double bed',
  'Giường đơn': 'Single bed',
  '1 giường đôi': '1 double bed',
  '2 giường đơn': '2 single beds',
  'Ban công': 'Balcony',
  'Tủ lạnh': 'Refrigerator',
  'Máy sấy tóc': 'Hair dryer',
  'Bàn làm việc': 'Desk',
  'Phòng tắm riêng': 'Private bathroom',
  'Két an toàn': 'Safe',
  'Hướng biển': 'Sea view',
  'Hướng thành phố': 'City view',
  'Bãi đỗ xe': 'Parking',
};

@Component({
  selector: 'app-property-detail',
  standalone: true,
  imports: [SavePropertyComponent, CommonModule, FormsModule, BreadcrumbComponent, PhotoGalleryModalComponent, BookingDatePickerComponent, VndCurrencyPipe, OsmTileMapComponent, ReviewPhotosComponent, PaginationComponent, EmptyStateComponent],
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
            <span class="text-xs sm:text-sm font-medium">{{ displayError() }}</span>
          </div>
          <button type="button" (click)="refresh()" class="min-h-11 px-4 py-1.5 rounded-xl bg-[var(--status-danger-fg)] text-[var(--surface-card)] text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0">
            {{ i18n.pick('Thử lại', 'Try again') }}
          </button>
        </div>
      }

      @if (loading()) {
        <div
          role="status"
          data-testid="property-detail-skeleton"
          [attr.aria-label]="i18n.pick('Đang tải hồ sơ chỗ nghỉ', 'Loading property details')"
          class="space-y-6 sm:space-y-8 animate-pulse"
        >
          <span class="sr-only">{{ i18n.pick('Đang tải hồ sơ chỗ nghỉ & biểu giá…', 'Loading property details and rates…') }}</span>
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
                <span>{{ hotel.starRating }} {{ i18n.pick('sao', hotel.starRating === 1 ? 'star' : 'stars') }}</span>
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
              [title]="i18n.pick('Xem vị trí & chỉ đường trên Google Maps', 'View location and directions on Google Maps')"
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
                <span>{{ reviewsSummary()?.totalReviews ?? hotel.reviewCount }} {{ i18n.pick('đánh giá xác thực', 'verified reviews') }}</span>
                <i class="pi pi-angle-right text-[var(--brand-primary)]" aria-hidden="true"></i>
              </button>
            } @else if (!reviewsLoading()) {
              <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Chưa có đánh giá', 'No reviews yet') }}</p>
            }
            <button type="button" (click)="scrollToSection('location-map-title')"
              class="min-h-11 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)] hover:underline underline-offset-4">
              <i class="pi pi-map" aria-hidden="true"></i>{{ i18n.pick('Bản đồ', 'Map') }}
            </button>
          </div>
          @if (rooms().length) {
            <button type="button" (click)="scrollToRoomsSection()"
              class="hidden lg:inline-flex items-center justify-center gap-2 px-5 min-h-12 text-sm rounded-xl font-bold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] hover:bg-[var(--brand-primary-hover)]">
              {{ i18n.pick('Chọn phòng', 'Select room') }} <i class="pi pi-angle-down" aria-hidden="true"></i>
            </button>
          }
        </header>

        <section [attr.aria-label]="i18n.pick('Bộ sưu tập ảnh chỗ nghỉ', 'Property photos')" class="overflow-hidden rounded-2xl bg-[var(--surface-card)]">
          @if (propertyGalleryUrls(hotel); as galleryUrls) {
            @if (galleryUrls.length > 0) {
              @let count = galleryUrls.length;
              <div
                data-testid="property-gallery-grid"
                class="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] md:grid md:overflow-visible md:gap-1"
                [ngClass]="{
                  'md:grid-cols-12 md:min-h-[clamp(17rem,25vw,20rem)]': count === 1,
                  'md:h-[clamp(17rem,27vw,21rem)]': count > 1,
                  'md:grid-cols-2': count === 2,
                  'md:grid-cols-3': count === 3,
                  'md:grid-cols-4': count >= 4,
                  'md:grid-rows-2': count >= 3
                }"
              >
                @for (url of galleryUrls; track url; let i = $index) {
                  <button
                    type="button"
                    [attr.data-testid]="i === 0 ? 'hero-photo-container' : null"
                    [attr.aria-label]="count === 1 ? i18n.pick('Phóng to ảnh cơ sở', 'Enlarge property photo') : i === 0
                      ? i18n.pick('Xem tất cả ' + count + ' ảnh của ', 'View all ' + count + ' photos of ') + hotel.name
                      : i18n.pick('Xem ảnh ' + (i + 1) + ' trên ' + count + ' của ', 'View photo ' + (i + 1) + ' of ' + count + ' at ') + hotel.name"
                    aria-haspopup="dialog"
                    (click)="openGallery(i)"
                    class="relative group shrink-0 w-full min-w-0 min-h-0 aspect-[8/5] max-h-80 snap-start overflow-hidden cursor-zoom-in md:aspect-auto md:max-h-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
                    [ngClass]="{
                      'md:col-span-8': count === 1,
                      'md:row-span-2': count >= 3 && i === 0,
                      'md:col-span-2': (count >= 3 && i === 0) || (count === 4 && i === 1),
                      'md:hidden': i >= 5
                    }"
                  >
                    <img
                      [attr.sizes]="i === 0 && (count === 1 || count === 3)
                        ? '(min-width: 1280px) 820px, (min-width: 768px) 66vw, 100vw'
                        : '(min-width: 1280px) 614px, (min-width: 768px) 50vw, 100vw'"
                      [attr.srcset]="hotelImageSrcset(url)"
                      [src]="url"
                      [alt]="hotel.name + i18n.pick(' - Ảnh ', ' - Photo ') + (i + 1)"
                      (error)="onImageError(url, $event)"
                      [attr.loading]="i === 0 ? 'eager' : 'lazy'"
                      [attr.decoding]="i === 0 ? 'sync' : 'async'"
                      [attr.fetchpriority]="i === 0 ? 'high' : 'auto'"
                      class="absolute inset-0 w-full h-full object-cover"
                    />
                    @if (isFallbackHeroImage(url)) {
                      <span class="absolute top-2 left-2 rounded-lg bg-black/70 text-white px-2 py-1 text-xs">{{ i18n.pick('Ảnh minh họa', 'Illustration') }}</span>
                    }
                    @if (count === 1) {
                      <span data-testid="single-photo-zoom-hint" aria-hidden="true"
                        class="absolute top-3 right-3 grid place-items-center size-11 rounded-full bg-black/65 text-white">
                        <i class="pi pi-expand"></i>
                      </span>
                    } @else {
                      <span data-testid="mobile-gallery-count-pill" aria-hidden="true"
                        class="md:hidden absolute top-3 right-3 inline-flex items-center gap-2 rounded-full bg-black/65 text-white px-3 py-1.5 text-xs font-semibold tabular-nums">
                        <i class="pi pi-images"></i>{{ i + 1 }} / {{ count }} {{ i18n.pick('ảnh', 'photos') }}
                      </span>
                      @if (i === 0) {
                        <span data-testid="desktop-gallery-view-all-pill" aria-hidden="true"
                          class="hidden md:inline-flex absolute bottom-4 left-4 items-center gap-2 min-h-11 px-4 rounded-xl text-sm font-semibold bg-[var(--surface-card)] text-[var(--text-primary)] tabular-nums">
                          <i class="pi pi-images"></i>{{ i18n.pick('Xem tất cả', 'View all') }} {{ count }} {{ i18n.pick('ảnh', 'photos') }}
                        </span>
                      }
                      @if (i === 4 && count > 5) {
                        <span aria-hidden="true" class="hidden md:grid absolute inset-0 place-items-center bg-black/55 text-white text-lg font-bold tabular-nums">
                          +{{ count - 5 }} {{ i18n.pick('ảnh', 'photos') }}
                        </span>
                      }
                    }
                  </button>
                }

                @if (count === 1) {
                  <div
                    data-testid="single-photo-highlights"
                    class="hidden md:flex md:col-span-4 min-w-0 p-4 lg:p-6 flex-col justify-center gap-5 [overflow-wrap:anywhere]"
                  >
                    <div class="space-y-4 min-w-0">
                      <div class="font-display text-lg lg:text-xl font-bold text-[var(--text-primary)]">
                        {{ i18n.pick('Điểm nổi bật tại cơ sở', 'Property highlights') }}
                      </div>
                      <ul class="space-y-3 text-sm text-[var(--text-secondary)]">
                        <li class="flex items-start gap-2">
                          <i class="pi pi-clock text-[var(--brand-primary)] text-xs mt-0.5 shrink-0" aria-hidden="true"></i>
                          <span class="tabular-nums text-pretty">{{ i18n.pick('Nhận phòng từ', 'Check-in from') }} {{ formatTimeHm(hotel.checkInTime, '14:00') }} &middot; {{ i18n.pick('Trả phòng trước', 'Check-out by') }} {{ formatTimeHm(hotel.checkOutTime, '12:00') }}</span>
                        </li>
                        <li class="flex items-start gap-2">
                          <i class="pi pi-calendar text-[var(--brand-primary)] text-sm mt-1 shrink-0" aria-hidden="true"></i>
                          <span class="text-pretty">{{ supportedModesSummary() }}</span>
                        </li>
                        @if (nearestLandmarkSummary(hotel); as landmarkFact) {
                          <li class="flex items-start gap-2">
                            <i class="pi pi-compass text-[var(--brand-primary)] text-sm mt-1 shrink-0" aria-hidden="true"></i>
                            <span class="tabular-nums text-pretty">{{ landmarkFact }}</span>
                          </li>
                        }
                        <li class="flex items-start gap-2">
                          <i class="pi pi-star text-[var(--brand-primary)] text-sm mt-1 shrink-0" aria-hidden="true"></i>
                          <span class="tabular-nums text-pretty">{{ verifiedRatingHighlight(hotel) }}</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      (click)="scrollToRoomsSection()"
                      class="min-h-11 w-full px-4 py-2 rounded-xl bg-[var(--brand-primary-50)] hover:underline text-[var(--brand-primary)] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                    >
                      <span>{{ i18n.pick('Xem hạng phòng & biểu giá', 'View room types and rates') }}</span>
                      <i class="pi pi-arrow-down text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                    </button>
                  </div>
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
                  <p class="text-sm font-semibold text-[var(--text-primary)]">{{ i18n.pick('Cơ sở chưa tải lên hình ảnh thực tế', 'This property has not uploaded photos yet') }}</p>
                  <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Thông tin hạng phòng, lịch trống và báo giá bên dưới được đồng bộ trực tiếp từ hệ thống.', 'Room types, availability and rates below are updated in real time.') }}</p>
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
                  {{ i18n.pick('Chọn hạng phòng', 'Choose a room type') }}
                </h2>
                @if (rooms().length > 0 && !stayDirtySinceCheck() && !availabilityLoading()) {
                  <span class="text-xs font-semibold text-[var(--text-secondary)] bg-[var(--surface-subtle)] px-3 py-1 rounded-full border border-[var(--border-subtle)] tabular-nums">
                    {{ rooms().length }} {{ i18n.pick('hạng phù hợp', 'matching room types') }}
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
                [attr.aria-label]="i18n.pick('Tóm tắt lịch lưu trú', 'Stay summary')"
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
                  <span>{{ i18n.pick('Đổi lịch & khách', 'Change dates and guests') }}</span>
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
                      <h2 id="stay-title" class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] text-balance">{{ i18n.pick('Chọn Lịch & Kiểm Tra Phòng Trống', 'Choose dates and check availability') }}</h2>
                      <p class="text-xs text-[var(--text-muted)] text-pretty">{{ i18n.pick('Kiểm tra phòng trống và báo giá trực tiếp từ cơ sở', 'Check live availability and rates from the property') }}</p>
                    </div>
                  </div>

                  <div class="hidden sm:flex items-center gap-1.5 text-xs text-[var(--text-secondary)] shrink-0">
                    <i class="pi pi-check-circle text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Khóa phòng tự động', 'Automatic room hold') }}</span>
                  </div>
                </div>

                <!-- Mode tabs & guest stepper -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span class="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                      {{ i18n.pick('Hình thức thuê', 'Stay type') }}
                    </span>
                    <div
                      data-testid="stay-mode-tabs"
                      role="group"
                      [attr.aria-label]="i18n.pick('Hình thức thuê', 'Stay type')"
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
                            {{ modeLabel(mode) }}
                          </span>
                          <span
                            class="block text-xs font-medium opacity-90 tabular-nums"
                          >
                            {{ mode === 'Daily' ? i18n.pick('Nhận ', 'Check-in ') + formatTimeHm(hotel.checkInTime, '14:00') + i18n.pick(' - Trả ', ' - Check-out ') + formatTimeHm(hotel.checkOutTime, '12:00') : mode === 'Hourly' ? i18n.pick('Linh hoạt theo giờ', 'Flexible hourly stay') : formatTimeHm(hotel.overnightCheckInTime, '21:00') + ' - ' + formatTimeHm(hotel.overnightCheckOutTime, '10:00') }}
                          </span>
                        </button>
                      }
                    </div>
                  </div>

                  <div>
                    <label for="stay-guests" class="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                      {{ i18n.pick('Số khách (một phòng)', 'Guests (one room)') }}
                    </label>
                    <div
                      class="flex items-center border border-[var(--border-strong)] rounded-xl px-0.5 min-h-11 bg-[var(--surface-canvas)] hover:border-[var(--brand-primary)] transition-colors"
                      role="group"
                      [attr.aria-label]="i18n.pick('Số khách (một phòng)', 'Guests (one room)')"
                    >
                      <button
                        type="button"
                        data-testid="stay-guests-decrease"
                        (click)="adjustGuests(-1)"
                        [disabled]="stay().guests <= 1"
                        [attr.aria-label]="i18n.pick('Giảm số khách', 'Decrease guest count')"
                        class="min-w-11 min-h-11 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] font-bold flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        -
                      </button>
                      <output
                        id="stay-guests"
                        [attr.aria-label]="i18n.pick('Số khách (một phòng)', 'Guests (one room)')"
                        aria-live="polite"
                        aria-atomic="true"
                        class="flex-1 text-center text-xs sm:text-sm font-semibold text-[var(--text-primary)] whitespace-nowrap px-2 tabular-nums"
                      >
                        {{ stayGuestsSummary() }}
                      </output>
                      <button
                        type="button"
                        data-testid="stay-guests-increase"
                        (click)="adjustGuests(1)"
                        [disabled]="stay().guests >= 20"
                        [attr.aria-label]="i18n.pick('Tăng số khách', 'Increase guest count')"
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
                  <span class="tabular-nums">{{ i18n.pick('Giờ Việt Nam', 'Vietnam time') }} &bull; {{ i18n.pick('nhận', 'check-in') }} {{ formatTimeHm(hotel.checkInTime, '14:00') }} / {{ i18n.pick('trả', 'check-out') }} {{ formatTimeHm(hotel.checkOutTime, '12:00') }} {{ i18n.pick('theo cấu hình cơ sở. Tồn phòng được kiểm tra trực tiếp.', 'as set by the property. Availability is checked live.') }}</span>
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
                      <span>{{ i18n.pick('Đang cập nhật giá…', 'Updating rates…') }}</span>
                    } @else {
                      <i class="pi pi-search text-sm" aria-hidden="true"></i>
                      <span>{{ i18n.pick('Cập nhật giá', 'Update rates') }}</span>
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
                    <span>{{ i18n.pick('Thu gọn', 'Collapse') }}</span>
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
                      <span>{{ i18n.pick('Giữ phòng tạm thời 15 phút', '15-minute room hold') }}</span>
                    </span>
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-card)] text-[var(--text-primary)] font-semibold">
                      <i class="pi pi-shield text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                      <span>{{ cancellationPolicy() }}</span>
                    </span>
                  </div>
                  <p class="text-xs text-[var(--text-secondary)]">
                    {{ i18n.pick('Phí hủy muộn', 'Late cancellation fee') }} {{ lateCancellationFeePercent() }}% &bull; {{ i18n.pick('Hủy lượt giữ phòng chưa thanh toán 0đ', 'Free cancellation of unpaid holds') }} &bull; {{ i18n.pick('Xem trước phí hủy theo chính sách cơ sở', 'Preview cancellation fees under the property’s policy') }}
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
                  <span>{{ i18n.pick('Đang cập nhật phòng trống và báo giá theo lịch mới…', 'Updating availability and rates for your new dates…') }}</span>
                </div>
              } @else if (availabilityLoading()) {
                <div role="status" class="bg-[var(--surface-card)] rounded-3xl p-10 border border-[var(--border-subtle)] text-center flex flex-col items-center gap-2 shadow-sm">
                  <i class="pi pi-spin pi-spinner text-2xl text-[var(--brand-primary)]" aria-hidden="true"></i>
                  <p class="text-xs font-medium text-[var(--text-muted)]">{{ i18n.pick('Đang đối soát tình trạng phòng từ cơ sở…', 'Checking availability with the property…') }}</p>
                </div>
              } @else if (stayDirtySinceCheck() && !isRecheckScheduled() && !availabilityLoading()) {
                <div
                  data-testid="stay-changed-recheck-notice"
                  class="bg-[var(--status-warning-bg)] p-6 sm:p-8 rounded-3xl border border-[var(--status-warning-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
                >
                  <div class="space-y-1">
                    <p class="text-sm font-bold text-[var(--status-warning-fg)]">{{ i18n.pick('Lịch lưu trú hoặc số khách đã thay đổi', 'Your dates or guest count have changed') }}</p>
                    <p class="text-xs text-[var(--status-warning-fg)]">
                      {{ i18n.pick('Bấm kiểm tra lại để cập nhật danh sách phòng trống và tính lại báo giá cho lịch mới.', 'Check availability again to see available rooms and rates for your new dates.') }}
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="checkAvailability()"
                    class="min-h-11 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-xs"
                  >
                    <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Kiểm tra lại phòng trống', 'Check availability again') }}</span>
                  </button>
                </div>
              } @else if (availabilityChecked() && rooms().length === 0) {
                <div class="bg-[var(--surface-card)] p-10 rounded-3xl border border-[var(--border-subtle)] text-center space-y-2 shadow-sm">
                  <i class="pi pi-calendar-times text-4xl text-[var(--text-muted)]" aria-hidden="true"></i>
                  <p class="text-sm font-bold text-[var(--text-primary)]">{{ i18n.pick('Không có phòng phù hợp lịch và số khách đã chọn.', 'No rooms match your dates and guest count.') }}</p>
                  <p class="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                    {{ i18n.pick('Hãy thử đổi khoảng thời gian nhận/trả phòng hoặc giảm bớt số lượng khách để tìm kiếm các lựa chọn phòng trống khác.', 'Try different check-in and check-out times or fewer guests to see more options.') }}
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
                          [attr.aria-label]="i18n.pick('Phóng to ảnh ', 'Enlarge photo of ') + (room.name || room.roomTypeName || i18n.pick('phòng', 'room'))"
                          class="relative block w-full h-full cursor-zoom-in group">
                          <img [src]="roomPhotoUrl" [alt]="room.name || room.roomTypeName"
                            (error)="onImageError(roomPhotoUrl)" width="176" height="128" loading="lazy"
                            class="w-full h-full object-cover motion-safe:group-hover:scale-105 transition-transform duration-500" />
                          @if (isFallbackHeroImage(roomPhotoUrl)) {
                            <span class="absolute top-2 left-2 rounded-md bg-black/70 text-white px-2 py-1 text-xs">{{ i18n.pick('Ảnh minh họa', 'Illustration') }}</span>
                          }
                          @if (roomImages(room).length > 1) {
                            <span class="absolute bottom-2 left-2 rounded-md bg-black/70 text-white px-2 py-1 text-xs">{{ roomImages(room).length }} {{ i18n.pick('ảnh', 'photos') }}</span>
                          }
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
                          <span class="text-xs font-medium text-[var(--text-secondary)]">{{ i18n.pick('Chưa có ảnh phòng', 'No room photos yet') }}</span>
                        </div>
                      }
                    </div>
                    <div class="flex-1 min-w-0 w-full space-y-2 [overflow-wrap:anywhere]">
                      <div class="flex items-center gap-2 flex-wrap">
                        <h3 class="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                          {{ room.name || room.roomTypeName }}
                        </h3>
                        <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] tabular-nums">
                          {{ i18n.pick('Còn', '') }} {{ room.availableRoomsCount ?? room.availableRooms }} {{ i18n.pick('phòng trống', (room.availableRoomsCount ?? room.availableRooms) === 1 ? 'room left' : 'rooms left') }}
                        </span>
                      </div>
                      <p class="text-sm text-[var(--text-secondary)] flex flex-wrap items-center gap-1.5">
                        @if (room.maxGuests || room.maxOccupancy) {
                          <span class="inline-flex items-center gap-1">
                            <i class="pi pi-users text-[var(--text-muted)]" aria-hidden="true"></i>
                            <span>{{ room.maxGuests || room.maxOccupancy }} {{ i18n.pick('khách', (room.maxGuests || room.maxOccupancy) === 1 ? 'guest' : 'guests') }}</span>
                          </span>
                        }
                        @if (room.areaSqm || room.squareMeters) {
                          <span>&bull;</span>
                          <span>{{ room.areaSqm || room.squareMeters }} m²</span>
                        }
                        @if (room.bedConfiguration || room.bedType) {
                          <span>&bull;</span>
                          <span>{{ displayLabel(room.bedConfiguration || room.bedType) }}</span>
                        }
                      </p>
                      @if (room.amenities?.length || room.description) {
                        <details class="text-sm">
                          <summary class="inline-flex items-center gap-2 cursor-pointer min-h-11 text-[var(--brand-primary)] font-semibold hover:underline">
                            <i class="pi pi-info-circle text-xs" aria-hidden="true"></i>
                            {{ room.amenities?.length ? i18n.pick('Xem tiện nghi (', 'View amenities (') + room.amenities.length + ')' : i18n.pick('Chi tiết phòng', 'Room details') }}
                          </summary>
                          @if (room.description) {
                            <p class="text-[var(--text-secondary)] mb-2">{{ room.description }}</p>
                          }
                          <ul class="flex flex-wrap gap-2 text-[var(--text-secondary)]">
                            @for (amenity of room.amenities; track $index) {
                              <li class="inline-flex items-center gap-1.5"><i class="pi pi-check text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>{{ displayLabel(amenity) }}</li>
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
                            {{ i18n.pick('Giá cơ bản', 'Base rate') }} {{ basePrice | vndCurrency }}
                            <span data-testid="room-base-price-unit">{{ roomPriceUnit(room) }}</span>
                          </p>
                        } @else if (room.calculatedQuoteTotal > 0 && quote()?.roomTypeId !== room.roomTypeId) {
                          <p class="text-sm font-medium tabular-nums">{{ i18n.pick('Tạm tính cả kỳ nghỉ', 'Estimated stay total') }} {{ room.calculatedQuoteTotal | vndCurrency }}</p>
                        } @else if (quote()?.roomTypeId !== room.roomTypeId) {
                          <p class="text-sm text-[var(--text-muted)]">{{ i18n.pick('Báo giá theo lịch', 'Rate for your dates') }}</p>
                        }
                      }
                    </div>
                    <button
                      type="button"
                      (click)="onUserSelectRoom(room)"
                      [attr.aria-pressed]="selectedRoom()?.roomTypeId === room.roomTypeId"
                      [attr.aria-label]="(selectedRoom()?.roomTypeId === room.roomTypeId ? i18n.pick('Đang chọn hạng phòng này', 'Selected room type') : i18n.pick('Chọn phòng & xem báo giá', 'Select room and view quote')) + ' · ' + (room.name || room.roomTypeName || room.code || '')"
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
                        <span>{{ i18n.pick('Đang chọn hạng phòng này', 'Selected room type') }}</span>
                      } @else {
                        <span>{{ i18n.pick('Chọn phòng & xem báo giá', 'Select room and view quote') }}</span>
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
                          [attr.aria-label]="(comparing ? i18n.pick('Ẩn so sánh', 'Hide comparison') : i18n.pick('So sánh tổng giá', 'Compare total prices')) + ' · ' + (room.name || room.roomTypeName || room.code) + i18n.pick(' và ', ' and ') + (chosen.name || chosen.roomTypeName || chosen.code)"
                          (click)="comparing ? clearComparison() : compareRoom(room)">
                          {{ comparing ? i18n.pick('Ẩn so sánh', 'Hide comparison') : i18n.pick('So sánh tổng giá với phòng đang chọn', 'Compare total with selected room') }}
                        </button>
                        <div role="status" aria-atomic="true">
                          @if (comparing) {
                            <div data-testid="room-comparison" class="pb-2 space-y-2">
                              <p class="text-xs text-[var(--text-secondary)] tabular-nums">{{ i18n.pick('Tổng tiền ·', 'Total ·') }} {{ stayWindowSummary() }} · {{ stayGuestsSummary() }}</p>
                              @if (quoteInterval(); as interval) {
                                <p class="text-xs text-[var(--text-secondary)] tabular-nums">
                                  {{ i18n.pick('Nhận', 'Check-in') }} {{ interval.startAtUtc | date:'HH:mm dd/MM':'+0700' }} {{ i18n.pick('· Trả', '· Check-out') }} {{ interval.endAtUtc | date:'HH:mm dd/MM':'+0700' }}
                                </p>
                              }
                              <dl class="grid grid-cols-2 gap-x-3 gap-y-1 [overflow-wrap:anywhere]">
                                <dt>{{ chosen.name || chosen.roomTypeName || chosen.code }} {{ i18n.pick('(đang chọn)', '(selected)') }}</dt>
                                <dd class="row-start-2 col-start-1 font-bold tabular-nums">
                                  @if (quoteLoading()) {
                                    {{ i18n.pick('Đang lấy báo giá…', 'Getting quote…') }}
                                  } @else if (quote() && !quoteExpired()) {
                                    {{ quote()?.totalAmount | vndCurrency }}
                                  } @else {
                                    {{ quoteExpired() ? i18n.pick('Báo giá hết hạn', 'Quote expired') : i18n.pick('Chưa có báo giá', 'No quote yet') }}
                                    <button type="button" class="block min-h-11 underline text-[var(--brand-primary)]" (click)="refreshSelectedQuote()">{{ i18n.pick('Lấy lại giá phòng đang chọn', 'Refresh selected room rate') }}</button>
                                  }
                                </dd>
                                <dt class="col-start-2 row-start-1">{{ room.name || room.roomTypeName || room.code }}</dt>
                                <dd class="row-start-2 col-start-2 font-bold tabular-nums">
                                  @if (comparison()?.pending) {
                                    {{ i18n.pick('Đang lấy báo giá…', 'Getting quote…') }}
                                  } @else if (comparison()?.price; as alternative) {
                                    {{ alternative.totalAmount | vndCurrency }}
                                  } @else {
                                    {{ comparison()?.expired ? i18n.pick('Báo giá hết hạn', 'Quote expired') : i18n.pick('Chưa có báo giá', 'No quote yet') }}
                                    <button type="button" class="block min-h-11 underline text-[var(--brand-primary)]" (click)="compareRoom(room)">{{ i18n.pick('Thử lại', 'Try again') }}</button>
                                  }
                                </dd>
                              </dl>
                              @if (comparison()?.price) {
                                <button type="button" data-testid="choose-compared-room"
                                  class="min-h-11 w-full px-3 py-2 border border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold rounded-xl"
                                  (click)="onUserSelectRoom(room)">
                                  {{ i18n.pick('Chọn', 'Choose') }} {{ room.name || room.roomTypeName || room.code }}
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
                      {{ i18n.pick('Vị trí &amp; bản đồ', 'Location and map') }}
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
                      [attr.aria-label]="i18n.pick('Sao chép tọa độ GPS ', 'Copy GPS coordinates ') + formatCoordinate(hotel.latitude) + ', ' + formatCoordinate(hotel.longitude)"
                      [title]="i18n.pick('Sao chép tọa độ GPS', 'Copy GPS coordinates')"
                    >
                      <i class="pi pi-compass text-[var(--brand-primary)] text-xs" aria-hidden="true"></i>
                      <span class="font-mono tabular-nums text-[var(--text-primary)]">{{ formatCoordinate(hotel.latitude) }}, {{ formatCoordinate(hotel.longitude) }}</span>
                      <span class="text-[var(--border-strong)]" aria-hidden="true">|</span>
                      <span class="font-sans font-semibold text-[var(--brand-primary)]">{{ copiedCoordinates() ? i18n.pick('Đã sao chép!', 'Copied!') : i18n.pick('Sao chép', 'Copy') }}</span>
                    </button>
                    <span role="status" class="text-xs text-[var(--text-secondary)] break-words" [class.sr-only]="!manualCoordinates()">
                      @if (manualCoordinates()) {
                        {{ i18n.pick('Không thể tự động sao chép. Hãy sao chép thủ công tọa độ', 'Automatic copying is unavailable. Copy these coordinates manually') }}
                        <span class="select-all font-mono">{{ manualCoordinates() }}</span>
                      } @else if (copiedCoordinates()) {
                        {{ i18n.pick('Đã sao chép tọa độ.', 'Coordinates copied.') }}
                      }
                    </span>
                  }
                  <a
                    [href]="googleMapsDirectionsUrl()"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="min-h-11 px-3.5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                    [title]="i18n.pick('Mở chỉ đường trên Google Maps', 'Get directions on Google Maps')"
                  >
                    <i class="pi pi-directions text-[var(--brand-primary-fg)] text-xs" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Chỉ đường', 'Directions') }}</span>
                  </a>
                  @if (hasGpsCoordinates()) {
                    <a
                      [href]="googleMapsStreetViewUrl()"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="min-h-11 px-3.5 py-2 rounded-xl bg-[var(--status-warning-bg)] hover:opacity-90 text-[var(--status-warning-fg)] border border-[var(--status-warning-border)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      [title]="i18n.pick('Xem ảnh đường phố quanh cơ sở', 'View streets around the property')"
                    >
                      <i class="pi pi-eye text-xs" aria-hidden="true"></i>
                      <span>{{ i18n.pick('Xem phố', 'Street View') }}</span>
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
                    [ariaLabel]="i18n.pick('Bản đồ vị trí cơ sở lưu trú', 'Property location map')"
                  />
                } @else {
                  <div class="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2 text-[var(--text-secondary)]">
                    <i class="pi pi-map-marker text-2xl text-[var(--text-muted)]" aria-hidden="true"></i>
                    <p class="text-xs font-semibold">{{ i18n.pick('Vị trí chi tiết đang được cập nhật — bấm Chỉ đường để mở bản đồ ngoài.', 'The exact location is being updated. Select Directions to open the map.') }}</p>
                  </div>
                }
                @if (!hasGpsCoordinates() && locationMarkers().length > 0) {
                  <div
                    data-testid="property-approximate-location-pill"
                    class="absolute top-3 left-3 z-30 bg-[var(--surface-card)] backdrop-blur-md px-3 py-1 rounded-xl border border-[var(--border-subtle)] shadow-sm text-xs font-medium text-[var(--text-primary)]"
                  >
                    {{ i18n.pick('Vị trí khu vực ước tính theo địa chỉ', 'Approximate location based on the address') }}
                  </div>
                }
              </div>

              <!-- Địa danh xung quanh -->
              @if (isValidMapCoordinateForHotel(hotel) && hotel.nearbyLandmarks?.length) {
                <div class="space-y-2 pt-1">
                  <div class="flex flex-wrap items-center justify-between gap-1 text-xs text-[var(--text-primary)] font-semibold">
                    <span class="flex items-center gap-1.5">
                      <i class="pi pi-map-marker text-[var(--brand-primary)]" aria-hidden="true"></i>
                      <span>{{ i18n.pick('Địa danh & điểm tham quan xung quanh', 'Nearby landmarks and attractions') }}</span>
                    </span>
                    <span class="text-xs text-[var(--text-muted)] font-normal">{{ i18n.pick('Khoảng cách đường chim bay', 'Straight-line distance') }}</span>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    @for (landmark of hotel.nearbyLandmarks; track (landmark.landmarkId || landmark.name || $index)) {
                      <div class="p-3 rounded-xl bg-[var(--surface-subtle)] flex items-center justify-between gap-2">
                        <div class="truncate">
                          <p class="text-xs font-bold text-[var(--text-primary)] truncate">{{ landmark.landmarkName || landmark.name }}</p>
                          <p class="text-xs text-[var(--text-muted)]">{{ displayLabel(translateLandmarkCategory(landmark.category)) }}</p>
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
                  <span>{{ i18n.pick('Chính sách nhận phòng & lưu trú:', 'Check-in and stay policies') }}</span>
                </div>
                <span>
                  {{ i18n.pick('Nhận phòng từ', 'Check-in from') }} <strong>{{ formatTimeHm(hotel.checkInTime, '14:00') }}</strong> &bull; {{ i18n.pick('Trả phòng trước', 'Check-out by') }} <strong>{{ formatTimeHm(hotel.checkOutTime, '12:00') }}</strong> {{ i18n.pick('theo giờ chuẩn Việt Nam.', '(Vietnam time).') }}
                  {{ i18n.pick('Vui lòng xuất trình giấy tờ tùy thân (CCCD / Hộ chiếu) hợp lệ khi làm thủ tục tại quầy tiếp tân.', 'Please show a valid national ID card or passport at reception when you check in.') }}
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
                      <span>{{ i18n.pick('Đánh Giá Từ Khách Hàng Lưu Trú Thực Tế', 'Verified guest reviews') }}</span>
                      <span class="text-xs px-2 py-1 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)] whitespace-nowrap">
                        {{ i18n.pick('Đã xác thực', 'Verified') }}
                      </span>
                    </h2>
                    <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Đánh giá xác thực từ các khách hàng đã đặt và trải nghiệm lưu trú', 'Reviews from guests who booked and stayed here') }}</p>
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
                      <span class="text-[var(--text-muted)] font-medium tabular-nums">({{ reviewsSummary()?.totalReviews ?? hotel.reviewCount }} {{ i18n.pick('đánh giá', (reviewsSummary()?.totalReviews ?? hotel.reviewCount) === 1 ? 'review' : 'reviews') }})</span>
                    </div>
                  } @else {
                    <div class="text-right">
                      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs font-semibold border border-[var(--border-subtle)]">
                        {{ i18n.pick('Chưa có đánh giá', 'No reviews yet') }}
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
                      <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">{{ i18n.pick('Vệ sinh phòng', 'Cleanliness') }}</span>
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
                      <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">{{ i18n.pick('Vị trí thuận tiện', 'Location') }}</span>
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
                      <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">{{ i18n.pick('Dịch vụ lễ tân', 'Front desk service') }}</span>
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
                      <span class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">{{ i18n.pick('Đáng giá tiền', 'Value for money') }}</span>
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

              @if ((reviewsSummary()?.totalReviews ?? 0) > 0 || hasReviewFilters()) {
                <fieldset #filters tabindex="-1" class="min-w-0 scroll-mt-24 space-y-2">
                  <legend class="sr-only">{{ i18n.pick('Lọc đánh giá của khách', 'Filter guest reviews') }}</legend>
                  <div class="flex flex-wrap items-end gap-2 text-xs font-medium text-[var(--text-secondary)]">
                    @if (reviewsSummary()?.roomTypes?.length) {
                      <label class="flex min-w-0 flex-col gap-1 flex-[2_1_11rem]">
                        {{ i18n.pick('Loại phòng', 'Room type') }}
                        <select #roomFilter [value]="reviewFilters().roomTypeId ?? ''"
                          (change)="filterReviews({ roomTypeId: roomFilter.value || undefined })"
                          class="min-h-11 w-full truncate rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 focus-visible:outline-[var(--focus-ring)]">
                          <option value="">{{ i18n.pick('Tất cả loại phòng', 'All room types') }}</option>
                          @for (type of reviewsSummary()?.roomTypes; track type.id) {
                            <option [value]="type.id">{{ type.name }}</option>
                          }
                        </select>
                      </label>
                    }
                    <label class="flex min-w-0 flex-col gap-1 flex-[1_1_8rem]">
                      {{ i18n.pick('Số sao', 'Star rating') }}
                      <select #ratingFilter [value]="reviewFilters().rating ?? ''"
                        (change)="filterReviews({ rating: +ratingFilter.value || undefined })"
                        class="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 focus-visible:outline-[var(--focus-ring)]">
                        <option value="">{{ i18n.pick('Tất cả mức sao', 'All ratings') }}</option>
                        @for (star of [5,4,3,2,1]; track star) {
                          <option [value]="star">{{ star }} {{ i18n.pick('sao', star === 1 ? 'star' : 'stars') }}</option>
                        }
                      </select>
                    </label>
                    <button type="button" [attr.aria-pressed]="!!reviewFilters().withPhotos"
                      (click)="filterReviews({ withPhotos: !reviewFilters().withPhotos })"
                      class="inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 font-semibold focus-visible:outline-[var(--focus-ring)]"
                      [ngClass]="reviewFilters().withPhotos
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                        : 'border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]'">
                      <i class="pi" [ngClass]="reviewFilters().withPhotos ? 'pi-check' : 'pi-images'" aria-hidden="true"></i>
                      {{ i18n.pick('Có ảnh', 'With photos') }}
                    </button>
                    @if (hasReviewFilters()) {
                      <button type="button" (click)="clearReviewFilters(); filters.focus()"
                        class="min-h-11 px-2 font-semibold text-[var(--brand-primary)] underline underline-offset-4 focus-visible:outline-[var(--focus-ring)]">
                        {{ i18n.pick('Xóa bộ lọc', 'Clear filters') }}
                      </button>
                    }
                  </div>
                </fieldset>
              }
              <div #reviewResults tabindex="-1" aria-label="{{ i18n.pick('Kết quả đánh giá', 'Review results') }}" role="region" class="space-y-4 scroll-mt-24">
                <!-- Review Cards List -->
                @if (reviewsLoading()) {
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid="reviews-loading-skeleton"
                    class="pt-4 border-t border-[var(--border-subtle)] space-y-4 animate-pulse"
                  >
                    <p class="text-xs font-medium text-[var(--text-muted)]">{{ i18n.pick('Đang tải nhận xét từ khách lưu trú...', 'Loading guest reviews…') }}</p>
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
                } @else if (reviewsFailed()) {
                  <app-empty-state role="alert" icon="pi-exclamation-circle"
                    title="{{ i18n.pick('Không tải được đánh giá', 'Unable to load reviews') }}" description="{{ i18n.pick('Vui lòng kiểm tra kết nối và thử lại.', 'Check your connection and try again.') }}"
                    actionLabel="{{ i18n.pick('Thử lại', 'Try again') }}" (actionClick)="loadReviews(); reviewResults.focus()" />
                } @else if (reviews().length > 0) {
                  @if (reviewsSummary()?.galleryPhotoIds?.length) {
                    <div class="space-y-1">
                      <h3 class="font-display text-base font-bold">{{ i18n.pick('Ảnh mới nhất từ khách lưu trú', 'Latest guest photos') }}</h3>
                      <app-review-photos [photoIds]="reviewsSummary()?.galleryPhotoIds" [featured]="true" />
                    </div>
                  }
                  <p role="status" class="text-xs font-medium tabular-nums text-[var(--text-muted)]">
                    {{ matchedReviews() }} {{ i18n.pick('đánh giá', 'reviews') }}{{ hasReviewFilters() ? i18n.pick(' phù hợp', ' matching your filters') : '' }} {{ i18n.pick('· Mới nhất trước', '· Newest first') }}
                  </p>
                  <div class="space-y-4 divide-y divide-[var(--border-subtle)]">
                    @for (rev of reviews(); track rev.id) {
                      <article class="pt-4 first:pt-0 space-y-2.5 [overflow-wrap:anywhere]">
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
                                  <span>{{ i18n.pick('Đã lưu trú', 'Verified stay') }}</span>
                                </span>
                              </div>
                              <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)] mt-0.5">
                                <span>{{ rev.createdAt | date:'dd/MM/yyyy' }}</span>
                                <span aria-hidden="true">&bull;</span>
                                <span>{{ rev.roomTypeName || i18n.pick('Tiêu chuẩn', 'Standard') }}</span>
                              </div>
                            </div>
                          </div>

                          <!-- Rating Stars -->
                          <div role="img" [attr.aria-label]="rev.rating + i18n.pick(' trên 5 sao', ' out of 5 stars')" class="flex items-center gap-1 text-amber-500 text-xs shrink-0">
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

                        @if (rev.photoIds?.length) {
                          <app-review-photos class="block sm:pl-12" [photoIds]="rev.photoIds" />
                        }
                        @if (rev.ownerReply) {
                          <div class="ml-13 p-3.5 rounded-xl bg-[var(--surface-subtle)] text-xs space-y-1">
                            <div class="flex items-center gap-1.5 font-bold text-[var(--brand-primary)]">
                              <i class="pi pi-reply text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                              <span>{{ i18n.pick('Phản hồi từ Ban quản lý:', 'Management response') }}</span>
                            </div>
                            <p class="text-[var(--text-secondary)] leading-relaxed">{{ rev.ownerReply }}</p>
                          </div>
                        }
                      </article>
                    }
                  </div>
                  @if (matchedReviews() > 10) {
                    <app-pagination unitLabel="{{ i18n.pick('đánh giá', 'reviews') }}" pageSizeLabel="{{ i18n.pick('Hiển thị', 'Show') }}"
                      [page]="reviewPage()" [pageSize]="reviewPageSize()" [totalCount]="matchedReviews()"
                      (pageChange)="changeReviewPage(reviewResults, $event)"
                      (pageSizeChange)="changeReviewPage(reviewResults, 1, $event)" />
                  }
                } @else if (hasReviewFilters()) {
                  <app-empty-state role="status" icon="pi-filter-slash"
                    title="{{ i18n.pick('Không có đánh giá phù hợp', 'No matching reviews') }}" description="{{ i18n.pick('Hãy thử loại phòng hoặc mức sao khác.', 'Try another room type or rating.') }}"
                    actionLabel="{{ i18n.pick('Xem tất cả đánh giá', 'Show all reviews') }}" (actionClick)="clearReviewFilters(); reviewResults.focus()" />
                } @else {
                  <!-- Empty State (flattened divider block instead of dashed card-in-card) -->
                  <div data-testid="reviews-empty-state" class="py-6 px-4 text-center space-y-2 border-t border-[var(--border-subtle)]">
                    <i class="pi pi-comments text-3xl text-[var(--text-muted)]" aria-hidden="true"></i>
                    @if ((hotel.reviewCount || reviewsSummary()?.totalReviews || 0) > 0) {
                      <p class="text-xs font-bold text-[var(--text-primary)]">{{ i18n.pick('Khách hàng chỉ chấm điểm sao (chưa để lại nhận xét văn bản)', 'Guests have left star ratings only') }}</p>
                      <p class="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                        {{ i18n.pick('Các lượt chấm điểm sao đã được tổng hợp vào điểm đánh giá trung bình ở trên.', 'The average above includes all star ratings.') }}
                      </p>
                    } @else {
                      <p class="text-xs font-bold text-[var(--text-primary)]">{{ i18n.pick('Chưa có bình luận nào cho cơ sở này', 'No comments yet for this property') }}</p>
                      <p class="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                        {{ i18n.pick('Hãy hoàn tất kỳ nghỉ và chia sẻ cảm nhận của bạn để giúp các du khách khác chọn được phòng ưng ý nhất!', 'Share your experience after your stay to help other travelers choose a room.') }}
                      </p>
                    }
                  </div>
                }
              </div>
            </section>
          </div>

          <!-- CỘT PHẢI: STICKY LIVE QUOTE SUMMARY (ASIDE) (1 CỘT) -->
          <aside tabindex="-1" id="propertyQuoteAside" class="bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-2xl scroll-mt-24 min-w-0 p-4 sm:p-5 space-y-4 shadow-xs lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto [overflow-wrap:anywhere]" aria-label="{{ i18n.pick('Báo giá', 'Quote') }}">
            <div class="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
              <div class="w-9 h-9 rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)] flex items-center justify-center font-bold text-sm">
                <i class="pi pi-receipt" aria-hidden="true"></i>
              </div>
              <div>
                <h2 class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">{{ i18n.pick('Chi phí lưu trú', 'Stay cost') }}</h2>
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
                  <span>{{ i18n.pick('Mã ưu đãi:', 'Promo code') }} <strong class="font-mono uppercase">{{ activePromo }}</strong></span>
                </span>
                @if ((quote()?.promoDiscountAmount ?? 0) > 0) {
                  <span class="font-semibold tabular-nums">{{ i18n.pick('Giảm', 'Save') }} {{ quote()?.promoDiscountAmount | vndCurrency }}</span>
                } @else {
                  <span>{{ quote() ? i18n.pick('Chưa giảm giá', 'No discount yet') : i18n.pick('Chờ báo giá', 'Awaiting quote') }}</span>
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
                  <div class="text-xs uppercase font-semibold text-[var(--text-muted)] tracking-wider">{{ i18n.pick('Hạng phòng đã chọn', 'Selected room type') }}</div>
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
                  <span class="text-xs uppercase font-semibold text-[var(--text-secondary)] tracking-wider block">{{ i18n.pick('Tổng thanh toán dự kiến', 'Estimated total') }}</span>
                  <div class="text-2xl sm:text-3xl font-sans font-bold tracking-tight text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                    {{ price.totalAmount | vndCurrency }}
                  </div>
                  <div data-testid="sticky-quote-deposit-row" class="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
                    <span class="font-semibold text-[var(--text-secondary)]">{{ i18n.pick('Đặt cọc giữ chỗ', 'Booking deposit') }} ({{ price.depositRatePercent ?? 30 }}%):</span>
                    <span class="font-sans font-bold text-[var(--brand-primary)] tabular-nums whitespace-nowrap">{{ computeQuoteDeposit(price) | vndCurrency }}</span>
                  </div>
                  <div data-testid="sticky-quote-balance-row" class="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span>{{ i18n.pick('Còn lại sau khi đặt cọc', 'Balance after deposit') }}</span>
                    <span class="font-bold tabular-nums">{{ Math.max(0, price.totalAmount - computeQuoteDeposit(price)) | vndCurrency }}</span>
                  </div>
                  @if ((hotel.taxRatePercent ?? 0) > 0 || (hotel.serviceFeeRatePercent ?? 0) > 0) {
                    <p class="text-xs text-[var(--text-muted)] tabular-nums">
                      {{ i18n.pick('Giá niêm yết đã bao gồm thuế VAT', 'The listed rate includes VAT of') }} {{ hotel.taxRatePercent ?? 0 }}% {{ i18n.pick('và phí dịch vụ', 'and a service fee of') }} {{ hotel.serviceFeeRatePercent ?? 0 }}% {{ i18n.pick('(không phát sinh phụ thu ẩn).', '(no hidden fees).') }}
                    </p>
                  } @else {
                    <p class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Giá niêm yết đã bao gồm thuế phí theo chính sách cơ sở.', 'The listed rate includes taxes and fees under the property’s policy.') }}</p>
                  }
                </div>

                <!-- Chính sách hủy & giữ chỗ minh bạch -->
                <div data-testid="sticky-quote-cancellation-policy" class="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1">
                  <div class="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <i class="pi pi-shield text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>{{ i18n.pick('Chính sách hủy & giữ phòng', 'Cancellation and hold policy') }}</span>
                  </div>
                  <ul class="space-y-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    @if (!stale) {
                      <li>&bull; <strong class="text-[var(--text-primary)]">{{ cancellationPolicy() }}</strong></li>
                    }
                    <li>&bull; {{ i18n.pick('Phí hủy muộn sau thời hạn:', 'Late cancellation fee') }} <strong class="text-[var(--text-primary)]">{{ price.lateCancellationFeePercent ?? 30 }}%</strong></li>
                    <li>&bull; {{ i18n.pick('Hủy lượt giữ phòng chưa thanh toán:', 'Cancellation of unpaid holds') }} <strong class="text-[var(--status-success-fg)]">0đ</strong></li>
                  </ul>
                </div>

                <!-- Live SignalR & Payment Guarantees -->
                <div class="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1">
                  <div class="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <i class="pi pi-bolt text-[var(--brand-primary)]" aria-hidden="true"></i>
                    <span>{{ showVnpay ? i18n.pick('Xác nhận tức thì qua VietQR / VNPay', 'Instant confirmation via VietQR / VNPay') : i18n.pick('Xác nhận tức thì qua VietQR (SePay)', 'Instant confirmation via VietQR (SePay)') }}</span>
                  </div>
                  <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                    {{ i18n.pick('Thông báo trực tiếp đến quầy lễ tân ngay khi thanh toán thành công.', 'Reception is notified as soon as your payment goes through.') }}
                  </p>
                </div>

                @if (!stale && price.expiresAtUtc) {
                  <div data-testid="quote-expiry-countdown" class="text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    @if (quoteRemainingSeconds() > 0) {
                      <span class="inline-flex items-center gap-1.5">
                        <i class="pi pi-clock text-xs" aria-hidden="true"></i>
                        <span>{{ i18n.pick('Hiệu lực báo giá: Còn', 'Time left on this quote') }} <strong class="font-semibold text-[var(--text-primary)]">{{ formatQuoteCountdown(quoteRemainingSeconds()) }}</strong> ({{ i18n.pick('đến', 'until') }} {{ price.expiresAtUtc | date:'HH:mm':'+0700' }})</span>
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1.5 text-[var(--status-danger-fg)] font-semibold">
                        <i class="pi pi-exclamation-circle text-xs" aria-hidden="true"></i>
                        <span>{{ i18n.pick('Báo giá đã hết hạn (lúc', 'Quote expired (at') }} {{ price.expiresAtUtc | date:'HH:mm':'+0700' }})</span>
                      </span>
                      <button
                        type="button"
                        data-testid="refresh-expired-quote-btn"
                        (click)="refreshSelectedQuote()"
                        [disabled]="quoteLoading() || availabilityLoading()"
                        class="min-h-11 px-3.5 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:cursor-not-allowed"
                      >
                        <i class="pi pi-refresh text-xs" aria-hidden="true"></i>
                        <span>{{ i18n.pick('Làm mới báo giá', 'Refresh quote') }}</span>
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
                  <span>{{ i18n.pick('Đang cập nhật báo giá…', 'Updating quote…') }}</span>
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
                <span>{{ availabilityLoading() ? i18n.pick('Đang cập nhật phòng trống & báo giá…', 'Updating availability and quote…') : i18n.pick('Đang tính giá phòng…', 'Calculating room rate…') }}</span>
              </div>
            } @else if (selectedRoom() && error() && !stayDirtySinceCheck()) {
              <div class="text-sm space-y-2 text-[var(--status-danger-fg)]">
                <p>{{ error() }}</p>
                <button type="button" (click)="refreshSelectedQuote()" class="min-h-11 text-[var(--brand-primary)] font-bold underline">{{ i18n.pick('Thử lại báo giá', 'Retry quote') }}</button>
              </div>
            } @else {
              <div class="p-6 rounded-xl bg-[var(--surface-subtle)] text-center space-y-2.5">
                <i class="pi pi-info-circle text-xl text-[var(--text-muted)]" aria-hidden="true"></i>
                <p class="text-xs font-bold text-[var(--text-primary)]">
                  {{ stayDirtySinceCheck() ? i18n.pick('Lịch lưu trú vừa thay đổi', 'Your dates have changed') : i18n.pick('Chưa chọn hạng phòng', 'No room type selected') }}
                </p>
                <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                  {{
                    stayDirtySinceCheck()
                      ? i18n.pick('Bấm kiểm tra phòng trống để cập nhật danh sách phòng và tính lại báo giá.', 'Check availability to update the room list and get a new quote.')
                      : i18n.pick('Kiểm tra lịch và chọn một hạng phòng trong danh sách để xem bảng báo giá chi tiết.', 'Check your dates and choose a room type from the list to see the full quote.')
                  }}
                </p>
                @if (!stayDirtySinceCheck() && rooms().length > 0) {
                  <button
                    type="button"
                    data-testid="quote-scroll-to-rooms-btn"
                    (click)="scrollToRoomsSection()"
                    class="min-h-11 px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] hover:border-[var(--brand-primary)] text-xs font-semibold text-[var(--brand-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>{{ i18n.pick('Chọn hạng phòng', 'Choose a room type') }}</span>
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
              <span>{{ i18n.pick('Tiếp tục giữ phòng & đặt ngay', 'Hold room and continue booking') }}</span>
              <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
            </button>
          </aside>
        </div>

        <!-- MOBILE STICKY QUOTE & CTA BAR -->
        <div
          data-testid="mobile-sticky-quote-bar"
          class="lg:hidden sticky bottom-0 -mx-4 sm:-mx-6 z-30 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-luxury"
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
                      (click)="scrollToRoomsSection()" [attr.aria-label]="i18n.pick('Xem hoặc đổi hạng phòng · ', 'View or change room type · ') + (selected.name || selected.roomTypeName || selected.code)">
                      <span data-testid="mobile-selected-room-name" class="min-w-0 whitespace-normal [overflow-wrap:anywhere] leading-4">{{ selected.name || selected.roomTypeName || selected.code }}</span>
                      <span class="shrink-0 text-xs font-semibold underline underline-offset-2">{{ i18n.pick('Đổi hạng', 'Change room type') }}</span>
                    </button>
                  }
              <a href="#propertyQuoteAside" data-testid="mobile-scroll-to-quote-btn"
                (click)="scrollToQuoteAside($event)"
                class="w-full min-w-0 min-h-11 text-left inline-flex flex-col justify-center gap-0.5 cursor-pointer">
                @if (quoteLoading() || availabilityLoading() || isRecheckScheduled()) {
                  <span role="status" data-testid="mobile-sticky-quote-loading" class="text-xs text-[var(--text-muted)]">
                    {{ isRecheckScheduled() ? i18n.pick('Lịch lưu trú vừa thay đổi', 'Your dates have changed') : i18n.pick('Đang tính giá trực tiếp...', 'Calculating live rate…') }}
                  </span>
                } @else if (quoteExpired()) {
                  <span class="text-sm font-semibold text-[var(--status-danger-fg)]">{{ i18n.pick('Báo giá đã hết hạn', 'Quote expired') }}</span>
                } @else if (quote(); as price) {
                  <span class="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                    <span data-testid="mobile-sticky-quote-duration">{{ stayTotalClarityLabel() }}</span>
                    <i aria-hidden="true" class="pi pi-angle-up"></i>
                  </span>
                  <span class="text-base sm:text-lg font-bold tabular-nums">{{ price.totalAmount | vndCurrency }}</span>
                  <span class="text-xs text-[var(--brand-primary)] font-semibold tabular-nums">
                    {{ i18n.pick('Cọc', 'Deposit') }} {{ computeQuoteDeposit(price) | vndCurrency }}
                  </span>
                } @else if (stayDirtySinceCheck()) {
                  <span class="text-xs font-bold">{{ i18n.pick('Lịch vừa thay đổi', 'Dates changed') }}</span>
                } @else if (selectedRoom() && error()) {
                  <span class="text-xs font-bold text-[var(--status-danger-fg)]">{{ i18n.pick('Chưa có báo giá', 'No quote yet') }}</span>
                } @else if (lowestAvailableRoomPrice(); as minRoomPrice) {
                  <span class="text-xs text-[var(--text-muted)]">{{ i18n.pick('Giá phòng từ', 'Rates from') }}</span>
                  <span class="text-sm font-bold tabular-nums">
                    {{ minRoomPrice | vndCurrency }}
                    <span data-testid="mobile-sticky-base-price-unit" class="text-xs font-medium text-[var(--text-muted)]">{{ roomPriceUnit(lowestPricedRoom()) }}</span>
                  </span>
                } @else {
                  <span class="text-xs font-bold">{{ rooms().length ? i18n.pick('Chọn hạng phòng', 'Choose a room type') : i18n.pick('Chưa có phòng phù hợp', 'No matching rooms') }}</span>
                }
                <span [class.sr-only]="!!quote()" class="text-xs font-semibold text-[var(--brand-primary)]">{{ i18n.pick('Xem chi tiết giá', 'Price details') }}</span>
              </a>
                </div>

              @if (quoteLoading() || availabilityLoading() || isRecheckScheduled()) {
                <button type="button" disabled data-testid="mobile-sticky-loading-cta"
                  class="min-h-12 w-[47%] p-2 rounded-xl bg-[var(--surface-subtle)] text-[var(--text-muted)] text-xs font-bold">
                  {{ i18n.pick('Đang cập nhật...', 'Updating…') }}
                </button>
              } @else if (quoteExpired() || (selectedRoom() && error() && !stayDirtySinceCheck())) {
                <button type="button" data-testid="mobile-refresh-quote" (click)="refreshSelectedQuote()"
                  class="min-h-12 w-[47%] p-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold">
                  {{ i18n.pick('Làm mới báo giá', 'Refresh quote') }}
                </button>
              } @else if (quote()) {
                <button
                  type="button"
                  (click)="proceedToHold()"
                  [disabled]="!quote() || quoteLoading() || availabilityLoading()"
                  class="min-h-12 w-[47%] px-2 py-2.5 rounded-xl bg-[var(--brand-cta)] hover:bg-[var(--brand-cta-hover)] text-[var(--brand-cta-fg,#FFFFFF)] text-sm font-bold inline-flex items-center justify-center cursor-pointer  disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:border disabled:border-[var(--border-subtle)] disabled:opacity-100 disabled:cursor-not-allowed"
                >
                  <span>{{ i18n.pick('Giữ phòng ngay', 'Hold room now') }}<span class="block text-xs font-medium">{{ i18n.pick('Trong 15 phút', 'For 15 minutes') }}</span></span>
                </button>
              } @else if (stayDirtySinceCheck()) {
                <button
                  type="button"
                  (click)="checkAvailability()"
                  class="min-h-12 w-[47%] px-2 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold inline-flex items-center justify-center cursor-pointer "
                >
                  {{ i18n.pick('Kiểm tra lại', 'Check again') }}
                </button>
              } @else {
                <button
                  type="button"
                  (click)="scrollToRoomsSection()"
                  class="min-h-12 w-[47%] px-2 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-sm font-bold inline-flex items-center justify-center cursor-pointer "
                >
                  {{ rooms().length ? i18n.pick('Chọn phòng', 'Select room') : i18n.pick('Đổi lịch & khách', 'Change dates and guests') }}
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
            [title]="roomGallery()[0]?.title || hotel.name"
            (close)="galleryOpen.set(false)"
          />
        }
      }
      </main>
    </div>
  `,
})
export class PropertyDetailPageComponent implements OnInit {
  readonly i18n = inject(I18nService);

  protected displayLabel(value?: string | null): string {
    if (!value) return '';
    return this.i18n.isEnglish() && Object.hasOwn(PROPERTY_LABELS_EN, value)
      ? PROPERTY_LABELS_EN[value]
      : value;
  }

  protected readonly hotelImageSrcset = hotelImageSrcset;
  protected readonly Math = Math;
  protected readonly translateLandmarkCategory = translateLandmarkCategory;
  readonly showVnpay = environment.enableVnpay;
  readonly failedImageUrls = signal<ReadonlySet<string>>(new Set());

  onImageError(url?: string | null, event?: Event): void {
    if (event && retryHotelImagePreview(event)) return;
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
    return getPropertyMonogram(room.name || room.roomTypeName || this.i18n.pick('Phòng', 'Room'));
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

  getRoomPhoto(room: PublicRoomTypeAvailabilityDto, index: number = 0): string {
    const p = this.property();
    const failed = this.failedImageUrls();
    if (room.images?.length) return this.roomImages(room)[0] ?? '';
    const resolved = this.resolveRawRoomPhoto(room, index, p, failed);
    if (!resolved) {
      return '';
    }
    if (!isSystemFallbackImageUrl(resolved)) {
      return resolved;
    }
    if (p && isLiveSeededCatalogPropertySlug(p.slug)) {
      const canonical = resolveInvariantPropertyCardMedia(p);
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
  protected readonly displayError = computed(() => {
    const message = this.error();
    return this.i18n.isEnglish() ? (PROPERTY_ERRORS_EN[message] ?? message) : message;
  });
  readonly copiedCoordinates = signal(false);
  readonly manualCoordinates = signal('');
  private coordinateCopyId = 0;
  private coordinateCopyTimer?: ReturnType<typeof setTimeout>;
  readonly reviewsSummary = signal<PropertyReviewsSummaryDto | null>(null);
  readonly reviews = computed<GuestReviewDto[]>(() => this.reviewsSummary()?.reviews ?? []);
  readonly reviewsLoading = signal(false);
  readonly reviewsFailed = signal(false);
  readonly reviewFilters = signal<PropertyReviewFilters>({});
  readonly reviewPage = signal(1);
  readonly reviewPageSize = signal(10);
  readonly matchedReviews = computed(() => this.reviewsSummary()?.matchedReviews ?? this.reviewsSummary()?.totalReviews ?? 0);
  readonly hasReviewFilters = computed(() => {
    const filters = this.reviewFilters();
    return !!(filters.roomTypeId || filters.rating || filters.withPhotos);
  });
  private readonly reviewRequests = new Subject<{ slug: string; filters: PropertyReviewFilters }>();
  readonly stayDirtySinceCheck = signal(false);
  readonly isRecheckScheduled = signal(false);
  private readonly roomSwitch = signal<{ guests: number; roomName?: string | null } | null>(null);
  readonly autoSwitchedRoomNotice = computed(() => {
    const change = this.roomSwitch();
    if (!change) return null;
    const { guests, roomName } = change;
    return this.i18n.pick(
      `Hạng phòng trước đó không đáp ứng đủ ${guests} khách hoặc lịch mới — hệ thống đã tự động chọn "${roomName || 'hạng phòng phù hợp'}".`,
      `Your previous room is unavailable for ${guests} ${guests === 1 ? 'guest' : 'guests'} or your new dates. We automatically selected “${roomName || 'a suitable room'}”.`,
    );
  });
  readonly isStayEditorOpen = signal(false);
  private latestQueryParamMap: ParamMap | null = null;
  readonly rawQueryParams = signal<Params>({});
  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => {
    const p = this.property();
    const qp = this.returnQueryParams();
    return [
      { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', icon: 'pi pi-home', isLast: false, queryParams: qp },
      { label: this.i18n.pick('Tìm phòng', 'Find a room'), url: '/booking/explore', icon: 'pi pi-search', isLast: false, queryParams: qp },
      { label: p?.name || this.i18n.pick('Chi tiết cơ sở', 'Property details'), url: p?.slug ? `/booking/properties/${p.slug}` : '/booking/properties', isLast: true },
    ];
  });
  readonly isMobileViewport = signal<boolean>(this.detectMobileViewport());
  readonly quoteRemainingSeconds = signal<number>(0);
  readonly quoteExpired = computed(() => this.quote() !== null && this.quoteRemainingSeconds() <= 0);
  readonly stayModeLabel = computed(() => this.modeLabel(this.stay().rentalType));

  modeLabel(mode: RentalType): string {
    switch (mode) {
      case 'Hourly':
        return this.i18n.pick('Theo giờ', 'Hourly');
      case 'Overnight':
        return this.i18n.pick('Qua đêm', 'Overnight');
      default:
        return this.i18n.pick('Theo ngày', 'Daily');
    }
  }
  readonly stayGuestsSummary = computed<string>(() => {
    const guests = Number(this.stay().guests);
    const count = Number.isFinite(guests) && guests >= 1 ? guests : 1;
    return this.i18n.pick(`${count} khách`, `${count} ${count === 1 ? 'guest' : 'guests'}`);
  });
  readonly stayWindowSummary = computed<string>(() => {
    const s = this.stay();
    const inDm = this.formatShortDayMonth(s.checkInDate);
    if (s.rentalType === 'Hourly') {
      const hours = Number(s.durationHours);
      const durationLabel = Number.isFinite(hours) && hours >= 1 ? this.i18n.pick(`${hours} giờ`, `${hours} ${hours === 1 ? 'hour' : 'hours'}`) : this.i18n.pick('theo giờ', 'hourly');
      const timeLabel = s.checkInTime || '14:00';
      return `${inDm} · ${timeLabel} (${durationLabel})`;
    }
    const outDm = this.formatShortDayMonth(s.checkOutDate);
    if (s.rentalType === 'Overnight') {
      return this.i18n.pick(`${inDm} – ${outDm} · 1 đêm`, `${inDm} – ${outDm} · 1 night`);
    }
    const inMs = Date.parse(`${s.checkInDate}T00:00:00Z`);
    const outMs = Date.parse(`${s.checkOutDate}T00:00:00Z`);
    const nights = Number.isFinite(inMs) && Number.isFinite(outMs) && outMs > inMs
      ? Math.max(1, Math.round((outMs - inMs) / 86400000))
      : 1;
    return this.i18n.pick(`${inDm} – ${outDm} · ${nights} đêm`, `${inDm} – ${outDm} · ${nights} ${nights === 1 ? 'night' : 'nights'}`);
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
        return Number.isFinite(hours) && hours >= 1 ? this.i18n.pick(`/ ${hours} giờ`, `/ ${hours} ${hours === 1 ? 'hour' : 'hours'}`) : this.i18n.pick('/ giờ', '/ hour');
      }
      case 'Overnight':
        return this.i18n.pick('/ đêm qua đêm', '/ overnight stay');
      default:
        return this.i18n.pick('/ đêm', '/ night');
    }
  });
  readonly stayTotalClarityLabel = computed<string>(() => {
    const s = this.stay();
    switch (s.rentalType) {
      case 'Hourly': {
        const hours = Number(s.durationHours);
        return Number.isFinite(hours) && hours >= 1 ? this.i18n.pick(`Tổng • ${hours} giờ`, `Total • ${hours} ${hours === 1 ? 'hour' : 'hours'}`) : this.i18n.pick('Tổng • theo giờ', 'Total • hourly');
      }
      case 'Overnight':
        return this.i18n.pick('Tổng • đêm qua đêm', 'Total • overnight');
      default: {
        const inMs = Date.parse(`${s.checkInDate}T00:00:00Z`);
        const outMs = Date.parse(`${s.checkOutDate}T00:00:00Z`);
        const nights = Number.isFinite(inMs) && Number.isFinite(outMs) && outMs > inMs
          ? Math.max(1, Math.round((outMs - inMs) / 86400000))
          : 1;
        return this.i18n.pick(`Tổng • ${nights} đêm`, `Total • ${nights} ${nights === 1 ? 'night' : 'nights'}`);
      }
    }
  });
  readonly freeCancellationHours = computed<number>(
    () => this.quote()?.freeCancellationHoursBeforeCheckIn ?? (this.stay().rentalType === 'Hourly' ? 2 : 24)
  );
  readonly cancellationPolicy = computed(() => {
    // Recheck the wall clock on the existing quote timer, including after a background tab resumes.
    this.quoteRemainingSeconds();
    return cancellationLabel(this.quoteInterval(), this.freeCancellationHours(), this.i18n);
  });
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
    this.reviewRequests.pipe(
      switchMap(({ slug, filters }) => this.service.getPropertyReviewsSummary(slug, filters)
        .pipe(catchError(() => of(undefined)))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(summary => {
      this.reviewsFailed.set(summary === undefined);
      if (summary !== undefined) {
        // A review may have been hidden while the guest was paging.
        const count = summary?.matchedReviews ?? summary?.totalReviews ?? 0;
        const lastPage = Math.max(1, Math.ceil(count / this.reviewPageSize()));
        if (this.reviewPage() > lastPage) {
          this.loadReviews(lastPage);
          return;
        }
        this.reviewsSummary.set(summary);
      }
      this.reviewsLoading.set(false);
    });

    this.registerViewportListeners();
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.coordinateCopyTimer);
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
      title: resolved.approximate ? this.i18n.pick(`${p.name} (vị trí khu vực ước tính)`, `${p.name} (approximate location)`) : p.name,
    }];
  });

  formatLocationBadge(p: PublicPropertyDto): string {
    return formatPropertyLocationBadge(p);
  }

  formatPropertyTypeLabel(p: PublicPropertyDto): string {
    return this.displayLabel(formatCanonicalPropertyTypeLabel(p.propertyType || p.propertyTypeName));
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

  private resetCoordinateCopy(): void {
    ++this.coordinateCopyId;
    clearTimeout(this.coordinateCopyTimer);
    this.copiedCoordinates.set(false);
    this.manualCoordinates.set('');
  }

  async copyCoordinates(lat?: number, lng?: number): Promise<void> {
    if (lat == null || lng == null) return;
    this.resetCoordinateCopy();
    const attempt = this.coordinateCopyId;
    const text = `${lat}, ${lng}`;
    const copied = await tryCopyText(text);
    if (this.destroyRef.destroyed || attempt !== this.coordinateCopyId) return;
    if (!copied) {
      this.manualCoordinates.set(text);
      return;
    }
    this.copiedCoordinates.set(true);
    this.coordinateCopyTimer = setTimeout(() => this.copiedCoordinates.set(false), 2000);
  }

  formatDistance(meters?: number): string {
    if (meters == null) return '';
    return meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1)}km`;
  }

  formatCoordinate(value?: number | null): string {
    return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(4) : '';
  }

  formatBreakdownDescription(description?: string | null): string {
    const line = formatBreakdownDescription(description);
    if (!this.i18n.isEnglish()) return line;
    return line
      .replace(/^Gói (\d+) giờ đầu tiên$/, 'First $1 h')
      .replace(/^Giờ phát sinh \((\d+) giờ thêm\)$/, 'Additional time ($1 h)')
      .replace(/^Tiền phòng đêm /, 'Nightly rate · ')
      .replace(/^Phụ thu nhận phòng sớm /, 'Early check-in surcharge ')
      .replace(/^Phụ thu trả phòng muộn /, 'Late check-out surcharge ');
  }

  private generation = 0;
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
      return this.i18n.pick('>24 giờ', '>24 hours');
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
    const labels = active.map(mode => this.modeLabel(mode));
    return `${this.i18n.pick('Hỗ trợ thuê', 'Stay options')} ${labels.join(' · ')}`;
  }

  isValidMapCoordinateForHotel(hotel: PublicPropertyDto): boolean {
    return isValidMapCoordinate(hotel.latitude, hotel.longitude);
  }

  nearestLandmarkSummary(hotel: PublicPropertyDto): string {
    if (!this.isValidMapCoordinateForHotel(hotel)) return '';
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
      return this.i18n.pick(`Gần ${name} (${this.formatDistance(nearest.distanceMeters)})`, `Near ${name} (${this.formatDistance(nearest.distanceMeters)})`);
    }
    return this.i18n.pick(`Gần ${name}`, `Near ${name}`);
  }

  verifiedRatingHighlight(hotel: PublicPropertyDto): string {
    const count = this.reviewsSummary()?.totalReviews ?? hotel.reviewCount ?? 0;
    const avg = this.reviewsSummary()?.averageRating ?? hotel.ratingAverage ?? 0;
    if (count > 0 && avg > 0) {
      return this.i18n.pick(`Đánh giá xác thực ${avg.toFixed(1)}/5 từ ${count} lượt lưu trú`, `${avg.toFixed(1)}/5 from ${count} verified ${count === 1 ? 'stay' : 'stays'}`);
    }
    return this.i18n.pick('Đối soát phòng trống & biểu giá trực tiếp từ cơ sở', 'Live availability and rates from the property');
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
    if (hotel.hasRoomGallery) {
      return assignedPropertyPhotos(hotel, failed);
    }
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
      const canonical = resolveInvariantPropertyCardMedia(hotel);
      return canonical.imageUrl && !failed.has(canonical.imageUrl) ? [canonical.imageUrl] : [];
    }

    return normalized;
  }

  roomImages(room: PublicRoomTypeAvailabilityDto): string[] {
    return assignedGalleryPhotos([room.imageUrl, ...(room.images ?? [])], this.failedImageUrls());
  }

  private photoTitle(title: string, url: string): string {
    return isSystemFallbackImageUrl(url) ? title + this.i18n.pick(' · Ảnh minh họa', ' · Illustration') : title;
  }

  readonly roomGallery = signal<GalleryPhotoItem[]>([]);
  readonly galleryPhotos = computed<GalleryPhotoItem[]>(() => {
    if (this.roomGallery().length) return this.roomGallery();
    const hotel = this.property();
    return hotel ? this.propertyGalleryUrls(hotel).map(url => ({ url, title: this.photoTitle(hotel.name, url) })) : [];
  });

  openRoomGallery(room: PublicRoomTypeAvailabilityDto, url: string): void {
    const title = room.name || room.roomTypeName || this.i18n.pick('Ảnh phòng', 'Room photos');
    const urls = room.images?.length ? this.roomImages(room) : [url];
    if (!urls.length) return;
    this.roomGallery.set(urls.map(src => ({ url: src, title: this.photoTitle(title, src), category: 'room' })));
    this.galleryActiveIndex.set(Math.max(0, urls.indexOf(url)));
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
    this.roomGallery.set([]);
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
        this.roomSwitch.set(null);
        this.refresh();
      });
  }

  filterReviews(changes: PropertyReviewFilters): void {
    this.reviewFilters.update(current => ({ ...current, ...changes }));
    this.loadReviews(1);
  }

  clearReviewFilters(): void {
    this.reviewFilters.set({});
    this.loadReviews(1);
  }

  changeReviewPage(results: HTMLElement, page: number, size = this.reviewPageSize()): void {
    this.reviewPageSize.set(size);
    this.loadReviews(page);
    results.focus({ preventScroll: true });
    results.scrollIntoView?.({ block: 'start' });
  }

  loadReviews(page = this.reviewPage()): void {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (!slug) return;
    this.reviewPage.set(page);
    this.reviewsFailed.set(false);
    this.reviewsLoading.set(true);
    this.reviewRequests.next({ slug, filters: { ...this.reviewFilters(), page, pageSize: this.reviewPageSize() } });
  }

  refresh(): void {
    this.resetCoordinateCopy();
    this.clearComparison();
    this.galleryOpen.set(false);
    this.roomGallery.set([]);
    this.clearStayRecheckTimer();
    this.clearQuoteCountdownTimer();
    this.quoteRemainingSeconds.set(0);
    const slug = this.route.snapshot.paramMap.get('slug');
    if (!slug) {
      this.error.set('Không có cơ sở được chọn.');
      return;
    }
    const generation = ++this.generation;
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
    this.reviewPageSize.set(10);
    this.clearReviewFilters();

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
    this.roomSwitch.set(null);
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
            this.roomSwitch.set(null);
            resolvedTarget = availableRooms.find(room => room.roomTypeId === this.requestedRoomTypeId);
          } else {
            const preferredMatch = originalPreferredRoomTypeId
              ? availableRooms.find(room => room.roomTypeId === originalPreferredRoomTypeId)
              : undefined;
            if (preferredMatch) {
              this.roomSwitch.set(null);
              resolvedTarget = preferredMatch;
            } else if (availableRooms.length > 0) {
              const fallbackRoom = availableRooms[0];
              if (originalPreferredRoomTypeId) {
                this.roomSwitch.set({
                  guests: stay.guests,
                  roomName: fallbackRoom.roomTypeName || fallbackRoom.name,
                });
              } else {
                this.roomSwitch.set(null);
              }
              this.preferredRoomTypeId = fallbackRoom.roomTypeId;
              resolvedTarget = fallbackRoom;
            } else {
              this.roomSwitch.set(null);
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
    this.roomSwitch.set(null);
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
