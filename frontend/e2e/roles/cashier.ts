import { transferAndRefund } from './extra-cashier';
import { detailShot, probe, roleStep, signIn, extended } from './evidence';
import { expect, type Page } from '@playwright/test';
import type { CashierShiftDto } from '../../src/app/core/models/cashier-shift.model';
import type { FolioDto } from '../../src/app/core/models/payment.model';
import { allowMutation, token } from '../support';

const opening = 1_500_000;
const vnd = (amount: number) => `${amount.toLocaleString('vi-VN')} ₫`;

export async function prepareDrawer(page: Page): Promise<void> {
  const panel = page.locator('app-cashier-shift-panel');
  const badge = panel.getByTestId('shift-status-badge');
  const open = panel.getByTestId('open-shift-btn');
  const api = (path: string) =>
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === path && r.request().method() === 'GET',
    );
  await roleStep(page, 'UAT-CS-01', async () => {
    await signIn(page, 'Manager');
    const forbidden: string[] = [];
    page.on('response', (r) => {
      if (r.status() === 403) forbidden.push(new URL(r.url()).pathname);
    });
    const [current, history, payments] = await Promise.all([
      api('/api/cashier-shifts/current'),
      api('/api/cashier-shifts/history'),
      api('/api/payments'),
      page.goto('/payments'),
    ]);
    await expect(page).toHaveURL(/\/payments(?:\?|$)/);
    expect([current.status(), history.status(), payments.status()]).toEqual([200, 200, 200]);
    expect(await current.json()).toMatchObject({ data: { hasActiveShift: false } });
    await expect(badge).toHaveText('Chưa mở ca');
    await expect(open).toBeEnabled();
    await expect(panel.getByTestId('cashier-shift-prototype-banner')).toHaveCount(0);
    expect(forbidden).toEqual([]);
  });
}
/** Collect the full outstanding balance for the walk-in admitted by reception. */
export async function cashierShift(
  page: Page,
  code: string,
  id: string,
  totalAmount: number,
): Promise<void> {
  allowMutation();
  const panel = page.locator('app-cashier-shift-panel');
  const badge = panel.getByTestId('shift-status-badge');
  const drawer = panel.getByTestId('expected-cash-value');
  const open = panel.getByTestId('open-shift-btn');
  const modal = panel.getByTestId('close-shift-modal');
  const counted = modal.getByTestId('actual-cash-input');
  const close = modal.getByTestId('confirm-close-shift-btn');

  const api = (path: string, method = 'GET') =>
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === path && r.request().method() === method,
    );

  const shift = await roleStep(page, 'UAT-CS-02', async () => {
    await panel.getByTestId('opening-float-input').fill(String(opening));
    await panel.locator('#open-notes-input').fill(`Mở ca · ${code}`);
    const [response] = await Promise.all([api('/api/cashier-shifts/open', 'POST'), open.click()]);
    expect(response.status()).toBe(201);
    const { data } = (await response.json()) as { data: CashierShiftDto };
    expect(data).toMatchObject({
      status: 'Open',
      openingFloatVnd: opening,
      cashRevenueVnd: 0,
      expectedCashVnd: opening,
    });
    await expect(badge).toHaveText(`Đang mở ca (${data.shiftCode})`);
    await expect(drawer).toHaveText(vnd(opening));
    return data;
  });

  const expected = await roleStep(page, 'UAT-CS-03', async () => {
    // A desk open before this stay was created won't have its confirmation code cached.
    // Use the UUID accepted by the Folio API, then verify both identifiers and the amount.
    await page.getByRole('textbox', { name: /Tìm Folio theo mã đặt phòng/ }).fill(id);
    const [lookup] = await Promise.all([
      page.waitForResponse((r) =>
        /\/api\/reservations\/[^/]+\/folio$/.test(new URL(r.url()).pathname),
      ),
      page.getByRole('textbox', { name: /Tìm Folio theo mã đặt phòng/ }).press('Enter'),
    ]);
    expect(lookup.status()).toBe(200);
    const folio = (await lookup.json()) as FolioDto;
    expect(folio).toMatchObject({
      reservationId: id,
      totalAmount,
      confirmationCode: code,
      statusName: 'CheckedIn',
      paidAmount: 0,
    });
    const amount = folio.remainingBalance;
    expect(amount).toBeGreaterThan(0);
    expect(amount).toBe(folio.totalAmount);
    await expect(page.getByText(`Mã: ${code}`, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Tiền mặt$/ }).click();
    await page.getByRole('button', { name: 'Điền toàn bộ số dư' }).click();
    await expect(page.getByPlaceholder('Nhập số tiền...', { exact: true })).toHaveValue(
      String(amount),
    );
    const [payment] = await Promise.all([
      api('/api/payments', 'POST'),
      page.getByRole('button', { name: `Xác nhận thu ${vnd(amount)}` }).click(),
    ]);
    expect(payment.status()).toBe(201);
    expect(await payment.json()).toMatchObject({
      reservationId: folio.reservationId,
      amount,
      method: 'Cash',
      status: 'Completed',
    });
    const receipt = page.locator('#receipt-voucher-content');
    await expect(receipt).toContainText(folio.reservationId);
    await expect(receipt).toContainText(vnd(amount));
    await detailShot(page, 'UAT-CS-03');
    await page.getByRole('button', { name: 'Đóng phiếu xác nhận thu tiền' }).click();
    await expect(page.getByText('Đã tất toán', { exact: true })).toBeVisible();

    // Read persisted drawer totals independently of the receipt and folio.
    const [current] = await Promise.all([api('/api/cashier-shifts/current'), page.reload()]);
    expect(current.status()).toBe(200);
    const total = opening + amount;
    expect(await current.json()).toMatchObject({
      data: {
        hasActiveShift: true,
        shift: {
          id: shift.id,
          cashRevenueVnd: amount,
          cashRefundPayoutVnd: 0,
          expectedCashVnd: total,
        },
      },
    });
    await expect(drawer).toHaveText(vnd(total));
    return total;
  });

  if (extended) await transferAndRefund(page, id, shift, expected);

  await roleStep(page, 'UAT-CS-06', async () => {
    await expect(open).toHaveCount(0);
    const duplicate = await page.request.post('/api/cashier-shifts/open', {
      headers: { Authorization: `Bearer ${await token(page)}`, 'X-Property-Id': shift.propertyId },
      data: { openingFloatVnd: opening },
    });
    probe(page, duplicate, 'POST');
    expect(duplicate.status()).toBe(409);
    expect(await duplicate.json()).toMatchObject({ errorCode: 'ERR_CASHIER_SHIFT_ALREADY_OPEN' });
  });

  await roleStep(page, 'UAT-CS-07', async () => {
    await panel.getByTestId('open-close-modal-btn').click();
    await expect(modal.getByText(vnd(expected), { exact: true })).toBeVisible();
    await expect(counted).toHaveValue(String(expected));
  });

  await roleStep(page, 'UAT-CS-08', async () => {
    await counted.fill('-1000');
    await expect(modal.getByTestId('close-validation-error')).toContainText('số nguyên không âm');
    await detailShot(page, 'UAT-CS-08');
    await expect(close).toBeDisabled();
    await counted.fill(String(expected));
    await expect(counted).toHaveValue(String(expected));
    await expect(close).toBeEnabled();
  });

  await roleStep(page, 'UAT-CS-09', async () => {
    for (const delta of [-10_000, 10_000, 0]) {
      await counted.fill(String(expected + delta));
      await expect(modal.getByTestId('computed-variance-value')).toHaveText(vnd(delta));
    }
  });

  await roleStep(page, 'UAT-CS-10', async () => {
    const [response] = await Promise.all([
      api(`/api/cashier-shifts/${shift.id}/close`, 'POST'),
      close.click(),
    ]);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({
      data: {
        id: shift.id,
        status: 'Closed',
        expectedCashVnd: expected,
        actualCountedCashVnd: expected,
        varianceVnd: 0,
      },
    });
    await expect(modal).toBeHidden();
    await page.reload();
    await expect(open).toBeEnabled();
    await panel.getByText('Lịch sử ca và cách tính két').click();
    const row = panel.getByRole('row').filter({ hasText: shift.shiftCode });
    await expect(row.getByRole('cell')).toHaveText([
      shift.shiftCode,
      shift.cashierName,
      /^\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}$/,
      'Đã đóng',
      vnd(expected),
      vnd(expected),
      vnd(0),
    ]);
  });
}
/** Check the issued invoice in the manager session. Do not send mail or open the native print dialog. */
export async function previewInvoice(page: Page, code: string, totalAmount: number) {
  await roleStep(page, 'UAT-CS-11', async () => {
    await page.goto('/reservations');
    await page.locator('#reservationSearchInput').fill(code);
    const row = page.locator('tbody tr').filter({ has: page.getByText(code, { exact: true }) });
    await expect(row).toContainText('Đã trả phòng');
    await row.getByRole('button', { name: 'In hóa đơn', exact: true }).click();
    const dialog = page.locator('#invoice-print-modal-backdrop [role="dialog"]');
    await expect(dialog).toBeVisible();
    const sheet = dialog.locator('#invoice-print-modal-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText(code);
    await expect(sheet).toContainText(/INV-\d{8}-RES-[A-Z0-9]{6}/);
    await expect(sheet.getByText('TỔNG THANH TOÁN:', { exact: true }).locator('..')).toContainText(
      vnd(totalAmount),
    );
    await expect(sheet.getByText('Đã thanh toán:', { exact: true }).locator('..')).toContainText(
      vnd(totalAmount),
    );
    await expect(sheet.getByText('Còn lại cần thanh toán:', { exact: true })).toHaveCount(0);
    for (const id of [
      'modal-print-invoice-btn',
      'modal-download-pdf-btn',
      'modal-toggle-email-btn',
    ]) {
      await expect(dialog.getByTestId(id)).toBeEnabled();
    }
    await dialog.getByTestId('modal-toggle-email-btn').click();
    await expect(dialog.locator('#invoice-modal-email-input')).toBeVisible();
    await detailShot(page, 'UAT-CS-11');
    await dialog.getByLabel('Đóng xem trước hóa đơn').click();
    await expect(dialog).toBeHidden();
  });
}
