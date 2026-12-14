import { expect, test, type Page } from '@playwright/test';

import {
  NITROGEN_CYCLE_SCENARIO,
  NITROGEN_FISH,
  scenarioStartWorld,
} from '../src/app/sim/classroom-scenario';
import { CLASSROOM_SCENARIOS } from '../src/app/sim/classroom-scenarios';
import { serializeWorld } from '../src/app/sim/save';
import { nextRecommended } from '../src/app/sim/scenario-level';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { applySpeciesCountsInPlace } from '../src/app/sim/species-counts';
import type { MutableWaterState } from '../src/app/sim/water';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénarios réussis retenus (#1135) : « Le cycle de l'azote », ouvert par son lien, est mené au
 * bout en important le bac tel qu'il serait plus tard (piège du cycle 179). Après « Quitter le
 * scénario » (rechargement), le guide le marque « fait » ; « Effacer ma progression » retire la
 * marque, rechargement compris. Rien ne part sur le réseau.
 */

const COMPLETIONS_KEY = 'aqfish.scenarios-reussis.v1';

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

async function openGuide(page: Page): Promise<void> {
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();
}

test('scénario réussi : « fait » dans le guide après rechargement, puis progression effacée', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // Aucun envoi : ni requête vers un autre site, ni requête autre qu'une lecture du site.
  const requests: { method: string; url: string }[] = [];
  page.on('request', (request) => requests.push({ method: request.method(), url: request.url() }));

  await page.goto('/?scenario=cycle-azote');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-step', 'add-fish');
  expect(await page.evaluate((key) => localStorage.getItem(key), COMPLETIONS_KEY)).toBeNull();

  await importTank(page, finishedTank());
  await expect(panel).toHaveAttribute('data-step', 'fin');
  await expect
    .poll(() => page.evaluate((key) => localStorage.getItem(key), COMPLETIONS_KEY))
    .toBe('["cycle-azote"]');

  // « Quitter le scénario » recharge la page : la liste survit.
  await page.locator('[data-scenario-quit]').click();
  await expect(page).not.toHaveURL(/scenario=/);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await expect(panel).toHaveCount(0);
  await openGuide(page);
  const done = page.locator('[data-guide-scenario-done]');
  await expect(done).toHaveCount(1);
  await expect(page.locator('[data-guide-scenario-done="cycle-azote"]')).toHaveText('fait');
  // Parcours (#1179) : avancement et prochain conseillé, après rechargement.
  const total = CLASSROOM_SCENARIOS.length;
  const progress = page.locator('[data-guide-scenario-progress-text]');
  await expect(progress).toHaveText(`1 scénario réussi sur ${total}`);
  const next = nextRecommended(CLASSROOM_SCENARIOS, ['cycle-azote'])!;
  await expect(page.locator('[data-guide-scenario-next]')).toHaveAttribute(
    'data-guide-scenario-next',
    next.id,
  );
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-guide-scenario-progress]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${captureDir}/scenario-parcours-front.png` });
  }
  const clear = page.locator('[data-guide-scenarios-clear]');
  await clear.scrollIntoViewIfNeeded();
  if (captureDir) {
    await page.screenshot({ path: `${captureDir}/scenarios-reussis-front.png` });
  }

  await clear.click();
  await expect(done).toHaveCount(0);
  await expect(clear).toHaveCount(0);
  await expect(progress).toHaveText(`0 scénario réussi sur ${total}`);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await openGuide(page);
  await expect(page.locator('[data-guide-scenario]').first()).toBeVisible();
  await expect(done).toHaveCount(0);

  const origin = new URL(page.url()).origin;
  const sent = requests.filter(
    (request) =>
      !request.url.startsWith('data:') &&
      (request.method !== 'GET' || new URL(request.url).origin !== origin),
  );
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});
