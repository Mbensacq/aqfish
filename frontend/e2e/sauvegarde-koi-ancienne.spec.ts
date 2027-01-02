import { expect, test } from '@playwright/test';

import { createDayClock } from '../src/app/sim/daylight';
import { environmentWater } from '../src/app/sim/environment';
import { serializeWorld } from '../src/app/sim/save';
import { createDefaultWorld } from '../src/app/sim/world';
import { ouvrirReglages } from './outils-panneau';

/**
 * Sauvegarde d'un bassin d'avant le koï de 17 cm (#99, ADR 0233) : un koï enregistré à 7 cm
 * d'une paroi (l'ancienne marge) s'importe ; plus près du bord, le fichier reste refusé.
 */

/** Bassin dont le premier koï est à `margin` mètres de la paroi +X. */
function savedAt(margin: number): string {
  const world = createDefaultWorld(3, 'bassin');
  const x = environmentWater('bassin').maxX - margin;
  const [koi, ...others] = world.entities;
  return serializeWorld(
    { ...world, entities: [{ ...koi, x, px: x, z: 0, pz: 0 }, ...others] },
    { speed: 0, clock: createDayClock(12, 1200, true) },
  );
}

test('ancienne sauvegarde de bassin : koï au bord accepté, au-delà de l’ancienne marge refusé', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?seed=42&environnement=bassin');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const host = page.locator('app-aquarium-host');
  await ouvrirReglages(page, 'Sauvegarde et partage');
  const input = page.locator('[data-section="sauvegarde"] input[type="file"]');
  const choose = (text: string) =>
    input.setInputFiles({
      name: 'bassin.json',
      mimeType: 'application/json',
      buffer: Buffer.from(text),
    });

  await choose(savedAt(0.069));
  await expect(page.locator('[data-save-message]')).toContainText(
    'position hors de la zone de nage',
  );
  await expect(host).not.toHaveAttribute('data-aqfish-speed', '0');

  await choose(savedAt(0.07));
  await expect(host).toHaveAttribute('data-aqfish-speed', '0');
  await expect(host).toHaveAttribute('data-aqfish-population', 'koi:3,rouge:0');
  await expect(page.locator('[data-save-message]')).not.toContainText('zone de nage');
  expect(errors).toEqual([]);
});
