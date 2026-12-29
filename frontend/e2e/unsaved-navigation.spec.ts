import { expect, test } from '@playwright/test';
import { login } from './support';

test('canceling Back on a dirty form preserves the previous history entry', async ({ page }) => {
  await login(page, 'OWNER');
  await page.goto('/dashboard');
  await page.locator('a[href="/audit-logs"]:visible').first().click();
  await expect(page).toHaveURL(/\/audit-logs(?:\?|$)/);
  await page.locator('a[href="/properties"]:visible').first().click();
  await page.getByRole('button', { name: 'Thêm chi nhánh' }).first().click();
  const name = page.locator('#prop-name');
  await name.fill('[QA-TEST] Đà Lạt');

  await page.goBack();
  await page.getByRole('button', { name: 'Ở lại chỉnh sửa' }).click();
  await expect(page).toHaveURL(/\/properties(?:\?|$)/);
  await expect(name).toHaveValue('[QA-TEST] Đà Lạt');

  await page.goBack();
  await page.getByRole('button', { name: 'Rời khỏi trang', exact: true }).click();
  await expect(page).toHaveURL(/\/audit-logs(?:\?|$)/);
});
