// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { behaviorTarget, type BehaviorContext } from './behaviors';
import { environmentWater } from './environment';
import type { Vec3 } from './flocking';
import { sphereObstacle } from './obstacles';
import { roomBlocks, ROOM_LIMITS } from './room';
import { SPECIES, type SpeciesId } from './species';
import { swimBounds, type Fish, type SwimBounds } from './swimmer';
import { TANK_LIMITS, type TankDimensions } from './tank';

/**
 * Caractérisation de `behaviorTarget` (`sim/behaviors.ts`) et de `roomBlocks` (`sim/room.ts`),
 * suite du chantier #686 (#1034) : les empreintes ont été relevées **avant** le découpage de
 * ces deux fonctions en étapes. Elles couvrent chaque branche (fouille avec et sans granulé
 * posé, broutage dans un bac rectangulaire et un bassin en haricot, territoire : retour au
 * centre, charge, intrus trop proche, aucun intrus, bac encombré ; pièce masquée ou non, sur
 * toute la plage des dimensions du bac et de la hauteur du meuble). Elles ne doivent changer que
 * pour un changement de comportement voulu, expliqué dans la PR.
 */

/** Hachage cyrb53 incrémental (53 bits), comme `non-regression.spec.ts`. */
class Hash {
  private h1 = 0xdeadbeef;
  private h2 = 0x41c6ce57;

  add(text: string): void {
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      this.h1 = Math.imul(this.h1 ^ c, 2654435761);
      this.h2 = Math.imul(this.h2 ^ c, 1597334677);
    }
  }

  digest(): string {
    let h1 = this.h1;
    let h2 = this.h2;
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
  }
}

function fish(species: SpeciesId, id: number, x: number, y: number, z: number, yaw = 0): Fish {
  return {
    id,
    kind: 'fish',
    species,
    x,
    y,
    z,
    yaw,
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
    py: y,
    pz: z,
    pyaw: yaw,
    ppitch: 0,
    pphase: 0,
  };
}

const BEHAVING: readonly SpeciesId[] = [
  'corydora',
  'ancistrus',
  'otocinclus',
  'gourami',
  'gramma',
  'neon',
];
const SEEDS = [0, 1, 42, 4294967295];
const TIMES = [-1, 0, 0.5, 3, 7.25, 13, 21, 38, 61, 120.5, 999];

/** Points d'une grille 5 × 3 × 5 couvrant le volume de nage dur (bords compris). */
function grid(b: SwimBounds): Vec3[] {
  const { hard } = b;
  const points: Vec3[] = [];
  for (let i = 0; i <= 4; i++) {
    for (let j = 0; j <= 2; j++) {
      for (let k = 0; k <= 4; k++) {
        points.push({
          x: hard.minX + ((hard.maxX - hard.minX) * i) / 4,
          y: hard.minY + ((hard.maxY - hard.minY) * j) / 2,
          z: hard.minZ + ((hard.maxZ - hard.minZ) * k) / 4,
        });
      }
    }
  }
  return points;
}

/** Contextes : sans voisins, avec intrus et congénère, bac encombré d'obstacles. */
function contexts(seed: number, time: number, b: SwimBounds): BehaviorContext[] {
  const { hard } = b;
  const cx = (hard.minX + hard.maxX) / 2;
  const cy = (hard.minY + hard.maxY) / 2;
  const cz = (hard.minZ + hard.maxZ) / 2;
  const neighbours = [
    fish('neon', 900, cx, cy, cz),
    fish('neon', 901, cx + 0.05, cy, cz - 0.03),
    fish('gourami', 902, cx - 0.04, cy + 0.02, cz),
    fish('corydora', 903, hard.minX, hard.minY, hard.maxZ),
  ];
  const crowded = [sphereObstacle(1, cx, cy, cz, 5)];
  const rock = [sphereObstacle(2, cx + 0.1, hard.minY, cz, 0.06)];
  return [
    { seed, time, landedFood: false, fishes: [], obstacles: [] },
    { seed, time, landedFood: true, fishes: neighbours, obstacles: rock },
    { seed, time, landedFood: true, fishes: neighbours, obstacles: crowded },
  ];
}

function behaviorFingerprint(shape: 'rectangle' | 'haricot'): string {
  const hash = new Hash();
  const out: Vec3 = { x: 0, y: 0, z: 0 };
  for (const species of BEHAVING) {
    const def = SPECIES[species];
    const b = swimBounds(def, environmentWater('tropical'), shape);
    for (const seed of SEEDS) {
      for (const time of TIMES) {
        for (const ctx of contexts(seed, time, b)) {
          grid(b).forEach((p, index) => {
            const f = fish(species, index % 7, p.x, p.y, p.z, index * 0.7);
            const target = behaviorTarget(f, def.bodyLength, def.wallMargin, b, ctx, out);
            hash.add(target === null ? 'n;' : `${target.x},${target.y},${target.z};`);
          });
        }
      }
    }
  }
  return hash.digest();
}

function steps(range: { min: number; max: number }, count: number): number[] {
  return Array.from(
    { length: count },
    (_, i) => range.min + ((range.max - range.min) * i) / (count - 1),
  );
}

function roomFingerprint(): string {
  const hash = new Hash();
  for (const width of steps(TANK_LIMITS.width, 5)) {
    for (const height of steps(TANK_LIMITS.height, 3)) {
      for (const depth of steps(TANK_LIMITS.depth, 4)) {
        for (const cabinetHeight of [...steps(ROOM_LIMITS.cabinetHeight, 3), 5]) {
          for (const shown of [false, true]) {
            const dims: TankDimensions = { width, height, depth };
            hash.add(JSON.stringify(roomBlocks(dims, { shown, cabinetHeight })));
          }
        }
      }
    }
  }
  return hash.digest();
}

describe('caractérisation de behaviorTarget et roomBlocks (#1034)', () => {
  it('behaviorTarget : bac rectangulaire', () => {
    expect(behaviorFingerprint('rectangle')).toBe('0dc52447b95976');
  });

  it('behaviorTarget : bassin en haricot (aucune cible de broutage)', () => {
    expect(behaviorFingerprint('haricot')).toBe('1e5ebf813e24ba');
  });

  it('roomBlocks : plage des dimensions du bac et du meuble', () => {
    expect(roomFingerprint()).toBe('0263459082ca42');
  });
});
