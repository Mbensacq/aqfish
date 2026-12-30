import { expect, test } from '@playwright/test';

/**
 * Scénario « Le charbon qui avale le médicament » (#1259, ADR 0214) : ouvert par son lien, il part
 * du bac tropical mûr, guppys et néons, un porteur des points blancs, charbon actif dans le
 * filtre ; le panneau liste les cinq consignes dans l'ordre, sans erreur de console. Dans le
 * guide, il a son bouton de lancement et son aperçu ; le bilan imprimable de la classe a sa
 * ligne. Capture de trois quarts du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['spots', 'dose', 'carbon', 'treat', 'cured'];

test('« Le charbon qui avale le médicament » : panneau, consignes et charbon au départ', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=charbon-medicament&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'charbon-medicament');
  await expect(panel).toContainText('Scénario : Le charbon qui avale le médicament');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Repérer le malade');
  await expect(panel).toContainText('Essayer le médicament');
  await expect(panel).toContainText('Retirer le charbon');
  await expect(panel).toContainText('Traiter pour de bon');
  await expect(panel).toContainText('Constater la guérison');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-charbon-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="charbon-medicament"]')).toHaveText(
    'Lancer « Le charbon qui avale le médicament »',
  );
  const preview = guide.locator('[data-scenario-preview="charbon-medicament"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « Le charbon qui avale le médicament »',
  );
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('(6)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('5');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="charbon-medicament"]')).toContainText(
    'Le charbon qui avale le médicament',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The carbon that swallows the medication » : panneau traduit, sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=charbon-medicament');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The carbon that swallows the medication');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Spot the sick fish');
    await expect(panel).toContainText('Try the medication');
    await expect(panel).toContainText('Remove the carbon');
    await expect(panel).toContainText('Treat for real');
    await expect(panel).toContainText('See the fish cured');
    expect(errors).toEqual([]);
  });
});
