import { expect, test } from '@playwright/test';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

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

test('« Le courant de la rivière » : le bouton « Courant » coche la consigne du courant doux', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=courant-riviere');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const host = page.locator('app-aquarium-host');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(host).toHaveAttribute('data-aqfish-current', 'coupe');

  // Le calendrier et « Réglages » replient le panneau du scénario (panneaux exclusifs) : on
  // relit l'avancement une fois refermés. Les consignes se cochent dans l'ordre.
  const chip = page.locator('[data-maintenance]');
  await chip.click();
  await page.locator('[data-maintenance-done="waterTest"]').click();
  await chip.click();
  await expect(panel).toHaveAttribute('data-step', 'gentle');

  await ouvrirReglages(page, 'Eau et matériel');
  const bouton = page.locator('[data-section="eau"] [data-current]');
  await bouton.click();
  await expect(host).toHaveAttribute('data-aqfish-current', 'doux');
  await fermerReglages(page);
  // L'avancement suit la boucle de simulation, lente en rendu logiciel : délai large.
  await expect(panel).toHaveAttribute('data-step', 'strong', { timeout: 90_000 });
  expect(errors).toEqual([]);
});
