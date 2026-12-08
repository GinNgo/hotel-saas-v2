import { ChangeDetectionStrategy, Component, computed, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { I18nService, TranslatePipe } from '../../core/i18n';
import { BrandLogoComponent } from '../../shared/components/brand-logo/brand-logo.component';
import { AiConciergeChatComponent } from '../../shared/components/ai-concierge-chat/ai-concierge-chat.component';
import { SystemBannerBarComponent } from '../../shared/components/system-banner-bar/system-banner-bar.component';
import { LanguageSwitcherComponent } from '../../shared/components/language-switcher/language-switcher.component';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-guest-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    BrandLogoComponent,
    AiConciergeChatComponent,
    SystemBannerBarComponent,
    LanguageSwitcherComponent,
    TranslatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host a:focus-visible, :host button:focus-visible {
      outline: 2px solid var(--focus-ring, #0D2E28);
      outline-offset: 3px;
    }
    .skip-link { position: absolute; top: 0; left: 1rem; z-index: 50; padding: 1rem; background: var(--surface-card); color: var(--text-primary); transform: translateY(-110%); }
    .skip-link:focus { transform: translateY(0); }
  `],
  template: `
    <div [attr.data-shell]="'marketplace'" class="min-h-screen overflow-x-clip flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] font-sans transition-colors duration-200">
      <a href="#booking-content" class="skip-link">{{ 'nav.skipToContent' | t }}</a>
      <!-- 2. LIGHT/DARK LUXURY ARCHITECTURAL HEADER -->
      <header class="bg-[var(--surface-card)] text-[var(--text-primary)] border-b border-[var(--border-subtle)] sticky top-0 z-40 shadow-sm transition-colors duration-200">
        <!-- Top Micro Utility Bar -->
        <div class="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
          <div data-testid="guest-utility-bar" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-9 py-1 flex flex-nowrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] min-w-0">
            <div class="flex items-center gap-4 min-w-0">
              <a href="tel:19006868" class="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--brand-primary)] transition-colors whitespace-nowrap" aria-label="Gọi hotline 24/7: 1900 6868">
                <i class="pi pi-phone text-xs text-[var(--text-secondary)]" aria-hidden="true"></i>
                <span><span class="hidden sm:inline">Hotline 24/7: </span><strong class="text-[var(--text-primary)] font-bold num-tabular">1900 6868</strong></span>
              </a>
              <span class="hidden md:inline-flex items-center gap-1.5 text-[var(--text-secondary)] whitespace-nowrap">
                <i class="pi pi-shield text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
                <span>{{ 'header.policyNotice' | t }}</span>
              </span>
            </div>

            <div class="flex items-center gap-3.5 shrink-0">
              <span class="inline-flex items-center gap-1.5 text-[var(--text-secondary)] font-semibold cursor-default whitespace-nowrap">
                <i class="pi pi-globe text-xs" aria-hidden="true"></i>
                <span>VN &bull; VND</span>
              </span>
            </div>
          </div>
        </div>

        <!-- Main Navigation Bar -->
        <div data-testid="guest-main-bar" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2 xl:gap-4 min-w-0">
          <!-- Brand Logo: compact (no tagline) below sm so actions + hamburger always fit at 360px -->
          <div class="shrink min-w-0 sm:hidden">
            <app-brand-logo size="sm" [showTagline]="false" [showCloudBadge]="false" [variant]="themeService.isDark() ? 'light' : 'dark'" />
          </div>
          <div class="shrink-0 hidden sm:block">
            <app-brand-logo size="md" [showCloudBadge]="false" tagline="Đặt phòng &amp; Nghỉ dưỡng" [variant]="themeService.isDark() ? 'light' : 'dark'" />
          </div>

          <!-- Center Navigation Links -->
          <nav [attr.aria-label]="'header.guestNavAria' | t" class="hidden lg:flex items-center gap-0.5 xl:gap-1 text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
            <a
              routerLink="/booking/explore"
              routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
              class="px-2.5 xl:px-3.5 min-h-11 py-2 rounded-xl hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <i class="pi pi-compass text-xs text-[var(--brand-primary)]" aria-hidden="true"></i>
              <span>{{ 'header.findRoomsMap' | t }}</span>
            </a>
            <a
              routerLink="/booking/destinations"
              routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
              class="px-2.5 xl:px-3.5 min-h-11 py-2 rounded-xl hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <i class="pi pi-map text-xs text-[var(--text-muted)]" aria-hidden="true"></i>
              <span>{{ 'header.exploreDestinations' | t }}</span>
            </a>
            <a
              routerLink="/booking/brands"
              routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
              class="px-2.5 xl:px-3.5 min-h-11 py-2 rounded-xl hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <i class="pi pi-building text-xs text-[var(--text-muted)]" aria-hidden="true"></i>
              <span>{{ 'header.hotelBrands' | t }}</span>
            </a>
            <a
              routerLink="/booking/lookup"
              routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
              class="px-2.5 xl:px-3.5 min-h-11 py-2 rounded-xl hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <i class="pi pi-search text-xs text-[var(--text-muted)]" aria-hidden="true"></i>
              <span>{{ 'header.lookupBooking' | t }}</span>
            </a>
          </nav>

          <!-- Right Action Buttons -->
          <div class="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
            <!-- Language Switcher (VI / EN); below sm it moves into the menu -->
            <div class="hidden sm:inline-flex">
              <app-language-switcher variant="compact" />
            </div>

            <!-- Theme Toggle Button (Light / Dark Mode); below sm it moves into the menu -->
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              class="hidden sm:inline-flex items-center justify-center min-w-11 min-h-11 w-11 h-11 rounded-xl bg-[var(--surface-subtle)] hover:opacity-90 text-[var(--text-primary)] border border-[var(--border-subtle)] transition-all cursor-pointer"
              [attr.aria-label]="(themeService.isDark() ? 'header.switchToLight' : 'header.switchToDark') | t"
              [title]="(themeService.isDark() ? 'header.switchToLightTitle' : 'header.switchToDarkTitle') | t"
              data-testid="theme-toggle-btn"
            >
              <i [class]="themeService.isDark() ? 'pi pi-sun text-amber-400 text-sm' : 'pi pi-moon text-[var(--text-primary)] text-sm'" aria-hidden="true"></i>
            </button>

            <!-- Tra Cứu Quick Button on Mobile -->
            <a
              routerLink="/booking/lookup"
              [attr.aria-label]="'header.lookupBooking' | t"
              class="hidden sm:inline-flex lg:hidden items-center justify-center min-w-11 min-h-11 w-11 h-11 rounded-xl bg-[var(--surface-subtle)] hover:opacity-90 text-[var(--text-primary)] border border-[var(--border-subtle)] transition-all text-xs"
              [title]="'header.lookupBooking' | t"
            >
              <i class="pi pi-search" aria-hidden="true"></i>
            </a>

            <!-- User Auth / Profile Button (icon-only below sm) -->
            <a
              data-testid="guest-account-link"
              [routerLink]="isAuthenticated() ? (isCustomer() ? '/booking/profile' : '/dashboard') : '/auth/login'"
              [queryParams]="isAuthenticated() ? {} : { portal: 'guest' }"
              [attr.aria-label]="accountLabel()"
              [title]="accountLabel()"
              class="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-11 min-w-11 px-0 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer shadow-xs border whitespace-nowrap shrink-0"
              [class]="isAuthenticated() ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]' : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] border-transparent shadow-xs'"
            >
              <i [class]="isAuthenticated() ? 'pi pi-user-check text-[var(--brand-primary)] text-sm sm:text-xs' : 'pi pi-user text-sm sm:text-xs'" aria-hidden="true"></i>
              <span class="hidden sm:inline truncate max-w-28">{{ isAuthenticated() ? (isCustomer() ? userFirstName() : ('header.managementPortal' | t)) : ('header.login' | t) }}</span>
            </a>

            <!-- Mobile & Explore Dropdown (hamburger is always visible below lg) -->
            <div #discoveryGroup class="relative lg:hidden shrink-0" (keydown.escape)="closeMenu(menuToggle)">
              <button
                #menuToggle
                type="button"
                (click)="menuOpen.set(!menuOpen())"
                [attr.aria-expanded]="menuOpen()"
                aria-controls="guest-navigation"
                data-testid="guest-menu-toggle"
                class="inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 px-3 rounded-xl bg-[var(--surface-subtle)] hover:opacity-90 border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold transition-all cursor-pointer"
                [attr.aria-label]="'header.menuAria' | t"
              >
                <i class="pi pi-bars text-sm" aria-hidden="true"></i>
                <span class="hidden sm:inline lg:hidden xl:inline">Menu</span>
              </button>

              @if (menuOpen()) {
                <nav
                  id="guest-navigation"
                  aria-label="Khám phá và hỗ trợ"
                  class="absolute right-0 mt-3 w-64 max-w-[calc(100vw-2rem)] max-h-[75dvh] overflow-y-auto rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xl p-2.5 text-[var(--text-primary)] z-50 animate-fade-in"
                  (click)="menuOpen.set(false)"
                >
                  <div class="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)] mb-1">
                    {{ 'header.quickNav' | t }}
                  </div>
                  @for (link of exploreLinks; track link.path) {
                    <a
                      [routerLink]="link.path"
                      routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
                      [routerLinkActiveOptions]="{ exact: link.path === '/booking' }"
                      class="flex items-center min-h-11 px-3 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--brand-primary)] transition-colors"
                    >
                      {{ link.labelKey | t }}
                    </a>
                  }
                  <div class="sm:hidden border-t border-[var(--border-subtle)] mt-2 pt-2 space-y-2">
                    <div class="px-2" (click)="$event.stopPropagation()">
                      <app-language-switcher variant="segmented" />
                    </div>
                    <button
                      type="button"
                      (click)="themeService.toggleTheme()"
                      data-testid="menu-theme-toggle-btn"
                      class="w-full flex items-center gap-2 min-h-11 px-3 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--brand-primary)] rounded-xl cursor-pointer"
                    >
                      <i [class]="themeService.isDark() ? 'pi pi-sun text-amber-400 text-xs' : 'pi pi-moon text-xs'" aria-hidden="true"></i>
                      <span>{{ (themeService.isDark() ? 'header.lightModeLabel' : 'header.darkModeLabel') | t }}</span>
                    </button>
                  </div>
                </nav>
              }
            </div>
          </div>
        </div>
      </header>

      <!-- 3. NỘI DUNG TRANG CON -->
      <div id="booking-content" tabindex="-1" class="flex-1 pb-24 print:pb-0">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 empty:hidden">
          <app-system-banner-bar />
        </div>
        <router-outlet />
      </div>

      <!-- 4. FOOTER CHUYÊN NGHIỆP -->
      <footer class="bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs pt-12 pb-24 sm:pb-20 border-t border-[var(--border-subtle)] transition-colors duration-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div>
            <div class="mb-3">
              <app-brand-logo size="md" [variant]="themeService.isDark() ? 'light' : 'dark'" [showTagline]="false" [showCloudBadge]="false" />
            </div>
            <p class="leading-relaxed text-[var(--text-secondary)]">
              Đặt phòng khách sạn, resort, homestay, villa và nhà nghỉ trên 34 tỉnh thành Việt Nam — linh hoạt theo giờ, qua đêm hoặc theo ngày.
            </p>
          </div>

          <div>
            <p class="text-[var(--text-primary)] font-bold uppercase tracking-wider mb-3">
              Hình thức Đặt phòng
            </p>
            <ul class="space-y-2">
              <li><a routerLink="/booking" [queryParams]="{ rentalType: 'Hourly' }" class="hover:text-[var(--brand-primary)] transition-colors">Thuê phòng theo giờ (Nhà nghỉ / Motel)</a></li>
              <li><a routerLink="/booking" [queryParams]="{ rentalType: 'Overnight' }" class="hover:text-[var(--brand-primary)] transition-colors">Đặt phòng qua đêm theo chính sách cơ sở</a></li>
              <li><a routerLink="/booking" [queryParams]="{ rentalType: 'Daily' }" class="hover:text-[var(--brand-primary)] transition-colors">Đặt khách sạn &amp; resort theo ngày</a></li>
              <li><a routerLink="/booking/brands" class="hover:text-[var(--brand-primary)] transition-colors">Đặt theo chuỗi thương hiệu</a></li>
              <li><a routerLink="/booking/deals" class="hover:text-[var(--brand-primary)] transition-colors">Mã khuyến mãi từ cơ sở</a></li>
            </ul>
          </div>

          <div>
            <p class="text-[var(--text-primary)] font-bold uppercase tracking-wider mb-3">
              Địa danh Du lịch Nổi bật
            </p>
            <ul class="space-y-2">
              <li><a routerLink="/booking/destinations/cho-dem-da-lat" class="hover:text-[var(--brand-primary)] transition-colors">Gần Chợ đêm Đà Lạt & Hồ Xuân Hương</a></li>
              <li><a routerLink="/booking/destinations/bai-sau-vung-tau" class="hover:text-[var(--brand-primary)] transition-colors">Gần Bãi Sau & Bãi Trước Vũng Tàu</a></li>
              <li><a routerLink="/booking/destinations/pho-di-bo-nguyen-hue" class="hover:text-[var(--brand-primary)] transition-colors">Gần Phố đi bộ Nguyễn Huệ & Bùi Viện</a></li>
              <li><a routerLink="/booking/destinations/cau-rong-da-nang" class="hover:text-[var(--brand-primary)] transition-colors">Gần Cầu Rồng & Biển Mỹ Khê Đà Nẵng</a></li>
            </ul>
          </div>

          <div>
            <p class="text-[var(--text-primary)] font-bold uppercase tracking-wider mb-3">
              {{ 'header.footerCustomerSupport' | t }}
            </p>
            <ul class="space-y-2">
              <li><a routerLink="/booking/lookup" class="hover:text-[var(--brand-primary)] transition-colors">{{ 'header.lookupBooking' | t }}</a></li>
              <li><a routerLink="/booking/profile" class="hover:text-[var(--brand-primary)] transition-colors">{{ 'header.profile' | t }}</a></li>
              <li><a routerLink="/auth/partner-register" class="hover:text-[var(--brand-primary)] transition-colors">{{ 'header.footerPartnerLink' | t }}</a></li>
            </ul>
          </div>
        </div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 border-t border-[var(--border-subtle)] flex flex-wrap justify-between items-center gap-4 text-[var(--text-secondary)]">
          <span>{{ 'header.footerCopyright' | t }}</span>
          <span>Xem phòng trống và giá theo lịch lưu trú bạn chọn</span>
        </div>
      </footer>

      <!-- AI Concierge Floating Chatbot (Gemini + Maps Data) -->
      <app-ai-concierge-chat />
    </div>
  `,
})
export class GuestLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly i18n = inject(I18nService);
  readonly themeService = inject(ThemeService);
  @ViewChild('discoveryGroup') private discoveryGroup?: ElementRef<HTMLElement>;

  @HostListener('document:pointerdown', ['$event'])
  @HostListener('document:focusin', ['$event'])
  dismissOutsideMenu(event: Event): void {
    if (!this.discoveryGroup?.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  readonly menuOpen = signal(false);
  readonly exploreLinks = [
    { path: '/booking', labelKey: 'header.mobileFindStay' },
    { path: '/booking/destinations', labelKey: 'header.mobileDestinations' },
    { path: '/booking/brands', labelKey: 'header.mobileBrands' },
    { path: '/booking/deals', labelKey: 'header.mobileDeals' },
    { path: '/booking/lookup', labelKey: 'header.lookupBooking' },
    { path: '/booking/profile', labelKey: 'header.mobileProfile' },
  ];
  readonly currentUser = toSignal(this.authService.currentUser$, { initialValue: this.authService.currentUser });
  readonly isAuthenticated = computed(() => !!this.currentUser() && this.authService.isLoggedIn);

  closeMenu(toggle: HTMLButtonElement): void {
    this.menuOpen.set(false);
    toggle.focus();
  }
  readonly isCustomer = computed<boolean>(() => {
    const role = this.currentUser()?.globalRole;
    return role === 'Customer' || role === 'Guest';
  });
  readonly userFirstName = computed<string>(() => {
    const name = this.currentUser()?.fullName;
    if (!name) return this.i18n.t('header.guestFallbackName');
    const cleaned = name.replace(/\([^)]*\)/g, '').trim();
    const parts = (cleaned || name.trim()).split(/\s+/);
    return parts[parts.length - 1];
  });
  /** Accessible name for the account button, which is icon-only on narrow screens. */
  readonly accountLabel = computed<string>(() => {
    if (!this.isAuthenticated()) return this.i18n.t('header.login');
    return this.isCustomer()
      ? this.i18n.t('header.guestAccountOf', { name: this.userFirstName() })
      : this.i18n.t('header.managementPortal');
  });
}
