import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import type { CashierShiftDto } from '../../src/app/core/models/cashier-shift.model';
import type { FolioDto, RefundRequestDetailDto } from '../../src/app/core/models/payment.model';
import { activeSessionItem, allowMutation, buildWalkInSchedule, fixture, token } from '../support';
import { detailShot, probe, roleStep } from './evidence';

type Booking = {
  id: string;
  propertyId: string;
  roomId: string;
  confirmationCode: string;
  guestEmail: string;
  totalAmount: number;
  status: string;
};

const uuid = /^[a-f0-9-]{36}$/i;
const vnd = (amount: number) => amount.toLocaleString('vi-VN') + ' ₫';
const notes = 'Đối soát mô phỏng tại quầy, không chuyển tiền qua ngân hàng.';

// The cashier's transfer button requests a VietQR. Use the manual ledger endpoint only.
// All booking mutations target a second, future stay created within this invocation.
export async function transferAndRefund(
  page: Page,
  mainId: string,
  shift: CashierShiftDto,
  expected: number,
): Promise<void> {
  allowMutation();
  const propertyId = fixture('E2E_PROPERTY_ID');
  const origin = new URL(page.url()).origin;
  expect(origin).toBe(new URL(test.info().project.use.baseURL!).origin);
  expect(origin).toMatch(
    /^https:\/\/luxustay\.duckdns\.org$|^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/,
  );
  expect(await activeSessionItem(page, 'hotel_saas_active_property_id')).toBe(propertyId);
  expect(shift).toMatchObject({ propertyId, status: 'Open' });
  expect(mainId).toMatch(uuid);
  const cash = expected - shift.openingFloatVnd;
  expect(cash).toBeGreaterThan(0);

  async function ledger<T>(path: string, data?: object, status = 200): Promise<T> {
    const method = data ? 'POST' : 'GET';
    const response = await page.request.fetch(path, {
      method,
      headers: { Authorization: 'Bearer ' + (await token(page)), 'X-Property-Id': propertyId },
      params: { propertyId },
      maxRedirects: 0,
      data,
    });
    probe(page, response, method);
    expect(response.status(), method + ' ' + path).toBe(status);
    return response.json();
  }

  async function reconcile(transfer: number, refunded: number) {
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.request().method() === 'GET' &&
          new URL(r.url()).pathname === '/api/cashier-shifts/current',
      ),
      page.goto('/payments'),
    ]);
    expect(response.status()).toBe(200);
    const { data } = await response.json();
    expect(data.hasActiveShift).toBe(true);
    expect(data.shift).toMatchObject({
      id: shift.id,
      propertyId,
      cashierUserId: shift.cashierUserId,
      status: 'Open',
      cashRevenueVnd: cash,
      transferRevenueVnd: transfer,
      refundPayoutVnd: refunded,
      cashRefundPayoutVnd: 0,
      expectedCashVnd: expected,
    });
    const panel = page.locator('app-cashier-shift-panel');
    await expect(panel.getByTestId('expected-cash-value')).toHaveText(vnd(expected));
    for (const [label, value] of [
      ['Thu tiền mặt', cash],
      ['Chuyển khoản / QR', transfer],
      ['Tổng hoàn trả', refunded],
    ] as const) {
      const card = panel.getByText(label, { exact: true }).locator('..');
      await expect(card.getByText(vnd(value), { exact: true })).toBeVisible();
    }
  }

  const result = await roleStep(page, 'UAT-CS-04', async () => {
    const main = await ledger<FolioDto>('/api/reservations/' + mainId + '/folio');
    expect(main.reservationId).toBe(mainId);
    expect(main.statusName).toBe('CheckedIn');
    expect(main.roomNumber).toBe(fixture('E2E_ROOM_NUMBER'));
    expect(main.roomId).toMatch(uuid);
    expect(main.guestEmail.endsWith('@example.test')).toBe(true);
    expect(main.paidAmount).toBe(cash);
    expect(main.remainingBalance).toBe(0);
    await reconcile(0, 0);

    const dates = buildWalkInSchedule(new Date(Date.now() + 7 * 86_400_000));
    const key = randomUUID();
    const guestEmail = 'minhkhoi.' + key + '@example.test';
    const booking = await ledger<Booking>(
      '/api/reservations',
      {
        propertyId,
        roomId: main.roomId,
        rentalType: 'Overnight',
        checkInDate: dates.checkInDateIso,
        checkOutDate: dates.checkOutDateIso,
        startAtUtc: dates.checkInDateIso + 'T07:00:00Z',
        endAtUtc: dates.checkOutDateIso + 'T05:00:00Z',
        guestName: 'Trần Minh Khôi',
        guestEmail,
        numberOfGuests: 1,
        customerNotes: notes,
        immediateCheckIn: false,
        idempotencyKey: 'stay-' + key,
      },
      201,
    );
    const { id, confirmationCode: code } = booking;
    expect(id).toMatch(uuid);
    expect(id).not.toBe(mainId);
    expect(booking.propertyId).toBe(propertyId);
    expect(booking.roomId).toBe(main.roomId);
    expect(booking.guestEmail === guestEmail).toBe(true);
    expect(booking.status).toBe('Confirmed');
    expect(code).toMatch(/^RES-[A-Z0-9]{6}$/);
    const path = '/api/reservations/' + id;
    const amount = Math.min(50_000, booking.totalAmount);

    return test.step('Đơn phụ ' + code + ' · ghi sổ và hủy trước ngày nhận phòng', async () => {
      let receipt: { id: string };
      let cancelled: {
        id: string;
        status: string;
        cancellationFee: number;
        refundableAmount: number;
      };
      try {
        expect(Number.isSafeInteger(amount) && amount > 0).toBe(true);
        const preview = await ledger<{ hoursUntilCheckIn: number }>(path + '/cancellation-preview');
        expect(preview).toMatchObject({
          reservationId: id,
          confirmationCode: code,
          canCancel: true,
          paidAmount: 0,
          isFreeCancellation: true,
          hasPendingPayment: false,
        });
        expect(preview.hoursUntilCheckIn).toBeGreaterThan(24);
        receipt = await ledger<{ id: string }>(
          '/api/payments',
          {
            reservationId: id,
            amount,
            isDeposit: true,
            method: 'BankTransfer',
            transactionRef: 'SIM-IN-' + code,
            idempotencyKey: 'deposit-' + key,
          },
          201,
        );
        expect(receipt.id).toMatch(uuid);
        expect(receipt).toMatchObject({
          propertyId,
          reservationId: id,
          amount,
          method: 'BankTransfer',
          status: 'Completed',
        });
      } finally {
        // Release this room even if the payment assertions fail. No refund is approved in cleanup.
        cancelled = await ledger(path + '/cancel', { reason: notes });
      }
      expect(cancelled).toMatchObject({
        id,
        status: 'Cancelled',
        cancellationFee: 0,
        refundableAmount: amount,
      });
      await reconcile(amount, 0);
      return { id, code, amount, receiptId: receipt.id };
    });
  });

  await roleStep(page, 'UAT-CS-05', async () => {
    const { id, code, amount, receiptId } = result;
    const refunds = '/api/payments/refunds';
    const action = page.getByRole('dialog', { name: 'Xác nhận thao tác hoàn tiền' });
    const detail = page.getByRole('dialog', { name: 'Chi tiết yêu cầu hoàn tiền' });
    const uiResponse = (path: string, method = 'GET') =>
      page.waitForResponse(
        (r) => r.request().method() === method && new URL(r.url()).pathname === path,
      );
    const [initial] = await Promise.all([
      uiResponse(refunds),
      page.getByRole('button', { name: /Yêu cầu hoàn tiền$/ }).click(),
    ]);
    expect(initial.status()).toBe(200);
    const [list] = await Promise.all([
      page.waitForResponse((r) => {
        const url = new URL(r.url());
        return url.pathname === refunds && url.searchParams.get('searchTerm') === code;
      }),
      page.getByPlaceholder('Nhập mã booking hoặc tên khách để tìm kiếm...').fill(code),
    ]);
    expect(list.status()).toBe(200);
    const { items } = (await list.json()) as { items: { paymentId: string }[] };
    expect(items.length).toBe(1);
    const { paymentId } = items[0];
    expect(paymentId).toMatch(uuid);
    expect(paymentId).not.toBe(receiptId);
    const identity = {
      paymentId,
      propertyId,
      reservationId: id,
      confirmationCode: code,
      refundableAmount: amount,
    };
    expect(items[0]).toMatchObject({ ...identity, status: 'PendingApproval' });
    const row = page
      .locator('app-refund-approval tbody tr')
      .filter({ has: page.getByText(code, { exact: true }) });
    const path = refunds + '/' + paymentId;
    const [opened] = await Promise.all([
      uiResponse(path),
      row.getByRole('button', { name: /Xét duyệt$/ }).click(),
    ]);
    expect(opened.status()).toBe(200);
    const pending = (await opened.json()) as RefundRequestDetailDto;
    expect(pending).toMatchObject({
      ...identity,
      status: 'PendingApproval',
      canApprove: true,
      paidAmount: amount,
      cancellationFee: 0,
      originalPayments: [
        { id: receiptId, amount, methodName: 'BankTransfer', statusName: 'Completed' },
      ],
    });
    const approve = detail.getByRole('button', { name: /Phê duyệt yêu cầu/i });
    const payout = detail.getByRole('button', { name: /Xác nhận chi trả/i });
    async function openAction(button: typeof approve) {
      await expect(detail).toContainText(code);
      await button.click();
      await expect(action.getByText(code, { exact: true })).toBeVisible();
      await expect(action.getByText(vnd(amount), { exact: true })).toBeVisible();
    }

    await openAction(approve);
    await action.locator('#approveNotesInput').fill(notes);
    const [approval] = await Promise.all([
      uiResponse(path + '/approve', 'POST'),
      action.getByRole('button', { name: /Xác nhận Duyệt/i }).click(),
    ]);
    expect(approval.status()).toBe(200);
    expect(await approval.json()).toMatchObject({
      ...identity,
      status: 'Approved',
      approvedByUserId: shift.cashierUserId,
    });
    await openAction(payout);
    await expect(action).toContainText('Hệ thống không tự động chuyển tiền qua ngân hàng.');
    await action.getByRole('button', { name: 'Chuyển khoản (BankTransfer)' }).click();
    const voucher = 'SIM-OUT-' + code;
    await action.getByPlaceholder(/Ví dụ: VCB-/).fill(voucher);
    await action.locator('#payoutNotesInput').fill(notes);
    const [paid, reloaded] = await Promise.all([
      uiResponse(path + '/confirm-payout', 'POST'),
      uiResponse(path),
      action.getByRole('button', { name: /Xác nhận Đã Chi Trả/i }).click(),
    ]);
    const completed = {
      ...identity,
      status: 'Completed',
      method: 'BankTransfer',
      bankTransactionRef: voucher,
      approvedByUserId: shift.cashierUserId,
      paidByUserId: shift.cashierUserId,
    };
    for (const response of [paid, reloaded]) {
      expect(response.status()).toBe(200);
      expect(await response.json()).toMatchObject(completed);
    }
    await expect(detail).toContainText('Đã hoàn tiền');
    await expect(detail).toContainText(voucher);
    await expect(approve).toHaveCount(0);
    await expect(payout).toHaveCount(0);
    await detailShot(page, 'UAT-CS-05');
    await reconcile(amount, amount);
  });
}
