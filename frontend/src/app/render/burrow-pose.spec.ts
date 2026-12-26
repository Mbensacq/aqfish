import { noteBurrowHold } from '../sim/burrow-holds';
import { BURROW_REACH, WATCH_HEAD_OUT, WATCH_PITCH } from '../sim/burrow-watch';
import { SPECIES } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { boundsFor } from '../sim/world-place-tables';
import { applyBurrowPose, TAIL_CLEARANCE } from './burrow-pose';
import type { FishPose } from './fish-pose';

const GOBIE = SPECIES.gobie;
const BOUNDS = boundsFor('gobie', { environment: 'recif' });
const HALF = GOBIE.bodyLength / 2;
/** Entrée du terrier, au ras des bornes de nage. */
const HOME = { x: 0.2, y: BOUNDS.hard.minY, z: -0.1 };

/** Gobie en (x, z) ; `held` : la simulation le dit au terrier `HOME`. */
function fish(x: number, z: number, held = true): Fish {
  const y = BOUNDS.hard.minY;
  const animal: Fish = {
    id: 3,
    kind: 'fish',
    species: 'gobie',
    x,
    y,
    z,
    yaw: 0,
    pitch: 0,
    speed: GOBIE.minSpeed,
    turn: 0,
    pitchTarget: 0,
    phase: 0,
    ascent: 0,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: x,
    py: y,
    pz: z,
    pyaw: 0,
    ppitch: 0,
    pphase: 0,
  };
  noteBurrowHold(animal, held ? { ...HOME, look: false, lookX: 0, lookZ: 0 } : null);
  return animal;
}

function poseOf(f: Fish): FishPose {
  return { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch, phase: 0 };
}

describe('posture du guet au terrier (#1380)', () => {
  it('à l’entrée : dressé, corps sous le sable, tête dehors', () => {
    const f = fish(HOME.x, HOME.z);
    const pose = poseOf(f);
    expect(applyBurrowPose(f, pose, HALF)).toBe(1);
    const sandY = BOUNDS.hard.minY - GOBIE.wallMargin;
    expect(pose.pitch).toBeGreaterThan(0.5);
    expect(pose.pitch).toBeLessThanOrEqual(WATCH_PITCH);
    const snout = pose.y + HALF * Math.sin(pose.pitch);
    const tail = pose.y - HALF * Math.sin(pose.pitch);
    expect(snout - sandY).toBeCloseTo(2 * HALF * WATCH_HEAD_OUT, 12);
    expect(tail).toBeLessThan(sandY);
    // La queue reste dans l'épaisseur du sable (fond du bac à 0) : rien ne dépasse dessous.
    expect(tail).toBeCloseTo(TAIL_CLEARANCE, 12);
  });

  it('à mi-chemin de l’entrée : posture à moitié', () => {
    const f = fish(HOME.x + BURROW_REACH / 2, HOME.z);
    const pose = poseOf(f);
    const atHome = fish(HOME.x, HOME.z);
    const full = poseOf(atHome);
    applyBurrowPose(atHome, full, HALF);
    expect(applyBurrowPose(f, pose, HALF)).toBeCloseTo(0.5, 12);
    expect(pose.pitch).toBeCloseTo(full.pitch / 2, 12);
  });

  it('petit poisson : dressé de `WATCH_PITCH`', () => {
    const f = fish(HOME.x, HOME.z);
    const pose = poseOf(f);
    applyBurrowPose(f, pose, 0.02);
    expect(pose.pitch).toBe(WATCH_PITCH);
  });

  it('pose inchangée : trop loin de l’entrée', () => {
    const f = fish(HOME.x + BURROW_REACH, HOME.z);
    const pose = poseOf(f);
    expect(applyBurrowPose(f, pose, HALF)).toBe(0);
    expect(pose).toEqual(poseOf(f));
  });

  it('sans guet connu de la simulation : pose inchangée, même immobile à l’entrée', () => {
    // Vitesse minimale et virage nul ne suffisent plus à reconnaître le guet (#1389).
    const f = fish(HOME.x, HOME.z, false);
    const pose = poseOf(f);
    expect(applyBurrowPose(f, pose, HALF)).toBe(0);
    expect(pose).toEqual(poseOf(f));
  });
});
