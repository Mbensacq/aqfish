import { expect, test, type Page } from '@playwright/test';

import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import {
  BACTERIA_STARTER_SCENARIO,
  STARTER_TARGET_MATURITY,
} from '../src/app/sim/classroom-scenario-starter';
import { initialMaintenance, maintenanceDone } from '../src/app/sim/maintenance';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import type { MutableWaterState } from '../src/app/sim/water';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Un coup de pouce aux bactéries » (#1172, ADR 0214) : ouvert par son lien, il part
 * d'un bac neuf. Le test de l'eau (« Fait » au calendrier) puis le bouton « Bactéries » valident
 * les deux premières consignes par le geste réel ; une fois le bac nourri et le filtre mûri (bac
 * importé tel qu'il serait plus tard, simulation à l'arrêt, piège du cycle 179), le scénario est
 * réussi et le bilan s'ouvre.
 */

/** Bac du scénario mené au bout : eau testée, amorce active, nourri, filtre au-delà de la cible. */
function finishedTank(): string {
  const world = scenarioStartWorld(BACTERIA_STARTER_SCENARIO);
  world.tick = 60 * 3600;
  world.time = 3600;
  world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', 60);
  world.nextFoodId += 3;
  const water = world.water as MutableWaterState;
  water.bacteriaStarter = 0.6;
  water.filter = STARTER_TARGET_MATURITY + 0.05;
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

test('« Un coup de pouce aux bactéries » : test, amorce, réussite, bilan', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=amorce-bacteries');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Un coup de pouce aux bactéries');
  await expect(panel).toHaveAttribute('data-step', 'test');
  await expect(panel).toHaveAttribute('data-done', '0');

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="three-quarter"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-amorce-bacteries-three-quarter.png` });
  }

  // Le calendrier et « Réglages » replient le panneau du scénario (panneaux exclusifs) : on
  // relit l'avancement une fois refermés.
  const chip = page.locator('[data-maintenance]');
  await chip.click();
  await page.locator('[data-maintenance-done="waterTest"]').click();
  await chip.click();
  await expect(panel).toHaveAttribute('data-step', 'dose');

  await ouvrirReglages(page, 'Soins et produits');
  await page.locator('[data-bacteria-starter]').click();
  await expect(page.locator('[data-starter-message]')).toContainText('Amorce de bactéries versée');
  await fermerReglages(page);
  await expect(panel).toHaveAttribute('data-step', 'feed');

  await importTank(page, finishedTank());
  await expect(panel).toHaveAttribute('data-step', 'fin');
  await page.locator('[data-scenario-print]').click();
  const report = page.locator('[data-scenario-report]');
  await expect(report).toContainText('Bilan du scénario : Un coup de pouce aux bactéries');
  await expect(report.locator('[data-scenario-report-step]')).toHaveCount(
    BACTERIA_STARTER_SCENARIO.steps.length,
  );
  expect(errors).toEqual([]);
});
