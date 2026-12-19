import { expect, test } from '@playwright/test';

/**
 * Scénario « Un bac de transfert pour l'achat » (#1277, ADR 0214) : ouvert par son lien, il part du
 * bac tropical mûr, huit néons et un platy ; le panneau liste les quatre consignes dans l'ordre,
 * sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le bilan
 * imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR` est
 * donné.
 */

const ETAPES = ['compare', 'match', 'transfer', 'watch'];

test('« Un bac de transfert pour l’achat » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=bac-transfert&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'bac-transfert');
  await expect(panel).toContainText('Scénario : Un bac de transfert pour l’achat');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Comparer les deux eaux');
  await expect(panel).toContainText('Rapprocher l’eau du départ');
  await expect(panel).toContainText('Transférer le platy');
  await expect(panel).toContainText('Surveiller le platy');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-bac-transfert-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="bac-transfert"]')).toHaveText(
    'Lancer « Un bac de transfert pour l’achat »',
  );
  const preview = guide.locator('[data-scenario-preview="bac-transfert"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « Un bac de transfert pour l’achat »',
  );
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  const animals = preview.locator('[data-scenario-preview-line="animals"]');
  await expect(animals).toContainText('Platy (1)');
  await expect(animals).toContainText('Néon (8)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="bac-transfert"]')).toContainText(
    'Un bac de transfert pour l’achat',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« A transfer tank for the new purchase » : panneau traduit, sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=bac-transfert');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: A transfer tank for the new purchase');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Compare the two waters');
    await expect(panel).toContainText('Bring the starting water closer');
    await expect(panel).toContainText('Transfer the platy');
    await expect(panel).toContainText('Watch the platy');
    expect(errors).toEqual([]);
  });
});
