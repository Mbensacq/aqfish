import type { InstancedMesh, MeshBasicMaterial } from 'three';
import { Matrix4, Vector3 } from 'three';

import { boutRemaining, SPECIES_BEHAVIORS, type BehaviorParams } from '../sim/behaviors';
import { DIG_PITCH } from '../sim/floor-dig';
import { SAND_PUFF_PERIOD, SAND_PUFF_SECONDS } from '../sim/sand-puffs';
import { SPECIES, type SpeciesId } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { waterVolume } from '../sim/tank';
import {
  SAND_GRAIN_SIZE,
  SAND_PUFF_CAPACITY,
  SAND_PUFF_GRAINS,
  SAND_PUFF_BIG_GRAINS,
  SAND_PUFF_HEIGHT,
  SAND_PUFF_SPREAD,
  sandGrainOffset,
  sandGrainSize,
  SandPuffLayer,
} from './sand-puff-layer';

const WATER = waterVolume({ width: 0.6, height: 0.36, depth: 0.3 });
const FOUILLE = SPECIES_BEHAVIORS.corydora as BehaviorParams;
const TONE = '#c8a878';

function fish(species: SpeciesId, id: number, x = 0, z = 0): Fish {
  return {
    id,
    kind: 'fish',
    species,
    x,
    y: WATER.minY + 0.02,
    z,
    yaw: 0,
    pitch: 0,
    speed: SPECIES[species].cruiseSpeed,
    turn: 0,
    pitchTarget: 0,
    phase: 0,
    ascent: 0,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: x,
    py: WATER.minY + 0.02,
    pz: z,
    pyaw: 0,
    ppitch: 0,
    pphase: 0,
  };
}

/** Instant où le corydora `id` fouille depuis 2 s et a un nuage d'âge proche de la moitié. */
function puffTime(id: number): number {
  for (let t = 2; t < 20 * FOUILLE.period; t += 0.01) {
    const shifted = t + (id % 7) * 0.23;
    const age = shifted - Math.floor(shifted / SAND_PUFF_PERIOD) * SAND_PUFF_PERIOD;
    if (
      Math.abs(age - SAND_PUFF_SECONDS / 2) < 0.006 &&
      boutRemaining(FOUILLE, 42, id, t - 2) > 0 &&
      boutRemaining(FOUILLE, 42, id, t) > 0
    ) {
      return t;
    }
  }
  throw new Error('aucun nuage');
}

function mesh(layer: SandPuffLayer): InstancedMesh {
  return layer.object.children[0] as InstancedMesh;
}

describe('sandGrainOffset : grain d’un nuage de sable (#1364)', () => {
  it('au sol à la naissance, levé au milieu de sa vie, retombé à la fin', () => {
    const out = { r: 0, h: 0 };
    for (let k = 0; k < SAND_PUFF_GRAINS; k++) {
      expect(sandGrainOffset(k, 0, out).h).toBe(0);
      const mid = sandGrainOffset(k, SAND_PUFF_SECONDS / 2, out).h;
      expect(mid).toBeGreaterThan(0.5 * SAND_PUFF_HEIGHT);
      expect(mid).toBeLessThanOrEqual(SAND_PUFF_HEIGHT);
      expect(sandGrainOffset(k, 0.99 * SAND_PUFF_SECONDS, out).h).toBeLessThan(0.05 * mid);
      expect(sandGrainOffset(k, SAND_PUFF_SECONDS, out)).toEqual({ r: 0, h: 0 });
    }
  });

  it('s’écarte du point visé en montant ; âge non fini : au sol', () => {
    const out = { r: 0, h: 0 };
    const early = sandGrainOffset(2, 0.1, out).r;
    expect(sandGrainOffset(2, 0.6, out).r).toBeGreaterThan(early);
    expect(sandGrainOffset(2, Number.NaN, out)).toEqual({ r: 0, h: 0 });
  });
});

describe('sandGrainSize : grains plus visibles (#1372)', () => {
  it('2 pixels pour les premiers grains, 1 pour les autres', () => {
    expect(SAND_PUFF_BIG_GRAINS).toBeGreaterThan(0);
    expect(SAND_PUFF_BIG_GRAINS).toBeLessThan(SAND_PUFF_GRAINS);
    expect(sandGrainSize(0)).toBe(2 * SAND_GRAIN_SIZE);
    expect(sandGrainSize(SAND_PUFF_BIG_GRAINS - 1)).toBe(2 * SAND_GRAIN_SIZE);
    expect(sandGrainSize(SAND_PUFF_BIG_GRAINS)).toBe(SAND_GRAIN_SIZE);
    expect(sandGrainSize(SAND_PUFF_GRAINS - 1)).toBe(SAND_GRAIN_SIZE);
  });
});

describe('SandPuffLayer : nuages de sable des corydoras (#1364)', () => {
  it('un corydora qui fouille soulève des grains au-dessus du sable, devant son museau', () => {
    const layer = new SandPuffLayer(WATER, TONE);
    const t = puffTime(3);
    layer.update([fish('corydora', 3)], 42, t, true);
    expect(layer.count).toBe(SAND_PUFF_GRAINS);
    const matrix = new Matrix4();
    const position = new Vector3();
    let highest = 0;
    for (let k = 0; k < SAND_PUFF_GRAINS; k++) {
      mesh(layer).getMatrixAt(k, matrix);
      position.setFromMatrixPosition(matrix);
      const bottom = position.y - sandGrainSize(k) / 2;
      expect(bottom).toBeGreaterThanOrEqual(WATER.minY - 1e-9);
      highest = Math.max(highest, bottom - WATER.minY);
      expect(Math.hypot(position.x - 0.04, position.z)).toBeLessThan(SAND_PUFF_SPREAD);
    }
    expect(highest).toBeGreaterThan(SAND_PUFF_HEIGHT / 2);
    layer.dispose();
  });

  it('aucun grain sans sable, sans granulé posé, pour une autre espèce, ou mouvements réduits', () => {
    const t = puffTime(3);
    const noSand = new SandPuffLayer(WATER, null);
    noSand.update([fish('corydora', 3)], 42, t, true);
    expect(noSand.count).toBe(0);
    const layer = new SandPuffLayer(WATER, TONE);
    layer.update([fish('corydora', 3)], 42, t, false);
    expect(layer.count).toBe(0);
    layer.update([fish('neon', 3), fish('ancistrus', 4)], 42, t, true);
    expect(layer.count).toBe(0);
    layer.update([fish('corydora', 3)], 42, t, true);
    expect(layer.count).toBe(SAND_PUFF_GRAINS);
    layer.setEnabled(false);
    expect(layer.count).toBe(0);
    layer.update([fish('corydora', 3)], 42, t, true);
    expect(layer.count).toBe(0);
    noSand.dispose();
    layer.dispose();
  });

  it('koï tête en bas (#1396) : grains devant le museau, au-dessus du fond ; aucun à plat', () => {
    const layer = new SandPuffLayer(WATER, TONE);
    const koi = { ...fish('koi', 0), pitch: -DIG_PITCH };
    layer.update([koi], 42, SAND_PUFF_SECONDS / 2, true);
    expect(layer.count).toBe(SAND_PUFF_GRAINS);
    const matrix = new Matrix4();
    const position = new Vector3();
    let highest = 0;
    let meanX = 0;
    for (let k = 0; k < SAND_PUFF_GRAINS; k++) {
      mesh(layer).getMatrixAt(k, matrix);
      position.setFromMatrixPosition(matrix);
      const bottom = position.y - sandGrainSize(k) / 2;
      expect(bottom).toBeGreaterThanOrEqual(WATER.minY - 1e-9);
      highest = Math.max(highest, bottom - WATER.minY);
      meanX += position.x / SAND_PUFF_GRAINS;
    }
    expect(highest).toBeGreaterThan(0.02);
    expect(meanX).toBeGreaterThan(0.04);
    layer.update([fish('koi', 0)], 42, SAND_PUFF_SECONDS / 2, true);
    expect(layer.count).toBe(0);
    layer.dispose();
  });

  it('au plus SAND_PUFF_CAPACITY nuages ; grains gardés dans le bac au bord', () => {
    const layer = new SandPuffLayer(WATER, TONE);
    const t = puffTime(3);
    const crowd = Array.from({ length: SAND_PUFF_CAPACITY + 5 }, () =>
      fish('corydora', 3, WATER.maxX, WATER.maxZ),
    );
    layer.update(crowd, 42, t, true);
    expect(layer.count).toBe(SAND_PUFF_CAPACITY * SAND_PUFF_GRAINS);
    const matrix = new Matrix4();
    const position = new Vector3();
    for (let i = 0; i < layer.count; i++) {
      mesh(layer).getMatrixAt(i, matrix);
      position.setFromMatrixPosition(matrix);
      const half = sandGrainSize(i % SAND_PUFF_GRAINS) / 2;
      expect(position.x).toBeLessThanOrEqual(WATER.maxX - half + 1e-6);
      expect(position.z).toBeLessThanOrEqual(WATER.maxZ - half + 1e-6);
    }
    layer.dispose();
  });

  it('couleur plate assombrie la nuit, rendue en pleine lumière', () => {
    const layer = new SandPuffLayer(WATER, TONE);
    const material = mesh(layer).material as MeshBasicMaterial;
    layer.setBrightness(0.5);
    expect(material.color.getHexString()).not.toBe(TONE.slice(1));
    layer.setBrightness(1);
    expect(material.color.getHexString()).toBe(TONE.slice(1));
    layer.dispose();
  });
});
