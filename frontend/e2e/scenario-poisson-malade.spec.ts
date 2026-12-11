import { expect, test, type Page } from '@playwright/test';

import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import { SICK_FISH_HEAT, SICK_FISH_SCENARIO } from '../src/app/sim/classroom-scenarios';
import { ICH_VISIBLE_AT } from '../src/app/sim/disease';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { setHeaterInPlace, type MutableWaterState } from '../src/app/sim/water';
import { treatWorldInPlace } from '../src/app/sim/world';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Le poisson malade » (#1133, ADR 0214) : ouvert par son lien, il part d'un bac de
 * guppys et de néons dont un porte les points blancs sans signe ; une fois les points visibles,
 * la chaleur remontée et une dose de médicament versée (bac importé tel qu'il serait plus tard,
 * simulation à l'arrêt), la consigne en cours est celle de la guérison.
 */

/** Bac du scénario dix minutes de jeu plus tard : points visibles, chauffage remonté, une dose. */
function treatedTank(): string {
  const world = scenarioStartWorld(SICK_FISH_SCENARIO);
  world.tick = 60 * 600;
  world.time = 600;
  world.entities = world.entities.map((entity, index) =>
    index < 2 ? { ...entity, ich: ICH_VISIBLE_AT + 100 } : entity,
  );
  const water = world.water as MutableWaterState;
  setHeaterInPlace(water, SICK_FISH_HEAT);
  water.temperature = SICK_FISH_HEAT;
  if (!treatWorldInPlace(world, 'medicament', 1).ok) {
    throw new Error('dose de médicament refusée');
  }
  return serializeWorld(world, { ...DEFAULT_SAVE_SETTINGS, speed: 0 });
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

test('« Le poisson malade » : points à repérer, puis guérison à constater une fois traité', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=poisson-malade');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Le poisson malade');
  await expect(panel).toHaveAttribute('data-step', 'spots');
  await expect(panel).toHaveAttribute('data-done', '0');

  await importTank(page, treatedTank());
  await expect(panel).toHaveAttribute('data-step', 'cured');
  await expect(panel).toHaveAttribute('data-done', '3');

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="three-quarter"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-poisson-malade-three-quarter.png` });
  }
  expect(errors).toEqual([]);
});
