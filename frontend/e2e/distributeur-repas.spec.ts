import { expect, test } from '@playwright/test';

import { createDayClock } from '../src/app/sim/daylight';
import { serializeWorld } from '../src/app/sim/save';
import { cloneWorld, createDefaultWorld, setWorldFeederInPlace } from '../src/app/sim/world';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Ration du distributeur vue par le joueur (#1308) : un bac importé quelques secondes avant
 * 9 h reçoit des paillettes et des granulés coulants, et la réserve perd une ration.
 */
const hostEl = 'app-aquarium-host';

test('à 9 h, la ration tombe en paillettes et en granulés coulants', async ({ page }, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const world = cloneWorld(createDefaultWorld(1));
  expect(setWorldFeederInPlace(world, [9])).toBe(true);
  // 8 h 54 d'une journée de 20 min : la ration tombe 5 s de simulation plus tard.
  const text = serializeWorld(world, { speed: 1, clock: createDayClock(8.9, 1200, false) });

  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'repas.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await expect(page.locator(hostEl)).toHaveAttribute('data-aqfish-feeder', '14;9');
  await fermerReglages(page);

  await expect(page.locator(hostEl)).toHaveAttribute(
    'data-aqfish-food-kinds',
    /^paillettes:[1-9]\d*;.*granules-coulants:[1-9]\d*/,
    { timeout: 90_000 },
  );
  await expect(page.locator(hostEl)).toHaveAttribute('data-aqfish-feeder', '13;9');
  expect(errors).toEqual([]);
});
