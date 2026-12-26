import { expect, test } from '@playwright/test';
import { allowMutation, fixture } from './support';
import { admitGuest, checkGuest, checkOut, checkReceptionAccess } from './roles/reception';
import { prepareDrawer, cashierShift, previewInvoice } from './roles/cashier';
import { prepareHousekeeping, turnover, confirmCleanRoom } from './roles/housekeeping';
import { prepareSimulatedLock, checkSimulatedLock, checkBlacklist } from './roles/extra-reception';
import { verifyTurnoverBuffer } from './roles/extra-buffer';
import { roleEvidence, extended, simulatedGuestWarning } from './roles/evidence';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });

// This is one stay. Preserve the handoffs and report each acceptance criterion as a step.
test.describe('Week 11 role rehearsal', () => {
  test.describe.configure({ retries: 0, timeout: 180_000 });

  test('Reception → cashier → checkout → housekeeping @role-handoff', async ({
    browser,
    page,
    baseURL,
    request,
  }) => {
    test.skip(
      process.env['E2E_ROLE_HANDOFF'] !== 'true',
      'Requires a dedicated test room and shift',
    );
    const evidence = roleEvidence(baseURL!);
    try {
      const ready = await request.get('/health/ready', { maxRedirects: 0, timeout: 15000 });
      evidence.health(ready);
      const status = await ready.json().catch(() => null);
      expect(status?.simulation === true, 'Verify which API is serving this test').toBe(
        process.env['E2E_UI_REHEARSAL'] === 'true',
      );
      if (
        ready.status() !== 200 ||
        status?.status !== 'ready' ||
        status?.database !== 'connected'
      ) {
        const reason =
          'GET /health/ready HTTP ' +
          ready.status() +
          (status?.database === 'unreachable'
            ? ', database unreachable'
            : ', readiness not confirmed');
        evidence.blocked(reason);
        test.skip(true, 'BLOCKED: ' + reason);
      }

      const owner = process.env['E2E_OWNER_OPERATIONS'] === 'true';
      if (extended) {
        expect(owner, 'Use a dedicated Housekeeper for all 29 cases').toBe(false);
        expect(process.env['E2E_UI_REHEARSAL']).not.toBe('true');
        expect(new URL(baseURL!).origin).toMatch(
          /^https:\/\/luxustay\.duckdns\.org$|^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/,
        );
      }
      const roles = ['RECEPTIONIST', 'MANAGER', owner ? 'OWNER' : 'HOUSEKEEPER'];
      const missing = [
        ...(owner ? ['E2E_OWNER_BRANCH_NAME'] : []),
        'E2E_PROPERTY_ID',
        'E2E_FORBIDDEN_PROPERTY_ID',
        'E2E_ROOM_TYPE',
        'E2E_ROOM_NUMBER',
        ...roles.flatMap((role) =>
          ['EMAIL', 'PASSWORD'].map((field) => 'E2E_' + role + '_' + field),
        ),
      ].filter((key) => !process.env[key]?.trim());
      if (missing.length) {
        evidence.blocked('Missing fixtures: ' + missing.join(', '));
        test.skip(true, 'BLOCKED: missing ' + missing.join(', '));
      }
      if (process.env['E2E_ALLOW_MUTATIONS'] !== 'true') evidence.blocked('Mutations disabled');
      allowMutation();
      const property = fixture('E2E_PROPERTY_ID');
      expect(fixture('E2E_FORBIDDEN_PROPERTY_ID')).not.toBe(property);
      fixture('E2E_ROOM_TYPE');
      fixture('E2E_ROOM_NUMBER');
      const users = roles.map((role) => {
        fixture('E2E_' + role + '_PASSWORD');
        return fixture('E2E_' + role + '_EMAIL')
          .trim()
          .toLowerCase();
      });
      expect(new Set(users).size).toBe(3);

      const cashier = await browser.newContext({ baseURL });
      const housekeeping = await browser.newContext({
        baseURL,
        viewport: { width: 375, height: 812 },
        hasTouch: true,
        isMobile: true,
      });
      try {
        const cashierPage = await cashier.newPage();
        const housekeepingPage = await housekeeping.newPage();
        evidence.watch(page, 'REC');
        evidence.watch(cashierPage, 'CS');
        evidence.watch(housekeepingPage, 'HK');
        let cleaner!: Awaited<ReturnType<typeof prepareHousekeeping>>;
        let warningError: unknown;
        const { code, room, id, totalAmount } = await admitGuest(
          page,
          async () => {
            await prepareDrawer(cashierPage);
            if (extended) await prepareSimulatedLock(cashierPage);
            cleaner = await prepareHousekeeping(housekeepingPage);
          },
          extended || simulatedGuestWarning
            ? async (key, stayId) => {
                try {
                  await checkBlacklist(page, key, stayId);
                } catch (error) {
                  // Continue to settle the stay only for the observed presentation defect.
                  if (
                    !(error instanceof Error) ||
                    !error.message.includes('Missing blacklist warning')
                  )
                    throw error;
                  warningError = error;
                }
              }
            : undefined,
        );
        await checkGuest(page, code);
        if (extended) {
          await checkSimulatedLock(page, cashierPage, code, id);
        }
        await cashierShift(cashierPage, code, id, totalAmount);
        const handoff = (beforeCleaning?: () => Promise<void>) =>
          turnover(housekeepingPage, room, cleaner, () => checkOut(page, code), beforeCleaning);
        if (extended) await verifyTurnoverBuffer(page, { id, code, room }, handoff);
        else await handoff();
        if (owner || extended) {
          await confirmCleanRoom(page, room);
          await previewInvoice(cashierPage, code, totalAmount);
        }
        await checkReceptionAccess(page);
        evidence.assertComplete();
        if (warningError) throw warningError;
      } finally {
        await Promise.all([cashier.close(), housekeeping.close()]);
      }
    } finally {
      await evidence.attach();
    }
  });
});
