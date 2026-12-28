import { expect, test } from '@playwright/test';

import { createDayClock } from '../src/app/sim/daylight';
import { serializeWorld } from '../src/app/sim/save';
import {
  advanceInPlace,
  boundsFor,
  cloneWorld,
  createDefaultWorld,
  feedInPlace,
} from '../src/app/sim/world';
import type { Entity, Mutable } from '../src/app/sim/world-types';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Axolotl perché au-dessus d'une pastille près du bois (#1422), vu par le joueur : la scène est
 * importée dans l'application, qui doit la jouer jusqu'au repas.
 */

const hostEl = 'app-aquarium-host';

/** Bac d'eau froide, un axolotl affamé par-dessus le bois, une pastille lâchée à la main. */
function perchWorld() {
  const world = cloneWorld(createDefaultWorld(5, 'eaufroide'));
  (world.entities as Entity[]).length = 1;
  const animal = world.entities[0] as Mutable<Entity>;
  animal.x = -0.2;
  animal.y = boundsFor('axolotl', 'eaufroide').hard.minY + 0.05;
  animal.z = 0.1;
  // Cap du test unitaire (5 rad), ramené dans [-π, π] : la sauvegarde refuse le reste.
  animal.yaw = 5 - 2 * Math.PI;
  animal.hunger = 0.8;
  expect(feedInPlace(world, -0.1, 0.1, 'granules-coulants', 1)).toBe(1);
  return world;
}

/** Pas de simulation jusqu'à la disparition de la pastille. */
function stepsToMeal(): number {
  const world = perchWorld();
  let steps = 0;
  while (world.food.length > 0 && steps < 70 * 60) {
    advanceInPlace(world, 1);
    steps++;
  }
  expect(world.entities[0].suctionAt).toBeDefined();
  return steps;
}

test('axolotl perché au-dessus d’une pastille près du bois : il descend la manger', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const meal = stepsToMeal();
  const text = serializeWorld(perchWorld(), { speed: 1, clock: createDayClock(12, 1200, true) });

  await page.goto('/?seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'perchoir.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  const host = page.locator(hostEl);
  await expect(host).toHaveAttribute('data-aqfish-environment', 'eaufroide');
  await expect(host).toHaveAttribute('data-aqfish-food', '1');
  const start = Number(await host.getAttribute('data-aqfish-tick'));
  await fermerReglages(page);

  await expect(host).toHaveAttribute('data-aqfish-food', '0', { timeout: 120_000 });
  // Mangée, et non pourrie : la pastille part au moment du repas, bien avant sa fin de vie.
  const eaten = Number(await host.getAttribute('data-aqfish-tick')) - start;
  expect(eaten).toBeLessThan(meal + 10 * 60);
  expect(errors).toEqual([]);
});
