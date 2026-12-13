import { expect, test, type Page } from '@playwright/test';

import { setWorldFeederInPlace } from '../src/app/sim/world';
import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import {
  VACATION_DAYS,
  VACATION_FEEDER_HOUR,
  VACATION_SCENARIO,
} from '../src/app/sim/classroom-scenario-vacation';
import { DEFAULT_DAY_LENGTH_SECONDS } from '../src/app/sim/daylight';
import { initialMaintenance, maintenanceDone } from '../src/app/sim/maintenance';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Partir en vacances » (#1176, ADR 0214) : ouvert par son lien, il part d'un bac
 * tropical peuplé, sans distributeur. Le bouton « Changer l'eau » puis la pose du distributeur
 * au calendrier valident les deux premières consignes par le geste réel ; une fois la semaine
 * passée et l'eau testée (bac importé tel qu'il serait au retour, simulation à l'arrêt, piège du
 * cycle 179), le scénario est réussi et le bilan s'ouvre.
 */

/** Bac du scénario mené au bout : eau changée, distributeur posé, une semaine passée, eau testée. */
function finishedTank(): string {
  const world = scenarioStartWorld(VACATION_SCENARIO);
  const back = (VACATION_DAYS + 0.5) * DEFAULT_DAY_LENGTH_SECONDS;
  world.tick = Math.round(back * 60);
  world.time = back;
  const changed = maintenanceDone(initialMaintenance(0), 'waterChange', 30);
  world.maintenance = maintenanceDone(changed, 'waterTest', back - 10);
  setWorldFeederInPlace(world, [VACATION_FEEDER_HOUR]);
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

test('« Partir en vacances » : eau changée, distributeur posé, réussite, bilan', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=partir-en-vacances');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Partir en vacances');
  await expect(panel).toHaveAttribute('data-step', 'change');
  await expect(panel).toHaveAttribute('data-done', '0');

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="front"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-partir-en-vacances-front.png` });
  }

  // « Réglages » et le calendrier replient le panneau du scénario (panneaux exclusifs) : on
  // relit l'avancement une fois refermés (docs/PIEGES.md, cycle 445).
  await ouvrirReglages(page, 'Eau et matériel');
  await page.locator('[data-section="eau"]').getByRole('button', { name: 'Changer l’eau' }).click();
  await fermerReglages(page);
  await expect(panel).toHaveAttribute('data-step', 'feeder');

  const chip = page.locator('[data-maintenance]');
  await chip.click();
  await page.locator('[data-feeder-install]').click();
  await expect(page.locator('app-aquarium-host')).toHaveAttribute(
    'data-aqfish-feeder',
    `14;${VACATION_FEEDER_HOUR}`,
  );
  await chip.click();
  await expect(panel).toHaveAttribute('data-step', 'away');

  await importTank(page, finishedTank());
  await expect(panel).toHaveAttribute('data-step', 'fin');
  await page.locator('[data-scenario-print]').click();
  const report = page.locator('[data-scenario-report]');
  await expect(report).toContainText('Bilan du scénario : Partir en vacances');
  await expect(report.locator('[data-scenario-report-step]')).toHaveCount(
    VACATION_SCENARIO.steps.length,
  );
  expect(errors).toEqual([]);
});
