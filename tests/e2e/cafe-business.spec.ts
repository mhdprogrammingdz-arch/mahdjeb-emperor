import { test, expect } from '@playwright/test';

test('plaza cafe receives a walk-in customer and records a profitable coffee sale', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();

  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  const before = await page.evaluate(() => (window as any).__mahdjebE2E.getState().money);
  await page.evaluate(() => (window as any).__mahdjebE2E.spawnCafeTestCustomer());

  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getCafeState().waiting)).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getCafeState().visits)).toBe(1);
  await page.evaluate(() => (window as any).__mahdjebE2E.serveCafeTestOrder());

  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getCafeState().served)).toBe(1);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getCafeState().revenue)).toBe(140);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getCafeState().profit)).toBe(110);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().money)).toBe(before + 110);
  const beforeUpgrade = await page.evaluate(() => (window as any).__mahdjebE2E.getState().money);
  await page.evaluate(() => (window as any).__mahdjebE2E.upgradeCafeTest());
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getCafeState().level)).toBe(2);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().money)).toBe(beforeUpgrade - 900);
  expect(pageErrors, 'The cafe service should not throw browser errors').toEqual([]);
});
