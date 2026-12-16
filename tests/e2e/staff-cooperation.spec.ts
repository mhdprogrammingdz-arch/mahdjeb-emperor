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

  await page.evaluate(() => (window as any).__mahdjebE2E.setStaffRoutineStage('موظف المشتريات', 'toMarket'));
  await page.evaluate(() => (window as any).__mahdjebE2E.startTestOrder());
  await expect(page.locator('#dialogue-panel')).not.toHaveClass(/hidden/, { timeout: 10_000 });
  await page.locator('#dialogue-accept').click();
  await expect(page.locator('#dialogue-panel')).toHaveClass(/hidden/);
  await expect(staffCards.nth(0).locator('.staff-task-status')).toContainText('يجمع مكونات الطلب', { timeout: 15_000 });
  await expect(staffCards.nth(1).locator('.staff-task-status')).toContainText('يعجن ويحضر قاعدة طلب الزبون', { timeout: 15_000 });
  await expect(staffCards.nth(0).locator('.staff-task-meta')).toContainText('أولوية عالية');
  await expect(staffCards.nth(1).locator('.staff-task-meta')).toContainText('أولوية عالية');
  await expect(staffCards.nth(0).locator('.staff-task-meta')).toContainText('يجمع المكونات');
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffOrderPrepActive), { timeout: 60_000 }).toBe(false);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff.find((worker: any) => worker.role === 'موظف المشتريات')?.taskStage), { timeout: 15_000 }).toBe('toMarket');

  expect(pageErrors, 'The game should not throw uncaught browser errors').toEqual([]);
});


test('the cleaner walks to visible floor dirt and removes it', async ({ page }) => {
  test.setTimeout(90_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'عامل النظافة للاختبار', role: 'عامل النظافة', morale: 100 }]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.locator('#management-toggle').click();
  const cleaner = page.locator('#staff-list .staff-card').first();
  await expect(cleaner).toContainText('عامل النظافة');
  await page.evaluate(() => (window as any).__mahdjebE2E.spawnTestDirt());
  await expect(cleaner.locator('.staff-rest-button')).toBeDisabled();
  await expect(cleaner.locator('.staff-task-status')).toContainText('أولوية عاجلة: يتجه لتنظيف بقعة', { timeout: 15_000 });
  await expect(cleaner.locator('.staff-task-meta')).toContainText('أولوية عالية');
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getCleaningDirtCount()), { timeout: 20_000 }).toBe(0);
  expect(pageErrors, 'Cleaning should not cause uncaught browser errors').toEqual([]);
});

test('the buyer immediately prioritizes affordable low stock', async ({ page }) => {
  test.setTimeout(60_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'مسؤول المشتريات للاختبار', role: 'موظف المشتريات', morale: 100 }]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  await page.locator('#management-toggle').click();
  await page.evaluate(() => (window as any).__mahdjebE2E.setStaffRoutineStage('موظف المشتريات', 'idle'));
  await page.evaluate(() => (window as any).__mahdjebE2E.setIngredientStock('flour', 2));
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff.find((worker: any) => worker.role === 'موظف المشتريات')?.taskStage), { timeout: 8_000 }).toBe('toMarket');
  await expect(page.locator('#staff-list .staff-card .staff-task-status').first()).toContainText('بقالة الحومة');
  expect(pageErrors, 'Urgent restocking should not cause uncaught browser errors').toEqual([]);
});

test('low staff morale reduces movement efficiency and is flagged in management', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'عامل اختبار المعنويات', role: 'عامل النظافة', morale: 100 }]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  await page.locator('#management-toggle').click();
  const initialRate = await page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].workRate);
  await page.evaluate(() => (window as any).__mahdjebE2E.setStaffMorale('عامل النظافة', 20));
  const lowMorale = await page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0]);
  expect(initialRate).toBeCloseTo(1, 3);
  expect(lowMorale.workRate).toBeCloseTo(0.76, 2);
  await expect(page.locator('#staff-list .staff-card .staff-task-meta').first()).toContainText('معنويات منخفضة');
  expect(pageErrors, 'Morale-based efficiency should not cause browser errors').toEqual([]);
});


test('exhausted staff take a short break and then resume work', async ({ page }) => {
  test.setTimeout(45_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'عامل الاستراحة للاختبار', role: 'عامل النظافة', morale: 100 }]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  await page.evaluate(() => (window as any).__mahdjebE2E.setStaffRoutineStage('عامل النظافة', 'restTestRoute'));
  await page.evaluate(() => (window as any).__mahdjebE2E.setStaffFatigue('عامل النظافة', 100));
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].restTimer), { timeout: 8_000 }).toBeGreaterThan(0);
  await expect(page.locator('#staff-list .staff-card .staff-task-status').first()).toContainText('استراحة', { timeout: 8_000 });
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].restTravelTimer), { timeout: 8_000 }).toBeGreaterThan(0);
  await page.evaluate(() => (window as any).__mahdjebE2E.finishStaffRest('عامل النظافة'));
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].restTimer), { timeout: 2_000 }).toBe(0);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].fatigue), { timeout: 2_000 }).toBeLessThan(70);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].taskStage), { timeout: 5_000 }).toBe('restTestRoute');
  expect(pageErrors, 'Staff breaks should not cause uncaught browser errors').toEqual([]);
});


test('the buyer can rest when low stock cannot be afforded', async ({ page }) => {
  test.setTimeout(45_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 1, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'عامل مشتريات مرهق', role: 'موظف المشتريات', morale: 100, fatigue: 100 }]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  await page.evaluate(() => (window as any).__mahdjebE2E.setIngredientStock('flour', 2));
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].restTimer), { timeout: 8_000 }).toBeGreaterThan(0);
  await expect(page.locator('#staff-list .staff-card .staff-task-status').first()).toContainText('استراحة', { timeout: 8_000 });
  expect(pageErrors, 'A buyer without restock budget should still rest safely').toEqual([]);
});


test('the manager can send an idle employee to a proper rest break', async ({ page }) => {
  test.setTimeout(45_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'عامل راحة يدوي', role: 'عامل النظافة', morale: 100, fatigue: 0 }]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  await page.locator('#management-toggle').click();
  const card = page.locator('#staff-list .staff-card').first();
  const restButton = card.locator('.staff-rest-button');
  await expect(restButton).toBeEnabled();
  await restButton.click();
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].restTimer), { timeout: 8_000 }).toBeGreaterThan(0);
  await expect(card.locator('.staff-task-status')).toContainText('استراحة', { timeout: 8_000 });
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].restTravelTimer), { timeout: 8_000 }).toBeGreaterThan(0);
  await page.evaluate(() => (window as any).__mahdjebE2E.finishStaffRest('عامل النظافة'));
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].restTimer), { timeout: 2_000 }).toBe(0);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].fatigue), { timeout: 2_000 }).toBeLessThan(70);
  expect(pageErrors, 'Manual staff rest should not cause uncaught browser errors').toEqual([]);
});


test('staff ask for a break before reaching exhaustion', async ({ page }) => {
  test.setTimeout(30_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'عامل يطلب الراحة', role: 'عامل النظافة', morale: 100, fatigue: 0 }]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  await page.locator('#management-toggle').click();
  await page.evaluate(() => (window as any).__mahdjebE2E.setStaffFatigue('عامل يطلب الراحة', 86));
  await expect(page.locator('#staff-list .staff-card .staff-task-meta').first()).toContainText('يطلب استراحة قريباً');
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].fatigueWarningSent), { timeout: 5_000 }).toBe(true);
  expect(pageErrors, 'Staff fatigue warnings should not cause browser errors').toEqual([]);
});

test('the active prep team accelerates when a queue forms', async ({ page }) => {
  test.setTimeout(60_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [
        { name: 'مشتريات وقت الذروة', role: 'موظف المشتريات', morale: 100 },
        { name: 'طباخ وقت الذروة', role: 'طباخ مستقل', morale: 100 }
      ]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => (window as any).__mahdjebE2E.startTestOrder());
  await expect(page.locator('#dialogue-panel')).not.toHaveClass(/hidden/, { timeout: 10_000 });
  await page.locator('#dialogue-accept').click();
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffOrderPrepActive), { timeout: 5_000 }).toBe(true);
  await page.evaluate(() => (window as any).__mahdjebE2E.spawnTestQueueCustomer());
  await page.evaluate(() => (window as any).__mahdjebE2E.spawnTestQueueCustomer());
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff.find((worker: any) => worker.role === 'موظف المشتريات')?.rushMultiplier), { timeout: 5_000 }).toBeGreaterThan(1);
  const team = await page.evaluate(() => (window as any).__mahdjebE2E.getState().staff.filter((worker: any) => ['موظف المشتريات', 'طباخ مستقل'].includes(worker.role)));
  expect(team).toHaveLength(2);
  expect(team.every((worker: any) => worker.rushMultiplier > 1)).toBe(true);
  await page.locator('#management-toggle').click();
  await expect(page.locator('#staff-list .staff-card .staff-task-meta').first()).toContainText('تسريع تلقائي');
  expect(pageErrors, 'Queue acceleration should not cause uncaught browser errors').toEqual([]);
});

test('employee shifts rotate breaks and defer anyone with urgent work', async ({ page }) => {
  test.setTimeout(60_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [
        { name: 'مسؤول المشتريات في الوردية', role: 'موظف المشتريات', morale: 100 },
        { name: 'عامل النظافة في الوردية', role: 'عامل النظافة', morale: 100 }
      ]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  await page.locator('#management-toggle').click();

  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.setStaffShiftElapsed('موظف المشتريات', 90);
    game.setStaffShiftElapsed('عامل النظافة', 90);
    game.runStaffShiftScheduler();
  });
  let state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.staff[0].shiftBreakActive).toBe(true);
  expect(state.staff[0].restTimer).toBeGreaterThan(0);
  expect(state.staff[1].shiftBreakPending).toBe(true);
  expect(state.staff[1].restTimer).toBe(0);
  const cleanerCard = page.locator('#staff-list .staff-card').nth(1);
  await expect(cleanerCard.locator('.staff-rest-button')).toBeDisabled();
  await expect(cleanerCard.locator('.staff-rest-button')).toContainText('الاستراحة مشغولة');
  await expect(page.locator('#staff-list .staff-card').first().locator('.staff-shift-meta')).toContainText('استراحة الوردية');

  await page.evaluate(() => (window as any).__mahdjebE2E.finishStaffRest('موظف المشتريات'));
  await page.evaluate(() => (window as any).__mahdjebE2E.spawnTestDirt());
  await page.evaluate(() => (window as any).__mahdjebE2E.runStaffShiftScheduler());
  state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.staff[1].shiftBreakPending).toBe(true);
  expect(state.staff[1].restTimer).toBe(0);

  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.clearTestDirt();
    game.runStaffShiftScheduler();
  });
  state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.staff[1].shiftBreakActive).toBe(true);
  expect(state.staff.filter((worker: any) => worker.restTimer > 0)).toHaveLength(1);
  expect(pageErrors, 'Shift rotation should preserve urgent cleaning and never overlap breaks').toEqual([]);
});
