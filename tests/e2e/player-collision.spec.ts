import { test, expect } from '@playwright/test';

test('player collides with furniture while clear aisles remain walkable', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://mhdprogrammingdz-arch.github.io/mahdjeb-emperor/';
  await page.goto(baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'e2e=1');
  await expect(page.locator('canvas')).toBeVisible();

  await page.evaluate(() => (window as any).__mahdjebE2E.startSimulation());
  const positions = await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    return {
      counter: game.canStandAt(0, -3.1),
      griddle: game.canStandAt(3.4, -4.8),
      prepTable: game.canStandAt(4.35, -4.15),
      diningTable: game.canStandAt(6.45, 1.82),
      diningChair: game.canStandAt(6.45, .55),
      waitingBench: game.canStandAt(-8.65, 3.25),
      kitchen: game.canStandAt(-7.25, -6.15),
      cabinet: game.canStandAt(10.55, -5.15),
      fountain: game.canStandAt(0, 96),
      aisle: game.canStandAt(0, 0),
      kitchenApproach: game.canStandAt(1.7, -5.8),
      shopEntryRoute: [[0, 8.7], [-3.8, 8.7], [-3.8, -4.75], [1.45, -4.75]]
        .map(([x, z]) => game.canStandAt(x, z))
    };
  });

  expect(positions.counter).toBe(false);
  expect(positions.griddle).toBe(false);
  expect(positions.prepTable).toBe(false);
  expect(positions.diningTable).toBe(false);
  expect(positions.diningChair).toBe(false);
  expect(positions.waitingBench).toBe(false);
  expect(positions.kitchen).toBe(false);
  expect(positions.cabinet).toBe(false);
  expect(positions.fountain).toBe(false);
  expect(positions.aisle).toBe(true);
  expect(positions.kitchenApproach, 'The aisle beside the tajine must stay open so the player can reach the cooking area').toBe(true);
  expect(positions.shopEntryRoute).toEqual([true, true, true, true]);
  expect(positions.shopEntryRoute[3], 'The final kitchen approach waypoint must remain clear').toBe(true);
  const corridor = await page.evaluate(() => {
    const game = (window as any).__mahdjebE2E;
    return [-3.8, -3, -2, -1, 0, 1, 1.45].map(x => game.canStandAt(x, -4.75));
  });
  expect(corridor, 'Every point through the counter opening must be walkable').toEqual([true, true, true, true, true, true, true]);

  await page.evaluate(() => (window as any).__mahdjebE2E.movePlayerTo(0, 0));
  const enteredFurniture = await page.evaluate(() =>
    (window as any).__mahdjebE2E.tryMovePlayerTo(6.45, 1.82)
  );
  expect(enteredFurniture).toBe(false);
  expect(pageErrors, 'Furniture collision should not cause browser errors').toEqual([]);
});
