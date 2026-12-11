import { expect, test, type Page } from '@playwright/test';

import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import { PH_DRIFT_SCENARIO } from '../src/app/sim/classroom-scenarios';
import { initialMaintenance, maintenanceDone } from '../src/app/sim/maintenance';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { changeWorldWaterInPlace } from '../src/app/sim/world';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Le pH qui dérive » (#1132, ADR 0214) : ouvert par son lien, il part d'un bac de
 * guppys à pH 6,4, jauge pH au rouge ; une fois l'eau mesurée et changée une fois (bac importé
 * tel qu'il serait plus tard, simulation à l'arrêt), le pH revient dans la plage tolérée
 * (jauge orange) et la consigne en cours est celle du pH idéal.
 */

const gauge = (page: Page) => page.locator('[data-dashboard] [data-gauge="ph"]');

/** Bac du scénario après la mesure de l'eau et un changement d'eau, simulation à l'arrêt. */
function changedTank(): string {
  const world = scenarioStartWorld(PH_DRIFT_SCENARIO);
  world.tick = 60 * 120;
  world.time = 120;
  world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
  changeWorldWaterInPlace(world);
  world.maintenance = maintenanceDone(world.maintenance, 'waterChange', world.time);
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

test('« Le pH qui dérive » : jauge au rouge, puis à l’orange après un changement d’eau', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=ph-derive');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Le pH qui dérive');
  await expect(panel).toHaveAttribute('data-step', 'test-water');
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(gauge(page)).toHaveAttribute('data-level', 'rouge');

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="three-quarter"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-ph-derive-three-quarter.png` });
  }

  await importTank(page, changedTank());
  await expect(panel).toHaveAttribute('data-step', 'ideal');
  await expect(panel).toHaveAttribute('data-done', '3');
  await expect(gauge(page)).toHaveAttribute('data-level', 'orange');
  expect(errors).toEqual([]);
});
