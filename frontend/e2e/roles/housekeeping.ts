import { detailShot, probe, roleStep, signIn } from './evidence';
import { expect, type Locator, type Page, type Response } from '@playwright/test';
import type { HousekeepingTaskDto } from '../../src/app/core/models/housekeeping.model';
import { activeSessionItem, allowMutation, token } from '../support';

async function checkMobileWidth(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(clientWidth).toBe(375);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function transition(
  page: Page,
  button: Locator,
  taskId: string,
  action: 'claim' | 'start' | 'complete',
): Promise<HousekeepingTaskDto> {
  await expect(button).toBeEnabled();
  await button.scrollIntoViewIfNeeded();
  await checkMobileWidth(page);
  const target = await button.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return {
      width: rect.width,
      height: rect.height,
      clipped: rect.left < 0 || rect.right > window.innerWidth || el.scrollWidth > el.clientWidth,
    };
  });
  expect(target.width).toBeGreaterThanOrEqual(44);
  expect(target.height).toBeGreaterThanOrEqual(44);
  expect(target.clipped).toBe(false);

  const [response] = await Promise.all([
    page.waitForResponse(
      (r) =>
        r.request().method() === 'POST' &&
        new URL(r.url()).pathname === `/api/housekeeping/${taskId}/${action}`,
    ),
    button.click(),
  ]);
  expect(response.status()).toBe(200);
  const task: HousekeepingTaskDto = await response.json();
  expect(task.id).toBe(taskId);
  return task;
}

const forbiddenRequests = new WeakMap<Page, string[]>();
export async function prepareHousekeeping(page: Page) {
  const forbidden: string[] = [];
  forbiddenRequests.set(page, forbidden);
  page.on('response', (response: Response) => {
    const parsed = new URL(response.url());
    if (response.status() === 403 && parsed.pathname.startsWith('/api/')) {
      forbidden.push(parsed.pathname);
    }
  });
  const board = page.locator('app-housekeeping');
  const owner = process.env['E2E_OWNER_OPERATIONS'] === 'true';
  const prepare = async () => {
    expect(page.viewportSize()).toEqual({ width: 375, height: 812 });
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) =>
          new URL(r.url()).pathname === '/api/auth/login' &&
          r.request().method() === 'POST' &&
          r.status() === 200,
      ),
      signIn(page, owner ? 'Owner' : 'Housekeeper'),
    ]);
    const auth: { user: { id: string; fullName: string } } = await response.json();
    await page.goto('/housekeeping');
    await expect(page).toHaveURL(/\/housekeeping(?:[?#]|$)/);
    await expect(board.getByRole('heading', { name: 'Buồng phòng', exact: true })).toBeVisible();
    await expect(board.getByRole('tab', { name: /Hàng đợi/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(forbidden).toEqual([]);
    return auth.user;
  };
  // An owner can operate the board but cannot demonstrate least-privilege access.
  return owner ? prepare() : roleStep(page, 'UAT-HK-01', prepare);
}
export async function turnover(
  page: Page,
  room: string,
  user: { id: string; fullName: string },
  checkout: () => Promise<void>,
  beforeCleaning?: () => Promise<void>,
): Promise<void> {
  allowMutation();
  const forbidden = forbiddenRequests.get(page)!;
  const board = page.locator('app-housekeeping');
  const action = (name: string) =>
    board.getByRole('button', { name: `${name} phòng ${room}`, exact: true });
  const direct = process.env['E2E_OWNER_OPERATIONS'] === 'true';
  const claim = action('Tự nhận việc');
  const start = action('Bắt đầu dọn');
  const complete = action('Hoàn tất dọn');

  const taskId = await roleStep(page, 'UAT-HK-02', async () => {
    // Disable the 10-second fallback so it cannot mask a failed SignalR handoff.
    const polling = board.getByRole('button', { name: /Tự làm mới dữ liệu buồng phòng/ });
    if ((await polling.getAttribute('aria-pressed')) === 'true') await polling.click();
    await expect(polling).toHaveAttribute('aria-pressed', 'false');
    const bell = page.getByTestId('notification-bell-trigger');
    await bell.click();
    const panel = page.getByTestId('notification-dropdown-panel');
    await expect(panel.getByText('Trực tiếp', { exact: true })).toBeVisible();
    await expect(claim).toHaveCount(0);
    await expect(start).toHaveCount(0);
    const originalPage = await page.evaluate(() => performance.timeOrigin);
    const [refresh] = await Promise.all([
      page.waitForResponse(
        async (r) => {
          if (
            r.request().method() !== 'GET' ||
            new URL(r.url()).pathname !== '/api/housekeeping' ||
            r.status() !== 200
          )
            return false;
          // Checkout emits two hub events. Angular can cancel the first queue request.
          const tasks: HousekeepingTaskDto[] = await r.json().catch(() => []);
          return tasks.some((t) => t.roomNumber === room && t.status === 'Pending');
        },
        { timeout: 15_000 },
      ),
      checkout(),
    ]);
    const tasks: HousekeepingTaskDto[] = await refresh.json();
    const pending = tasks.filter((t) => t.roomNumber === room && t.status === 'Pending');
    expect(pending).toHaveLength(1);
    expect(pending[0].roomStatus).toBe('Dirty');
    expect(pending[0].assignedToUserId).toBeFalsy();
    await expect(
      panel
        .getByTestId('notification-item-message')
        .filter({
          hasText: `Phòng ${room} đã hoàn tất trả phòng`,
        })
        .first(),
    ).toBeVisible();
    await detailShot(page, 'UAT-HK-02');
    await bell.click();
    if (direct) {
      await expect(board.getByTestId('receptionist-direct-mode-pill')).toHaveCount(1);
      await expect(claim).toHaveCount(0);
    }
    await expect(direct ? start : claim).toBeVisible();
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(originalPage);
    return pending[0].id;
  });

  await beforeCleaning?.();

  if (!direct)
    await roleStep(page, 'UAT-HK-03', async () => {
      const task = await transition(page, claim, taskId, 'claim');
      expect(task).toMatchObject({
        roomNumber: room,
        status: 'Claimed',
        assignedToUserId: user.id,
        assignedToName: user.fullName,
      });
      await expect(claim).toHaveCount(0);
      await expect(
        board.getByRole('combobox', { name: `Phân công nhân viên cho phòng ${room}`, exact: true }),
      ).toHaveValue(user.id);
      await expect(start).toBeEnabled();
    });

  await roleStep(page, 'UAT-HK-04', async () => {
    const task = await transition(page, start, taskId, 'start');
    expect(task).toMatchObject({
      roomNumber: room,
      status: 'InProgress',
      roomStatus: 'Cleaning',
    });
    await expect(complete).toBeEnabled();
  });

  await roleStep(page, 'UAT-HK-05', async () => {
    // This note identifies the new card even if this room has previous completed tasks.
    const note = `Đã kiểm tra phòng ${room} · ${taskId.slice(0, 8)}`;
    await board
      .getByRole('textbox', {
        name: `Ghi chú bàn giao phòng ${room} (không phân công)`,
        exact: true,
      })
      .fill(note);
    const task = await transition(page, complete, taskId, 'complete');
    expect(task).toMatchObject({ roomNumber: room, status: 'Completed', roomStatus: 'Clean' });
    await expect(complete).toHaveCount(0);
    const details = board.getByText(note).locator('../..');
    await expect(details.getByText('Việc dọn · Đã dọn xong')).toBeVisible();
    await expect(details.getByText('Sẵn sàng', { exact: true })).toBeVisible();
  });

  await roleStep(page, 'UAT-HK-08', async () => {
    const filters = board.getByRole('button', { name: /Lọc thêm/ });
    await filters.click();
    await expect(board.getByRole('combobox', { name: 'Lọc theo mức độ ưu tiên' })).toBeVisible();
    await expect(
      board.getByRole('checkbox', { name: 'Chỉ hiện việc được giao cho tôi' }),
    ).toBeVisible();
    await checkMobileWidth(page);
    await detailShot(page, 'UAT-HK-08');
    await filters.click();
    await checkMobileWidth(page);
  });

  if (process.env['E2E_OWNER_OPERATIONS'] === 'true') {
    expect(forbidden).toEqual([]);
    return;
  }
  await roleStep(page, 'UAT-HK-09', async () => {
    // APIRequestContext probes are separate from unexpected 403s on the page.
    const property = await activeSessionItem(page, 'hotel_saas_active_property_id');
    expect(property).toBeTruthy();
    const headers = { Authorization: `Bearer ${await token(page)}`, 'X-Property-Id': property! };
    const ownQueue = await page.request.get('/api/housekeeping?assignedToMe=true', {
      headers,
      maxRedirects: 0,
    });
    probe(page, ownQueue);
    expect(ownQueue.status()).toBe(200);
    const tasks: HousekeepingTaskDto[] = await ownQueue.json();
    expect(tasks.find((t) => t.id === taskId)).toMatchObject({
      assignedToUserId: user.id,
      roomNumber: room,
      status: 'Completed',
      roomStatus: 'Clean',
    });
    for (const path of ['payments', 'invoices']) {
      const result = await page.request.get(`/api/${path}`, { headers, maxRedirects: 0 });
      probe(page, result);
      expect(result.status(), `Housekeeper GET /api/${path}`).toBe(403);
    }
    expect(forbidden).toEqual([]);
  });
}

export async function confirmCleanRoom(page: Page, room: string) {
  await roleStep(page, 'UAT-HK-06', async () => {
    await page.goto('/rooms');
    const number = page.getByText(room, { exact: true }).filter({ visible: true }).first();
    await expect(number).toBeVisible();
    const card = page
      .getByTestId('room-rack-card')
      .filter({ has: page.getByText(room, { exact: true }) });
    await expect(card).toContainText('Sẵn sàng');
    await number.click();
    await expect(
      page.getByRole('button', { name: 'Khách tại quầy, phòng ' + room, exact: true }),
    ).toBeEnabled();
  });
}
