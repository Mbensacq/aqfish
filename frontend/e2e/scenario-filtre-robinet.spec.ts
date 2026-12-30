import { expect, test } from '@playwright/test';

/**
 * Scénario « Le filtre qu'on ne rince pas au robinet » (#1287, ADR 0214) : ouvert par son lien, il
 * part du bac tropical mûr, huit néons, l'éponge du filtre encrassée ; le panneau liste les quatre
 * consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['read', 'rinse', 'wait', 'check'];

test('« Le filtre qu’on ne rince pas au robinet » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=filtre-robinet&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'filtre-robinet');
  await expect(panel).toContainText('Scénario : Le filtre qu’on ne rince pas au robinet');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Lire l’encrassement');
  await expect(panel).toContainText('Rincer l’éponge dans l’eau du bac');
  await expect(panel).toContainText('Laisser tourner');
  await expect(panel).toContainText('Vérifier l’éponge et les bactéries');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-filtre-robinet-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="filtre-robinet"]')).toHaveText(
    'Lancer « Le filtre qu’on ne rince pas au robinet »',
  );
  const preview = guide.locator('[data-scenario-preview="filtre-robinet"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « Le filtre qu’on ne rince pas au robinet »',
  );
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('Néon (8)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="filtre-robinet"]')).toContainText(
    'Le filtre qu’on ne rince pas au robinet',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The filter you never rinse under the tap » : panneau traduit, sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=filtre-robinet');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The filter you never rinse under the tap');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Read how clogged it is');
    await expect(panel).toContainText('Rinse the sponge in tank water');
    await expect(panel).toContainText('Let it run');
    await expect(panel).toContainText('Check the sponge and the bacteria');
    expect(errors).toEqual([]);
  });
});
