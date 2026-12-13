import { expect, test, type Page } from '@playwright/test';

import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import { DIRTY_FILTER_SCENARIO } from '../src/app/sim/classroom-scenarios';
import { rinseFilterInPlace } from '../src/app/sim/filter-rinse';
import { initialMaintenance, maintenanceDone } from '../src/app/sim/maintenance';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import type { MutableWaterState } from '../src/app/sim/water';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Le filtre encrassé » (#1149, #1165, ADR 0214) : ouvert par son lien, il part d'un bac
 * à l'éponge presque bouchée, à l'ammoniaque et aux nitrites au-dessus du seuil « à surveiller »
 * (alertes affichées) ; une fois l'eau testée, l'éponge rincée et les composés redescendus (bac
 * importé tel qu'il serait plus tard, simulation à l'arrêt, piège du cycle 179), le scénario est
 * réussi, les alertes ont disparu et le bilan s'ouvre. La fiche de l'enseignant donne la
 * condition « filtre propre » et ne dit plus que l'éponge bouchée n'est pas simulée.
 */

const alert = (page: Page, id: string) =>
  page.locator(`[data-dashboard-status] [data-alert="${id}"]`);

/** Bac du scénario une fois mené au bout : eau testée, éponge rincée, composés redescendus. */
function finishedTank(): string {
  const world = scenarioStartWorld(DIRTY_FILTER_SCENARIO);
  world.tick = 60 * 600;
  world.time = 600;
  const tested = maintenanceDone(initialMaintenance(0), 'waterTest', 300);
  world.maintenance = maintenanceDone(tested, 'filter', 400);
  const water = rinseFilterInPlace(world.water as MutableWaterState, 'bac');
  water.ammonia = 0.2;
  water.nitrite = 0.05;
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

test('« Le filtre encrassé » : alertes au départ, réussite, bilan', async ({ page }, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=filtre-encrasse');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Le filtre encrassé');
  await expect(panel).toHaveAttribute('data-step', 'test');
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(alert(page, 'ammonia')).toBeVisible();
  await expect(alert(page, 'nitrite')).toBeVisible();
  await expect(alert(page, 'sponge')).toBeVisible();

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="three-quarter"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-filtre-encrasse-three-quarter.png` });
  }

  await importTank(page, finishedTank());
  await expect(panel).toHaveAttribute('data-step', 'fin');
  await expect(alert(page, 'ammonia')).toHaveCount(0);
  await expect(alert(page, 'nitrite')).toHaveCount(0);
  await expect(alert(page, 'sponge')).toHaveCount(0);
  await page.locator('[data-scenario-print]').click();
  const report = page.locator('[data-scenario-report]');
  await expect(report).toContainText('Bilan du scénario : Le filtre encrassé');
  await expect(report.locator('[data-scenario-report-step]')).toHaveCount(
    DIRTY_FILTER_SCENARIO.steps.length,
  );
  await expect(report).toContainText(DIRTY_FILTER_SCENARIO.conclusion);
  await expect(report).not.toContainText('ne simule pas');
  expect(errors).toEqual([]);
});

test('« Le filtre encrassé » : fiche de l’enseignant, condition « filtre propre »', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(90_000);
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/?vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await page.locator('[data-guide-scenario-sheet="filtre-encrasse"]').click();
  const sheet = page.locator('[data-teacher-sheet="filtre-encrasse"]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-teacher-sheet-goal]')).toHaveText(DIRTY_FILTER_SCENARIO.goal);
  await expect(sheet.locator('[data-teacher-sheet-step="rinse"]')).toContainText(
    'Valeur attendue : Éponge du filtre encrassée : au plus 10 %',
  );
  await expect(sheet.locator('[data-teacher-sheet-answer]')).toHaveText(
    DIRTY_FILTER_SCENARIO.conclusion,
  );
  await expect(sheet).not.toContainText('ne simule pas');
});
