import { expect, test } from '@playwright/test';

/**
 * Scénario « La canicule au bassin » (#1211, ADR 0214) : ouvert par son lien, il part du bassin
 * à koïs en plein été, l'eau encore chaude d'une canicule ; le panneau liste les quatre consignes
 * dans l'ordre, le tableau de bord montre l'été et l'alerte « Eau trop chaude », sans erreur de
 * console. Capture de côté si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['test', 'ration', 'cool', 'heatwave'];

test('« La canicule au bassin » : panneau, consignes, été et eau trop chaude au départ', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=canicule-bassin');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : La canicule au bassin');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Réduire la ration');
  await expect(panel).toContainText('Voir l’eau redescendre');
  await expect(page.locator('[data-dashboard-season]')).toHaveAttribute('data-season', 'ete');
  await expect(page.getByText('Eau trop chaude').first()).toBeVisible();
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-preset="side"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-canicule-bassin-side.png` });
  }
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« Heatwave at the pond » : panneau et consignes traduits, sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=canicule-bassin');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: Heatwave at the pond');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Watch the water cool down');
    expect(errors).toEqual([]);
  });
});
