import { expect, test } from '@playwright/test';

/**
 * Scénario « La quarantaine du nouveau » (#1245, ADR 0214) : ouvert par son lien, il part du bac
 * tropical mûr, un platy et huit néons ; le panneau liste les quatre consignes dans l'ordre, sans
 * erreur de console. Dans le guide, il a son bouton de
 * lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['isolate', 'observe', 'wait', 'test'];

test('« La quarantaine du nouveau » : panneau et consignes au départ, sans erreur', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=quarantaine&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'quarantaine');
  await expect(panel).toContainText('Scénario : La quarantaine du nouveau');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Mettre le nouveau à l’écart');
  await expect(panel).toContainText('Tenir toute la quarantaine');
  await expect(panel).toContainText('Tester l’eau du bac principal');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-quarantaine-three-quarter.png` });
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

  await expect(guide.locator('[data-guide-scenario="quarantaine"]')).toHaveText(
    'Lancer « La quarantaine du nouveau »',
  );
  const preview = guide.locator('[data-scenario-preview="quarantaine"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « La quarantaine du nouveau »');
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
  await expect(sheet.locator('[data-class-summary-row="quarantaine"]')).toContainText(
    'La quarantaine du nouveau',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« The newcomer’s quarantine » : panneau et consignes traduits, sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=quarantaine');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText("Scenario: The newcomer's quarantine");
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Set the newcomer apart');
    await expect(panel).toContainText('Hold the whole quarantine');
    await expect(panel).toContainText("Test the main tank's water");
    expect(errors).toEqual([]);
  });
});
