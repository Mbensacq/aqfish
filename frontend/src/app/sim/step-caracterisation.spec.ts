import { createFeeder } from './auto-feeder';
import { DEFAULT_DAY_CLOCK } from './daylight';
import { broodWorldInPlace } from './fry-sample';
import {
  advance,
  cloneWorld,
  createDefaultWorld,
  createWorld,
  dropsyWorldInPlace,
  feedInPlace,
  fungusWorldInPlace,
  infectWorldInPlace,
  killWorldAnimalInPlace,
  layEggsWorldInPlace,
  rotWorldFinsInPlace,
  setWorldCurrentInPlace,
  setWorldFeederInPlace,
  setWorldLightingInPlace,
  setWorldMortalityInPlace,
  starveWorldInPlace,
  step,
  velvetWorldInPlace,
} from './world';
import type { MutableWorld, World } from './world-types';

/**
 * Caractérisation du pas de simulation (`stepInPlace`, `sim/world.ts`), lot 2 du chantier
 * #686 : chaque scénario fait passer le pas par des branches que les empreintes de
 * `non-regression.spec.ts` (bacs par défaut) n'atteignent pas : mode décor, distributeur,
 * courant, espèces incompatibles, alevins, œufs, maladies, mortalité et corps, algues, pas
 * libre. Les empreintes ont été relevées **avant** le découpage du pas en étapes : elles ne
 * doivent changer que pour un changement de comportement voulu, expliqué dans la PR.
 */

/** Durée maximale d'un scénario (rendu logiciel des machines de CI). */
const TIMEOUT_MS = 60_000;

/** Graine des scénarios, celle des captures. */
const SEED = 42;

/** Instants relevés, en pas de simulation : 1 s, 10 s, 1 min 10 s (une heure du jour = 50 s). */
const CHECKPOINTS = [60, 600, 4_200] as const;

/** Préparation d'un scénario : modifie le monde de départ. */
type Setup = (world: MutableWorld) => void;

/** Scénarios : bac de départ et préparation. */
const SCENARIOS: Record<string, () => World> = {
  'decor+distributeur': () =>
    prepared(createDefaultWorld(SEED, 'tropical'), (world) => {
      (world as { careMode?: string }).careMode = 'decor';
      setWorldFeederInPlace(world, [13]);
      feedInPlace(world, 0, 0);
    }),
  distributeur: () =>
    prepared(createDefaultWorld(SEED, 'recif'), (world) => {
      setWorldFeederInPlace(world, [13]);
    }),
  'courant+nourri': () =>
    prepared(createDefaultWorld(SEED, 'eaufroide'), (world) => {
      setWorldCurrentInPlace(world, 'fort');
      feedInPlace(world, 0.1, 0);
    }),
  rivaux: () =>
    createWorld(SEED, [
      { species: 'koi', count: 4 },
      { species: 'neon', count: 10 },
    ]),
  alevins: () => prepared(createDefaultWorld(SEED, 'tropical'), broodWorldInPlace),
  oeufs: () =>
    prepared(createDefaultWorld(SEED, 'tropical'), (world) => {
      layEggsWorldInPlace(world);
    }),
  'oeufs+recif': () =>
    prepared(createDefaultWorld(SEED, 'recif'), (world) => {
      layEggsWorldInPlace(world);
    }),
  maladies: () =>
    prepared(createDefaultWorld(SEED, 'tropical'), (world) => {
      infectWorldInPlace(world);
      velvetWorldInPlace(world);
      fungusWorldInPlace(world);
      rotWorldFinsInPlace(world);
      dropsyWorldInPlace(world);
    }),
  'mortalite+corps': () =>
    prepared(createDefaultWorld(SEED, 'tropical'), (world) => {
      setWorldMortalityInPlace(world, true);
      starveWorldInPlace(world);
      dropsyWorldInPlace(world, 1);
      killWorldAnimalInPlace(world, world.entities[0].id);
    }),
  algues: () =>
    prepared(createDefaultWorld(SEED, 'tropical'), (world) => {
      setWorldLightingInPlace(world, 14);
      for (let i = 0; i < 8; i++) {
        feedInPlace(world, 0, 0);
      }
    }),
};

/**
 * Empreintes attendues, relevées avant le découpage de `stepInPlace` : une valeur par instant
 * de `CHECKPOINTS`, puis celle d'un pas libre (`step(world, 0.05)`) depuis le dernier instant.
 */
const EXPECTED: Record<string, readonly string[]> = {
  'decor+distributeur': [
    'a9edc366abe515de',
    '6a2d7b2fdf5c4163',
    '93113c98007d6596',
    '7c2a5eec50671948',
  ],
  // Anticipation du repas (#906) : chromis et grammas attendent la ration de 13 h sous le
  // distributeur, dès le départ (50 s avant, dans la fenêtre de 2 minutes).
  distributeur: ['6123920752708cdd', '1b01fc9cb35640d0', 'b9c44cf1b8d9409b', '9d81546bc0e8299f'],
  // Courant (eau froide) : charge des axolotls recalée (#972, ADR 0202).
  'courant+nourri': [
    'f246da38dee563aa',
    '87cc1939341835cd',
    '5658aa96312d8e80',
    'f45a85e86c773aca',
  ],
  // Rivaux (quatre koïs) : charge des koïs recalée (#974, ADR 0201).
  rivaux: ['fce53bd35c061a19', 'db4d8085b0605435', 'cbed20887cbb2a18', 'd76502461ef7eb2c'],
  // Alevins : naissance `bornAt` posée à la mise bas (#857, ADR 0187).
  alevins: ['45cbe1c49590c11e', '9c28cfbaab4fc360', '734c5ed6729a8f2c', '9d6a82223e95af46'],
  oeufs: ['189ed294bef501c0', '421c9f6636a9a60a', '3a1d8090ebedb5de', '4d00ff70650f3c0c'],
  'oeufs+recif': ['78a65971c655f7e3', '5981a8c45050e9ea', '045139668f08355a', '1dbe5dfaee4fd14e'],
  maladies: ['9f5c86618fb8bfab', '1e59e6c5b4c8dbdf', '5e620f6d64f92d3f', '4df35ae0fa42126a'],
  'mortalite+corps': [
    'a963880dff6d10d1',
    'e12acbdefcef7418',
    '3db5f7da8527666e',
    '4cdebbe9e02c0563',
  ],
  algues: ['ab6d5e82bd52ef3e', '41004224fa4cc19a', '70c4ccc156056161', '3691458370c9d7d9'],
};

/** Monde de départ modifié par `setup`. */
function prepared(start: World, setup: Setup): World {
  const world = cloneWorld(start);
  setup(world);
  return world;
}

/** Hachage FNV-1a 32 bits doublé (deux bases), en hexadécimal. */
function hash(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995);
  }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

function run(make: () => World): string[] {
  let world = make();
  const prints: string[] = [];
  for (const tick of CHECKPOINTS) {
    world = advance(world, tick - world.tick, DEFAULT_DAY_CLOCK);
    prints.push(hash(JSON.stringify(world)));
  }
  prints.push(hash(JSON.stringify(step(world, 0.05, DEFAULT_DAY_CLOCK))));
  return prints;
}

describe('caractérisation du pas de simulation : branches hors bacs par défaut', () => {
  it('hachage : stable, sensible à un caractère', () => {
    expect(hash('aqfish')).toBe(hash('aqfish'));
    expect(hash('aqfish')).not.toBe(hash('aqfisH'));
    expect(hash('')).toMatch(/^[0-9a-f]{16}$/);
  });

  it('chaque scénario a ses empreintes enregistrées', () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(Object.keys(SCENARIOS).sort());
  });

  it(
    'les scénarios atteignent bien leurs branches du pas',
    () => {
      const at = (name: string): World =>
        advance(SCENARIOS[name](), CHECKPOINTS[2], DEFAULT_DAY_CLOCK);
      expect(at('distributeur').feeder!.stock).toBeLessThan(createFeeder().stock);
      expect(at('decor+distributeur').feeder!.stock).toBe(createFeeder().stock);
      expect(at('alevins').entities.some((fish) => fish.growth !== undefined)).toBe(true);
      expect(at('oeufs').eggs?.length ?? 0).toBeGreaterThan(0);
      expect(at('mortalite+corps').dead?.length ?? 0).toBeGreaterThan(0);
      expect(at('courant+nourri').current).toBe('fort');
    },
    TIMEOUT_MS,
  );

  for (const [name, make] of Object.entries(SCENARIOS)) {
    it(
      `${name} : empreintes enregistrées (toute différence est une régression)`,
      () => {
        const actual = run(make);
        expect(
          actual,
          `Empreintes de « ${name} » changées. Si le changement de comportement est voulu, ` +
            `remplacer sa ligne de EXPECTED par : ${JSON.stringify(actual)}`,
        ).toEqual(EXPECTED[name]);
      },
      TIMEOUT_MS,
    );
  }
});
