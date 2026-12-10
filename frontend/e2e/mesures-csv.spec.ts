import { readFileSync } from 'node:fs';

import { expect, test, type Page } from '@playwright/test';

import { defaultTankName } from '../src/app/sim/room-state';
import { waterCsvFileName } from '../src/app/sim/water-history-csv';

/**
 * Export des mesures de l'eau en CSV (#1116) : depuis la courbe d'une jauge, le bouton
 * télécharge un fichier non vide, nommé d'après le bac, dans le format de la langue.
 */
async function exportFromCurve(page: Page): Promise<{ name: string; text: string }> {
  await page.goto('/?seed=42&vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-curve-toggle="nitrate"]').click();
  const button = page.locator('[data-water-csv]');
  await expect(button).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const text = readFileSync((await download.path())!, 'utf8');
  return { name: download.suggestedFilename(), text };
}

test('le bouton télécharge les mesures en CSV, nommées d’après le bac', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const { name, text } = await exportFromCurve(page);
  expect(name).toBe(waterCsvFileName(defaultTankName('tropical'), 'fr'));
  expect(text.length).toBeGreaterThan(0);
  // Marque d'ordre des octets, puis l'en-tête français séparé par « ; ».
  expect(text.startsWith('﻿Temps de jeu (h);Température (°C);')).toBe(true);
  await expect(page.locator('[data-water-csv-status]')).toHaveText('Mesures exportées');
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('bouton, fichier et en-tête en anglais', async ({ page }, testInfo) => {
    testInfo.setTimeout(120_000);
    await page.goto('/?seed=42&vitesse=0');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.locator('[data-curve-toggle="nitrate"]').click();
    await expect(page.locator('[data-water-csv]')).toHaveText('Export measurements (CSV)');
    const { name, text } = await exportFromCurve(page);
    expect(name).toMatch(/^aqfish-measurements-[a-z0-9-]+\.csv$/);
    expect(text.startsWith('﻿Game time (h),Temperature (°C),')).toBe(true);
    await expect(page.locator('[data-water-csv-status]')).toHaveText('Measurements exported');
  });
});

test.describe('petit écran (390 × 844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('le bouton reste entier dans la fenêtre et exporte', async ({ page }, testInfo) => {
    testInfo.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const { name, text } = await exportFromCurve(page);
    expect(name).toBe(waterCsvFileName(defaultTankName('tropical'), 'fr'));
    expect(text.startsWith('﻿Temps de jeu (h);')).toBe(true);
    const box = await page.locator('[data-water-csv]').boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    expect(errors).toEqual([]);
  });
});
