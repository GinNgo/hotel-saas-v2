import { Page, Route } from '@playwright/test';

export const propertyId = '00000000-0000-4000-8000-000000001042';
export const lan = '00000000-0000-4000-8000-000000000001';
export const huy = '00000000-0000-4000-8000-000000000002';
export const minh = '00000000-0000-4000-8000-000000000003';
const tenantId = '00000000-0000-4000-8000-000000000004';
const flags = {
  chat: true,
  images: true,
  history: true,
  support: true,
  voice: true,
  handover: true,
};
type Role = 'Customer' | 'TenantStaff' | 'SuperAdmin';

export function ok(route: Route, data: unknown) {
  return route.fulfill({ json: { success: true, data } });
}

/** Install before navigation. No account, chat or call action can reach a live API. */
export async function mockExperience(page: Page, overrides: Partial<typeof flags> = {}) {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/experience/features') return ok(route, { ...flags, ...overrides });
    if (url.pathname.startsWith('/api/')) return ok(route, []);
    if (url.pathname.startsWith('/hubs/')) return route.fulfill({ status: 503 });
    if (route.request().isNavigationRequest() || url.origin === new URL(page.url()).origin) {
      return route.continue();
    }
    return route.abort();
  });
}

/** Client-side fixture only. This synthetic session has no server credentials. */
export async function asUser(page: Page, globalRole: Role, id: string, fullName: string) {
  const staff = globalRole === 'TenantStaff';
  const claims = {
    sub: id,
    email: id + '@example.test',
    fullName,
    globalRole,
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...(staff ? { tenantId, propertyId, scope: 'Property', roleName: 'Receptionist' } : {}),
  };
  const member = {
    tenantId,
    propertyId,
    roleName: 'Receptionist',
    propertyName: 'Hải Vân',
    propertyCode: 'HV',
  };
  const token = 'mock.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.fixture';
  await page.addInitScript(
    ({ token, member, staff }) => {
      if (window !== window.top) return;
      sessionStorage.setItem('hotel_saas_access_token', token);
      if (staff) {
        sessionStorage.setItem('hotel_saas_memberships', JSON.stringify([member]));
        sessionStorage.setItem('hotel_saas_active_property_id', member.propertyId);
        sessionStorage.setItem('hotelsaas_context_mode', 'branch');
      }
    },
    { token, member, staff },
  );
}
