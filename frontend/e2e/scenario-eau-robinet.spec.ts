import { expect, test } from '@playwright/test';

/**
 * Scénario « L'eau du robinet » (#1242, ADR 0214) : ouvert par son lien, il part du bac tropical
 * mûr, huit néons, du chlore dans l'eau ; le panneau liste les quatre consignes dans l'ordre, sans
 * erreur de console, et le tableau de bord signale le chlore. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['test', 'dose', 'change', 'check'];

test('« L’eau du robinet » : panneau et consignes au départ, sans erreur', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=eau-du-robinet&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'eau-du-robinet');
  await expect(panel).toContainText('Scénario : L’eau du robinet');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Lire le tableau de bord et tester l’eau');
  await expect(panel).toContainText('Verser le conditionneur');
  await expect(panel).toContainText('Vérifier qu’il n’y a plus de chlore');
  await expect(page.getByText('Chlore dans l’eau').first()).toBeAttached();
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-robinet-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="eau-du-robinet"]')).toHaveText(
    'Lancer « L’eau du robinet »',
  );
  const preview = guide.locator('[data-scenario-preview="eau-du-robinet"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « L’eau du robinet »');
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
  await expect(sheet.locator('[data-class-summary-row="eau-du-robinet"]')).toContainText(
    'L’eau du robinet',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« Tap water » : panneau et consignes traduits, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=eau-du-robinet');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: Tap water');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Read the dashboard and test the water');
    await expect(panel).toContainText('Add the conditioner');
    await expect(panel).toContainText('Check that there is no chlorine left');
    expect(errors).toEqual([]);
  });
});
