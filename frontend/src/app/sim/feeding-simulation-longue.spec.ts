// Simulations longues de `feeding.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import type { Vec3 } from './flocking';
import { expiryAge } from './food';
import { obstacleDistance } from './obstacles';
import { NEON, SPECIES, type SpeciesId } from './species';
import { waterVolume } from './tank';
import { advance, createDefaultWorld, createWorld, feed } from './world';
import type { World } from './world-types';

const WATER = waterVolume();

/** Pas un à un ; renvoie, pour chaque granulé mangé (disparu avant son expiration), son altitude. */
function eatenHeights(world: World, seconds: number): { world: World; heights: number[] } {
  const heights: number[] = [];
  let current = world;
  for (let i = 0; i < Math.round(seconds / SIM_DT); i++) {
    const before = current.food;
    current = advance(current, 1);
    const after = new Set(current.food.map((p) => p.id));
    for (const p of before) {
      if (!after.has(p.id) && p.age + SIM_DT < expiryAge(p)) {
        heights.push(p.y);
      }
    }
  }
  return { world: current, heights };
}

describe('sim/feeding : faim', () => {
  // Délai explicite (#244, docs/PIEGES.md) : ≈ 0,4 s en local, bien plus en CI lente.
  it('déterministe : même graine et mêmes dépôts ⇒ même état ; graine différente ⇒ autre état', () => {
    const run = (seed: number) =>
      advance(feed(feed(createDefaultWorld(seed), 0, 0), 0.2, 0.1), 600);
    expect(run(42)).toEqual(run(42));
    expect(run(7).entities.map((f) => f.hunger)).not.toEqual(run(42).entities.map((f) => f.hunger));
  }, 15_000);
});

describe('sim/feeding : attraction dans le monde', () => {
  // Une graine par test : ~1,1 s chacune en local, ~5 s sur un runner chargé (la boucle
  // à trois graines a dépassé 15 s sur `main`, #1043) ; délai explicite nettement supérieur.
  it.each([42, 7, 123])(
    'monde par défaut nourri, graine %i : aucun poisson n’entre dans un rocher ou une plante',
    (seed) => {
      const n: Vec3 = { x: 0, y: 0, z: 0 };
      let world: World = createDefaultWorld(seed);
      let minRatio = Infinity;
      // 30 s, un double dépôt toutes les 5 s, près des rochers.
      for (let i = 0; i < 1800; i++) {
        if (i % 300 === 0) {
          world = feed(feed(world, -0.36 + (i / 300) * 0.15, -0.09), 0.3, 0.03);
        }
        world = advance(world, 1);
        for (const f of world.entities) {
          for (const o of world.obstacles) {
            const ratio = obstacleDistance(o, f.x, f.y, f.z, n) / SPECIES[f.species].wallMargin;
            minRatio = Math.min(minRatio, ratio);
          }
        }
      }
      // Sans nourriture, le minimum relevé est de 0,64 marge (graine 123) ; nourris et
      // pressés, les poissons frôlent davantage les obstacles : 0,38 marge au pire mesuré
      // (graine 7). Seuil : 0,3 marge, le centre restant hors de l'obstacle.
      expect(minRatio).toBeGreaterThan(0.3);
    },
    30_000,
  );
});

describe('sim/feeding : banc et espèces', () => {
  function neonSpread(world: World): { rms: number; meanNearest: number } {
    const fishes = world.entities.filter((f) => f.species === 'neon');
    const cx = fishes.reduce((s, f) => s + f.x, 0) / fishes.length;
    const cy = fishes.reduce((s, f) => s + f.y, 0) / fishes.length;
    const cz = fishes.reduce((s, f) => s + f.z, 0) / fishes.length;
    let squares = 0;
    let nearestSum = 0;
    for (const a of fishes) {
      squares += (a.x - cx) ** 2 + (a.y - cy) ** 2 + (a.z - cz) ** 2;
      let nearest = Infinity;
      for (const b of fishes) {
        if (a !== b) {
          nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
        }
      }
      nearestSum += nearest;
    }
    return { rms: Math.sqrt(squares / fishes.length), meanNearest: nearestSum / fishes.length };
  }

  it.each([42, 7, 123])(
    'graine %s : les néons convergent vers la nourriture sans s’effondrer en un point',
    (seed) => {
      let world: World = feed(createDefaultWorld(seed), 0, 0);
      let minRms = Infinity;
      let minNearest = Infinity;
      for (let i = 0; i < Math.round(10 / SIM_DT); i++) {
        world = advance(world, 1);
        const { rms, meanNearest } = neonSpread(world);
        minRms = Math.min(minRms, rms);
        minNearest = Math.min(minNearest, meanNearest);
      }
      // Tout est mangé (convergence)…
      expect(world.food).toHaveLength(0);
      // …sans effondrement : écart quadratique moyen au centre du banc ≥ 4 cm (mesuré : 6,3 à
      // 12 cm sur ces graines ; 12 néons à `minDistance` = 2 cm les uns des autres tiendraient
      // dans une sphère de ~3 cm), distance moyenne au plus proche voisin ≥ 1,25 ×
      // `minDistance` (mesuré : 3,3 à 4,8 cm, contre 4,1 à 5,1 cm sans nourriture).
      expect(minRms).toBeGreaterThan(0.04);
      expect(minNearest).toBeGreaterThan(1.25 * NEON.schooling!.minDistance);
    },
    15_000,
  );

  it('néons et guppys mangent en surface et en pleine eau, corydoras au fond seulement', () => {
    const heights: Record<SpeciesId, number[]> = {
      neon: [],
      guppy: [],
      corydora: [],
      koi: [],
      axolotl: [],
      grenouille: [],
      triton: [],
      clown: [],
      chirurgien: [],
      rasbora: [],
      tetra: [],
      kuhli: [],
      gourami: [],
      platy: [],
      danio: [],
      ancistrus: [],
      otocinclus: [],
      braise: [],
      molly: [],
      miel: [],
      chromis: [],
      gobie: [],
      gramma: [],
      crevette: [],
      blennie: [],
      xipho: [],
      cerise: [],
      neritine: [],
      rouge: [],
      nuage: [],
    };
    for (const species of ['neon', 'guppy', 'corydora'] as const) {
      for (const seed of [42, 7, 123]) {
        let world = advance(createWorld(seed, [{ species, count: 6 }]), 50);
        world = feed(feed(world, -0.2, 0), 0.2, 0.05);
        heights[species].push(...eatenHeights(world, 50).heights);
      }
    }
    const height = (y: number) => (y - WATER.minY) / (WATER.maxY - WATER.minY);
    for (const species of ['neon', 'guppy', 'corydora'] as const) {
      expect(heights[species].length).toBeGreaterThan(3); // chaque espèce mange
      const band = SPECIES[species].feeding;
      for (const y of heights[species]) {
        expect(height(y)).toBeGreaterThanOrEqual(band.minHeightRatio);
        expect(height(y)).toBeLessThanOrEqual(band.maxHeightRatio);
      }
    }
    // Différence mesurée : le plus bas repas d'un néon ou d'un guppy est au-dessus du plus
    // haut repas d'un corydora.
    const midwater = Math.min(...heights.neon, ...heights.guppy);
    expect(midwater).toBeGreaterThan(Math.max(...heights.corydora));
    expect(height(Math.max(...heights.corydora))).toBeLessThan(0.1);
  }, 30_000);
});
