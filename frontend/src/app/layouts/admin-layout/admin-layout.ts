import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { I18nService, TranslatePipe } from '../../core/i18n';
import { ContextSelectorDialogComponent } from '../../features/auth/context-selector/context-selector.dialog';
import { NotificationBellComponent } from '../../shared/components/notification-bell/notification-bell.component';
import { BreadcrumbComponent } from '../../shared/components/breadcrumb/breadcrumb.component';
import { SystemBannerBarComponent } from '../../shared/components/system-banner-bar/system-banner-bar.component';
import { LanguageSwitcherComponent } from '../../shared/components/language-switcher/language-switcher.component';
import { BrandLogoComponent } from '../../shared/components/brand-logo/brand-logo.component';
import { NotificationItem } from '../../shared/components/notification-bell/notification-bell.model';
import { UserMembershipDto } from '../../core/models/auth.model';

/**
 * Admin Layout chung cho hệ thống quản trị Hotel SaaS.
 * Hỗ trợ 2 Shell tách biệt: `pms-ops` (Vận hành cơ sở/chuỗi) & `governance` (Quản trị nền tảng SuperAdmin).
 */
@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    A11yModule,
    ContextSelectorDialogComponent,
    NotificationBellComponent,
    BreadcrumbComponent,
    SystemBannerBarComponent,
    LanguageSwitcherComponent,
    BrandLogoComponent,
    TranslatePipe
  ],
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
      [attr.data-shell]="isSuperAdmin() ? 'governance' : 'pms-ops'"
      class="flex h-screen w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--text-primary)]"
    >
      <a href="#admin-main-content" class="skip-link">{{ 'nav.skipToContent' | t }}</a>

      <!-- Mobile Sidebar Backdrop -->
      @if (isMobileSidebarOpen()) {
        <div
          class="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden transition-opacity"
          (click)="closeMobileSidebar()"
        ></div>
      }

      <!-- Sidebar -->
      <aside
        id="admin-sidebar-nav"
        [attr.role]="isMobileSidebarOpen() ? 'dialog' : null"
        [attr.aria-modal]="isMobileSidebarOpen() ? 'true' : null"
        [attr.aria-label]="isMobileSidebarOpen() ? 'Thanh điều hướng quản trị' : null"
        [cdkTrapFocus]="isMobileSidebarOpen()"
        [cdkTrapFocusAutoCapture]="isMobileSidebarOpen()"
        (keydown.escape)="closeMobileSidebar()"
        class="fixed lg:static inset-y-0 left-0 z-[45] lg:z-auto flex flex-col w-64 bg-[var(--surface-card)] border-r border-[var(--border-subtle)] transition-transform duration-200 ease-out shadow-xs"
        [class.translate-x-0]="isMobileSidebarOpen()"
        [class.-translate-x-full]="!isMobileSidebarOpen()"
        [class.lg:translate-x-0]="true"
      >
        <!-- Logo Header -->
        <div class="flex items-center gap-3 px-4 lg:px-6 h-16 border-b border-[var(--border-subtle)] bg-[var(--brand-surface)]">
          <app-brand-logo
            size="md"
            [variant]="themeService.isDark() ? 'light' : 'dark'"
            [showWordmark]="false"
            [showTagline]="false"
            [linkTarget]="isSuperAdmin() ? '/platform/tenants' : '/dashboard'"
          />
          <div class="min-w-0">
            <span class="text-base font-bold text-[var(--text-primary)] tracking-tight">LuxeStay Cloud</span>
            <span
              class="block text-xs font-medium"
              [class]="isSuperAdmin() ? 'text-indigo-600 dark:text-indigo-400' : 'text-emerald-700 dark:text-emerald-400'"
            >
              {{ (isSuperAdmin() ? 'nav.platformGovernance' : 'header.managementPortal') | t }}
            </span>
          </div>
          <button
            type="button"
            (click)="closeMobileSidebar()"
            [attr.aria-label]="'nav.closeMenu' | t"
            class="lg:hidden ml-auto inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <i class="pi pi-times text-sm" aria-hidden="true"></i>
          </button>
        </div>

        <!-- Navigation Menu -->
        <nav [attr.aria-label]="'nav.adminMenuLabel' | t" class="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
          @if (!isSuperAdmin()) {
            <!-- Nhóm 1: Vận hành hằng ngày (Tenant PMS) -->
            <div class="space-y-1">
              <div class="px-3 pb-1.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">{{ 'nav.groupDailyOps' | t }}</div>

              <a
                routerLink="/dashboard"
                routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                [routerLinkActiveOptions]="{ exact: true }"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-home text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                <span>{{ 'nav.dashboard' | t }}</span>
              </a>

              @if (hasReservationsPermission()) {
                <a
                  routerLink="/reservations"
                  routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                  (click)="onNavItemClick()"
                  class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                >
                  <i class="pi pi-calendar text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                  <span>{{ 'nav.reservations' | t }}</span>
                </a>
              }

              @if (hasRoomsPermission()) {
                <a
                  routerLink="/rooms"
                  routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                  (click)="onNavItemClick()"
                  class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                >
                  <i class="pi pi-th-large text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                  <span>{{ 'nav.rooms' | t }}</span>
                </a>
              }

              @if (hasHousekeepingPermission()) {
                <a
                  routerLink="/housekeeping"
                  routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                  (click)="onNavItemClick()"
                  class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                >
                  <i class="pi pi-sparkles text-base text-amber-600 dark:text-amber-400" aria-hidden="true"></i>
                  <span>{{ 'nav.housekeeping' | t }}</span>
                </a>
              }

              @if (hasPaymentsPermission()) {
                <a
                  routerLink="/payments"
                  routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                  (click)="onNavItemClick()"
                  class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                >
                  <i class="pi pi-wallet text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                  <span>{{ 'nav.payments' | t }}</span>
                </a>
              }
            </div>

            <!-- Nhóm 2: Thiết lập cơ sở -->
            @if (hasPropertiesPermission() || hasRoomTypesPermission()) {
              <div class="space-y-1 mt-3 pt-3 border-t border-[var(--border-subtle)]">
                <div class="px-3 pb-1.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">{{ 'nav.groupPropertySetup' | t }}</div>

                @if (hasPropertiesPermission()) {
                  <a
                    routerLink="/properties"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-building text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.properties' | t }}</span>
                    <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">{{ chainLabel() }}</span>
                  </a>
                }

                @if (hasRoomTypesPermission()) {
                  <a
                    routerLink="/room-types"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-tags text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.roomTypes' | t }}</span>
                  </a>
                }

                @if (hasRoomTypesPermission()) {
                  <a
                    routerLink="/rates"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-dollar text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.rates' | t }}</span>
                  </a>
                }

                @if (hasPropertiesPermission()) {
                  <a
                    routerLink="/policies"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-sliders-h text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.policies' | t }}</span>
                  </a>
                }
              </div>
            }

            <!-- Nhóm 3: Kinh doanh & Khách hàng -->
            @if (hasGuestsPermission() || hasPromotionsPermission() || hasReviewsPermission() || hasReportsPermission()) {
              <div class="space-y-1 mt-3 pt-3 border-t border-[var(--border-subtle)]">
                <div class="px-3 pb-1.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">{{ 'nav.groupSalesGuests' | t }}</div>

                @if (hasGuestsPermission()) {
                  <a
                    routerLink="/guests"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-id-card text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.guests' | t }}</span>
                  </a>
                }

                @if (hasPromotionsPermission()) {
                  <a
                    routerLink="/promotions"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-ticket text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.promotions' | t }}</span>
                  </a>
                }

                @if (hasReviewsPermission()) {
                  <a
                    routerLink="/reviews"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-star text-base text-amber-500" aria-hidden="true"></i>
                    <span>{{ 'nav.reviews' | t }}</span>
                  </a>
                }

                @if (hasReportsPermission()) {
                  <a
                    routerLink="/reports"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-chart-bar text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.reports' | t }}</span>
                  </a>
                }
              </div>
            }

            <!-- Nhóm 4: Quản trị & Bảo mật -->
            @if (hasStaffPermission() || hasRolesPermission() || hasSubscriptionsPermission() || hasAuditLogsPermission()) {
              <div class="space-y-1 mt-3 pt-3 border-t border-[var(--border-subtle)]">
                <div class="px-3 pb-1.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">{{ 'nav.groupAdminSecurity' | t }}</div>

                @if (hasStaffPermission()) {
                  <a
                    routerLink="/staff"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-users text-base text-indigo-700 dark:text-indigo-400" aria-hidden="true"></i>
                    <span>{{ 'nav.staff' | t }}</span>
                    <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800">RBAC</span>
                  </a>
                } @else if (hasRolesPermission()) {
                  <a
                    routerLink="/roles"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    ariaCurrentWhenActive="page"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-users text-base text-indigo-700 dark:text-indigo-400" aria-hidden="true"></i>
                    <span>{{ 'nav.roles' | t }}</span>
                  </a>
                }

                @if (hasSubscriptionsPermission()) {
                  <a
                    routerLink="/subscriptions"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-box text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.subscriptions' | t }}</span>
                  </a>
                  <a
                    routerLink="/support-grants"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-key text-base text-indigo-700 dark:text-indigo-400" aria-hidden="true"></i>
                    <span>{{ 'nav.supportGrants' | t }}</span>
                  </a>
                }

                @if (hasAuditLogsPermission()) {
                  <a
                    routerLink="/audit-logs"
                    routerLinkActive="bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold border-l-4 border-emerald-600 shadow-2xs"
                    (click)="onNavItemClick()"
                    class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                  >
                    <i class="pi pi-history text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true"></i>
                    <span>{{ 'nav.auditLogs' | t }}</span>
                    <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800">Audit</span>
                  </a>
                }
              </div>
            }
          }

          @if (isSuperAdmin()) {
            <!-- Platform Administrator Management Group -->
            <div class="space-y-1">
              <div class="px-3 pb-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center justify-between">
                <span>{{ 'nav.groupPlatformAdmin' | t }}</span>
                <i class="pi pi-shield text-xs text-indigo-400" aria-hidden="true"></i>
              </div>

              <a
                routerLink="/dashboard"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                [routerLinkActiveOptions]="{ exact: true }"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-chart-line text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.platformDashboard' | t }}</span>
                <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800">SaaS</span>
              </a>

              <a
                routerLink="/platform-tenants"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-building text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.platformTenants' | t }}</span>
                <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800">Tenant</span>
              </a>

              <a
                routerLink="/platform-users"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-users text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.platformUsers' | t }}</span>
                <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800">IAM</span>
              </a>

              <a
                routerLink="/plans"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-sliders-v text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.adminPlans' | t }}</span>
                <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800">Admin</span>
              </a>

              <a
                routerLink="/contracts"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-file-edit text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.adminContracts' | t }}</span>
                <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800">Admin</span>
              </a>

              <a
                routerLink="/admin-banners"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-megaphone text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.adminBanners' | t }}</span>
                <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800">CMS</span>
              </a>

              <a
                routerLink="/audit-logs"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-history text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.platformAuditLogs' | t }}</span>
                <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">Audit</span>
              </a>
              <a
                routerLink="/ops-readiness"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                (click)="onNavItemClick()"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-server text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.opsReadiness' | t }}</span>
                <span class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">SRE</span>
              </a>

              <a
                routerLink="/platform-monitoring"
                routerLinkActive="bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold border-l-4 border-indigo-600 shadow-2xs"
                (click)="onNavItemClick()"
                data-testid="sidebar-platform-monitoring-link"
                [attr.aria-label]="'nav.platformMonitoring' | t"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
              >
                <i class="pi pi-sitemap text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span>{{ 'nav.platformMonitoring' | t }}</span>
                <span aria-hidden="true" class="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">4-Tier</span>
              </a>

              <a
                href="/grafana/"
                target="_blank"
                rel="noopener noreferrer"
                (click)="onNavItemClick()"
                data-testid="sidebar-grafana-shortcut"
                class="flex items-center gap-3 px-3.5 min-h-11 py-2.5 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-all"
                [title]="'nav.grafanaTooltip' | t"
              >
                <i class="pi pi-chart-bar text-base text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
                <span class="truncate">{{ 'nav.grafanaShortcut' | t }}</span>
                <i class="pi pi-external-link ml-auto text-xs text-[var(--text-muted)] shrink-0" aria-hidden="true"></i>
              </a>
            </div>
          }

          <!-- Quick Navigation to Public Guest Portal -->
          <div class="space-y-1 pt-2 border-t border-[var(--border-subtle)]">
            <div class="px-3 pb-1 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
              {{ 'nav.groupPublicPortal' | t }}
            </div>
            <a
              routerLink="/booking"
              (click)="onNavItemClick()"
              class="flex items-center justify-between px-3.5 min-h-11 py-2 rounded-lg text-xs text-[var(--text-secondary)] hover:text-emerald-700 hover:bg-emerald-50/70 dark:hover:bg-emerald-500/10 transition-all"
            >
              <div class="flex items-center gap-2.5 truncate">
                <i class="pi pi-globe text-sm text-emerald-600 dark:text-emerald-400" aria-hidden="true"></i>
                <span class="truncate font-medium">{{ 'nav.guestBookingPortal' | t }}</span>
              </div>
              <i class="pi pi-external-link text-xs text-[var(--text-muted)]" aria-hidden="true"></i>
            </a>
          </div>
        </nav>

        <!-- Sidebar Footer -->
        <div class="p-4 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50">
          <div class="text-xs text-[var(--text-muted)] font-medium flex items-center justify-between">
            <span>{{ 'nav.versionLabel' | t: { version: 'v2.0' } }}</span>
            <span class="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none"></span> {{ 'nav.systemOnline' | t }}
            </span>
          </div>
        </div>
      </aside>

      <!-- Main Content Area -->
      <div class="flex flex-col flex-1 min-w-0 overflow-hidden">
        <!-- Topbar Header -->
        <header class="flex items-center justify-between gap-1.5 sm:gap-3 h-16 px-2 sm:px-4 lg:px-6 bg-[var(--surface-card)] border-b border-[var(--border-subtle)] z-30 shadow-2xs">
          <!-- Left: Toggle & Active Branch Context -->
          <div class="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 overflow-hidden">
            <button
              #mobileMenuToggle
              type="button"
              (click)="toggleMobileSidebar()"
              [attr.aria-expanded]="isMobileSidebarOpen()"
              aria-controls="admin-sidebar-nav"
              class="lg:hidden inline-flex items-center justify-center min-h-11 min-w-11 p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition-colors shrink-0 cursor-pointer"
              [attr.aria-label]="'nav.openMenu' | t"
            >
              <i class="pi pi-bars text-base sm:text-lg" aria-hidden="true"></i>
            </button>

            @if (isSuperAdmin()) {
              <div class="flex items-center gap-2 min-h-11 px-2.5 sm:px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200 min-w-0 overflow-hidden">
                <div class="flex items-center justify-center px-2 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold shrink-0">
                  {{ 'header.platformBadge' | t }}
                </div>
                <div class="hidden sm:block text-xs font-semibold truncate">
                  {{ 'header.platformTitle' | t }}
                </div>
              </div>
            } @else {
              <!-- Context Switcher Pill (Bấm để chọn/đổi chi nhánh hoặc quản lý chuỗi) -->
              <button
                type="button"
                data-testid="admin-branch-switcher-btn"
                (click)="openBranchSwitcher()"
                class="group flex items-center gap-1.5 sm:gap-2.5 min-h-11 max-[360px]:min-w-11 max-[360px]:justify-center max-[360px]:px-1 px-2 sm:px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/80 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 hover:border-emerald-300 transition-all duration-200 cursor-pointer shadow-2xs text-left max-w-full sm:max-w-[320px] lg:max-w-none min-w-0 overflow-hidden"
                [title]="'header.switchBranchAria' | t"
              >
                <div aria-hidden="true" class="flex items-center justify-center min-w-[26px] max-w-full max-[360px]:max-w-8 px-1.5 gap-1 h-6 sm:h-7 rounded-lg bg-emerald-700 text-white text-xs font-bold sm:shrink-0 whitespace-nowrap shadow-xs">
                  @if (authService.activePropertyCode(); as code) {
                    <span class="truncate">{{ code }}</span>
                  } @else {
                    <i class="pi pi-building shrink-0" aria-hidden="true"></i>
                    <span class="sm:hidden max-[360px]:hidden min-w-0 truncate">{{ authService.activePropertyId() ? (switchLabel()) : chainLabel() }}</span>
                  }
                </div>
                <div class="hidden sm:block min-w-0 pr-1 truncate">
                  <div class="flex items-center gap-1.5 truncate">
                    @if (tenantBrandName) {
                      <span class="text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-500/20 px-1.5 rounded max-w-[45%] truncate">
                        {{ tenantBrandName }}
                      </span>
                    }
                    <span class="text-xs font-semibold text-[var(--text-primary)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 truncate">
                      {{ scopeLabel() }}
                    </span>
                  </div>
                  <div class="text-xs text-[var(--text-muted)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 truncate">
                    {{ 'header.switchBranchHint' | t }}
                  </div>
                </div>
                <i class="pi pi-chevron-down max-[360px]:hidden text-xs text-[var(--text-muted)] group-hover:text-emerald-600 ml-0.5 sm:ml-1 shrink-0" aria-hidden="true"></i>
                <span class="sr-only">
                  <span class="sm:hidden">{{ scopeLabel() }}</span>
                  — {{ 'header.switchBranchAria' | t }}
                </span>
              </button>
            }
          </div>

          <!-- Right: Language, Theme, Notifications, User Avatar & Logout -->
          @if (currentUser(); as user) {
            <div class="flex items-center gap-1 sm:gap-2.5 shrink-0">
              <!-- Language Switcher (VI / EN) -->
              <app-language-switcher variant="compact" />

              <!-- Theme Toggle Button (Light / Dark Mode) -->
              <button
                type="button"
                (click)="themeService.toggleTheme()"
                class="inline-flex items-center justify-center min-h-11 min-w-11 w-11 h-11 rounded-xl bg-[var(--surface-subtle)] hover:opacity-90 text-[var(--text-primary)] border border-[var(--border-subtle)] transition-all cursor-pointer"
                [attr.aria-label]="(themeService.isDark() ? 'header.switchToLight' : 'header.switchToDark') | t"
                [title]="(themeService.isDark() ? 'header.switchToLightTitle' : 'header.switchToDarkTitle') | t"
                data-testid="admin-theme-toggle-btn"
              >
                <i [class]="themeService.isDark() ? 'pi pi-sun text-amber-400 text-sm' : 'pi pi-moon text-[var(--text-primary)] text-sm'" aria-hidden="true"></i>
              </button>

              <!-- Trung tâm thông báo (Notification Bell T01-A) -->
              <app-notification-bell
                [notifications]="notificationService.notifications()"
                [activeTenantId]="user.tenantId || activeTenantId"
                [activePropertyId]="authService.activePropertyId()"
                [loading]="notificationService.loading()"
                [errorMessage]="notificationService.errorMessage()"
                [canMarkAsRead]="notificationService.canMarkAsRead()"
                (notificationSelect)="onNotificationSelect($event)"
                (markAsReadRequest)="notificationService.markAsRead($event)"
                (markAllAsReadRequest)="notificationService.markAllAsRead()"
              />

              <div class="h-4 sm:h-5 w-px bg-[var(--border-subtle)] hidden sm:block" aria-hidden="true"></div>

              <!-- User Info Pill (hidden on < sm mobile topbar to keep 375px controls uncrowded) -->
              <div class="hidden sm:flex items-center gap-1.5 sm:gap-2 pl-1 sm:pl-2 py-1">
                <div class="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 font-bold text-xs border border-emerald-300 dark:border-emerald-500/30 shrink-0">
                  {{ user.fullName.charAt(0).toUpperCase() }}
                </div>
                <div class="hidden md:block text-right">
                  <div class="text-xs font-semibold text-[var(--text-primary)] leading-tight">{{ user.fullName }}</div>
                  <div class="text-xs text-[var(--text-muted)] leading-tight">
                    {{ roleLabel() || ('header.staffRoleFallback' | t) }}
                  </div>
                </div>
              </div>

              <div class="h-4 sm:h-5 w-px bg-[var(--border-subtle)] hidden sm:block" aria-hidden="true"></div>

              <!-- Logout Button -->
              <button
                type="button"
                (click)="logout()"
                class="inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 px-2 sm:px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-xl transition-colors border border-rose-200/80 dark:border-rose-500/30 cursor-pointer"
                [title]="'header.logoutAria' | t"
                [attr.aria-label]="'header.logoutAria' | t"
              >
                <i class="pi pi-sign-out" aria-hidden="true"></i>
                <span class="hidden sm:inline">{{ 'header.logout' | t }}</span>
              </button>
            </div>
          }
        </header>

        <!-- Main Page View Container -->
        <main id="admin-main-content" tabindex="-1" class="flex-1 overflow-y-auto px-4 pt-2 pb-4 sm:p-6 lg:p-8 bg-[var(--surface-canvas)] focus:outline-none">
          <app-system-banner-bar />
          <div class="flex items-center gap-2 mb-2 sm:block sm:mb-6">
            <app-breadcrumb class="block shrink-0 sm:shrink" [compactOnMobile]="true" />
            @if (authService.activePropertyId() && authService.activePropertyName()) {
              <p data-testid="mobile-active-branch" class="sm:hidden flex min-w-0 items-start gap-1.5 text-xs font-semibold text-[var(--text-secondary)] [overflow-wrap:anywhere]">
                <i class="pi pi-building mt-0.5 shrink-0" aria-hidden="true"></i>
                <span>{{ scopeLabel() }}</span>
              </p>
            }
          </div>
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>

    <!-- Modal Đổi chi nhánh từ Topbar -->
    <app-context-selector-dialog
      [visible]="showBranchDialog()"
      (visibleChange)="showBranchDialog.set($event)"
      [requireSelection]="false"
      (contextSwitched)="onBranchChanged($event)"
    />
  `
})
export class AdminLayoutComponent {
  readonly authService = inject(AuthService);
  readonly alertService = inject(AlertService);
  readonly notificationService = inject(NotificationService);
  readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);

  @ViewChild('mobileMenuToggle') private mobileMenuToggle?: ElementRef<HTMLButtonElement>;

  readonly currentUser = toSignal(this.authService.currentUser$, {
    initialValue: this.authService.currentUser
  });
  readonly memberships = toSignal(this.authService.memberships$, {
    initialValue: this.authService.memberships
  });
  readonly isSuperAdmin = computed(() => this.currentUser()?.globalRole === 'SuperAdmin');

  /**
   * Supplies the decision for both property and policy links, whose routes require PROPERTIES:1.
   * @returns Whether the active token grants property read access.
   */
  readonly hasPropertiesPermission = computed(() => this.hasSidebarReadPermission('PROPERTIES'));

  /**
   * Mirrors the ROOMS:1 requirement on the rooms route.
   * @returns Whether the active token grants room read access.
   */
  readonly hasRoomsPermission = computed(() => this.hasSidebarReadPermission('ROOMS'));

  /**
   * Supplies the shared ROOM_TYPES:1 decision for the room types and rates routes.
   * @returns Whether the active token grants room type read access.
   */
  readonly hasRoomTypesPermission = computed(() => this.hasSidebarReadPermission('ROOM_TYPES'));

  /**
   * Applies the housekeeping route's dedicated permission to avoid showing it to rooms-only staff.
   * @returns Whether the active token grants HOUSEKEEPING:1.
   */
  readonly hasHousekeepingPermission = computed(() => this.hasSidebarReadPermission('HOUSEKEEPING'));

  /**
   * Mirrors the RESERVATIONS:1 requirement on the reservations route.
   * @returns Whether the active token grants reservation read access.
   */
  readonly hasReservationsPermission = computed(() => this.hasSidebarReadPermission('RESERVATIONS'));

  /**
   * Mirrors the PAYMENTS:1 requirement on the cashier route.
   * @returns Whether the active token grants payment read access.
   */
  readonly hasPaymentsPermission = computed(() => this.hasSidebarReadPermission('PAYMENTS'));

  /**
   * Mirrors the GUESTS:1 requirement on the guest management route.
   * @returns Whether the active token grants guest read access.
   */
  readonly hasGuestsPermission = computed(() => this.hasSidebarReadPermission('GUESTS'));

  /**
   * Mirrors the REPORTS:1 requirement on the reporting route.
   * @returns Whether the active token grants report read access.
   */
  readonly hasReportsPermission = computed(() => this.hasSidebarReadPermission('REPORTS'));

  /**
   * Supplies the SUBSCRIPTIONS:1 decision shared by subscriptions and delegated support.
   * @returns Whether the active token grants subscription read access.
   */
  readonly hasSubscriptionsPermission = computed(() => this.hasSidebarReadPermission('SUBSCRIPTIONS'));

  /**
   * Mirrors the PROMOTIONS:1 requirement on the promotions route.
   * @returns Whether the active token grants promotion read access.
   */
  readonly hasPromotionsPermission = computed(() => this.hasSidebarReadPermission('PROMOTIONS'));

  /**
   * Mirrors the REVIEWS:1 requirement on the reviews route.
   * @returns Whether the active token grants review read access.
   */
  readonly hasReviewsPermission = computed(() => this.hasSidebarReadPermission('REVIEWS'));

  /**
   * Uses STAFF:1 to restrict staff navigation to the active context's grant.
   * @returns Whether the active token grants staff read access.
   */
  readonly hasStaffPermission = computed(() => this.hasSidebarReadPermission('STAFF'));

  /**
   * Uses ROLES:1 to provide a direct role management entry for users without access to Staff.
   * @returns Whether the active token grants role read access.
   */
  readonly hasRolesPermission = computed(() => this.hasSidebarReadPermission('ROLES'));

  /**
   * Mirrors the dedicated grant required by the tenant audit route and its list/detail API.
   * @returns Whether the active token grants AUDIT_LOGS:1.
   */
  readonly hasAuditLogsPermission = computed(() => this.hasSidebarReadPermission('AUDIT_LOGS'));

  isMobileSidebarOpen = signal(false);
  showBranchDialog = signal(false);

  constructor() {
    this.notificationService.enableRealtimeNotifications();
    effect(() => {
      const propId = this.authService.activePropertyId();
      const tenantId = this.activeTenantId;
      void this.notificationService.syncContext(tenantId, propId);
    });
  }

  @HostListener('document:keydown.escape', ['$event'])
  onDocumentEscape(event: Event): void {
    if (this.isMobileSidebarOpen()) {
      event.preventDefault();
      this.closeMobileSidebar(true);
    }
  }

  private readonly i18n = inject(I18nService);
  readonly chainLabel = computed(() => this.i18n.isVietnamese() ? 'Toàn chuỗi' : 'All branches');
  readonly switchLabel = computed(() => this.i18n.isVietnamese() ? 'Cơ sở' : 'Branch');
  readonly scopeLabel = computed(() => {
    if (!this.authService.activePropertyId()) return this.chainLabel();
    const name = this.authService.activePropertyName();
    const branch = this.i18n.isVietnamese() ? 'Chi nhánh' : 'Branch';
    return name ? branch + ' · ' + name : branch;
  });
  readonly roleLabel = computed(() => {
    const role = this.authService.activeRoleName() || this.currentUser()?.globalRole;
    if (!role || role === 'TenantStaff') return null;
    if (!this.i18n.isVietnamese()) return role;
    switch (role) {
      case 'SuperAdmin': return 'Quản trị nền tảng';
      case 'Owner': return 'Chủ cơ sở';
      case 'Manager': return 'Quản lý';
      case 'Receptionist': return 'Lễ tân';
      case 'Housekeeping': return 'Buồng phòng';
      default: return role;
    }
  });

  get tenantBrandName(): string {
    return this.memberships().find(m => m.tenantId === this.currentUser()?.tenantId)?.tenantName || '';
  }

  get activeTenantId(): string | null {
    return this.currentUser()?.tenantId || this.memberships()[0]?.tenantId || null;
  }

  /**
   * Tracks changes to the signed-in user, property and active role for OnPush navigation.
   * The current token's bitmask is the grant source because memberships may belong to other branches.
   * @param functionCode Permission function code configured on the corresponding route.
   * @returns Whether the active token grants the route's read action (bit 1).
   */
  private hasSidebarReadPermission(functionCode: string): boolean {
    const currentUser = this.currentUser();

    // Track context changes even when the user object is unchanged. The active JWT grants access.
    this.authService.activePropertyId();
    this.authService.activeRoleName();

    if (!currentUser) {
      return false;
    }
    return this.authService.hasPermission(functionCode, 1);
  }

  toggleMobileSidebar(): void {
    this.isMobileSidebarOpen.update(v => !v);
  }

  closeMobileSidebar(restoreFocus = true): void {
    if (!this.isMobileSidebarOpen()) return;
    this.isMobileSidebarOpen.set(false);
    if (restoreFocus) {
      queueMicrotask(() => this.mobileMenuToggle?.nativeElement.focus());
    }
  }

  onNavItemClick(): void {
    this.isMobileSidebarOpen.set(false);
  }

  openBranchSwitcher(): void {
    this.showBranchDialog.set(true);
  }

  onBranchChanged(membership: UserMembershipDto): void {
    this.showBranchDialog.set(false);
    void this.notificationService.syncContext(membership.tenantId, membership.propertyId);
    // Tải lại router view để các component lấy dữ liệu theo context mới
    const currentUrl = this.router.url;
    const currentPath = currentUrl.split('?')[0];
    const targetUrl =
      membership.propertyId === null
        ? (currentPath === '/dashboard' ? '/dashboard' : '/properties')
        : currentUrl;
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      void this.router.navigateByUrl(targetUrl);
    });
  }

  onNotificationSelect(item: NotificationItem): void {
    const code = item.metadata?.confirmationCode || undefined;
    const resId = item.metadata?.reservationId || undefined;
    const roomNumber = item.metadata?.roomNumber || undefined;
    const refundableAmount = item.metadata?.refundableAmount ?? 0;
    const canReadPayments = this.authService.hasPermission('PAYMENTS', 1);
    const t = Date.now();

    switch (item.type) {
      case 'BookingCancellationRequested':
        if (refundableAmount > 0 && canReadPayments) {
          void this.router.navigate(['/payments'], {
            queryParams: { tab: 'refunds', code, reservationId: resId, t }
          });
        } else {
          void this.router.navigate(['/reservations'], {
            queryParams: { code, reservationId: resId, t }
          });
        }
        return;

      case 'BookingPaymentConfirmed':
        if (canReadPayments) {
          void this.router.navigate(['/payments'], {
            queryParams: { tab: 'cashier', code, reservationId: resId, t }
          });
        } else {
          void this.router.navigate(['/reservations'], {
            queryParams: { code, reservationId: resId, t }
          });
        }
        return;

      case 'HoldExpired':
        void this.router.navigate(['/reservations'], {
          queryParams: { view: 'timeline', code, reservationId: resId, t }
        });
        return;

      case 'RoomNeedsCleaning':
      case 'RoomCleaningCompleted':
        void this.router.navigate(['/housekeeping'], {
          queryParams: { room: roomNumber, t }
        });
        return;

      case 'NewReservation':
      case 'ReservationCancelled':
        void this.router.navigate(['/reservations'], {
          queryParams: { code, reservationId: resId, t }
        });
        return;
    }
  }

  logout(): void {
    void this.notificationService.cleanupOnLogout();
    this.authService.logout();
  }
}
