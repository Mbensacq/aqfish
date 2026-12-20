import { expect, test } from '@playwright/test';

/**
 * Scénario « Le distributeur qui part en week-end » (#1289, ADR 0214) : ouvert par son lien, il
 * part du bac tropical mûr, huit néons et quatre platys, sans distributeur ; le panneau liste les
 * quatre consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['feeder', 'rations', 'away', 'check'];

test('« Le distributeur qui part en week-end » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=distributeur-week-end&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'distributeur-week-end');
  await expect(panel).toContainText('Scénario : Le distributeur qui part en week-end');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Poser le distributeur');
  await expect(panel).toContainText('Régler une ou deux rations par jour');
  await expect(panel).toContainText('Partir trois jours');
  await expect(panel).toContainText('Vérifier le distributeur au retour');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${captureDir}/scenario-distributeur-week-end-three-quarter.png`,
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

  await expect(guide.locator('[data-guide-scenario="distributeur-week-end"]')).toHaveText(
    'Lancer « Le distributeur qui part en week-end »',
  );
  const preview = guide.locator('[data-scenario-preview="distributeur-week-end"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « Le distributeur qui part en week-end »',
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
  await expect(sheet.locator('[data-class-summary-row="distributeur-week-end"]')).toContainText(
    'Le distributeur qui part en week-end',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The feeder for the weekend » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=distributeur-week-end');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The feeder for the weekend');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Install the feeder');
    await expect(panel).toContainText('Set one or two rations a day');
    await expect(panel).toContainText('Go away for three days');
    await expect(panel).toContainText('Check the feeder when you come back');
    expect(errors).toEqual([]);
  });
});
