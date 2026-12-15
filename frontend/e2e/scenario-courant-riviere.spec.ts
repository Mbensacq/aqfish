import { expect, test } from '@playwright/test';

/**
 * Scénario « Le courant de la rivière » (#1192, ADR 0214) : ouvert par son lien, il part d'un
 * bac tropical de danios et d'un ancistrus, courant coupé ; le panneau liste les quatre consignes
 * dans l'ordre, sans erreur de console, en français comme en petite fenêtre.
 */

const ETAPES = ['calm', 'gentle', 'strong', 'food'];

test('« Le courant de la rivière » : panneau et consignes au départ', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=courant-riviere');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Le courant de la rivière');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Mettre le courant');
  await expect(panel).toContainText('Nourrir dans le courant');
  expect(errors).toEqual([]);
});

test('« Le courant de la rivière » : panneau visible sur un écran de téléphone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?scenario=courant-riviere');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
});
