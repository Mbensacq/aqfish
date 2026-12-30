import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { DIFFUSER_HEIGHT, DIFFUSER_SIZE } from '../src/app/sim/bubbles';
import { DIFFUSER_APRON, diffuserOf } from '../src/app/sim/diffuser';
import { environmentById } from '../src/app/sim/environment';
import { serializeWorld } from '../src/app/sim/save';
import { SPECIES } from '../src/app/sim/species';
import { SAND_THICKNESS } from '../src/app/sim/tank';
import { cloneWorld, createWorld } from '../src/app/sim/world';
import { ouvrirReglages } from './outils-panneau';
import { selectedTankWorld } from './outils-sauvegarde';

/** Diffuseur enjambé par les animaux qui marchent (#62) : parcours par l'import d'un fichier. */

test('une sauvegarde avec des crevettes dans le diffuseur les montre remontées dessus', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const source = diffuserOf('tropical')!;
  const decor = environmentById('tropical').decor;
  const world = cloneWorld(createWorld(42, [{ species: 'cerise', count: 8 }], [], decor));
  const sand = SAND_THICKNESS + SPECIES.cerise.walker!.clearance;
  for (const shrimp of world.entities) {
    Object.assign(shrimp, { x: source.x, y: sand, z: source.z });
    Object.assign(shrimp, { px: source.x, py: sand, pz: source.z });
  }

  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'diffuseur.json',
    mimeType: 'application/json',
    buffer: Buffer.from(serializeWorld(world), 'utf8'),
  });
  const host = page.locator('app-aquarium-host');
  await expect(host).toHaveAttribute('data-aqfish-population', /cerise:8/);
  // Une demi-seconde simulée suffit à monter les 1,2 cm (12 cm/s au plus).
  const imported = Number(await host.getAttribute('data-aqfish-tick'));
  await expect
    .poll(async () => Number(await host.getAttribute('data-aqfish-tick')))
    .toBeGreaterThan(imported + 30);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporter' }).click(),
  ]);
  const saved = selectedTankWorld<{ fish: { x: number; y: number; z: number }[] }>(
    readFileSync(await download.path(), 'utf8'),
  );

  const half = DIFFUSER_SIZE / 2 + DIFFUSER_APRON;
  const over = saved.fish.filter(
    (f) => Math.abs(f.x - source.x) < half && Math.abs(f.z - source.z) < half,
  );
  expect(over.length).toBeGreaterThan(0);
  for (const shrimp of over) {
    expect(shrimp.y).toBeGreaterThanOrEqual(sand + DIFFUSER_HEIGHT - 1e-6);
  }
  expect(errors).toEqual([]);
});
