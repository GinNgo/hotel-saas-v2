import { expect, test, type Locator, type Page } from '@playwright/test';
import type { ApiResponse, PagedResult } from '../../src/app/core/models/api-response.model';
import type {
  GuestDetailDto,
  UpdateGuestNotesRequest,
} from '../../src/app/core/models/guest.model';
import type { ReservationDetailDto } from '../../src/app/core/models/reservation.model';
import type { RoomDto } from '../../src/app/core/models/room.model';
import type {
  SmartLockAccessLogDto,
  SmartLockDeviceListResponse,
  SmartLockTestResultDto,
  UpsertSmartLockDeviceRequest,
} from '../../src/app/core/models/smart-lock.model';
import { allowMutation, fixture, token } from '../support';
import { detailShot, probe, roleStep } from './evidence';

// The wire DTO uses a string before the Angular service normalizes it to a numeric enum.
type WalkIn = Omit<ReservationDetailDto, 'status'> & { status: string };

// The synthetic walk-in uses Date.now() in its unique address, before the team preflight.
const runStart = Date.now();
const preparedRooms = new WeakMap<Page, { id: string; deviceCode: string }>();

async function request<T>(
  page: Page,
  path: string,
  options: { method?: 'GET' | 'PUT' | 'POST'; params?: Record<string, string>; data?: object } = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  if (method !== 'GET') allowMutation();
  const response = await page.request.fetch('/api/' + path, {
    ...options,
    method,
    headers: {
      Authorization: 'Bearer ' + (await token(page)),
      'X-Property-Id': fixture('E2E_PROPERTY_ID'),
    },
    maxRedirects: 0,
    timeout: 10_000,
  });
  probe(page, response, method);
  try {
    expect(response.status(), method + ' /api/' + path).toBe(200);
    return (await response.json()) as T;
  } finally {
    await response.dispose();
  }
}

async function devices(page: Page, roomId: string) {
  const { data } = await request<ApiResponse<SmartLockDeviceListResponse>>(
    page,
    'smart-locks/devices',
    { params: { roomId } },
  );
  if (!data || data.totalCount !== data.items.length || data.items.length > 1)
    throw new Error('Cannot establish a unique lock configuration');
  return data.items;
}

function requireVirtual(device: SmartLockDeviceListResponse['items'][number], roomId: string) {
  if (
    device?.roomId !== roomId ||
    device.roomNumber !== fixture('E2E_ROOM_NUMBER') ||
    device.provider !== 'MockVirtual' ||
    !device.isOnline ||
    !device.deviceCode
  )
    throw new Error('Only an online MockVirtual lock on the selected test room is permitted');
}

// Call before the walk-in. Never replace an existing lock or try another room.
export async function prepareSimulatedLock(manager: Page): Promise<void> {
  allowMutation();
  const number = fixture('E2E_ROOM_NUMBER');
  const { items } = await request<PagedResult<RoomDto>>(manager, 'rooms', {
    params: { search: number, pageSize: '100' },
  });
  const matches = items.filter(
    (r) => r.roomNumber === number && r.propertyId === fixture('E2E_PROPERTY_ID'),
  );
  expect(matches.length, 'Unique dedicated room at this branch').toBe(1);
  const room = matches[0];
  expect(room.isActive && room.status === 'Clean', 'Test room must be clean and active').toBe(true);
  const allowedId = process.env['E2E_SIMULATED_LOCK_ROOM_ID']?.trim();
  if (allowedId) expect(room.id).toBe(allowedId);
  const existing = await devices(manager, room.id);
  if (!existing.length) {
    expect(room.id, 'Explicit approval for pairing a virtual lock').toBe(
      fixture('E2E_SIMULATED_LOCK_ROOM_ID'),
    );
    const data: UpsertSmartLockDeviceRequest = {
      roomId: room.id,
      provider: 'MockVirtual',
      deviceCode: 'MOCK-' + room.id,
      batteryPercent: 100,
      isOnline: true,
    };
    await request(manager, 'smart-locks/devices', { method: 'PUT', data });
  }
  const [lock] = await devices(manager, room.id);
  requireVirtual(lock, room.id);
  expect(lock.activePinStatus).toBe('None');
  const { data } = await request<ApiResponse<SmartLockTestResultDto>>(
    manager,
    'smart-locks/devices/' + room.id + '/test',
    { method: 'POST', data: {} },
  );
  expect(
    data?.isSimulated &&
      data.isReachable &&
      data.roomId === room.id &&
      data.deviceCode === lock.deviceCode,
    'Simulated connection confirmed',
  ).toBe(true);
  preparedRooms.set(manager, { id: room.id, deviceCode: lock.deviceCode });
}

// Never pass a response containing a raw PIN to assertion diagnostics.
function assertWalkIn(stay: WalkIn, code: string, id: string, status = 'CheckedIn') {
  const stamp = /^ngocmai\.(\d{13})@example\.test$/.exec(stay.guestEmail)?.[1];
  if (
    !stamp ||
    Number(stamp) < runStart ||
    Number(stamp) > Date.now() ||
    stay.guestPhone ||
    stay.guestName !== 'Phạm Ngọc Mai' ||
    stay.id !== id ||
    stay.confirmationCode !== code ||
    stay.status !== status ||
    stay.propertyId !== fixture('E2E_PROPERTY_ID') ||
    stay.roomNumber !== fixture('E2E_ROOM_NUMBER')
  )
    throw new Error('Expected the current synthetic walk-in at the selected branch');
}

export async function checkSimulatedLock(
  page: Page,
  manager: Page,
  code: string,
  id: string,
): Promise<void> {
  await roleStep(page, 'UAT-REC-06', async () => {
    allowMutation();
    const room = preparedRooms.get(manager);
    if (!room) throw new Error('Simulated lock preflight missing');
    const path = '/api/reservations/' + id;
    await page.goto('/reservations');
    await page.locator('#reservationSearchInput').fill(code);
    const row = page.locator('tbody tr').filter({ has: page.getByText(code, { exact: true }) });
    const action = async (button: Locator, operation?: 'regenerate' | 'revoke') => {
      if (operation) {
        const [current] = await devices(manager, room.id);
        requireVirtual(current, room.id);
        expect(current.deviceCode === room.deviceCode && current.activePinStatus === 'Active').toBe(
          true,
        );
      }
      const endpoint = operation ? path + '/smart-lock/' + operation : path;
      const [response] = await Promise.all([
        page.waitForResponse(
          (r) =>
            new URL(r.url()).pathname === endpoint &&
            r.request().method() === (operation ? 'POST' : 'GET'),
        ),
        button.click(),
      ]);
      expect(response.status(), endpoint).toBe(200);
      const result = (await response.json()) as WalkIn;
      assertWalkIn(result, code, id);
      expect(
        result.hasSmartLock &&
          result.roomId === room.id &&
          result.smartLockDeviceCode === room.deviceCode,
        'Paired test lock',
      ).toBe(true);
      if (operation === 'revoke') {
        expect(
          result.smartLockStatus === 'Revoked' && result.smartLockPin == null,
          'Revoked PIN removed from the reservation',
        ).toBe(true);
        return;
      }
      expect(
        result.smartLockStatus === 'Active' && /^\d{6}$/.test(result.smartLockPin ?? ''),
        'Active six-digit PIN',
      ).toBe(true);
      const value = page.getByTestId('pms-smartlock-pin-value');
      await expect(value).toBeVisible();
      expect(
        await value.evaluate((node) => node.textContent?.trim() === '••••••'),
        'PIN is hidden by default',
      ).toBe(true);
      return result.smartLockPin;
    };
    const issued = await action(row.getByRole('button', { name: 'Chi tiết', exact: true }));
    const renewed = await action(
      page.getByTestId('pms-regenerate-smartlock-pin-btn'),
      'regenerate',
    );
    await action(page.getByTestId('pms-revoke-smartlock-pin-btn'), 'revoke');
    await expect(page.getByTestId('pms-smartlock-revoked-note')).toBeVisible();
    await expect(page.getByTestId('pms-smartlock-pin-value')).toHaveCount(0);
    expect(issued !== renewed, 'Rotation must change the PIN').toBe(true);
    const { data } = await request<ApiResponse<SmartLockAccessLogDto[]>>(
      manager,
      'smart-locks/access-logs',
      { params: { roomId: room.id, limit: '50' } },
    );
    const events = data?.filter((log) => log.roomId === room.id && log.reservationId === id) ?? [];
    expect(events.map((e) => e.action).sort()).toEqual(['Issued', 'Regenerated', 'Revoked']);
    expect(
      events.every(
        (event) =>
          /^(?:\*{6}|\*{4}\d{2})$/.test(event.maskedPin) &&
          !Object.keys(event).some((key) => /pin/i.test(key) && key !== 'maskedPin') &&
          [issued, renewed].every((pin) => pin && !JSON.stringify(event).includes(pin)),
      ),
      'Access logs expose only masked PINs',
    ).toBe(true);
  });
}

export async function checkBlacklist(page: Page, code: string, id: string): Promise<void> {
  await roleStep(page, 'UAT-REC-07', async () => {
    allowMutation();
    const stay = await request<WalkIn>(page, 'reservations/' + id, {
      params: { propertyId: fixture('E2E_PROPERTY_ID') },
    });
    assertWalkIn(stay, code, id, 'Confirmed');
    const email = stay.guestEmail;
    const guestKey = 'email:' + email;
    const history = async () => {
      const { data } = await request<ApiResponse<GuestDetailDto>>(page, 'guests/history', {
        params: { guestKey },
      });
      if (
        !data ||
        data.bookings.length !== 1 ||
        data.bookings[0].reservationId !== id ||
        data.bookings[0].bookingCode !== code ||
        data.bookings[0].propertyId !== stay.propertyId ||
        data.profile.guestKey !== guestKey ||
        data.profile.email?.toLowerCase() !== email ||
        data.profile.userId ||
        data.profile.phoneNumber
      )
        throw new Error('Guest must be unique to this synthetic walk-in');
      return data.profile;
    };
    const before = await history();
    expect(before.isBlacklisted).toBe(false);
    const setFlag = async (isBlacklisted: boolean) => {
      const data: UpdateGuestNotesRequest = {
        guestKey,
        phoneNumber: '',
        isBlacklisted,
        notes: before.notes ?? '',
        isVip: before.vipOverride ?? null,
      };
      const result = await request<ApiResponse<boolean>>(page, 'guests/notes', {
        method: 'PUT',
        data,
      });
      expect(result.success && result.data, 'Update only the test guest').toBe(true);
    };
    try {
      await setFlag(true);
      await page.goto('/guests');
      await page.locator('#guest-search-input').fill(email);
      await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
      const row = page.locator('tbody tr').filter({ hasText: email });
      await expect(row.getByTestId('guest-blacklist-badge')).toBeVisible();
      await row.getByRole('button', { name: /Xem lịch sử lưu trú và ghi chú/i }).click();
      const modal = page.getByRole('dialog');
      await expect(modal.getByText(code, { exact: true })).toBeVisible();
      await expect(modal.getByTestId('modal-blacklist-badge')).toBeVisible();
      const banner = modal.getByTestId('blacklist-warning-banner');
      await expect(banner).toBeVisible();
      await expect(banner).toContainText('Cảnh báo lễ tân');
      await detailShot(page, 'UAT-REC-07');
      await page.getByLabel('Đóng chi tiết khách hàng').click();
      expect((await history()).isBlacklisted).toBe(true);
      await page.goto('/reservations');
      await page.locator('#reservationSearchInput').fill(code);
      const booking = page
        .locator('tbody tr')
        .filter({ has: page.getByText(code, { exact: true }) });
      await expect(booking).toContainText(email);
      const warning = /blacklist|danh sách đen|cảnh báo lễ tân|cần lưu ý phục vụ/i;
      const inRow = warning.test(await booking.innerText());
      await booking.getByRole('button', { name: /Nhận phòng/i }).click();
      await expect(
        page.getByRole('checkbox', { name: /đối chiếu trực tiếp giấy tờ tùy thân/i }),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: 'Xác nhận nhận phòng' })).toBeDisabled();
      const visible =
        inRow ||
        (await page
          .getByText(warning)
          .first()
          .waitFor({ state: 'visible', timeout: 3000 })
          .then(
            () => true,
            () => false,
          ));
      await test.info().attach('REC-07.json', {
        body: JSON.stringify({ code, crmWarning: true, checkInWarning: visible }),
        contentType: 'application/json',
      });
      await detailShot(page, 'UAT-REC-07-checkin');
      expect(visible, 'Missing blacklist warning in reservations and check-in').toBe(true);
    } finally {
      await setFlag(false);
      expect((await history()).isBlacklisted, 'Test guest restored').toBe(false);
      await page.goto('/reservations');
      await page.locator('#reservationSearchInput').fill(code);
    }
  });
}
