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
 * Depuis #1163, l'éponge du filtre s'encrasse à chaque pas : toutes les branches hors mode décor
 * ont été relevées de nouveau. Depuis #1324, les corydoras montent avaler de l'air jusqu'à la
 * surface : les branches avec corydoras ont été relevées de nouveau.
 */
const EXPECTED: Record<string, readonly string[]> = {
  'decor+distributeur': [
    'a9edc366abe515de',
    '8a919c3fce20ee65',
    '8a50cd3775499387',
    '7b238ec03fae3154',
  ],
  // Anticipation du repas (#906) : chromis et grammas attendent la ration de 13 h sous le
  // distributeur, dès le départ (50 s avant, dans la fenêtre de 2 minutes) ; rations réglées
  // sur le bac et lâchées à 20 cm des vitres (#1296) ; paillettes et attente à mi-chemin du
  // milieu du bac, sur le sol libre (#1308, `sim/feeder-landing.ts`) ; au récif, repas et
  // attente à côté de l'anémone des clowns (#1333, `sim/feeder-meal-point.ts`).
  distributeur: ['1836263414f219fe', 'c6354bef8a0e5013', '97dab6c78a3f1ec1', '2a9d2478f99e6c26'],
  // Courant (eau froide) : charge des axolotls recalée (#972, ADR 0202).
  // Nourri : granulés lâchés contre le décor, qui glissent hors de sa forme de collision (#1344).
  'courant+nourri': [
    'acef194dddf7dc07',
    'c5c1311adf0a54a2',
    '45dbda57a8e75cbb',
    '6a1a1528e0b13336',
  ],
  // Rivaux (quatre koïs) : charge des koïs recalée (#974, ADR 0201).
  rivaux: ['dac86d9eebf9d624', '5a9eb6bd1f040d67', '4595866aab500294', '75bdffd2eb8e87d6'],
  // Alevins : naissance `bornAt` posée à la mise bas (#857, ADR 0187).
  alevins: ['61b7d6ed62baf2f5', '298a275e48394b96', 'f1c70509d224f91b', '04ff5f9b644899c3'],
  oeufs: ['88a2edbbac98fc23', '7d56c99a0e1db49a', 'de0b65741823f834', '32e01873017e546f'],
  'oeufs+recif': ['dfe417c8744531a0', '3d3024e1211bfd83', '17f51787557901bf', 'c211d087413533a3'],
  maladies: ['ade6dfd2bc6a1c90', '9f63c06843a1f2cc', '382e650dae0086a1', 'c5bbd036cec0b204'],
  'mortalite+corps': [
    'e5bb2043cbab9b79',
    'fac54b2a63e851ce',
    'ee0c992ef60e3892',
    '0716a5002a3100f8',
  ],
  // Bac nourri : évitement rapproché vers la nourriture posée au fond, toute proche (#1315).
  algues: ['bff2c393a3a50ff9', 'c6f2f23742d353f1', '35960fecb6541fbe', '431c6f75314b77e9'],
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
