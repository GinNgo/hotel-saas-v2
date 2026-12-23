import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet, Routes } from '@angular/router';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { JSDOM } from 'jsdom';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18nService } from './core/i18n';
import { routes } from './app.routes';
import { TokenStorageService } from './core/services/token-storage.service';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, { window: browser.window, document: browser.window.document,
    HTMLElement: browser.window.HTMLElement, Node: browser.window.Node,
    Event: browser.window.Event, CustomEvent: browser.window.CustomEvent,
    EventTarget: browser.window.EventTarget });
}
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Already initialized
}

@Component({ standalone: true, imports: [RouterOutlet], template: '<router-outlet />' })
class RouteStub {}

function stubComponents(config: Routes): Routes {
  return config.map(route => ({ ...route,
    ...(route.loadComponent ? { loadComponent: () => Promise.resolve(RouteStub) } : {}),
    ...(route.children ? { children: stubComponents(route.children) } : {})
  }));
}

describe('Public and management route boundaries', () => {
  let role: string | null;
  let tokenExpired: boolean;
  let router: Router;

  beforeEach(() => {
    role = null;
    tokenExpired = false;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter(stubComponents(routes)),
      { provide: TokenStorageService, useValue: {
        getAccessToken: () => role ? 'token' : null,
        isTokenExpired: () => !role || tokenExpired,
        getDecodedToken: () => role ? { globalRole: role } : null,
        hasPermission: () => true
      } }
    ] });
    router = TestBed.inject(Router);
  });

  it.each(['/', '/booking', '/booking/properties/demo', '/booking/lookup', '/booking/vnpay-return'])('opens %s without a session', async url => {
    await router.navigateByUrl(url);
    expect(router.url).toBe(url === '/' ? '/booking' : url);
  });

  it('resolves /booking/vnpay-return with VNPay query params publicly without redirecting', async () => {
    await router.navigateByUrl('/booking/vnpay-return?vnp_ResponseCode=00&vnp_TxnRef=RES-A111');
    const destination = router.parseUrl(router.url);
    expect(destination.root.children['primary'].segments.map(s => s.path)).toEqual(['booking', 'vnpay-return']);
    expect(destination.queryParams).toEqual({ vnp_ResponseCode: '00', vnp_TxnRef: 'RES-A111' });
  });

  it.each([false, true])('sends a booking profile request without a valid session to guest login (expired token: %s)', async expired => {
    role = expired ? 'Customer' : null;
    tokenExpired = expired;

    await router.navigateByUrl('/booking/profile?tab=invoices');

    const destination = router.parseUrl(router.url);
    expect(destination.root.children['primary'].segments.map(segment => segment.path)).toEqual(['auth', 'login']);
    expect(destination.queryParams).toEqual({ portal: 'guest', returnUrl: '/booking/profile' });
  });

  it.each(['Customer', 'Guest', 'TenantStaff', 'SuperAdmin'])('opens the booking profile with a valid %s session', async sessionRole => {
    role = sessionRole;
    await router.navigateByUrl('/booking/profile');
    expect(router.url).toBe('/booking/profile');
  });

  it('sends unauthenticated management traffic to its own login portal', async () => {
    await router.navigateByUrl('/admin/dashboard');
    const destination = router.parseUrl(router.url);
    expect(destination.root.children['primary'].segments.map(segment => segment.path)).toEqual(['auth', 'login']);
    expect(destination.queryParams).toEqual({ portal: 'admin', returnUrl: '/dashboard' });
  });

  it('keeps customer tokens out of the PMS layout', async () => {
    role = 'Customer';
    await router.navigateByUrl('/admin/dashboard');
    expect(router.url).toBe('/booking/profile');
  });

  it.each(['/admin/plans', '/admin/contracts', '/admin/ops-readiness', '/plans', '/contracts', '/ops-readiness'])('blocks staff from platform page %s', async url => {
    role = 'TenantStaff';
    await router.navigateByUrl(url);
    expect(router.url).toBe('/forbidden');
  });

  it('lets the platform administrator reach plan management and ops readiness', async () => {
    role = 'SuperAdmin';
    await router.navigateByUrl('/admin/plans');
    expect(router.url).toBe('/plans');

    await router.navigateByUrl('/admin/ops-readiness');
    expect(router.url).toBe('/ops-readiness');

    await router.navigateByUrl('/ops-readiness');
    expect(router.url).toBe('/ops-readiness');
  });

  it('routes /admin/users and /platform-users exclusively to SuperAdmin', async () => {
    role = 'TenantStaff';
    await router.navigateByUrl('/admin/users');
    expect(router.url).toBe('/forbidden');

    await router.navigateByUrl('/platform-users');
    expect(router.url).toBe('/forbidden');

    role = 'SuperAdmin';
    await router.navigateByUrl('/admin/users');
    expect(router.url).toBe('/platform-users');

    await router.navigateByUrl('/admin/platform-users');
    expect(router.url).toBe('/platform-users');
  });

  /** Returns the matched route config chain from root to leaf for the current navigation. */
  function matchedPaths(): (string | undefined)[] {
    const paths: (string | undefined)[] = [];
    let snapshot = router.routerState.snapshot.root.firstChild;
    while (snapshot) {
      paths.push(snapshot.routeConfig?.path);
      snapshot = snapshot.firstChild;
    }
    return paths;
  }

  it.each(['/khong-ton-tai-xyz', '/khong/ton/tai'])('renders the 404 page for unknown top-level URL %s without redirecting', async url => {
    await router.navigateByUrl(url);
    expect(router.url).toBe(url);
    expect(matchedPaths()).toEqual(['**', '']);
  });

  it.each(['/booking/xyz', '/booking/xyz/abc'])('renders the 404 page inside the guest layout for unknown booking URL %s', async url => {
    await router.navigateByUrl(url);
    expect(router.url).toBe(url);
    expect(matchedPaths()).toEqual(['booking', '**']);
  });

  it('wires both wildcard routes to the guest layout and the NotFound page', async () => {
    const topLevel = routes.find(route => route.path === '**');
    const bookingWildcard = routes.find(route => route.path === 'booking')?.children?.find(route => route.path === '**');
    const { GuestLayoutComponent } = await import('./layouts/guest-layout/guest-layout');
    const { NotFoundPage } = await import('./features/not-found/not-found.page');

    expect(await topLevel?.loadComponent?.()).toBe(GuestLayoutComponent);
    expect(await topLevel?.children?.[0].loadComponent?.()).toBe(NotFoundPage);
    expect(await bookingWildcard?.loadComponent?.()).toBe(NotFoundPage);
    expect(topLevel?.redirectTo).toBeUndefined();
  }, 20_000);

  it('wires /booking/lookup, /booking/status/:token, and /booking/vnpay-return to BookingStatusPageComponent (Option 2A)', async () => {
    const bookingChildren = routes.find(route => route.path === 'booking')?.children ?? [];
    const lookupRoute = bookingChildren.find(route => route.path === 'lookup');
    const statusRedirectRoute = bookingChildren.find(route => route.path === 'status');
    const statusTokenRoute = bookingChildren.find(route => route.path === 'status/:token');
    const vnpayReturnRoute = bookingChildren.find(route => route.path === 'vnpay-return');
    const { BookingStatusPageComponent } = await import('./features/public-booking/booking-status.page');

    expect(await lookupRoute?.loadComponent?.()).toBe(BookingStatusPageComponent);
    expect(statusRedirectRoute).toEqual({ path: 'status', redirectTo: 'lookup', pathMatch: 'full' });
    expect(await statusTokenRoute?.loadComponent?.()).toBe(BookingStatusPageComponent);
    expect(await vnpayReturnRoute?.loadComponent?.()).toBe(BookingStatusPageComponent);
  }, 20_000);

  it('configures Vietnamese document titles across public /booking child routes (F17)', () => {
    const bookingChildren = routes.find(route => route.path === 'booking')?.children ?? [];
    const titleByPath = new Map(bookingChildren.map(route => [route.path, route.title]));

    expect(titleByPath.get('')).toBe('LuxeStay — Đặt phòng khách sạn, resort & homestay');
    expect(titleByPath.get('explore')).toBe('Tìm phòng & Bản đồ — LuxeStay');
    expect(titleByPath.get('destinations')).toBe('Khám phá địa danh — LuxeStay');
    expect(titleByPath.get('brands')).toBe('Chuỗi thương hiệu — LuxeStay');
    expect(titleByPath.get('deals')).toBe('Ưu đãi & Mã khuyến mãi — LuxeStay');
    expect(titleByPath.get('lookup')).toBe('Tra cứu & Quản lý đặt phòng — LuxeStay');
    expect(titleByPath.get('hold')).toBe('Xác nhận giữ phòng — LuxeStay');
    expect(titleByPath.get('profile')).toBe('Tài khoản khách hàng — LuxeStay');
  });

  it('configures Vietnamese document titles across all 6 /auth/* child routes (F9)', () => {
    const authChildren = routes.find(route => route.path === 'auth')?.children ?? [];
    const titleByPath = new Map(authChildren.map(route => [route.path, route.title]));

    expect(titleByPath.get('login')).toBe('Đăng nhập — LuxeStay');
    expect(titleByPath.get('register')).toBe('Đăng ký tài khoản — LuxeStay');
    expect(titleByPath.get('confirm-email')).toBe('Xác thực email — LuxeStay');
    expect(titleByPath.get('partner-register')).toBe('Đăng ký đối tác lưu trú — LuxeStay');
    expect(titleByPath.get('forgot-password')).toBe('Quên mật khẩu — LuxeStay');
    expect(titleByPath.get('reset-password')).toBe('Đặt lại mật khẩu — LuxeStay');
  });

  it('configures distinct Vietnamese document titles across all non-redirect admin, print, forbidden, and fallback routes (WCAG 2.4.2)', () => {
    const genericB2cTitle = 'LuxeStay — Đặt phòng khách sạn, resort & homestay';
    const adminRoute = routes.find(route => route.path === '' && route.children?.some(c => c.path === 'dashboard'));
    const adminChildren = (adminRoute?.children ?? []).filter(route => !route.redirectTo);

    expect(adminChildren.length).toBeGreaterThanOrEqual(20);
    const i18n = TestBed.inject(I18nService);
    const titleByAdminPath = new Map<string | undefined, unknown>();
    const original = i18n.locale();
    try {
      i18n.setLocale('vi');
      for (const child of adminChildren) {
        const title = child.title;
        const resolveTitle = () => typeof title === 'function'
          ? TestBed.runInInjectionContext(() => (title as () => string)())
          : title;
        const resolved = resolveTitle();
        expect(typeof resolved, `Admin route "${child.path}" must declare a title`).toBe('string');
        expect((resolved as string).trim().length).toBeGreaterThan(0);
        expect(resolved).not.toBe(genericB2cTitle);
        titleByAdminPath.set(child.path, resolved);
        if (child.path === 'platform-monitoring') {
          expect(resolved).toBe('Truy vết 4 tầng — LuxeStay');
          i18n.setLocale('en');
          expect(resolveTitle()).toBe('4-tier tracing — LuxeStay');
          i18n.setLocale('vi');
        }
      }
    } finally {
      i18n.setLocale(original);
    }
    expect(titleByAdminPath.get('dashboard')).toBe('Tổng quan vận hành — LuxeStay');
    expect(titleByAdminPath.get('rooms')).toBe('Sơ đồ và lịch phòng — LuxeStay');
    expect(titleByAdminPath.get('rates')).toBe('Bảng giá phòng & Lịch sử hiệu lực — LuxeStay');
    expect(titleByAdminPath.get('reports')).toBe('Báo cáo & Thống kê — LuxeStay');
    expect(titleByAdminPath.get('room-types')).toBe('Danh mục loại phòng — LuxeStay');
    expect(titleByAdminPath.get('promotions')).toBe('Khuyến mãi & Mã ưu đãi — LuxeStay');

    const forbiddenRoute = routes.find(route => route.path === 'forbidden');
    const wildcardChild = routes.find(route => route.path === '**')?.children?.[0];
    expect(forbiddenRoute?.title).toBe('Không có quyền truy cập — LuxeStay');
    expect(wildcardChild?.title).toBe('Không tìm thấy trang — LuxeStay');
  });
});
