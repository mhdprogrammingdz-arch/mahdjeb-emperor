import { test, expect } from '@playwright/test';

test('delivery employee packs an order, consumes recipe ingredients once, and loads the courier bike', async ({ page }) => {
  test.setTimeout(60_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000,
      reputation: 100,
      completed: 0,
      xp: 0,
      level: 1,
      staff: [{ name: 'مسؤول التوصيل للاختبار', role: 'موظف التوصيل', morale: 100 }],
      delivery: {
        bikeOwned: true,
        drivers: [{ id: 1, name: 'سائق الاختبار', level: 1, deliveries: 0, earnings: 0, bike: true }],
        selectedDriverId: 1,
        activeDriverId: 0,
        pending: {
          id: 991,
          neighborhood: 'بني مستر',
          customer: 'زبون الاختبار',
          order: [{ id: 'classic', name: 'محجوبة كلاسيكية', quantity: 2, price: 150 }],
          createdAt: Date.now(),
          prepared: false
        },
        active: null,
        timeLeft: 0,
        tripDuration: 0,
        nextIn: 120,
        completed: 0,
        revenue: 0
      }
    }));
  });

  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  const before = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());

  await expect.poll(
    () => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff.find((worker: any) => worker.role === 'موظف التوصيل')?.taskStage),
    { timeout: 20_000 }
  ).toBe('packingDelivery');
  await expect.poll(
    () => page.evaluate(() => (window as any).__mahdjebE2E.getState().delivery.active?.id),
    { timeout: 35_000 }
  ).toBe(991);

  const after = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(Object.keys(after.ingredients).some((id: string) => after.ingredients[id] < before.ingredients[id]), 'Delivery preparation must consume recipe ingredients').toBe(true);
  expect(after.delivery.cargoLoaded, 'The packed meal should be visible in the courier box').toBe(true);
  expect(after.delivery.pending).toBeNull();
  expect(pageErrors, 'Delivery packing and dispatch should not throw browser errors').toEqual([]);
});
