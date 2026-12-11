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
import type { MutableWorld } from '../src/app/sim/world-types';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario guidé « Le cycle de l'azote » (#1117, ADR 0214) : lancé depuis le guide du débutant,
 * il se déroule jusqu'à la consigne finale. Le temps est accéléré en important, par « Sauvegarde
 * et partage », le bac du scénario tel qu'il serait quelques jours de jeu plus tard (piège du
 * cycle 179 : importer un bac avancé plutôt qu'attendre). La sauvegarde du bac enregistré n'est
 * jamais réécrite, et « Quitter le scénario » le retrouve.
 */

const SAVE_KEY = 'aqfish.sauvegarde';
/** Catégorie des réglages où l'on importe un bac (titre français, `ouvrirReglages`). */
const SAVE_SECTION = 'Sauvegarde et partage';

/** Bac du scénario, quelques jours de jeu plus tard, modifié par `change`. */
function laterTank(change: (world: MutableWorld) => void): string {
  const world = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
  world.tick = 60 * 3600;
  world.time = 3600;
  change(world);
  return serializeWorld(world, { ...DEFAULT_SAVE_SETTINGS, speed: 1 });
}

/** Trois guppys, nourris une fois. */
function fedFish(world: MutableWorld): void {
  applySpeciesCountsInPlace(world, [{ species: 'guppy', count: NITROGEN_FISH }]);
  world.nextFoodId += 1;
}

/** Pics d'ammoniaque et de nitrites atteints, eau mesurée puis changée. */
function cycledAndTended(world: MutableWorld): void {
  fedFish(world);
  const water = world.water as MutableWaterState;
  water.ammonia = 0.2;
  water.nitrite = 0.05;
  world.maintenance = {
    lastDone: { waterChange: world.time, filter: 0, waterTest: world.time, prune: 0 },
    log: [
      { task: 'waterChange', time: world.time },
      { task: 'waterTest', time: world.time },
    ],
  };
}

async function importTank(page: Page, text: string): Promise<void> {
  await ouvrirReglages(page, SAVE_SECTION);
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'scenario.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await fermerReglages(page);
}

/** Ouvre la page sur le bac enregistré, puis lance le scénario depuis le guide du débutant. */
async function launch(page: Page): Promise<string | null> {
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await page.locator('[data-guide-scenario="cycle-azote"]').click();
  await expect(page.locator('[data-classroom-scenario]')).toHaveAttribute('data-step', 'add-fish');
  return page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
}

interface Texts {
  /** Suffixe du nom des captures. */
  readonly slug: string;
  readonly launch: string;
  readonly title: string;
  readonly measure: RegExp;
  readonly done: string;
}

const FRENCH: Texts = {
  slug: 'fr',
  launch: 'Lancer « Le cycle de l’azote »',
  title: 'Scénario : Le cycle de l’azote',
  measure: /^Mesure : \d+,\d\d mg\/L \(objectif : 0,05 mg\/L\)$/,
  done: 'Scénario terminé',
};

const ENGLISH: Texts = {
  slug: 'en',
  launch: 'Start “The nitrogen cycle”',
  title: 'Scenario: The nitrogen cycle',
  measure: /^Measured: \d+\.\d\d mg\/L \(target: 0\.05 mg\/L\)$/,
  done: 'Scenario complete',
};

async function runToTheEnd(page: Page, texts: Texts): Promise<void> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const saved = await launch(page);
  expect(saved).not.toBeNull();
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText(texts.title);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(page.locator('[data-first-tank-path]')).toHaveCount(0);

  await importTank(page, laterTank(fedFish));
  await expect(panel).toHaveAttribute('data-step', 'ammonia');
  await expect(page.locator('[data-scenario-step="add-fish"]')).toHaveAttribute(
    'data-checked',
    'true',
  );
  await expect(page.locator('[data-scenario-measure]')).toHaveText(texts.measure);
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.screenshot({
      path: `${captureDir}/scenario-classe-${texts.slug}.png`,
    });
  }

  await importTank(page, laterTank(cycledAndTended));
  await expect(panel).toHaveAttribute('data-step', 'fin');
  await expect(panel).toHaveAttribute('data-done', String(NITROGEN_CYCLE_SCENARIO.steps.length));
  await expect(page.locator('[data-scenario-end]')).toContainText(texts.done);

  // Le bac enregistré n'a pas été réécrit ; « Quitter » le retrouve, sans scénario.
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
  await page.locator('[data-scenario-quit]').click();
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await expect(panel).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe(saved);
  expect(errors).toEqual([]);
}

test('du lancement à la consigne finale, bac enregistré intact', async ({ page }, testInfo) => {
  testInfo.setTimeout(180_000);
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await expect(page.locator('[data-guide-scenario="cycle-azote"]')).toHaveText(FRENCH.launch);
  await page.keyboard.press('Escape');
  await runToTheEnd(page, FRENCH);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('du lancement à la consigne finale, textes en anglais', async ({ page }, testInfo) => {
    testInfo.setTimeout(180_000);
    await runToTheEnd(page, ENGLISH);
  });
});

test.describe('petit écran (390 × 844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('le panneau reste entier dans l’écran', async ({ page }, testInfo) => {
    testInfo.setTimeout(120_000);
    await launch(page);
    await expect(page.locator('[data-wiki-toggle]')).toHaveAttribute('aria-expanded', 'false');
    const box = await page.locator('[data-classroom-scenario]').boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    expect(box!.y + box!.height).toBeLessThanOrEqual(844);
    // Détail replié (#1126) : le panneau couvre au plus un tiers de la hauteur de l'écran.
    expect(box!.height).toBeLessThanOrEqual(844 / 3);
    await expect(page.locator('[data-scenario-step="add-fish"] .scenario__action')).toBeHidden();
    const captureDir = process.env['CAPTURE_DIR'];
    if (captureDir) {
      await page.screenshot({ path: `${captureDir}/scenario-classe-telephone.png` });
    }

    // Déplié : action et pourquoi visibles, panneau toujours entier dans l'écran.
    await page.locator('[data-scenario-fold]').click();
    await expect(page.locator('[data-scenario-step="add-fish"] .scenario__action')).toBeVisible();
    const open = await page.locator('[data-classroom-scenario]').boundingBox();
    expect(open!.y).toBeGreaterThanOrEqual(0);
    expect(open!.y + open!.height).toBeLessThanOrEqual(844);
    if (captureDir) {
      await page.screenshot({ path: `${captureDir}/scenario-classe-telephone-deplie.png` });
    }
  });
});
