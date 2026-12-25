import { expect, Page, test } from '@playwright/test';
import { asUser, lan, mockExperience, ok, propertyId } from './experience-fixtures';

test('VIP wings grow with rank and respect reduced motion without changing the guest tier @public', async ({ page }) => {
  await mockExperience(page);
  await asUser(page, 'Customer', lan, 'Nguyễn Lan');
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/api/guest/me', route => ok(route, {
    id: lan, fullName: 'Nguyễn Lan', email: lan + '@example.test', emailVerified: true,
    capabilities: { canEditName: true, canViewBookings: true },
  }));
  await page.route('**/api/guest/profile', route => ok(route, {
    userId: lan, totalPoints: 20, pointsValueVnd: 2000,
    memberships: [{
      membershipId: 'member-1', memberCode: 'TV01', tenantBrandName: 'LuxeStay', tier: 'Silver',
      pointsBalance: 20, totalStays: 1, discountPercent: 2, joinedAt: '2026-01-01T00:00:00Z',
    }],
  }));
  await page.route('**/api/guest/bookings?*', route => ok(route, {
    items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0, activeCount: 0, netPaidVnd: 0,
  }));
  const art = page.waitForResponse(response => response.url().includes('/frames/lotus-silver.webp'));
  await page.goto('/booking/profile');
  const name = page.locator('#member-name');
  await expect(name).toContainText('Nguyễn Lan');
  expect(await name.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.getByRole('button', { name: /VIP Bạc/ }).first().press('Enter');
  await expect(page.getByTestId('vip-frames')).toBeFocused();
  const preview = page.getByTestId('vip-preview');
  await preview.scrollIntoViewIfNeeded();
  await expect(preview).toBeInViewport();
  expect((await art).ok()).toBe(true);
  const wings = preview.locator('.wing');
  let previousWidth = 0;
  const photo = preview.locator('.portrait');
  const originalWidth = await photo.evaluate(node => node.clientWidth);
  for (const rank of ['Silver', 'Gold', 'Diamond']) {
    const option = page.locator(`[data-rank="${rank}"]`);
    await option.press('Enter');
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await expect(preview).toHaveAttribute('data-tier', rank);
    const primaryWings = preview.locator('.wing:not(.lower)');
    await expect(primaryWings).toHaveCount(2);
    await expect(preview.locator('.wing.lower')).toHaveCount(rank === 'Silver' ? 0 : 2);
    await expect(preview.locator('.plumes')).toHaveCount(rank === 'Diamond' ? 2 : 0);
    // Every visible layer must have a decodable image, including the extra diamond feathers.
    const dimensions = await preview.locator('.frame, .wing, .plumes, .heart').evaluateAll(async layers => {
      const urls = layers.map(layer => getComputedStyle(layer).backgroundImage.slice(5, -2));
      return Promise.all([...new Set(urls)].map(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image.naturalWidth;
      }));
    });
    expect(dimensions).toHaveLength(rank === 'Diamond' ? 2 : 1);
    expect(Math.max(...dimensions)).toBeGreaterThanOrEqual(640);
    const width = await primaryWings.first().evaluate(node => node.clientWidth);
    expect(width).toBeGreaterThan(previousWidth);
    previousWidth = width;
    await expect.poll(() => wings.evaluateAll(nodes => nodes.every(node =>
      node.getAnimations().some(animation => animation.playState === 'running'),
    ))).toBe(true);
    expect(await photo.evaluate(node => node.clientWidth)).toBe(originalWidth);
    await expect(page.getByTestId('guest-account-link').locator('app-guest-avatar')).toHaveAttribute('data-tier', 'Silver');
    await expect(page.getByTestId('guest-profile-avatar')).toHaveAttribute('data-tier', 'Silver');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => preview.evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(wings.first()).toBeVisible();
  await expect(preview.locator('.heart')).toBeVisible();
});

const destination = {
  slug: 'my-khe',
  alt: 'Mỹ Khê trong nắng sớm',
  source: 'LuxeStay',
  url: '/images/danang-ocean-suites.webp',
  illustrative: true,
};
const room = {
  roomTypeId: '00000000-0000-4000-8000-000000001012',
  propertyId,
  roomTypeName: 'Suite hướng biển',
  propertySlug: 'hai-van',
  propertyName: 'Hải Vân',
  city: 'Đà Nẵng',
  address: 'Mỹ Khê',
  standardOccupancy: 2,
  maxOccupancy: 4,
  description: 'Ban công hướng biển',
  basePriceNight: 1500000,
  matchReason: 'Gần Mỹ Khê',
  imageUrl: '/images/family-ocean-suite.webp',
};

function reply(text: string) {
  return {
    text,
    groundingChunks: [],
    recommendedRooms: [],
    modelUsed: 'rules',
    extractedFilters: { amenities: [] },
    isFallback: true,
  };
}

async function openChat(page: Page) {
  await page.getByTestId('ai-fab').click();
  const dialog = page.getByTestId('ai-chat-panel');
  await expect(dialog).toBeVisible();
  return dialog;
}

for (const width of [320, 390, 1440]) {
  test(
    'Guest chat stays at 85% of the visible viewport before and after sending, ' + width + 'px',
    async ({ page }) => {
      await mockExperience(page);
      await page.setViewportSize({ width, height: 812 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.route('**/api/ai/chat', (route) =>
        ok(route, reply('Chào bạn, mình có thể giúp gì?')),
      );
      await page.goto('/booking/lookup');

      const trigger = page.getByTestId('ai-fab');
      await expect(trigger).toBeInViewport();
      expect(await trigger.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThan(406);
      const chat = await openChat(page);
      const checkHeight = async () => {
        await expect
          .poll(() =>
            chat.evaluate((el) =>
              Math.abs(
                el.getBoundingClientRect().height - 0.85 * (visualViewport?.height ?? innerHeight),
              ),
            ),
          )
          .toBeLessThanOrEqual(2);
        await expect(chat.getByRole('textbox')).toBeInViewport({ ratio: 0.95 });
        expect(await chat.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      };
      await checkHeight();
      const draft = chat.getByRole('textbox');
      await draft.fill('Chào bạn');
      await draft.press('Enter');
      await expect(chat.getByRole('log')).toContainText('mình có thể giúp gì?');
      await checkHeight();
      // A smaller viewport exercises resize handling, not a physical device keyboard.
      await page.setViewportSize({ width, height: 490 });
      await checkHeight();
      await draft.fill('Tin chưa gửi');
      await draft.press('Escape');
      await expect(trigger).toBeFocused();
      await openChat(page);
      await expect(draft).toHaveValue('Tin chưa gửi');
    },
  );
}

test('Guest previews the destination, keeps the draft, then gets the right room and route', async ({
  page,
}) => {
  await mockExperience(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const questions: { message: string; messages: { role: string; content: string }[] }[] = [];
  await page.route('**/api/ai/chat', (route) => {
    questions.push(route.request().postDataJSON());
    return ok(
      route,
      questions.length === 1
        ? { ...reply('Bạn có thể ghé Mỹ Khê.'), destinationImages: [destination] }
        : { ...reply('Tham khảo phòng gần Mỹ Khê.'), recommendedRooms: [room] },
    );
  });

  await page.goto('/booking/lookup');
  const chat = await openChat(page);
  const draft = chat.getByRole('textbox');
  await draft.fill('Ở Đà Nẵng nên đi biển nào?');
  await draft.press('Enter');
  const photo = chat.getByRole('log').getByAltText(destination.alt);
  await expect(photo).toBeVisible();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(chat.getByRole('log')).toContainText(/minh h[oọ]a/i);
  await draft.fill('Có phòng nào gần đó?');
  await photo.click();
  await expect(page.getByAltText(destination.alt)).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(draft).toHaveValue('Có phòng nào gần đó?');
  await draft.press('Enter');
  await expect(chat.getByRole('log')).toContainText(room.roomTypeName);
  await expect(chat.locator('img[src*="family-ocean-suite"]')).toBeVisible();
  await expect(chat.locator('a[href*="hai-van"]').first()).toBeVisible();
  expect(questions).toHaveLength(2);
  expect(questions[1].messages.slice(-2)).toEqual([
    { role: 'user', content: questions[0].message },
    { role: 'assistant', content: 'Bạn có thể ghé Mỹ Khê.' },
  ]);
});

test('Retrying after a transient failure preserves a single user turn', async ({ page }) => {
  await mockExperience(page);
  let attempts = 0;
  await page.route('**/api/ai/chat', (route) =>
    ++attempts === 1
      ? route.abort('connectionreset')
      : ok(route, reply('Có thể ngắm bình minh tại Mỹ Khê.')),
  );
  await page.goto('/booking/lookup');
  const chat = await openChat(page);
  const draft = chat.getByRole('textbox');
  const question = 'Đi biển lúc nào đẹp?';
  await draft.fill(question);
  await draft.press('Enter');
  await chat.getByRole('button', { name: 'Thử lại' }).click();
  await expect(chat.getByRole('log')).toContainText('Có thể ngắm bình minh tại Mỹ Khê.');
  await expect(chat.getByText(question, { exact: true })).toHaveCount(1);
  expect(attempts).toBe(2);
});

test('A signed-in guest can reopen a saved chat then remove it without sending private messages to public chat', async ({
  page,
}) => {
  await mockExperience(page);
  await asUser(page, 'Customer', lan, 'Lan');
  const id = '00000000-0000-4000-8000-000000000098';
  const title = 'Tìm phòng ở Hội An';
  const text = 'Bạn từng hỏi về Hội An.';
  const now = new Date();
  const thread = {
    id,
    title,
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 90 * 86400000).toISOString(),
  };
  let deleted = false;
  let privateSends = 0;
  let publicSends = 0;
  await page.route('**/api/ai/chat', (route) => {
    publicSends++;
    return route.abort();
  });
  await page.route('**/api/guest/conversations**', (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    expect(request.headers().authorization).toMatch(/^Bearer mock\./);
    if (path.endsWith('/conversations')) return ok(route, deleted ? [] : [thread]);
    if (path.endsWith('/' + id) && request.method() === 'DELETE') {
      deleted = true;
      return ok(route, true);
    }
    expect(path).toBe('/api/guest/conversations/' + id + '/messages');
    if (request.method() === 'POST') {
      expect(request.postDataJSON()).toMatchObject({
        message: 'Mình từng hỏi ở đâu?',
        clientMessageId: expect.any(String),
      });
      privateSends++;
      return ok(route, reply(text));
    }
    return ok(route, [
      {
        id: crypto.randomUUID(),
        role: 'user',
        content: 'Phòng gia đình ở Hội An',
        createdAt: thread.updatedAt,
      },
    ]);
  });
  await page.goto('/booking/lookup');
  const chat = await openChat(page);
  await page.getByTestId('ai-history').click();
  await page.getByText(title, { exact: true }).click();
  await expect(chat.getByRole('log')).toContainText('Phòng gia đình ở Hội An');
  await chat.getByRole('textbox').fill('Mình từng hỏi ở đâu?');
  await chat.getByRole('textbox').press('Enter');
  await expect(chat.getByRole('log')).toContainText(text);
  expect(privateSends).toBe(1);
  expect(publicSends).toBe(0);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(
    text,
  );
  await page.getByTestId('ai-history').click();
  await expect(page.getByTestId('ai-history-panel')).toContainText('90 ngày');
  await page.getByTestId('ai-chat-delete').click();
  await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect.poll(() => deleted).toBe(true);
  await expect(chat.getByText(text)).toHaveCount(0);
  await page.reload();
  await openChat(page);
  await page.getByTestId('ai-history').click();
  await expect(page.getByTestId('ai-history-panel')).toContainText('Chưa có cuộc trò chuyện');
  await expect(page.getByText(title, { exact: true })).toHaveCount(0);
});

test('Expired rows cannot be reopened and an open thread disappears at its UTC boundary', async ({
  page,
}) => {
  await mockExperience(page);
  await asUser(page, 'Customer', lan, 'Lan');
  const start = new Date('2026-09-01T12:00:00Z');
  await page.clock.install({ time: start });
  const rows = [
    {
      id: crypto.randomUUID(),
      title: 'Cuộc trò chuyện đã hết hạn',
      expiresAt: start.toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: 'Cuộc trò chuyện sắp hết hạn',
      expiresAt: new Date(+start + 60000).toISOString(),
    },
  ];
  const content = 'Tin cá nhân cần xóa';
  await page.route('**/api/guest/conversations**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/conversations')) return ok(route, rows);
    expect(path).toBe('/api/guest/conversations/' + rows[1].id + '/messages');
    return ok(route, [
      { id: crypto.randomUUID(), content, role: 'user', createdAt: start.toISOString() },
    ]);
  });
  await page.goto('/booking/lookup');
  const chat = await openChat(page);
  await page.getByTestId('ai-history').click();
  await expect(page.getByTestId('ai-chat-resume')).toHaveCount(1);
  await expect(page.getByTestId('ai-chat-resume')).toContainText(rows[1].title);
  await page.getByTestId('ai-chat-resume').click();
  await expect(chat.getByRole('log')).toContainText(content);
  await page.clock.fastForward(60001);
  await expect(chat.getByRole('log')).not.toContainText(content);
  await expect(chat.getByRole('textbox')).toBeEnabled();
});
