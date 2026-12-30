import { expect, test } from '@playwright/test';

/**
 * Scénario « La lampe et les algues » (#1288, ADR 0214) : ouvert par son lien, il part du bac
 * tropical mûr, lampe à 14 h, vitres couvertes d'algues, une ludwigia ; le panneau liste les cinq
 * consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['measure', 'light', 'scrape', 'wait', 'check'];

test('« La lampe et les algues » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=lampe-algues&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'lampe-algues');
  await expect(panel).toContainText('Scénario : La lampe et les algues');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Relever les algues');
  await expect(panel).toContainText('Régler la durée d’éclairage');
  await expect(panel).toContainText('Racler les vitres');
  await expect(panel).toContainText('Laisser passer un jour');
  await expect(panel).toContainText('Vérifier les algues et la plante');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-lampe-algues-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="lampe-algues"]')).toHaveText(
    'Lancer « La lampe et les algues »',
  );
  const preview = guide.locator('[data-scenario-preview="lampe-algues"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « La lampe et les algues »');
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('Néon (8)');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('5');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="lampe-algues"]')).toContainText(
    'La lampe et les algues',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The lamp and the algae » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=lampe-algues');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The lamp and the algae');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Record the algae');
    await expect(panel).toContainText('Set the lighting time');
    await expect(panel).toContainText('Scrape the glass');
    await expect(panel).toContainText('Let a day go by');
    await expect(panel).toContainText('Check the algae and the plant');
    expect(errors).toEqual([]);
  });
});
