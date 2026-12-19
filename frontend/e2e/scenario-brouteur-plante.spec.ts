import { expect, test } from '@playwright/test';

/**
 * Scénario « Le brouteur et la plante fragile » (#1278, ADR 0214) : ouvert par son lien, il part du
 * bac tropical mûr, huit néons, les vitres couvertes d'algues et une ludwigia ; le panneau liste les
 * quatre consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['measure', 'add', 'wait', 'check'];

test('« Le brouteur et la plante fragile » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=brouteur-plante&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'brouteur-plante');
  await expect(panel).toContainText('Scénario : Le brouteur et la plante fragile');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Relever les algues');
  await expect(panel).toContainText('Ajouter un brouteur d’algues');
  await expect(panel).toContainText('Laisser brouter');
  await expect(panel).toContainText('Vérifier les algues et la plante');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-brouteur-plante-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="brouteur-plante"]')).toHaveText(
    'Lancer « Le brouteur et la plante fragile »',
  );
  const preview = guide.locator('[data-scenario-preview="brouteur-plante"]');
  await expect(preview).toHaveAttribute(
    'aria-label',
    'Aperçu de « Le brouteur et la plante fragile »',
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
  await expect(sheet.locator('[data-class-summary-row="brouteur-plante"]')).toContainText(
    'Le brouteur et la plante fragile',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The grazer and the fragile plant » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=brouteur-plante');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: The grazer and the fragile plant');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Note the algae');
    await expect(panel).toContainText('Add an algae grazer');
    await expect(panel).toContainText('Let it graze');
    await expect(panel).toContainText('Check the algae and the plant');
    expect(errors).toEqual([]);
  });
});
