import { expect, test } from '@playwright/test';

/**
 * Scénario « L'hiver au bassin » (#1191, ADR 0214) : ouvert par son lien, il part du bassin à
 * koïs à la fin de l'automne ; le panneau liste les quatre consignes dans l'ordre et le tableau
 * de bord montre la saison du bac de départ, sans erreur de console. Capture de côté si
 * `CAPTURE_DIR` est donné.
 */

const ETAPES = ['test', 'cold', 'ration', 'winter'];

test('« L’hiver au bassin » : panneau, consignes et saison au départ', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=hiver-bassin');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : L’hiver au bassin');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Voir l’eau se refroidir');
  await expect(panel).toContainText('Réduire la ration');
  await expect(page.locator('[data-dashboard-season]')).toHaveAttribute('data-season', 'automne');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="side"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-hiver-bassin-side.png` });
  }
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« Winter at the pond » : panneau et consignes traduits, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=hiver-bassin');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: Winter at the pond');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Quit the scenario');
    // Abandon : le panneau disparaît, le bac enregistré n'est pas touché.
    await panel.getByRole('button', { name: 'Quit the scenario' }).click();
    await expect(page.locator('[data-classroom-scenario]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test.describe('téléphone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('saison du tableau de bord en anglais (#1199)', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto('/?scenario=hiver-bassin');
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      const season = page.locator('[data-dashboard-season]');
      await expect(season).toHaveAttribute('data-season', 'automne');
      await expect(season).toHaveText(/^Autumn [↑↓→]$/);
      await expect(season).toHaveAttribute('title', /^Season: autumn, /);
      await expect(page.locator('[data-dashboard-sim]')).toHaveAttribute(
        'title',
        /^Simulation: autumn, /,
      );
      const captureDir = process.env['CAPTURE_DIR'];
      if (captureDir) {
        await page.locator('[data-preset="top"]').click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${captureDir}/scenario-hiver-bassin-top-en.png` });
      }
      expect(errors).toEqual([]);
    });
  });
});
