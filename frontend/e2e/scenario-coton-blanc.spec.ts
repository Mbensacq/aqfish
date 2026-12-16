import { expect, test } from '@playwright/test';

/**
 * Scénario « Le coton blanc » (#1227, ADR 0214) : ouvert par son lien, il part du bac tropical au
 * filtre neuf, trois néons au coton blanc ; le panneau liste les quatre consignes dans
 * l'ordre, sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le
 * bilan imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR`
 * est donné.
 */

const ETAPES = ['observe', 'change', 'nitrite', 'treat'];

test('« Le coton blanc » : panneau et consignes au départ, sans erreur', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=coton-blanc&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'coton-blanc');
  await expect(panel).toContainText('Scénario : Le coton blanc');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Changer une partie de l’eau');
  await expect(panel).toContainText('Faire passer les nitrites sous 0,5 mg/L');
  await expect(panel).toContainText('Traiter au médicament et voir le coton partir');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-coton-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="coton-blanc"]')).toHaveText(
    'Lancer « Le coton blanc »',
  );
  const preview = guide.locator('[data-scenario-preview="coton-blanc"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Le coton blanc »');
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
  await expect(sheet.locator('[data-class-summary-row="coton-blanc"]')).toContainText(
    'Le coton blanc',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« White cotton » : panneau et consignes traduits, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=coton-blanc');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: White cotton');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Change part of the water');
    await expect(panel).toContainText('Treat with the medication and watch the cotton go');
    expect(errors).toEqual([]);
  });
});
