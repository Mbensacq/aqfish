import { expect, test } from '@playwright/test';

/**
 * Scénario « La colonie de crevettes cerises » (#1262, ADR 0214) : ouvert par son lien, il part
 * du bac tropical mûr, sans plantes, six crevettes cerises ; le panneau liste les quatre consignes dans l'ordre,
 * sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le bilan
 * imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR` est
 * donné.
 */

const ETAPES = ['shelter', 'feed', 'hatch', 'count'];

test('« La colonie de crevettes cerises » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=colonie-crevettes&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'colonie-crevettes');
  await expect(panel).toContainText('Scénario : La colonie de crevettes cerises');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Planter des abris');
  await expect(panel).toContainText('Nourrir les crevettes');
  await expect(panel).toContainText('Attendre la première couvée');
  await expect(panel).toContainText('Voir la colonie atteindre 18 crevettes');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-crevettes-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="colonie-crevettes"]')).toHaveText(
    'Lancer « La colonie de crevettes cerises »',
  );
  const preview = guide.locator('[data-scenario-preview="colonie-crevettes"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « La colonie de crevettes cerises »',
  );
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('(6)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="colonie-crevettes"]')).toContainText(
    'La colonie de crevettes cerises',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The cherry shrimp colony » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=colonie-crevettes');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The cherry shrimp colony');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Plant some shelter');
    await expect(panel).toContainText('Feed the shrimp');
    await expect(panel).toContainText('Wait for the first clutch');
    await expect(panel).toContainText('See the colony reach 18 shrimp');
    expect(errors).toEqual([]);
  });
});
