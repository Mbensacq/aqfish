import { DIG_DIVE_PITCH, DIG_PITCH } from '../sim/floor-dig';
import { boundsFor, createWorld } from '../sim/world';
import type { Fish } from '../sim/swimmer';
import { FishOrientation, interpolateFishPose, type FishPose } from './fish-pose';

/** Bascule demandée par l'issue #1396 : 25 degrés au moins. */
const TIPPED = (-25 * Math.PI) / 180;

/** Inclinaison affichée d'un koï d'inclinaison simulée `pitch`, au temps `time`. */
function shownPitch(pitch: number, time: number, motion: number): number {
  const spawned = createWorld(1, [{ species: 'koi', count: 1 }], [], [], 'bassin').entities[0];
  const y = boundsFor('koi', 'bassin').hard.minY;
  const koi: Fish = { ...spawned, y, py: y, pitch, ppitch: pitch };
  const pose: FishPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, phase: 0 };
  interpolateFishPose(koi, 1, pose);
  const frame = { time, landedFood: true, motion };
  return new FishOrientation().orient(koi, pose, 1, frame).z;
}

describe('koï tête en bas au fond (#1396)', () => {
  it('reste basculé d’au moins 25 degrés pendant tout le hochement', () => {
    const shown = new Set<number>();
    for (let t = 0; t < 2; t += 0.05) {
      const pitch = shownPitch(-DIG_PITCH, t, 1);
      expect(pitch).toBeLessThan(TIPPED);
      shown.add(pitch);
    }
    expect(shown.size).toBeGreaterThan(5);
  });

  it('mouvements réduits : la posture reste, sans hochement ; aucun hochement hors bascule', () => {
    for (let t = 0; t < 1; t += 0.1) {
      expect(shownPitch(-DIG_PITCH, t, 0)).toBeCloseTo(-DIG_PITCH, 12);
      expect(shownPitch(-DIG_DIVE_PITCH, t, 1)).toBe(-DIG_DIVE_PITCH);
    }
  });
});
