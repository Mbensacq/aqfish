import { expect, test } from '@playwright/test';

/**
 * Nid de bulles du gourami (issue #907) : avec `nid=1`, le bac se charge sans erreur dans
 * toutes les vues, autre graine et petite fenêtre comprises, avant, pendant et après la
 * construction du nid (1 à 3 minutes simulées).
 */

const FRESHWATER = 'population=gourami:4,neon:0,guppy:0,corydora:0';

async function expectCleanLoad(page: import('@playwright/test').Page, url: string): Promise<void> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  expect(errors).toEqual([]);
}

test.describe('Nid de bulles du gourami', () => {
  for (const time of [0, 30, 120, 400]) {
    test(`nid=1 : chargement sans erreur à ${time} s, autre graine`, async ({ page }) => {
      await expectCleanLoad(page, `/?capture=1&seed=7&camera=top&time=${time}&${FRESHWATER}&nid=1`);
    });
  }

  for (const camera of ['front', 'side', 'bottom', 'three-quarter']) {
    test(`nid=1 : vue « ${camera} » sans erreur`, async ({ page }) => {
      await expectCleanLoad(
        page,
        `/?capture=1&seed=42&camera=${camera}&time=120&${FRESHWATER}&nid=1`,
      );
    });
  }

  test('nid=1 : stable en petite fenêtre (390 × 844)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expectCleanLoad(page, `/?capture=1&seed=42&camera=side&time=120&${FRESHWATER}&nid=1`);
  });

  test('sans nid=1 : le bac de gouramis se charge comme avant', async ({ page }) => {
    await expectCleanLoad(page, `/?capture=1&seed=42&camera=side&time=120&${FRESHWATER}`);
  });
});
