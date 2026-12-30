import { expect, test } from '@playwright/test';

import { host, openScene, startEditing } from './outils-decor';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Les poissons rouges à l'étroit » (#1306, ADR 0214) : ouvert par son lien, il part du
 * bac d'eau froide par défaut avec trois poissons rouges, au-delà de la capacité. Le panneau liste
 * les quatre consignes dans l'ordre, sans erreur de console. À la souris : nourrir, puis allonger
 * le bac à 150 cm avec le curseur « Dimensions du bac » de l'éditeur de décor coche
 * l'agrandissement, pendant le scénario, et la ligne de capacité suit (#1319). Capture de trois quarts du panneau si `CAPTURE_DIR` est
 * donné. Les autres cas limites (agrandissement insuffisant)
 * sont prouvés par les tests unitaires.
 */

const ETAPES = ['read', 'resize', 'test', 'check'];

test('« Les poissons rouges à l’étroit » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=poissons-rouges-etroit&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'poissons-rouges-etroit');
  await expect(panel).toContainText('Scénario : Les poissons rouges à l’étroit');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Nourrir et lire la fiche');
  await expect(panel).toContainText('Agrandir le bac');
  await expect(panel).toContainText('Vérifier l’eau');
  await expect(panel).toContainText('Relever la capacité');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${captureDir}/scenario-poissons-rouges-etroit-three-quarter.png`,
    });
  }
  expect(errors).toEqual([]);
});

test.describe('parcours à la souris', () => {
  // Rendu logiciel lent : un changement de dimensions recrée la vue (~20 s), comme
  // `dimensions-bac.spec.ts` ; fenêtre réduite et délai élargi.
  test.use({ viewport: { width: 1000, height: 700 } });

  test('nourrir, allonger le bac à 150 cm et tester l’eau mènent au bilan', async ({ page }) => {
    test.setTimeout(300_000);
    const errors = await openScene(
      page,
      '?scenario=poissons-rouges-etroit&vitesse=0&camera=three-quarter',
    );
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(host(page)).toHaveAttribute('data-aqfish-tank', '1:0.45:0.45');

    await page.getByRole('button', { name: /Nourrir.*touche G/ }).click();
    await expect(panel).toHaveAttribute('data-step', ETAPES[1]);
    await expect(panel).toHaveAttribute('data-done', '1');

    await startEditing(page);
    await page.locator('[data-dimension="width"]').fill('150');
    await expect(host(page)).toHaveAttribute('data-aqfish-tank', '1.5:0.45:0.45', {
      timeout: 120_000,
    });
    await expect(panel).toHaveAttribute('data-step', ETAPES[2], { timeout: 60_000 });
    await expect(panel).toHaveAttribute('data-done', '2');

    // « Terminer » l'édition : la capacité a suivi l'agrandissement (#1319).
    await page.getByRole('button', { name: 'Terminer' }).click();
    await expect(host(page)).toHaveAttribute('data-aqfish-editing', 'false');
    await ouvrirReglages(page, 'Population');
    await expect(page.locator('[data-capacity]')).toContainText('% de la capacité');
    await expect(page.locator('[data-capacity]')).not.toContainText('130 %');
    await expect(page.locator('[data-capacity-alert]')).toHaveCount(0);
    const captureDir = process.env['CAPTURE_DIR'];
    if (captureDir) {
      await page.screenshot({
        path: `${captureDir}/scenario-poissons-rouges-etroit-agrandi-three-quarter.png`,
      });
    }
    await fermerReglages(page);

    // Fin du parcours : test de l'eau au calendrier, bilan atteint.
    const calendar = page.locator('[data-maintenance]');
    await calendar.click();
    await page.locator('[data-maintenance-done="waterTest"]').click();
    await calendar.click();
    await expect(panel).toHaveAttribute('data-done', '4');
    await expect(panel).toContainText('Un poisson se compte à sa taille adulte');
    expect(errors).toEqual([]);
  });

  test('retirer des poissons rouges ne coche pas l’agrandissement', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = await openScene(page, '?scenario=poissons-rouges-etroit&vitesse=0');
    const panel = page.locator('[data-classroom-scenario]');
    await page.getByRole('button', { name: /Nourrir.*touche G/ }).click();
    await expect(panel).toHaveAttribute('data-step', ETAPES[1]);

    await ouvrirReglages(page, 'Population');
    await expect(page.locator('[data-capacity]')).toContainText('130 % de la capacité');
    await page.getByRole('button', { name: 'Retirer un poisson rouge' }).first().click();
    await page.getByRole('button', { name: 'Retirer un poisson rouge' }).first().click();
    // Un seul poisson rouge : le bac n'est plus surpeuplé, la consigne reste pourtant fausse.
    await expect(page.locator('[data-capacity-alert]')).toHaveCount(0);
    await fermerReglages(page);
    await expect(panel).toHaveAttribute('data-step', ETAPES[1]);
    await expect(panel).toHaveAttribute('data-done', '1');
    expect(errors).toEqual([]);
  });
});

test.describe('à peine au-delà de la capacité', () => {
  test.use({ viewport: { width: 1000, height: 700 } });

  test('un bac de 120 × 60 × 35 cm affiche « 101 % » et garde son alerte (#1320)', async ({
    page,
  }) => {
    // Trois changements de dimensions, la vue étant recréée à chaque fois (rendu logiciel). La
    // largeur vient en dernier : aucun état intermédiaire n'est sous la capacité, ce qui
    // cocherait la consigne pour de bon.
    test.setTimeout(600_000);
    const errors = await openScene(
      page,
      '?scenario=poissons-rouges-etroit&vitesse=0&camera=three-quarter',
    );
    const panel = page.locator('[data-classroom-scenario]');
    await page.getByRole('button', { name: /Nourrir.*touche G/ }).click();
    await expect(panel).toHaveAttribute('data-step', ETAPES[1]);

    await startEditing(page);
    for (const [dimension, centimeters, tank] of [
      ['depth', '35', '1:0.45:0.35'],
      ['height', '60', '1:0.6:0.35'],
      ['width', '120', '1.2:0.6:0.35'],
    ]) {
      await page.locator(`[data-dimension="${dimension}"]`).fill(centimeters);
      await expect(host(page)).toHaveAttribute('data-aqfish-tank', tank, { timeout: 120_000 });
    }
    await page.getByRole('button', { name: 'Terminer' }).click();
    await expect(host(page)).toHaveAttribute('data-aqfish-editing', 'false');

    // Occupation d'environ 100,04 % : trop plein, donc jamais « 100 % ».
    await ouvrirReglages(page, 'Population');
    await expect(page.locator('[data-capacity]')).toContainText('101 % de la capacité');
    await expect(page.locator('[data-capacity-alert]')).toContainText('101 %');
    await fermerReglages(page);
    await expect(panel).toHaveAttribute('data-step', ETAPES[1]);
    expect(errors).toEqual([]);
  });
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The cramped goldfish » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=poissons-rouges-etroit');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The cramped goldfish');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Feed and read the sheet');
    await expect(panel).toContainText('Enlarge the tank');
    await expect(panel).toContainText('Check the water');
    await expect(panel).toContainText('Check the capacity');
    expect(errors).toEqual([]);
  });
});
