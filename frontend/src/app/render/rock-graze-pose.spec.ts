import { PECK_PERIOD, ROCK_GRAZE_TILT, ROCK_HOLD_REACH, type RockSpot } from '../sim/rock-graze';
import { noteRockHold } from '../sim/rock-graze-holds';
import { CHIRURGIEN } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { createDefaultWorld } from '../sim/world';
import type { FishPose } from './fish-pose';
import { applyRockGrazePose, PECK_RECOIL } from './rock-graze-pose';

const HALF = CHIRURGIEN.bodyLength / 2;
const SPOT: RockSpot = {
  x: 0,
  y: 0.2,
  z: 0,
  yaw: 0,
  mouth: {
    x: HALF * Math.cos(ROCK_GRAZE_TILT),
    y: 0.2 - HALF * Math.sin(ROCK_GRAZE_TILT),
    z: 0,
  },
};

/** Chirurgien d'identifiant 0 (coup de bec au temps 0), arrêté à `SPOT` ou non. */
function surgeon(held: boolean): Fish {
  const fish = { ...createDefaultWorld(42, 'recif').entities[0], id: 0, species: 'chirurgien' };
  noteRockHold(fish, held ? SPOT : null);
  return fish as Fish;
}

function poseAt(x: number, yaw = 0): FishPose {
  return { x, y: SPOT.y, z: 0, yaw, pitch: -0.35, phase: 0 };
}

/** Bout du museau d'une pose de cap nul. */
function snout(pose: FishPose, half: number) {
  return { x: pose.x + Math.cos(pose.pitch) * half, y: pose.y + Math.sin(pose.pitch) * half };
}

describe('posture du picorage (#1394)', () => {
  it('au point : corps penché, museau sur la roche, pour un adulte comme pour un jeune', () => {
    for (const half of [HALF, HALF / 2]) {
      const pose = poseAt(0);
      expect(applyRockGrazePose(surgeon(true), pose, half, 0, 1)).toBe(1);
      expect(pose.pitch).toBeCloseTo(-ROCK_GRAZE_TILT, 12);
      expect(snout(pose, half).x).toBeCloseTo(SPOT.mouth.x, 12);
      expect(snout(pose, half).y).toBeCloseTo(SPOT.mouth.y, 12);
    }
  });

  it('entre deux coups de bec, le museau recule ; mouvements réduits : il reste posé', () => {
    const moving = poseAt(0);
    applyRockGrazePose(surgeon(true), moving, HALF, PECK_PERIOD / 2, 1);
    const back = snout(moving, HALF);
    expect(Math.hypot(back.x - SPOT.mouth.x, back.y - SPOT.mouth.y)).toBeCloseTo(PECK_RECOIL, 12);
    const still = poseAt(0);
    applyRockGrazePose(surgeon(true), still, HALF, PECK_PERIOD / 2, 0);
    expect(snout(still, HALF).x).toBeCloseTo(SPOT.mouth.x, 12);
  });

  it('à l’approche, posture partielle ; hors de portée ou de dos, pose inchangée', () => {
    const near = poseAt(-ROCK_HOLD_REACH / 2);
    expect(applyRockGrazePose(surgeon(true), near, HALF, 0, 1)).toBeCloseTo(0.5, 12);
    for (const pose of [poseAt(-ROCK_HOLD_REACH), poseAt(0, Math.PI)]) {
      const before = { ...pose };
      expect(applyRockGrazePose(surgeon(true), pose, HALF, 0, 1)).toBe(0);
      expect(pose).toEqual(before);
    }
  });

  it('un poisson qui ne picore pas garde sa pose', () => {
    const pose = poseAt(0);
    expect(applyRockGrazePose(surgeon(false), pose, HALF, 0, 1)).toBe(0);
    expect(pose).toEqual(poseAt(0));
  });
});
