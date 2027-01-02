import { tenantPages } from './tenant-pages';
import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { I18nService } from './core/i18n';
import { authGuard, platformAdminGuard } from './core/guards/auth.guard';
import { permissionGuard } from './core/guards/permission.guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';
import { ExperienceFlagsService } from './core/services/experience-flags.service';
import { TokenStorageService } from './core/services/token-storage.service';

const guestProfileAuthGuard: CanActivateFn = () => {
  const tokenStorage = inject(TokenStorageService);
  if (tokenStorage.getAccessToken() && !tokenStorage.isTokenExpired()) {
    return true;
  }

  return inject(Router).createUrlTree(['/auth/login'], {
    queryParams: { portal: 'guest', returnUrl: '/booking/profile' }
  });
};

export const routes: Routes = [
  // 1. Root URL -> Chuyển hướng trực tiếp vào Cổng Đặt phòng Công khai & Trang chủ Hệ thống
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'booking'
  },

  // 2. Canonical Auth Routes (/auth/*)
  {
    path: 'auth',
    loadComponent: () => import('./layouts/auth-layout/auth-layout').then(m => m.AuthLayoutComponent),
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      {
        path: 'login',
        title: 'Đăng nhập — LuxeStay',
        loadComponent: () => import('./features/auth/login/login.page').then(m => m.LoginPage)
      },
      {
        path: 'register',
        title: 'Đăng ký tài khoản — LuxeStay',
        loadComponent: () => import('./features/auth/register/register.page').then(m => m.RegisterPage)
      },
      {
        path: 'confirm-email',
        title: 'Xác thực email — LuxeStay',
        loadComponent: () => import('./features/auth/confirm-email/confirm-email.page').then(m => m.ConfirmEmailPage)
      },
      {
        path: 'partner-register',
        title: 'Đăng ký đối tác lưu trú — LuxeStay',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./features/auth/partner-register/partner-register.page').then(m => m.PartnerRegisterPage)
      },
      {
        path: 'forgot-password',
        title: 'Quên mật khẩu — LuxeStay',
        loadComponent: () => import('./features/auth/forgot-password/forgot-password.page').then(m => m.ForgotPasswordPage)
      },
      {
        path: 'reset-password',
        title: 'Đặt lại mật khẩu — LuxeStay',
        loadComponent: () => import('./features/auth/reset-password/reset-password.page').then(m => m.ResetPasswordPage)
      }
    ]
  },

  // 3. Top-level Auth Redirect Aliases (/login -> auth/login, ...)
  { path: 'login', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: 'register', redirectTo: 'auth/register', pathMatch: 'full' },
  { path: 'confirm-email', redirectTo: 'auth/confirm-email', pathMatch: 'full' },
  { path: 'partner-register', redirectTo: 'auth/partner-register', pathMatch: 'full' },
  { path: 'forgot-password', redirectTo: 'auth/forgot-password', pathMatch: 'full' },
  { path: 'reset-password', redirectTo: 'auth/reset-password', pathMatch: 'full' },

  // 4. Public Booking & Guest Portal (Trang chủ khách sạn & Trải nghiệm Khách lưu trú)
  {
    path: 'booking',
    loadComponent: () =>
      import('./layouts/guest-layout/guest-layout').then(m => m.GuestLayoutComponent),
    children: [
      {
        path: '',
        title: 'LuxeStay — Đặt phòng khách sạn, resort & homestay',
        loadComponent: () =>
          import('./features/public-booking/booking.page').then(m => m.BookingPageComponent)
      },
      {
        path: 'explore',
        title: 'Tìm phòng & Bản đồ — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/explore-search.page').then(
            m => m.ExploreSearchPageComponent
          )
      },
      {
        path: 'destinations',
        title: 'Khám phá địa danh — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/destination-explore.page').then(
            m => m.DestinationExplorePageComponent
          )
      },
      {
        path: 'destinations/:slug',
        title: 'Khám phá địa danh — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/destination-explore.page').then(
            m => m.DestinationExplorePageComponent
          )
      },
      {
        path: 'brands',
        title: 'Chuỗi thương hiệu — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/tenant-brand.page').then(
            m => m.TenantBrandPageComponent
          )
      },
      {
        path: 'brands/:tenantSlug',
        title: 'Chuỗi thương hiệu — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/tenant-brand.page').then(
            m => m.TenantBrandPageComponent
          )
      },
      {
        path: 'properties/:slug',
        title: 'Chi tiết cơ sở lưu trú — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/property-detail.page').then(
            m => m.PropertyDetailPageComponent
          )
      },
      {
        path: 'deals',
        title: 'Ưu đãi & Mã khuyến mãi — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/promotions.page').then(m => m.PromotionsPageComponent)
      },
      {
        path: 'lookup',
        title: 'Tra cứu & Quản lý đặt phòng — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/booking-status.page').then(
            m => m.BookingStatusPageComponent
          )
      },
      {
        path: 'hold',
        title: 'Xác nhận giữ phòng — LuxeStay',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/public-booking/booking-hold.page').then(
            m => m.BookingHoldPageComponent
          )
      },
      {
        path: 'hold/:token',
        title: 'Xác nhận giữ phòng — LuxeStay',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/public-booking/booking-hold.page').then(
            m => m.BookingHoldPageComponent
          )
      },
      {
        path: 'status',
        redirectTo: 'lookup',
        pathMatch: 'full'
      },
      {
        path: 'status/:token',
        title: 'Tra cứu & Quản lý đặt phòng — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/booking-status.page').then(
            m => m.BookingStatusPageComponent
          )
      },
      {
        path: 'vnpay-return',
        title: 'Tra cứu & Quản lý đặt phòng — LuxeStay',
        loadComponent: () =>
          import('./features/public-booking/booking-status.page').then(
            m => m.BookingStatusPageComponent
          )
      },
      {
        path: 'profile',
        title: 'Tài khoản khách hàng — LuxeStay',
        canActivate: [guestProfileAuthGuard],
        loadComponent: () =>
          import('./features/public-booking/member/guest-profile.page').then(
            m => m.GuestProfilePageComponent
          )
      },
      {
        // Unknown /booking/* URLs render the public 404 inside the guest layout.
        path: '**',
        title: 'Không tìm thấy trang — LuxeStay',
        loadComponent: () => import('./features/not-found/not-found.page').then(m => m.NotFoundPage)
      }
    ]
  },

  // 5. Legacy /admin/* Redirect Aliases -> Canonical Root Admin/PMS Routes
  {
    path: 'admin',
    children: [
      { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
      { path: 'dashboard', redirectTo: '/dashboard', pathMatch: 'full' },
      ...tenantPages.map(({ path }) => ({ path, redirectTo: '/' + path, pathMatch: 'full' as const })),
      { path: 'ops-readiness', redirectTo: '/ops-readiness', pathMatch: 'full' },
      { path: 'platform-monitoring', redirectTo: '/platform-monitoring', pathMatch: 'full' },
      { path: 'plans', redirectTo: '/plans', pathMatch: 'full' },
      { path: 'contracts', redirectTo: '/contracts', pathMatch: 'full' },
      { path: 'platform-tenants', redirectTo: '/platform-tenants', pathMatch: 'full' },
      { path: 'tenants', redirectTo: '/platform-tenants', pathMatch: 'full' },
      { path: 'platform-users', redirectTo: '/platform-users', pathMatch: 'full' },
      { path: 'users', redirectTo: '/platform-users', pathMatch: 'full' },
      { path: 'admin-banners', redirectTo: '/admin-banners', pathMatch: 'full' },
      { path: 'banners', redirectTo: '/admin-banners', pathMatch: 'full' },
      { path: 'support-access', redirectTo: '/support-grants', pathMatch: 'full' }
    ]
  },

  // 6. Canonical Admin/PMS & Governance Management Routes (/dashboard, /rooms, /housekeeping...)
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layouts/admin-layout/admin-layout').then(m => m.AdminLayoutComponent),
    children: [
      {
        path: 'dashboard',
        title: 'Tổng quan vận hành — LuxeStay',
        loadComponent: () => import('./features/dashboard/dashboard.page').then(m => m.DashboardPage)
      },
      ...tenantPages.map(({ path, title, permission, action, catalog, canDeactivate, loadComponent }) => ({
        path, title, loadComponent,
        canActivate: [permissionGuard],
        ...(canDeactivate ? { canDeactivate } : {}),
        data: { permission, action, ...(catalog ? { catalog } : {}) },
      })),
      {
        path: 'ops-readiness',
        title: 'Giám sát vận hành — LuxeStay',
        canActivate: [platformAdminGuard],
        loadComponent: () => import('./features/ops-readiness/ops-readiness.page').then(m => m.OpsReadinessPage)
      },
      {
        path: 'platform-monitoring',
        title: () => inject(I18nService).t('nav.platformMonitoring') + ' — LuxeStay',
        canActivate: [platformAdminGuard],
        loadComponent: () => import('./features/platform-monitoring/platform-monitoring.page').then(m => m.PlatformMonitoringPage)
      },
      {
        path: 'plans',
        title: 'Quản lý gói dịch vụ — LuxeStay',
        canActivate: [platformAdminGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./features/admin-plans/admin-plans.page').then(m => m.AdminPlansPage)
      },
      {
        path: 'contracts',
        title: 'Hợp đồng đối tác — LuxeStay',
        canActivate: [platformAdminGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./features/admin-contracts/admin-contracts.page').then(m => m.AdminContractsPage)
      },
      {
        path: 'platform-tenants',
        title: 'Đối tác và chi nhánh — LuxeStay',
        canActivate: [platformAdminGuard],
        loadComponent: () => import('./features/platform-tenants/platform-tenants.page').then(m => m.PlatformTenantsPage)
      },
      {
        path: 'tenants',
        redirectTo: 'platform-tenants',
        pathMatch: 'full'
      },
      {
        path: 'platform-users',
        title: 'Quản lý người dùng — LuxeStay',
        canActivate: [platformAdminGuard],
        loadComponent: () => import('./features/platform-users/platform-users.page').then(m => m.PlatformUsersPage)
      },
      {
        path: 'admin-banners',
        title: 'Quản lý banner — LuxeStay',
        canActivate: [platformAdminGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./features/admin-banners/admin-banners.page').then(m => m.AdminBannersPage)
      },
      {
        path: 'banners',
        redirectTo: 'admin-banners',
        pathMatch: 'full'
      },
      {
        path: 'support-inbox',
        title: 'Hỗ trợ hệ thống — LuxeStay',
        canActivate: [() => inject(ExperienceFlagsService).support() || inject(Router).createUrlTree(['/dashboard'])],
        loadComponent: () => import('./features/support-inbox/support-inbox.page').then(m => m.SupportInboxPage)
      },
      {
        path: 'support-access',
        redirectTo: 'support-grants',
        pathMatch: 'full'
      }
    ]
  },

  // 7. Printable Documents Routes (Standalone sheets)
  {
    path: 'print/invoice/:id',
    title: 'In hóa đơn — LuxeStay',
    loadComponent: () => import('./features/print/print-invoice.page').then(m => m.PrintInvoicePage)
  },
  {
    path: 'print/voucher/:token',
    title: 'In phiếu xác nhận đặt phòng — LuxeStay',
    loadComponent: () => import('./features/print/print-voucher.page').then(m => m.PrintVoucherPage)
  },
  {
    path: 'print/contract/:id',
    title: 'In hợp đồng đối tác — LuxeStay',
    loadComponent: () => import('./features/print/print-contract.page').then(m => m.PrintContractPage)
  },

  // 8. Forbidden Route
  {
    path: 'forbidden',
    title: 'Không có quyền truy cập — LuxeStay',
    loadComponent: () => import('./features/forbidden/forbidden.page').then(m => m.ForbiddenPage)
  },

  // Fallback -> Trang 404 công khai trong guest layout (không tự chuyển hướng về /booking)
  {
    path: '**',
    loadComponent: () =>
      import('./layouts/guest-layout/guest-layout').then(m => m.GuestLayoutComponent),
    children: [
      {
        path: '',
        title: 'Không tìm thấy trang — LuxeStay',
        loadComponent: () => import('./features/not-found/not-found.page').then(m => m.NotFoundPage)
      }
    ]
  }
];
