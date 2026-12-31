import { expect, test } from '@playwright/test';
import { fixture, login, token } from './support';

function resolveNonSuperAdminRole(): 'OWNER' | 'MANAGER' | 'RECEPTIONIST' {
  for (const role of ['OWNER', 'MANAGER', 'RECEPTIONIST'] as const) {
    if (process.env[`E2E_${role}_EMAIL`] && process.env[`E2E_${role}_PASSWORD`]) {
      return role;
    }
  }
  fixture('E2E_OWNER_EMAIL');
  return 'OWNER';
}

test('01 SuperAdmin /platform-monitoring UI & API smoke with zero 5xx or uncaught errors', async ({ page }) => {
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];
  const console5xxErrors: string[] = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (resp) => {
    const isRootHealthProbe = /^(https?:\/\/[^/]+)?\/health(\/(ready|live))?(\?|$)/i.test(resp.url());
    if (resp.status() >= 500 && !isRootHealthProbe) {
      serverErrors.push(`${resp.status()} ${resp.url()}`);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /\b5\d{2}\b/.test(msg.text())) {
      console5xxErrors.push(msg.text());
    }
  });

  await login(page, 'SUPERADMIN');
  await page.goto('/platform-monitoring');
  await expect(page).toHaveURL(/\/platform-monitoring/);

  // Single visible <h1> heading
  const h1 = page.locator('h1');
  await expect(h1).toHaveCount(1);
  await expect(h1).toBeVisible();

  // WCAG 2.5.3: include both the translated label and the visible badge.
  const monitoringLink = page.getByTestId('sidebar-platform-monitoring-link');
  await expect(monitoringLink).toBeVisible();
  const labels = monitoringLink.locator('span');
  await expect(labels).toHaveText([/\S+/, '4-Tier']);
  const visibleName = (await labels.allInnerTexts()).map(text => text.trim()).join(' ');
  await expect(monitoringLink).toHaveText(visibleName);
  await expect(monitoringLink).toHaveAccessibleName(visibleName);

  // Open on-demand details before checking the five service rows.
  const healthToggle = page.getByTestId('mon-health-toggle');
  await expect(healthToggle).toHaveAttribute('aria-expanded', 'false');
  await healthToggle.click();
  await expect(healthToggle).toHaveAttribute('aria-expanded', 'true');
  for (const cardLabel of [/PostgreSQL/i, /Cache/i, /Firebase/i, /SMTP/i, /SePay/i]) {
    await expect(page.getByTestId('mon-infra-cards-grid').getByText(cardLabel).first()).toBeVisible();
  }

  await healthToggle.click();

  // 4-tier Clean Architecture trace section
  await expect(page.getByTestId('mon-trace-search-input')).toBeVisible();
  await expect(page.getByTestId('mon-trace-search-btn')).toBeVisible();

  // HTTP metrics, SePay 24h & Gemini AI section
  await expect(page.getByText(/P95|Lưu lượng HTTP/i).first()).toBeVisible();
  await expect(page.getByTestId('mon-ai-quota-panel').getByRole('heading', { name: /Gemini/i })).toBeVisible();

  // Direct API smoke verification with SuperAdmin token
  const bearer = await token(page);
  for (const endpoint of [
    '/api/platform/monitoring/health',
    '/api/platform/monitoring/traces?minutes=60&limit=20',
    '/api/platform/monitoring/overview?minutes=60'
  ]) {
    const resp = await page.request.get(endpoint, {
      headers: { Authorization: `Bearer ${bearer}` }
    });
    expect(resp.status(), `SuperAdmin GET ${endpoint} must return HTTP 200`).toBe(200);
  }

  expect(pageErrors, `Unexpected uncaught page errors: ${pageErrors.join('; ')}`).toEqual([]);
  expect(serverErrors, `Unexpected HTTP 5xx responses: ${serverErrors.join('; ')}`).toEqual([]);
  expect(console5xxErrors, `Unexpected console 5xx errors: ${console5xxErrors.join('; ')}`).toEqual([]);
});

test('02 Fail-closed RBAC denies anonymous (401) and non-SuperAdmin staff (403) on /platform-monitoring', async ({
  page,
  request
}) => {
  // Anonymous API calls must fail closed with HTTP 401
  for (const endpoint of [
    '/api/platform/monitoring/health',
    '/api/platform/monitoring/traces',
    '/api/platform/monitoring/overview'
  ]) {
    const anonResp = await request.get(endpoint);
    expect(anonResp.status(), `Anonymous GET ${endpoint} must return 401`).toBe(401);
  }

  const anonTelemetryResp = await request.post('/api/platform/monitoring/client-errors', {
    data: { message: 'Unauthenticated probe' }
  });
  expect(anonTelemetryResp.status(), 'Anonymous POST client-errors must return 401').toBe(401);

  // Non-SuperAdmin staff must be redirected to /forbidden and receive HTTP 403 on all monitoring APIs
  const staffRole = resolveNonSuperAdminRole();
  await login(page, staffRole);

  await page.goto('/platform-monitoring');
  await expect(page).toHaveURL(/\/forbidden/);

  const staffBearer = await token(page);
  for (const endpoint of [
    '/api/platform/monitoring/health',
    '/api/platform/monitoring/traces',
    '/api/platform/monitoring/overview'
  ]) {
    const denied = await page.request.get(endpoint, {
      headers: { Authorization: `Bearer ${staffBearer}` }
    });
    expect(denied.status(), `${staffRole} GET ${endpoint} must return 403`).toBe(403);
  }
});
