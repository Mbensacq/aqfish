import { expect, test } from '@playwright/test';

/**
 * Scénario « Les œufs du triton » (#1210, ADR 0214) : ouvert par son lien, il part du paludarium
 * planté avec un couple de tritons ; le panneau liste les quatre consignes dans l'ordre, sans
 * erreur de console, et reste dans l'écran d'un téléphone. La ponte elle-même (repas près de
 * chaque triton, œuf dans une feuille) est testée au pas fin dans `classroom-scenarios-oeufs.spec.ts`.
 */

const ETAPES = ['test', 'feed', 'egg', 'hatch'];

test('« Les œufs du triton » : panneau et consignes au départ', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=oeufs-triton');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Les œufs du triton');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Nourrir le couple');
  await expect(panel).toContainText('Trouver un œuf dans une feuille');
  await expect(panel).toContainText('Voir l’œuf éclore');
  await expect(page.locator('app-aquarium-host')).toHaveAttribute(
    'data-aqfish-environment',
    'paludarium',
  );
  expect(errors).toEqual([]);
});

test('« Les œufs du triton » : panneau visible sur un écran de téléphone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?scenario=oeufs-triton');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
});
