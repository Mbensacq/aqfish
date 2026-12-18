import { expect, test } from '@playwright/test';

/**
 * Scénario « Le pH, une dose à la fois » (#1260, ADR 0214) : ouvert par son lien, il part du bac
 * tropical mûr, huit néons, eau à pH 7,4 ; le panneau liste les quatre consignes dans l'ordre,
 * sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le bilan
 * imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR` est
 * donné.
 */

const ETAPES = ['test', 'first', 'second', 'check'];

test('« Le pH, une dose à la fois » : panneau, consignes et pH de départ', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=ph-une-dose&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'ph-une-dose');
  await expect(panel).toContainText('Scénario : Le pH, une dose à la fois');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Mesurer le pH');
  await expect(panel).toContainText('Verser une seule dose');
  await expect(panel).toContainText('Attendre, puis la seconde dose');
  await expect(panel).toContainText('Vérifier : deux doses ont suffi');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-ph-dose-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="ph-une-dose"]')).toHaveText(
    'Lancer « Le pH, une dose à la fois »',
  );
  const preview = guide.locator('[data-scenario-preview="ph-une-dose"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Le pH, une dose à la fois »');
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
  await expect(sheet.locator('[data-class-summary-row="ph-une-dose"]')).toContainText(
    'Le pH, une dose à la fois',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« pH, one dose at a time » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=ph-une-dose');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: pH, one dose at a time');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Measure the pH');
    await expect(panel).toContainText('Give a single dose');
    await expect(panel).toContainText('Wait, then the second dose');
    await expect(panel).toContainText('Check: two doses were enough');
    expect(errors).toEqual([]);
  });
});
