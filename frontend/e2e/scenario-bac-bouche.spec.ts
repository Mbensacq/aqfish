import { expect, test } from '@playwright/test';

/**
 * Scénario « Le bac qui se bouche, le siphon qui sauve » (#1263, ADR 0214) : ouvert par son lien,
 * il part du bac tropical mûr, huit néons, des dépôts au fond et l'éponge encrassée ; le panneau
 * liste les quatre consignes dans l'ordre,
 * sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le bilan
 * imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR` est
 * donné.
 */

const ETAPES = ['test', 'siphon', 'rinse', 'check'];

test('« Le bac qui se bouche, le siphon qui sauve » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=bac-bouche&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'bac-bouche');
  await expect(panel).toContainText('Scénario : Le bac qui se bouche, le siphon qui sauve');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Mesurer l’eau');
  await expect(panel).toContainText('Siphonner le fond d’abord');
  await expect(panel).toContainText('Rincer l’éponge dans l’eau siphonnée');
  await expect(panel).toContainText('Vérifier : l’ammoniaque retombe');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-bac-bouche-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="bac-bouche"]')).toHaveText(
    'Lancer « Le bac qui se bouche, le siphon qui sauve »',
  );
  const preview = guide.locator('[data-scenario-preview="bac-bouche"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « Le bac qui se bouche, le siphon qui sauve »',
  );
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
  await expect(sheet.locator('[data-class-summary-row="bac-bouche"]')).toContainText(
    'Le bac qui se bouche, le siphon qui sauve',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The clogging tank, saved by the siphon » : panneau traduit, sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=bac-bouche');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The clogging tank, saved by the siphon');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Measure the water');
    await expect(panel).toContainText('Siphon the bottom first');
    await expect(panel).toContainText('Rinse the sponge in the siphoned water');
    await expect(panel).toContainText('Check: ammonia comes down');
    expect(errors).toEqual([]);
  });
});
