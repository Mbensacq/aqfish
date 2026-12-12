import { expect, test, type Page } from '@playwright/test';

import { ALGAE_PATCH_COUNT } from '../src/app/sim/algae';
import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import { ALGAE_LIGHT_SCENARIO } from '../src/app/sim/classroom-scenarios';
import { initialMaintenance, maintenanceDone } from '../src/app/sim/maintenance';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import type { MutableWaterState } from '../src/app/sim/water';
import { setWorldLightingInPlace } from '../src/app/sim/world';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Trop de lumière, trop d'algues » (#1145, ADR 0214) : ouvert par son lien, il part
 * d'un bac éclairé 14 h par jour aux vitres couvertes d'algues (alerte affichée) ; une fois la
 * lampe ramenée à 10 h, l'eau mesurée et six plaques raclées (bac importé tel qu'il serait plus
 * tard, simulation à l'arrêt, piège du cycle 179), le scénario est réussi, l'alerte a disparu et
 * le bilan s'ouvre.
 */

const algaeAlert = (page: Page) => page.locator('[data-dashboard-status] [data-alert="algae"]');

/** Bac du scénario une fois mené au bout : 10 h de lampe, eau mesurée, deux plaques restantes. */
function finishedTank(): string {
  const world = scenarioStartWorld(ALGAE_LIGHT_SCENARIO);
  world.tick = 60 * 600;
  world.time = 600;
  setWorldLightingInPlace(world, 10);
  world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
  const water = world.water as MutableWaterState;
  water.algae = (water.algae ?? []).map((cover, index) =>
    index < ALGAE_PATCH_COUNT - 2 ? 0 : cover,
  );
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

test('« Trop de lumière, trop d’algues » : alerte au départ, réussite, bilan', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=trop-de-lumiere');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Trop de lumière, trop d’algues');
  await expect(panel).toHaveAttribute('data-step', 'light');
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(algaeAlert(page)).toBeVisible();

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="front"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-trop-de-lumiere-front.png` });
  }

  await importTank(page, finishedTank());
  await expect(panel).toHaveAttribute('data-step', 'fin');
  await expect(algaeAlert(page)).toHaveCount(0);
  await page.locator('[data-scenario-print]').click();
  const report = page.locator('[data-scenario-report]');
  await expect(report).toContainText('Bilan du scénario : Trop de lumière, trop d’algues');
  await expect(report.locator('[data-scenario-report-step]')).toHaveCount(
    ALGAE_LIGHT_SCENARIO.steps.length,
  );
  expect(errors).toEqual([]);
});
