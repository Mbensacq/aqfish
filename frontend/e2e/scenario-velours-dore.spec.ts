import { expect, test } from '@playwright/test';

/**
 * Scénario « Le velours n'est pas des points blancs » (#1226, ADR 0214) : ouvert par son lien, il
 * part du bac tropical mûr, trois néons au voile doré ; le panneau liste les quatre consignes dans
 * l'ordre, sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le
 * bilan imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR`
 * est donné.
 */

const ETAPES = ['observe', 'treat', 'watch', 'check'];

test('« Le velours n’est pas des points blancs » : panneau et consignes au départ, sans erreur', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=velours-dore&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'velours-dore');
  await expect(panel).toContainText('Scénario : Le velours n’est pas des points blancs');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Traiter au médicament');
  await expect(panel).toContainText('Garder le traitement 3 jours de jeu');
  await expect(panel).toContainText('Vérifier que le voile n’est pas revenu');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-velours-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="velours-dore"]')).toHaveText(
    'Lancer « Le velours n’est pas des points blancs »',
  );
  const preview = guide.locator('[data-scenario-preview="velours-dore"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « Le velours n’est pas des points blancs »',
  );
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
  await expect(sheet.locator('[data-class-summary-row="velours-dore"]')).toContainText(
    'Le velours n’est pas des points blancs',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« Velvet is not white spot » : panneau et consignes traduits, sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=velours-dore');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: Velvet is not white spot');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Treat with the medication');
    await expect(panel).toContainText('Check that the veil has not come back');
    expect(errors).toEqual([]);
  });
});
