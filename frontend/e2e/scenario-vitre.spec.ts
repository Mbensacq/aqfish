import { expect, test } from '@playwright/test';

/**
 * Scénario « Ne tapez pas sur la vitre » (#1261, ADR 0214) : ouvert par son lien, il part du bac
 * tropical mûr, dix néons, sans tapotement ; le panneau liste les quatre consignes dans l'ordre,
 * sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le bilan
 * imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR` est
 * donné.
 */

const ETAPES = ['observe', 'tap', 'calm', 'health'];

test('« Ne tapez pas sur la vitre » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=vitre-tapotee&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'vitre-tapotee');
  await expect(panel).toContainText('Scénario : Ne tapez pas sur la vitre');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Observer le banc au repas');
  await expect(panel).toContainText('Un seul tapotement, pour voir');
  await expect(panel).toContainText('Laisser le banc tranquille');
  await expect(panel).toContainText('Vérifier : la santé épargnée');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-vitre-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="vitre-tapotee"]')).toHaveText(
    'Lancer « Ne tapez pas sur la vitre »',
  );
  const preview = guide.locator('[data-scenario-preview="vitre-tapotee"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Ne tapez pas sur la vitre »');
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('(10)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="vitre-tapotee"]')).toContainText(
    'Ne tapez pas sur la vitre',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« Do not tap on the glass » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=vitre-tapotee');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: Do not tap on the glass');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Watch the shoal at feeding time');
    await expect(panel).toContainText('A single tap, to see');
    await expect(panel).toContainText('Leave the shoal in peace');
    await expect(panel).toContainText('Check: health spared');
    expect(errors).toEqual([]);
  });
});
