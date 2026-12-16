import { test, expect } from '@playwright/test';

test('shop starts and the buyer and assistant chef cooperate on a customer order', async ({ page }) => {
  test.setTimeout(120_000);
  const pageErrors: string[] = [];

  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000,
      reputation: 100,
      completed: 0,
      xp: 0,
      level: 1,
      staff: [
        { name: 'عامل المشتريات للاختبار', role: 'موظف المشتريات', morale: 100 },
        { name: 'الطباخ المساعد للاختبار', role: 'طباخ مستقل', morale: 100 }
      ]
    }));
  });

  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.locator('#management-toggle').click();
  const staffCards = page.locator('#staff-list .staff-card');
  await expect(staffCards).toHaveCount(2);
  await expect(staffCards.nth(0)).toContainText('موظف المشتريات');
  await expect(staffCards.nth(1)).toContainText('طباخ مستقل');

  await page.evaluate(() => (window as any).__mahdjebE2E.startTestOrder());
  await expect(page.locator('#dialogue-panel')).not.toHaveClass(/hidden/, { timeout: 10_000 });
  await page.locator('#dialogue-accept').click();
  await expect(page.locator('#dialogue-panel')).toHaveClass(/hidden/);
  await expect(staffCards.nth(0).locator('.staff-task-status')).toContainText('يجمع مكونات الطلب', { timeout: 15_000 });
  await expect(staffCards.nth(1).locator('.staff-task-status')).toContainText('يعجن ويحضر قاعدة الطلب', { timeout: 15_000 });

  // Two occupied roles still leave room to hire a third specialist.
  await page.locator('#applicant-now').click();
  await expect.poll(() => page.evaluate(() => Boolean((window as any).__mahdjebE2E.getState().applicant)), { timeout: 10_000 }).toBe(true);


  expect(pageErrors, 'The game should not throw uncaught browser errors').toEqual([]);
});
