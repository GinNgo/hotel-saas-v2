import { expect, Page, test } from '@playwright/test';
import { asUser, huy, lan, minh, mockExperience, ok, propertyId } from './experience-fixtures';

const id = '00000000-0000-4000-8000-000000000042';
const callbackId = '00000000-0000-4000-8000-000000000050';
const subject = 'Không lưu được giá cuối tuần';
const sent = 'Chỉ bị lỗi vào thứ bảy';
const draft = 'Chưa gửi cho quản trị viên';

function ticketFixture() {
  const now = Date.now();
  const createdAt = new Date(now - 600000).toISOString();
  const callback = {
    id: callbackId,
    status: 'Confirmed',
    startsAt: new Date(now - 300000).toISOString(),
    endsAt: new Date(now + 3300000).toISOString(),
  };
  return {
    id,
    subject,
    propertyId,
    propertyName: 'Hải Vân',
    ownerId: lan,
    ownerName: 'Lan',
    adminId: minh,
    adminName: 'Minh',
    version: 3,
    createdAt,
    updatedAt: createdAt,
    unreadCount: 0,
    callback,
    call: null as null | {
      ticketId: string;
      id: string;
      status: 'Ringing' | 'Busy';
      callerId: string;
      calleeId: string;
      callbackId: string;
      createdAt: string;
      expiresAt: string;
      answeredAt: null;
      endedAt: string | null;
    },
  };
}

test('shows a pending request in the bell outside the inbox and clears it after reading', async ({ page }) => {
  await mockExperience(page);
  await asUser(page, 'SuperAdmin', minh, 'Minh');
  const ticket = ticketFixture();
  let claimed = false;
  let read = false;
  let lists = 0;
  let messageLoads = 0;
  await page.route('**/api/support/tickets**', (route) => {
    const action = new URL(route.request().url()).pathname.split('/api/support/tickets')[1];
    if (action === '/attention-count') return ok(route, read ? 0 : 1);
    if (!action) {
      lists++;
      return ok(route, [claimed ? ticket : { ...ticket, adminId: null, adminName: null }]);
    }
    if (action === '/' + id + '/claim') {
      claimed = true;
      ticket.unreadCount = 1;
      return ok(route, ticket);
    }
    if (action === '/' + id + '/messages') {
      messageLoads++;
      return ok(route, [{
        id: callbackId, ticketId: id, senderId: lan, senderName: 'Lan',
        content: sent, createdAt: ticket.createdAt, kind: 'Text',
      }]);
    }
    if (action === '/' + id + '/read') {
      ticket.unreadCount = 0;
      read = true;
      return ok(route, ticket);
    }
    return route.fulfill({ status: 404 });
  });
  await page.goto('/dashboard');
  await expect(page.getByTestId('support-inbox-badge')).toHaveText('1');
  await expect(page.getByTestId('notification-unread-badge')).toHaveText('1');
  await page.getByTestId('notification-bell-trigger').click();
  await expect(page.getByTestId('notification-support-summary')).not.toContainText(subject);
  expect(lists).toBe(0);
  await page.getByTestId('notification-support-summary').click();
  await expect(page).toHaveURL(/\/support-inbox$/);
  await page.getByRole('button', { name: new RegExp(subject) }).click();
  expect(messageLoads).toBe(0);
  await page.getByRole('button', { name: /Nhận yêu cầu|Claim ticket/ }).click();
  await expect(page.getByText(sent, { exact: true })).toBeVisible();
  await expect(page.getByTestId('support-inbox-badge')).toHaveCount(0);
  await expect(page.getByTestId('notification-unread-badge')).toHaveCount(0);
  expect(read).toBe(true);
});

function supportFixture() {
  const ticket = ticketFixture();
  const requests: { action: string; body: Record<string, unknown> }[] = [];
  const messages = [
    {
      id: crypto.randomUUID(),
      ticketId: id,
      senderId: lan,
      senderName: 'Lan',
      content: sent,
      createdAt: ticket.createdAt,
      clientMessageId: crypto.randomUUID(),
      kind: 'Text',
    },
  ];
  async function open(page: Page, userId: string) {
    await mockExperience(page);
    await asUser(
      page,
      userId === minh ? 'SuperAdmin' : 'TenantStaff',
      userId,
      userId === lan ? 'Lan' : userId === huy ? 'Huy' : 'Minh',
    );
    await page.route('**/api/support/tickets**', (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const action = url.pathname.split('/api/support/tickets')[1];
      if (userId !== minh) expect(req.headers()['x-property-id']).toBe(propertyId);
      if (req.method() === 'GET') {
        if (action === '/attention-count') return ok(route, ticket.unreadCount ? 1 : 0);
        if (!action) return ok(route, [ticket]); // Includes the prior owner's stale queue item.
        if (action === '/' + id) return ok(route, ticket);
        if (action === '/' + id + '/staff') return ok(route, [{ id: huy, name: 'Huy' }]);
        if (action === '/' + id + '/messages') {
          const cursor = url.searchParams.get('afterId');
          return ok(
            route,
            messages.slice(messages.findIndex((message) => message.id === cursor) + 1),
          );
        }
      }
      const body = req.postDataJSON();
      requests.push({ action, body });
      if (action === '/' + id + '/read') return ok(route, ticket);
      if (action === '/' + id + '/handover') {
        expect(body).toEqual({ toStaffId: huy, expectedVersion: ticket.version });
        Object.assign(ticket, { ownerId: huy, ownerName: 'Huy', version: ticket.version + 1 });
        return ok(route, ticket);
      }
      if (action === '/' + id + '/messages') {
        const message = {
          ...messages[0],
          id: crypto.randomUUID(),
          content: body.content,
          clientMessageId: body.clientMessageId,
          createdAt: new Date().toISOString(),
        };
        messages.push(message);
        return ok(route, message);
      }
      if (ticket.call && action === '/' + id + '/calls/' + ticket.call.id + '/busy') {
        expect(body).toMatchObject({
          expectedVersion: ticket.version,
          deviceId: expect.any(String),
        });
        ticket.call.status = 'Busy';
        ticket.call.endedAt = new Date().toISOString();
        ticket.version++;
        return ok(route, ticket);
      }
      if (action === '/' + id + '/callback/cancel') {
        if (body.expectedVersion !== ticket.version)
          return route.fulfill({ status: 409, json: { success: false } });
        ticket.callback.status = 'Cancelled';
        ticket.version++;
        return ok(route, ticket);
      }
      return route.fulfill({ status: 400, json: { success: false } });
    });
    await page.goto('/support-inbox');
    await page.getByText(subject, { exact: true }).first().click();
    await expect(page.getByText(sent, { exact: true })).toBeVisible();
  }
  return { ticket, requests, open };
}

test('Staff can message with signaling offline, and drafts are never persisted', async ({
  page,
}) => {
  const api = supportFixture();
  await api.open(page, lan);
  const input = page.getByTestId('support-message');
  await input.fill('Giá ngày chủ nhật vẫn thay đổi được.');
  await page.getByTestId('support-send').click();
  await expect(input).toHaveValue('');
  await expect(page.getByText('Giá ngày chủ nhật vẫn thay đổi được.', { exact: true })).toHaveCount(
    1,
  );
  expect(api.requests.filter((r) => r.action.endsWith('/messages'))).toHaveLength(1);
  await input.fill(draft);
  const storage = await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]));
  expect(storage).not.toContain(sent);
  expect(storage).not.toContain(draft);
  await expect(page.getByTestId('support-call')).toBeDisabled();
});

test('A confirmed callback follows the new assignee and no draft is handed over', async ({
  page,
  context,
}) => {
  const api = supportFixture();
  const staff = await context.newPage();
  await api.open(page, minh);
  await api.open(staff, lan);
  await staff.getByTestId('support-message').fill(draft);
  await staff.getByTestId('support-handover').click();
  await staff.locator('select[name=recipient]').selectOption(huy);
  await staff.getByTestId('support-confirm-handover').click();
  await expect(staff.getByText(subject, { exact: true })).toHaveCount(0);
  await expect(staff.getByText(sent, { exact: true })).toHaveCount(0);
  expect(JSON.stringify(api.requests)).not.toContain(draft);
  expect(api.ticket.ownerId).toBe(huy);

  const next = await context.newPage();
  await api.open(next, huy);
  await expect(next.getByTestId('support-message')).toHaveValue('');
  await expect(next.getByText(/Đã xác nhận/i).first()).toBeVisible();
  await expect(next.getByText(draft)).toHaveCount(0);
  await page.bringToFront();
  await page.getByRole('button', { name: /Làm mới/ }).click();
  await expect(page.getByTestId('support-call')).toHaveAccessibleName('Gọi lại cho Huy');
  await expect(page.getByText(sent, { exact: true })).toBeVisible();
});

test('An old admin tab refreshes a stale callback instead of cancelling the new schedule', async ({
  page,
}) => {
  const api = supportFixture();
  await api.open(page, minh);
  const cancel = page.getByRole('button', { name: /Hủy hẹn/ });
  await expect(cancel).toBeVisible();
  api.ticket.version++;
  api.ticket.ownerId = huy;
  api.ticket.ownerName = 'Huy';
  await cancel.click();
  await page.getByTestId('support-confirm-cancel').click();
  await expect(page.getByText(/Yêu cầu đã thay đổi/)).toBeVisible();
  await expect(page.getByText(/Huy/).first()).toBeVisible();
  expect(
    api.requests.filter((r) => r.action.endsWith('/callback/cancel')).map((r) => r.body),
  ).toEqual([{ expectedVersion: 3 }]);
  expect(api.ticket.callback.status).toBe('Confirmed');
});

test('Mobile callback recipient can decline the call and keep messaging', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const api = supportFixture();
  api.ticket.ownerId = huy;
  api.ticket.ownerName = 'Huy';
  api.ticket.call = {
    ticketId: id,
    id: crypto.randomUUID(),
    callerId: minh,
    calleeId: huy,
    status: 'Ringing',
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 45000).toISOString(),
    callbackId,
    answeredAt: null,
    endedAt: null,
  };
  await api.open(page, huy);
  await expect(page.getByRole('button', { name: 'Nghe máy' })).toBeDisabled();
  await page.getByRole('button', { name: 'Báo bận' }).click();
  await expect(page.getByText(/Máy bận/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nghe máy' })).toHaveCount(0);
  await expect(page.getByTestId('support-message')).toBeEditable();
  expect(api.ticket.call.status).toBe('Busy');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
});
