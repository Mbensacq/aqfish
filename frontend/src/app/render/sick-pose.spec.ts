import { HEALTH_FLOOR } from '../sim/health-scale';
import { SICK_HEALTH } from '../sim/health-summary';
import { SPECIES, type SpeciesId } from '../sim/species';
import { verticalMargin } from '../sim/swim-margins';
import type { Fish } from '../sim/swimmer';
import { createWorld } from '../sim/world';
import { DEAD_GROUND_ROLL } from './fish-layer';
import { FishOrientation, interpolateFishPose, type FishPose } from './fish-pose';
import {
  SICK_PITCH,
  SICK_POSE_MIN,
  SICK_POSE_ONSET,
  SICK_ROLL,
  sickness,
  sickPitch,
  sickRoll,
} from './sick-pose';

const ALL_SPECIES = Object.keys(SPECIES) as SpeciesId[]; // clés de SPECIES, de type connu

/** Angles affichés d'un animal de l'espèce `species`, à la santé `health`. */
function shown(species: SpeciesId, health: number): { roll: number; yaw: number; pitch: number } {
  const spawned = createWorld(1, [{ species, count: 1 }]).entities[0];
  const fish: Fish = { ...spawned, health };
  const pose: FishPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, phase: 0 };
  interpolateFishPose(fish, 1, pose);
  const { x, y, z } = new FishOrientation().orient(fish, pose, 1, null);
  return { roll: x, yaw: y, pitch: z };
}

describe('sickness (#218)', () => {
  it('exactement 0 en bonne santé, jusqu’à la marge au-dessus du seuil', () => {
    expect(sickness(1)).toBe(0);
    expect(sickness(SICK_HEALTH + SICK_POSE_ONSET)).toBe(0);
  });

  it('SICK_POSE_MIN au seuil « malade » du tableau de bord, 1 au plancher', () => {
    expect(sickness(SICK_HEALTH)).toBeCloseTo(SICK_POSE_MIN, 12);
    expect(sickness(HEALTH_FLOOR)).toBeCloseTo(1, 12);
  });

  it('santé hors bornes ramenée au plancher ou à 1, non finie lue comme pleine', () => {
    expect(sickness(-3)).toBeCloseTo(1, 12);
    expect(sickness(4)).toBe(0);
    expect(sickness(Number.NaN)).toBe(0);
    expect(sickness(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it('augmente sans saut quand la santé baisse', () => {
    let previous = 0;
    for (let h = 1; h >= HEALTH_FLOOR; h -= 0.001) {
      const share = sickness(h);
      expect(share).toBeGreaterThanOrEqual(previous);
      expect(share - previous).toBeLessThan(0.05);
      previous = share;
    }
  });
});

describe('sickPitch et sickRoll (#218)', () => {
  it('un nageur au plancher pique du nez de SICK_PITCH, quelle que soit sa montée', () => {
    expect(sickPitch(SPECIES.neon, HEALTH_FLOOR, 0)).toBeCloseTo(-SICK_PITCH, 12);
    expect(sickPitch(SPECIES.neon, HEALTH_FLOOR, 0.35)).toBeCloseTo(-SICK_PITCH, 12);
  });

  it('un nageur déjà plus piqué garde son inclinaison', () => {
    expect(sickPitch(SPECIES.koi, HEALTH_FLOOR, -1)).toBe(-1);
  });

  it('marcheurs du fond et amphibiens gardent leur inclinaison', () => {
    for (const id of ['axolotl', 'cerise', 'neritine', 'grenouille', 'triton'] as const) {
      expect(sickPitch(SPECIES[id], HEALTH_FLOOR, 0.2), id).toBe(0.2);
    }
  });

  it('penche d’un flanc ou de l’autre selon l’identifiant, bien moins qu’un mort', () => {
    expect(sickRoll(2, HEALTH_FLOOR)).toBeCloseTo(SICK_ROLL, 12);
    expect(sickRoll(3, HEALTH_FLOOR)).toBeCloseTo(-SICK_ROLL, 12);
    expect(SICK_ROLL).toBeLessThan(DEAD_GROUND_ROLL / 2);
  });
});

describe('animal malade affiché (#218)', () => {
  it('toute espèce penche au seuil « malade », sans changer de cap', () => {
    for (const id of ALL_SPECIES) {
      const well = shown(id, 1);
      const sick = shown(id, SICK_HEALTH);
      expect(well.roll, id).toBe(0);
      expect(Math.abs(sick.roll), id).toBeCloseTo(SICK_ROLL * SICK_POSE_MIN, 12);
      expect(sick.yaw, id).toBe(well.yaw);
    }
  });

  it('à santé pleine, l’inclinaison affichée est celle de la simulation', () => {
    for (const id of ALL_SPECIES) {
      const spawned = createWorld(1, [{ species: id, count: 1 }]).entities[0];
      expect(shown(id, 1).pitch, id).toBe(spawned.pitch);
    }
  });

  it('le nez d’un nageur malade ne descend pas sous la marge gardée avec le sable', () => {
    for (const id of ALL_SPECIES) {
      const { bodyLength } = SPECIES[id];
      const drop = (bodyLength / 2) * Math.sin(-sickPitch(SPECIES[id], HEALTH_FLOOR, 0));
      expect(drop, id).toBeLessThanOrEqual(verticalMargin(SPECIES[id]));
    }
  });
});
