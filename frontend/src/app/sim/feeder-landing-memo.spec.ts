import { describe, expect, it } from 'vitest';

import { feederDropPoint } from './auto-feeder';
import { moveDecorItem, removeDecorItem, setDecorInPlace } from './decor-edit';
import { feederFlakePoint, isFreeGround, type FeederGround } from './feeder-landing';
import { createDefaultWorld } from './world';
import { groundFor } from './world-place-tables';
import type { MutableWorld } from './world-types';

/**
 * Hypothèses du mémo de `feederFlakePoint` (#1334, point 1) : le décor d'un monde n'est jamais
 * modifié en place (une édition remplace le tableau) et `groundFor` renvoie le même objet pour
 * un même lieu. Si une édition se met à modifier le tableau en place, ces tests échouent.
 */
describe('mémo du point d’arrivée des paillettes (#1334)', () => {
  /** Monde par défaut, point de départ et indice du rocher qui couvre le point de chute. */
  function setup(): { world: MutableWorld; ground: FeederGround; corner: number } {
    const world = createDefaultWorld(1) as MutableWorld;
    const ground: FeederGround = groundFor(world);
    const start = feederDropPoint(ground.water);
    const corner = world.decor.findIndex(
      (item) => item.kind === 'rock' && !isFreeGround([item], start.x, start.z, ground),
    );
    expect(corner).toBeGreaterThanOrEqual(0);
    return { world, ground, corner };
  }

  it('retirer un élément remplace le tableau : le point suit le décor édité', () => {
    const { world, ground, corner } = setup();
    feederFlakePoint(world.decor, ground);
    const before = world.decor;
    const next = removeDecorItem(world.decor, corner);
    expect(next).not.toBeNull();
    setDecorInPlace(world, next ?? []);
    expect(world.decor).not.toBe(before);
    expect(feederFlakePoint(world.decor, ground)).toEqual(
      feederFlakePoint([...world.decor], ground),
    );
  });

  it('déplacer un rocher sur le point d’arrivée : nouveau tableau, nouveau point', () => {
    const { world, ground, corner } = setup();
    const landed = feederFlakePoint(world.decor, ground);
    const before = world.decor;
    const next = moveDecorItem(world.decor, corner, landed.x, landed.z, world);
    expect(next).not.toBeNull();
    setDecorInPlace(world, next ?? []);
    expect(world.decor).not.toBe(before);
    // Le rocher couvre désormais l'ancien point : le mémo ne doit pas le rendre.
    expect(isFreeGround(world.decor, landed.x, landed.z, ground)).toBe(false);
    const moved = feederFlakePoint(world.decor, ground);
    expect(moved).not.toEqual(landed);
    expect(moved).toEqual(feederFlakePoint([...world.decor], ground));
  });

  it('modifier un tableau en place après un premier appel rend l’ancien point (limite connue)', () => {
    // Caractérisation de la limite que les éditions évitent en remplaçant le tableau.
    const { world, ground, corner } = setup();
    const decor = [...world.decor];
    const landed = feederFlakePoint(decor, ground);
    decor.push({ ...decor[corner], x: landed.x, z: landed.z });
    expect(feederFlakePoint(decor, ground)).toEqual(landed);
    expect(feederFlakePoint([...decor], ground)).not.toEqual(landed);
  });

  it('groundFor renvoie le même objet pour un même lieu', () => {
    const a = createDefaultWorld(1);
    const b = createDefaultWorld(2);
    expect(groundFor(a)).toBe(groundFor(b));
    expect(groundFor(createDefaultWorld(1, 'eaufroide'))).not.toBe(groundFor(a));
  });
});
