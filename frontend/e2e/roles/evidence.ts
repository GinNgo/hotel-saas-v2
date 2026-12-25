import { expect, test, type APIResponse, type Page } from '@playwright/test';
import { appendFileSync } from 'node:fs';
import { activeSessionItem, fixture, login } from '../support';

// Keep URLs with query strings, guest data, auth headers and session recordings out of the evidence.
const ownerOperations = process.env['E2E_OWNER_OPERATIONS'] === 'true';
export const extended = process.env['E2E_EXTENDED_ROLES'] === 'true';
export const simulatedGuestWarning = process.env['E2E_UI_REHEARSAL'] === 'true' &&
  process.env['E2E_SIMULATE_REC07'] === 'true';
const roles = {
  REC: [1, 2, 3, 4, 5, ...(extended ? [6, 7] : simulatedGuestWarning ? [7] : []), 8, 9],
  CS: [
    1,
    2,
    3,
    ...(extended ? [4, 5] : []),
    6,
    7,
    8,
    9,
    10,
    ...(ownerOperations || extended ? [11] : []),
  ],
  HK: [
    ...(ownerOperations ? [2, 4, 5, 6, 8] : [1, 2, 3, 4, 5, 8, 9]),
    ...(extended ? [7] : []),
    ...(extended && !ownerOperations ? [6] : []),
  ],
};
const cases = Object.entries(roles).flatMap(([role, ids]) =>
  ids.map((id) => 'UAT-' + role + '-' + String(id).padStart(2, '0')),
);

type RoleLog = {
  capture(page: Page, id: string): Promise<void>;
  finish(id: string, result: 'PASS' | 'FAIL' | 'BLOCKED', start: number): void;
  probe(page: Page, response: APIResponse, method: string): void;
};
const pageLog = new WeakMap<Page, RoleLog>();

export async function signIn(
  page: Page,
  role: 'Receptionist' | 'Manager' | 'Housekeeper' | 'Owner',
) {
  await login(page, role.toUpperCase());
  const propertyId = fixture('E2E_PROPERTY_ID');
  if (
    role === 'Owner' &&
    (await activeSessionItem(page, 'hotel_saas_active_property_id')) !== propertyId
  ) {
    await page.getByTestId('admin-branch-switcher-btn').click();
    const dialog = page.getByRole('dialog', { name: /Chọn chi nhánh làm việc/ });
    const choice = dialog.getByRole('button').filter({ hasText: fixture('E2E_OWNER_BRANCH_NAME') });
    await choice.click();
    await expect(dialog).toBeHidden();
  }
  await expect
    .poll(() => activeSessionItem(page, 'hotel_saas_active_property_id'))
    .toBe(propertyId);
  await expect.poll(() => activeSessionItem(page, 'hotelsaas_context_mode')).toBe('branch');
  // Fail before creating a reservation if a fixture logs in with a different scope.
  const member = await page.evaluate(
    ({ propertyId, role }) => {
      const storage = sessionStorage.getItem('hotel_saas_access_token')
        ? sessionStorage
        : localStorage;
      const list = JSON.parse(storage.getItem('hotel_saas_memberships') || '[]') as {
        propertyId: string | null;
        staffRole: string;
      }[];
      return list.some(
        (m) =>
          (m.propertyId === propertyId || (role === 'Owner' && !m.propertyId)) &&
          m.staffRole === role,
      );
    },
    { propertyId, role },
  );
  expect(member, 'Expected a matching branch membership for ' + role).toBe(true);
}

export function roleStep<T>(page: Page, id: string, body: () => Promise<T>): Promise<T> {
  const log = pageLog.get(page);
  if (!log) throw new Error('No role evidence for page');
  return test.step(id, async () => {
    const startedAt = Date.now();
    try {
      const value = await body();
      if (hasDetailShot.get(page) !== id) await log.capture(page, id);
      log.finish(id, 'PASS', startedAt);
      return value;
    } catch (error) {
      log.finish(id, test.info().expectedStatus === 'skipped' ? 'BLOCKED' : 'FAIL', startedAt);
      throw error;
    }
  });
}

const hasDetailShot = new WeakMap<Page, string>();
export async function detailShot(page: Page, id: string) {
  const log = pageLog.get(page);
  if (!log) throw new Error('No evidence for this role');
  await log.capture(page, id);
  hasDetailShot.set(page, id);
}

export function probe(page: Page, response: APIResponse, method = 'GET') {
  pageLog.get(page)?.probe(page, response, method);
}

export function roleEvidence(baseURL: string) {
  const info = test.info();
  const path = info.outputPath('role-evidence.jsonl');
  const origin = new URL(baseURL).origin;
  const record = (event: object) => {
    appendFileSync(path, JSON.stringify({ timeUtc: new Date().toISOString(), ...event }) + '\n');
  };
  const simulated = process.env['E2E_UI_REHEARSAL'] === 'true';
  if (simulated && new URL(origin).hostname !== '127.0.0.1')
    throw new Error('Simulation requires loopback');
  const pending = new Set(cases);
  const rolesByPage = new Map<Page, string>();
  record({
    origin,
    cases,
    housekeepingActor: ownerOperations ? 'Owner' : 'Housekeeper',
    type: simulated ? 'local-build-mocked-api' : 'automated-rehearsal',
  });

  function logHttp(
    role: string,
    method: string,
    url: string,
    status: number,
    correlation?: string,
  ) {
    const target = new URL(url);
    if (target.origin !== origin || !/^\/(api|health)\//.test(target.pathname)) return;
    const route = target.pathname.replace(/\/[0-9a-f-]{32,36}(?=\/|$)/gi, '/:id');
    const correlationId =
      correlation && /^(req|cli)-[a-z0-9-]{1,80}$/i.test(correlation) ? correlation : null;
    // Limit path components to known operations, even for failed requests.
    const operation = route.split('/').slice(0, 3).join('/');
    const group =
      /^\/(health\/(live|ready)|api\/(auth|properties|quotes|guests|rooms|room-types|reservations|payments|cashier-shifts|housekeeping|invoices|public|locations))$/.test(
        operation,
      )
        ? operation
        : '/api/other';
    const endpoint =
      /^\/api\/(auth\/(login|switch-context)|cashier-shifts\/(open|current|history|:id\/close)|quotes\/calculate|reservations\/(availability|:id\/(check-in|check-out|folio|cancel|cancellation-preview|smart-lock\/(regenerate|revoke)))|payments\/refunds(\/:id(\/(approve|confirm-payout))?)?|guests\/(history|notes)|smart-locks\/(devices(\/:id(\/test)?)?|access-logs)|housekeeping\/:id\/(start|complete|claim))$/.test(
        route,
      )
        ? route
        : group;
    record({ role, method, endpoint, status, correlationId });
  }

  return {
    watch(page: Page, role: 'REC' | 'CS' | 'HK') {
      rolesByPage.set(page, role);
      pageLog.set(page, this);
      page.on('response', (response) => {
        logHttp(
          role,
          response.request().method(),
          response.url(),
          response.status(),
          response.headers()['x-correlation-id'],
        );
      });
    },
    probe(page: Page, response: APIResponse, method: string) {
      logHttp(
        rolesByPage.get(page)!,
        method,
        response.url(),
        response.status(),
        response.headers()['x-correlation-id'],
      );
    },
    async capture(page: Page, id: string) {
      if (
        (simulated && process.env['E2E_UI_SCREENSHOTS'] === 'true') ||
        (!simulated && extended && process.env['E2E_ROLE_SCREENSHOTS'] === 'true')
      ) {
        await page.screenshot({
          path: info.outputPath(id + '.png'),
          animations: 'disabled',
          fullPage: true,
          maskColor: '#94a3b8',
          mask: [
            page.locator(
              'input[type="password"],input[type="tel"],input[type="email"],[data-testid="pms-smartlock-pin-value"],[data-testid="gp-idnumber"],[data-testid="gp-email"],[data-testid="gp-phone"],#invoice-modal-email-input,#guest-search-input,img[src*="qr"],canvas',
            ),
            page.getByText(/@\w+\./i).filter({ visible: true }),
          ],
          timeout: 5000,
        });
      }
    },
    finish(id: string, result: 'PASS' | 'FAIL' | 'BLOCKED', start: number) {
      if (!pending.delete(id)) throw new Error('Duplicate or unknown case ' + id);
      record({ id, result, durationMs: Date.now() - start });
    },
    health(response: APIResponse) {
      logHttp(
        'preflight',
        'GET',
        response.url(),
        response.status(),
        response.headers()['x-correlation-id'],
      );
    },
    blocked(reason: string) {
      for (const id of pending) record({ id, result: 'BLOCKED', reason });
      pending.clear();
    },
    assertComplete() {
      expect([...pending], 'Missing role steps').toEqual([]);
    },
    async attach() {
      this.blocked('Prerequisite did not finish');
      await info.attach('role-evidence', { path, contentType: 'application/x-ndjson' });
    },
  };
}
