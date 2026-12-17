import { expect, test } from '@playwright/test';

/**
 * Scénario « Les alevins cachés » (#1244, ADR 0214) : ouvert par son lien, il part du bac
 * tropical mûr sans plantes, six guppys et une portée de huit alevins ; le panneau liste les
 * quatre consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['observe', 'plant', 'feed', 'check'];

test('« Les alevins cachés » : panneau et consignes au départ, sans erreur', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=alevins&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'alevins');
  await expect(panel).toContainText('Scénario : Les alevins cachés');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Observer les alevins et tester l’eau');
  await expect(panel).toContainText('Planter des cachettes');
  await expect(panel).toContainText('Voir grandir les alevins');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-alevins-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="alevins"]')).toHaveText(
    'Lancer « Les alevins cachés »',
  );
  const preview = guide.locator('[data-scenario-preview="alevins"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Les alevins cachés »');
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
  await expect(sheet.locator('[data-class-summary-row="alevins"]')).toContainText(
    'Les alevins cachés',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The hidden fry » : panneau et consignes traduits, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=alevins');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The hidden fry');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Watch the fry and test the water');
    await expect(panel).toContainText('Plant hiding places');
    await expect(panel).toContainText('Watch the fry grow');
    expect(errors).toEqual([]);
  });
});
