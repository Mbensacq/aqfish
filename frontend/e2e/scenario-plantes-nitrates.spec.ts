import { expect, test, type Page } from '@playwright/test';

import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import { PLANTS_NITRATE_SCENARIO, PLANTS_TO_ADD } from '../src/app/sim/classroom-scenarios';
import { addDecorItem, setDecorInPlace } from '../src/app/sim/decor-edit';
import { initialMaintenance, maintenanceDone } from '../src/app/sim/maintenance';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Les plantes et les nitrates » (#1131, ADR 0214) : ouvert par son lien, il part d'un
 * bac sans plantes ; une fois l'eau mesurée, les plantes posées et les poissons nourris (bac
 * importé tel qu'il serait plus tard), la consigne des nitrates affiche la mesure et l'objectif.
 */

/** Bac du scénario après la mesure de l'eau, dix salvinias posées et un repas. */
function plantedTank(): string {
  const world = scenarioStartWorld(PLANTS_NITRATE_SCENARIO);
  world.tick = 60 * 120;
  world.time = 120;
  world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
  let decor = world.decor;
  for (let i = 0; i < PLANTS_TO_ADD; i++) {
    const x = -0.45 + (i % 5) * 0.22;
    const next = addDecorItem(
      decor,
      'floating',
      { x, z: i < 5 ? -0.1 : 0.1 },
      world.seed,
      'tropical',
    );
    if (next === null) {
      throw new Error(`pose refusée en ${x}`);
    }
    decor = next;
  }
  setDecorInPlace(world, decor);
  world.nextFoodId += 1;
  return serializeWorld(world, { ...DEFAULT_SAVE_SETTINGS, speed: 1 });
}

async function importTank(page: Page, text: string): Promise<void> {
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'scenario.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await fermerReglages(page);
}

test('« Les plantes et les nitrates » : bac sans plantes, puis mesure des nitrates', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=plantes-nitrates');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Les plantes et les nitrates');
  await expect(panel).toHaveAttribute('data-step', 'test-water');
  await expect(panel).toHaveAttribute('data-done', '0');

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="three-quarter"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-plantes-nitrates-three-quarter.png` });
  }

  await importTank(page, plantedTank());
  await expect(panel).toHaveAttribute('data-step', 'nitrate');
  await expect(panel).toHaveAttribute('data-done', '3');
  await expect(page.locator('[data-scenario-measure]')).toHaveText(
    'Mesure : 30,00 mg/L (objectif : 27,00 mg/L)',
  );
  expect(errors).toEqual([]);
});
