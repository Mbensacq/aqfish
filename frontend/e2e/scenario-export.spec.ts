import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { parseScenario } from '../src/app/sim/scenario-import';

/**
 * « Exporter ce scénario » (#1209) : depuis la liste des scénarios du guide, en anglais, le
 * scénario proposé se télécharge en JSON (`scenario-<id>.json`), textes en anglais, sans rien
 * du bac enregistré ; le fichier se réimporte tel quel par « Importer un scénario ».
 */

test.use({ locale: 'en-US' });

test('exporter un scénario proposé en anglais, puis le réimporter', async ({ page }, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('[data-preset="three-quarter"]').click();
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();

  const button = page.locator('[data-guide-scenario-export="ph-derive"]');
  await expect(button).toHaveText('Export this scenario');
  await expect(button).toHaveAttribute('aria-label', 'Export “The drifting pH” as a JSON file');
  await button.scrollIntoViewIfNeeded();
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-export-three-quarter.png` });
  }

  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  expect(download.suggestedFilename()).toBe('scenario-ph-derive.json');
  const text = readFileSync((await download.path())!, 'utf8');
  expect(text.split('\n')[1]).toBe('  "id": "ph-derive",');
  const parsed = parseScenario(text);
  expect(parsed.ok).toBe(true);
  expect(parsed.ok && parsed.scenario.title).toBe('The drifting pH');
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();

  await page.locator('[data-scenario-import-file]').setInputFiles({
    name: 'scenario-ph-derive.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'ph-derive');
  await expect(panel.locator('.scenario__title')).toContainText('The drifting pH');
  await expect(panel.locator('[data-scenario-imported]')).toBeVisible();
  expect(errors).toEqual([]);
});
