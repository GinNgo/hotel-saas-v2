import { expect, test } from '@playwright/test';
import { allowMutation, login, resolveInvoiceEmailConfig } from './support';

/**
 * Week 09 Operations E2E — Full End-to-End Flows (W9-01 .. W9-05).
 *
 * - FLOW W9-01: CashierShift Open -> Live Expected Cash -> Close & Reconciliation (/payments & /api/cashier-shifts)
 * - FLOW W9-02: GuestProfile DB CRM Update (CCCD/Nationality/Blacklist) & Warning Badge (/guests & /api/guests)
 * - FLOW W9-03: SmartLockDevice Upsert, TestConnection & MaskedPin-only AccessLog (/rooms & /api/smart-locks)
 * - FLOW W9-04: Global A4 Invoice Print Preview Modal (<app-invoice-print-modal>) + POST /api/invoices/send-email
 * - FLOW W9-05: Mobile Responsive 375x812 across /housekeeping, /rooms, /payments, /guests (plus /reservations & /booking)
 */
test.describe('Week 09 Operations — End-to-End Suite (W9-01 .. W9-05)', () => {
  test('W9-01 CashierShift Open, Live Expected Cash Reconciliation & Close Shift', async ({ page }) => {
    allowMutation();
    // Use a role holding PAYMENTS:Update per official RBAC matrix (MANAGER by default, overridable via E2E_CASHIER_ROLE)
    const cashierRole = process.env['E2E_CASHIER_ROLE'] || 'MANAGER';
    await login(page, cashierRole);
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    await page.goto('/payments');
    await expect(page).toHaveURL(/\/payments/);

    // Ensure CashierShift panel is live (no prototype banner)
    await expect(page.getByTestId('cashier-shift-prototype-banner')).toHaveCount(0);
    const statusBadge = page.getByTestId('shift-status-badge');
    await expect(statusBadge).toBeVisible({ timeout: 15_000 });

    // Open a shift if not already open
    const openBtn = page.getByTestId('open-shift-btn');
    if (await openBtn.isVisible()) {
      await page.getByTestId('opening-float-input').fill('1500000');
      const openResponsePromise = page.waitForResponse(
        (r) => r.url().includes('/api/cashier-shifts/open') && r.request().method() === 'POST'
      );
      await openBtn.click();
      const openRes = await openResponsePromise;
      expect(openRes.status(), 'POST /api/cashier-shifts/open must return 201').toBe(201);
    }

    await expect(page.getByTestId('expected-cash-value')).toBeVisible({ timeout: 15_000 });

    // Open close shift modal and reconcile drawer
    await page.getByTestId('open-close-modal-btn').click();
    await expect(page.getByTestId('close-shift-modal')).toBeVisible();
    await expect(page.getByTestId('computed-variance-value')).toBeVisible();

    const closeResponsePromise = page.waitForResponse(
      (r) => /\/api\/cashier-shifts\/[^/]+\/close/.test(r.url()) && r.request().method() === 'POST'
    );
    await page.getByTestId('confirm-close-shift-btn').click();
    const closeRes = await closeResponsePromise;
    expect(closeRes.status(), 'POST /api/cashier-shifts/{id}/close must return 200').toBe(200);

    await expect(page.getByTestId('close-shift-modal')).toBeHidden();
    expect(consoleErrors, 'No console errors during CashierShift flow').toEqual([]);
  });

  test('W9-02 GuestProfile DB CRM Persistence & Blacklist Warning Badge', async ({ page }) => {
    allowMutation();
    await login(page, 'MANAGER');
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    await page.goto('/guests');
    await expect(page).toHaveURL(/\/guests/);

    // Open first guest detail modal
    const historyBtn = page.getByRole('button', { name: /Lịch sử/i }).first();
    await expect(historyBtn).toBeVisible({ timeout: 15_000 });
    await historyBtn.click();

    await expect(page.getByTestId('guest-profile-prototype-banner')).toHaveCount(0);
    await expect(page.getByTestId('gp-fullname')).toBeVisible({ timeout: 15_000 });

    await page.getByTestId('gp-idtype').selectOption('CCCD');
    await page.getByTestId('gp-idnumber').fill('079200012345');
    await page.getByTestId('gp-nationality').fill('Việt Nam');

    const blacklistCheckbox = page.getByTestId('gp-blacklist-checkbox');
    if (!(await blacklistCheckbox.isChecked())) {
      await blacklistCheckbox.check();
    }
    await expect(page.getByTestId('blacklist-warning-banner')).toBeVisible();

    const savePromise = page.waitForResponse(
      (r) => (r.url().includes('/api/guests/profile') || r.url().includes('/api/guests/notes')) && r.request().method() === 'PUT'
    );
    await page.getByTestId('gp-save-btn').click();
    const saveRes = await savePromise;
    expect(saveRes.status(), 'PUT /api/guests/profile must return 200').toBe(200);

    // Close modal and verify Blacklist badge appears in directory
    await page.getByLabel('Đóng chi tiết khách hàng').click();
    await expect(page.getByTestId('guest-blacklist-badge').first()).toBeVisible({ timeout: 10_000 });
    expect(consoleErrors, 'No console errors during GuestProfile CRM flow').toEqual([]);
  });

  test('W9-03 SmartLockDevice Upsert, TestConnection & MaskedPin-only AccessLog', async ({ page }) => {
    allowMutation();
    await login(page, 'MANAGER');
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    await page.goto('/rooms');
    await expect(page).toHaveURL(/\/rooms/);

    const expandRoomBtn = page.getByRole('button', { name: /Xem thao tác phòng/i }).first();
    await expect(expandRoomBtn).toBeVisible({ timeout: 15_000 });
    await expandRoomBtn.click();
    const smartLockBtn = page.locator('[data-testid="room-smartlock-btn"]:visible').first();
    await expect(smartLockBtn).toBeVisible({ timeout: 15_000 });
    await smartLockBtn.click();

    await expect(page.getByTestId('smart-lock-drawer-overlay')).toBeVisible();
    await expect(page.getByTestId('smart-lock-prototype-banner')).toHaveCount(0);

    await page.getByTestId('sl-device-code').fill('MOCK-E2E-101');
    await page.getByTestId('sl-provider').selectOption('MockVirtual');
    await page.getByTestId('sl-battery').fill('88');

    const upsertPromise = page.waitForResponse(
      (r) => r.url().includes('/api/smart-locks/devices') && r.request().method() === 'PUT'
    );
    await page.getByTestId('sl-save-btn').click();
    const upsertRes = await upsertPromise;
    expect(upsertRes.status(), 'PUT /api/smart-locks/devices must return 200').toBe(200);

    const testPromise = page.waitForResponse(
      (r) => /\/api\/smart-locks\/devices\/[^/]+\/test/.test(r.url()) && r.request().method() === 'POST'
    );
    await page.getByTestId('sl-test-btn').click();
    const testRes = await testPromise;
    expect(testRes.status(), 'POST /api/smart-locks/devices/{roomId}/test must return 200').toBe(200);

    await expect(page.getByTestId('sl-test-result')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('sl-simulated-badge')).toBeVisible();
    await expect(page.getByTestId('sl-access-log-table')).toBeVisible();
    const tableText = await page.getByTestId('sl-access-log-table').innerText();
    expect(tableText).toContain('TestConnection');
    expect(tableText).toContain('******');

    await page.getByTestId('close-smart-lock-drawer-btn').click();
    await expect(page.getByTestId('smart-lock-drawer-overlay')).toBeHidden();
    expect(consoleErrors, 'No console errors during SmartLock flow').toEqual([]);
  });
  test('W9-04 Global A4 Invoice Print Preview Modal & POST /api/invoices/send-email (configurable SMTP mode)', async ({ page }) => {
    allowMutation();
    const emailConfig = resolveInvoiceEmailConfig();
    await login(page, 'RECEPTIONIST');
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    await page.goto('/reservations');
    await expect(page).toHaveURL(/\/reservations/);

    // Filter to CheckedOut reservations so the row-level "In hóa đơn" button is directly visible
    const statusFilter = page.getByLabel('Lọc đặt phòng theo trạng thái');
    await expect(statusFilter).toBeVisible({ timeout: 15_000 });
    await statusFilter.selectOption({ label: 'Đã trả phòng' });

    const printBtn = page.getByRole('button', { name: /In hóa đơn/i }).first();
    await expect(printBtn).toBeVisible({ timeout: 15_000 });
    await printBtn.click();

    const modalDialog = page.locator('#invoice-print-modal-backdrop [role="dialog"]');
    await expect(modalDialog).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#invoice-print-modal-sheet')).toBeVisible({ timeout: 15_000 });

    const sheetText = (await page.locator('#invoice-print-modal-sheet').innerText()).trim();
    expect(sheetText.length).toBeGreaterThan(50);
    expect(sheetText).toMatch(/₫|VND|Tổng/i);

    await page.getByTestId('modal-toggle-email-btn').click();
    const emailInput = page.locator('#invoice-modal-email-input');
    await expect(emailInput).toBeVisible();
    await emailInput.fill(emailConfig.recipientEmail);

    const sendResponsePromise = page.waitForResponse(
      (r) => r.url().includes('/api/invoices/send-email') && r.request().method() === 'POST'
    );
    await page.getByTestId('modal-send-email-submit').click();
    const sendResponse = await sendResponsePromise;
    expect(sendResponse.status(), 'POST /api/invoices/send-email must return 200 OK').toBe(200);

    const rawBody = await sendResponse.json() as {
      data?: { sent?: boolean; hasPdfAttachment?: boolean; invoiceNumber?: string; recipientEmail?: string; message?: string };
      sent?: boolean;
      hasPdfAttachment?: boolean;
      invoiceNumber?: string;
      recipientEmail?: string;
      message?: string;
    };
    const payload = rawBody.data ?? rawBody;
    // Strict 5-level verification (never conflate API 200 with SMTP inbox delivery):
    // Level 1 (UI A4 Print Preview) & Level 2 (POST /api/invoices/send-email 200 OK) verified above.
    expect(payload.recipientEmail).toBe(emailConfig.recipientEmail);
    expect(payload.invoiceNumber).toBeTruthy();
    // Level 3: PDF attachment bytes generated
    expect(payload.hasPdfAttachment, 'Level 3: Invoice PDF attachment must be generated').toBe(true);
    // Level 4/5: Honest SMTP transport check — assert sent=true ONLY when explicit SMTP test inbox mode is enabled.
    // Note: In Mode B (expectSmtpDelivery=true), inbox delivery & PDF readability must still be confirmed in the target mailbox.
    if (emailConfig.expectSmtpDelivery) {
      expect(payload.sent, 'Level 4: SMTP transport must accept the message when E2E_EXPECT_SMTP_DELIVERY=true').toBe(true);
    } else {
      expect(payload.sent, 'Level 4: Local run without SMTP credentials must honestly return sent=false').toBe(false);
      expect(payload.message ?? '').toMatch(/SMTP/i);
    }

    // Close modal cleanly
    await page.locator('button[aria-label="Đóng xem trước hóa đơn"]').click();
    await expect(modalDialog).toBeHidden();
    expect(consoleErrors, 'No console errors during invoice preview/email').toEqual([]);
  });

  test('W9-05 Mobile Responsive 375x812 (zero horizontal overflow & zero unexpected 403) across Operations + B2C', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await login(page, 'MANAGER', '/housekeeping');

    const http403Urls: string[] = [];
    const severeConsoleErrors: string[] = [];

    page.on('response', (res) => {
      if (res.status() === 403) {
        http403Urls.push(`${res.status()} ${res.url()}`);
      }
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        severeConsoleErrors.push(msg.text());
      }
    });

    const routesToAudit = [
      '/housekeeping',
      '/rooms',
      '/payments',
      '/guests',
      '/reservations',
      '/booking'
    ];

    for (const route of routesToAudit) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1200);
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth
      }));
      expect(
        metrics.scrollWidth,
        `Route ${route} must not overflow horizontally at 375x812 (scrollWidth=${metrics.scrollWidth}, clientWidth=${metrics.clientWidth})`
      ).toBeLessThanOrEqual(metrics.clientWidth);
    }

    expect(http403Urls, 'Authorized Manager must not trigger unexpected HTTP 403 on operations pages').toEqual([]);
    expect(severeConsoleErrors, 'No console errors on mobile responsive audit').toEqual([]);
  });
});
