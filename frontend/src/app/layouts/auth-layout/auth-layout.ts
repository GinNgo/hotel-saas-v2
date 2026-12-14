import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet, NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import { ThemeService } from '../../core/services/theme.service';
import { BrandLogoComponent } from '../../shared/components/brand-logo/brand-logo.component';
import { LanguageSwitcherComponent } from '../../shared/components/language-switcher/language-switcher.component';

/**
 * Layout cho các trang xác thực (Đăng nhập, Đăng ký).
 * Định hướng Visual:
 * - Hỗ trợ cả 2 chế độ Sáng / Tối tự động theo ThemeService.
 * - Card xác thực nổi bật, bo cong mềm mại và typography rõ nét.
 *
 * Hỗ trợ chế độ `wide` (max-w-4xl) cho các trang cần nhiều không gian hơn (ví dụ: partner-register).
 * Tự động phát hiện qua URL path.
 */
@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, BrandLogoComponent, LanguageSwitcherComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .skip-link {
      position: absolute;
      top: 0;
      left: 1rem;
      z-index: var(--z-toast, 100);
      padding: 0.75rem 1rem;
      border-radius: 0.75rem;
      background: var(--surface-card);
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
      font-weight: 600;
      transform: translateY(-120%);
      transition: transform var(--duration-fast, 150ms) ease;
    }
    .skip-link:focus {
      transform: translateY(0.5rem);
    }
  `],
  template: `
    <div
      [attr.data-shell]="isAdminPortal() ? 'pms-ops' : 'marketplace'"
      class="min-h-screen flex flex-col justify-center items-center bg-[var(--surface-canvas)] text-[var(--text-primary)] px-4 py-4 sm:px-6 sm:py-6 transition-colors duration-200 relative"
    >
      <a href="#auth-main-content" class="skip-link">Đến nội dung chính</a>

      <!-- Top Left Back-to-storefront Link -->
      <div class="absolute top-4 left-4 z-20">
        <a
          routerLink="/booking"
          data-testid="auth-back-home"
          class="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] shadow-xs transition-colors"
        >
          <i class="pi pi-arrow-left text-xs" aria-hidden="true"></i>
          <span>Về trang chủ</span>
        </a>
      </div>

      <!-- Top Right Floating Language & Theme Controls -->
      <div class="absolute top-4 right-4 z-20 flex items-center gap-2">
        <app-language-switcher variant="compact" />
        <button
          type="button"
          (click)="themeService.toggleTheme()"
          class="inline-flex items-center justify-center min-w-11 min-h-11 w-11 h-11 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs transition-all cursor-pointer"
          [attr.aria-label]="themeService.isDark() ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'"
          [title]="themeService.isDark() ? 'Chuyển sang chế độ Sáng (Light Mode)' : 'Chuyển sang chế độ Tối (Dark Mode)'"
          data-testid="auth-theme-toggle-btn"
        >
          <i [class]="themeService.isDark() ? 'pi pi-sun text-[var(--status-warning-fg)] text-sm' : 'pi pi-moon text-[var(--text-primary)] text-sm'" aria-hidden="true"></i>
        </button>
      </div>
      <div class="w-full pt-14 sm:pt-0" [class.max-w-md]="!wide()" [class.max-w-4xl]="wide()">
        <!-- Logo & Brand Header -->
        <header class="text-center mb-4 flex flex-col items-center" data-testid="auth-brand">
          <app-brand-logo
            size="lg"
            [showTagline]="false"
            [showCloudBadge]="isAdminPortal()"
            [variant]="themeService.isDark() ? 'light' : 'dark'"
          />
          <p class="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 font-medium text-balance">
            {{ isAdminPortal() ? 'Hệ thống quản trị vận hành khách sạn & chuỗi lưu trú' : 'Đặt phòng khách sạn, nhà nghỉ & homestay trên LuxeStay' }}
          </p>
        </header>

        <!-- Auth Card Container -->
        <main
          id="auth-main-content"
          tabindex="-1"
          class="bg-[var(--surface-card)] rounded-3xl shadow-[var(--shadow-luxury)] border border-[var(--border-subtle)] focus:outline-none"
          [class.p-5]="!wide()"
          [class.sm:p-6]="!wide()"
          [class.p-6]="wide()"
          [class.sm:p-8]="wide()"
        >
          <router-outlet></router-outlet>
        </main>

        <!-- Footer -->
        <footer class="text-center text-xs text-[var(--text-muted)] mt-4 space-y-1">
          @if (isAdminPortal()) {
            <p class="text-balance">&copy; 2026 LuxeStay Cloud. Bảo lưu mọi quyền.</p>
          } @else {
            <p class="text-balance">&copy; 2026 LuxeStay. Bảo lưu mọi quyền.</p>
          }
          <p class="text-xs text-[var(--text-muted)] text-balance">Bảo mật tài khoản &bull; Thanh toán an toàn &bull; Hỗ trợ 24/7</p>
        </footer>
      </div>
    </div>
  `
})
export class AuthLayoutComponent {
  readonly themeService = inject(ThemeService);
  readonly wide = signal(false);
  readonly isAdminPortal = signal(false);

  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    const rootEl = this.document?.documentElement;
    const bodyEl = this.document?.body;
    const prevRootShell = rootEl?.getAttribute('data-shell') ?? null;
    const prevBodyShell = bodyEl?.getAttribute('data-shell') ?? null;
    let appliedShell: 'pms-ops' | 'marketplace' = 'marketplace';

    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((e) => {
      this.syncPortalFromUrl(e.urlAfterRedirects || e.url);
    });

    this.syncPortalFromUrl(this.router.url);

    effect(() => {
      const shell: 'pms-ops' | 'marketplace' = this.isAdminPortal() ? 'pms-ops' : 'marketplace';
      appliedShell = shell;
      rootEl?.setAttribute('data-shell', shell);
      bodyEl?.setAttribute('data-shell', shell);
    });

    this.destroyRef.onDestroy(() => {
      if (rootEl) {
        if (prevRootShell !== null) {
          rootEl.setAttribute('data-shell', prevRootShell);
        } else if (rootEl.getAttribute('data-shell') === appliedShell) {
          rootEl.removeAttribute('data-shell');
        }
      }
      if (bodyEl) {
        if (prevBodyShell !== null) {
          bodyEl.setAttribute('data-shell', prevBodyShell);
        } else if (bodyEl.getAttribute('data-shell') === appliedShell) {
          bodyEl.removeAttribute('data-shell');
        }
      }
    });
  }

  private syncPortalFromUrl(rawUrl: string): void {
    const normalized = rawUrl || '/';
    const cleanPath = normalized.split(/[?#]/)[0] || '/';
    const isPartnerRegister = cleanPath.includes('/partner-register');
    this.wide.set(isPartnerRegister);

    let portalParam = '';
    let returnUrlParam = '';
    try {
      const tree = this.router.parseUrl(normalized);
      portalParam = String(tree.queryParams['portal'] ?? '').trim().toLowerCase();
      returnUrlParam = String(tree.queryParams['returnUrl'] ?? '').trim();
    } catch {
      // Fallback safely when testing unparsed route stubs
    }

    if (isPartnerRegister) {
      this.isAdminPortal.set(true);
    } else if (returnUrlParam.startsWith('/booking')) {
      this.isAdminPortal.set(false);
    } else {
      this.isAdminPortal.set(portalParam === 'admin');
    }
  }
}

