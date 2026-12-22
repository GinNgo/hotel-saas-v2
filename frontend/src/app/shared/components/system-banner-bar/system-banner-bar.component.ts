import { ChangeDetectionStrategy, Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../../core/i18n/i18n.service';
import { SystemBannerDto, SystemBannerService } from '../../../core/services/system-banner.service';

@Component({
  selector: 'app-system-banner-bar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (displayedBanners().length > 0) {
      <section [attr.aria-label]="i18n.pick('Thông báo hệ thống', 'System announcements')" class="space-y-2 mb-4">
        @for (banner of displayedBanners(); track banner.id) {
          @if (audience === 'guest') {
            <div
              role="region"
              [attr.aria-label]="banner.title"
              class="relative overflow-hidden rounded-xl bg-[var(--surface-card)] border border-[var(--border-strong)] text-[var(--text-primary)] px-4 py-3 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div class="flex items-center gap-3 min-w-0">
                @if (banner.imageUrl && isRenderableImage(banner.imageUrl)) {
                  <img
                    [src]="banner.imageUrl"
                    [alt]="banner.title"
                    width="44"
                    height="44"
                    loading="lazy"
                    class="w-11 h-11 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0 bg-[var(--surface-subtle)]"
                  />
                } @else {
                  <div class="w-11 h-11 rounded-lg bg-[var(--brand-primary-50)] text-[var(--brand-primary)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="m3 11 18-5v12L3 14v-3z"/>
                      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>
                    </svg>
                  </div>
                }

                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--brand-primary-50)] text-[var(--brand-primary)]">
                      {{ i18n.pick('Thông báo LuxeStay', 'LuxeStay announcement') }}
                    </span>
                  </div>
                  <p class="text-sm font-bold text-[var(--text-primary)] mt-0.5 truncate">{{ banner.title }}</p>
                </div>
              </div>

              <div class="flex items-center gap-2 shrink-0">
                @if (banner.targetUrl) {
                  @if (isInternalRoute(banner.targetUrl)) {
                    <a
                      [routerLink]="banner.targetUrl"
                      class="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors"
                    >
                      <span>{{ i18n.pick('Xem chi tiết', 'View details') }}</span>
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14"/>
                        <path d="m12 5 7 7-7 7"/>
                      </svg>
                    </a>
                  } @else if (isSafeExternalUrl(banner.targetUrl)) {
                    <a
                      [href]="banner.targetUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors"
                    >
                      <span>{{ i18n.pick('Mở liên kết', 'Open link') }}</span>
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M15 3h6v6"/>
                        <path d="M10 14 21 3"/>
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                      </svg>
                    </a>
                  }
                }

                <button
                  type="button"
                  (click)="dismiss(banner)"
                  [attr.aria-label]="i18n.pick('Đóng thông báo ', 'Dismiss announcement ') + banner.title"
                  class="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18"/>
                    <path d="m6 6 12 12"/>
                  </svg>
                </button>
              </div>
            </div>
          } @else {
            <div
              role="region"
              [attr.aria-label]="banner.title"
              class="relative overflow-hidden rounded-xl border border-[var(--border-strong)] bg-slate-900 text-white px-4 py-3 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div class="flex items-center gap-3 min-w-0">
                @if (banner.imageUrl && isRenderableImage(banner.imageUrl)) {
                  <img
                    [src]="banner.imageUrl"
                    [alt]="banner.title"
                    width="44"
                    height="44"
                    loading="lazy"
                    class="w-11 h-11 rounded-lg object-cover border border-white/20 shrink-0 bg-white/10"
                  />
                } @else {
                  <div class="w-11 h-11 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                    <i class="pi pi-megaphone text-amber-300 text-base"></i>
                  </div>
                }

                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-400 text-slate-950">
                      {{ i18n.pick('Thông báo nền tảng', 'Platform announcement') }}
                    </span>
                    @if (banner.targetPlanCode) {
                      <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-white/15 text-slate-100 border border-white/20">
                        {{ i18n.pick('Gói', 'Plan') }} {{ banner.targetPlanCode }}
                      </span>
                    }
                  </div>
                  <p class="text-sm font-bold text-white mt-0.5 truncate">{{ banner.title }}</p>
                </div>
              </div>

              <div class="flex items-center gap-2 shrink-0">
                @if (banner.targetUrl) {
                  @if (isInternalRoute(banner.targetUrl)) {
                    <a
                      [routerLink]="banner.targetUrl"
                      class="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors"
                    >
                      <span>{{ i18n.pick('Xem chi tiết', 'View details') }}</span>
                      <i class="pi pi-arrow-right text-xs"></i>
                    </a>
                  } @else if (isSafeExternalUrl(banner.targetUrl)) {
                    <a
                      [href]="banner.targetUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] text-xs font-bold transition-colors"
                    >
                      <span>{{ i18n.pick('Mở liên kết', 'Open link') }}</span>
                      <i class="pi pi-external-link text-xs"></i>
                    </a>
                  }
                }

                <button
                  type="button"
                  (click)="dismiss(banner)"
                  [attr.aria-label]="i18n.pick('Đóng thông báo ', 'Dismiss announcement ') + banner.title"
                  class="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <i class="pi pi-times text-xs"></i>
                </button>
              </div>
            </div>
          }
        }
      </section>
    }
  `
})
export class SystemBannerBarComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly bannerService = inject(SystemBannerService);
  private readonly audienceSignal = signal<'guest' | 'admin'>('admin');

  @Input()
  set audience(value: 'guest' | 'admin') {
    this.audienceSignal.set(value === 'guest' ? 'guest' : 'admin');
  }
  get audience(): 'guest' | 'admin' {
    return this.audienceSignal();
  }

  readonly displayedBanners = computed<SystemBannerDto[]>(() => {
    const banners = this.bannerService.visibleBanners();
    if (this.audienceSignal() === 'guest') {
      return banners.filter(banner => !banner.targetPlanCode?.trim());
    }
    return banners;
  });

  ngOnInit(): void {
    this.bannerService.refreshActiveBanners();
  }

  dismiss(banner: SystemBannerDto): void {
    this.bannerService.dismissForSession(banner.id);
  }

  isInternalRoute(url: string): boolean {
    const trimmed = url.trim();
    return trimmed.startsWith('/') && !trimmed.startsWith('//');
  }

  isSafeExternalUrl(url: string): boolean {
    const trimmed = url.trim().toLowerCase();
    return trimmed.startsWith('https://') || trimmed.startsWith('http://');
  }

  isRenderableImage(url: string): boolean {
    const trimmed = url.trim().toLowerCase();
    return trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/');
  }
}
