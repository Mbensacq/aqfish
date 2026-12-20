import { expect, test } from '@playwright/test';

/**
 * Scénario « Les plantes qui boivent les nitrates » (#1291, ADR 0214) : ouvert par son lien, il
 * part du bac tropical mûr, sans plantes, six néons ; le panneau liste les quatre consignes dans
 * l'ordre, sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le
 * bilan imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR`
 * est donné.
 */

const ETAPES = ['measure', 'plant', 'wait', 'check'];

test('« Les plantes qui boivent les nitrates » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=plantes-boivent-nitrates&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'plantes-boivent-nitrates');
  await expect(panel).toContainText('Scénario : Les plantes qui boivent les nitrates');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Mesurer les nitrates');
  await expect(panel).toContainText('Planter des plantes gourmandes');
  await expect(panel).toContainText('Laisser les plantes boire');
  await expect(panel).toContainText('Vérifier les nitrates et les algues');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${captureDir}/scenario-plantes-boivent-nitrates-three-quarter.png`,
    });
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

  await expect(guide.locator('[data-guide-scenario="plantes-boivent-nitrates"]')).toHaveText(
    'Lancer « Les plantes qui boivent les nitrates »',
  );
  const preview = guide.locator('[data-scenario-preview="plantes-boivent-nitrates"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « Les plantes qui boivent les nitrates »',
  );
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText('6');
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="plantes-boivent-nitrates"]')).toContainText(
    'Les plantes qui boivent les nitrates',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The plants that drink nitrates » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=plantes-boivent-nitrates');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The plants that drink nitrates');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Measure the nitrates');
    await expect(panel).toContainText('Plant hungry plants');
    await expect(panel).toContainText('Let the plants drink');
    await expect(panel).toContainText('Check the nitrates and the algae');
    expect(errors).toEqual([]);
  });
});
