import { expect, test } from '@playwright/test';

import { host, openScene, startEditing } from './outils-decor';

/**
 * Scénario « Les poissons rouges à l'étroit » (#1306, ADR 0214) : ouvert par son lien, il part du
 * bac d'eau froide par défaut avec trois poissons rouges, au-delà de la capacité. Le panneau liste
 * les quatre consignes dans l'ordre, sans erreur de console. À la souris : nourrir, puis allonger
 * le bac à 150 cm avec le curseur « Dimensions du bac » de l'éditeur de décor coche
 * l'agrandissement, pendant le scénario. Capture de trois quarts du panneau si `CAPTURE_DIR` est
 * donné. Les cas limites (agrandissement insuffisant, poissons retirés) sont prouvés par les tests
 * unitaires.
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

  test('nourrir puis allonger le bac à 150 cm coche l’agrandissement', async ({ page }) => {
    test.setTimeout(300_000);
    const errors = await openScene(page, '?scenario=poissons-rouges-etroit&vitesse=0');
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
