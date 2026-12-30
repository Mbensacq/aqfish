import { expect, test } from '@playwright/test';

/**
 * Scénario « Les nettoyeurs du fond » (#1274, ADR 0214) : ouvert par son lien, il part du bac
 * tropical mûr, huit néons, des restes au fond et aucun nettoyeur ; le panneau liste les quatre
 * consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton de lancement et
 * son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts du panneau si
 * `CAPTURE_DIR` est donné.
 */

const ETAPES = ['look', 'add', 'feed', 'check'];

test('« Les nettoyeurs du fond » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=nettoyeurs-fond&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'nettoyeurs-fond');
  await expect(panel).toContainText('Scénario : Les nettoyeurs du fond');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Constater les restes');
  await expect(panel).toContainText('Ajouter un nettoyeur du fond');
  await expect(panel).toContainText('Redonner une petite ration');
  await expect(panel).toContainText('Vérifier : le fond est propre');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-nettoyeurs-fond-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="nettoyeurs-fond"]')).toHaveText(
    'Lancer « Les nettoyeurs du fond »',
  );
  const preview = guide.locator('[data-scenario-preview="nettoyeurs-fond"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Les nettoyeurs du fond »');
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('(8)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="nettoyeurs-fond"]')).toContainText(
    'Les nettoyeurs du fond',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The bottom cleaners » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=nettoyeurs-fond');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The bottom cleaners');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Notice the leftovers');
    await expect(panel).toContainText('Add a bottom cleaner');
    await expect(panel).toContainText('Give a small ration again');
    await expect(panel).toContainText('Check: the bottom is clean');
    expect(errors).toEqual([]);
  });
});
