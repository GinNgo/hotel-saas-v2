import { expect, Page, test } from '@playwright/test';

export function fixture(name: string): string {
  const value = process.env[name];
  test.skip(!value, `BLOCKED: missing ${name}; supply an approved test fixture, never production data.`);
  return value!;
}

export function allowMutation(): void {
  test.skip(process.env['E2E_ALLOW_MUTATIONS'] !== 'true', 'BLOCKED: E2E_ALLOW_MUTATIONS=true requires an approved disposable test dataset.');
}

// Mirror TokenStorageService.resolveActiveStorage. Never mix a tab session with an older
// persisted context or return a credential to the test runner unless explicitly requested.
export async function activeSessionItem(page: Page, key: string): Promise<string | null> {
  return page.evaluate(item => {
    const storage = sessionStorage.getItem('hotel_saas_access_token') ? sessionStorage : localStorage;
    return storage.getItem(item);
  }, key);
}

export async function login(page: Page, role: string, returnUrl?: string, rememberMe = false): Promise<void> {
  const email = fixture(`E2E_${role}_EMAIL`);
  const password = fixture(`E2E_${role}_PASSWORD`);
  const portal = role === 'GUEST' ? 'guest' : 'admin';
  const query = returnUrl ? `portal=${portal}&returnUrl=${encodeURIComponent(returnUrl)}` : `portal=${portal}`;
  await page.goto(`/auth/login?${query}`);
  await page.locator('[formControlName="email"]').fill(email);
  await page.locator('#password, [formControlName="password"] input').first().fill(password);
  await page.getByTestId('login-remember-me').setChecked(rememberMe);
  let result!: Awaited<ReturnType<Page['waitForResponse']>>;
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = page.waitForResponse(r => r.url().includes('/api/auth/login') && r.request().method() === 'POST');
    await page.locator('button[type="submit"]').click();
    result = await response;
    if (result.status() !== 429) break;
    const retryAfterSec = Number(result.headers()['retry-after'] || '10');
    await page.waitForTimeout(Math.min(Math.max(retryAfterSec, 2), 20) * 1000);
  }
  expect(result.ok(), `POST /api/auth/login returned HTTP ${result.status()}`).toBeTruthy();
  const auth = await result.json() as {
    user?: { globalRole?: string };
  };
  // Owners can receive the list of branches after login. A unique main branch
  // may also be selected automatically, even with multiple memberships.
  const dialog = page.getByRole('dialog', { name: 'Chọn chi nhánh làm việc' });
  await expect.poll(async () => !/\/auth\/login/.test(page.url()) || await dialog.isVisible(),
    { message: 'Login must navigate or ask for a branch' }).toBe(true);
  if (await dialog.isVisible()) {
    const targetBtn = role === 'OWNER'
      ? dialog.getByRole('button', { name: /Tổng quan toàn chuỗi/ }).first()
      : dialog.getByRole('button').filter({ hasText: fixture(`E2E_${role}_BRANCH_NAME`) }).first();
    for (let attempt = 0; attempt < 3; attempt++) {
      const switchRespPromise = page.waitForResponse(
        r => r.url().includes('/api/auth/switch-context') && r.request().method() === 'POST',
        { timeout: 15_000 }
      ).catch(() => null);
      await targetBtn.click();
      const switchResp = await switchRespPromise;
      if (!switchResp || switchResp.status() !== 429) break;
      const retryAfterSec = Number(switchResp.headers()['retry-after'] || '10');
      await page.waitForTimeout(Math.min(Math.max(retryAfterSec, 2), 20) * 1000);
    }
  }
  await expect(page).not.toHaveURL(/\/auth\/login/);
  await expect.poll(() => page.evaluate(persistent => {
    const expected = persistent ? localStorage : sessionStorage;
    const other = persistent ? sessionStorage : localStorage;
    return ['hotel_saas_access_token', 'hotel_saas_refresh_token'].every(
      key => Boolean(expected.getItem(key)) && other.getItem(key) === null
    );
  }, rememberMe), { message: 'Store the token pair only in the selected login storage' }).toBe(true);
  if (auth.user?.globalRole === 'TenantStaff') {
    await expect.poll(() => page.evaluate(() => {
      const storage = sessionStorage.getItem('hotel_saas_access_token') ? sessionStorage : localStorage;
      const mode = storage.getItem('hotelsaas_context_mode');
      const tok = storage.getItem('hotel_saas_access_token');
      if (!tok) return false;
      try {
        const payload = JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { permissions?: string | string[] };
        const perms = typeof payload.permissions === 'string' ? JSON.parse(payload.permissions) : payload.permissions;
        return Boolean(mode) && Array.isArray(perms) && perms.length > 0;
      } catch {
        return false;
      }
    }), { timeout: 15_000 }).toBe(true);
  }
}

export async function token(page: Page): Promise<string> {
  const value = await activeSessionItem(page, 'hotel_saas_access_token');
  expect(value, 'Login must provide a real access token').toBeTruthy();
  return value!;
}

export async function expectMutation(page: Page, endpoint: string, action: () => Promise<void>): Promise<void> {
  const response = page.waitForResponse(r => r.url().includes(endpoint) && ['POST', 'PUT', 'PATCH'].includes(r.request().method()));
  await action();
  expect((await response).ok(), `Mutation ${endpoint} must succeed`).toBeTruthy();
}

export async function finishTestCheckout(page: Page): Promise<void> {
  allowMutation();
  const dialog = page.getByRole('dialog', { name: 'Trả phòng', exact: true });
  const cash = dialog.getByRole('radio', { name: 'Tiền mặt' });
  await expect(cash.or(dialog.getByText('Đã thanh toán đủ'))).toBeVisible();
  if (await cash.isVisible()) {
    await cash.check();
    await expectMutation(page, '/settle-and-check-out', () =>
      dialog.getByRole('button', { name: 'Thu tiền và trả phòng' }).click()
    );
  } else {
    await expectMutation(page, '/check-out', () =>
      dialog.getByRole('button', { name: 'Hoàn tất trả phòng' }).click()
    );
  }
}

export const BUSINESS_TIMEZONE = 'Asia/Ho_Chi_Minh';
export const DEFAULT_LOCAL_INVOICE_EMAIL = 'e2e.invoice.sink@example.test';

export interface WalkInSchedule {
  /** YYYY-MM-DD in Asia/Ho_Chi_Minh (matches backend DateOnly CheckInDate). */
  checkInDateIso: string;
  /** DD/MM/YYYY for PrimeNG p-datepicker input (dateFormat="dd/mm/yy"). */
  checkInDateDisplay: string;
  /** HH:mm in Asia/Ho_Chi_Minh within the 30-minute backend walk-in tolerance. */
  checkInTime: string;
  /** YYYY-MM-DD (next calendar day in Asia/Ho_Chi_Minh, handles month/year rollover). */
  checkOutDateIso: string;
  /** DD/MM/YYYY for PrimeNG p-datepicker input (dateFormat="dd/mm/yy"). */
  checkOutDateDisplay: string;
  /** Standard checkout time HH:mm on checkOutDate. */
  checkOutTime: string;
  /** ISO-8601 UTC start instant for assertions and diagnostics. */
  startAtUtc: string;
  /** ISO-8601 UTC end instant for assertions and diagnostics. */
  endAtUtc: string;
}

/**
 * Computes a deterministic walk-in overnight schedule anchored to Asia/Ho_Chi_Minh (+07:00),
 * independent of host OS timezone (UTC CI runners or local workstations).
 *
 * Keeps checkInDate on "today" in Vietnam business time with checkInTime set to the current
 * Vietnam minute so:
 *  - StartAtUtc is always >= UtcNow - 30 minutes (backend CalculateQuoteQueryValidator rule)
 *  - CheckInDate matches StartAtUtc in Asia/Ho_Chi_Minh (ERR_DATE_TIMEZONE_MISMATCH rule)
 *  - CheckOutDate is strictly next calendar day (month-end / leap-year / year-end safe)
 *  - Walk-in remains immediately eligible for check-in on today's date even near 23:55.
 */
export function buildWalkInSchedule(now: Date = new Date()): WalkInSchedule {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const year = Number(get('year'));
  const month = Number(get('month'));
  const day = Number(get('day'));
  const hour = get('hour').padStart(2, '0');
  const minute = get('minute').padStart(2, '0');

  const pad2 = (n: number): string => String(n).padStart(2, '0');
  const checkInDateIso = `${year}-${pad2(month)}-${pad2(day)}`;
  const checkInDateDisplay = `${pad2(day)}/${pad2(month)}/${year}`;
  const checkInTime = `${hour}:${minute}`;

  // Calendar-safe next-day calculation using UTC date arithmetic (no host TZ drift)
  const nextDayUtc = new Date(Date.UTC(year, month - 1, day + 1));
  const outYear = nextDayUtc.getUTCFullYear();
  const outMonth = nextDayUtc.getUTCMonth() + 1;
  const outDay = nextDayUtc.getUTCDate();
  const checkOutDateIso = `${outYear}-${pad2(outMonth)}-${pad2(outDay)}`;
  const checkOutDateDisplay = `${pad2(outDay)}/${pad2(outMonth)}/${outYear}`;
  const checkOutTime = '12:00';

  const startAtUtc = new Date(`${checkInDateIso}T${checkInTime}:00+07:00`).toISOString();
  const endAtUtc = new Date(`${checkOutDateIso}T${checkOutTime}:00+07:00`).toISOString();

  return {
    checkInDateIso,
    checkInDateDisplay,
    checkInTime,
    checkOutDateIso,
    checkOutDateDisplay,
    checkOutTime,
    startAtUtc,
    endAtUtc,
  };
}

export interface InvoiceEmailTestConfig {
  expectSmtpDelivery: boolean;
  recipientEmail: string;
  isConfiguredFromEnv: boolean;
}

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NON_ROUTABLE_TEST_DOMAIN_REGEX = /\.(test|invalid|localhost|example)$/i;

/**
 * Resolves W9-04 invoice email verification mode and recipient safely:
 * - Local mode (E2E_EXPECT_SMTP_DELIVERY !== 'true'): allows RFC 2606 .test sink by default
 *   (or custom E2E_INVOICE_EMAIL if provided) and verifies preview + API 200 + PDF generation only.
 * - Real SMTP mode (E2E_EXPECT_SMTP_DELIVERY === 'true'): strictly requires an approved,
 *   routable E2E_INVOICE_EMAIL inbox; never falls back to .test placeholder addresses.
 */
export function resolveInvoiceEmailConfig(
  env: Record<string, string | undefined> = process.env
): InvoiceEmailTestConfig {
  const expectSmtpDelivery = env['E2E_EXPECT_SMTP_DELIVERY'] === 'true';
  const configured = (env['E2E_INVOICE_EMAIL'] ?? '').trim();

  if (expectSmtpDelivery) {
    const isValid = BASIC_EMAIL_REGEX.test(configured);
    const domain = configured.split('@')[1] ?? '';
    const isNonRoutable = NON_ROUTABLE_TEST_DOMAIN_REGEX.test(domain);
    test.skip(
      !configured || !isValid || isNonRoutable,
      'BLOCKED: E2E_EXPECT_SMTP_DELIVERY=true requires a valid approved E2E_INVOICE_EMAIL test inbox (no .test fallback).'
    );
    return {
      expectSmtpDelivery: true,
      recipientEmail: configured,
      isConfiguredFromEnv: true,
    };
  }

  if (configured && BASIC_EMAIL_REGEX.test(configured)) {
    return {
      expectSmtpDelivery: false,
      recipientEmail: configured,
      isConfiguredFromEnv: true,
    };
  }

  return {
    expectSmtpDelivery: false,
    recipientEmail: DEFAULT_LOCAL_INVOICE_EMAIL,
    isConfiguredFromEnv: false,
  };
}
