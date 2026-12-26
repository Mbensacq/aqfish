import { expect, type Page, test } from '@playwright/test';

import { waterVolume } from '../src/app/sim/tank';
import { host, openScene, projectToScreen } from './outils-decor';

/**
 * Scénario « Chacun son régime » (#1304, ADR 0214) : ouvert par son lien, il part du bac tropical
 * mûr, six otocinclus déjà carencés ; le panneau liste les quatre consignes dans l'ordre, sans
 * erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le bilan
 * imprimable de la classe a sa ligne. La fiche de l'otocinclus porte son régime, et des
 * pastilles végétales cochent la première consigne. Capture de trois quarts du panneau si
 * `CAPTURE_DIR` est donné. La guérison elle-même (plusieurs jours de jeu) est prouvée par les
 * tests unitaires, au pas fin.
 */

const ETAPES = ['read', 'relief', 'keep', 'check'];

test('« Chacun son régime » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=chacun-son-regime&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'chacun-son-regime');
  await expect(panel).toContainText('Scénario : Chacun son régime');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Lire le régime et choisir la nourriture');
  await expect(panel).toContainText('Voir la carence reculer');
  await expect(panel).toContainText('Garder le régime végétal');
  await expect(panel).toContainText('Relever la carence');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${captureDir}/scenario-chacun-son-regime-three-quarter.png`,
    });
  }
  expect(errors).toEqual([]);
});

test('guide : bouton de lancement, aperçu et ligne du bilan de la classe', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/?vitesse=0&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  const guide = page.locator('[data-beginner-guide]');
  await expect(guide).toBeVisible();

  await expect(guide.locator('[data-guide-scenario="chacun-son-regime"]')).toHaveText(
    'Lancer « Chacun son régime »',
  );
  const preview = guide.locator('[data-scenario-preview="chacun-son-regime"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Chacun son régime »');
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText(
    'Otocinclus (6)',
  );
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="chacun-son-regime"]')).toContainText(
    'Chacun son régime',
  );
  expect(errors).toEqual([]);
});

test('parcours : la fiche dit herbivore, des pastilles végétales cochent la première consigne', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=chacun-son-regime&camera=three-quarter&vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');

  await page.locator('[data-wiki-toggle]').click();
  await page
    .locator('[data-wiki-entry="otocinclus"], [data-wiki-species="otocinclus"]')
    .first()
    .click();
  const sheet = page.locator('[data-wiki-sheet="otocinclus"]');
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('Régime');
  await expect(sheet).toContainText('herbivore');
  await page.locator('[data-wiki-toggle]').click();

  const toggle = page.locator('[data-food-kind-toggle]');
  await toggle.click();
  await page.locator('[data-food-kind="pastilles"]').click();
  await expect(toggle).toHaveAccessibleName(/Pastilles végétales/);
  await page.getByRole('button', { name: /Nourrir.*touche G/ }).click();
  await expect(panel).toHaveAttribute('data-step', ETAPES[1]);
  await expect(panel).toHaveAttribute('data-done', '1');
  expect(errors).toEqual([]);
});

test('clic hors du centre : les otocinclus trouvent les pastilles, la carence recule (#1315)', async ({
  page,
}, testInfo) => {
  // Borne réelle large : la vraie borne est en temps de jeu (`MAX_MEAL_TICKS`), le runner en
  // rendu logiciel avance bien moins de pas par seconde qu'un poste local.
  testInfo.setTimeout(300_000);
  const errors = await openScene(
    page,
    '?scenario=chacun-son-regime&camera=three-quarter&vitesse=4',
  );
  const panel = page.locator('[data-classroom-scenario]');
  await page.locator('[data-food-kind-toggle]').click();
  await page.locator('[data-food-kind="pastilles"]').click();
  // Nettement à droite du centre, sur le sable entre le rocher de droite et les plantes :
  // avant #1315, aucun otocinclus n'y mangeait (évitement des obstacles).
  const [sx, sy] = await projectToScreen(page, [0.15, waterVolume().maxY, 0]);
  for (let meal = 0; meal < MAX_MEALS && (await panel.getAttribute('data-done')) !== '2'; meal++) {
    await page.mouse.click(sx, sy);
    await page.mouse.click(sx, sy);
    await expect(panel).not.toHaveAttribute('data-done', '0');
    await waitMealEnd(page, await tick(page));
  }
  await expect(panel).toHaveAttribute('data-done', '2');
  await expect(panel).toHaveAttribute('data-step', ETAPES[2]);
  expect(errors).toEqual([]);
});

/**
 * Repas de deux dépôts, recommencés dès que les pastilles sont mangées (#1345) : un seul repas
 * ne nourrit jamais les six otocinclus, les premiers arrivés en mangent deux et les autres
 * restent carencés (sonde au pas fin, 12 instants de clic en (0,15 ; 0) : 2 à 5 repas,
 * 14 000 pas au plus). Le test attend donc en temps de jeu (`data-aqfish-tick`), jamais une
 * durée d'horloge, qui dépend du rythme du navigateur.
 */
const MAX_MEALS = 8;
/** Un repas dure au plus 6 000 pas (100 s de jeu) : pastilles mangées bien avant (~2 700). */
const MAX_MEAL_TICKS = 6000;

async function tick(page: Page): Promise<number> {
  return Number(await host(page).getAttribute('data-aqfish-tick'));
}

/** Attend que le repas soit fini : consigne cochée, pastilles mangées, ou repas trop long. */
async function waitMealEnd(page: Page, start: number): Promise<void> {
  const panel = page.locator('[data-classroom-scenario]');
  await expect
    .poll(
      async () =>
        (await panel.getAttribute('data-done')) === '2' ||
        (await host(page).getAttribute('data-aqfish-food')) === '0' ||
        (await tick(page)) - start > MAX_MEAL_TICKS,
      { timeout: 240_000, intervals: [500] },
    )
    .toBe(true);
}

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« To each its diet » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=chacun-son-regime');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: To each its diet');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Read the diet and choose the food');
    await expect(panel).toContainText('Watch the deficiency recede');
    await expect(panel).toContainText('Keep up the plant diet');
    await expect(panel).toContainText('Check the deficiency');
    expect(errors).toEqual([]);
  });
});

test('guide : le bouton de lancement ouvre le scénario à sa première consigne', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/?vitesse=0&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await page.locator('[data-guide-scenario="chacun-son-regime"]').click();
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'chacun-son-regime');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  expect(errors).toEqual([]);
});

test.describe('sur téléphone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('la touche G coche la première consigne sans débordement horizontal', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=chacun-son-regime&vitesse=0');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Tout repas coche cette consigne');
    await page.keyboard.press('g');
    await expect(panel).toHaveAttribute('data-step', ETAPES[1]);
    await expect(panel).toHaveAttribute('data-done', '1');
    // Le geste conseillé pour les repas suivants est celui que la touche G vient de faire (#1316).
    await expect(panel).toContainText('avec le bouton « Nourrir » ou la touche G');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    expect(errors).toEqual([]);
  });
});
