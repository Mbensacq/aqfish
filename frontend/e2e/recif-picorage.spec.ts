import { expect, test, type Page } from '@playwright/test';

import { ALGAE_PATCH_COUNT } from '../src/app/sim/algae';
import { createDayClock } from '../src/app/sim/daylight';
import { serializeWorld } from '../src/app/sim/save';
import { createDefaultWorld } from '../src/app/sim/world';
import type { MutableWorld } from '../src/app/sim/world-types';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Picorage des roches au récif (issue #1394) : récif importé, chirurgiens affamés, vitres
 * couvertes d'algues, midi figé. Les nitrates du récif par défaut sont sous le seuil de pousse :
 * toute baisse de la couverture vient des coups de bec.
 */

const hostEl = (page: Page) => page.locator('app-aquarium-host');

async function importReef(page: Page, cover: number, speed: number): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/?environnement=recif&seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const world = createDefaultWorld(42, 'recif') as MutableWorld;
  world.water = { ...world.water, algae: new Array<number>(ALGAE_PATCH_COUNT).fill(cover) };
  for (const entity of world.entities as { hunger: number }[]) {
    entity.hunger = 1;
  }
  const text = serializeWorld(world, { speed, clock: createDayClock(12, 1200, true) });
  await ouvrirReglages(page, 'Eau et matériel');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'recif.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await expect(hostEl(page)).toHaveAttribute('data-aqfish-speed', String(speed));
  await fermerReglages(page);
  return errors;
}

/** Couverture d'algues en pour cent (`data-aqfish-algae`, « visibles;couverture;éclairage »). */
async function coverage(page: Page): Promise<number> {
  const raw = (await hostEl(page).getAttribute('data-aqfish-algae')) ?? '';
  return Number(raw.split(';')[1]);
}

test.describe('récif : algues et picorage (#1394)', () => {
  test('les chirurgiens affamés font reculer les algues', async ({ page }) => {
    // Rendu logiciel lent en local : le temps simulé avance image par image.
    test.setTimeout(300_000);
    const errors = await importReef(page, 0.2, 4);
    await expect.poll(() => coverage(page), { timeout: 240_000 }).toBeLessThan(20);
    expect(errors).toEqual([]);
  });

  test('vitres couvertes : alerte « algues » et raclette, comme en eau douce', async ({ page }) => {
    const errors = await importReef(page, 1, 0);
    await expect(page.locator('[data-dashboard-status] [data-alert="algae"]')).toContainText(
      'Algues envahissantes',
    );
    const scraper = page.locator('app-view-presets-bar [data-scraper]');
    await scraper.click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-scraper', 'true');
    expect(errors).toEqual([]);
  });
});
