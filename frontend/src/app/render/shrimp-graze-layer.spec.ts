import type { InstancedMesh, MeshBasicMaterial } from 'three';
import { Matrix4, Vector3 } from 'three';

import { walkerPhaseAt } from '../sim/axolotl';
import { environmentWater } from '../sim/environment';
import { HEALTH_FLOOR } from '../sim/health-scale';
import { walkerGrazesAt } from '../sim/walker-grazing';
import { grazePose } from '../sim/shrimp-grazing';
import { CERISE, SPECIES, type SpeciesId } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import {
  LEG_DOWN,
  LEG_UP,
  legPlacement,
  SHRIMP_GRAZE_CAPACITY,
  ShrimpGrazeLayer,
} from './shrimp-graze-layer';
import { sickRoll } from './sick-pose';

const WALKER = CERISE.walker!;
const SEED = 42;

function fish(species: SpeciesId, id: number, x = 0, yaw = 0): Fish {
  return {
    id,
    kind: 'fish',
    species,
    x,
    y: 0.02,
    z: 0,
    yaw,
    pitch: 0,
    speed: SPECIES[species].minSpeed,
    turn: 0,
    pitchTarget: 0,
    phase: 0,
    ascent: 0,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: x,
    py: 0.02,
    pz: 0,
    pyaw: yaw,
    ppitch: 0,
    pphase: 0,
  };
}

/** Premier instant (pas de 0,01 s) où l'individu `id` broute, ou hors broutage (`grazing`). */
function instant(id: number, grazing: boolean): number {
  for (let t = 0; t < 200; t += 0.01) {
    if (walkerGrazesAt('cerise', walkerPhaseAt(WALKER, SEED, id, t)) === grazing) {
      return t + 0.05;
    }
  }
  throw new Error('instant introuvable');
}

function mesh(layer: ShrimpGrazeLayer): InstancedMesh {
  return layer.object.children[0] as InstancedMesh;
}

function legCenter(layer: ShrimpGrazeLayer, index: number): Vector3 {
  const m = new Matrix4();
  mesh(layer).getMatrixAt(index, m);
  return new Vector3().setFromMatrixPosition(m);
}

describe('pattes des crevettes cerises qui broutent (#1365)', () => {
  it('vue de face : la patte levée ne chevauche pas la patte posée, écart d’au moins 2 pixels (#1374)', () => {
    // Capture `front` (1280 × 720) : le bac tropical occupe environ 610 pixels de large ; on
    // compte 600 pour rester prudent.
    const water = environmentWater('tropical');
    const pxPerMetre = 600 / (water.maxX - water.minX);
    const upBottom = LEG_UP.y - LEG_UP.height / 2;
    const downTop = LEG_DOWN.y + LEG_DOWN.height / 2;
    expect(upBottom).toBeGreaterThanOrEqual(downTop - 1e-12);
    // Le centre de la patte monte de plus de 2 pixels, son bas de plus de 2 pixels aussi.
    expect((LEG_UP.y - LEG_DOWN.y) * pxPerMetre).toBeGreaterThan(2);
    expect((upBottom - (LEG_DOWN.y - LEG_DOWN.height / 2)) * pxPerMetre).toBeGreaterThan(2);
  });

  it('les deux pattes d’une crevette ont la même pose, symétriques de part et d’autre (#1374)', () => {
    for (const grazing of [0, 1] as const) {
      const id = 1;
      let t = instant(id, true);
      while (grazePose(fish('cerise', id), SEED, t) !== grazing) {
        t += 0.01;
      }
      const layer = new ShrimpGrazeLayer();
      layer.update([fish('cerise', id)], SEED, t);
      const left = legCenter(layer, 0);
      const right = legCenter(layer, 1);
      const at = legPlacement(grazing);
      expect(left.x).toBeCloseTo(at.x, 6);
      expect(right.x).toBeCloseTo(at.x, 6);
      expect(left.y - 0.02).toBeCloseTo(at.y, 6);
      expect(right.y - 0.02).toBeCloseTo(at.y, 6);
      expect(left.z).toBeCloseTo(-right.z, 6);
      layer.dispose();
    }
  });

  it('deux poses distinctes : pattes posées plus bas, pattes à la bouche plus en avant', () => {
    expect(legPlacement(0)).toBe(LEG_DOWN);
    expect(legPlacement(1)).toBe(LEG_UP);
    expect(LEG_UP.x).toBeGreaterThan(LEG_DOWN.x);
    expect(LEG_UP.height).toBeLessThan(LEG_DOWN.height);
    // Patte posée : son bas atteint le sol (`clearance` : demi-hauteur du modèle) ; patte à la
    // bouche : à au moins deux voxels du sol.
    expect(LEG_DOWN.y - LEG_DOWN.height / 2).toBeCloseTo(-WALKER.clearance, 2);
    expect(LEG_UP.y - LEG_UP.height / 2).toBeGreaterThan(-WALKER.clearance + LEG_DOWN.height / 2);
  });

  it('deux pattes par crevette qui broute, devant elle et de part et d’autre', () => {
    const layer = new ShrimpGrazeLayer();
    const t = instant(3, true);
    layer.update([fish('cerise', 3, 0.1, 0)], SEED, t);
    expect(layer.count).toBe(2);
    const left = legCenter(layer, 0);
    const right = legCenter(layer, 1);
    expect(left.x).toBeGreaterThan(0.1);
    expect(right.x).toBeCloseTo(left.x, 9);
    expect(left.z).toBeCloseTo(-right.z, 6);
    expect(left.z).not.toBe(right.z);
    layer.dispose();
  });

  it('suit le cap de la crevette (cap π : pattes vers −X)', () => {
    const layer = new ShrimpGrazeLayer();
    layer.update([fish('cerise', 3, 0.1, Math.PI)], SEED, instant(3, true));
    expect(legCenter(layer, 0).x).toBeLessThan(0.1);
    layer.dispose();
  });

  it('penchent avec le corps d’une crevette malade (#218)', () => {
    const id = 2;
    const layer = new ShrimpGrazeLayer();
    layer.update([{ ...fish('cerise', id), health: HEALTH_FLOOR }], SEED, instant(id, true));
    const across = legCenter(layer, 1).sub(legCenter(layer, 0));
    expect(Math.atan2(-across.y, across.z)).toBeCloseTo(sickRoll(id, HEALTH_FLOOR), 6);
    layer.dispose();
  });

  it('aucune patte hors broutage, pour une autre espèce ou sans temps des gestes', () => {
    const layer = new ShrimpGrazeLayer();
    layer.update([fish('cerise', 3)], SEED, instant(3, false));
    expect(layer.count).toBe(0);
    layer.update([fish('crevette', 3), fish('neritine', 4)], SEED, instant(3, true));
    expect(layer.count).toBe(0);
    layer.update([fish('cerise', 3)], SEED, instant(3, true));
    expect(layer.count).toBe(2);
    layer.update([], SEED, 0);
    expect(layer.count).toBe(0);
    layer.dispose();
  });

  it('la pose change avec le temps : pattes basses, puis à la bouche', () => {
    const layer = new ShrimpGrazeLayer();
    const shrimp = fish('cerise', 3);
    const start = instant(3, true);
    const heights = new Map<number, number>();
    for (let t = start; t < start + 1; t += 0.05) {
      const pose = grazePose(shrimp, SEED, t);
      layer.update([shrimp], SEED, t);
      if (pose !== null) {
        heights.set(pose, legCenter(layer, 0).y);
      }
    }
    expect(heights.size).toBe(2);
    expect(heights.get(0)!).toBeLessThan(heights.get(1)!);
    layer.dispose();
  });

  it('« Réduire les mouvements » coupe les pattes ; capacité bornée', () => {
    const layer = new ShrimpGrazeLayer();
    const t = instant(3, true);
    layer.setEnabled(false);
    layer.update([fish('cerise', 3)], SEED, t);
    expect(layer.count).toBe(0);
    layer.setEnabled(true);
    const crowd = Array.from({ length: SHRIMP_GRAZE_CAPACITY + 5 }, () => fish('cerise', 3));
    layer.update(crowd, SEED, t);
    expect(layer.count).toBe(SHRIMP_GRAZE_CAPACITY * 2);
    layer.dispose();
  });

  it('luminosité de nuit : couleur des pattes multipliée', () => {
    const layer = new ShrimpGrazeLayer();
    const material = mesh(layer).material as MeshBasicMaterial;
    const day = material.color.r;
    layer.setBrightness(0.5);
    expect(material.color.r).toBeCloseTo(day * 0.5, 6);
    layer.setBrightness(Number.NaN);
    expect(material.color.r).toBeCloseTo(day * 0.5, 6);
    layer.dispose();
  });
});
