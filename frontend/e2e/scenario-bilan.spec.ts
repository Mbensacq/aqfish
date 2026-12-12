import { expect, test, type Page } from '@playwright/test';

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
 * Bilan imprimable d'un scénario (#1134, ADR 0214) : « Le cycle de l'azote », ouvert par son
 * lien, est mené au bout en important le bac tel qu'il serait quelques jours de jeu plus tard
 * (simulation à l'arrêt, piège du cycle 179). « Imprimer le bilan » ouvre la feuille ; au média
 * `print`, elle seule reste, sur fond blanc, sans ligne coupée ; « Imprimer » n'envoie rien.
 */

/** Bac du scénario une heure de jeu plus tard : poissons nourris, pics atteints, eau soignée. */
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

async function importTank(page: Page, text: string): Promise<void> {
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'scenario.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await fermerReglages(page);
}

test('bilan du scénario : bouton à la fin, feuille imprimable seule au média print, rien d’envoyé', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const counter = window as unknown as { aqfishPrints: number };
    counter.aqfishPrints = 0;
    window.print = () => {
      counter.aqfishPrints += 1;
    };
  });
  await page.goto('/?scenario=cycle-azote');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-step', 'add-fish');
  await expect(page.locator('[data-scenario-print]')).toHaveCount(0);

  await importTank(page, finishedTank());
  await expect(panel).toHaveAttribute('data-step', 'fin');
  await page.locator('[data-scenario-print]').click();
  const report = page.locator('[data-scenario-report]');
  await expect(report).toBeVisible();
  await expect(report).toContainText('Bilan du scénario : Le cycle de l’azote');
  await expect(report.locator('[data-scenario-report-step]')).toHaveCount(
    NITROGEN_CYCLE_SCENARIO.steps.length,
  );
  await expect(report.locator('[data-scenario-report-peak="ammonia"] td')).toHaveText('0,20 mg/L');
  await expect(report).toContainText(NITROGEN_CYCLE_SCENARIO.conclusion);
  // Courbe de l'eau (#1148) : la grandeur suivie, du départ à la fin, valeurs aux deux axes.
  const curve = report.locator('[data-scenario-report-curve]');
  await expect(curve).toHaveAttribute('data-series', 'ammonia');
  await expect(curve.locator('[data-scenario-report-curve-mark]')).toHaveCount(2);
  await expect(curve.locator('[data-scenario-report-curve-x]')).toHaveText(['0 h', '72 h']);
  await expect(curve.locator('[data-scenario-report-curve-y]').last()).toHaveText('0,20');
  await expect(page.locator('[data-scenario-report-print]')).toBeFocused();

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.screenshot({ path: `${captureDir}/scenario-bilan-front.png` });
  }

  // « Imprimer » : la boîte du navigateur, aucun envoi (ni requête vers un autre site, ni
  // requête autre que la lecture d'un fichier du site, comme une police chargée à la demande).
  const origin = new URL(page.url()).origin;
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' || new URL(request.url()).origin !== origin) {
      requests.push(`${request.method()} ${request.url()}`);
    }
  });
  await page.locator('[data-scenario-report-print]').click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { aqfishPrints: number }).aqfishPrints))
    .toBe(1);
  await page.waitForTimeout(300);
  expect(requests).toEqual([]);

  // Média print : la feuille seule, fond blanc, boutons masqués, lignes jamais coupées.
  await page.emulateMedia({ media: 'print' });
  await expect(report).toBeVisible();
  await expect(panel).toBeHidden();
  await expect(page.locator('canvas').first()).toBeHidden();
  await expect(page.locator('[data-scenario-report-print]')).toBeHidden();
  await expect(curve.locator('svg')).toBeVisible();
  const styles = await report.evaluate((element) => {
    const row = element.querySelector('tbody tr')!;
    const item = element.querySelector('li')!;
    return {
      background: getComputedStyle(element).backgroundColor,
      page: getComputedStyle(document.body).backgroundColor,
      row: getComputedStyle(row).breakInside,
      item: getComputedStyle(item).breakInside,
      position: getComputedStyle(element.parentElement!).position,
    };
  });
  expect(styles).toEqual({
    background: 'rgb(255, 255, 255)',
    page: 'rgb(255, 255, 255)',
    row: 'avoid',
    item: 'avoid',
    position: 'static',
  });
  if (captureDir) {
    await page.screenshot({ path: `${captureDir}/scenario-bilan-impression.png` });
  }

  // Retour à l'écran : « Fermer » rend le bac.
  await page.emulateMedia({ media: 'screen' });
  await page.locator('[data-scenario-report-close]').click();
  await expect(report).toHaveCount(0);
  await expect(page.locator('[data-scenario-print]')).toBeVisible();
  expect(errors).toEqual([]);
});
