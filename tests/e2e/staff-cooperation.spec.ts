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
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0].experience), { timeout: 3_000 }).toBe(6);
  await expect(cleaner.locator('.staff-skill-meta')).toContainText('6/60 خبرة');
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

  state = await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.finishStaffRest('موظف المشتريات');
    game.spawnTestDirt();
    game.runStaffShiftScheduler();
    return game.getState();
  });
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

test('employee skill promotions increase work speed and persist after reload', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    try { if (sessionStorage.getItem('mahjouba-test-seed-once') === '1') return; } catch { /* first about:blank document */ }
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'عامل الترقية للاختبار', role: 'عامل النظافة', morale: 100, experience: 50 }]
    }));
    try { sessionStorage.setItem('mahjouba-test-seed-once', '1'); } catch { /* first about:blank document */ }
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.locator('#management-toggle').click();
  const card = page.locator('#staff-list .staff-card').first();
  await expect(card.locator('.staff-skill-meta')).toContainText('المستوى 1 · 50/60 خبرة');
  const initial = await page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0]);
  expect(initial.workRate).toBeCloseTo(1, 3);

  await page.evaluate(() => (window as any).__mahdjebE2E.awardStaffExperience('عامل النظافة', 10));
  const promoted = await page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0]);
  expect(promoted.experience).toBe(60);
  expect(promoted.level).toBe(2);
  expect(promoted.workRate).toBeCloseTo(1.035, 3);
  await expect(card.locator('.staff-skill-meta')).toContainText('المستوى 2 · 0/90 خبرة');

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.locator('#management-toggle').click();
  const restored = await page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0]);
  expect(restored.experience).toBe(60);
  expect(restored.level).toBe(2);
  expect(restored.workRate).toBeCloseTo(1.035, 3);
  expect(pageErrors, 'Employee skill progression should persist without browser errors').toEqual([]);
});


test('experienced buyer receives supplier discounts on real restock costs', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [{ name: 'مسؤول مشتريات خبير', role: 'موظف المشتريات', morale: 100, experience: 420 }]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.locator('#management-toggle').click();

  const state = await page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[0]);
  expect(state.level).toBe(5);
  expect(state.purchaseDiscount).toBeCloseTo(0.08, 5);
  const quote = await page.evaluate(() => (window as any).__mahdjebE2E.getStaffPurchaseQuote('موظف المشتريات', ['flour']));
  expect(quote.discount).toBeCloseTo(0.08, 5);
  expect(quote.cost).toBe(166);
  await expect(page.locator('#staff-list .staff-card .staff-skill-meta')).toContainText('خصم مورد 8%');
  expect(pageErrors, 'Buyer skill discounts should not cause browser errors').toEqual([]);
});

test('experienced department heads coordinate their team and keep the role after reload', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    try { if (sessionStorage.getItem('mahjouba-leadership-seed-once') === '1') return; } catch { /* first about:blank document */ }
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [
        { name: 'رئيس قسم النظافة', role: 'عامل النظافة', morale: 100, experience: 150 },
        { name: 'عامل المطبخ', role: 'طباخ مستقل', morale: 100, experience: 0 }
      ]
    }));
    try { sessionStorage.setItem('mahjouba-leadership-seed-once', '1'); } catch { /* first about:blank document */ }
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await expect(page.locator('#start-screen')).toHaveClass(/hidden/);
  await page.locator('#management-toggle').click();

  const cards = page.locator('#staff-list .staff-card');
  const leaderCard = cards.nth(0);
  const teammateCard = cards.nth(1);
  const before = await page.evaluate(() => (window as any).__mahdjebE2E.getState().staff[1].workRate);
  await expect(leaderCard.locator('.staff-supervisor-button')).toBeEnabled();
  await expect(teammateCard.locator('.staff-supervisor-button')).toBeDisabled();

  await leaderCard.locator('.staff-supervisor-button').click();
  let state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.staff[0].isSupervisor).toBe(true);
  expect(state.staff[1].isSupervisor).toBe(false);
  expect(state.staff[1].leadershipBonus).toBeCloseTo(0.05, 5);
  expect(state.staff[1].workRate / before).toBeCloseTo(1.05, 2);
  await expect(leaderCard.locator('.staff-supervisor-button')).toContainText('إعفاء من رئاسة القسم');
  await expect(teammateCard.locator('.staff-leadership-meta')).toContainText('تنسيق +5%');

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.locator('#management-toggle').click();
  state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.staff[0].isSupervisor).toBe(true);
  expect(state.staff[1].leadershipBonus).toBeCloseTo(0.05, 5);
  expect(pageErrors, 'Department head coordination should persist without browser errors').toEqual([]);
});


test('the department head can hold a team briefing and restore each employee task', async ({ page }) => {
  test.setTimeout(75_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [
        { name: 'رئيس اجتماع الاختبار', role: 'موظف المشتريات', morale: 60 },
        { name: 'عامل اجتماع الاختبار', role: 'عامل النظافة', morale: 60 }
      ]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.clearTestDirt();
    game.setStaffRoutineStage('موظف المشتريات', 'briefing-route-buyer');
    game.setStaffRoutineStage('عامل النظافة', 'briefing-route-cleaner');
    game.awardStaffExperience('موظف المشتريات', 150);
    game.appointStaffSupervisor('موظف المشتريات');
  });
  await page.locator('#management-toggle').click();
  const leaderCard = page.locator('#staff-list .staff-card').first();
  const meetingButton = leaderCard.locator('.staff-meeting-button');
  await expect(meetingButton).toBeVisible();
  await expect(meetingButton).toBeEnabled();
  await meetingButton.click();
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffMeetingActive), { timeout: 5_000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffMeetingPhase), { timeout: 25_000 }).toBe('briefing');
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffMeetingActive), { timeout: 35_000 }).toBe(false);
  const state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.staff[0].morale).toBeGreaterThanOrEqual(68);
  expect(state.staff[1].morale).toBeGreaterThanOrEqual(68);
  expect(state.staff[0].experience).toBe(154);
  expect(state.staff[1].experience).toBe(4);
  expect(state.staff[0].taskStage).toBe('briefing-route-buyer');
  expect(state.staff[1].taskStage).toBe('briefing-route-cleaner');
  expect(pageErrors, 'A team briefing should not cause uncaught browser errors').toEqual([]);
});

test('an accepted customer order interrupts a team briefing immediately', async ({ page }) => {
  test.setTimeout(60_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [
        { name: 'رئيس قسم المشتريات', role: 'موظف المشتريات', morale: 80, experience: 150 },
        { name: 'الطباخ المساعد', role: 'طباخ مستقل', morale: 80 }
      ]
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.clearTestDirt();
    game.appointStaffSupervisor('موظف المشتريات');
  });
  await page.locator('#management-toggle').click();
  const meetingButton = page.locator('#staff-list .staff-card').first().locator('.staff-meeting-button');
  await expect(meetingButton).toBeEnabled();
  await meetingButton.click();
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffMeetingActive), { timeout: 5_000 }).toBe(true);
  await page.evaluate(() => (window as any).__mahdjebE2E.startTestOrder());
  await expect(page.locator('#dialogue-panel')).not.toHaveClass(/hidden/, { timeout: 10_000 });
  await page.locator('#dialogue-accept').click();
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffMeetingActive), { timeout: 5_000 }).toBe(false);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffOrderPrepActive), { timeout: 5_000 }).toBe(true);
  const state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.staff.find((worker: any) => worker.role === 'موظف المشتريات')?.taskStage).toBe('orderPrepPickup');
  expect(state.staff.find((worker: any) => worker.role === 'طباخ مستقل')?.taskStage).toBe('orderPrep');
  expect(pageErrors, 'Customer orders should take priority over team meetings without browser errors').toEqual([]);
});

 
test('the in-game day and weather change neighborhood demand', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 80, completed: 0, xp: 0, level: 1,
      ingredientStock: { flour: 20, oil: 20, onion: 20, tomato: 20, pepper: 20, chicken: 20, meat: 20, cheese: 20, sardine: 20, merguez: 20, harissa: 20 }
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.setWorldClock(12, 30);
    game.setWorldWeather('rain');
  });
  let state = await page.evaluate(() => (window as any).__mahdjebE2E.getWorldState());
  expect(state.phase).toBe('lunch');
  expect(state.weather).toBe('rain');
  expect(state.deliveryFactor).toBeGreaterThan(1);
  await page.evaluate(() => (window as any).__mahdjebE2E.setWorldClock(22, 0));
  state = await page.evaluate(() => (window as any).__mahdjebE2E.getWorldState());
  expect(state.phase).toBe('night');
  expect(state.trafficCars).toBe(2);
  await expect(page.locator('#world-hud')).toBeVisible();
  expect(pageErrors, 'Day/night and weather updates should not throw browser errors').toEqual([]);
});

test('three neighborhood tasting visitors create a playable side activity', async ({ page }) => {
  test.setTimeout(60_000);
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 85, completed: 0, xp: 0, level: 1,
      ingredientStock: { flour: 40, oil: 40, onion: 40, tomato: 40, pepper: 40, chicken: 20, meat: 20, cheese: 20, sardine: 20, merguez: 20, harissa: 20 }
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.setWorldWeather('clear');
    game.moveToTastingStand();
  });
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getWorldState().tastingActive), { timeout: 5_000 }).toBe(true);
  await expect(page.locator('#tasting-hud')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getWorldState().tastingServed), { timeout: 40_000 }).toBe(3);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getWorldState().tastingActive), { timeout: 5_000 }).toBe(false);
  const state = await page.evaluate(() => (window as any).__mahdjebE2E.getWorldState());
  expect(state.lastTastingScore).toBeGreaterThanOrEqual(6);
  expect(pageErrors, 'The tasting campaign should not throw browser errors').toEqual([]);
});
 
test('the briefing phase finishes even when staff do not hold exact formation positions', async ({ page }) => {
  test.setTimeout(45_000);
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 100, completed: 0, xp: 0, level: 1,
      staff: [
        { name: 'رئيس الاجتماع', role: 'موظف المشتريات', morale: 60, experience: 150 },
        { name: 'زميل الاجتماع', role: 'عامل النظافة', morale: 60 }
      ],
      ingredientStock: { flour: 100, oil: 100, onion: 100, tomato: 100, pepper: 100 }
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();game.clearTestDirt();game.awardStaffExperience('موظف المشتريات', 150);game.appointStaffSupervisor('موظف المشتريات');
  });
  await page.locator('#management-toggle').click();
  await page.locator('#staff-list .staff-card').first().locator('.staff-meeting-button').click();
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffMeetingActive), { timeout: 5_000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).__mahdjebE2E.getState().staffMeetingActive), { timeout: 25_000 }).toBe(false);
});


test('the plaza cleanup mission requires collecting three visible pieces and reporting back', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 70, completed: 0, xp: 0, level: 1,
      ingredientStock: { flour: 20, oil: 20, onion: 20, tomato: 20, pepper: 20, chicken: 20, meat: 20, cheese: 20, sardine: 20, merguez: 20, harissa: 20 }
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.movePlayerTo(7.1, 89.5);
    game.interact();
  });
  expect((await page.evaluate(() => (window as any).__mahdjebE2E.getDailyMissions())).activeId).toBe('cleanup');
  for (const [x, z] of [[-3.5, 91.2], [4.1, 94.7], [-3.8, 102.5]]) {
    await page.evaluate(([px, pz]) => {
      const game = (window as any).__mahdjebE2E;
      game.movePlayerTo(px, pz);
      game.interact();
    }, [x, z]);
  }
  let mission = await page.evaluate(() => (window as any).__mahdjebE2E.getDailyMissions());
  expect(mission.litterCollected).toBe(3);
  expect(mission.ready).toBe(true);
  const beforeMoney = await page.evaluate(() => (window as any).__mahdjebE2E.getState().money);
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.movePlayerTo(7.1, 89.5);
    game.interact();
  });
  mission = await page.evaluate(() => (window as any).__mahdjebE2E.getDailyMissions());
  const afterMoney = await page.evaluate(() => (window as any).__mahdjebE2E.getState().money);
  expect(mission.completed).toContain('cleanup');
  expect(mission.activeId).toBeNull();
  expect(afterMoney - beforeMoney).toBe(380);
  await expect(page.locator('#daily-mission-widget')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('the market errand counts only confirmed flour and oil purchases then requires reporting back', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 70, completed: 0, xp: 0, level: 1,
      ingredientStock: { flour: 20, oil: 20, onion: 20, tomato: 20, pepper: 20, chicken: 20, meat: 20, cheese: 20, sardine: 20, merguez: 20, harissa: 20 }
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.movePlayerTo(-7.1, 89.5);
    game.interact();
    game.movePlayerTo(-8.1, 39);
    game.interact();
  });
  await expect(page.locator('#market-panel')).not.toHaveClass(/hidden/);
  await page.locator('#market-catalog button[data-ingredient="flour"][data-market-change="1"]').click();
  await page.locator('#market-catalog button[data-ingredient="oil"][data-market-change="1"]').click();
  await page.locator('#market-buy').click();
  let mission = await page.evaluate(() => (window as any).__mahdjebE2E.getDailyMissions());
  expect(mission.flourBought).toBe(10);
  expect(mission.oilBought).toBe(10);
  await page.locator('#market-close').click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.movePlayerTo(-7.1, 89.5);
    game.interact();
  });
  mission = await page.evaluate(() => (window as any).__mahdjebE2E.getDailyMissions());
  expect(mission.completed).toContain('market');
  expect(mission.activeId).toBeNull();
});

test('the delivery parcel stays saved between pickup and hand-off and new days reset daily missions', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 100000, reputation: 70, completed: 0, xp: 0, level: 1,
      ingredientStock: { flour: 20, oil: 20, onion: 20, tomato: 20, pepper: 20, chicken: 20, meat: 20, cheese: 20, sardine: 20, merguez: 20, harissa: 20 }
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.movePlayerTo(-7.1, 102.5);
    game.interact();
    game.movePlayerTo(0, 14.8);
    game.interact();
  });
  expect((await page.evaluate(() => (window as any).__mahdjebE2E.getDailyMissions())).parcelPicked).toBe(true);
  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.movePlayerTo(-7.1, 102.5);
    game.interact();
  });
  let mission = await page.evaluate(() => (window as any).__mahdjebE2E.getDailyMissions());
  expect(mission.completed).toContain('parcel');
  expect(mission.activeId).toBeNull();
  const day = mission.day;
  await page.evaluate(() => (window as any).__mahdjebE2E.advanceWorldDay());
  mission = await page.evaluate(() => (window as any).__mahdjebE2E.getDailyMissions());
  expect(mission.day).toBe(day + 1);
  expect(mission.completed).toEqual([]);
  expect(mission.activeId).toBeNull();
});


test('the plaza bakery and cafe can be entered and provide useful shop services', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mahjouba-simulator-save-v1', JSON.stringify({
      money: 1000, reputation: 85, completed: 0, xp: 0, level: 1,
      ingredientStock: { flour: 20, oil: 20, onion: 20, tomato: 20, pepper: 20, chicken: 20, meat: 20, cheese: 20, sardine: 20, merguez: 20, harissa: 20 }
    }));
  });
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: /افتح باب المحل وادخل/ }).click();
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.startSimulation();
    game.movePlayerTo(-11, 106.6);
    game.interact();
  });
  let state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.businesses.find((business: any) => business.id === 'bakery')?.doorOpen).toBe(true);
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.movePlayerTo(-11, 104.0);
    game.interact();
  });
  await expect(page.locator('#plaza-business-panel')).toBeVisible();
  await page.locator('#plaza-business-buy').click();
  state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.money).toBe(850);
  expect(state.ingredients.flour).toBe(30);
  await page.locator('#plaza-business-close').click();
  // Staying inside the bakery must not let the timed door close and trap the player.
  await page.waitForTimeout(6_200);
  state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.businesses.find((business: any) => business.id === 'bakery')?.doorOpen).toBe(true);
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.movePlayerTo(-11, 108.5);
  });
  await page.waitForTimeout(6_200);
  state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.businesses.find((business: any) => business.id === 'bakery')?.doorOpen).toBe(false);
  await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    game.movePlayerTo(11, 106.6);
    game.interact();
    game.movePlayerTo(11, 104.0);
    game.interact();
  });
  await expect(page.locator('#plaza-business-panel')).toBeVisible();
  await page.locator('#plaza-business-buy').click();
  state = await page.evaluate(() => (window as any).__mahdjebE2E.getState());
  expect(state.money).toBe(790);
  expect(state.playerCoffeeBoost).toBeGreaterThan(0);
});
