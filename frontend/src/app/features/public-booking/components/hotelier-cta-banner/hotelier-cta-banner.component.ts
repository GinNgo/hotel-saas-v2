import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-hotelier-cta-banner',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mt-14 mb-8" [attr.aria-label]="i18n.pick('Kêu gọi hợp tác đối tác khách sạn', 'Hotel partnerships')">
      <div
        class="relative rounded-3xl bg-gradient-to-br from-teal-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/60 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 p-6 sm:p-10 shadow-xs overflow-hidden"
      >
        <div class="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <!-- Text & Value Props -->
          <div class="lg:col-span-8 space-y-4">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs">
              <i class="pi pi-building text-[var(--brand-primary)]"></i>
              <span>{{ i18n.pick('Dành Cho Chủ Cơ Sở & Chuỗi Khách Sạn', 'For property owners and hotel groups') }}</span>
            </div>

            <h2 class="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
              {{ i18n.pick('Vận Hành Cơ Sở & Chuỗi Lưu Trú Với LuxeStay Cloud', 'Manage your properties with LuxeStay Cloud') }}
            </h2>

            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {{ i18n.pick('Quản lý sơ đồ phòng, điều phối buồng phòng, bảng giá theo giờ/đêm và nhận đặt phòng trực tuyến dùng chung tồn kho thời gian thực trên nhiều chi nhánh.', 'Manage rooms, coordinate housekeeping, set hourly and nightly rates, and take online bookings with live availability across all branches.') }}
            </p>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div class="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <i class="pi pi-check text-[var(--brand-primary)] text-xs font-bold"></i>
                <span>{{ i18n.pick('Quản trị đa chi nhánh', 'Multi-branch management') }}</span>
              </div>
              <div class="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <i class="pi pi-check text-[var(--brand-primary)] text-xs font-bold"></i>
                <span>{{ i18n.pick('Quản lý đặt phòng & lễ tân 24/7', '24/7 booking and front desk management') }}</span>
              </div>
              <div class="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <i class="pi pi-check text-[var(--brand-primary)] text-xs font-bold"></i>
                <span>{{ i18n.pick('Thu ngân & VietQR SePay tự động', 'Cashiering and automated SePay VietQR payments') }}</span>
              </div>
            </div>
          </div>

          <!-- CTA Button Action Box -->
          <div class="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-stretch gap-3">
            <a
              [routerLink]="['/auth/partner-register']"
              class="min-h-11 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] font-bold text-sm transition-all duration-200 shadow-xs cursor-pointer text-center"
            >
              <i class="pi pi-sparkles"></i>
              <span>{{ i18n.pick('Đăng ký mở cơ sở ngay', 'Register your property') }}</span>
              <i class="pi pi-arrow-right text-xs"></i>
            </a>

            <a
              [routerLink]="['/auth/login']"
              [queryParams]="{ portal: 'admin' }"
              class="min-h-11 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs transition-colors border border-slate-300 dark:border-slate-600 text-center"
            >
              <i class="pi pi-lock"></i>
              <span>{{ i18n.pick('Đăng nhập LuxeStay Cloud', 'Sign in to LuxeStay Cloud') }}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  `
})
export class HotelierCtaBannerComponent {
  readonly i18n = inject(I18nService);
}
