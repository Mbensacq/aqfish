import { burrowHome } from '../sim/behaviors';
import { BURROW_REACH, WATCH_HEAD_OUT, WATCH_PITCH } from '../sim/burrow-watch';
import { SPECIES } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { boundsFor } from '../sim/world-place-tables';
import { applyBurrowPose, TAIL_CLEARANCE, type BurrowPlace } from './burrow-pose';
import type { FishPose } from './fish-pose';

const PLACE: BurrowPlace = { environment: 'recif', obstacles: [] };
const GOBIE = SPECIES.gobie;
const BOUNDS = boundsFor('gobie', PLACE);
const HALF = GOBIE.bodyLength / 2;

function entry(): { x: number; y: number; z: number } {
  const out = { x: 0, y: 0, z: 0 };
  return burrowHome({ id: 3, x: 0, z: 0 }, 7, BOUNDS, [], GOBIE.wallMargin, out) ?? out;
}

function fish(x: number, z: number, held = true, species: Fish['species'] = 'gobie'): Fish {
  const y = BOUNDS.hard.minY;
  return {
    id: 3,
    kind: 'fish',
    species,
    x,
    y,
    z,
    yaw: 0,
    pitch: 0,
    speed: held ? SPECIES[species].minSpeed : SPECIES[species].cruiseSpeed,
    turn: held ? 0 : 0.1,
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
}

function poseOf(f: Fish): FishPose {
  return { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch, phase: 0 };
}

describe('posture du guet au terrier (#1380)', () => {
  const home = entry();

  it('à l’entrée : dressé, corps sous le sable, tête dehors', () => {
    const f = fish(home.x, home.z);
    const pose = poseOf(f);
    expect(applyBurrowPose(f, pose, 7, PLACE, HALF)).toBe(1);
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
    const f = fish(home.x + BURROW_REACH / 2, home.z);
    const pose = poseOf(f);
    const atHome = fish(home.x, home.z);
    const full = poseOf(atHome);
    applyBurrowPose(atHome, full, 7, PLACE, HALF);
    expect(applyBurrowPose(f, pose, 7, PLACE, HALF)).toBeCloseTo(0.5, 12);
    expect(pose.pitch).toBeCloseTo(full.pitch / 2, 12);
  });

  it('petit poisson : dressé de `WATCH_PITCH`', () => {
    const f = fish(home.x, home.z);
    const pose = poseOf(f);
    applyBurrowPose(f, pose, 7, PLACE, 0.02);
    expect(pose.pitch).toBe(WATCH_PITCH);
  });

  it('pose inchangée : en nage, trop loin, sans lieu, ou autre espèce', () => {
    const cases: [Fish, BurrowPlace | undefined][] = [
      [fish(home.x, home.z, false), PLACE],
      [fish(home.x + BURROW_REACH, home.z), PLACE],
      [fish(home.x, home.z), undefined],
      [fish(home.x, home.z, true, 'blennie'), PLACE],
    ];
    for (const [f, place] of cases) {
      const pose = poseOf(f);
      expect(applyBurrowPose(f, pose, 7, place, HALF)).toBe(0);
      expect(pose).toEqual(poseOf(f));
    }
  });

  it('bac sans terrier possible : pose inchangée', () => {
    const wall = [{ id: 0, shape: 'sphere' as const, x: 0, y: 0, z: 0, radius: 5 }];
    const f = fish(home.x, home.z);
    const pose = poseOf(f);
    expect(applyBurrowPose(f, pose, 7, { ...PLACE, obstacles: wall }, HALF)).toBe(0);
  });
});
