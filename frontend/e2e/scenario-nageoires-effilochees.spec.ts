import { expect, test } from '@playwright/test';

/**
 * Scénario « La nageoire qui s'effiloche » (#1225, ADR 0214) : ouvert par son lien, il part du
 * bac tropical au filtre neuf, nitrites au-dessus du seuil « mauvaise » ; le panneau liste les
 * quatre consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['observe', 'change', 'nitrite', 'heal'];

test('« La nageoire qui s’effiloche » : panneau et consignes au départ, sans erreur', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=nageoires-effilochees&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'nageoires-effilochees');
  await expect(panel).toContainText('Scénario : La nageoire qui s’effiloche');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Changer une partie de l’eau');
  await expect(panel).toContainText('Faire passer les nitrites sous 0,5 mg/L');
  await expect(panel).toContainText('Voir les nageoires repousser');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-nageoires-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="nageoires-effilochees"]')).toHaveText(
    'Lancer « La nageoire qui s’effiloche »',
  );
  const preview = guide.locator('[data-scenario-preview="nageoires-effilochees"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « La nageoire qui s’effiloche »');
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
  await expect(sheet.locator('[data-class-summary-row="nageoires-effilochees"]')).toContainText(
    'La nageoire qui s’effiloche',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The fraying fin » : panneau et consignes traduits, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=nageoires-effilochees');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The fraying fin');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Bring the nitrites below 0.5 mg/L');
    await expect(panel).toContainText('Watch the fins grow back');
    expect(errors).toEqual([]);
  });
});
