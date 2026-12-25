import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { of, timer } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';
import { PublicBookingService } from '../../core/services/public-booking.service';
import { AlertService } from '../../core/services/alert.service';
import { PromotionDealDto } from '../../core/models/public-booking.model';
import { readPublicStay } from '../../core/models/public-stay-context';
import { BreadcrumbItem } from '../../core/services/breadcrumb.utils';
import { toWebpLocalImageUrl } from '../../core/utils/hotel-image.util';
import { BreadcrumbComponent, BusinessDatePipe, BusinessDateTimePipe, EmptyStateComponent } from '../../shared';

interface DirectBookingBenefit {
  readonly icon: string;
  readonly label: string;
}

@Component({
  selector: 'app-promotions',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BreadcrumbComponent, EmptyStateComponent, BusinessDatePipe, BusinessDateTimePipe],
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
        <app-breadcrumb [customItems]="breadcrumbItems()" [showBackButton]="false" />

        <!-- 2. WARM EDITORIAL HEADER -->
        <header
          data-testid="promotions-editorial-header"
          class="rounded-3xl bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 sm:p-10"
        >
          <div class="max-w-3xl space-y-3">
            <h1
              class="max-w-3xl font-display text-2xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight leading-tight text-balance"
            >
              {{ i18n.pick('Ưu Đãi & Mã Khuyến\u00A0Mãi Từ Đối Tác Lưu\u00A0Trú', 'Offers & promo codes from our partners') }}
            </h1>
            <p
              class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed text-pretty"
            >
              {{ i18n.pick('Sao chép mã ưu đãi hợp lệ để tính giảm giá trực tiếp khi giữ phòng, hoặc đặt ngay theo mức giá niêm yết công khai từ từng cơ\u00A0sở.', 'Copy a valid promo code to save when you hold a room, or book at the rate published by the property.') }}
            </p>
          </div>
        </header>

        <!-- 3. CATALOG SECTION -->
        <section aria-labelledby="promotions-catalog-heading" class="space-y-5">
          @if (loading() || deals().length > 0) {
            <div data-testid="promotions-catalog-header" class="space-y-1">
              <h2
                id="promotions-catalog-heading"
                class="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight text-balance"
              >
                {{ i18n.pick('Chương Trình Ưu Đãi & Đặt Phòng Trực\u00A0Tiếp', 'Offers & direct bookings') }}
              </h2>
              <p class="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl text-pretty">
                {{ i18n.pick('Báo giá minh bạch theo từng chế độ lưu trú, áp dụng tự động khi xác nhận giữ\u00A0chỗ.', 'See rates for each type of stay. Discounts apply automatically when you confirm your hold.') }}
              </p>
            </div>
          } @else {
            <h2 id="promotions-catalog-heading" class="sr-only">{{ i18n.pick('Chương trình ưu đãi', 'Offers') }}</h2>
          }

          <!-- TABS BỘ LỌC DANH MỤC ƯU ĐÃI (ẩn khi deals().length === 0) -->
          @if (deals().length > 0) {
            <div
              role="group"
              [attr.aria-label]="i18n.pick('Lọc danh mục khuyến mãi', 'Filter offers by category')"
              data-testid="promotions-category-tabs"
              class="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-4"
            >
              <button
                type="button"
                [attr.aria-pressed]="selectedCategory() === 'all'"
                (click)="selectedCategory.set('all')"
                class="min-h-11 px-4 py-2 rounded-2xl text-xs font-bold transition-colors cursor-pointer border tabular-nums"
                [class]="selectedCategory() === 'all' ? activeTabClass : inactiveTabClass"
              >
                {{ i18n.pick('Tất cả ưu đãi', 'All offers') }} ({{ deals().length }})
              </button>

              <button
                type="button"
                [attr.aria-pressed]="selectedCategory() === 'Percent'"
                (click)="selectedCategory.set('Percent')"
                class="min-h-11 px-4 py-2 rounded-2xl text-xs font-bold transition-colors cursor-pointer border"
                [class]="selectedCategory() === 'Percent' ? activeTabClass : inactiveTabClass"
              >
                {{ i18n.pick('Giảm theo phần trăm (%)', 'Percentage off (%)') }}
              </button>

              <button
                type="button"
                [attr.aria-pressed]="selectedCategory() === 'FixedOrFree'"
                (click)="selectedCategory.set('FixedOrFree')"
                class="min-h-11 px-4 py-2 rounded-2xl text-xs font-bold transition-colors cursor-pointer border"
                [class]="selectedCategory() === 'FixedOrFree' ? activeTabClass : inactiveTabClass"
              >
                {{ i18n.pick('Giảm trực tiếp & Tặng đêm', 'Fixed discounts & free nights') }}
              </button>

              <button
                type="button"
                [attr.aria-pressed]="selectedCategory() === 'destinations'"
                (click)="selectedCategory.set('destinations')"
                class="min-h-11 px-4 py-2 rounded-2xl text-xs font-bold transition-colors cursor-pointer border"
                [class]="selectedCategory() === 'destinations' ? activeTabClass : inactiveTabClass"
              >
                {{ i18n.pick('Theo điểm đến', 'By destination') }}
              </button>
            </div>
          }

          <!-- 4. LOADING / ERROR / EMPTY / DEALS GRID -->
          @if (loading()) {
            <div
              role="status"
              aria-live="polite"
              [attr.aria-label]="i18n.pick('Đang tải danh sách khuyến mãi', 'Loading offers')"
              class="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              @for (item of [1, 2, 3, 4]; track item) {
                <div
                  class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] p-6 space-y-4 animate-pulse motion-reduce:animate-none"
                >
                  <div class="h-6 w-28 rounded-lg bg-[var(--surface-subtle)]"></div>
                  <div class="h-5 w-3/4 rounded-lg bg-[var(--surface-subtle)]"></div>
                  <div class="h-4 w-full rounded-lg bg-[var(--surface-subtle)]"></div>
                  <div class="h-11 w-full rounded-xl bg-[var(--surface-subtle)]"></div>
                </div>
              }
            </div>
          } @else if (errorMessage()) {
            <div
              role="alert"
              class="rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div class="space-y-1">
                <h3 class="text-sm font-bold text-[var(--status-danger-fg)] text-balance">
                  {{ i18n.pick('Không thể tải danh sách khuyến\u00A0mãi', 'Unable to load offers') }}
                </h3>
                <p class="text-xs text-[var(--status-danger-fg)] text-pretty">
                  {{ errorMessage() }}
                </p>
              </div>
              <button
                type="button"
                (click)="loadDeals()"
                class="min-h-11 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-semibold text-xs transition-colors cursor-pointer shrink-0"
              >
                {{ i18n.pick('Thử lại', 'Try again') }}
              </button>
            </div>
          } @else if (filteredDeals().length === 0) {
            <div
              data-testid="promotions-empty-panel"
              class="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-card)] overflow-hidden"
            >
              <app-empty-state
                illustration="offers"
                [title]="emptyStateTitle()"
                [description]="emptyStateDescription()"
                [actionLabel]="emptyStateActionLabel()"
                actionIcon="pi pi-arrow-right text-xs"
                (actionClick)="onEmptyStateAction()"
              />

              <div class="pb-8 -mt-6 px-4 flex justify-center">
                <a
                  [routerLink]="['/booking/brands']"
                  [queryParams]="stayQueryParams()"
                  data-testid="promotions-brands-link"
                  class="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <span>{{ i18n.pick('Khám phá chuỗi thương hiệu đối tác', 'Explore partner brands') }}</span>
                  <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                </a>
              </div>

              <!-- 3-item direct-booking benefits strip -->
              <div
                data-testid="direct-booking-benefits-strip"
                class="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-6 py-5"
              >
                <ul class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[var(--text-secondary)]">
                  @for (benefit of directBookingBenefits(); track benefit.icon) {
                    <li class="flex items-center gap-2.5">
                      <i
                        [class]="benefit.icon + ' text-[var(--brand-primary)] text-sm shrink-0'"
                        aria-hidden="true"
                      ></i>
                      <span class="font-semibold text-[var(--text-primary)] text-pretty">{{
                        benefit.label
                      }}</span>
                    </li>
                  }
                </ul>
              </div>
            </div>
          } @else {
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              @for (deal of filteredDeals(); track deal.id) {
                <article
                  class="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <!-- Warm Tonal Deal Header -->
                  <div
                    class="relative overflow-hidden bg-[var(--surface-subtle)] border-b border-[var(--border-subtle)] px-6 py-4"
                  >
                    @if (resolveDealBannerUrl(deal.bannerImageUrl, deal.id); as bannerUrl) {
                      <img
                        [src]="bannerUrl"
                        [alt]="deal.title || deal.name || deal.code"
                        width="600"
                        height="220"
                        loading="lazy"
                        (error)="onDealBannerError(deal.id)"
                        class="w-full h-36 object-cover rounded-xl mb-3"
                      />
                    }
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        class="px-3 py-1 rounded-full text-xs font-bold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]"
                      >
                        {{ formatDiscountBadge(deal.discountBadge) }}
                      </span>
                      <div class="flex items-center gap-2 flex-wrap">
                        @if (deal.tenantName) {
                          <span
                            class="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--surface-card)] text-[var(--text-primary)]"
                          >
                            {{ deal.tenantName }}
                          </span>
                        }
                        @if ((deal.minNights ?? 1) > 1) {
                          <span
                            class="px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--brand-primary-50)] text-[var(--brand-primary)] tabular-nums"
                          >
                            {{ i18n.pick('Từ', 'Minimum') }} {{ deal.minNights }} {{ i18n.pick('đêm', 'nights') }}
                          </span>
                        }
                      </div>
                    </div>
                  </div>

                  <!-- Content details -->
                  <div class="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div class="space-y-2">
                      <h3
                        class="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] leading-snug text-balance"
                      >
                        {{ deal.title || deal.name || deal.code }}
                      </h3>
                      <p class="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed text-pretty">
                        {{
                          deal.description ||
                            i18n.pick('Áp dụng trực tiếp khi tính báo giá và giữ phòng trực\u00A0tuyến.', 'Applied when you get a quote and hold a room online.')
                        }}
                      </p>

                      <div class="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] pt-1">
                        <span class="tabular-nums">
                          {{ i18n.pick('Đặt phòng đến', 'Book by') }} <strong class="text-[var(--text-primary)]">{{ (deal.endsAtUtc || deal.expiresAt) | businessDateTime }}</strong> (UTC+7)
                        </span>
                        @if (deal.stayStartsOn && deal.stayEndsOn) {
                          <span class="tabular-nums">
                            {{ i18n.pick('Giảm cho các đêm từ', 'Discount for nights from') }} {{ deal.stayStartsOn | businessDate }} {{ i18n.pick('đến hết', 'through') }} {{ deal.stayEndsOn | businessDate }}.
                          </span>
                        }
                      </div>
                      @if (unavailableReason(deal); as reason) {
                        <p class="text-sm font-semibold text-[var(--status-warning-fg)]">{{ reason }}</p>
                      } @else {
                        <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--status-success-fg)] font-semibold tabular-nums">
                          @if (getRemainingUsageText(deal); as usageText) {
                            <span>{{ usageText }}</span>
                          }
                          @if (deal.maxUsagePerUser != null) {
                            @if (deal.remainingUsageForUser != null) {
                              <span>{{ i18n.pick('Bạn còn', 'You have') }} {{ deal.remainingUsageForUser }}/{{ deal.maxUsagePerUser }} {{ i18n.pick('lượt', 'uses left') }}</span>
                            } @else {
                              <span>{{ i18n.pick('Tối đa', 'Up to') }} {{ deal.maxUsagePerUser }} {{ i18n.pick('lượt/tài khoản', 'uses per account') }}</span>
                            }
                          }
                        </div>
                      }

                      @if (deal.applicableDestinations && deal.applicableDestinations.length > 0) {
                        <div class="flex flex-wrap gap-1.5 pt-1">
                          @for (dest of deal.applicableDestinations; track dest) {
                            <span
                              class="px-2.5 py-1 rounded-full bg-[var(--brand-primary-50)] text-[var(--brand-primary)] text-xs font-semibold"
                            >
                              {{ dest }}
                            </span>
                          }
                        </div>
                      }
                    </div>

                    <div
                      class="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div class="flex items-center gap-2">
                        <span class="text-xs text-[var(--text-secondary)] font-medium">{{ i18n.pick('Mã:', 'Code:') }}</span>
                        <span
                          class="px-3 py-1.5 rounded-lg bg-[var(--surface-subtle)] font-mono font-bold text-xs text-[var(--brand-primary)] tracking-wider"
                        >
                          {{ deal.code }}
                        </span>
                      </div>

                      @if (!unavailableReason(deal)) {
                        <button
                          type="button"
                          (click)="applyAndBook(deal)"
                          data-testid="apply-deal-btn"
                          class="min-h-11 px-4 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                          <span>{{ needsSignIn(deal) ? i18n.pick('Đăng nhập để dùng mã', 'Sign in to use code') : i18n.pick('Sao chép & Chọn phòng', 'Copy & choose a room') }}</span>
                          <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
                        </button>
                      }
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </section>
      </div>
    </div>
  `,
})
export class PromotionsPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly publicBookingService = inject(PublicBookingService);
  private readonly alertService = inject(AlertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly breadcrumbItems = computed<BreadcrumbItem[]>(() => [
    { label: this.i18n.pick('Trang chủ', 'Home'), url: '/booking', icon: 'pi pi-home', isLast: false },
    { label: this.i18n.pick('Ưu đãi & Mã khuyến mãi', 'Offers & promo codes'), url: '/booking/deals', icon: 'pi pi-tag', isLast: true },
  ]);

  readonly directBookingBenefits = computed<readonly DirectBookingBenefit[]>(() => [
    { icon: 'pi pi-verified', label: this.i18n.pick('Giá niêm yết trực tiếp từ cơ sở', 'Rates published by the property') },
    { icon: 'pi pi-clock', label: this.i18n.pick('Linh hoạt Theo giờ · Qua đêm · Theo ngày', 'Hourly · Overnight · Daily') },
    { icon: 'pi pi-shield', label: this.i18n.pick('Giữ phòng 15 phút & hủy 0đ trước thanh toán', '15-minute hold and free cancellation before payment') },
  ]);

  readonly activeTabClass =
    'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]';
  readonly inactiveTabClass =
    'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]';

  readonly deals = signal<PromotionDealDto[]>([]);
  private readonly now = signal(Date.now());
  readonly loading = signal<boolean>(false);
  private readonly loadFailed = signal(false);
  readonly errorMessage = computed(() => this.loadFailed()
    ? this.i18n.pick(
        'Hệ thống tạm thời chưa thể kết nối dữ liệu khuyến mãi. Vui lòng thử lại\u00A0sau.',
        'Offers are temporarily unavailable. Please try again later.'
      )
    : null
  );
  readonly selectedCategory = signal<string>('all');
  readonly rawQueryParams = signal<Params>({});
  private readonly erroredBannerDealIds = signal<ReadonlySet<string>>(new Set());

  readonly stayQueryParams = computed<Record<string, string | number>>(() => {
    const raw = this.rawQueryParams();
    if (!raw || Object.keys(raw).length === 0) {
      return {};
    }
    try {
      const stay = readPublicStay(raw);
      const out: Record<string, string | number> = {
        rentalType: stay.rentalType,
        checkInDate: stay.checkInDate,
        checkOutDate: stay.checkOutDate,
        guests: stay.guests,
      };
      if (stay.rentalType === 'Hourly') {
        out['checkInTime'] = stay.checkInTime;
        out['durationHours'] = stay.durationHours;
      } else if (raw['checkInTime']) {
        out['checkInTime'] = stay.checkInTime;
      }
      return out;
    } catch {
      return {};
    }
  });

  readonly filteredDeals = computed<PromotionDealDto[]>(() => {
    const cat = this.selectedCategory();
    if (cat === 'all') return this.deals();
    if (cat === 'Percent') {
      return this.deals().filter((d) => d.discountType === 'Percent' || d.type === 0);
    }
    if (cat === 'FixedOrFree') {
      return this.deals().filter(
        (d) =>
          d.discountType === 'Amount' ||
          d.discountType === 'FreeNight' ||
          d.type === 1 ||
          d.type === 2
      );
    }
    if (cat === 'destinations') {
      return this.deals().filter(
        (d) => d.applicableDestinations && d.applicableDestinations.length > 0
      );
    }
    return this.deals();
  });

  readonly emptyStateTitle = computed<string>(() =>
    this.deals().length === 0
      ? this.i18n.pick('Chưa có chiến dịch mã giảm giá đang\u00A0mở', 'No active promo codes')
      : this.i18n.pick('Chưa có ưu đãi thuộc nhóm đang\u00A0chọn', 'No offers in this category')
  );

  readonly emptyStateDescription = computed<string>(() =>
    this.deals().length === 0
      ? this.i18n.pick('Quý khách vẫn hưởng trọn mức giá niêm yết trực tiếp từ cơ sở lưu trú mà không cần nhập mã\u00A0khuyến\u00A0mãi.', 'You can still book at the rate published by the property without a promo code.')
      : this.i18n.pick('Vui lòng chuyển về danh mục tất cả ưu đãi hoặc khám phá phòng trống theo lịch lưu trú\u00A0hiện\u00A0tại.', 'View all offers or find available rooms for your dates.')
  );

  readonly emptyStateActionLabel = computed<string>(() =>
    this.deals().length === 0 ? this.i18n.pick('Khám phá phòng trống ngay', 'Find available rooms') : this.i18n.pick('Xem tất cả ưu đãi', 'View all offers')
  );

  ngOnInit(): void {
    const qp$ = this.route?.queryParams ?? of(this.route?.snapshot?.queryParams ?? {});
    qp$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.rawQueryParams.set(params ?? {});
    });
    timer(30_000, 30_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.now.set(Date.now()));
    this.loadDeals();
  }

  loadDeals(): void {
    this.loading.set(true);
    this.loadFailed.set(false);

    this.publicBookingService
      .getPromotions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.now.set(Date.now());
          this.deals.set(list ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.loadFailed.set(true);
          this.loading.set(false);
        },
      });
  }

  resolveDealBannerUrl(url?: string | null, dealId?: string): string {
    if (!url) return '';
    if (dealId && this.erroredBannerDealIds().has(dealId)) return '';
    return toWebpLocalImageUrl(url);
  }

  onDealBannerError(dealId: string): void {
    this.erroredBannerDealIds.update((prev) => {
      const next = new Set(prev);
      next.add(dealId);
      return next;
    });
  }

  onEmptyStateAction(): void {
    if (this.deals().length > 0 && this.selectedCategory() !== 'all') {
      this.selectedCategory.set('all');
      return;
    }
    void this.router.navigate(['/booking/explore'], { queryParams: this.stayQueryParams() });
  }

  needsSignIn(deal: PromotionDealDto): boolean {
    return deal.maxUsagePerUser != null && deal.remainingUsageForUser == null;
  }

  unavailableReason(deal: PromotionDealDto, now = this.now()): string | null {
    const end = Date.parse(deal.endsAtUtc || deal.expiresAt);
    if (!Number.isFinite(end)) return this.i18n.pick('Chưa xác định hạn đặt phòng', 'Booking deadline unavailable');
    if (end < now) return this.i18n.pick('Đã hết hạn', 'Expired');
    if (deal.startsAtUtc && Date.parse(deal.startsAtUtc) > now) return this.i18n.pick('Chưa mở đặt phòng', 'Booking has not opened yet');
    if (deal.maxUsage != null && (deal.currentUsage ?? 0) >= deal.maxUsage) {
      return (deal.heldUsage ?? 0) > 0 ? this.i18n.pick('Tạm hết lượt', 'Temporarily unavailable') : this.i18n.pick('Đã hết lượt', 'Fully redeemed');
    }
    if (deal.remainingUsageForUser === 0) return this.i18n.pick('Bạn đã hết lượt dùng mã này', 'You have reached the redemption limit for this code');
    return null;
  }

  formatDiscountBadge(badge: string): string {
    if (!badge || !this.i18n.isEnglish()) return badge;
    return badge
      .replace(/^GIẢM (.+%)$/i, '$1 OFF')
      .replace(/^TẶNG 1 ĐÊM$/i, '1 FREE NIGHT')
      .replace(/^TẶNG (\d+) ĐÊM$/i, '$1 FREE NIGHTS');
  }

  getRemainingUsageText(deal: PromotionDealDto): string | null {
    if (deal.maxUsage === null || deal.maxUsage === undefined) {
      return null;
    }
    const remaining = Math.max(0, deal.maxUsage - (deal.currentUsage ?? 0));
    return this.i18n.pick(`Còn ${remaining}/${deal.maxUsage} lượt`, remaining + '/' + deal.maxUsage + ' uses left');
  }

  applyAndBook(deal: PromotionDealDto): void {
    this.now.set(Date.now());
    if (this.unavailableReason(deal)) return;
    if (this.needsSignIn(deal)) {
      void this.router.navigate(['/auth/login'], {
        queryParams: { portal: 'guest', returnUrl: this.router.url },
      });
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(deal.code).catch(() => {});
    }
    this.alertService.toastSuccess(
      this.i18n.pick(`Đã sao chép mã ưu đãi ${deal.code}! Chuyển đến trang tìm phòng...`, 'Promo code ' + deal.code + ' copied! Opening room search...')
    );

    const queryParams: Record<string, string | number> = {
      ...this.stayQueryParams(),
      promoCode: deal.code,
    };
    if (deal.rentalType) {
      queryParams['rentalType'] = deal.rentalType;
    }
    if (deal.applicableDestinations && deal.applicableDestinations.length > 0) {
      queryParams['destinationKeyword'] = deal.applicableDestinations[0];
    }

    void this.router.navigate(['/booking/explore'], { queryParams });
  }
}
