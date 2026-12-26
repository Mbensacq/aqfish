import { expect, test, type Page } from '@playwright/test';

import { ENVIRONMENTS } from '../src/app/sim/environment';
import { createDayClock } from '../src/app/sim/daylight';
import { digShare } from '../src/app/sim/floor-dig';
import { serializeWorld } from '../src/app/sim/save';
import { advanceInPlace, createWorld, feedInPlace } from '../src/app/sim/world';
import type { MutableWorld } from '../src/app/sim/world-types';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Fouille du fond tête en bas (issue #1396) : une partie prise en pleine bascule, inclinaison
 * au-delà de `maxPitch`, s'importe par l'interface ; puis le bassin nourri se manipule.
 */

const hostEl = (page: Page) => page.locator('app-aquarium-host');

/** Bassin nourri, avancé jusqu'à ce qu'un poisson soit en pleine bascule. */
function diggingPond(): string {
  const world = createWorld(
    42,
    [
      { species: 'koi', count: 3 },
      { species: 'rouge', count: 4 },
    ],
    [],
    ENVIRONMENTS.bassin.decor,
    'bassin',
  ) as MutableWorld;
  for (const x of [-0.3, 0, 0.3]) {
    feedInPlace(world, x, 0);
  }
  for (let k = 0; k < 3600; k++) {
    advanceInPlace(world, 1);
    if (world.entities.some((fish) => digShare(fish) > 0.9)) {
      return serializeWorld(world, { speed: 1, clock: createDayClock(12, 1200, true) });
    }
  }
  throw new Error('aucune bascule en 60 s');
}

for (const size of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
]) {
  test(`fouille du fond (#1396), ${size.width} × ${size.height} : partie reprise`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.setViewportSize(size);
    await page.goto('/?environnement=bassin&seed=7');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Eau et matériel');
    await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
      name: 'bassin.json',
      mimeType: 'application/json',
      buffer: Buffer.from(diggingPond()),
    });
    // La partie importée porte sa population : la sauvegarde n'est pas refusée.
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /koi:3/);
    await fermerReglages(page);
    const tick = Number(await hostEl(page).getAttribute('data-aqfish-tick'));
    await page.mouse.move(size.width / 2, size.height / 2);
    await page.mouse.down();
    await page.mouse.move(size.width / 2 + 120, size.height / 2 - 40, { steps: 8 });
    await page.mouse.up();
    await page.mouse.wheel(0, -400);
    await expect
      .poll(async () => Number(await hostEl(page).getAttribute('data-aqfish-tick')))
      .toBeGreaterThan(tick);
    expect(errors).toEqual([]);
  });
}
