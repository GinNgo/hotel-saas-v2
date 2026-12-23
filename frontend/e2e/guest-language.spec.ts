import { expect, test } from '@playwright/test';

for (const width of [1440, 375]) {
  test('Guest can switch language without losing a search at ' + width + 'px @public', async ({ page }) => {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
    const switchLanguage = async () => {
      const menu = page.getByTestId('guest-menu-toggle');
      if (width === 375) await menu.click();
      await page.locator('[data-testid="language-switcher-toggle"]:visible').click();
      if (width === 375 && await menu.getAttribute('aria-expanded') === 'true') {
        await page.keyboard.press('Escape');
      }
    };
    await page.goto('/booking');
    await expect(page.getByText('Di Sản Việt Nam', { exact: true }).first()).toBeVisible();
    await switchLanguage();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Vietnamese heritage');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Vietnamese heritage');
    const link = page.locator('a[href*="/booking/properties/"]:visible').first();
    await expect(link).toBeVisible();
    await link.click();
    const stay = page.locator('[data-testid="stay-summary-window"]:visible').first();
    const guests = page.locator('[data-testid="stay-summary-guests"]:visible').first();
    await expect(stay).toBeVisible();
    await expect(guests).toContainText(/guest/);
    const query = page.url();
    const numbers = (text: string) => text.match(/\d+/g);
    const dates = numbers(await stay.innerText());
    const count = numbers(await guests.innerText());
    await switchLanguage();
    await expect(guests).toContainText('khách');
    expect(page.url()).toBe(query);
    expect(numbers(await stay.innerText())).toEqual(dates);
    expect(numbers(await guests.innerText())).toEqual(count);
    await page.goto('/booking/lookup');
    await page.getByRole('button', { name: 'Tra cứu ngay' }).click();
    await expect(page.getByText('Vui lòng nhập mã tra cứu đặt phòng.')).toBeVisible();
    await switchLanguage();
    await expect(page.getByText('Enter your booking lookup code.')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}
