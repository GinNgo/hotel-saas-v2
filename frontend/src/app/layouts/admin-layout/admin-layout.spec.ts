import '@angular/compiler';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, input, output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter, Router, Routes } from '@angular/router';
import { JSDOM } from 'jsdom';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../app.routes';
import { tenantPages } from '../../tenant-pages';
import { permissionGuard } from '../../core/guards/permission.guard';
import { I18nService } from '../../core/i18n';
import { authGuard } from '../../core/guards/auth.guard';
import { UserMembershipDto } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { JwtPayload, TokenStorageService } from '../../core/services/token-storage.service';
import { ContextSelectorDialogComponent } from '../../features/auth/context-selector/context-selector.dialog';
import { SystemBannerBarComponent } from '../../shared/components/system-banner-bar/system-banner-bar.component';
import { AdminLayoutComponent } from './admin-layout';

if (typeof document === 'undefined') {
  const browser = new JSDOM('<html><body></body></html>', { url: 'http://localhost' });
  Object.assign(globalThis, {
    window: browser.window,
    document: browser.window.document,
    HTMLElement: browser.window.HTMLElement,
    Node: browser.window.Node,
    Event: browser.window.Event,
    CustomEvent: browser.window.CustomEvent,
    EventTarget: browser.window.EventTarget,
  });
}

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // The Angular test builder may already have initialized the environment.
}

@Component({ standalone: true, template: '' })
class GuardedPageStub {}

@Component({ selector: 'app-system-banner-bar', standalone: true, template: '' })
class SystemBannerStub {}

@Component({ selector: 'app-context-selector-dialog', standalone: true, template: '' })
class ContextSelectorStub {
  readonly visible = input(false);
  readonly requireSelection = input(false);
  readonly visibleChange = output<boolean>();
  readonly contextSwitched = output<UserMembershipDto>();
}

/**
 * Uses the canonical routes' real guards and permission data so sidebar expectations stay
 * coupled to route access without constructing unrelated feature pages.
 * @returns Routes for exercising the PMS and platform access decisions in isolation.
 */
function guardedAdminRoutes(): Routes {
  const adminRoute = routes.find(route => route.path === '' && route.canActivate?.includes(authGuard));
  if (!adminRoute?.children) {
    throw new Error('The canonical admin route must declare its guarded children.');
  }
  return [
    {
      path: '',
      canActivate: adminRoute.canActivate,
      children: adminRoute.children
        .filter(route => route.canActivate?.length)
        .map(route => ({
          path: route.path,
          canActivate: route.canActivate,
          data: route.data,
          component: GuardedPageStub,
        })),
    },
    { path: 'forbidden', component: GuardedPageStub },
  ];
}

/**
 * Supplies a valid-shaped local token for the real decoder and bitmask checks.
 * @param claims Role, context, and permissions for the scenario under test.
 * @returns A synthetic token used only by the client test fixture.
 */
function testAccessToken(claims: Partial<JwtPayload>): string {
  const payload: JwtPayload = {
    sub: 'staff-1',
    email: 'staff@example.test',
    fullName: 'Test Staff',
    globalRole: 'TenantStaff',
    tenantId: 'tenant-1',
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...claims,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `eyJhbGciOiJub25lIn0.${encodedPayload}.`;
}

/**
 * Builds representative branch memberships, including memberships outside the active context,
 * so tests can distinguish token grants from roles displayed in the context selector.
 * @param propertyId Property ID for the membership, or null for the tenant-wide membership.
 * @param roleName Display name of the membership role.
 * @returns A membership in the test tenant.
 */
function membership(propertyId: string | null, roleName: string): UserMembershipDto {
  return {
    id: `membership-${propertyId ?? 'hq'}`,
    tenantId: 'tenant-1',
    tenantName: 'Test Hotel',
    tenantCode: 'test-hotel',
    propertyId,
    propertyName: propertyId,
    propertyCode: propertyId,
    staffRole: roleName,
    roleName,
    isTenantWide: propertyId === null,
  };
}

describe('Admin sidebar permission boundaries', () => {
  let tokenStorage: TokenStorageService;

  /**
   * Creates isolated browser storage and suppresses notification effects so authorization runs
   * through the real auth service, token decoder, and route guards.
   * @returns Nothing.
   */
  beforeEach(() => {
    vi.stubGlobal('localStorage', window.localStorage);
    TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [
        provideRouter(guardedAdminRoutes()),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ThemeService, useValue: { isDark: signal(false) } },
        {
          provide: NotificationService,
          useValue: {
            enableRealtimeNotifications: vi.fn(),
            syncContext: vi.fn(),
            notifications: signal([]),
            loading: signal(false),
            errorMessage: signal(null),
            canMarkAsRead: signal(false),
            error: vi.fn(),
          },
        },
      ],
    }).overrideComponent(AdminLayoutComponent, {
      remove: { imports: [ContextSelectorDialogComponent, SystemBannerBarComponent] },
      add: { imports: [ContextSelectorStub, SystemBannerStub] },
    });
    tokenStorage = TestBed.inject(TokenStorageService);
  });

  /**
   * Removes session data and resets Angular providers so a test cannot inherit a prior grant.
   * @returns Nothing.
   */
  afterEach(() => {
    tokenStorage?.clearTokens();
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  /**
   * Starts an authenticated layout using the same persisted state as a normal page load.
   * @param claims Role, context, and permissions for the initial token.
   * @param memberships Memberships stored as part of the signed-in session.
   * @returns The live fixture with automatic OnPush change detection enabled.
   */
  function renderMenu(
    claims: Partial<JwtPayload>,
    memberships: UserMembershipDto[],
  ): ComponentFixture<AdminLayoutComponent> {
    tokenStorage.setMemberships(memberships);
    tokenStorage.setTokens(testAccessToken(claims), 'test-refresh');
    if (claims.propertyId) {
      tokenStorage.setActiveProperty(claims.propertyId, claims.propertyId, claims.propertyId);
    } else {
      tokenStorage.setContextMode('hq');
    }

    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.autoDetectChanges();
    return fixture;
  }

  /**
   * Checks the actual navigation anchors so a computed decision must also reach the OnPush view.
   * @param fixture Rendered admin layout.
   * @param visible Paths with a permitted sidebar entry.
   * @param hidden Paths whose entries must be absent for the active session.
   * @returns Nothing.
   */
  function expectMenuLinks(
    fixture: ComponentFixture<AdminLayoutComponent>,
    visible: string[],
    hidden: string[],
  ): void {
    const layout: HTMLElement = fixture.nativeElement;
    const links = layout.querySelectorAll<HTMLAnchorElement>('#admin-sidebar-nav nav a[href]');
    const paths = Array.from(links, link => link.getAttribute('href'));
    for (const link of links) {
      expect(link.textContent).not.toMatch(/\b(?:RBAC|Audit)\b/i);
    }
    for (const path of visible) {
      expect(paths).toContain(path);
    }
    for (const path of hidden) {
      expect(paths).not.toContain(path);
    }
  }

  /**
   * Verifies direct URL navigation applies the same policy as the sidebar.
   * @param fixture Live fixture used to wait for any guard redirect.
   * @param path Canonical route to request.
   * @param destination Final URL expected from the actual guards.
   * @returns A promise that resolves after the final URL has been checked.
   */
  async function expectRoute(
    fixture: ComponentFixture<AdminLayoutComponent>,
    path: string,
    destination: string = path,
  ): Promise<void> {
    const router = TestBed.inject(Router);
    await router.navigateByUrl(path);
    await fixture.whenStable();
    expect(router.url).toBe(destination);
  }

  /** @returns Nothing. Proves Owner access follows the active HQ token's read masks. */
  it('registers every tenant page with its explicit grant and a guarded legacy destination', () => {
    const canonical = routes.find(route => route.canActivate?.includes(authGuard))?.children;
    const legacy = routes.find(route => route.path === 'admin')?.children;
    expect(new Set(tenantPages.map(page => page.path)).size).toBe(tenantPages.length);
    for (const page of tenantPages) {
      expect(page.path).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(page.permission).toMatch(/^[A-Z][A-Z_0-9]*$/);
      const route = canonical?.find(route => route.path === page.path);
      expect(route?.canDeactivate).toEqual(page.canDeactivate);
      expect(page.action).toBe(page.path === 'service-catalog' ? 4 : 1);
      expect(route?.canActivate).toContain(permissionGuard);
      expect(route?.data).toEqual({ permission: page.permission, action: page.action, ...(page.catalog ? { catalog: true } : {}) });
      expect(legacy?.find(route => route.path === page.path)?.redirectTo).toBe('/' + page.path);
    }
  });

  it('keeps new API codes and write-only grants out of the sidebar and guarded routes', async () => {
    const fixture = renderMenu({
      propertyId: 'branch-a',
      permissions: '["NEW_MODULE:15","ROLES:2","ROOM_TYPES:4"]',
    }, [membership('branch-a', 'Custom')]);
    expectMenuLinks(fixture, ['/dashboard'], [...tenantPages.map(page => '/' + page.path), '/new-module']);
    await expectRoute(fixture, '/roles', '/forbidden');
    await expectRoute(fixture, '/rates', '/forbidden');
  });

  it('renders Owner links from the tenant-wide token permissions', () => {
    const fixture = renderMenu({
      scope: 'TenantWide',
      permissions: '["PROPERTIES:3","ROOM_TYPES:1","STAFF:1","ROLES:1","AUDIT_LOGS:1","SUBSCRIPTIONS:1","HOUSEKEEPING:1"]',
    }, [membership(null, 'Owner')]);

    expectMenuLinks(fixture, [
      '/properties', '/policies', '/room-types', '/rates', '/staff',
      '/audit-logs', '/subscriptions', '/support-grants', '/housekeeping',
    ], ['/roles', '/plans']);
  });

  /** @returns Nothing. Guards against HQ scope and role names bypassing missing read bits. */
  it('hides protected links from a tenant-wide user with no matching read grants', () => {
    const fixture = renderMenu({
      scope: 'TenantWide',
      permissions: '["PROPERTIES:2","STAFF:2","SETTINGS:1"]',
    }, [membership(null, 'Owner')]);

    expectMenuLinks(fixture, ['/dashboard'], [
      '/properties', '/policies', '/staff', '/roles', '/support-grants', '/audit-logs',
    ]);
  });

  /** @returns A promise verifying a branch switch revokes the former Manager's sidebar access. */
  it('updates the mounted sidebar from Manager at A to Receptionist at B', async () => {
    const fixture = renderMenu({
      propertyId: 'branch-a',
      permissions: '["STAFF:1","SUBSCRIPTIONS:1","AUDIT_LOGS:1","HOUSEKEEPING:1"]',
    }, [membership('branch-a', 'Manager'), membership('branch-b', 'Receptionist')]);
    const auth = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    const initialUser = auth.currentUser;
    expectMenuLinks(fixture, ['/staff', '/support-grants', '/audit-logs', '/housekeeping'], ['/rooms']);

    const switching = firstValueFrom(auth.switchContext('branch-b'));
    http.expectOne(request => request.method === 'POST' && request.url.endsWith('/auth/switch-context'))
      .flush({
        accessToken: testAccessToken({ propertyId: 'branch-b', permissions: '["ROOMS:1","ROOM_TYPES:1","RESERVATIONS:1"]' }),
        refreshToken: 'test-refresh',
        currentContext: { tenantId: 'tenant-1', propertyId: 'branch-b', scope: 'Property', roleName: 'Receptionist' },
      });
    await switching;
    await fixture.whenStable();

    expect(auth.currentUser).toBe(initialUser);
    expect(auth.activePropertyId()).toBe('branch-b');
    expect(auth.activeRoleName()).toBe('Receptionist');
    expect(auth.memberships.map(entry => entry.staffRole)).toContain('Manager');
    expectMenuLinks(fixture, ['/rooms'], ['/staff', '/support-grants', '/audit-logs', '/housekeeping']);
    await expectRoute(fixture, '/staff', '/forbidden');
  });

  /** @returns A promise verifying that a role-only grant exposes its own guarded destination. */
  it('provides the roles fallback to a custom role with ROLES:1 only', async () => {
    const fixture = renderMenu({ propertyId: 'branch-a', permissions: '["ROLES:1"]' }, [
      membership('branch-a', 'Role Auditor'),
    ]);

    expectMenuLinks(fixture, ['/roles'], ['/staff', '/support-grants', '/audit-logs']);
    await expectRoute(fixture, '/roles');
  });

  /** @returns A promise verifying that tenant audit access has its own route and sidebar policy. */
  it('shows only the audit entry among governance links for AUDIT_LOGS:1 only', async () => {
    const fixture = renderMenu({ propertyId: 'branch-a', permissions: '["AUDIT_LOGS:1"]' }, [
      membership('branch-a', 'Audit Reader'),
    ]);

    expectMenuLinks(fixture, ['/audit-logs'], ['/staff', '/roles', '/subscriptions', '/support-grants']);
    await expectRoute(fixture, '/audit-logs');
  });

  /** @returns A promise verifying the tenant audit API's dedicated grant is required for navigation. */
  it('denies the audit route to a custom role with SETTINGS:1 only', async () => {
    const fixture = renderMenu({ propertyId: 'branch-a', permissions: '["SETTINGS:1"]' }, [
      membership('branch-a', 'Settings Reader'),
    ]);

    expectMenuLinks(fixture, ['/dashboard'], ['/audit-logs']);
    await expectRoute(fixture, '/audit-logs', '/forbidden');
  });

  it('hides and blocks the grid for housekeeping without room types or reservations', async () => {
    const fixture = renderMenu({ propertyId: 'branch-a', permissions: '["ROOMS:1","HOUSEKEEPING:1"]' }, [
      membership('branch-a', 'Housekeeper'),
    ]);
    expectMenuLinks(fixture, ['/housekeeping'], ['/rooms']);
    await expectRoute(fixture, '/rooms', '/forbidden');
    await expectRoute(fixture, '/housekeeping');
  });

  /** @returns A promise verifying ROOMS:1 does not satisfy the dedicated housekeeping guard. */
  it('keeps housekeeping out of a Receptionist menu with room grid grants only', async () => {
    const fixture = renderMenu({ propertyId: 'branch-a', permissions: '["ROOMS:1","ROOM_TYPES:1","RESERVATIONS:1"]' }, [
      membership('branch-a', 'Receptionist'),
    ]);

    expectMenuLinks(fixture, ['/rooms'], ['/housekeeping']);
    await expectRoute(fixture, '/rooms');
    await expectRoute(fixture, '/housekeeping', '/forbidden');
  });

  /** @returns A promise verifying that new grants refresh an unchanged OnPush user context. */
  it('updates the menu after token replacement in the same role and property', async () => {
    const fixture = renderMenu({ propertyId: 'branch-a', permissions: '["ROOMS:1","ROOM_TYPES:1","RESERVATIONS:1"]' }, [
      membership('branch-a', 'Receptionist'),
    ]);
    expectMenuLinks(fixture, ['/rooms'], ['/staff', '/support-grants']);

    tokenStorage.setTokens(
      testAccessToken({ propertyId: 'branch-a', permissions: '["SUBSCRIPTIONS:1"]' }),
      'test-refresh',
    );
    await fixture.whenStable();

    expectMenuLinks(fixture, ['/subscriptions', '/support-grants'], ['/rooms', '/staff', '/audit-logs']);
    await expectRoute(fixture, '/support-grants');
  });

  it('shows the platform destinations without technical tags in either language', async () => {
    const fixture = renderMenu({ globalRole: 'SuperAdmin', tenantId: undefined }, []);
    const i18n = TestBed.inject(I18nService);
    const layout: HTMLElement = fixture.nativeElement;
    const nav = layout.querySelector<HTMLElement>('#admin-sidebar-nav nav')!;
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href]'));
    const labels = () => links.map(link => link.querySelector('span')?.textContent?.trim());
    expect(links.map(link => link.getAttribute('href'))).toEqual([
      '/dashboard', '/platform-tenants', '/platform-users', '/admin-banners', '/plans',
      '/contracts', '/audit-logs', '/ops-readiness', '/platform-monitoring', '/grafana/', '/booking',
    ]);
    expect(labels()).toEqual([
      'Tổng quan', 'Đối tác và chi nhánh', 'Người dùng', 'Banner', 'Gói dịch vụ',
      'Hợp đồng đối tác', 'Nhật ký hoạt động', 'Giám sát vận hành', 'Truy vết 4 tầng', 'Grafana', 'Trang đặt phòng',
    ]);
    expect(nav.textContent).not.toMatch(/\b(?:SaaS|Tenant|IAM|Admin|CMS|SRE)\b/i);
    expect(nav.querySelectorAll('[role="group"]')).toHaveLength(3);
    expect(nav.querySelector('a[target="_blank"]')?.getAttribute('rel')).toBe('noopener noreferrer');
    await expectRoute(fixture, '/plans');
    await fixture.whenStable();
    expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(nav.querySelector('[aria-current="page"]')?.getAttribute('href')).toBe('/plans');
    i18n.setLocale('en');
    fixture.detectChanges();
    expect(labels()).toEqual([
      'Overview', 'Partners and branches', 'Users', 'Banners', 'Service plans',
      'Partner contracts', 'Activity log', 'Operations monitoring', '4-tier tracing', 'Grafana', 'Booking site',
    ]);
    expect(nav.textContent).not.toMatch(/\b(?:SaaS|Tenant|IAM|Admin|CMS|SRE)\b/i);
    i18n.setLocale('vi');
  });

  it('keeps the mobile menu state and focus in sync on dismissal and navigation', async () => {
    const fixture = renderMenu({ globalRole: 'SuperAdmin', tenantId: undefined }, []);
    const layout: HTMLElement = fixture.nativeElement;
    const open = layout.querySelector<HTMLButtonElement>('[aria-controls="admin-sidebar-nav"]')!;
    const sidebar = layout.querySelector<HTMLElement>('#admin-sidebar-nav')!;
    const main = layout.querySelector('main')!;
    expect(sidebar.querySelector('app-brand-logo a')?.getAttribute('href')).toBe('/dashboard');
    expect(sidebar.textContent).not.toContain('Online');
    open.click();
    await fixture.whenStable();
    expect(open.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar.getAttribute('aria-modal')).toBe('true');
    expect(main.closest('[inert]')).not.toBeNull();
    const skip = sidebar.querySelector<HTMLButtonElement>('[data-testid="sidebar-skip-operations"]')!;
    skip.click();
    expect(document.activeElement).toBe(sidebar.querySelector('a[href="/audit-logs"]'));
    expect(sidebar.getAttribute('aria-modal')).toBe('true');
    sidebar.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(sidebar.hasAttribute('aria-modal')).toBe(false);
    expect(open.getAttribute('aria-expanded')).toBe('false');
    expect(main.closest('[inert]')).toBeNull();
    expect(document.activeElement).toBe(open);
    open.click();
    await fixture.whenStable();
    sidebar.querySelector<HTMLAnchorElement>('a[href="/plans"]')!.click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/plans');
    expect(open.getAttribute('aria-expanded')).toBe('false');
  });

  it('includes the visible 4-Tier badge in the platform monitoring accessible name (WCAG 2.5.3)', () => {
    const fixture = renderMenu({ globalRole: 'SuperAdmin', tenantId: undefined }, []);
    const layout: HTMLElement = fixture.nativeElement;
    const link = layout.querySelector<HTMLAnchorElement>('[data-testid="sidebar-platform-monitoring-link"]');
    if (!link) throw new Error('Missing platform monitoring link for SuperAdmin');

    const visibleLabel = Array.from(link.querySelectorAll('span'), span => span.textContent.trim()).join(' ');
    expect(visibleLabel).toContain('4-Tier');
    expect(link.textContent.trim()).toBe(visibleLabel);
    expect(link.getAttribute('aria-label')).toContain(visibleLabel);
  });

  /** @returns A promise verifying SuperAdmin audit and platform access stay independent of tenant bits. */
  it('preserves SuperAdmin governance routes and rejects tenant permissions', async () => {
    const fixture = renderMenu({
      globalRole: 'SuperAdmin',
      tenantId: undefined,
      permissions: '["STAFF:1","ROOMS:1","HOUSEKEEPING:1","SUBSCRIPTIONS:1"]',
    }, []);
    const layout: HTMLElement = fixture.nativeElement;
    const monitoring = layout.querySelector<HTMLAnchorElement>('[data-testid="sidebar-platform-monitoring-link"]');
    expect(monitoring?.getAttribute('href')).toBe('/platform-monitoring');
    expect(monitoring?.getAttribute('aria-label')).toContain('4-Tier');
    expect(monitoring?.textContent?.trim()).toBeTruthy();
    expect(monitoring?.textContent).toContain('4-Tier');

    expect(layout.querySelector('[data-shell="governance"]')).not.toBeNull();
    expectMenuLinks(fixture, ['/plans', '/platform-users', '/audit-logs'], [
      '/staff', '/roles', '/rooms', '/housekeeping', '/subscriptions', '/support-grants',
    ]);
    expect(tokenStorage.hasPermission('STAFF', 1)).toBe(false);
    await expectRoute(fixture, '/plans');
    await expectRoute(fixture, '/audit-logs');
    await expectRoute(fixture, '/staff', '/forbidden');
  });

  it('identifies the chain scope and shows a staff label without a named role', () => {
    const layout: HTMLElement = renderMenu({ permissions: '[]' }, []).nativeElement;
    expect(layout.textContent).toContain('LuxeStay Cloud');
    expect(layout.textContent).toContain('Nhân viên');
    expect(layout.textContent).not.toContain('TenantStaff');
    expect(layout.querySelector('[data-testid="admin-branch-switcher-btn"]')?.textContent).toContain('Toàn chuỗi');
  });

  it('allows switching between branches of the same tenant only', () => {
    const fixture = renderMenu({ propertyId: 'a', permissions: '["PROPERTIES:1"]' }, [
      membership('a', 'Manager'), membership('b', 'Manager'),
    ]);
    expect(fixture.componentInstance.canSwitchContext()).toBe(true);
    expect(fixture.nativeElement.querySelector('a[href="/properties"]').textContent).not.toContain('Toàn chuỗi');
  });

  /** @returns Nothing. Verifies BUG-W10-03 mobile topbar containment, AA emerald-700 badge contrast, and WCAG 2.5.3 label parity. */
  it('keeps mobile topbar branch switcher non-overlapping with AA contrast and accessible name parity (BUG-W10-03)', () => {
    const fixture = renderMenu({
      propertyId: 'CN-Q1',
      permissions: '["ROOMS:1","HOUSEKEEPING:1"]',
    }, [membership('CN-Q1', 'Manager')]);
    const layout: HTMLElement = fixture.nativeElement;

    const branchBtn = layout.querySelector<HTMLButtonElement>('[data-testid="admin-branch-switcher-btn"]');
    expect(branchBtn).not.toBeNull();
    expect(branchBtn?.className).toContain('min-w-0');
    expect(branchBtn?.className).toContain('overflow-hidden');
    expect(branchBtn?.getAttribute('aria-label')).toBeNull();
    expect(branchBtn?.textContent).toContain('CN-Q1');
    expect(branchBtn?.disabled).toBe(true);
    expect(branchBtn?.textContent).not.toContain('Đổi chi nhánh làm việc hoặc chuyển sang HQ');
    fixture.componentInstance.openBranchSwitcher();
    expect(fixture.componentInstance.showBranchDialog()).toBe(false);

    const codeBadge = branchBtn?.querySelector('div.bg-emerald-700');
    expect(codeBadge).not.toBeNull();
    expect(codeBadge?.className).not.toContain('bg-emerald-600');

    const leftContainer = branchBtn?.parentElement;
    expect(leftContainer?.className).toContain('flex-1');
    expect(leftContainer?.className).toContain('min-w-0');
    expect(leftContainer?.className).toContain('overflow-hidden');
  });
});
