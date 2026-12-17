import { expect, test } from '@playwright/test';

/**
 * Scénario « Le ventre gonflé » (#1243, ADR 0214) : ouvert par son lien, il part du bac tropical
 * au filtre neuf, huit néons et un guppy au ventre gonflé ; le panneau liste les quatre consignes
 * dans l'ordre, sans erreur de console, et le tableau de bord signale l'hydropisie. Dans le guide,
 * il a son bouton de lancement et son aperçu ; le bilan imprimable de la classe a sa ligne.
 * Capture de trois quarts du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['observe', 'isolate', 'water', 'check'];

test('« Le ventre gonflé » : panneau et consignes au départ, sans erreur', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=hydropisie&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'hydropisie');
  await expect(panel).toContainText('Scénario : Le ventre gonflé');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Observer le ventre et tester l’eau');
  await expect(panel).toContainText('Isoler le guppy');
  await expect(panel).toContainText('Voir le ventre dégonfler');
  await expect(page.getByText('Hydropisie (ventre gonflé)').first()).toBeAttached();
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-hydropisie-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="hydropisie"]')).toHaveText(
    'Lancer « Le ventre gonflé »',
  );
  const preview = guide.locator('[data-scenario-preview="hydropisie"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Le ventre gonflé »');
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
  await expect(sheet.locator('[data-class-summary-row="hydropisie"]')).toContainText(
    'Le ventre gonflé',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The swollen belly » : panneau et consignes traduits, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=hydropisie');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The swollen belly');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Look at the belly and test the water');
    await expect(panel).toContainText('Isolate the guppy');
    await expect(panel).toContainText('Watch the belly go down');
    expect(errors).toEqual([]);
  });
});
