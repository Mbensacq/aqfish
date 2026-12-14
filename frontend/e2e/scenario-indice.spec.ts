import { expect, test, type Page } from '@playwright/test';

import { NITROGEN_CYCLE_SCENARIO, scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { AUTO_HINT_DELAY_SECONDS } from '../src/app/sim/scenario-hint';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Indices des consignes de scénario (#1180) : « Un indice » affiche l'indice de la consigne en
 * cours ; sans progrès pendant `AUTO_HINT_DELAY_SECONDS` de jeu, il vient de lui-même. Le temps
 * de jeu est avancé en important le bac de départ plus tard, simulation à l'arrêt (piège du
 * cycle 179 : importer plutôt qu'attendre).
 */

const panel = (page: Page) => page.locator('[data-classroom-scenario]');
const hint = (page: Page) => page.locator('[data-scenario-hint]');
const ask = (page: Page) => page.locator('[data-scenario-hint-ask]');

async function openScenario(page: Page): Promise<void> {
  await page.goto('/?scenario=cycle-azote');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await expect(panel(page)).toHaveAttribute('data-step', 'add-fish');
}

/** Bac de départ du scénario, `seconds` de jeu après le lancement, sans rien fait, à l'arrêt. */
function laterStartTank(seconds: number): string {
  const world = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
  world.time += seconds;
  world.tick = 60 * world.time;
  return serializeWorld(world, { ...DEFAULT_SAVE_SETTINGS, speed: 0 });
}

test('« Un indice » affiche l’indice de la consigne en cours', async ({ page }, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openScenario(page);
  await expect(hint(page)).toHaveCount(0);
  await expect(ask(page)).toHaveText('Un indice');

  await ask(page).click();
  await expect(hint(page)).toContainText('Indice :');
  await expect(hint(page)).toContainText(NITROGEN_CYCLE_SCENARIO.steps[0].hint);
  await expect(ask(page)).toHaveCount(0);

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="three-quarter"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-indice-three-quarter.png` });
  }
  expect(errors).toEqual([]);
});

test('sans progrès pendant le délai de jeu, l’indice vient de lui-même', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openScenario(page);

  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'cycle-azote.json',
    mimeType: 'application/json',
    buffer: Buffer.from(laterStartTank(AUTO_HINT_DELAY_SECONDS + 60)),
  });
  await fermerReglages(page);

  await expect(panel(page)).toHaveAttribute('data-step', 'add-fish');
  await expect(hint(page)).toContainText(NITROGEN_CYCLE_SCENARIO.steps[0].hint);
  await expect(ask(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});
