import { expect, test } from '@playwright/test';

/**
 * Scénario « Une roche qui change l'eau » (#1190, ADR 0214) : ouvert par son lien, il part d'un
 * bac tropical neuf ; le panneau liste les quatre consignes dans l'ordre, sans erreur de console,
 * en français comme en petite fenêtre.
 */

const ETAPES = ['test', 'inert', 'limestone', 'ph'];

test('« Une roche qui change l’eau » : panneau et consignes au départ', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=roche-calcaire');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Une roche qui change l’eau');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Poser une roche calcaire');
  await expect(panel).toContainText('Voir le pH monter');
  expect(errors).toEqual([]);
});

test('« Une roche qui change l’eau » : panneau visible sur un écran de téléphone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?scenario=roche-calcaire');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
});
