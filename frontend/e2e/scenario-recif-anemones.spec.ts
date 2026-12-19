import { expect, test } from '@playwright/test';

/**
 * Scénario « Le récif et ses anémones » (#1275, ADR 0214) : ouvert par son lien, il part du récif
 * mûr, quatre chirurgiens bleus et des anémones sans poisson-clown ; le panneau liste les quatre
 * consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton de lancement et
 * son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts du panneau si
 * `CAPTURE_DIR` est donné.
 */

const ETAPES = ['test', 'water', 'guests', 'feed'];

test('« Le récif et ses anémones » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=recif-anemones&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'recif-anemones');
  await expect(panel).toContainText('Scénario : Le récif et ses anémones');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Mesurer l’eau du récif');
  await expect(panel).toContainText('Ramener l’eau dans la plage');
  await expect(panel).toContainText('Installer un couple de poissons-clowns');
  await expect(panel).toContainText('Nourrir sans excès');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-recif-anemones-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="recif-anemones"]')).toHaveText(
    'Lancer « Le récif et ses anémones »',
  );
  const preview = guide.locator('[data-scenario-preview="recif-anemones"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Le récif et ses anémones »');
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Récif',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('(4)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="recif-anemones"]')).toContainText(
    'Le récif et ses anémones',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The reef and its anemones » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=recif-anemones');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The reef and its anemones');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Measure the reef water');
    await expect(panel).toContainText('Bring the water back in range');
    await expect(panel).toContainText('Settle a pair of clownfish');
    await expect(panel).toContainText('Feed without excess');
    expect(errors).toEqual([]);
  });
});
