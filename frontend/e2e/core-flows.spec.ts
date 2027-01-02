import { createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { activeSessionItem, allowMutation, buildWalkInSchedule, expectMutation, finishTestCheckout, fixture, login, token } from './support';

test('01 B2C public discovery exposes 34 provinces, filter bar, and search results @public', async ({ page, request }) => {
  const provinces = await request.get('/api/locations/provinces');
  expect(provinces.ok(), `Province API returned HTTP ${provinces.status()}`).toBeTruthy();
  const body: unknown = await provinces.json();
  const data = Array.isArray(body) ? body : (body as { data: unknown[] }).data;
  expect(data).toHaveLength(34);
  await page.goto('/booking');
  await expect(page.locator('app-booking-filter-bar').first()).toBeVisible();
  await expect(page.locator('a[href*="/booking/properties/"]').first()).toBeVisible();
  await page.goto('/booking/explore?provinceCode=79');
  await expect(page.locator('app-booking-filter-bar').first()).toBeVisible();
  await expect(page.locator('a[href*="/booking/properties/"]').first()).toBeVisible();
});

test('02 property detail opens from discovery and displays room selection @public', async ({ page }) => {
  await page.goto('/booking');
  const link = page.locator('a[href*="/booking/properties/"]').first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/booking\/properties\/[^/?]+/);
  await expect(page.getByRole('heading').first()).toBeVisible();
  await expect(page.getByText(/Chọn phòng|Loại phòng|Hạng phòng|Phòng trống/i).first()).toBeVisible();
});

test('03 verified guest applies promotion and creates a 15-minute hold', async ({ page }) => {
  allowMutation();
  const holdUrl = fixture('E2E_HOLD_URL');
  const promo = fixture('E2E_PROMO_CODE');
  const guestName = fixture('E2E_GUEST_NAME');
  const guestPhone = fixture('E2E_GUEST_PHONE');
  const guestEmail = fixture('E2E_GUEST_EMAIL');
  await login(page, 'GUEST'); // Pre-verified Firebase test user; never a dev mock token.
  await page.goto(holdUrl);
  await expect(page.getByTestId('hold-summary-groups')).toBeVisible();
  const verifiedCard = page.getByTestId('hold-verified-account-card');
  const nameInput = page.locator('input[name="name"]');
  if ((await verifiedCard.isVisible()) && !(await nameInput.isVisible())) {
    await expect(verifiedCard).toContainText(/SĐT đã xác thực/i);
  } else {
    await nameInput.fill(guestName);
    await page.locator('input[name="phone"]').fill(guestPhone);
    await page.locator('input[name="email"]').fill(guestEmail);
  }
  const promoInput = page.getByPlaceholder(/Nhập mã ưu đãi/);
  if (!(await promoInput.isVisible())) {
    await page.getByText(/Mã khuyến mãi/i).first().click();
  }
  await expect(promoInput).toBeVisible();
  await promoInput.fill(promo);
  const promoQuoteResp = page.waitForResponse(
    r => r.url().includes('/api/public/quotes') && r.request().method() === 'POST'
  );
  await page.getByRole('button', { name: 'Áp dụng', exact: true }).click();
  expect((await promoQuoteResp).ok(), 'Promotion quote calculation must succeed').toBeTruthy();
  await expect(page.getByText(promo, { exact: false }).last()).toBeVisible();
  const response = page.waitForResponse(r => r.url().includes('/api/public/bookings/hold') && r.request().method() === 'POST');
  const started = Date.now();
  await page.getByRole('button', { name: /Xác nhận giữ phòng ngay/i }).click();
  const hold = await response;
  expect(hold.status()).toBe(201);
  const raw = await hold.json() as {
    data?: { holdExpiresAtUtc: string; lookupToken?: string };
    holdExpiresAtUtc?: string;
    lookupToken?: string;
  };
  const expires = Date.parse(raw.data?.holdExpiresAtUtc ?? raw.holdExpiresAtUtc ?? '');
  expect(expires - started).toBeGreaterThan(14 * 60_000);
  expect(expires - started).toBeLessThan(16 * 60_000);
  const lookupToken = raw.data?.lookupToken ?? raw.lookupToken;
  if (lookupToken) {
    await expect(page).toHaveURL(new RegExp(`/booking/status/${encodeURIComponent(lookupToken)}`));
  }
  await expect(page.getByText(/Giữ phòng thành công!|Đang giữ phòng|Chờ thanh toán|VietQR/i).first()).toBeVisible();
});

test('04 VietQR-only B2C checkout, vnpay-return compatibility, and SePay webhook HMAC-SHA256 / Apikey @public', async ({ page, request }) => {
  // 1) SePay webhook fail-closed security checks (read-only / zero DB mutation)
  const samplePayload = JSON.stringify({
    id: 9990001,
    gateway: 'MBBank',
    transactionDate: '2026-11-29 09:00:00',
    accountNumber: '0000000000',
    content: 'INVALID-TEST',
    transferType: 'in',
    transferAmount: 100000,
    referenceCode: 'E2E-INVALID-SIG'
  });

  const unauthResp = await request.post('/api/webhooks/sepay', {
    headers: { 'Content-Type': 'application/json' },
    data: samplePayload
  });
  expect(unauthResp.status(), 'Missing SePay auth headers must return 401').toBe(401);

  const badHmacResp = await request.post('/api/webhooks/sepay', {
    headers: {
      'Content-Type': 'application/json',
      'X-SePay-Signature': 'sha256=0000000000000000000000000000000000000000000000000000000000000000',
      'X-SePay-Timestamp': String(Math.floor(Date.now() / 1000))
    },
    data: samplePayload
  });
  expect(badHmacResp.status(), 'Forged SePay HMAC-SHA256 signature must return 401').toBe(401);

  // 2) Compatibility route /booking/vnpay-return renders gracefully without 404
  await page.goto('/booking/vnpay-return');
  await expect(page).toHaveURL(/\/booking\/vnpay-return/);
  await expect(page.getByText(/Tra cứu|đặt phòng|thanh toán|giao dịch/i).first()).toBeVisible();

  // 3) Verify B2C checkout page uses VietQR-only (if hold URL supplied)
  const holdUrl = process.env['E2E_HOLD_URL'];
  if (holdUrl) {
    await page.goto(holdUrl);
    await expect(page.getByText(/VietQR|SePay/i).first()).toBeVisible();
    await expect(page.locator('input[type="radio"][value*="vnpay" i]')).toHaveCount(0);
  }

  // 4) Disposable test environment full SePay HMAC-SHA256 + Apikey webhook confirmation & /booking/status/:token
  const sepayKey = process.env['E2E_SEPAY_API_KEY'];
  const sepayCode = process.env['E2E_SEPAY_RESERVATION_CODE'];
  const sepayLookup = process.env['E2E_SEPAY_LOOKUP_TOKEN'];
  const sepayAmount = Number(process.env['E2E_SEPAY_AMOUNT'] || '0');
  if (process.env['E2E_ALLOW_MUTATIONS'] === 'true' && sepayKey && sepayCode && sepayLookup && sepayAmount > 0) {
    const txId = Math.floor(Date.now() % 1_000_000_000);
    const webhookBody = JSON.stringify({
      id: txId,
      gateway: 'MBBank',
      transactionDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
      accountNumber: process.env['E2E_SEPAY_ACCOUNT'] || '0123456789',
      content: `THANH TOAN ${sepayCode}`,
      transferType: 'in',
      transferAmount: sepayAmount,
      referenceCode: `FT-E2E-${txId}`
    });
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = createHmac('sha256', sepayKey).update(`${ts}.${webhookBody}`).digest('hex');

    const hmacResp = await request.post('/api/webhooks/sepay', {
      headers: {
        'Content-Type': 'application/json',
        'X-SePay-Signature': `sha256=${sig}`,
        'X-SePay-Timestamp': ts
      },
      data: webhookBody
    });
    expect(hmacResp.status(), `Valid SePay HMAC-SHA256 webhook returned HTTP ${hmacResp.status()}`).toBe(200);
    const hmacJson = await hmacResp.json() as { status?: string; data?: { status?: string } };
    expect(hmacJson.status ?? hmacJson.data?.status, 'SePay HMAC-SHA256 webhook must confirm hold').toBe('confirmed');

    // Duplicate delivery using Apikey auth must be idempotently accepted (HTTP 200, status=duplicate)
    const apiKeyResp = await request.post('/api/webhooks/sepay', {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Apikey ${sepayKey}`
      },
      data: webhookBody
    });
    expect(apiKeyResp.status(), `Valid SePay Apikey webhook returned HTTP ${apiKeyResp.status()}`).toBe(200);
    const apiKeyJson = await apiKeyResp.json() as { status?: string; data?: { status?: string } };
    expect(apiKeyJson.status ?? apiKeyJson.data?.status, 'Duplicate SePay Apikey webhook must return duplicate').toBe('duplicate');

    await page.goto(`/booking/status/${encodeURIComponent(sepayLookup)}`);
    await expect(page.getByText(/Đã xác nhận|Confirmed/i).first()).toBeVisible();
  }
});

for (const rememberMe of [false, true]) {
  test(`05 PMS owner login preserves HQ context after reload and rejects invalid session (rememberMe=${rememberMe})`, async ({ page, request }) => {
    const invalidResp = await request.get('/api/rooms', {
      headers: { Authorization: 'Bearer invalid.jwt.token' }
    });
    expect(invalidResp.status()).toBe(401);

    const duplicateKeys: string[] = [];
    page.on('console', message => {
      if (message.text().includes('NG0955')) duplicateKeys.push(message.text());
    });
    await login(page, 'OWNER', undefined, rememberMe);
    await page.goto('/dashboard');
    const currentMode = await activeSessionItem(page, 'hotelsaas_context_mode');
    if (currentMode !== 'hq') {
      await page.getByRole('button', { name: /Đổi chi nhánh làm việc hoặc chuyển sang HQ/i }).click();
      const hqBtn = page.locator('app-context-selector-dialog').getByRole('button', { name: /Tổng quan toàn chuỗi|HQ/i }).first();
      await expect(hqBtn).toBeVisible();
      await hqBtn.click();
    }
    await expect.poll(() => activeSessionItem(page, 'hotelsaas_context_mode')).toBe('hq');
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect.poll(() => activeSessionItem(page, 'hotelsaas_context_mode')).toBe('hq');
    expect(await activeSessionItem(page, 'hotel_saas_active_property_id')).toBeNull();
    expect(duplicateKeys, 'The HQ selector must render one row per branch').toEqual([]);
  });
}

test('06 walk-in reservation UI form creation, check-in and check-out', async ({ page }) => {
  allowMutation();
  const guestName = process.env['E2E_WALKIN_GUEST_NAME'] || `Walk-In E2E ${Date.now()}`;
  const guestEmail = process.env['E2E_WALKIN_GUEST_EMAIL'] || `walkin.e2e.${Date.now()}@example.test`;
  const guestPhone = process.env['E2E_WALKIN_GUEST_PHONE'] || '';
  await login(page, 'RECEPTIONIST');
  await page.goto('/reservations');
  await page.getByRole('button', { name: 'Tạo đặt phòng mới' }).first().click();
  const dialog = page.locator('[role="dialog"][aria-label="Tạo đặt phòng mới"]');
  await expect(dialog).toBeVisible();
  const schedule = buildWalkInSchedule();
  const checkInDateInput = dialog.getByRole('combobox', { name: 'Ngày nhận phòng' }).or(dialog.locator('input[aria-label="Ngày nhận phòng"]')).first();
  const checkOutDateInput = dialog.getByRole('combobox', { name: 'Ngày trả phòng' }).or(dialog.locator('input[aria-label="Ngày trả phòng"]')).first();
  await checkInDateInput.fill(schedule.checkInDateDisplay);
  await checkInDateInput.press('Tab');
  await checkOutDateInput.fill(schedule.checkOutDateDisplay);
  await checkOutDateInput.press('Tab');
  await dialog.locator('input[formControlName="checkInTime"]').fill(schedule.checkInTime);
  await dialog.locator('input[formControlName="checkOutTime"]').fill(schedule.checkOutTime);
  const roomTypeSelect = dialog.locator('select[formControlName="roomTypeId"]');
  await expect.poll(() => roomTypeSelect.locator('option').count()).toBeGreaterThan(1);
  const firstRoomTypeValue = await roomTypeSelect.locator('option').nth(1).getAttribute('value');
  expect(firstRoomTypeValue).toBeTruthy();
  await roomTypeSelect.selectOption(firstRoomTypeValue!);
  const availRespPromise = page.waitForResponse(
    r => r.url().includes('/api/reservations/availability') && r.request().method() === 'GET'
  );
  await dialog.getByRole('button', { name: /Kiểm tra & Tính giá/i }).click();
  const availResp = await availRespPromise;
  expect(availResp.ok(), `Availability check returned HTTP ${availResp.status()}`).toBeTruthy();
  const availBody = await availResp.json() as
    | { roomNumber: string; isAvailable: boolean; housekeepingStatus?: string | number }[]
    | { data?: { roomNumber: string; isAvailable: boolean; housekeepingStatus?: string | number }[] };
  const availList = Array.isArray(availBody) ? availBody : (availBody.data ?? []);
  const dedicatedRoleRoom = process.env['E2E_ROOM_NUMBER']?.trim();
  const cleanAvail =
    availList.find(
      a => a.isAvailable && (a.housekeepingStatus === 'Clean' || a.housekeepingStatus === 0) && a.roomNumber !== dedicatedRoleRoom
    ) ??
    availList.find(
      a => a.isAvailable && (a.housekeepingStatus === 'Clean' || a.housekeepingStatus === 0)
    );
  const availableRoomBtn = cleanAvail
    ? dialog.locator('button:not([disabled])').filter({ hasText: new RegExp(`^Phòng\\s+${cleanAvail.roomNumber}\\b`) }).first()
    : dialog.locator('button:not([disabled])').filter({ hasText: /^Phòng\s+/ }).first();
  await expect(availableRoomBtn).toBeVisible();
  await availableRoomBtn.click();
  await dialog.locator('input[formControlName="guestName"]').fill(guestName);
  await dialog.locator('input[formControlName="guestEmail"]').fill(guestEmail);
  if (guestPhone) {
    await dialog.locator('input[formControlName="guestPhone"]').fill(guestPhone);
  }
  const createRespPromise = page.waitForResponse(
    r => r.url().includes('/api/reservations') && r.request().method() === 'POST'
  );
  await dialog.getByRole('button', { name: /Xác nhận tạo đặt phòng/i }).click();
  const createResp = await createRespPromise;
  expect(createResp.status(), `Walk-in creation returned HTTP ${createResp.status()}`).toBe(201);
  const raw = await createResp.json() as { data?: { confirmationCode: string }; confirmationCode?: string };
  const code = raw.data?.confirmationCode ?? raw.confirmationCode;
  expect(code).toBeTruthy();
  await page.goto('/reservations');
  await page.locator('#reservationSearchInput').fill(code!);
  const row = page.locator('tr', { hasText: code! }).first();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /Nhận phòng/i }).first().click();
  await page.getByRole('checkbox', { name: /đối chiếu trực tiếp giấy tờ tùy thân/i }).check();
  await expectMutation(page, '/check-in', () => page.getByRole('button', { name: /Xác nhận nhận phòng/i }).click());
  await row.getByRole('button', { name: /Trả phòng/i }).first().click();
  await finishTestCheckout(page);
  await expect(row.getByText(/Đã trả phòng/).first()).toBeVisible();
});

test('07 housekeeper self-claims and completes a disposable room task', async ({ page }) => {
  allowMutation();
  const room = fixture('E2E_HOUSEKEEPING_ROOM');
  await login(page, 'HOUSEKEEPER');
  await page.goto('/housekeeping');
  await expect(page).toHaveURL(/\/housekeeping/);
  await expectMutation(page, '/claim', () => page.getByRole('button', { name: `Tự nhận việc phòng ${room}`, exact: true }).click());
  await expectMutation(page, '/start', () => page.getByRole('button', { name: `Bắt đầu dọn phòng ${room}`, exact: true }).click());
  await expectMutation(page, '/complete', () => page.getByRole('button', { name: `Hoàn tất dọn phòng ${room}`, exact: true }).click());
});

test('08 manager approves D23, records one refund payout, and blocks duplicate payout', async ({ page }) => {
  allowMutation();
  const code = fixture('E2E_REFUND_BOOKING_CODE');
  await login(page, 'MANAGER');
  await page.goto('/payments');
  await page.getByRole('button', { name: /Yêu cầu hoàn tiền/i }).click();
  await page.getByPlaceholder('Nhập mã booking hoặc tên khách để tìm kiếm...').fill(code);
  const row = page.locator('tr', { hasText: code }).first();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /Xét duyệt|Chi tiết/i }).click();
  await page.getByRole('button', { name: /Phê duyệt yêu cầu/i }).click();
  await expectMutation(page, '/approve', () => page.getByRole('button', { name: /Xác nhận Duyệt/i }).click());
  await page.getByRole('button', { name: /Xác nhận chi trả/i }).click();
  await page.getByPlaceholder(/Ví dụ: PC-|Ví dụ: VCB-/).fill(`E2E-${Date.now()}`);
  await expectMutation(page, '/confirm-payout', () => page.getByRole('button', { name: /Xác nhận Đã Chi Trả/i }).click());
  await expect(page.getByText(/Đã hoàn tiền|Đã chi trả/i).first()).toBeVisible();
  // Once payout is completed, approve & confirm-payout buttons must not be offered again
  await expect(page.getByRole('button', { name: /Phê duyệt yêu cầu/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Xác nhận chi trả/i })).toHaveCount(0);
});

test('09 SuperAdmin reads platform users/tenants and non-SuperAdmin is denied', async ({ browser }) => {
  const adminCtx = await browser.newContext();
  const adminPage = await adminCtx.newPage();
  try {
    await login(adminPage, 'SUPERADMIN');
    for (const path of ['/platform-users', '/platform-tenants']) {
      await adminPage.goto(path);
      await expect(adminPage).toHaveURL(new RegExp(path));
      await expect(adminPage.getByRole('heading').first()).toBeVisible();
      const content = path === '/platform-users' ? adminPage.locator('table').first() : adminPage.locator('article').first();
      await expect(content).toBeVisible();
    }
  } finally {
    await adminCtx.close();
  }

  if (process.env['E2E_RECEPTIONIST_EMAIL'] && process.env['E2E_RECEPTIONIST_PASSWORD']) {
    const staffCtx = await browser.newContext();
    const staffPage = await staffCtx.newPage();
    try {
      await login(staffPage, 'RECEPTIONIST');
      await staffPage.goto('/platform-users');
      await expect(staffPage).toHaveURL(/\/forbidden/);
    } finally {
      await staffCtx.close();
    }
  }
});

test('10 branch-scoped receptionist is denied cross-branch HTTP access', async ({ page }) => {
  const forbiddenProperty = fixture('E2E_FORBIDDEN_PROPERTY_ID');
  await login(page, 'RECEPTIONIST');
  const bearer = await token(page);
  const own = fixture('E2E_PROPERTY_ID');
  const control = await page.request.get('/api/rooms', { headers: { Authorization: `Bearer ${bearer}`, 'X-Property-Id': own } });
  expect(control.status()).toBe(200);
  const denied = await page.request.get(`/api/rooms?propertyId=${forbiddenProperty}`, {
    headers: { Authorization: `Bearer ${bearer}`, 'X-Property-Id': forbiddenProperty }
  });
  expect(denied.status()).toBe(403);
  const body = await denied.json() as { errorCode?: string };
  expect(body.errorCode).toBe('ERR_PROPERTY_FORBIDDEN');
});
