import { detailShot, probe, roleStep, signIn } from './evidence';
import { expect, type Locator, type Page } from '@playwright/test';
import type { QuoteDto, RoomAvailabilityDto } from '../../src/app/core/models/reservation.model';
import { allowMutation, buildWalkInSchedule, fixture, token } from '../support';

interface Booking {
  id: string;
  confirmationCode: string;
  roomId: string;
  roomNumber: string;
  propertyId: string;
  status: string;
  totalAmount: number;
}

async function branchHeaders(page: Page, propertyId = fixture('E2E_PROPERTY_ID')) {
  return { Authorization: 'Bearer ' + (await token(page)), 'X-Property-Id': propertyId };
}

async function reservationRow(page: Page, code: string): Promise<Locator> {
  await page.goto('/reservations');
  await page.locator('#reservationSearchInput').fill(code);
  const row = page.locator('tbody tr').filter({ has: page.getByText(code, { exact: true }) });
  await expect(row).toBeVisible();
  return row;
}

async function submitBooking(
  page: Page,
  button: Locator,
  path: RegExp,
  status: number,
): Promise<Booking> {
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === 'POST' && path.test(new URL(r.url()).pathname),
    ),
    button.click(),
  ]);
  expect(response.status(), new URL(response.url()).pathname).toBe(status);
  return response.json();
}

export async function admitGuest(
  page: Page,
  verifyTeam: () => Promise<void>,
  beforeCheckIn?: (code: string, id: string) => Promise<void>,
): Promise<{ code: string; room: string; id: string; totalAmount: number }> {
  allowMutation();
  const propertyId = fixture('E2E_PROPERTY_ID');
  const room = fixture('E2E_ROOM_NUMBER');
  const roomType = fixture('E2E_ROOM_TYPE');
  const guestId = Date.now();
  const name = 'Phạm Ngọc Mai';
  const email = 'ngocmai.' + guestId + '@example.test';

  await roleStep(page, 'UAT-REC-01', async () => {
    await signIn(page, 'Receptionist');
    await expect(page).toHaveURL(/\/dashboard(?:[?#]|$)/);
    await expect(page.locator('a[href="/reservations"]').first()).toBeVisible();
    await expect(page.locator('a[href="/platform-users"]')).toHaveCount(0);
  });

  await verifyTeam();
  const dialog = page.getByRole('dialog', { name: 'Tạo đặt phòng mới', exact: true });
  const { roomId, totalAmount } = await roleStep(page, 'UAT-REC-02', async () => {
    await page.goto('/reservations');
    await page
      .getByRole('button', { name: /Tạo đặt phòng mới/ })
      .first()
      .click();
    const schedule = buildWalkInSchedule();
    const arrival = dialog.locator('input[aria-label="Ngày nhận phòng"]');
    const departure = dialog.locator('input[aria-label="Ngày trả phòng"]');
    await arrival.fill(schedule.checkInDateDisplay);
    await arrival.press('Tab');
    await departure.fill(schedule.checkOutDateDisplay);
    await departure.press('Tab');
    await dialog.locator('[formControlName="checkInTime"]').fill(schedule.checkInTime);
    await dialog.locator('[formControlName="checkOutTime"]').fill(schedule.checkOutTime);
    const types = dialog.locator('select[formControlName="roomTypeId"]');
    await expect(types.locator('option').nth(1)).toBeAttached();
    const labels = await types.locator('option').allTextContents();
    const choices = labels.filter(
      (label) =>
        label === roomType ||
        label.startsWith(roomType + ' (') ||
        label.endsWith('(' + roomType + ')'),
    );
    expect(choices, 'Choose a unique test room type by name or code').toHaveLength(1);
    const [roomTypeId] = await types.selectOption({ label: choices[0] });

    const [pricing, availability] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/quotes/calculate',
      ),
      page.waitForResponse(
        (r) =>
          r.request().method() === 'GET' &&
          new URL(r.url()).pathname === '/api/reservations/availability',
      ),
      dialog.getByRole('button', { name: 'Kiểm tra & Tính giá' }).click(),
    ]);
    expect(pricing.status()).toBe(200);
    expect(availability.status()).toBe(200);
    const { data: quote } = (await pricing.json()) as { data: QuoteDto };
    expect(quote).toMatchObject({ propertyId, roomTypeId, currency: 'VND' });
    expect(quote.totalAmount).toBeGreaterThan(0);
    expect(quote.breakdown.reduce((sum, line) => sum + line.amount, 0)).toBe(quote.totalAmount);
    const amount = quote.totalAmount.toLocaleString('vi-VN') + ' ₫';
    await expect(dialog.getByText(/Báo giá chính thức/).locator('..')).toContainText(amount);

    const rooms = (await availability.json()) as RoomAvailabilityDto[];
    const selected = rooms.filter((r) => r.roomNumber === room);
    expect(selected).toHaveLength(1);
    const [candidate] = selected;
    expect(candidate).toMatchObject({ roomTypeId, isAvailable: true, housekeepingStatus: 'Clean' });
    const choice = dialog
      .getByRole('button')
      .filter({ has: page.getByText('Phòng ' + room, { exact: true }) });
    await expect(choice).toContainText('Tầng ' + candidate.floor);
    await expect(choice).toContainText('Sẵn sàng');
    await choice.click();
    return { roomId: candidate.roomId, totalAmount: quote.totalAmount };
  });

  const { code, id } = await roleStep(page, 'UAT-REC-03', async () => {
    await dialog.locator('[formControlName="guestName"]').fill(name);
    await dialog.locator('[formControlName="guestEmail"]').fill(email);
    const created = await submitBooking(
      page,
      dialog.getByRole('button', { name: /Xác nhận tạo đặt phòng/i }),
      /^\/api\/reservations$/,
      201,
    );
    expect(created.confirmationCode).toMatch(/^RES-[A-Z0-9]{6}$/);
    expect(created).toMatchObject({
      propertyId,
      roomId,
      roomNumber: room,
      totalAmount,
      status: 'Confirmed',
    });
    await expect(dialog).toBeHidden();
    const row = await reservationRow(page, created.confirmationCode);
    await expect(row).toContainText(name);
    await expect(row).toContainText(email);
    await expect(row).toContainText('Đã xác nhận');
    expect(created.id).toMatch(/^[a-f0-9-]{36}$/i);
    return { code: created.confirmationCode, id: created.id };
  });

  await beforeCheckIn?.(code, id);
  await roleStep(page, 'UAT-REC-05', async () => {
    const row = page.locator('tbody tr').filter({ hasText: code });
    await row.getByRole('button', { name: /Nhận phòng/i }).click();
    const confirm = page.getByRole('button', { name: 'Xác nhận nhận phòng' });
    await expect(confirm).toBeDisabled();
    await page.getByRole('checkbox', { name: /đối chiếu trực tiếp giấy tờ tùy thân/i }).check();
    const stay = await submitBooking(page, confirm, /^\/api\/reservations\/[^/]+\/check-in$/, 200);
    expect({
      confirmationCode: stay.confirmationCode,
      roomId: stay.roomId,
      roomNumber: stay.roomNumber,
      status: stay.status,
    }).toMatchObject({ confirmationCode: code, roomId, status: 'CheckedIn' });
    await expect(row).toContainText('Đang lưu trú');
    const current = await page.request.get('/api/rooms/' + roomId, {
      headers: await branchHeaders(page),
    });
    probe(page, current);
    expect(current.status()).toBe(200);
    expect(await current.json()).toMatchObject({
      propertyId,
      roomNumber: room,
      status: 'Occupied',
    });
  });
  return { code, room, id, totalAmount };
}

export async function checkGuest(page: Page, code: string): Promise<void> {
  await roleStep(page, 'UAT-REC-04', async () => {
    const reservation = await reservationRow(page, code);
    const email = await reservation.getByText(/^ngocmai\.\d+@example\.test$/).innerText();
    const name = await reservation.getByText(/^Phạm Ngọc Mai$/).innerText();
    await page.goto('/guests');
    await page.locator('#guest-search-input').fill(email);
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
    const guest = page.locator('tbody tr').filter({ hasText: email });
    await expect(guest).toContainText('Chưa có SĐT');
    await guest.getByRole('button', { name: /Xem lịch sử lưu trú và ghi chú/i }).click();
    const profile = page.getByRole('dialog');
    await expect(profile.getByText(code, { exact: true })).toBeVisible();
    await expect(profile.getByTestId('gp-fullname')).toHaveValue(name);
    await expect(profile.locator('#guest-vip')).toBeVisible();
    await expect(profile.locator('#guest-internal-notes')).toBeVisible();
    // Exercise the masked preview using synthetic input only, without persisting an ID.
    await profile.getByTestId('gp-idtype').selectOption('Passport');
    await profile.getByTestId('gp-idnumber').fill('B12000042');
    await expect(profile.getByTestId('gp-masked-id')).toHaveText('(*****0042)');
    await detailShot(page, 'UAT-REC-04');
    await profile.getByTestId('gp-idnumber').clear();
    await page.getByLabel('Đóng chi tiết khách hàng').click();
  });
}

export async function checkOut(page: Page, code: string): Promise<void> {
  await roleStep(page, 'UAT-REC-08', async () => {
    allowMutation();
    const row = await reservationRow(page, code);
    await expect(row).toContainText('Đang lưu trú');
    await row.getByRole('button', { name: /Trả phòng/i }).click();
    const dialog = page.getByRole('dialog', { name: /Thủ tục trả phòng/ });
    // The cashier has already settled this folio. A second charge must never be needed.
    await expect(dialog.getByText('Đã thanh toán đủ (100%)')).toBeVisible();
    const stay = await submitBooking(
      page,
      dialog.getByRole('button', { name: 'Hoàn tất trả phòng' }),
      /^\/api\/reservations\/[^/]+\/check-out$/,
      200,
    );
    expect({
      confirmationCode: stay.confirmationCode,
      roomId: stay.roomId,
      roomNumber: stay.roomNumber,
      status: stay.status,
    }).toMatchObject({
      confirmationCode: code,
      roomNumber: fixture('E2E_ROOM_NUMBER'),
      status: 'CheckedOut',
    });
    await expect(row).toContainText('Đã trả phòng');
    const queue = await page.request.get('/api/housekeeping', {
      headers: await branchHeaders(page),
    });
    probe(page, queue);
    expect(queue.status()).toBe(200);
    const tasks = (await queue.json()) as {
      roomId: string;
      roomStatus: string;
      status: string;
      notes?: string;
    }[];
    const pending = tasks.filter((t) => t.roomId === stay.roomId && t.status === 'Pending');
    expect(pending).toHaveLength(1);
    expect(pending[0].roomStatus).toBe('Dirty');
    expect(pending[0].notes).toContain(code);
  });
}

export async function checkReceptionAccess(page: Page): Promise<void> {
  await roleStep(page, 'UAT-REC-09', async () => {
    const forbidden = fixture('E2E_FORBIDDEN_PROPERTY_ID');
    expect(forbidden).not.toBe(fixture('E2E_PROPERTY_ID'));
    const control = await page.request.get('/api/rooms', { headers: await branchHeaders(page) });
    probe(page, control);
    expect(control.status()).toBe(200);
    const denied = await page.request.get('/api/rooms', {
      headers: await branchHeaders(page, forbidden),
    });
    probe(page, denied);
    expect(denied.status()).toBe(403);
    expect(await denied.json()).toMatchObject({ errorCode: 'ERR_PROPERTY_FORBIDDEN' });
    await page.goto('/platform-users');
    await expect(page).toHaveURL(/\/forbidden(?:[?#]|$)/);
  });
}
