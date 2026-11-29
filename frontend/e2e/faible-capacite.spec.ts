import { expect, test } from '@playwright/test';

import { ouvrirReglages } from './outils-panneau';

/**
 * Qualité du rendu (ADR 0194) : case « Mode faible capacité » des réglages (choix mémorisé,
 * page rechargée, bac conservé) et qualité fine forcée par `qualite=fine`. Un navigateur piloté
 * démarre en rendu simple : aucune proposition du mode faible ne doit gêner les tests.
 */

const ready = (page: import('@playwright/test').Page) =>
  expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

test.describe('Mode faible capacité (ADR 0194)', () => {
  test('la case est mémorisée, la page se recharge, le bac est conservé', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await ready(page);
    const host = page.locator('app-aquarium-host');
    await ouvrirReglages(page, 'Population');
    await page.getByRole('button', { name: 'Retirer un guppy' }).click();
    const population = await host.getAttribute('data-aqfish-population');
    await ouvrirReglages(page, 'Affichage');
    const box = page.getByRole('checkbox', { name: 'Mode faible capacité' });
    await expect(box).not.toBeChecked();
    await Promise.all([page.waitForEvent('load'), box.click()]);
    await ready(page);
    expect(await page.evaluate(() => localStorage.getItem('aqfish.faible-capacite'))).toBe(
      'active',
    );
    await expect(host).toHaveAttribute('data-aqfish-population', population!);
    await ouvrirReglages(page, 'Affichage');
    await expect(page.getByRole('checkbox', { name: 'Mode faible capacité' })).toBeChecked();
    await expect(page.locator('[data-low-capacity-suggestion]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('qualite=fine : la vue démarre avec les silhouettes générées, sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?seed=1&qualite=fine&environnement=bassin');
    await ready(page);
    await page.goto('/?seed=1&qualite=fine');
    await ready(page);
    expect(errors).toEqual([]);
  });

  test('qualité fine : rendu fin par défaut, « Pixel art » donne les gros pixels (ADR 0195)', async ({
    page,
  }) => {
    await page.goto('/?seed=1&qualite=fine');
    await ready(page);
    const host = page.locator('app-aquarium-host');
    await expect(host).toHaveAttribute('data-aqfish-filter', 'aucun');
    await page.keyboard.press('p');
    await expect(host).toHaveAttribute('data-aqfish-filter', 'pixel');
    expect(await page.evaluate(() => localStorage.getItem('aqfish.gros-pixels'))).toBe('pixel');
    // L'ancien choix (« pixel » voulait dire « couleurs de la palette ») n'est pas touché.
    expect(await page.evaluate(() => localStorage.getItem('aqfish.filtre'))).toBeNull();
  });
});
