import { environmentWater } from './environment';
import { insideShape, shapeOutline } from './pond-shape';
import { parseWorld, serializeWorld } from './save';
import { fitFormerBounds } from './save-former-margins';
import { KOI } from './species';
import { advance, boundsFor, createDefaultWorld } from './world';
import type { World } from './world-types';
import { withPondShape } from './pond-reshape';

const WATER = environmentWater('bassin');

/** Sauvegarde d'un bassin dont le premier koï est à `margin` mètres de la paroi +X. */
function savedAt(margin: number, start: World = createDefaultWorld(3, 'bassin')): string {
  const x = WATER.maxX - margin;
  const [koi, ...others] = start.entities;
  return serializeWorld({ ...start, entities: [{ ...koi, x, px: x, z: 0, pz: 0 }, ...others] });
}

describe('sauvegardes d’avant le koï de 17 cm (#99)', () => {
  it('koï à 7 cm du bord, la marge d’avant : relu, ramené dans ses bornes, et il nage', () => {
    const read = parseWorld(savedAt(0.07));
    expect(read.ok ? '' : read.error).toBe('');
    if (read.ok) {
      const { hard } = boundsFor('koi', 'bassin');
      const koi = read.world.entities[0];
      expect([koi.x, koi.px]).toEqual([hard.maxX, hard.maxX]);
      expect(read.world.entities.slice(1)).toEqual(
        createDefaultWorld(3, 'bassin').entities.slice(1),
      );
      expect(advance(read.world, 60).entities[0].x).toBeLessThanOrEqual(hard.maxX);
    }
  });

  it('plus près du bord que la marge d’avant : toujours refusé', () => {
    expect(parseWorld(savedAt(0.069)).ok).toBe(false);
    expect(parseWorld(savedAt(Number.NaN)).ok).toBe(false);
  });

  it('bassin ovale : ramené aussi dans la forme', () => {
    const oval = withPondShape(createDefaultWorld(3, 'bassin'), 'ovale')!;
    const read = parseWorld(savedAt(0.07, oval));
    expect(read.ok ? '' : read.error).toBe('');
    if (read.ok) {
      const { x, z } = read.world.entities[0];
      expect(insideShape(shapeOutline('ovale', WATER), x, z, KOI.wallMargin - 1e-6)).toBe(true);
    }
  });

  it('koï déjà dans ses bornes, ou autre espèce : même objet', () => {
    const koi = createDefaultWorld(3, 'bassin').entities[0];
    expect(fitFormerBounds(koi, 'bassin')).toBe(koi);
    const neon = { ...createDefaultWorld(3).entities[0], x: 9 };
    expect(fitFormerBounds(neon, 'tropical')).toBe(neon);
  });
});
