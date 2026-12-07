import { expect, test } from '@playwright/test';
import { allowMutation, login } from './support';

/**
 * Week 09 Operations E2E — Foundation-Independent Active Flows.
 *
 * Active right now (no Week 9 Foundation entities required):
 * - FLOW W9-04: Global A4 Invoice Print Preview Modal (<app-invoice-print-modal>) + POST /api/invoices/send-email
 * - FLOW W9-05: Mobile Responsive 375x812 across /housekeeping, /rooms, /payments, /guests (plus /reservations & /booking)
 *
 * Foundation-pending flows (W9-01 CashierShift, W9-02 GuestProfile DB, W9-03 SmartLockDevice/AccessLog)
 * are kept outside the active Playwright suite until An merges `chore/week9-foundation` so zero tests are skipped.
 */
test.describe('Week 09 Operations — Independent Flows (W9-04 & W9-05)', () => {
  test('W9-04 Global A4 Invoice Print Preview Modal & POST /api/invoices/send-email (PDF verified, zero real SMTP)', async ({ page }) => {
    allowMutation();
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await login(page, 'RECEPTIONIST');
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
    await emailInput.fill('e2e.invoice.sink@example.test');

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
    expect(payload.recipientEmail).toBe('e2e.invoice.sink@example.test');
    expect(payload.invoiceNumber).toBeTruthy();
    // Level 3: PDF attachment bytes generated
    expect(payload.hasPdfAttachment, 'Level 3: Invoice PDF attachment must be generated').toBe(true);
    // Level 4/5: Honest SMTP transport check — assert true ONLY when explicit test mail sink is enabled
    if (process.env['E2E_EXPECT_SMTP_DELIVERY'] === 'true') {
      expect(payload.sent, 'Level 4: SMTP transport must accept the message when test sink is configured').toBe(true);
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

    await page.setViewportSize({ width: 375, height: 812 });
    await login(page, 'MANAGER', '/housekeeping');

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
