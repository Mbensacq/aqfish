import { expect, test } from '@playwright/test';

/**
 * Scénario « Le nid de bulles » (#1229, ADR 0214) : ouvert par son lien, il part du bac tropical
 * mûr, un couple de gouramis nains ; le panneau liste les quatre consignes dans l'ordre, sans
 * erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le bilan
 * imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR` est
 * donné.
 */

const ETAPES = ['test', 'heat', 'feed', 'nest'];

test('« Le nid de bulles » : panneau et consignes au départ, sans erreur', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=nid-de-bulles&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'nid-de-bulles');
  await expect(panel).toContainText('Scénario : Le nid de bulles');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Regarder la surface et tester l’eau');
  await expect(panel).toContainText('Régler le chauffage à 26 °C');
  await expect(panel).toContainText('Voir le nid de bulles achevé');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-nid-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="nid-de-bulles"]')).toHaveText(
    'Lancer « Le nid de bulles »',
  );
  const preview = guide.locator('[data-scenario-preview="nid-de-bulles"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Le nid de bulles »');
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('(2)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="nid-de-bulles"]')).toContainText(
    'Le nid de bulles',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The bubble nest » : panneau et consignes traduits, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=nid-de-bulles');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The bubble nest');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Look at the surface and test the water');
    await expect(panel).toContainText('Set the heater to 26 °C');
    await expect(panel).toContainText('See the finished bubble nest');
    expect(errors).toEqual([]);
  });
});
