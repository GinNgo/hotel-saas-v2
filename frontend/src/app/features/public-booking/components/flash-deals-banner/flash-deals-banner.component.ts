import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  OnInit,
  Output,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { PublicBookingService } from '../../../../core/services/public-booking.service';
import { PromotionDealDto } from '../../../../core/models/public-booking.model';

@Component({
  selector: 'app-flash-deals-banner',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.hidden]': '!loading() && deals().length === 0',
    'class': 'block',
  },
  template: `
    @if (loading() || deals().length > 0) {
    <section class="scroll-mt-24" id="flashDealsSection" [attr.aria-label]="i18n.pick('Ưu đãi & Mã khuyến mãi trực tuyến', 'Online offers and promo codes')">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 class="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
            {{ i18n.pick('Mã Giảm Giá & Ưu Đãi Đang Hoạt Động', 'Current offers and promo codes') }}
          </h2>
          <p class="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl leading-relaxed text-pretty">
            {{ i18n.pick('Dữ liệu ưu đãi được cập nhật trực tiếp từ các cơ sở lưu trú đang hoạt động và áp dụng ngay khi giữ phòng.', 'Partners update their offers directly. Apply a code when you hold a room.') }}
          </p>
        </div>

        <a
          routerLink="/booking/deals"
          class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-xs font-bold text-[var(--text-primary)] transition-colors shrink-0"
        >
          <span>{{ i18n.pick('Xem tất cả ưu đãi', 'View all offers') }}</span>
          <i class="pi pi-arrow-right text-xs" aria-hidden="true"></i>
        </a>
      </div>

      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          @for (item of [1, 2, 3]; track item) {
            <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 space-y-3 animate-pulse motion-reduce:animate-none">
              <div class="h-5 w-24 rounded-full bg-[var(--surface-subtle)]"></div>
              <div class="h-5 w-3/4 rounded bg-[var(--surface-subtle)]"></div>
              <div class="h-4 w-full rounded bg-[var(--surface-subtle)]"></div>
              <div class="h-10 w-full rounded-xl bg-[var(--surface-subtle)]"></div>
            </div>
          }
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          @for (deal of deals(); track deal.id) {
            <article class="group rounded-2xl border border-[var(--border-subtle)] hover:border-amber-500/70 bg-[var(--surface-card)] p-5 transition-all duration-300 shadow-2xs hover:shadow-xl flex flex-col justify-between relative overflow-hidden">
              <div>
                <div class="flex items-center justify-between gap-2 mb-3">
                  <span
                    class="px-2.5 py-0.5 rounded-full text-xs font-black tracking-wider uppercase border flex items-center gap-1.5"
                    [ngClass]="getBadgeClass(deal)"
                  >
                    <i [class]="getCategoryIcon(deal)" class="text-xs" aria-hidden="true"></i>
                    {{ discountLabel(deal.discountBadge) }}
                  </span>

                  <span class="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                    {{ i18n.pick('Hết hạn:', 'Expires:') }} {{ formatExpiryDate(deal.endsAtUtc || deal.expiresAt) }}
                  </span>
                </div>

                <h3 class="text-base font-extrabold text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] transition-colors leading-snug text-balance">
                  {{ deal.title || deal.name || deal.code }}
                </h3>

                @if (deal.tenantName) {
                  <p class="mt-1 text-xs font-semibold text-[var(--brand-primary)]">
                    {{ deal.tenantName }}
                  </p>
                }

                <p class="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2 text-pretty">
                  {{ deal.description || i18n.pick('Áp dụng trực tiếp khi nhập mã ở bước xác nhận giữ phòng.', 'Enter this code when you confirm your room hold.') }}
                </p>

                @if (getUsageLabel(deal); as usageLabel) {
                  <p class="mt-2 text-xs font-medium text-[var(--status-success-fg)]">
                    {{ usageLabel }}
                  </p>
                }
              </div>

              <div class="mt-5 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2.5">
                <div class="flex items-center gap-2 bg-[var(--surface-subtle)] px-3 py-2 rounded-xl font-mono text-xs font-black text-[var(--text-primary)] tracking-wider">
                  <i class="pi pi-ticket text-xs text-amber-600 dark:text-amber-400" aria-hidden="true"></i>
                  <span>{{ deal.code }}</span>
                </div>

                <button
                  type="button"
                  (click)="applyDeal(deal)"
                  class="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer flex items-center gap-1.5 shadow-2xs active:scale-95"
                  [ngClass]="copiedCode() === deal.code
                    ? 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]'
                    : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)]'"
                >
                  <i [class]="copiedCode() === deal.code ? 'pi pi-check' : 'pi pi-arrow-right'" class="text-xs" aria-hidden="true"></i>
                  <span>{{ copiedCode() === deal.code ? i18n.pick('Đang chuyển...', 'Opening...') : i18n.pick('Dùng mã này', 'Use this code') }}</span>
                </button>
              </div>
            </article>
          }
        </div>
      }
    </section>
    }
  `
})
export class FlashDealsBannerComponent implements OnInit {
  readonly i18n = inject(I18nService);

  private readonly publicBookingService = inject(PublicBookingService, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  @Output() applyCode = new EventEmitter<string>();

  readonly deals = signal<PromotionDealDto[]>([]);
  readonly loading = signal<boolean>(false);
  readonly copiedCode = signal<string | null>(null);

  ngOnInit(): void {
    const getPromos$ = this.publicBookingService?.getPromotions?.();
    if (!getPromos$) {
      return;
    }

    this.loading.set(true);
    getPromos$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: items => {
        this.deals.set(items.slice(0, 3));
        this.loading.set(false);
      },
      error: () => {
        this.deals.set([]);
        this.loading.set(false);
      }
    });
  }

  discountLabel(badge: string): string {
    if (!this.i18n.isEnglish() || !badge) return badge;
    const nights = /^TẶNG (\d+) ĐÊM$/i.exec(badge);
    if (nights) return nights[1] + (nights[1] === '1' ? ' free night' : ' free nights');
    return badge.replace(/^GIẢM (.+)$/i, '$1 off');
  }

  getBadgeClass(deal: PromotionDealDto): string {
    if (deal.discountType === 'Amount' || deal.type === 1) {
      return 'bg-[var(--status-info-bg)] text-[var(--status-info-fg)] border-[var(--status-info-border)]';
    }
    if (deal.discountType === 'FreeNight' || deal.type === 2) {
      return 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]';
    }
    return 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)]';
  }

  getCategoryIcon(deal: PromotionDealDto): string {
    if (deal.discountType === 'Amount' || deal.type === 1) {
      return 'pi pi-wallet';
    }
    if (deal.discountType === 'FreeNight' || deal.type === 2) {
      return 'pi pi-moon';
    }
    return 'pi pi-percentage';
  }

  formatExpiryDate(raw?: string | null): string {
    if (!raw) return this.i18n.pick('Đang cập nhật', 'To be confirmed');
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toLocaleDateString(this.i18n.pick('vi-VN', 'en-GB'), {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  getUsageLabel(deal: PromotionDealDto): string | null {
    const parts: string[] = [];
    if ((deal.minNights ?? 1) > 1) {
      parts.push(this.i18n.pick(`Tối thiểu ${deal.minNights} đêm`, `Minimum stay of ${deal.minNights} nights`));
    }
    if (deal.maxUsage !== null && deal.maxUsage !== undefined) {
      const remaining = Math.max(0, deal.maxUsage - (deal.currentUsage ?? 0));
      parts.push(this.i18n.pick(`Còn ${remaining}/${deal.maxUsage} lượt`, `${remaining} of ${deal.maxUsage} uses left`));
    }
    return parts.length > 0 ? parts.join(' • ') : null;
  }

  applyDeal(deal: PromotionDealDto): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(deal.code).catch(() => {});
    }
    this.copiedCode.set(deal.code);
    if (this.applyCode.observed) {
      this.applyCode.emit(deal.code);
      return;
    }

    void this.router?.navigate(['/booking/explore'], {
      queryParams: { promoCode: deal.code }
    });
  }
}
