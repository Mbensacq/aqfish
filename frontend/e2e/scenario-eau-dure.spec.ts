import { expect, test } from '@playwright/test';

/**
 * Scénario « L'eau dure et les poissons d'eau douce » (#1290, ADR 0214) : ouvert par son lien, il
 * part du bac tropical mûr, sans animaux, eau dure ; le panneau liste les quatre consignes dans
 * l'ordre, sans erreur de console. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['test', 'choose', 'wait', 'check'];

test('« L’eau dure et les poissons d’eau douce » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=eau-dure&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'eau-dure');
  await expect(panel).toContainText('Scénario : L’eau dure et les poissons d’eau douce');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Mesurer la dureté');
  await expect(panel).toContainText('Lire les fiches et choisir l’espèce');
  await expect(panel).toContainText('Laisser les platys s’installer');
  await expect(panel).toContainText('Vérifier que tout le bac convient');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${captureDir}/scenario-eau-dure-three-quarter.png`,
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

  await expect(guide.locator('[data-guide-scenario="eau-dure"]')).toHaveText(
    'Lancer « L’eau dure et les poissons d’eau douce »',
  );
  const preview = guide.locator('[data-scenario-preview="eau-dure"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « L’eau dure et les poissons d’eau douce »',
  );
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('aucun');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="eau-dure"]')).toContainText(
    'L’eau dure et les poissons d’eau douce',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« Hard water and soft-water fish » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=eau-dure');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: Hard water and soft-water fish');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Measure the hardness');
    await expect(panel).toContainText('Read the sheets and choose the species');
    await expect(panel).toContainText('Let the platies settle in');
    await expect(panel).toContainText('Check that the whole tank fits');
    expect(errors).toEqual([]);
  });
});
