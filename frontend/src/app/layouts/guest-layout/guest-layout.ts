import { GuestIconComponent } from '../../shared/components/guest-icon/guest-icon.component';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { isActive, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { ExperienceFlagsService } from '../../core/services/experience-flags.service';
import { AuthService } from '../../core/services/auth.service';
import { GuestAccountService } from '../../core/services/guest-account.service';
import { guestDisplayName, guestTierLabel } from '../../core/utils/guest-identity';
import { GuestAvatarComponent } from '../../shared/components/guest-avatar/guest-avatar.component';
import { AiLanternComponent } from '../../shared/components/ai-concierge-chat/ai-lantern.component';
import { EMPTY, catchError, distinctUntilChanged, map, merge, switchMap } from 'rxjs';
import { ThemeService } from '../../core/services/theme.service';
import { BrandLogoComponent } from '../../shared/components/brand-logo/brand-logo.component';
import { AiConciergeChatComponent } from '../../shared/components/ai-concierge-chat/ai-concierge-chat.component';
import { SystemBannerBarComponent } from '../../shared/components/system-banner-bar/system-banner-bar.component';
import { LanguageSwitcherComponent } from '../../shared/components/language-switcher/language-switcher.component';
import { SavedPropertiesComponent } from '../../features/public-booking/saved-properties.component';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-guest-layout',
  standalone: true,
  imports: [
    GuestIconComponent,
    CommonModule,
    A11yModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    BrandLogoComponent,
    GuestAvatarComponent,
    AiLanternComponent,
    AiConciergeChatComponent,
    SystemBannerBarComponent,
    LanguageSwitcherComponent,
    SavedPropertiesComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host a:focus-visible, :host button:focus-visible, :host summary:focus-visible {
      outline: 2px solid var(--focus-ring, #0D2E28);
      outline-offset: 3px;
    }
    .skip-link { position: absolute; top: 0; left: 1rem; z-index: 50; padding: 1rem; background: var(--surface-card); color: var(--text-primary); transform: translateY(-110%); }
    .skip-link:focus { transform: translateY(0); }
    .guest-nav a[aria-current="page"] {
      color: var(--brand-primary);
      background: var(--brand-primary-50);
    }
    #guest-navigation :is(a, button) { gap: .75rem; font-size: .875rem; }
    #guest-navigation app-guest-icon { color: var(--brand-primary); }
    #guest-navigation [aria-current="page"] { background: var(--brand-primary-50); color: var(--brand-primary); }
    .member-link { display: inline-flex; gap: .375rem; padding: 0; min-width: 44px; }
    .member-name { max-width: 6.25rem; }
    @media (max-width: 767px), (min-width: 1024px) and (max-width: 1199px) {
      .member-name { display: none; }
    }
    @media (max-width: 479px) {
      [data-testid="guest-main-bar"]:has(.member-link) > div:last-child { gap: 2px; }
      [data-testid="guest-main-bar"]:has(.member-link) :is([data-testid="header-ai-concierge-btn"], [data-testid="guest-menu-toggle"]) { padding: 0; }
      [data-testid="guest-main-bar"]:has(.member-link) :is([data-testid="header-ai-concierge-btn"], [data-testid="guest-menu-toggle"]) span { display: none; }
    }
    @media (max-width: 390px) {
      [data-testid="guest-main-bar"]:has(.member-link) { padding-inline: .5rem; gap: 0; }
    }
    @media (max-width: 430px), (min-width: 640px) and (max-width: 740px) {
      [data-testid="guest-menu-toggle"] span, [data-testid="header-ai-concierge-btn"] span { display: none; }
      [data-testid="guest-menu-toggle"], [data-testid="header-ai-concierge-btn"] { padding-inline: 0; }
    }
    @media (max-width: 366px) {
      [data-testid="guest-main-bar"]:has(.member-link) > div:last-child { gap: 0; }
    }
    @media (max-width: 359px) {
      [data-testid="guest-main-bar"] { padding-inline: .5rem; gap: 0; }
      [data-testid="guest-main-bar"] > div:last-child { gap: 0; }
    }
    @media (min-width: 1024px) and (max-width: 1199px) {
      .guest-nav app-guest-icon { display: none; }
      [data-testid="guest-main-bar"] { padding-inline: 1rem; }
    }
  `],
  template: `
    <div [attr.data-shell]="'marketplace'" class="min-h-screen overflow-x-clip flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] font-sans transition-colors duration-200">
      <a href="#booking-content" class="skip-link">{{ i18n.pick('Đến nội dung chính', 'Skip to main content') }}</a>
      <!-- 2. LIGHT/DARK LUXURY ARCHITECTURAL HEADER -->
      <header class="bg-[var(--brand-surface)] text-[var(--text-primary)] border-b border-[var(--border-subtle)] sticky top-0 z-40 shadow-sm transition-colors duration-200">
        <!-- Main Navigation Bar -->
        <div data-testid="guest-main-bar" class="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2 xl:gap-4 min-w-0">
          <!-- Brand Logo: reserve space for the action buttons until the tablet breakpoint -->
          <div class="shrink-0 md:hidden">
            <app-brand-logo size="sm" [showTagline]="false" [showCloudBadge]="false" [variant]="themeService.isDark() ? 'light' : 'dark'" />
          </div>
          <div class="shrink-0 hidden md:block">
            <app-brand-logo size="md" [showCloudBadge]="false" [tagline]="i18n.pick('Đặt phòng & Nghỉ dưỡng', 'Bookings & stays')" [variant]="themeService.isDark() ? 'light' : 'dark'" />
          </div>

          <!-- Center Navigation Links (4 concise primary links for Cognitive Load <= 4) -->
          <nav [attr.aria-label]="i18n.pick('Điều hướng chính', 'Main navigation')" class="guest-nav hidden lg:flex flex-1 justify-center items-center gap-0.5 xl:gap-1 text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
            <a
              routerLink="/booking/explore"
              ariaCurrentWhenActive="page"
              routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
              class="px-2.5 xl:px-3 min-h-11 py-2 rounded-xl hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <app-guest-icon name="explore" [size]="17" />
              <span>{{ i18n.pick('Tìm phòng', 'Find a room') }}</span>
            </a>
            <a
              routerLink="/booking/destinations"
              ariaCurrentWhenActive="page"
              routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
              class="px-2.5 xl:px-3 min-h-11 py-2 rounded-xl hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <app-guest-icon name="map" [size]="17" />
              <span>{{ i18n.pick('Điểm đến', 'Destinations') }}</span>
            </a>
            <a
              routerLink="/booking/deals"
              ariaCurrentWhenActive="page"
              routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
              class="px-2.5 xl:px-3 min-h-11 py-2 rounded-xl hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <app-guest-icon name="offers" [size]="17" />
              <span>{{ i18n.pick('Ưu đãi', 'Deals') }}</span>
            </a>
            <a
              routerLink="/booking/lookup"
              ariaCurrentWhenActive="page"
              routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
              class="px-2.5 xl:px-3 min-h-11 py-2 rounded-xl hover:text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <app-guest-icon name="booking" [size]="17" />
              <span>{{ i18n.pick('Tra cứu đơn', 'My booking') }}</span>
            </a>
          </nav>

          @if (isBookingHome() || (isProfile() && isAuthenticated() && isCustomer())) {
            <a
              routerLink="/auth/partner-register"
              class="hidden lg:inline-flex min-h-11 items-center whitespace-nowrap text-xs font-semibold text-[var(--brand-primary)] hover:underline underline-offset-4"
            >{{ i18n.t('header.becomePartner') }}</a>
          }

          <!-- Right Action Buttons -->
          <div class="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 min-w-0">
            <app-saved-properties />
            @if (!floatingChat()) {
              <button
                #headerAiBtn
                type="button"
                (click)="aiChat.toggle(headerAiBtn)"
                [attr.aria-expanded]="aiChat.isOpen()"
                aria-haspopup="dialog"
                [attr.aria-label]="i18n.pick('Mở Trợ lý AI LuxeStay', 'Open LuxeStay AI assistant')"
                [title]="i18n.pick('Trợ lý AI LuxeStay', 'LuxeStay AI assistant')"
                data-testid="header-ai-concierge-btn"
                class="inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 px-2.5 xl:px-3.5 rounded-xl bg-[var(--surface-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap"
              >
                <app-ai-lantern class="size-7" />
                <span>
                  <span class="hidden xl:inline">{{ i18n.pick('Trợ lý AI', 'AI assistant') }}</span>
                  <span class="xl:hidden">AI</span>
                </span>
              </button>
            }
            <!-- Language Switcher (VI / EN); below sm it moves into the menu so 390px header stays unclipped -->
            <div class="hidden sm:inline-flex">
              <app-language-switcher variant="compact" />
            </div>

            <!-- Theme Toggle Button (Light / Dark Mode); below sm it moves into the menu -->
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              class="hidden sm:inline-flex items-center justify-center min-w-11 min-h-11 w-11 h-11 rounded-xl bg-[var(--surface-subtle)] hover:opacity-90 text-[var(--text-primary)] border border-[var(--border-subtle)] transition-all cursor-pointer"
              [attr.aria-label]="themeService.isDark() ? i18n.pick('Chuyển sang giao diện sáng', 'Switch to light mode') : i18n.pick('Chuyển sang giao diện tối', 'Switch to dark mode')"
              [title]="themeService.isDark() ? i18n.pick('Chuyển sang chế độ Sáng (Light Mode)', 'Switch to light mode') : i18n.pick('Chuyển sang chế độ Tối (Dark Mode)', 'Switch to dark mode')"
              data-testid="theme-toggle-btn"
            >
              @if (themeService.isDark()) {
                <svg class="w-4 h-4 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4"/>
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
                </svg>
              } @else {
                <svg class="w-4 h-4 text-[var(--text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
                </svg>
              }
            </button>

            <!-- Tra cứu Quick Button on Mobile & Tablet (< lg) -->
            <a
              routerLink="/booking/lookup"
              data-testid="header-lookup-shortcut"
              [attr.aria-label]="i18n.pick('Tra cứu đặt phòng', 'Find my booking')"
              [title]="i18n.pick('Tra cứu đặt phòng', 'Find my booking')"
              class="inline-flex lg:hidden items-center justify-center w-11 h-11 min-w-11 min-h-11 px-0 rounded-xl bg-[var(--surface-subtle)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold transition-all shrink-0"
            >
              <svg
                class="w-4 h-4 shrink-0 text-[var(--brand-primary)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                <path d="M8 8h8" />
                <path d="M8 12h8" />
                <path d="M8 16h5" />
              </svg>
              <span class="sr-only">{{ i18n.pick('Tra cứu', 'Find booking') }}</span>
            </a>

            <!-- Keep the guest portrait reachable even when the account name is collapsed. -->
            @if (isAuthenticated() && isCustomer()) {
              <a data-testid="guest-account-link" routerLink="/booking/profile"
                routerLinkActive="text-[var(--brand-primary)]" ariaCurrentWhenActive="page"
                [attr.aria-label]="accountLabel()" [title]="accountLabel()"
                class="member-link items-center justify-center rounded-xl text-xs font-bold whitespace-nowrap hover:text-[var(--brand-primary)]">
                <app-guest-avatar class="compact size-11 text-xs" [name]="guestName()" [url]="currentUser()?.avatarUrl" [tier]="tier()" />
                <span class="member-name truncate">{{ userFirstName() }}</span>
              </a>
            } @else {
            <a
              data-testid="guest-account-link"
              routerLinkActive="border-[var(--brand-primary)]"
              ariaCurrentWhenActive="page"
              [routerLink]="isAuthenticated() ? '/dashboard' : '/auth/login'"
              [queryParams]="isAuthenticated() ? {} : { portal: 'guest' }"
              [attr.aria-label]="accountLabel()"
              [title]="accountLabel()"
              class="hidden sm:inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-11 min-w-11 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer shadow-xs border whitespace-nowrap"
              [class]="isAuthenticated() ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]' : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-primary-fg)] border-transparent shadow-xs'"
            >
              @if (isAuthenticated()) {
                <svg class="w-4 h-4 shrink-0 text-[var(--brand-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <polyline points="16 11 18 13 22 9"/>
                </svg>
              } @else {
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
              }
              <span class="hidden sm:inline max-w-32 truncate">{{ accountLabel() }}</span>
            </a>
            }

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
                [attr.aria-label]="i18n.pick('Khám phá và danh mục', 'Explore and open menu')"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <line x1="4" x2="20" y1="6" y2="6"/>
                  <line x1="4" x2="20" y1="12" y2="12"/>
                  <line x1="4" x2="20" y1="18" y2="18"/>
                </svg>
                <span>Menu</span>
              </button>

              @if (menuOpen()) {
                <nav
                  id="guest-navigation"
                  [cdkTrapFocus]="menuOpen()"
                  [cdkTrapFocusAutoCapture]="menuOpen()"
                  [attr.aria-label]="i18n.pick('Khám phá và hỗ trợ', 'Explore and get support')"
                  class="absolute right-0 mt-3 w-72 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xl p-2.5 text-[var(--text-primary)] z-50 animate-fade-in"
                >
                  <div data-testid="mobile-nav-group-explore" class="space-y-0.5">
                    <div class="px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--text-muted)] mb-1">
                      {{ i18n.pick('Khám phá', 'Explore') }}
                    </div>
                    @for (link of exploreDiscoveryLinks; track link.path) {
                      <a
                        [routerLink]="link.path"
                        ariaCurrentWhenActive="page"
                        routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
                        (click)="menuOpen.set(false)"
                        class="flex items-center min-h-11 px-3 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--brand-primary)] transition-colors"
                      >
                        <app-guest-icon [name]="link.icon" [size]="20" />
                        {{ i18n.pick(link.label, link.labelEn) }}
                      </a>
                    }
                  </div>
                  <div data-testid="mobile-nav-group-account" class="border-t border-[var(--border-subtle)] mt-2 pt-2 space-y-0.5">
                    <div class="px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--text-muted)] mb-1">
                      {{ i18n.pick('Tài khoản', 'Account') }}
                    </div>
                    <a
                      data-testid="mobile-drawer-account-link"
                      routerLinkActive="bg-[var(--brand-primary-50)]"
                      ariaCurrentWhenActive="page"
                      [routerLink]="isAuthenticated() ? (isCustomer() ? '/booking/profile' : '/dashboard') : '/auth/login'"
                      [queryParams]="isAuthenticated() ? {} : { portal: 'guest' }"
                      (click)="menuOpen.set(false)"
                      class="flex items-center gap-2 min-h-11 px-3 rounded-xl text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                    >
                      @if (isAuthenticated() && isCustomer()) {
                        <app-guest-avatar class="compact size-11 text-xs" [name]="guestName()" [url]="currentUser()?.avatarUrl" [tier]="tier()" />
                      } @else {
                        <app-guest-icon name="profile" [size]="20" />
                      }
                      <span class="min-w-0 [overflow-wrap:anywhere]">
                        {{ isAuthenticated() ? accountLabel() : i18n.pick('Đăng nhập / đăng ký', 'Sign in / Register') }}
                        @if (isAuthenticated() && isCustomer()) {
                          <span class="block text-xs font-normal text-[var(--text-secondary)]">
                            {{ i18n.pick('Hồ sơ, ví điểm và hóa đơn', 'Profile, points & invoices') }}
                          </span>
                        }
                      </span>
                    </a>
                    <a
                      routerLink="/auth/partner-register"
                      (click)="menuOpen.set(false)"
                      class="flex items-center gap-2 min-h-11 px-3 rounded-xl text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                    >
                      <app-guest-icon name="hotel" [size]="20" />
                      <span>{{ i18n.t('header.becomePartner') }}</span>
                    </a>
                    <div class="sm:hidden flex items-center justify-between min-h-11 px-3 text-xs text-[var(--text-secondary)]">
                      <span>{{ i18n.pick('Ngôn ngữ (VI / EN)', 'Language (VI / EN)') }}</span>
                      <app-language-switcher variant="compact" />
                    </div>
                  </div>
                  <div data-testid="mobile-nav-group-support" class="border-t border-[var(--border-subtle)] mt-2 pt-2 space-y-0.5">
                    <div class="px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--text-muted)] mb-1">
                      {{ i18n.pick('Đặt phòng & hỗ trợ', 'Bookings & support') }}
                    </div>
                    @for (link of mobileSupportLinks(); track link.path) {
                      <a
                        [routerLink]="link.path"
                        ariaCurrentWhenActive="page"
                        routerLinkActive="bg-[var(--surface-subtle)] text-[var(--brand-primary)] font-bold"
                        (click)="menuOpen.set(false)"
                        class="flex items-center min-h-11 px-3 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--brand-primary)] transition-colors"
                      >
                        <app-guest-icon [name]="link.icon" [size]="20" />
                        {{ i18n.pick(link.label, link.labelEn) }}
                      </a>
                    }
                    <a
                      href="tel:19006868"
                      (click)="menuOpen.set(false)"
                      [attr.aria-label]="i18n.pick('Gọi hotline 24/7: 1900 6868', 'Call our 24/7 hotline at 1900 6868')"
                      class="flex items-center gap-2 min-h-11 px-3 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--brand-primary)] transition-colors"
                    >
                      <app-guest-icon name="phone" [size]="20" />
                      <span>Hotline 24/7: <strong class="text-[var(--text-primary)] font-bold num-tabular">1900 6868</strong></span>
                    </a>
                    <button
                      type="button"
                      (click)="themeService.toggleTheme(); menuOpen.set(false)"
                      data-testid="menu-theme-toggle-btn"
                      class="sm:hidden w-full flex items-center gap-2 min-h-11 px-3 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--brand-primary)] rounded-xl cursor-pointer"
                    >
                      <app-guest-icon [name]="themeService.isDark() ? 'day' : 'night'" [size]="20" />
                      <span>{{ themeService.isDark() ? i18n.pick('Giao diện sáng', 'Light mode') : i18n.pick('Giao diện tối', 'Dark mode') }}</span>
                    </button>
                  </div>
                </nav>
              }
            </div>
          </div>
        </div>
      </header>

      @if (mobileMenuOpen()) {
        <div
          data-testid="mobile-menu-backdrop"
          aria-hidden="true"
          (click)="mobileMenuOpen.set(false)"
          class="fixed inset-0 top-16 bg-[var(--surface-overlay)] z-30 md:hidden"
        ></div>
      }

      <!-- 3. NỘI DUNG TRANG CON -->
      <div id="booking-content" tabindex="-1" class="flex-1 pb-10 has-[[data-testid='mobile-sticky-quote-bar']]:pb-28 print:pb-0">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 has-[section]:pt-4">
          <app-system-banner-bar audience="guest" />
        </div>
        <router-outlet />
      </div>

      <!-- 4. FOOTER CHUYÊN NGHIỆP -->
      <footer class="bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-xs pt-8 sm:pt-12 pb-20 border-t border-[var(--border-subtle)] transition-colors duration-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-8 mb-6 md:mb-8">
          <div class="pb-2 md:pb-0">
            <div class="mb-3">
              <app-brand-logo size="md" [variant]="themeService.isDark() ? 'light' : 'dark'" [showTagline]="false" [showCloudBadge]="false" />
            </div>
            <p class="leading-relaxed text-[var(--text-secondary)]">
              {{ i18n.pick('Đặt phòng khách sạn, resort, homestay, villa và nhà nghỉ trên 34 tỉnh thành Việt Nam — linh hoạt theo giờ, qua đêm hoặc theo ngày.', 'Book hotels, resorts, homestays, villas and motels across Vietnam’s 34 provinces and cities. Choose an hourly, overnight or daily stay.') }}
            </p>
          </div>

          <details
            data-testid="footer-accordion-booking"
            class="group border-b md:border-b-0 border-[var(--border-subtle)] pb-1 md:pb-0"
            [attr.open]="isDesktopViewport() ? '' : null"
          >
            <summary class="min-h-11 md:min-h-0 flex items-center justify-between cursor-pointer md:cursor-default md:pointer-events-none list-none [&::-webkit-details-marker]:hidden text-[var(--text-primary)] font-bold uppercase tracking-wider md:mb-1.5 rounded-md">
              <span>{{ i18n.pick('Hình thức Đặt phòng', 'Ways to stay') }}</span>
              <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] transition-transform duration-200 group-open:rotate-180 md:hidden" aria-hidden="true"></i>
            </summary>
            <ul class="space-y-0 pb-2 md:pb-0">
              <li><a routerLink="/booking" [queryParams]="{ rentalType: 'Hourly' }" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Thuê phòng theo giờ linh hoạt', 'Flexible hourly stays') }}</a></li>
              <li><a routerLink="/booking" [queryParams]="{ rentalType: 'Overnight' }" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Đặt phòng qua đêm theo chính sách cơ sở', 'Overnight stays with property-specific hours') }}</a></li>
              <li><a routerLink="/booking" [queryParams]="{ rentalType: 'Daily' }" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Đặt khách sạn & resort theo ngày', 'Daily stays at hotels & resorts') }}</a></li>
              <li><a routerLink="/booking/brands" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Đặt theo chuỗi thương hiệu', 'Browse by hotel brand') }}</a></li>
            </ul>
          </details>

          <details
            data-testid="footer-accordion-destinations"
            class="group border-b md:border-b-0 border-[var(--border-subtle)] pb-1 md:pb-0"
            [attr.open]="isDesktopViewport() ? '' : null"
          >
            <summary class="min-h-11 md:min-h-0 flex items-center justify-between cursor-pointer md:cursor-default md:pointer-events-none list-none [&::-webkit-details-marker]:hidden text-[var(--text-primary)] font-bold uppercase tracking-wider md:mb-1.5 rounded-md">
              <span>{{ i18n.pick('Địa danh Du lịch Nổi bật', 'Popular landmarks') }}</span>
              <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] transition-transform duration-200 group-open:rotate-180 md:hidden" aria-hidden="true"></i>
            </summary>
            <ul class="space-y-0 pb-2 md:pb-0">
              <li><a routerLink="/booking/destinations/cho-dem-da-lat" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Gần Chợ đêm Đà Lạt & Hồ Xuân Hương', 'Near Đà Lạt Night Market & Xuân Hương Lake') }}</a></li>
              <li><a routerLink="/booking/destinations/bai-sau-vung-tau" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Gần Bãi Sau & Bãi Trước Vũng Tàu', 'Near Back Beach & Front Beach in Vũng Tàu') }}</a></li>
              <li><a routerLink="/booking/destinations/pho-di-bo-nguyen-hue" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Gần Phố đi bộ Nguyễn Huệ & Bùi Viện', 'Near Nguyễn Huệ Walking Street & Bùi Viện') }}</a></li>
              <li><a routerLink="/booking/destinations/cau-rong-da-nang" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Gần Cầu Rồng & Biển Mỹ Khê Đà Nẵng', 'Near Dragon Bridge & Mỹ Khê Beach in Đà Nẵng') }}</a></li>
            </ul>
          </details>

          <details
            data-testid="footer-accordion-support"
            class="group border-b md:border-b-0 border-[var(--border-subtle)] pb-1 md:pb-0"
            [attr.open]="isDesktopViewport() ? '' : null"
          >
            <summary class="min-h-11 md:min-h-0 flex items-center justify-between cursor-pointer md:cursor-default md:pointer-events-none list-none [&::-webkit-details-marker]:hidden text-[var(--text-primary)] font-bold uppercase tracking-wider md:mb-1.5 rounded-md">
              <span>{{ i18n.pick('Hỗ trợ Khách hàng', 'Guest support') }}</span>
              <i class="pi pi-chevron-down text-xs text-[var(--text-muted)] transition-transform duration-200 group-open:rotate-180 md:hidden" aria-hidden="true"></i>
            </summary>
            <ul class="space-y-0 pb-2 md:pb-0">
              <li><a routerLink="/booking/lookup" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Tra cứu mã giữ chỗ / Đặt phòng', 'Find a reservation or booking') }}</a></li>
              <li><a [routerLink]="['/booking/lookup']" fragment="guest-faq" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Câu hỏi thường gặp (VietQR & Hoàn hủy)', 'FAQs about VietQR, refunds & cancellations') }}</a></li>
              <li><a routerLink="/booking/profile" class="inline-flex items-center min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Tài khoản khách hàng', 'Guest account') }}</a></li>
              <li><a href="tel:19006868" [attr.aria-label]="i18n.pick('Gọi hotline 24/7: 1900 6868', 'Call our 24/7 hotline at 1900 6868')" class="inline-flex items-center gap-1.5 min-h-11 py-1 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md"><i class="pi pi-phone text-xs text-[var(--brand-primary)]" aria-hidden="true"></i><span>Hotline 24/7: <strong class="text-[var(--text-primary)] font-bold num-tabular">1900 6868</strong></span></a></li>
            </ul>
          </details>
        </div>

        <div data-testid="footer-bottom-bar" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 md:pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:flex-wrap justify-between items-start sm:items-center gap-3 text-[var(--text-secondary)]">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>{{ i18n.pick('© 2026 LuxeStay. Bảo lưu mọi quyền.', '© 2026 LuxeStay. All rights reserved.') }}</span>
            <a routerLink="/booking/deals" class="inline-flex items-center min-h-11 px-1 hover:text-[var(--brand-primary)] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Mã khuyến mãi từ cơ sở', 'Offers from properties') }}</a>
            <a routerLink="/auth/partner-register" class="inline-flex items-center min-h-11 px-1 hover:text-[var(--brand-primary)] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-md">{{ i18n.pick('Hợp tác khách sạn', 'List your property') }}</a>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <span>{{ i18n.pick('Xem phòng trống và giá theo lịch lưu trú bạn chọn', 'See available rooms and rates for your dates') }}</span>
            <span class="hidden sm:inline" aria-hidden="true">&bull;</span>
            <span class="font-semibold text-[var(--text-primary)] whitespace-nowrap">VN &bull; VND</span>
          </div>
        </div>
      </footer>

      <app-ai-concierge-chat #aiChat [showFloatingTrigger]="floatingChat() && !menuOpen()"
        [accountKey]="currentUser()?.id ?? null" [saveHistory]="saveChatHistory()"
        [showImages]="features?.images() ?? true" />
    </div>
  `,
})
export class GuestLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  readonly themeService = inject(ThemeService);
  readonly i18n = inject(I18nService);
  readonly isDesktopViewport = signal(true);
  @ViewChild('discoveryGroup') private discoveryGroup?: ElementRef<HTMLElement>;

  private readonly guestAccount = inject(GuestAccountService);
  readonly tier = this.guestAccount.currentTier;
  constructor() {
    this.authService.currentUser$.pipe(
      map(user => user && this.authService.isLoggedIn && ['Customer', 'Guest'].includes(user.globalRole) ? user.id : null),
      distinctUntilChanged(),
      switchMap(id => {
        this.guestAccount.resetBadge();
        return id ? merge(
          this.guestAccount.getMe().pipe(catchError(() => EMPTY)),
          this.guestAccount.getLoyaltyProfile().pipe(catchError(() => EMPTY)),
        ) : EMPTY;
      }),
      takeUntilDestroyed(),
    ).subscribe();

    const win = this.document?.defaultView;
    if (win && typeof win.matchMedia === 'function') {
      const mql = win.matchMedia('(min-width: 768px)');
      this.isDesktopViewport.set(mql.matches);
      const handleViewportChange = (event: MediaQueryListEvent) => {
        this.isDesktopViewport.set(event.matches);
      };
      mql.addEventListener?.('change', handleViewportChange);
      this.destroyRef.onDestroy(() => mql.removeEventListener?.('change', handleViewportChange));

      // At the lg breakpoint the drawer is hidden. Release its focus trap and the chat trigger.
      const wideNav = win.matchMedia('(min-width: 1024px)');
      const dismissDrawer = (event: MediaQueryListEvent) => {
        if (event.matches) this.menuOpen.set(false);
      };
      wideNav.addEventListener?.('change', dismissDrawer);
      this.destroyRef.onDestroy(() => wideNav.removeEventListener?.('change', dismissDrawer));
    }

    const rootEl = this.document?.documentElement;
    const bodyEl = this.document?.body;
    const prevRootShell = rootEl?.getAttribute('data-shell') ?? null;
    const prevBodyShell = bodyEl?.getAttribute('data-shell') ?? null;

    rootEl?.setAttribute('data-shell', 'marketplace');
    bodyEl?.setAttribute('data-shell', 'marketplace');

    this.destroyRef.onDestroy(() => {
      if (rootEl) {
        if (prevRootShell !== null) {
          rootEl.setAttribute('data-shell', prevRootShell);
        } else if (rootEl.getAttribute('data-shell') === 'marketplace') {
          rootEl.removeAttribute('data-shell');
        }
      }
      if (bodyEl) {
        if (prevBodyShell !== null) {
          bodyEl.setAttribute('data-shell', prevBodyShell);
        } else if (bodyEl.getAttribute('data-shell') === 'marketplace') {
          bodyEl.removeAttribute('data-shell');
        }
      }
    });
  }

  @HostListener('document:pointerdown', ['$event'])
  @HostListener('document:focusin', ['$event'])
  dismissOutsideMenu(event: Event): void {
    if (!this.discoveryGroup?.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  readonly menuOpen = signal(false);
  readonly isBookingHome = isActive('/booking', inject(Router), {
    paths: 'exact', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored',
  });
  readonly mobileMenuOpen = this.menuOpen;
  readonly exploreDiscoveryLinks = [
    { icon: 'explore' as const, path: '/booking/explore', label: 'Tìm phòng & bản đồ', labelEn: 'Search rooms & map' },
    { icon: 'map' as const, path: '/booking/destinations', label: 'Khám phá địa danh', labelEn: 'Explore landmarks' },
    { icon: 'hotel' as const, path: '/booking/brands', label: 'Chuỗi thương hiệu', labelEn: 'Hotel brands' },
    { icon: 'offers' as const, path: '/booking/deals', label: 'Mã khuyến mãi', labelEn: 'Promo codes' },
  ];
  readonly exploreSupportLinks = [
    { icon: 'booking' as const, path: '/booking/lookup', label: 'Tra cứu đặt phòng', labelEn: 'Find my booking' },
    { icon: 'wallet' as const, path: '/booking/profile', label: 'Hồ sơ, ví điểm và hóa đơn', labelEn: 'Profile, points & invoices' },
  ];
  readonly exploreLinks = [...this.exploreDiscoveryLinks, ...this.exploreSupportLinks];
  readonly currentUser = toSignal(this.authService.currentUser$, { initialValue: this.authService.currentUser });
  readonly features = inject(ExperienceFlagsService, { optional: true });
  private readonly isExplore = isActive('/booking/explore', inject(Router), {
    paths: 'exact', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored',
  });
  readonly isProfile = isActive('/booking/profile', inject(Router), {
    paths: 'exact', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored',
  });
  // Keep the assistant clear of account actions and the mobile map.
  readonly floatingChat = computed(() =>
    (this.features?.chat() ?? true) && !this.isProfile() && (this.isDesktopViewport() || !this.isExplore())
  );
  readonly saveChatHistory = computed(() => {
    const user = this.currentUser();
    return !!user?.id && this.isAuthenticated() && user.globalRole === 'Customer'
      && !!this.features?.history();
  });
  readonly isAuthenticated = computed(() => !!this.currentUser() && this.authService.isLoggedIn);

  closeMenu(toggle: HTMLButtonElement): void {
    this.menuOpen.set(false);
    toggle.focus();
  }
  readonly isCustomer = computed<boolean>(() => {
    const role = this.currentUser()?.globalRole;
    return role === 'Customer' || role === 'Guest';
  });
  readonly mobileSupportLinks = computed(() =>
    this.isAuthenticated() && this.isCustomer()
      ? this.exploreSupportLinks.filter(link => link.path !== '/booking/profile')
      : this.exploreSupportLinks
  );
  readonly guestName = computed(() => guestDisplayName(this.currentUser()?.fullName));
  readonly userFirstName = computed(() => {
    const parts = this.guestName().replace(/\([^)]*\)/g, '').trim().split(/\s+/);
    return parts.reverse().find(part => /\p{L}/u.test(part)) || this.i18n.pick('Khách', 'Guest');
  });
  /** Accessible name for the account button, which is icon-only on narrow screens. */
  readonly accountLabel = computed<string>(() => {
    if (!this.isAuthenticated()) return this.i18n.pick('Đăng nhập', 'Sign in');
    if (!this.isCustomer()) return this.i18n.pick('Cổng quản lý', 'Management portal');
    const label = this.guestName()
      ? this.i18n.pick(`Tài khoản của ${this.userFirstName()}`, `${this.userFirstName()}’s account`)
      : this.i18n.pick('Tài khoản của tôi', 'My account');
    const tier = this.tier();
    return tier ? `${label} · VIP ${guestTierLabel(tier, this.i18n)}` : label;
  });
}
