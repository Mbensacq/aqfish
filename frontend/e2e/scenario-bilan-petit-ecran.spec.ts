import { expect, test } from '@playwright/test';

import {
  NITROGEN_CYCLE_SCENARIO,
  NITROGEN_FISH,
  scenarioStartWorld,
} from '../src/app/sim/classroom-scenario';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { applySpeciesCountsInPlace } from '../src/app/sim/species-counts';
import type { MutableWaterState } from '../src/app/sim/water';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Bilan imprimable d'un scénario (#1134) sur petit écran (390 × 844) : la feuille tient dans la
 * largeur, ses boutons restent atteignables et « Fermer » la referme.
 */

function finishedTank(): string {
  const world = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
  world.tick = 60 * 3600;
  world.time = 3600;
  applySpeciesCountsInPlace(world, [{ species: 'guppy', count: NITROGEN_FISH }]);
  world.nextFoodId += 1;
  const water = world.water as MutableWaterState;
  water.ammonia = 0.2;
  water.nitrite = 0.05;
  world.maintenance = {
    lastDone: { waterChange: world.time, filter: 0, waterTest: world.time, prune: 0 },
    log: [
      { task: 'waterTest', time: world.time },
      { task: 'waterChange', time: world.time },
    ],
  };
  return serializeWorld(world, { ...DEFAULT_SAVE_SETTINGS, speed: 0 });
}

test.use({ viewport: { width: 390, height: 844 } });

test('bilan du scénario sur petit écran : largeur tenue, boutons atteignables, fermeture', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=cycle-azote');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'scenario.json',
    mimeType: 'application/json',
    buffer: Buffer.from(finishedTank()),
  });
  await fermerReglages(page);
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-step', 'fin');
  await page.locator('[data-scenario-print]').click();
  const report = page.locator('[data-scenario-report]');
  await expect(report).toBeVisible();

  const box = await report.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const printButton = page.locator('[data-scenario-report-print]');
  await printButton.scrollIntoViewIfNeeded();
  await expect(printButton).toBeInViewport();
  const close = report.getByRole('button', { name: 'Fermer' });
  await close.scrollIntoViewIfNeeded();
  await expect(close).toBeInViewport();
  await close.click();
  await expect(report).toBeHidden();
  expect(errors).toEqual([]);
});
