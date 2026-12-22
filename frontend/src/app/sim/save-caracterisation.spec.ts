import type { DecorItem } from './decor';
import { ENVIRONMENT_IDS, environmentById } from './environment';
import { copyFirstTankPath, createFirstTankPath, firstTankFacts } from './first-tank-path';
import { JOURNAL_VERSION, waterChangeEntry } from './journal';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { createWaterHistory, markWaterChange, savedWaterHistory } from './water-history';
import { migrateSchema1, parseSave, serializeRoom } from './room-save';
import { parseWorld, serializeWorld } from './save';
import { advance, createWorld, feed } from './world';
import { WATER_TEMPERATURES, type MutableWaterState } from './water';
import type { PopulationEntry, World } from './world-types';

/**
 * Caractérisation de la relecture des sauvegardes (`parseWorld`, `parseSave`), lot 5 du
 * chantier #686 : relevée **avant** le passage aux validateurs déclaratifs. Chaque cas part
 * d'une sauvegarde réelle (écrite par l'application, schéma 1 ou 2) et en change un champ, ou
 * en combine plusieurs pour figer l'ordre des contrôles (la première erreur l'emporte, cinq
 * messages au plus). Résultat attendu : le message exact d'un refus, ou l'empreinte du JSON
 * exact du résultat accepté (ordre des clés compris) et de la sauvegarde réécrite.
 */

type Json = Record<string, unknown>;
type Mutation = (data: Json) => void;

/** Empreinte FNV-1a 32 bits d'un texte, en hexadécimal. */
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/**
 * Populations de départ d'avant #811 (ADR 0173) : les sauvegardes caractérisées restent celles
 * qui ont figé les résultats, le changement des populations par défaut ne les touche pas.
 */
const POPULATIONS_BEFORE_811: Partial<
  Record<(typeof ENVIRONMENT_IDS)[number], readonly PopulationEntry[]>
> = {
  bassin: [{ species: 'koi', count: 7 }],
  paludarium: [
    { species: 'grenouille', count: 3 },
    { species: 'triton', count: 2 },
  ],
};

/**
 * Décors par défaut d'avant #847 (ADR 0185) : le paludarium n'avait pas de plantes ; les
 * sauvegardes caractérisées restent celles qui ont figé les résultats.
 */
const DECOR_BEFORE_847: Partial<Record<(typeof ENVIRONMENT_IDS)[number], readonly DecorItem[]>> = {
  paludarium: [],
};

/**
 * Eau du bassin d'avant #858 (ADR 0186) : sans température ambiante saisonnière, à la
 * température fixe de l'environnement (seuls ces deux champs en dépendent dans les 150 premiers
 * pas : les koïs nagent comme avant au-dessus de 10 °C) ; les sauvegardes caractérisées restent
 * celles qui ont figé les résultats.
 */
function waterBefore858(world: World): World {
  if (world.environment !== 'bassin') {
    return world;
  }
  const water: MutableWaterState = { ...world.water, temperature: WATER_TEMPERATURES.bassin };
  delete water.ambient;
  return { ...world, water };
}

/** Sauvegarde réelle (schéma 1) d'un bac avancé et nourri de chaque environnement. */
function realWorld(environment: (typeof ENVIRONMENT_IDS)[number]): ReturnType<typeof advance> {
  const env = environmentById(environment);
  const population = POPULATIONS_BEFORE_811[environment] ?? env.population;
  const decor = DECOR_BEFORE_847[environment] ?? env.decor;
  const world = createWorld(42, population, [], decor, environment);
  return waterBefore858(advance(feed(advance(world, 120), 0.1, 0), 30));
}

const TROPICAL = JSON.parse(serializeWorld(realWorld('tropical'))) as Json;

/** Sauvegarde du schéma 1 : le bac tropical et les mondes des autres environnements. */
const WITH_OTHERS = JSON.parse(
  serializeWorld(
    realWorld('tropical'),
    undefined,
    ENVIRONMENT_IDS.filter((id) => id !== 'tropical').map(realWorld),
  ),
) as Json;

/** Sauvegarde du schéma 2 : la pièce migrée de `WITH_OTHERS`. */
const ROOM: Json = (() => {
  const result = parseSave(JSON.stringify(WITH_OTHERS));
  if (!result.ok) {
    throw new Error(result.error);
  }
  return JSON.parse(serializeRoom(result.room, result.selectedTankId, result.settings)) as Json;
})();

function fishOf(data: Json, key = 'fish'): Json[] {
  return data[key] as Json[];
}

/** Premier poisson d'une espèce qui satisfait `test`, avec son rang. */
function fishWhere(data: Json, test: (species: string) => boolean): number {
  return fishOf(data).findIndex((fish) => test(fish['species'] as string));
}

/** Historique de l'eau valide : un changement d'eau marqué. */
function waterHistoryOf(): unknown {
  const world = realWorld('tropical');
  const history = createWaterHistory();
  markWaterChange(history, world.water, 0);
  return JSON.parse(JSON.stringify(savedWaterHistory(history)));
}

/**
 * Sauvegarde riche : œufs, mortalité, corps, distributeur, calendrier d'entretien, historique
 * de l'eau, journal et parcours (champs facultatifs valides).
 */
const RICH_EXTRAS: Mutation = (data) => {
  data['maintenance'] = maintenanceDone(initialMaintenance(0), 'filter', 12);
  data['waterHistory'] = waterHistoryOf();
  data['journal'] = { version: JOURNAL_VERSION, entries: [waterChangeEntry(3)] };
  data['firstTankPath'] = copyFirstTankPath(
    createFirstTankPath(firstTankFacts(realWorld('tropical'))),
  );
  const fish = fishOf(data)[0] as Json;
  const next = data['nextFishId'] as number;
  data['nextFishId'] = next + 1;
  data['eggs'] = [{ species: 'corydora', ...positionOf(fish), age: 10, surface: 'vitre' }];
  data['mortality'] = true;
  data['dead'] = [{ ...fish, id: next, deadFor: 5 }];
  data['feeder'] = { hours: [9, 18], stock: 10 };
};

/** Position d'un poisson (dans l'eau), pour y poser un œuf. */
function positionOf(fish: Json): { x: unknown; y: unknown; z: unknown } {
  return { x: fish['x'], y: fish['y'], z: fish['z'] };
}

function mutated(base: Json, mutation: Mutation): Json {
  const copy = structuredClone(base);
  mutation(copy);
  return copy;
}

function set(key: string, value: unknown): Mutation {
  return (data) => {
    data[key] = value;
  };
}

function remove(key: string): Mutation {
  return (data) => {
    delete data[key];
  };
}

function setIn(path: readonly (string | number)[], value: unknown): Mutation {
  return (data) => {
    let target = data as Record<string | number, unknown>;
    for (const key of path.slice(0, -1)) {
      target = target[key] as Record<string | number, unknown>;
    }
    target[path[path.length - 1] as string | number] = value;
  };
}

function removeIn(path: readonly (string | number)[]): Mutation {
  return (data) => {
    let target = data as Record<string | number, unknown>;
    for (const key of path.slice(0, -1)) {
      target = target[key] as Record<string | number, unknown>;
    }
    delete target[path[path.length - 1] as string | number];
  };
}

function all(...mutations: Mutation[]): Mutation {
  return (data) => mutations.forEach((mutation) => mutation(data));
}

const FISH_KEYS = [
  'x',
  'y',
  'z',
  'yaw',
  'pitch',
  'speed',
  'turn',
  'pitchTarget',
  'phase',
  'ascent',
  'hunger',
  'rng',
  'px',
  'py',
  'pz',
  'pyaw',
  'ppitch',
  'pphase',
];
const FOOD_KEYS = ['id', 'x', 'y', 'z', 'vy', 'age', 'floatY', 'floatTime', 'restY'];

type Case = readonly [name: string, base: Json, mutation: Mutation];

/** Cas du corps d'un monde, appliqués au monde affiché (`path` vide) ou à un autre. */
function worldCases(prefix: string, base: Json, path: readonly (string | number)[]): Case[] {
  const at = (key: string | number, value: unknown): Mutation => setIn([...path, key], value);
  const rm = (key: string): Mutation => removeIn([...path, key]);
  const fishAt = (i: number, key: string, value: unknown): Mutation =>
    setIn([...path, 'fish', i, key], value);
  const foodAt = (i: number, key: string, value: unknown): Mutation =>
    setIn([...path, 'food', i, key], value);
  const c = (name: string, mutation: Mutation): Case => [`${prefix}${name}`, base, mutation];
  let body = base as Record<string | number, unknown>;
  for (const key of path) {
    body = body[key] as Record<string | number, unknown>;
  }
  const { x, y, z } = positionOf((body['fish'] as Json[])[0] as Json);
  return [
    c('seed absente', rm('seed')),
    c('seed négative', at('seed', -1)),
    c('seed 2^32', at('seed', 2 ** 32)),
    c('seed texte', at('seed', '1')),
    c('environnement inconnu', at('environment', 'lune')),
    c('environnement absent', rm('environment')),
    c('dimensions valides', at('dimensions', { width: 0.8, height: 0.45, depth: 0.4 })),
    c('dimensions hors bornes', at('dimensions', { width: 99, height: 0.01, depth: 0.4 })),
    c('dimensions texte', at('dimensions', 'grand')),
    c('dimensions incomplètes', at('dimensions', { width: 0.8, height: 0.45 })),
    c('dimensions infinies', at('dimensions', { width: 0.8, height: 0.45, depth: null })),
    c('shape rectangle', at('shape', 'rectangle')),
    c('shape inconnue', at('shape', 'étoile')),
    c('shape haricot', at('shape', 'haricot')),
    c('tick absent', rm('tick')),
    c('tick négatif', at('tick', -1)),
    c('tick 2^31', at('tick', 2 ** 31)),
    c('tick 2^31 + 1', at('tick', 2 ** 31 + 1)),
    c('tick réel', at('tick', 1.5)),
    c('nextFishId absent', rm('nextFishId')),
    c('nextFishId 2^32', at('nextFishId', 2 ** 32)),
    c('nextFoodId négatif', at('nextFoodId', -1)),
    c('nextFoodId réel', at('nextFoodId', 2.5)),
    c('decor texte', at('decor', 'rochers')),
    c(
      'decor trop long',
      at(
        'decor',
        Array.from({ length: 65 }, () => ({})),
      ),
    ),
    c('decor vide', at('decor', [])),
    c('decor invalide', at('decor', [{ kind: 'licorne' }])),
    c('careMode decor', at('careMode', 'decor')),
    c('careMode inconnu', at('careMode', 'libre')),
    c('current fort', at('current', 'fort')),
    c('current coupe', at('current', 'coupe')),
    c('current inconnu', at('current', 7)),
    c('fish texte', at('fish', 'nemo')),
    c('fish vide', at('fish', [])),
    c(
      'fish trop',
      at(
        'fish',
        Array.from({ length: 999 }, () => ({})),
      ),
    ),
    c('poisson id absent', fishAt(0, 'id', undefined)),
    c('poisson pas objet', setIn([...path, 'fish', 0], 3)),
    c('poisson id réel', fishAt(0, 'id', 0.5)),
    c('poisson espèce inconnue', fishAt(0, 'species', 'dragon')),
    c('poisson espèce absente', fishAt(0, 'species', undefined)),
    c('poisson espèce d’un autre lieu', fishAt(0, 'species', 'koi')),
    ...FISH_KEYS.map((key) => c(`poisson ${key} absent`, fishAt(0, key, undefined))),
    ...FISH_KEYS.map((key) => c(`poisson ${key} infini`, fishAt(0, key, null))),
    c('poisson health absente', fishAt(0, 'health', undefined)),
    c('poisson health texte', fishAt(0, 'health', '1')),
    c('poisson health basse', fishAt(0, 'health', -1)),
    c('poisson health haute', fishAt(0, 'health', 1.5)),
    c('poisson x hors zone', fishAt(0, 'x', 50)),
    c('poisson px hors zone', fishAt(0, 'px', 50)),
    c('poisson yaw 4', fishAt(0, 'yaw', 4)),
    c('poisson yaw π', fishAt(0, 'yaw', Math.PI)),
    c('poisson yaw π+ε', fishAt(0, 'yaw', Math.PI + 1e-13)),
    c('poisson yaw π+1e-11', fishAt(0, 'yaw', Math.PI + 1e-11)),
    c('poisson pyaw 4', fishAt(0, 'pyaw', 4)),
    c('poisson pitch 3', fishAt(0, 'pitch', 3)),
    c('poisson ppitch 3', fishAt(0, 'ppitch', 3)),
    c('poisson pitchTarget 3', fishAt(0, 'pitchTarget', 3)),
    c('poisson speed 99', fishAt(0, 'speed', 99)),
    c('poisson turn 99', fishAt(0, 'turn', 99)),
    c('poisson phase -1', fishAt(0, 'phase', -1)),
    c('poisson phase 7', fishAt(0, 'phase', 7)),
    c('poisson pphase 7', fishAt(0, 'pphase', 7)),
    c('poisson ascent -1', fishAt(0, 'ascent', -1)),
    c('poisson ascent 4000', fishAt(0, 'ascent', 4000)),
    c('poisson hunger 2', fishAt(0, 'hunger', 2)),
    c('poisson rng réel', fishAt(0, 'rng', 0.5)),
    c('poisson rng 2^32', fishAt(0, 'rng', 2 ** 32)),
    c('poisson ich 0', fishAt(0, 'ich', 0)),
    c('poisson ich -1', fishAt(0, 'ich', -1)),
    c('poisson finRot 0', fishAt(0, 'finRot', 0)),
    c('poisson finRot texte', fishAt(0, 'finRot', 'x')),
    c('poisson velvet 0', fishAt(0, 'velvet', 0)),
    c('poisson fungus 0', fishAt(0, 'fungus', 0)),
    c('poisson dropsy 0', fishAt(0, 'dropsy', 0)),
    c('poisson dropsy 1e9', fishAt(0, 'dropsy', 1e9)),
    c('poisson growth 0', fishAt(0, 'growth', 0)),
    c('poisson growth -1', fishAt(0, 'growth', -1)),
    c('poisson ordre : id avant species', all(fishAt(0, 'id', -1), fishAt(0, 'species', 'x'))),
    c('poisson ordre : species avant x', all(fishAt(0, 'species', 'x'), fishAt(0, 'x', null))),
    c('poisson ordre : x avant health', all(fishAt(0, 'x', null), fishAt(0, 'health', 'x'))),
    c(
      'poisson ordre : hunger avant health',
      all(fishAt(0, 'hunger', null), fishAt(0, 'health', 'x')),
    ),
    c('poisson ordre : health avant rng', all(fishAt(0, 'health', 'x'), fishAt(0, 'rng', null))),
    c('poisson ordre : pphase avant ich', all(fishAt(0, 'pphase', null), fishAt(0, 'ich', -1))),
    c('poisson ordre : ich avant finRot', all(fishAt(0, 'ich', -1), fishAt(0, 'finRot', -1))),
    c('poisson ordre : dropsy avant growth', all(fishAt(0, 'dropsy', -1), fishAt(0, 'growth', -1))),
    c('poisson ordre : growth avant x', all(fishAt(0, 'growth', -1), fishAt(0, 'x', 50))),
    c('poisson ordre : x avant yaw', all(fishAt(0, 'x', 50), fishAt(0, 'yaw', 9))),
    c(
      'poisson ordre : hunger avant health (bornes)',
      all(fishAt(0, 'hunger', 2), fishAt(0, 'health', 2)),
    ),
    c(
      'poisson ordre : health avant rng (bornes)',
      all(fishAt(0, 'health', 2), fishAt(0, 'rng', 0.5)),
    ),
    c('poissons ids égaux', fishAt(1, 'id', 0)),
    c('poisson id ≥ nextFishId', fishAt(0, 'id', 10_000)),
    c('poissons tous invalides', setIn([...path, 'fish'], [1, 2, 3, 4, 5, 6, 7])),
    c('food texte', at('food', 'miettes')),
    c('food vide', at('food', [])),
    c(
      'food trop',
      at(
        'food',
        Array.from({ length: 999 }, () => ({})),
      ),
    ),
    c('granulé pas objet', setIn([...path, 'food', 0], null)),
    ...FOOD_KEYS.map((key) => c(`granulé ${key} absent`, foodAt(0, key, undefined))),
    c('granulé id réel', foodAt(0, 'id', 0.5)),
    c('granulé id ≥ nextFoodId', foodAt(0, 'id', 1e6)),
    c('granulé hors de l’eau', foodAt(0, 'x', 50)),
    c('granulé floatY haut', foodAt(0, 'floatY', 50)),
    c('granulé restY haut', foodAt(0, 'restY', 50)),
    c('granulé vy positive', foodAt(0, 'vy', 1)),
    c('granulé vy rapide', foodAt(0, 'vy', -99)),
    c('granulé age négatif', foodAt(0, 'age', -1)),
    c('granulé floatTime 0', foodAt(0, 'floatTime', 0)),
    c('granulé ordre : id avant position', all(foodAt(0, 'id', -1), foodAt(0, 'x', 50))),
    c('granulés en double', setIn([...path, 'food', 1, 'id'], -5)),
    c('eggs texte', at('eggs', 'œufs')),
    c('eggs vide', at('eggs', [])),
    c(
      'eggs trop',
      at(
        'eggs',
        Array.from({ length: 31 }, () => ({})),
      ),
    ),
    c('œuf pas objet', at('eggs', [3])),
    c('œuf espèce sans œufs', at('eggs', [{ species: 'neon', x, y, z }])),
    c('œuf espèce inconnue', at('eggs', [{ species: 7 }])),
    c('œuf hors de l’eau', at('eggs', [{ species: 'corydora', x: 50, y, z }])),
    c('œuf position texte', at('eggs', [{ species: 'corydora', x: String(x), y, z }])),
    c('œuf âge', at('eggs', [{ species: 'corydora', x, y, z, age: 180, surface: 'vitre' }])),
    c('œuf surface', at('eggs', [{ species: 'corydora', x, y, z, age: 0, surface: 'toit' }])),
    c(
      'œufs valides',
      at('eggs', [
        { species: 'clown', x, y, z, age: 0, surface: 'rocher', extra: 1 },
        { species: 'rouge', x, y, z, age: 179, surface: 'plante' },
      ]),
    ),
    c('maintenance texte', at('maintenance', 'x')),
    c('waterHistory texte', at('waterHistory', 'x')),
    c('journal texte', at('journal', 'x')),
    c('firstTankPath texte', at('firstTankPath', 'x')),
    c('feeder texte', at('feeder', 'x')),
    c('feeder valide', at('feeder', { hours: [18, 9], stock: 3 })),
    c('feeder heures', at('feeder', { hours: [25], stock: 3 })),
    c('mortality true', at('mortality', true)),
    c('mortality false', at('mortality', false)),
    c('mortality texte', at('mortality', 'oui')),
    c('dead texte', at('dead', 'x')),
    c('dead vide', at('dead', [])),
    c('water texte', at('water', 'x')),
    c('water sans pH', removeIn([...path, 'water', 'ph'])),
    c('water température', setIn([...path, 'water', 'temperature'], 99)),
    c(
      'ordre : seed, dimensions, tick, compteurs',
      all(
        at('seed', -1),
        at('dimensions', 'x'),
        at('tick', -1),
        at('nextFishId', -1),
        at('nextFoodId', -1),
      ),
    ),
    c(
      'ordre : decor, careMode, current, fish, food',
      all(
        at('decor', 'x'),
        at('careMode', 'x'),
        at('current', 'x'),
        at('fish', 'x'),
        at('food', 'x'),
      ),
    ),
    c(
      'ordre : food, eggs, maintenance, waterHistory, journal',
      all(
        at('food', 'x'),
        at('eggs', 'x'),
        at('maintenance', 'x'),
        at('waterHistory', 'x'),
        at('journal', 'x'),
      ),
    ),
    c(
      'ordre : journal, firstTankPath, feeder, mortality, dead, water',
      all(
        at('journal', 'x'),
        at('firstTankPath', 'x'),
        at('feeder', 'x'),
        at('mortality', 'x'),
        at('dead', 'x'),
        at('water', 'x'),
      ),
    ),
    c(
      'ordre : firstTankPath, feeder, mortality, dead, water',
      all(
        at('firstTankPath', 'x'),
        at('feeder', 'x'),
        at('mortality', 'x'),
        at('dead', 'x'),
        at('water', 'x'),
      ),
    ),
  ];
}

/** Cas qui ne valent que pour le monde affiché d'une sauvegarde riche. */
function richCases(): Case[] {
  const rich = mutated(TROPICAL, RICH_EXTRAS);
  const c = (name: string, mutation: Mutation): Case => [`riche : ${name}`, rich, mutation];
  const fry = fishWhere(TROPICAL, (s) => ['guppy', 'platy', 'molly', 'corydora'].includes(s));
  const noFry = fishWhere(TROPICAL, (s) => !['guppy', 'platy', 'molly', 'corydora'].includes(s));
  return [
    c('telle quelle', () => undefined),
    c('corps deadFor négatif', setIn(['dead', 0, 'deadFor'], -1)),
    c('corps deadFor absent', setIn(['dead', 0, 'deadFor'], undefined)),
    c('corps id vivant', setIn(['dead', 0, 'id'], fishOf(TROPICAL)[0]?.['id'])),
    c('corps espèce inconnue', setIn(['dead', 0, 'species'], 'dragon')),
    c('corps pas objet', setIn(['dead', 0], 'x')),
    // Liste plus longue que `MAX_TOTAL_FISH` (#756) : refusée avant de lire ses corps.
    c(
      'corps trop',
      setIn(
        ['dead'],
        Array.from({ length: 999 }, () => ({})),
      ),
    ),
    [
      'riche : distributeur au bassin',
      WITH_OTHERS,
      setIn(['others', 0, 'feeder'], { hours: [9], stock: 1 }),
    ],
    c('alevin d’une espèce à alevins', setIn(['fish', Math.max(fry, 0), 'growth'], 10)),
    c('alevin d’une espèce sans alevins', setIn(['fish', Math.max(noFry, 0), 'growth'], 10)),
    c('alevin âge 1e9', setIn(['fish', Math.max(fry, 0), 'growth'], 1e9)),
    c('ich 1', setIn(['fish', 0, 'ich'], 1)),
    c('sans eau', remove('water')),
    c('trop de néons', (data) => {
      const fish = fishOf(data);
      const neon = fish.find((f) => f['species'] === 'neon') as Json;
      const next = data['nextFishId'] as number;
      const extra = Array.from({ length: 30 }, (_, i) => ({ ...neon, id: next + 1 + i }));
      data['fish'] = [...fish, ...extra];
      data['nextFishId'] = next + 100;
    }),
    c('espèce au nom long', setIn(['fish', 0, 'species'], 'x'.repeat(40))),
    c('espèce objet', setIn(['fish', 0, 'species'], { nom: 'x' })),
    c(
      'mode décor : espèce d’ailleurs',
      all(set('careMode', 'decor'), setIn(['fish', 0, 'species'], 'koi')),
    ),
  ];
}

function settingsCases(base: Json, prefix: string): Case[] {
  const c = (name: string, mutation: Mutation): Case => [`${prefix}${name}`, base, mutation];
  const at = (path: string[], value: unknown): Mutation => setIn(['settings', ...path], value);
  return [
    c('settings absents', remove('settings')),
    c('settings tableau', set('settings', [])),
    c('vitesse inconnue', at(['speed'], 3)),
    c('vitesse texte', at(['speed'], '1')),
    c('vitesse 0', at(['speed'], 0)),
    c('horloge absente', at(['clock'], undefined)),
    c('horloge texte', at(['clock'], 'midi')),
    c('heure 24', at(['clock', 'startHour'], 24)),
    c('heure 23.99', at(['clock', 'startHour'], 23.99)),
    c('heure -1', at(['clock', 'startHour'], -1)),
    c('journée 59', at(['clock', 'dayLengthSeconds'], 59)),
    c('journée 86400', at(['clock', 'dayLengthSeconds'], 86_400)),
    c('frozen texte', at(['clock', 'frozen'], 'non')),
    c('foodStyle inconnu', at(['foodStyle'], 'cubes')),
    c('foodStyle absent', at(['foodStyle'], undefined)),
    c('room absente', at(['room'], undefined)),
    c('room texte', at(['room'], 'salon')),
    c('room texte et vitesse', all(at(['room'], 'salon'), at(['speed'], 3))),
    c('room et horloge', all(at(['room'], 'salon'), at(['clock'], 'x'))),
    c(
      'ordre : vitesse, heure, journée, frozen, foodStyle',
      all(
        at(['speed'], 3),
        at(['clock', 'startHour'], 30),
        at(['clock', 'dayLengthSeconds'], 1),
        at(['clock', 'frozen'], 1),
        at(['foodStyle'], 'x'),
      ),
    ),
  ];
}

function documentCases(): Case[] {
  const c = (name: string, mutation: Mutation): Case => [`schéma 1 : ${name}`, TROPICAL, mutation];
  return [
    ...ENVIRONMENT_IDS.map((id): Case => [
      `réelle ${id}`,
      JSON.parse(serializeWorld(realWorld(id))) as Json,
      () => undefined,
    ]),
    ['réelle avec others', WITH_OTHERS, () => undefined],
    c('format absent', remove('format')),
    c('format autre', set('format', 'aquarium')),
    c('schéma 3', set('schema', 3)),
    c('schéma texte', set('schema', '1')),
    c('schéma absent', remove('schema')),
    c('environnement inconnu', set('environment', 'mars')),
    c('ordre : seed avant settings', all(set('seed', -1), remove('settings'))),
    c('ordre : nextFoodId avant settings', all(set('nextFoodId', -1), remove('settings'))),
    c('ordre : settings avant decor', all(remove('settings'), set('decor', 'x'))),
    c('ordre : settings avant others', all(remove('settings'), set('others', 'x'))),
    c('ordre : water avant others', all(set('water', 'x'), set('others', 'x'))),
    c('environnement inconnu et settings', all(set('environment', 'x'), remove('settings'))),
    c('others vide', set('others', [])),
    c('others texte', set('others', 'x')),
    c('others trop', set('others', [1, 2, 3, 4, 5])),
    ['others : pas objet', WITH_OTHERS, setIn(['others', 0], 3)],
    [
      'others : en double du monde affiché',
      WITH_OTHERS,
      setIn(['others', 0, 'environment'], 'tropical'),
    ],
    [
      'others : deux fois le même',
      WITH_OTHERS,
      setIn(['others', 1], (WITH_OTHERS['others'] as Json[])[0]),
    ],
    ['others : environnement inconnu', WITH_OTHERS, setIn(['others', 0, 'environment'], 'x')],
    ['others : seed invalide', WITH_OTHERS, setIn(['others', 0, 'seed'], -1)],
    [
      'others : deux invalides',
      WITH_OTHERS,
      all(setIn(['others', 0, 'seed'], -1), setIn(['others', 1, 'tick'], -1)),
    ],
    ...settingsCases(TROPICAL, 'schéma 1 : '),
  ];
}

function roomCases(): Case[] {
  const c = (name: string, mutation: Mutation): Case => [`schéma 2 : ${name}`, ROOM, mutation];
  const tank = (i: number, key: string, value: unknown): Mutation =>
    setIn(['tanks', i, key], value);
  const tanks = ROOM['tanks'] as Json[];
  const supports = [
    { id: 0, kind: 'commode', x: -1.5, z: -1.5, quarter: 0 },
    { id: 1, kind: 'commode', x: 1.5, z: -1.5, quarter: 0 },
  ];
  return [
    c('réelle', () => undefined),
    c('schéma 4', set('schema', 4)),
    c('seed', set('seed', -1)),
    c('tick', set('tick', 2 ** 32)),
    c('nextTankId', set('nextTankId', 'x')),
    c('selectedTankId texte', set('selectedTankId', 'x')),
    c('selectedTankId absent', remove('selectedTankId')),
    c('selectedTankId inconnu', set('selectedTankId', 99)),
    c('tanks texte', set('tanks', 'x')),
    c('tanks vide', set('tanks', [])),
    c(
      'tanks trop',
      set(
        'tanks',
        Array.from({ length: 99 }, () => ({})),
      ),
    ),
    c('bac pas objet', setIn(['tanks', 0], 3)),
    c('bac id', tank(0, 'id', -1)),
    c('bac nom vide', tank(0, 'name', '  ')),
    c('bac nom long', tank(0, 'name', 'x'.repeat(200))),
    c('bac nom absent', tank(0, 'name', undefined)),
    c('bac world texte', tank(0, 'world', 'x')),
    c('bac world invalide', setIn(['tanks', 0, 'world', 'seed'], -1)),
    c('bac place fausse', tank(0, 'place', 'jardin')),
    c('bac place absente', tank(0, 'place', undefined)),
    c('bac placement texte', tank(0, 'placement', 'x')),
    c('format absent', remove('format')),
    c('schéma 1 invalide', all(set('schema', 1), set('environment', 'x'))),
    c('deux bacs au jardin', setIn(['tanks', 2, 'place'], 'jardin')),
    c('deux bassins au jardin', (data) => {
      const garden = tanks.find((t) => t['place'] === 'jardin');
      const id = data['nextTankId'] as number;
      (data['tanks'] as Json[]).push({ ...garden, id, name: 'Bassin 2' });
      data['nextTankId'] = id + 1;
    }),
    c('placement au jardin', tank(1, 'placement', { supportId: null, x: 0.5, z: -1, quarter: 1 })),
    c('world trop volumineux', setIn(['tanks', 0, 'world', 'remplissage'], 'x'.repeat(256 * 1024))),
    c('bac placement valide', tank(0, 'placement', { supportId: null, x: 0.5, z: -1, quarter: 1 })),
    c(
      'bac placement niveau',
      tank(0, 'placement', { supportId: null, x: 0.5, z: -1, quarter: 1, level: 1 }),
    ),
    c(
      'bac placement invalide',
      tank(0, 'placement', { supportId: 'x', x: 0.123, z: 'x', quarter: 7, level: 9 }),
    ),
    c('bac placement x seul', tank(0, 'placement', { supportId: 3, x: 0.123, z: 0, quarter: 0 })),
    c('bacs ids égaux', tank(1, 'id', tanks[0]?.['id'])),
    c('bac id ≥ nextTankId', all(tank(tanks.length - 1, 'id', 50), set('nextTankId', 40))),
    c('furniture texte', set('furniture', 'x')),
    c('furniture sans compteur', set('furniture', supports)),
    c('furniture valide', all(set('furniture', supports), set('nextFurnitureId', 2))),
    c('furniture vide', set('furniture', [])),
    c(
      'furniture trop',
      set(
        'furniture',
        Array.from({ length: 99 }, () => ({})),
      ),
    ),
    c('meuble pas objet', all(set('furniture', [3]), set('nextFurnitureId', 2))),
    c(
      'meuble invalide',
      all(
        set('furniture', [{ id: 0, kind: 'x', x: 0, z: 0, quarter: 0 }]),
        set('nextFurnitureId', 2),
      ),
    ),
    c('nextFurnitureId texte', set('nextFurnitureId', 'x')),
    c('nextFurnitureId seul', set('nextFurnitureId', 4)),
    c(
      'ordre : seed, tick, nextTankId, selectedTankId, settings',
      all(
        set('seed', -1),
        set('tick', -1),
        set('nextTankId', -1),
        set('selectedTankId', -1),
        remove('settings'),
      ),
    ),
    c(
      'ordre : settings, tanks, furniture, nextFurnitureId',
      all(
        remove('settings'),
        set('tanks', 'x'),
        set('furniture', 'x'),
        set('nextFurnitureId', 'x'),
      ),
    ),
    c('ordre : bac, puis compteur', all(tank(0, 'name', ''), set('nextTankId', 0))),
    ...settingsCases(ROOM, 'schéma 2 : '),
  ];
}

const CASES: readonly Case[] = [
  ...documentCases(),
  ...worldCases('monde : ', TROPICAL, []),
  ...worldCases('autre monde : ', WITH_OTHERS, ['others', 0]),
  ...worldCases('bac : ', ROOM, ['tanks', 0, 'world']),
  ...richCases(),
  ...roomCases(),
];

/** Résultat lisible : message d'un refus, ou empreintes du résultat et du texte réécrit. */
function outcome(base: Json, mutation: Mutation): string {
  const text = JSON.stringify(mutated(base, mutation));
  if (base['schema'] === 1) {
    const result = parseWorld(text);
    if (!result.ok) {
      return `refus : ${result.error}`;
    }
    const rewritten = serializeWorld(result.world, result.settings, result.others);
    return `ok ${fingerprint(JSON.stringify(result))} ${fingerprint(rewritten)}`;
  }
  const result = parseSave(text);
  if (!result.ok) {
    return `refus : ${result.error}`;
  }
  const rewritten = serializeRoom(result.room, result.selectedTankId, result.settings);
  return `ok ${fingerprint(JSON.stringify(result))} ${fingerprint(rewritten)}`;
}

/** Groupes de cas, par préfixe de nom (chaque cas est dans exactement un groupe). */
const GROUPS = [
  'réelle',
  'others : ',
  'schéma 1 : ',
  'monde : ',
  'autre monde : ',
  'bac : ',
  'riche : ',
  'schéma 2 : ',
] as const;

/**
 * Résultats attendus. Les sauvegardes qui contiennent le bassin (« réelle bassin », « autre
 * monde », « bac », « schéma 2 », « réelle avec others ») ont changé avec la charge des koïs
 * (#974, ADR 0201) : l'eau du bassin avancé de 150 pas n'est plus la même ; les refus, eux, sont
 * identiques. Celles qui contiennent le paludarium ou l'eau froide (« réelle paludarium »,
 * « réelle eaufroide », « autre monde », « bac », « schéma 2 », « réelle avec others ») ont
 * changé avec la charge des sonneurs et des axolotls (#972, ADR 0202), pour la même raison.
 * Depuis #1163, l'éponge du filtre s'encrasse à chaque pas (`water.spongeDirt`) et convertit un
 * peu moins l'azote : les 92 résultats acceptés ont été relevés de nouveau ; les refus, eux,
 * sont identiques. Depuis #1324, les corydoras du bac tropical montent avaler de l'air jusqu'à
 * la surface : les 87 résultats acceptés qui le contiennent ont été relevés de nouveau ; les
 * refus sont identiques.
 */
const EXPECTED: Record<string, string> = {
  'réelle tropical': 'ok 8d0b447f 72adea47',
  'réelle bassin': 'ok 51efa7d1 2e0d8e80',
  'réelle paludarium': 'ok 6dc11fb2 e5e84d9a',
  'réelle recif': 'ok 6ac46963 3b7fade6',
  'réelle eaufroide': 'ok f9c372ca 0f2f1141',
  'réelle avec others': 'ok b566bf53 b7402541',
  'schéma 1 : format absent': 'refus : ce fichier n’est pas une sauvegarde aqfish',
  'schéma 1 : format autre': 'refus : ce fichier n’est pas une sauvegarde aqfish',
  'schéma 1 : schéma 3': 'refus : version de sauvegarde inconnue (3, version 1 attendue)',
  'schéma 1 : schéma texte': 'refus : version de sauvegarde inconnue (« 1 », version 1 attendue)',
  'schéma 1 : schéma absent':
    'refus : version de sauvegarde inconnue (absente, version 1 attendue)',
  'schéma 1 : environnement inconnu': 'refus : environnement inconnu (« mars »)',
  'schéma 1 : ordre : seed avant settings':
    'refus : seed doit être un entier 32 bits non signé ; settings doit être un objet',
  'schéma 1 : ordre : nextFoodId avant settings':
    'refus : nextFoodId doit être un entier positif ou nul ; settings doit être un objet ; granulé 0 : identifiant 0 ≥ nextFoodId ; granulé 1 : identifiant 1 ≥ nextFoodId ; granulé 2 : identifiant 2 ≥ nextFoodId ; …',
  'schéma 1 : ordre : settings avant decor':
    'refus : settings doit être un objet ; decor doit être une liste',
  'schéma 1 : ordre : settings avant others':
    'refus : settings doit être un objet ; others doit être une liste',
  'schéma 1 : ordre : water avant others':
    'refus : eau : doit être un objet ; others doit être une liste',
  'schéma 1 : environnement inconnu et settings': 'refus : environnement inconnu (« x »)',
  'schéma 1 : others vide': 'ok 8d0b447f 72adea47',
  'schéma 1 : others texte': 'refus : others doit être une liste',
  'schéma 1 : others trop': 'refus : trop d’autres environnements (5, 4 au plus)',
  'others : pas objet': 'refus : autre environnement 0 : doit être un objet',
  'others : en double du monde affiché': 'refus : autre environnement tropical : en double',
  'others : deux fois le même': 'refus : autre environnement bassin : en double',
  'others : environnement inconnu': 'refus : autre environnement 0 : environnement inconnu (« x »)',
  'others : seed invalide':
    'refus : autre environnement bassin : seed doit être un entier 32 bits non signé',
  'others : deux invalides':
    'refus : autre environnement bassin : seed doit être un entier 32 bits non signé ; autre environnement paludarium : tick doit être un entier dans [0, 2147483648]',
  'schéma 1 : settings absents': 'refus : settings doit être un objet',
  'schéma 1 : settings tableau': 'refus : settings doit être un objet',
  'schéma 1 : vitesse inconnue': 'refus : vitesse inconnue (3)',
  'schéma 1 : vitesse texte': 'refus : vitesse inconnue (« 1 »)',
  'schéma 1 : vitesse 0': 'ok e3af9a52 67e4f75a',
  'schéma 1 : horloge absente':
    'refus : heure de l’horloge hors de [0, 24) ; durée de la journée hors de [60, 86400] s ; horloge : frozen doit être un booléen',
  'schéma 1 : horloge texte':
    'refus : heure de l’horloge hors de [0, 24) ; durée de la journée hors de [60, 86400] s ; horloge : frozen doit être un booléen',
  'schéma 1 : heure 24': 'refus : heure de l’horloge hors de [0, 24)',
  'schéma 1 : heure 23.99': 'ok 41e25cdb 5aea4a71',
  'schéma 1 : heure -1': 'refus : heure de l’horloge hors de [0, 24)',
  'schéma 1 : journée 59': 'refus : durée de la journée hors de [60, 86400] s',
  'schéma 1 : journée 86400': 'ok 2a9c51be eee46ee8',
  'schéma 1 : frozen texte': 'refus : horloge : frozen doit être un booléen',
  'schéma 1 : foodStyle inconnu': 'refus : rendu des granulés inconnu (« cubes »)',
  'schéma 1 : foodStyle absent': 'ok 8d0b447f 72adea47',
  'schéma 1 : room absente': 'ok 8d0b447f 72adea47',
  'schéma 1 : room texte': 'refus : pièce : doit être un objet',
  'schéma 1 : room texte et vitesse': 'refus : vitesse inconnue (3) ; pièce : doit être un objet',
  'schéma 1 : room et horloge':
    'refus : heure de l’horloge hors de [0, 24) ; durée de la journée hors de [60, 86400] s ; horloge : frozen doit être un booléen ; pièce : doit être un objet',
  'schéma 1 : ordre : vitesse, heure, journée, frozen, foodStyle':
    'refus : vitesse inconnue (3) ; heure de l’horloge hors de [0, 24) ; durée de la journée hors de [60, 86400] s ; horloge : frozen doit être un booléen ; rendu des granulés inconnu (« x »)',
  'monde : seed absente': 'refus : seed doit être un entier 32 bits non signé',
  'monde : seed négative': 'refus : seed doit être un entier 32 bits non signé',
  'monde : seed 2^32': 'refus : seed doit être un entier 32 bits non signé',
  'monde : seed texte': 'refus : seed doit être un entier 32 bits non signé',
  'monde : environnement inconnu': 'refus : environnement inconnu (« lune »)',
  'monde : environnement absent': 'refus : environnement inconnu (absente)',
  'monde : dimensions valides':
    'refus : décor : élément 3 : x hors du bac (reçu : 0.47, bornes ± 0.4) ; élément 4 : x hors du bac (reçu : -0.5, bornes ± 0.4) ; élément 9 : x hors du bac (reçu : 0.52, bornes ± 0.4) ; poisson 3 : position hors de la zone de nage ; poisson 8 : position hors de la zone de nage ; poisson 15 : position hors de la zone de nage ; poisson 17 : position hors de la zone de nage ; …',
  'monde : dimensions hors bornes':
    'refus : granulé 0 : position hors de l’eau ; granulé 1 : position hors de l’eau ; granulé 2 : position hors de l’eau ; granulé 3 : position hors de l’eau ; granulé 4 : position hors de l’eau',
  'monde : dimensions texte': 'refus : dimensions doit être un objet',
  'monde : dimensions incomplètes': 'refus : dimensions : depth doit être un nombre fini',
  'monde : dimensions infinies': 'refus : dimensions : depth doit être un nombre fini',
  'monde : shape rectangle': 'ok 8d0b447f 72adea47',
  'monde : shape inconnue': 'refus : forme de bassin inconnue (« étoile »)',
  'monde : shape haricot': 'refus : forme non réglable dans l’environnement tropical',
  'monde : tick absent': 'refus : tick doit être un entier dans [0, 2147483648]',
  'monde : tick négatif': 'refus : tick doit être un entier dans [0, 2147483648]',
  'monde : tick 2^31': 'ok e0d5e762 b0d4b650',
  'monde : tick 2^31 + 1': 'refus : tick doit être un entier dans [0, 2147483648]',
  'monde : tick réel': 'refus : tick doit être un entier dans [0, 2147483648]',
  'monde : nextFishId absent': 'refus : nextFishId doit être un entier 32 bits non signé',
  'monde : nextFishId 2^32': 'refus : nextFishId doit être un entier 32 bits non signé',
  'monde : nextFoodId négatif':
    'refus : nextFoodId doit être un entier positif ou nul ; granulé 0 : identifiant 0 ≥ nextFoodId ; granulé 1 : identifiant 1 ≥ nextFoodId ; granulé 2 : identifiant 2 ≥ nextFoodId ; granulé 3 : identifiant 3 ≥ nextFoodId ; …',
  'monde : nextFoodId réel':
    'refus : nextFoodId doit être un entier positif ou nul ; granulé 3 : identifiant 3 ≥ nextFoodId ; granulé 4 : identifiant 4 ≥ nextFoodId',
  'monde : decor texte': 'refus : decor doit être une liste',
  'monde : decor trop long': 'refus : trop d’éléments de décor (65, 64 au plus)',
  'monde : decor vide': 'ok 2f700466 7181a4a2',
  'monde : decor invalide':
    'refus : décor : élément 0 : kind inconnu : licorne ; élément 0 : x doit être un réel fini (reçu : undefined) ; élément 0 : z doit être un réel fini (reçu : undefined) ; élément 0 : rotation doit être un réel fini (reçu : undefined) ; élément 0 : scale doit être un réel fini (reçu : undefined) ; élément 0 : seed doit être un réel fini (reçu : undefined)',
  'monde : careMode decor': 'ok 2120c2a2 25c49ba0',
  'monde : careMode inconnu': 'refus : mode de bac inconnu (« libre »)',
  'monde : current fort': 'ok a75022b5 c3d403cd',
  'monde : current coupe': 'refus : force de courant inconnue (« coupe »)',
  'monde : current inconnu': 'refus : force de courant inconnue (7)',
  'monde : fish texte': 'refus : fish doit être une liste',
  'monde : fish vide': 'ok b9c7b6e3 5999eb9d',
  'monde : fish trop': 'refus : trop de poissons (999, 60 au plus)',
  'monde : poisson id absent': 'refus : poisson 0 : id doit être un entier 32 bits non signé',
  'monde : poisson pas objet': 'refus : poisson 0 : doit être un objet',
  'monde : poisson id réel': 'refus : poisson 0 : id doit être un entier 32 bits non signé',
  'monde : poisson espèce inconnue': 'refus : poisson 0 : espèce inconnue (« dragon »)',
  'monde : poisson espèce absente': 'refus : poisson 0 : espèce inconnue (absente)',
  'monde : poisson espèce d’un autre lieu':
    'refus : poisson 0 : l’espèce koi ne vit pas dans l’environnement tropical',
  'monde : poisson x absent': 'refus : poisson 0 : x doit être un nombre fini',
  'monde : poisson y absent': 'refus : poisson 0 : y doit être un nombre fini',
  'monde : poisson z absent': 'refus : poisson 0 : z doit être un nombre fini',
  'monde : poisson yaw absent': 'refus : poisson 0 : yaw doit être un nombre fini',
  'monde : poisson pitch absent': 'refus : poisson 0 : pitch doit être un nombre fini',
  'monde : poisson speed absent': 'refus : poisson 0 : speed doit être un nombre fini',
  'monde : poisson turn absent': 'refus : poisson 0 : turn doit être un nombre fini',
  'monde : poisson pitchTarget absent': 'refus : poisson 0 : pitchTarget doit être un nombre fini',
  'monde : poisson phase absent': 'refus : poisson 0 : phase doit être un nombre fini',
  'monde : poisson ascent absent': 'refus : poisson 0 : ascent doit être un nombre fini',
  'monde : poisson hunger absent': 'refus : poisson 0 : hunger doit être un nombre fini',
  'monde : poisson rng absent': 'refus : poisson 0 : rng doit être un nombre fini',
  'monde : poisson px absent': 'refus : poisson 0 : px doit être un nombre fini',
  'monde : poisson py absent': 'refus : poisson 0 : py doit être un nombre fini',
  'monde : poisson pz absent': 'refus : poisson 0 : pz doit être un nombre fini',
  'monde : poisson pyaw absent': 'refus : poisson 0 : pyaw doit être un nombre fini',
  'monde : poisson ppitch absent': 'refus : poisson 0 : ppitch doit être un nombre fini',
  'monde : poisson pphase absent': 'refus : poisson 0 : pphase doit être un nombre fini',
  'monde : poisson x infini': 'refus : poisson 0 : x doit être un nombre fini',
  'monde : poisson y infini': 'refus : poisson 0 : y doit être un nombre fini',
  'monde : poisson z infini': 'refus : poisson 0 : z doit être un nombre fini',
  'monde : poisson yaw infini': 'refus : poisson 0 : yaw doit être un nombre fini',
  'monde : poisson pitch infini': 'refus : poisson 0 : pitch doit être un nombre fini',
  'monde : poisson speed infini': 'refus : poisson 0 : speed doit être un nombre fini',
  'monde : poisson turn infini': 'refus : poisson 0 : turn doit être un nombre fini',
  'monde : poisson pitchTarget infini': 'refus : poisson 0 : pitchTarget doit être un nombre fini',
  'monde : poisson phase infini': 'refus : poisson 0 : phase doit être un nombre fini',
  'monde : poisson ascent infini': 'refus : poisson 0 : ascent doit être un nombre fini',
  'monde : poisson hunger infini': 'refus : poisson 0 : hunger doit être un nombre fini',
  'monde : poisson rng infini': 'refus : poisson 0 : rng doit être un nombre fini',
  'monde : poisson px infini': 'refus : poisson 0 : px doit être un nombre fini',
  'monde : poisson py infini': 'refus : poisson 0 : py doit être un nombre fini',
  'monde : poisson pz infini': 'refus : poisson 0 : pz doit être un nombre fini',
  'monde : poisson pyaw infini': 'refus : poisson 0 : pyaw doit être un nombre fini',
  'monde : poisson ppitch infini': 'refus : poisson 0 : ppitch doit être un nombre fini',
  'monde : poisson pphase infini': 'refus : poisson 0 : pphase doit être un nombre fini',
  'monde : poisson health absente': 'ok 8d0b447f 72adea47',
  'monde : poisson health texte': 'refus : poisson 0 : health doit être un nombre fini',
  'monde : poisson health basse': 'refus : poisson 0 : health hors de [plancher, 1]',
  'monde : poisson health haute': 'refus : poisson 0 : health hors de [plancher, 1]',
  'monde : poisson x hors zone': 'refus : poisson 0 : position hors de la zone de nage',
  'monde : poisson px hors zone': 'refus : poisson 0 : position précédente hors de la zone de nage',
  'monde : poisson yaw 4': 'refus : poisson 0 : yaw hors de [-π, π]',
  'monde : poisson yaw π': 'ok 18511b1b f52818c3',
  'monde : poisson yaw π+ε': 'ok ebbb69fa 5d111a0e',
  'monde : poisson yaw π+1e-11': 'refus : poisson 0 : yaw hors de [-π, π]',
  'monde : poisson pyaw 4': 'refus : poisson 0 : pyaw hors de [-π, π]',
  'monde : poisson pitch 3': 'refus : poisson 0 : pitch hors bornes',
  'monde : poisson ppitch 3': 'refus : poisson 0 : ppitch hors bornes',
  'monde : poisson pitchTarget 3': 'refus : poisson 0 : pitchTarget hors bornes',
  'monde : poisson speed 99': 'refus : poisson 0 : vitesse hors bornes',
  'monde : poisson turn 99': 'refus : poisson 0 : turn hors bornes',
  'monde : poisson phase -1': 'refus : poisson 0 : phase hors de [0, 2π]',
  'monde : poisson phase 7': 'refus : poisson 0 : phase hors de [0, 2π]',
  'monde : poisson pphase 7': 'refus : poisson 0 : pphase hors de [0, 2π]',
  'monde : poisson ascent -1': 'refus : poisson 0 : ascent hors bornes',
  'monde : poisson ascent 4000': 'refus : poisson 0 : ascent hors bornes',
  'monde : poisson hunger 2': 'refus : poisson 0 : hunger hors de [0, 1]',
  'monde : poisson rng réel': 'refus : poisson 0 : rng doit être un entier 32 bits non signé',
  'monde : poisson rng 2^32': 'refus : poisson 0 : rng doit être un entier 32 bits non signé',
  'monde : poisson ich 0': 'ok b6668489 2874f8ad',
  'monde : poisson ich -1': 'refus : poisson 0 : ich hors de [0, 900]',
  'monde : poisson finRot 0': 'ok cf8011a5 219c7ea1',
  'monde : poisson finRot texte': 'refus : poisson 0 : finRot hors de [0, 1200]',
  'monde : poisson velvet 0': 'ok 9e559e8d 1d18a229',
  'monde : poisson fungus 0': 'ok 5ed1c2bd c21a4161',
  'monde : poisson dropsy 0': 'ok 800e47b8 1414174c',
  'monde : poisson dropsy 1e9': 'refus : poisson 0 : dropsy hors de [0, 2400]',
  'monde : poisson growth 0': 'refus : poisson 0 : l’espèce neon n’a pas d’alevins',
  'monde : poisson growth -1': 'refus : poisson 0 : l’espèce neon n’a pas d’alevins',
  'monde : poisson ordre : id avant species':
    'refus : poisson 0 : id doit être un entier 32 bits non signé',
  'monde : poisson ordre : species avant x': 'refus : poisson 0 : espèce inconnue (« x »)',
  'monde : poisson ordre : x avant health': 'refus : poisson 0 : x doit être un nombre fini',
  'monde : poisson ordre : hunger avant health':
    'refus : poisson 0 : hunger doit être un nombre fini',
  'monde : poisson ordre : health avant rng': 'refus : poisson 0 : health doit être un nombre fini',
  'monde : poisson ordre : pphase avant ich': 'refus : poisson 0 : pphase doit être un nombre fini',
  'monde : poisson ordre : ich avant finRot': 'refus : poisson 0 : ich hors de [0, 900]',
  'monde : poisson ordre : dropsy avant growth': 'refus : poisson 0 : dropsy hors de [0, 2400]',
  'monde : poisson ordre : growth avant x': 'refus : poisson 0 : l’espèce neon n’a pas d’alevins',
  'monde : poisson ordre : x avant yaw': 'refus : poisson 0 : position hors de la zone de nage',
  'monde : poisson ordre : hunger avant health (bornes)':
    'refus : poisson 0 : hunger hors de [0, 1]',
  'monde : poisson ordre : health avant rng (bornes)':
    'refus : poisson 0 : health hors de [plancher, 1]',
  'monde : poissons ids égaux': 'refus : poisson 1 : identifiants non strictement croissants',
  'monde : poisson id ≥ nextFishId':
    'refus : poisson 0 : identifiant 10000 ≥ nextFishId ; poisson 1 : identifiants non strictement croissants',
  'monde : poissons tous invalides':
    'refus : poisson 0 : doit être un objet ; poisson 1 : doit être un objet ; poisson 2 : doit être un objet ; poisson 3 : doit être un objet ; poisson 4 : doit être un objet ; …',
  'monde : food texte': 'refus : food doit être une liste',
  'monde : food vide': 'ok c69e00de edc58a86',
  'monde : food trop': 'refus : trop de granulés (999, 60 au plus)',
  'monde : granulé pas objet': 'refus : granulé 0 : doit être un objet',
  'monde : granulé id absent': 'refus : granulé 0 : id doit être un nombre fini',
  'monde : granulé x absent': 'refus : granulé 0 : x doit être un nombre fini',
  'monde : granulé y absent': 'refus : granulé 0 : y doit être un nombre fini',
  'monde : granulé z absent': 'refus : granulé 0 : z doit être un nombre fini',
  'monde : granulé vy absent': 'refus : granulé 0 : vy doit être un nombre fini',
  'monde : granulé age absent': 'refus : granulé 0 : age doit être un nombre fini',
  'monde : granulé floatY absent': 'refus : granulé 0 : floatY doit être un nombre fini',
  'monde : granulé floatTime absent': 'refus : granulé 0 : floatTime doit être un nombre fini',
  'monde : granulé restY absent': 'refus : granulé 0 : restY doit être un nombre fini',
  'monde : granulé id réel': 'refus : granulé 0 : id doit être un entier positif ou nul',
  'monde : granulé id ≥ nextFoodId': 'refus : granulé 0 : identifiant 1000000 ≥ nextFoodId',
  'monde : granulé hors de l’eau': 'refus : granulé 0 : position hors de l’eau',
  'monde : granulé floatY haut': 'refus : granulé 0 : floatY hors de l’eau',
  'monde : granulé restY haut': 'refus : granulé 0 : restY hors de [fond, floatY]',
  'monde : granulé vy positive': 'refus : granulé 0 : vy hors bornes',
  'monde : granulé vy rapide': 'refus : granulé 0 : vy hors bornes',
  'monde : granulé age négatif': 'refus : granulé 0 : age hors bornes',
  'monde : granulé floatTime 0': 'refus : granulé 0 : floatTime hors bornes',
  'monde : granulé ordre : id avant position':
    'refus : granulé 0 : id doit être un entier positif ou nul',
  'monde : granulés en double': 'refus : granulé 1 : id doit être un entier positif ou nul',
  'monde : eggs texte': 'refus : eggs doit être une liste',
  'monde : eggs vide': 'ok 8d0b447f 72adea47',
  'monde : eggs trop': 'refus : trop d’œufs (31, 30 au plus)',
  'monde : œuf pas objet': 'refus : œuf 0 : doit être un objet',
  'monde : œuf espèce sans œufs': 'refus : œuf 0 : espèce sans œufs (« neon »)',
  'monde : œuf espèce inconnue': 'refus : œuf 0 : espèce sans œufs (7)',
  'monde : œuf hors de l’eau': 'refus : œuf 0 : position hors de l’eau',
  'monde : œuf position texte': 'refus : œuf 0 : position hors de l’eau',
  'monde : œuf âge': 'refus : œuf 0 : age hors de [0, 180[',
  'monde : œuf surface': 'refus : œuf 0 : surface inconnue (« toit »)',
  'monde : œufs valides': 'ok 666bd5b2 ca830830',
  'monde : maintenance texte': 'refus : maintenance doit être un objet',
  'monde : waterHistory texte': 'refus : waterHistory doit être un objet',
  'monde : journal texte': 'refus : journal doit être un objet',
  'monde : firstTankPath texte': 'refus : firstTankPath doit être un objet',
  'monde : feeder texte': 'refus : feeder doit être un objet',
  'monde : feeder valide': 'ok 54fd7492 1cac5d80',
  'monde : feeder heures': 'refus : feeder.hours doit lister 1 à 4 heures distinctes dans [0, 23]',
  'monde : mortality true': 'ok 5da54586 d897d9ec',
  'monde : mortality false': 'refus : mortality doit valoir true (reçu : false)',
  'monde : mortality texte': 'refus : mortality doit valoir true (reçu : « oui »)',
  'monde : dead texte': 'refus : dead doit être une liste',
  'monde : dead vide': 'ok 8d0b447f 72adea47',
  'monde : water texte': 'refus : eau : doit être un objet',
  'monde : water sans pH': 'ok 5d4b3ccb 8a40f223',
  'monde : water température': 'refus : eau : temperature doit être un nombre dans [0, 40]',
  'monde : ordre : seed, dimensions, tick, compteurs':
    'refus : seed doit être un entier 32 bits non signé ; dimensions doit être un objet ; tick doit être un entier dans [0, 2147483648] ; nextFishId doit être un entier 32 bits non signé ; nextFoodId doit être un entier positif ou nul ; …',
  'monde : ordre : decor, careMode, current, fish, food':
    'refus : decor doit être une liste ; mode de bac inconnu (« x ») ; force de courant inconnue (« x ») ; fish doit être une liste ; food doit être une liste',
  'monde : ordre : food, eggs, maintenance, waterHistory, journal':
    'refus : food doit être une liste ; eggs doit être une liste ; maintenance doit être un objet ; waterHistory doit être un objet ; journal doit être un objet',
  'monde : ordre : journal, firstTankPath, feeder, mortality, dead, water':
    'refus : journal doit être un objet ; firstTankPath doit être un objet ; feeder doit être un objet ; mortality doit valoir true (reçu : « x ») ; dead doit être une liste ; …',
  'monde : ordre : firstTankPath, feeder, mortality, dead, water':
    'refus : firstTankPath doit être un objet ; feeder doit être un objet ; mortality doit valoir true (reçu : « x ») ; dead doit être une liste ; eau : doit être un objet',
  'autre monde : seed absente':
    'refus : autre environnement bassin : seed doit être un entier 32 bits non signé',
  'autre monde : seed négative':
    'refus : autre environnement bassin : seed doit être un entier 32 bits non signé',
  'autre monde : seed 2^32':
    'refus : autre environnement bassin : seed doit être un entier 32 bits non signé',
  'autre monde : seed texte':
    'refus : autre environnement bassin : seed doit être un entier 32 bits non signé',
  'autre monde : environnement inconnu':
    'refus : autre environnement 0 : environnement inconnu (« lune »)',
  'autre monde : environnement absent':
    'refus : autre environnement 0 : environnement inconnu (absente)',
  'autre monde : dimensions valides':
    'refus : autre environnement bassin : dimensions non réglables dans l’environnement bassin',
  'autre monde : dimensions hors bornes':
    'refus : autre environnement bassin : dimensions non réglables dans l’environnement bassin',
  'autre monde : dimensions texte':
    'refus : autre environnement bassin : dimensions non réglables dans l’environnement bassin',
  'autre monde : dimensions incomplètes':
    'refus : autre environnement bassin : dimensions non réglables dans l’environnement bassin',
  'autre monde : dimensions infinies':
    'refus : autre environnement bassin : dimensions non réglables dans l’environnement bassin',
  'autre monde : shape rectangle': 'ok b566bf53 b7402541',
  'autre monde : shape inconnue':
    'refus : autre environnement bassin : forme de bassin inconnue (« étoile »)',
  'autre monde : shape haricot': 'ok 03628eb4 b5be4a08',
  'autre monde : tick absent':
    'refus : autre environnement bassin : tick doit être un entier dans [0, 2147483648]',
  'autre monde : tick négatif':
    'refus : autre environnement bassin : tick doit être un entier dans [0, 2147483648]',
  'autre monde : tick 2^31': 'ok 9337f26e 8fdb30c8',
  'autre monde : tick 2^31 + 1':
    'refus : autre environnement bassin : tick doit être un entier dans [0, 2147483648]',
  'autre monde : tick réel':
    'refus : autre environnement bassin : tick doit être un entier dans [0, 2147483648]',
  'autre monde : nextFishId absent':
    'refus : autre environnement bassin : nextFishId doit être un entier 32 bits non signé',
  'autre monde : nextFishId 2^32':
    'refus : autre environnement bassin : nextFishId doit être un entier 32 bits non signé',
  'autre monde : nextFoodId négatif':
    'refus : autre environnement bassin : nextFoodId doit être un entier positif ou nul ; autre environnement bassin : granulé 0 : identifiant 0 ≥ nextFoodId ; autre environnement bassin : granulé 1 : identifiant 1 ≥ nextFoodId ; autre environnement bassin : granulé 2 : identifiant 2 ≥ nextFoodId ; autre environnement bassin : granulé 3 : identifiant 3 ≥ nextFoodId ; …',
  'autre monde : nextFoodId réel':
    'refus : autre environnement bassin : nextFoodId doit être un entier positif ou nul ; autre environnement bassin : granulé 3 : identifiant 3 ≥ nextFoodId ; autre environnement bassin : granulé 4 : identifiant 4 ≥ nextFoodId',
  'autre monde : decor texte': 'refus : autre environnement bassin : decor doit être une liste',
  'autre monde : decor trop long':
    'refus : autre environnement bassin : trop d’éléments de décor (65, 64 au plus)',
  'autre monde : decor vide': 'ok cf5cfd64 4c883f8e',
  'autre monde : decor invalide':
    'refus : autre environnement bassin : décor : élément 0 : kind inconnu : licorne ; élément 0 : x doit être un réel fini (reçu : undefined) ; élément 0 : z doit être un réel fini (reçu : undefined) ; élément 0 : rotation doit être un réel fini (reçu : undefined) ; élément 0 : scale doit être un réel fini (reçu : undefined) ; élément 0 : seed doit être un réel fini (reçu : undefined)',
  'autre monde : careMode decor': 'ok 8060467a a8b8bfba',
  'autre monde : careMode inconnu':
    'refus : autre environnement bassin : mode de bac inconnu (« libre »)',
  'autre monde : current fort': 'ok f547c033 a23f4e91',
  'autre monde : current coupe':
    'refus : autre environnement bassin : force de courant inconnue (« coupe »)',
  'autre monde : current inconnu':
    'refus : autre environnement bassin : force de courant inconnue (7)',
  'autre monde : fish texte': 'refus : autre environnement bassin : fish doit être une liste',
  'autre monde : fish vide': 'ok 0750be5c f1c2b528',
  'autre monde : fish trop':
    'refus : autre environnement bassin : trop de poissons (999, 60 au plus)',
  'autre monde : poisson id absent':
    'refus : autre environnement bassin : poisson 0 : id doit être un entier 32 bits non signé',
  'autre monde : poisson pas objet':
    'refus : autre environnement bassin : poisson 0 : doit être un objet',
  'autre monde : poisson id réel':
    'refus : autre environnement bassin : poisson 0 : id doit être un entier 32 bits non signé',
  'autre monde : poisson espèce inconnue':
    'refus : autre environnement bassin : poisson 0 : espèce inconnue (« dragon »)',
  'autre monde : poisson espèce absente':
    'refus : autre environnement bassin : poisson 0 : espèce inconnue (absente)',
  'autre monde : poisson espèce d’un autre lieu': 'ok b566bf53 b7402541',
  'autre monde : poisson x absent':
    'refus : autre environnement bassin : poisson 0 : x doit être un nombre fini',
  'autre monde : poisson y absent':
    'refus : autre environnement bassin : poisson 0 : y doit être un nombre fini',
  'autre monde : poisson z absent':
    'refus : autre environnement bassin : poisson 0 : z doit être un nombre fini',
  'autre monde : poisson yaw absent':
    'refus : autre environnement bassin : poisson 0 : yaw doit être un nombre fini',
  'autre monde : poisson pitch absent':
    'refus : autre environnement bassin : poisson 0 : pitch doit être un nombre fini',
  'autre monde : poisson speed absent':
    'refus : autre environnement bassin : poisson 0 : speed doit être un nombre fini',
  'autre monde : poisson turn absent':
    'refus : autre environnement bassin : poisson 0 : turn doit être un nombre fini',
  'autre monde : poisson pitchTarget absent':
    'refus : autre environnement bassin : poisson 0 : pitchTarget doit être un nombre fini',
  'autre monde : poisson phase absent':
    'refus : autre environnement bassin : poisson 0 : phase doit être un nombre fini',
  'autre monde : poisson ascent absent':
    'refus : autre environnement bassin : poisson 0 : ascent doit être un nombre fini',
  'autre monde : poisson hunger absent':
    'refus : autre environnement bassin : poisson 0 : hunger doit être un nombre fini',
  'autre monde : poisson rng absent':
    'refus : autre environnement bassin : poisson 0 : rng doit être un nombre fini',
  'autre monde : poisson px absent':
    'refus : autre environnement bassin : poisson 0 : px doit être un nombre fini',
  'autre monde : poisson py absent':
    'refus : autre environnement bassin : poisson 0 : py doit être un nombre fini',
  'autre monde : poisson pz absent':
    'refus : autre environnement bassin : poisson 0 : pz doit être un nombre fini',
  'autre monde : poisson pyaw absent':
    'refus : autre environnement bassin : poisson 0 : pyaw doit être un nombre fini',
  'autre monde : poisson ppitch absent':
    'refus : autre environnement bassin : poisson 0 : ppitch doit être un nombre fini',
  'autre monde : poisson pphase absent':
    'refus : autre environnement bassin : poisson 0 : pphase doit être un nombre fini',
  'autre monde : poisson x infini':
    'refus : autre environnement bassin : poisson 0 : x doit être un nombre fini',
  'autre monde : poisson y infini':
    'refus : autre environnement bassin : poisson 0 : y doit être un nombre fini',
  'autre monde : poisson z infini':
    'refus : autre environnement bassin : poisson 0 : z doit être un nombre fini',
  'autre monde : poisson yaw infini':
    'refus : autre environnement bassin : poisson 0 : yaw doit être un nombre fini',
  'autre monde : poisson pitch infini':
    'refus : autre environnement bassin : poisson 0 : pitch doit être un nombre fini',
  'autre monde : poisson speed infini':
    'refus : autre environnement bassin : poisson 0 : speed doit être un nombre fini',
  'autre monde : poisson turn infini':
    'refus : autre environnement bassin : poisson 0 : turn doit être un nombre fini',
  'autre monde : poisson pitchTarget infini':
    'refus : autre environnement bassin : poisson 0 : pitchTarget doit être un nombre fini',
  'autre monde : poisson phase infini':
    'refus : autre environnement bassin : poisson 0 : phase doit être un nombre fini',
  'autre monde : poisson ascent infini':
    'refus : autre environnement bassin : poisson 0 : ascent doit être un nombre fini',
  'autre monde : poisson hunger infini':
    'refus : autre environnement bassin : poisson 0 : hunger doit être un nombre fini',
  'autre monde : poisson rng infini':
    'refus : autre environnement bassin : poisson 0 : rng doit être un nombre fini',
  'autre monde : poisson px infini':
    'refus : autre environnement bassin : poisson 0 : px doit être un nombre fini',
  'autre monde : poisson py infini':
    'refus : autre environnement bassin : poisson 0 : py doit être un nombre fini',
  'autre monde : poisson pz infini':
    'refus : autre environnement bassin : poisson 0 : pz doit être un nombre fini',
  'autre monde : poisson pyaw infini':
    'refus : autre environnement bassin : poisson 0 : pyaw doit être un nombre fini',
  'autre monde : poisson ppitch infini':
    'refus : autre environnement bassin : poisson 0 : ppitch doit être un nombre fini',
  'autre monde : poisson pphase infini':
    'refus : autre environnement bassin : poisson 0 : pphase doit être un nombre fini',
  'autre monde : poisson health absente': 'ok b566bf53 b7402541',
  'autre monde : poisson health texte':
    'refus : autre environnement bassin : poisson 0 : health doit être un nombre fini',
  'autre monde : poisson health basse':
    'refus : autre environnement bassin : poisson 0 : health hors de [plancher, 1]',
  'autre monde : poisson health haute':
    'refus : autre environnement bassin : poisson 0 : health hors de [plancher, 1]',
  'autre monde : poisson x hors zone':
    'refus : autre environnement bassin : poisson 0 : position hors de la zone de nage',
  'autre monde : poisson px hors zone':
    'refus : autre environnement bassin : poisson 0 : position précédente hors de la zone de nage',
  'autre monde : poisson yaw 4':
    'refus : autre environnement bassin : poisson 0 : yaw hors de [-π, π]',
  'autre monde : poisson yaw π': 'ok d0328353 858b2de9',
  'autre monde : poisson yaw π+ε': 'ok 557978ca d6ef7ef2',
  'autre monde : poisson yaw π+1e-11':
    'refus : autre environnement bassin : poisson 0 : yaw hors de [-π, π]',
  'autre monde : poisson pyaw 4':
    'refus : autre environnement bassin : poisson 0 : pyaw hors de [-π, π]',
  'autre monde : poisson pitch 3':
    'refus : autre environnement bassin : poisson 0 : pitch hors bornes',
  'autre monde : poisson ppitch 3':
    'refus : autre environnement bassin : poisson 0 : ppitch hors bornes',
  'autre monde : poisson pitchTarget 3':
    'refus : autre environnement bassin : poisson 0 : pitchTarget hors bornes',
  'autre monde : poisson speed 99':
    'refus : autre environnement bassin : poisson 0 : vitesse hors bornes',
  'autre monde : poisson turn 99':
    'refus : autre environnement bassin : poisson 0 : turn hors bornes',
  'autre monde : poisson phase -1':
    'refus : autre environnement bassin : poisson 0 : phase hors de [0, 2π]',
  'autre monde : poisson phase 7':
    'refus : autre environnement bassin : poisson 0 : phase hors de [0, 2π]',
  'autre monde : poisson pphase 7':
    'refus : autre environnement bassin : poisson 0 : pphase hors de [0, 2π]',
  'autre monde : poisson ascent -1':
    'refus : autre environnement bassin : poisson 0 : ascent hors bornes',
  'autre monde : poisson ascent 4000':
    'refus : autre environnement bassin : poisson 0 : ascent hors bornes',
  'autre monde : poisson hunger 2':
    'refus : autre environnement bassin : poisson 0 : hunger hors de [0, 1]',
  'autre monde : poisson rng réel':
    'refus : autre environnement bassin : poisson 0 : rng doit être un entier 32 bits non signé',
  'autre monde : poisson rng 2^32':
    'refus : autre environnement bassin : poisson 0 : rng doit être un entier 32 bits non signé',
  'autre monde : poisson ich 0': 'ok fd28dec5 bb470d87',
  'autre monde : poisson ich -1':
    'refus : autre environnement bassin : poisson 0 : ich hors de [0, 900]',
  'autre monde : poisson finRot 0': 'ok 3f82da31 560bf09b',
  'autre monde : poisson finRot texte':
    'refus : autre environnement bassin : poisson 0 : finRot hors de [0, 1200]',
  'autre monde : poisson velvet 0': 'ok ffc47989 fa345f13',
  'autre monde : poisson fungus 0': 'ok 63321481 c95aae63',
  'autre monde : poisson dropsy 0': 'ok 90557160 942431dc',
  'autre monde : poisson dropsy 1e9':
    'refus : autre environnement bassin : poisson 0 : dropsy hors de [0, 2400]',
  'autre monde : poisson growth 0':
    'refus : autre environnement bassin : poisson 0 : l’espèce koi n’a pas d’alevins',
  'autre monde : poisson growth -1':
    'refus : autre environnement bassin : poisson 0 : l’espèce koi n’a pas d’alevins',
  'autre monde : poisson ordre : id avant species':
    'refus : autre environnement bassin : poisson 0 : id doit être un entier 32 bits non signé',
  'autre monde : poisson ordre : species avant x':
    'refus : autre environnement bassin : poisson 0 : espèce inconnue (« x »)',
  'autre monde : poisson ordre : x avant health':
    'refus : autre environnement bassin : poisson 0 : x doit être un nombre fini',
  'autre monde : poisson ordre : hunger avant health':
    'refus : autre environnement bassin : poisson 0 : hunger doit être un nombre fini',
  'autre monde : poisson ordre : health avant rng':
    'refus : autre environnement bassin : poisson 0 : health doit être un nombre fini',
  'autre monde : poisson ordre : pphase avant ich':
    'refus : autre environnement bassin : poisson 0 : pphase doit être un nombre fini',
  'autre monde : poisson ordre : ich avant finRot':
    'refus : autre environnement bassin : poisson 0 : ich hors de [0, 900]',
  'autre monde : poisson ordre : dropsy avant growth':
    'refus : autre environnement bassin : poisson 0 : dropsy hors de [0, 2400]',
  'autre monde : poisson ordre : growth avant x':
    'refus : autre environnement bassin : poisson 0 : l’espèce koi n’a pas d’alevins',
  'autre monde : poisson ordre : x avant yaw':
    'refus : autre environnement bassin : poisson 0 : position hors de la zone de nage',
  'autre monde : poisson ordre : hunger avant health (bornes)':
    'refus : autre environnement bassin : poisson 0 : hunger hors de [0, 1]',
  'autre monde : poisson ordre : health avant rng (bornes)':
    'refus : autre environnement bassin : poisson 0 : health hors de [plancher, 1]',
  'autre monde : poissons ids égaux':
    'refus : autre environnement bassin : poisson 1 : identifiants non strictement croissants',
  'autre monde : poisson id ≥ nextFishId':
    'refus : autre environnement bassin : poisson 0 : identifiant 10000 ≥ nextFishId ; autre environnement bassin : poisson 1 : identifiants non strictement croissants',
  'autre monde : poissons tous invalides':
    'refus : autre environnement bassin : poisson 0 : doit être un objet ; autre environnement bassin : poisson 1 : doit être un objet ; autre environnement bassin : poisson 2 : doit être un objet ; autre environnement bassin : poisson 3 : doit être un objet ; autre environnement bassin : poisson 4 : doit être un objet ; …',
  'autre monde : food texte': 'refus : autre environnement bassin : food doit être une liste',
  'autre monde : food vide': 'ok 3de19d92 1a36bc00',
  'autre monde : food trop':
    'refus : autre environnement bassin : trop de granulés (999, 60 au plus)',
  'autre monde : granulé pas objet':
    'refus : autre environnement bassin : granulé 0 : doit être un objet',
  'autre monde : granulé id absent':
    'refus : autre environnement bassin : granulé 0 : id doit être un nombre fini',
  'autre monde : granulé x absent':
    'refus : autre environnement bassin : granulé 0 : x doit être un nombre fini',
  'autre monde : granulé y absent':
    'refus : autre environnement bassin : granulé 0 : y doit être un nombre fini',
  'autre monde : granulé z absent':
    'refus : autre environnement bassin : granulé 0 : z doit être un nombre fini',
  'autre monde : granulé vy absent':
    'refus : autre environnement bassin : granulé 0 : vy doit être un nombre fini',
  'autre monde : granulé age absent':
    'refus : autre environnement bassin : granulé 0 : age doit être un nombre fini',
  'autre monde : granulé floatY absent':
    'refus : autre environnement bassin : granulé 0 : floatY doit être un nombre fini',
  'autre monde : granulé floatTime absent':
    'refus : autre environnement bassin : granulé 0 : floatTime doit être un nombre fini',
  'autre monde : granulé restY absent':
    'refus : autre environnement bassin : granulé 0 : restY doit être un nombre fini',
  'autre monde : granulé id réel':
    'refus : autre environnement bassin : granulé 0 : id doit être un entier positif ou nul',
  'autre monde : granulé id ≥ nextFoodId':
    'refus : autre environnement bassin : granulé 0 : identifiant 1000000 ≥ nextFoodId',
  'autre monde : granulé hors de l’eau':
    'refus : autre environnement bassin : granulé 0 : position hors de l’eau',
  'autre monde : granulé floatY haut':
    'refus : autre environnement bassin : granulé 0 : floatY hors de l’eau',
  'autre monde : granulé restY haut':
    'refus : autre environnement bassin : granulé 0 : restY hors de [fond, floatY]',
  'autre monde : granulé vy positive':
    'refus : autre environnement bassin : granulé 0 : vy hors bornes',
  'autre monde : granulé vy rapide':
    'refus : autre environnement bassin : granulé 0 : vy hors bornes',
  'autre monde : granulé age négatif':
    'refus : autre environnement bassin : granulé 0 : age hors bornes',
  'autre monde : granulé floatTime 0':
    'refus : autre environnement bassin : granulé 0 : floatTime hors bornes',
  'autre monde : granulé ordre : id avant position':
    'refus : autre environnement bassin : granulé 0 : id doit être un entier positif ou nul',
  'autre monde : granulés en double':
    'refus : autre environnement bassin : granulé 1 : id doit être un entier positif ou nul',
  'autre monde : eggs texte': 'refus : autre environnement bassin : eggs doit être une liste',
  'autre monde : eggs vide': 'ok b566bf53 b7402541',
  'autre monde : eggs trop': 'refus : autre environnement bassin : trop d’œufs (31, 30 au plus)',
  'autre monde : œuf pas objet': 'refus : autre environnement bassin : œuf 0 : doit être un objet',
  'autre monde : œuf espèce sans œufs':
    'refus : autre environnement bassin : œuf 0 : espèce sans œufs (« neon »)',
  'autre monde : œuf espèce inconnue':
    'refus : autre environnement bassin : œuf 0 : espèce sans œufs (7)',
  'autre monde : œuf hors de l’eau':
    'refus : autre environnement bassin : œuf 0 : position hors de l’eau',
  'autre monde : œuf position texte':
    'refus : autre environnement bassin : œuf 0 : position hors de l’eau',
  'autre monde : œuf âge': 'refus : autre environnement bassin : œuf 0 : age hors de [0, 180[',
  'autre monde : œuf surface':
    'refus : autre environnement bassin : œuf 0 : surface inconnue (« toit »)',
  'autre monde : œufs valides': 'ok 48a0dc90 59a74428',
  'autre monde : maintenance texte':
    'refus : autre environnement bassin : maintenance doit être un objet',
  'autre monde : waterHistory texte':
    'refus : autre environnement bassin : waterHistory doit être un objet',
  'autre monde : journal texte': 'refus : autre environnement bassin : journal doit être un objet',
  'autre monde : firstTankPath texte':
    'refus : autre environnement bassin : firstTankPath doit être un objet',
  'autre monde : feeder texte': 'refus : autre environnement bassin : feeder doit être un objet',
  'autre monde : feeder valide':
    'refus : autre environnement bassin : distributeur impossible dans l’environnement bassin',
  'autre monde : feeder heures':
    'refus : autre environnement bassin : feeder.hours doit lister 1 à 4 heures distinctes dans [0, 23]',
  'autre monde : mortality true': 'ok 16f7ee6a 42f6206a',
  'autre monde : mortality false':
    'refus : autre environnement bassin : mortality doit valoir true (reçu : false)',
  'autre monde : mortality texte':
    'refus : autre environnement bassin : mortality doit valoir true (reçu : « oui »)',
  'autre monde : dead texte': 'refus : autre environnement bassin : dead doit être une liste',
  'autre monde : dead vide': 'ok b566bf53 b7402541',
  'autre monde : water texte': 'refus : autre environnement bassin : eau : doit être un objet',
  'autre monde : water sans pH': 'ok dadd31ea f19b20aa',
  'autre monde : water température':
    'refus : autre environnement bassin : eau : temperature doit être un nombre dans [0, 40]',
  'autre monde : ordre : seed, dimensions, tick, compteurs':
    'refus : autre environnement bassin : seed doit être un entier 32 bits non signé ; autre environnement bassin : dimensions non réglables dans l’environnement bassin ; autre environnement bassin : tick doit être un entier dans [0, 2147483648] ; autre environnement bassin : nextFishId doit être un entier 32 bits non signé ; autre environnement bassin : nextFoodId doit être un entier positif ou nul ; …',
  'autre monde : ordre : decor, careMode, current, fish, food':
    'refus : autre environnement bassin : decor doit être une liste ; autre environnement bassin : mode de bac inconnu (« x ») ; autre environnement bassin : force de courant inconnue (« x ») ; autre environnement bassin : fish doit être une liste ; autre environnement bassin : food doit être une liste',
  'autre monde : ordre : food, eggs, maintenance, waterHistory, journal':
    'refus : autre environnement bassin : food doit être une liste ; autre environnement bassin : eggs doit être une liste ; autre environnement bassin : maintenance doit être un objet ; autre environnement bassin : waterHistory doit être un objet ; autre environnement bassin : journal doit être un objet',
  'autre monde : ordre : journal, firstTankPath, feeder, mortality, dead, water':
    'refus : autre environnement bassin : journal doit être un objet ; autre environnement bassin : firstTankPath doit être un objet ; autre environnement bassin : feeder doit être un objet ; autre environnement bassin : mortality doit valoir true (reçu : « x ») ; autre environnement bassin : dead doit être une liste ; …',
  'autre monde : ordre : firstTankPath, feeder, mortality, dead, water':
    'refus : autre environnement bassin : firstTankPath doit être un objet ; autre environnement bassin : feeder doit être un objet ; autre environnement bassin : mortality doit valoir true (reçu : « x ») ; autre environnement bassin : dead doit être une liste ; autre environnement bassin : eau : doit être un objet',
  'bac : seed absente': 'refus : bac 0 : seed doit être un entier 32 bits non signé',
  'bac : seed négative': 'refus : bac 0 : seed doit être un entier 32 bits non signé',
  'bac : seed 2^32': 'refus : bac 0 : seed doit être un entier 32 bits non signé',
  'bac : seed texte': 'refus : bac 0 : seed doit être un entier 32 bits non signé',
  'bac : environnement inconnu': 'refus : bac 0 : environnement inconnu (« lune »)',
  'bac : environnement absent': 'refus : bac 0 : environnement inconnu (absente)',
  'bac : dimensions valides':
    'refus : bac 0 : décor : élément 3 : x hors du bac (reçu : 0.47, bornes ± 0.4) ; élément 4 : x hors du bac (reçu : -0.5, bornes ± 0.4) ; élément 9 : x hors du bac (reçu : 0.52, bornes ± 0.4) ; bac 0 : poisson 3 : position hors de la zone de nage ; bac 0 : poisson 8 : position hors de la zone de nage ; bac 0 : poisson 15 : position hors de la zone de nage ; bac 0 : poisson 17 : position hors de la zone de nage ; …',
  'bac : dimensions hors bornes':
    'refus : bac 0 : granulé 0 : position hors de l’eau ; bac 0 : granulé 1 : position hors de l’eau ; bac 0 : granulé 2 : position hors de l’eau ; bac 0 : granulé 3 : position hors de l’eau ; bac 0 : granulé 4 : position hors de l’eau',
  'bac : dimensions texte': 'refus : bac 0 : dimensions doit être un objet',
  'bac : dimensions incomplètes': 'refus : bac 0 : dimensions : depth doit être un nombre fini',
  'bac : dimensions infinies': 'refus : bac 0 : dimensions : depth doit être un nombre fini',
  'bac : shape rectangle': 'ok 065f762e 81430201',
  'bac : shape inconnue': 'refus : bac 0 : forme de bassin inconnue (« étoile »)',
  'bac : shape haricot': 'refus : bac 0 : forme non réglable dans l’environnement tropical',
  'bac : tick absent': 'refus : bac 0 : tick doit être un entier dans [0, 2147483648]',
  'bac : tick négatif': 'refus : bac 0 : tick doit être un entier dans [0, 2147483648]',
  'bac : tick 2^31': 'ok 0f552b33 504c2ef8',
  'bac : tick 2^31 + 1': 'refus : bac 0 : tick doit être un entier dans [0, 2147483648]',
  'bac : tick réel': 'refus : bac 0 : tick doit être un entier dans [0, 2147483648]',
  'bac : nextFishId absent': 'refus : bac 0 : nextFishId doit être un entier 32 bits non signé',
  'bac : nextFishId 2^32': 'refus : bac 0 : nextFishId doit être un entier 32 bits non signé',
  'bac : nextFoodId négatif':
    'refus : bac 0 : nextFoodId doit être un entier positif ou nul ; bac 0 : granulé 0 : identifiant 0 ≥ nextFoodId ; bac 0 : granulé 1 : identifiant 1 ≥ nextFoodId ; bac 0 : granulé 2 : identifiant 2 ≥ nextFoodId ; bac 0 : granulé 3 : identifiant 3 ≥ nextFoodId ; …',
  'bac : nextFoodId réel':
    'refus : bac 0 : nextFoodId doit être un entier positif ou nul ; bac 0 : granulé 3 : identifiant 3 ≥ nextFoodId ; bac 0 : granulé 4 : identifiant 4 ≥ nextFoodId',
  'bac : decor texte': 'refus : bac 0 : decor doit être une liste',
  'bac : decor trop long': 'refus : bac 0 : trop d’éléments de décor (65, 64 au plus)',
  'bac : decor vide': 'ok ecc4b657 9a245076',
  'bac : decor invalide':
    'refus : bac 0 : décor : élément 0 : kind inconnu : licorne ; élément 0 : x doit être un réel fini (reçu : undefined) ; élément 0 : z doit être un réel fini (reçu : undefined) ; élément 0 : rotation doit être un réel fini (reçu : undefined) ; élément 0 : scale doit être un réel fini (reçu : undefined) ; élément 0 : seed doit être un réel fini (reçu : undefined)',
  'bac : careMode decor': 'ok 65e53873 40698e46',
  'bac : careMode inconnu': 'refus : bac 0 : mode de bac inconnu (« libre »)',
  'bac : current fort': 'ok be86bbac 7f2c0461',
  'bac : current coupe': 'refus : bac 0 : force de courant inconnue (« coupe »)',
  'bac : current inconnu': 'refus : bac 0 : force de courant inconnue (7)',
  'bac : fish texte': 'refus : bac 0 : fish doit être une liste',
  'bac : fish vide': 'ok 53bae942 cad6781f',
  'bac : fish trop': 'refus : bac 0 : trop de poissons (999, 60 au plus)',
  'bac : poisson id absent': 'refus : bac 0 : poisson 0 : id doit être un entier 32 bits non signé',
  'bac : poisson pas objet': 'refus : bac 0 : poisson 0 : doit être un objet',
  'bac : poisson id réel': 'refus : bac 0 : poisson 0 : id doit être un entier 32 bits non signé',
  'bac : poisson espèce inconnue': 'refus : bac 0 : poisson 0 : espèce inconnue (« dragon »)',
  'bac : poisson espèce absente': 'refus : bac 0 : poisson 0 : espèce inconnue (absente)',
  'bac : poisson espèce d’un autre lieu':
    'refus : bac 0 : poisson 0 : l’espèce koi ne vit pas dans l’environnement tropical',
  'bac : poisson x absent': 'refus : bac 0 : poisson 0 : x doit être un nombre fini',
  'bac : poisson y absent': 'refus : bac 0 : poisson 0 : y doit être un nombre fini',
  'bac : poisson z absent': 'refus : bac 0 : poisson 0 : z doit être un nombre fini',
  'bac : poisson yaw absent': 'refus : bac 0 : poisson 0 : yaw doit être un nombre fini',
  'bac : poisson pitch absent': 'refus : bac 0 : poisson 0 : pitch doit être un nombre fini',
  'bac : poisson speed absent': 'refus : bac 0 : poisson 0 : speed doit être un nombre fini',
  'bac : poisson turn absent': 'refus : bac 0 : poisson 0 : turn doit être un nombre fini',
  'bac : poisson pitchTarget absent':
    'refus : bac 0 : poisson 0 : pitchTarget doit être un nombre fini',
  'bac : poisson phase absent': 'refus : bac 0 : poisson 0 : phase doit être un nombre fini',
  'bac : poisson ascent absent': 'refus : bac 0 : poisson 0 : ascent doit être un nombre fini',
  'bac : poisson hunger absent': 'refus : bac 0 : poisson 0 : hunger doit être un nombre fini',
  'bac : poisson rng absent': 'refus : bac 0 : poisson 0 : rng doit être un nombre fini',
  'bac : poisson px absent': 'refus : bac 0 : poisson 0 : px doit être un nombre fini',
  'bac : poisson py absent': 'refus : bac 0 : poisson 0 : py doit être un nombre fini',
  'bac : poisson pz absent': 'refus : bac 0 : poisson 0 : pz doit être un nombre fini',
  'bac : poisson pyaw absent': 'refus : bac 0 : poisson 0 : pyaw doit être un nombre fini',
  'bac : poisson ppitch absent': 'refus : bac 0 : poisson 0 : ppitch doit être un nombre fini',
  'bac : poisson pphase absent': 'refus : bac 0 : poisson 0 : pphase doit être un nombre fini',
  'bac : poisson x infini': 'refus : bac 0 : poisson 0 : x doit être un nombre fini',
  'bac : poisson y infini': 'refus : bac 0 : poisson 0 : y doit être un nombre fini',
  'bac : poisson z infini': 'refus : bac 0 : poisson 0 : z doit être un nombre fini',
  'bac : poisson yaw infini': 'refus : bac 0 : poisson 0 : yaw doit être un nombre fini',
  'bac : poisson pitch infini': 'refus : bac 0 : poisson 0 : pitch doit être un nombre fini',
  'bac : poisson speed infini': 'refus : bac 0 : poisson 0 : speed doit être un nombre fini',
  'bac : poisson turn infini': 'refus : bac 0 : poisson 0 : turn doit être un nombre fini',
  'bac : poisson pitchTarget infini':
    'refus : bac 0 : poisson 0 : pitchTarget doit être un nombre fini',
  'bac : poisson phase infini': 'refus : bac 0 : poisson 0 : phase doit être un nombre fini',
  'bac : poisson ascent infini': 'refus : bac 0 : poisson 0 : ascent doit être un nombre fini',
  'bac : poisson hunger infini': 'refus : bac 0 : poisson 0 : hunger doit être un nombre fini',
  'bac : poisson rng infini': 'refus : bac 0 : poisson 0 : rng doit être un nombre fini',
  'bac : poisson px infini': 'refus : bac 0 : poisson 0 : px doit être un nombre fini',
  'bac : poisson py infini': 'refus : bac 0 : poisson 0 : py doit être un nombre fini',
  'bac : poisson pz infini': 'refus : bac 0 : poisson 0 : pz doit être un nombre fini',
  'bac : poisson pyaw infini': 'refus : bac 0 : poisson 0 : pyaw doit être un nombre fini',
  'bac : poisson ppitch infini': 'refus : bac 0 : poisson 0 : ppitch doit être un nombre fini',
  'bac : poisson pphase infini': 'refus : bac 0 : poisson 0 : pphase doit être un nombre fini',
  'bac : poisson health absente': 'ok 065f762e 81430201',
  'bac : poisson health texte': 'refus : bac 0 : poisson 0 : health doit être un nombre fini',
  'bac : poisson health basse': 'refus : bac 0 : poisson 0 : health hors de [plancher, 1]',
  'bac : poisson health haute': 'refus : bac 0 : poisson 0 : health hors de [plancher, 1]',
  'bac : poisson x hors zone': 'refus : bac 0 : poisson 0 : position hors de la zone de nage',
  'bac : poisson px hors zone':
    'refus : bac 0 : poisson 0 : position précédente hors de la zone de nage',
  'bac : poisson yaw 4': 'refus : bac 0 : poisson 0 : yaw hors de [-π, π]',
  'bac : poisson yaw π': 'ok 6269593a 347708d5',
  'bac : poisson yaw π+ε': 'ok 27f2ea8b 5b39f67a',
  'bac : poisson yaw π+1e-11': 'refus : bac 0 : poisson 0 : yaw hors de [-π, π]',
  'bac : poisson pyaw 4': 'refus : bac 0 : poisson 0 : pyaw hors de [-π, π]',
  'bac : poisson pitch 3': 'refus : bac 0 : poisson 0 : pitch hors bornes',
  'bac : poisson ppitch 3': 'refus : bac 0 : poisson 0 : ppitch hors bornes',
  'bac : poisson pitchTarget 3': 'refus : bac 0 : poisson 0 : pitchTarget hors bornes',
  'bac : poisson speed 99': 'refus : bac 0 : poisson 0 : vitesse hors bornes',
  'bac : poisson turn 99': 'refus : bac 0 : poisson 0 : turn hors bornes',
  'bac : poisson phase -1': 'refus : bac 0 : poisson 0 : phase hors de [0, 2π]',
  'bac : poisson phase 7': 'refus : bac 0 : poisson 0 : phase hors de [0, 2π]',
  'bac : poisson pphase 7': 'refus : bac 0 : poisson 0 : pphase hors de [0, 2π]',
  'bac : poisson ascent -1': 'refus : bac 0 : poisson 0 : ascent hors bornes',
  'bac : poisson ascent 4000': 'refus : bac 0 : poisson 0 : ascent hors bornes',
  'bac : poisson hunger 2': 'refus : bac 0 : poisson 0 : hunger hors de [0, 1]',
  'bac : poisson rng réel': 'refus : bac 0 : poisson 0 : rng doit être un entier 32 bits non signé',
  'bac : poisson rng 2^32': 'refus : bac 0 : poisson 0 : rng doit être un entier 32 bits non signé',
  'bac : poisson ich 0': 'ok 72baf300 331ca603',
  'bac : poisson ich -1': 'refus : bac 0 : poisson 0 : ich hors de [0, 900]',
  'bac : poisson finRot 0': 'ok 9599249c ed6c013f',
  'bac : poisson finRot texte': 'refus : bac 0 : poisson 0 : finRot hors de [0, 1200]',
  'bac : poisson velvet 0': 'ok 8e0af244 df5efff7',
  'bac : poisson fungus 0': 'ok 579e6814 3ece08d7',
  'bac : poisson dropsy 0': 'ok fc024231 1eed39ec',
  'bac : poisson dropsy 1e9': 'refus : bac 0 : poisson 0 : dropsy hors de [0, 2400]',
  'bac : poisson growth 0': 'refus : bac 0 : poisson 0 : l’espèce neon n’a pas d’alevins',
  'bac : poisson growth -1': 'refus : bac 0 : poisson 0 : l’espèce neon n’a pas d’alevins',
  'bac : poisson ordre : id avant species':
    'refus : bac 0 : poisson 0 : id doit être un entier 32 bits non signé',
  'bac : poisson ordre : species avant x': 'refus : bac 0 : poisson 0 : espèce inconnue (« x »)',
  'bac : poisson ordre : x avant health': 'refus : bac 0 : poisson 0 : x doit être un nombre fini',
  'bac : poisson ordre : hunger avant health':
    'refus : bac 0 : poisson 0 : hunger doit être un nombre fini',
  'bac : poisson ordre : health avant rng':
    'refus : bac 0 : poisson 0 : health doit être un nombre fini',
  'bac : poisson ordre : pphase avant ich':
    'refus : bac 0 : poisson 0 : pphase doit être un nombre fini',
  'bac : poisson ordre : ich avant finRot': 'refus : bac 0 : poisson 0 : ich hors de [0, 900]',
  'bac : poisson ordre : dropsy avant growth':
    'refus : bac 0 : poisson 0 : dropsy hors de [0, 2400]',
  'bac : poisson ordre : growth avant x':
    'refus : bac 0 : poisson 0 : l’espèce neon n’a pas d’alevins',
  'bac : poisson ordre : x avant yaw':
    'refus : bac 0 : poisson 0 : position hors de la zone de nage',
  'bac : poisson ordre : hunger avant health (bornes)':
    'refus : bac 0 : poisson 0 : hunger hors de [0, 1]',
  'bac : poisson ordre : health avant rng (bornes)':
    'refus : bac 0 : poisson 0 : health hors de [plancher, 1]',
  'bac : poissons ids égaux': 'refus : bac 0 : poisson 1 : identifiants non strictement croissants',
  'bac : poisson id ≥ nextFishId':
    'refus : bac 0 : poisson 0 : identifiant 10000 ≥ nextFishId ; bac 0 : poisson 1 : identifiants non strictement croissants',
  'bac : poissons tous invalides':
    'refus : bac 0 : poisson 0 : doit être un objet ; bac 0 : poisson 1 : doit être un objet ; bac 0 : poisson 2 : doit être un objet ; bac 0 : poisson 3 : doit être un objet ; bac 0 : poisson 4 : doit être un objet ; …',
  'bac : food texte': 'refus : bac 0 : food doit être une liste',
  'bac : food vide': 'ok 4b42b16f 38a5ce9e',
  'bac : food trop': 'refus : bac 0 : trop de granulés (999, 60 au plus)',
  'bac : granulé pas objet': 'refus : bac 0 : granulé 0 : doit être un objet',
  'bac : granulé id absent': 'refus : bac 0 : granulé 0 : id doit être un nombre fini',
  'bac : granulé x absent': 'refus : bac 0 : granulé 0 : x doit être un nombre fini',
  'bac : granulé y absent': 'refus : bac 0 : granulé 0 : y doit être un nombre fini',
  'bac : granulé z absent': 'refus : bac 0 : granulé 0 : z doit être un nombre fini',
  'bac : granulé vy absent': 'refus : bac 0 : granulé 0 : vy doit être un nombre fini',
  'bac : granulé age absent': 'refus : bac 0 : granulé 0 : age doit être un nombre fini',
  'bac : granulé floatY absent': 'refus : bac 0 : granulé 0 : floatY doit être un nombre fini',
  'bac : granulé floatTime absent':
    'refus : bac 0 : granulé 0 : floatTime doit être un nombre fini',
  'bac : granulé restY absent': 'refus : bac 0 : granulé 0 : restY doit être un nombre fini',
  'bac : granulé id réel': 'refus : bac 0 : granulé 0 : id doit être un entier positif ou nul',
  'bac : granulé id ≥ nextFoodId': 'refus : bac 0 : granulé 0 : identifiant 1000000 ≥ nextFoodId',
  'bac : granulé hors de l’eau': 'refus : bac 0 : granulé 0 : position hors de l’eau',
  'bac : granulé floatY haut': 'refus : bac 0 : granulé 0 : floatY hors de l’eau',
  'bac : granulé restY haut': 'refus : bac 0 : granulé 0 : restY hors de [fond, floatY]',
  'bac : granulé vy positive': 'refus : bac 0 : granulé 0 : vy hors bornes',
  'bac : granulé vy rapide': 'refus : bac 0 : granulé 0 : vy hors bornes',
  'bac : granulé age négatif': 'refus : bac 0 : granulé 0 : age hors bornes',
  'bac : granulé floatTime 0': 'refus : bac 0 : granulé 0 : floatTime hors bornes',
  'bac : granulé ordre : id avant position':
    'refus : bac 0 : granulé 0 : id doit être un entier positif ou nul',
  'bac : granulés en double': 'refus : bac 0 : granulé 1 : id doit être un entier positif ou nul',
  'bac : eggs texte': 'refus : bac 0 : eggs doit être une liste',
  'bac : eggs vide': 'ok 065f762e 81430201',
  'bac : eggs trop': 'refus : bac 0 : trop d’œufs (31, 30 au plus)',
  'bac : œuf pas objet': 'refus : bac 0 : œuf 0 : doit être un objet',
  'bac : œuf espèce sans œufs': 'refus : bac 0 : œuf 0 : espèce sans œufs (« neon »)',
  'bac : œuf espèce inconnue': 'refus : bac 0 : œuf 0 : espèce sans œufs (7)',
  'bac : œuf hors de l’eau': 'refus : bac 0 : œuf 0 : position hors de l’eau',
  'bac : œuf position texte': 'refus : bac 0 : œuf 0 : position hors de l’eau',
  'bac : œuf âge': 'refus : bac 0 : œuf 0 : age hors de [0, 180[',
  'bac : œuf surface': 'refus : bac 0 : œuf 0 : surface inconnue (« toit »)',
  'bac : œufs valides': 'ok 33a5e2e3 166db29a',
  'bac : maintenance texte': 'refus : bac 0 : maintenance doit être un objet',
  'bac : waterHistory texte': 'refus : bac 0 : waterHistory doit être un objet',
  'bac : journal texte': 'refus : bac 0 : journal doit être un objet',
  'bac : firstTankPath texte': 'refus : bac 0 : firstTankPath doit être un objet',
  'bac : feeder texte': 'refus : bac 0 : feeder doit être un objet',
  'bac : feeder valide': 'ok 878e29a3 75f072b4',
  'bac : feeder heures':
    'refus : bac 0 : feeder.hours doit lister 1 à 4 heures distinctes dans [0, 23]',
  'bac : mortality true': 'ok 7c402817 462b7016',
  'bac : mortality false': 'refus : bac 0 : mortality doit valoir true (reçu : false)',
  'bac : mortality texte': 'refus : bac 0 : mortality doit valoir true (reçu : « oui »)',
  'bac : dead texte': 'refus : bac 0 : dead doit être une liste',
  'bac : dead vide': 'ok 065f762e 81430201',
  'bac : water texte': 'refus : bac 0 : eau : doit être un objet',
  'bac : water sans pH': 'ok cc637c2a 426c39f9',
  'bac : water température': 'refus : bac 0 : eau : temperature doit être un nombre dans [0, 40]',
  'bac : ordre : seed, dimensions, tick, compteurs':
    'refus : bac 0 : seed doit être un entier 32 bits non signé ; bac 0 : dimensions doit être un objet ; bac 0 : tick doit être un entier dans [0, 2147483648] ; bac 0 : nextFishId doit être un entier 32 bits non signé ; bac 0 : nextFoodId doit être un entier positif ou nul ; …',
  'bac : ordre : decor, careMode, current, fish, food':
    'refus : bac 0 : decor doit être une liste ; bac 0 : mode de bac inconnu (« x ») ; bac 0 : force de courant inconnue (« x ») ; bac 0 : fish doit être une liste ; bac 0 : food doit être une liste',
  'bac : ordre : food, eggs, maintenance, waterHistory, journal':
    'refus : bac 0 : food doit être une liste ; bac 0 : eggs doit être une liste ; bac 0 : maintenance doit être un objet ; bac 0 : waterHistory doit être un objet ; bac 0 : journal doit être un objet',
  'bac : ordre : journal, firstTankPath, feeder, mortality, dead, water':
    'refus : bac 0 : journal doit être un objet ; bac 0 : firstTankPath doit être un objet ; bac 0 : feeder doit être un objet ; bac 0 : mortality doit valoir true (reçu : « x ») ; bac 0 : dead doit être une liste ; …',
  'bac : ordre : firstTankPath, feeder, mortality, dead, water':
    'refus : bac 0 : firstTankPath doit être un objet ; bac 0 : feeder doit être un objet ; bac 0 : mortality doit valoir true (reçu : « x ») ; bac 0 : dead doit être une liste ; bac 0 : eau : doit être un objet',
  'riche : telle quelle': 'ok 0dc7fec5 4316d9bb',
  'riche : corps deadFor négatif': 'refus : corps 0 : deadFor hors de [0, 86400]',
  'riche : corps deadFor absent': 'refus : corps 0 : deadFor hors de [0, 86400]',
  'riche : corps id vivant': 'refus : corps 0 : identifiant 0 déjà porté par un animal vivant',
  'riche : corps espèce inconnue': 'refus : corps 0 : espèce inconnue (« dragon »)',
  'riche : corps pas objet': 'refus : corps 0 : doit être un objet',
  'riche : corps trop': 'refus : trop de corps (999, 60 au plus)',
  'riche : distributeur au bassin':
    'refus : autre environnement bassin : distributeur impossible dans l’environnement bassin',
  'riche : alevin d’une espèce à alevins': 'ok e50beb91 55b6ebcf',
  'riche : alevin d’une espèce sans alevins': 'refus : poisson 0 : l’espèce neon n’a pas d’alevins',
  'riche : alevin âge 1e9': 'refus : poisson 12 : growth hors de [0, 1200[',
  'riche : ich 1': 'ok 1bb34c86 754f78b0',
  'riche : sans eau': 'ok cce6ef1c 64caa4fd',
  'riche : trop de néons': 'refus : trop de neon (42, 40 au plus)',
  'riche : espèce au nom long': 'refus : poisson 0 : espèce inconnue (« xxxxxxxxxxxxxxxxxxxx… »)',
  'riche : espèce objet': 'refus : poisson 0 : espèce inconnue (object)',
  'riche : mode décor : espèce d’ailleurs': 'ok 7d5bc4e1 d0b15bb3',
  'schéma 2 : réelle': 'ok 065f762e 81430201',
  'schéma 2 : schéma 4': 'refus : version de sauvegarde inconnue (4, version 1, 2 ou 3 attendue)',
  'schéma 2 : seed': 'refus : seed doit être un entier 32 bits non signé',
  'schéma 2 : tick': 'refus : tick doit être un entier dans [0, 2147483648]',
  'schéma 2 : nextTankId': 'refus : nextTankId doit être un entier 32 bits non signé',
  'schéma 2 : selectedTankId texte': 'refus : selectedTankId doit être un entier 32 bits non signé',
  'schéma 2 : selectedTankId absent': 'ok 065f762e 81430201',
  'schéma 2 : selectedTankId inconnu': 'ok 065f762e 81430201',
  'schéma 2 : tanks texte': 'refus : tanks doit être une liste',
  'schéma 2 : tanks vide': 'refus : nombre de bacs hors de [1, 32] (0)',
  'schéma 2 : tanks trop': 'refus : nombre de bacs hors de [1, 32] (99)',
  'schéma 2 : bac pas objet': 'refus : bac 0 : doit être un objet',
  'schéma 2 : bac id': 'refus : bac 0 : id doit être un entier 32 bits non signé',
  'schéma 2 : bac nom vide': 'refus : bac 0 : name doit être un texte non vide',
  'schéma 2 : bac nom long': 'refus : bac 0 : name trop long (40 caractères au plus)',
  'schéma 2 : bac nom absent': 'refus : bac 0 : name doit être un texte non vide',
  'schéma 2 : bac world texte': 'refus : bac 0 : world doit être un objet',
  'schéma 2 : bac world invalide': 'refus : bac 0 : seed doit être un entier 32 bits non signé',
  'schéma 2 : bac place fausse':
    'refus : bac 0 : place doit valoir « piece » pour l’environnement tropical',
  'schéma 2 : bac place absente':
    'refus : bac 0 : place doit valoir « piece » pour l’environnement tropical',
  'schéma 2 : bac placement texte': 'refus : bac 0 : placement doit être un objet',
  'schéma 2 : format absent': 'refus : ce fichier n’est pas une sauvegarde aqfish',
  'schéma 2 : schéma 1 invalide': 'refus : environnement inconnu (« x »)',
  'schéma 2 : deux bacs au jardin':
    'refus : bac 2 : place doit valoir « piece » pour l’environnement paludarium',
  'schéma 2 : deux bassins au jardin': 'refus : un seul bac au jardin',
  'schéma 2 : placement au jardin': 'refus : bac 1 : placement interdit au jardin',
  'schéma 2 : world trop volumineux': 'refus : bac 0 : world trop volumineux (256 Kio au plus)',
  'schéma 2 : bac placement valide': 'ok 95775364 5178ae7b',
  'schéma 2 : bac placement niveau': 'refus : bac 0 : position-invalide',
  'schéma 2 : bac placement invalide':
    'refus : bac 0 : placement.supportId doit être null ou un entier 32 bits non signé ; bac 0 : placement.x et placement.z doivent être des mètres au centimètre ; bac 0 : placement.quarter doit être 0, 1, 2 ou 3 ; bac 0 : placement.level doit être un entier de 0 à 2',
  'schéma 2 : bac placement x seul':
    'refus : bac 0 : placement.x et placement.z doivent être des mètres au centimètre',
  'schéma 2 : bacs ids égaux': 'refus : bac 0 : identifiants non strictement croissants',
  'schéma 2 : bac id ≥ nextTankId': 'refus : bac 50 : identifiant ≥ nextTankId',
  'schéma 2 : furniture texte': 'refus : furniture doit être une liste',
  'schéma 2 : furniture sans compteur': 'refus : nextFurnitureId manquant',
  'schéma 2 : furniture valide': 'ok 1cca9cea a253bdbf',
  'schéma 2 : furniture vide': 'ok 065f762e 81430201',
  'schéma 2 : furniture trop': 'refus : trop de meubles (99, 24 au plus)',
  'schéma 2 : meuble pas objet': 'refus : meuble 0 : doit être un objet',
  'schéma 2 : meuble invalide':
    'refus : meuble 0 : id, kind (commode, etagere-bacs, etagere-animalerie), x, z ou quarter invalide',
  'schéma 2 : nextFurnitureId texte':
    'refus : nextFurnitureId doit être un entier 32 bits non signé',
  'schéma 2 : nextFurnitureId seul': 'ok 2d9e5dda 29fe324b',
  'schéma 2 : ordre : seed, tick, nextTankId, selectedTankId, settings':
    'refus : seed doit être un entier 32 bits non signé ; tick doit être un entier dans [0, 2147483648] ; nextTankId doit être un entier 32 bits non signé ; selectedTankId doit être un entier 32 bits non signé ; settings doit être un objet',
  'schéma 2 : ordre : settings, tanks, furniture, nextFurnitureId':
    'refus : settings doit être un objet ; tanks doit être une liste ; furniture doit être une liste ; nextFurnitureId doit être un entier 32 bits non signé',
  'schéma 2 : ordre : bac, puis compteur': 'refus : bac 0 : name doit être un texte non vide',
  'schéma 2 : settings absents': 'refus : settings doit être un objet',
  'schéma 2 : settings tableau': 'refus : settings doit être un objet',
  'schéma 2 : vitesse inconnue': 'refus : vitesse inconnue (3)',
  'schéma 2 : vitesse texte': 'refus : vitesse inconnue (« 1 »)',
  'schéma 2 : vitesse 0': 'ok 45f16239 dfe03c44',
  'schéma 2 : horloge absente':
    'refus : heure de l’horloge hors de [0, 24) ; durée de la journée hors de [60, 86400] s ; horloge : frozen doit être un booléen',
  'schéma 2 : horloge texte':
    'refus : heure de l’horloge hors de [0, 24) ; durée de la journée hors de [60, 86400] s ; horloge : frozen doit être un booléen',
  'schéma 2 : heure 24': 'refus : heure de l’horloge hors de [0, 24)',
  'schéma 2 : heure 23.99': 'ok 3f3a912e 677eeedf',
  'schéma 2 : heure -1': 'refus : heure de l’horloge hors de [0, 24)',
  'schéma 2 : journée 59': 'refus : durée de la journée hors de [60, 86400] s',
  'schéma 2 : journée 86400': 'ok ff9686b9 e44e62ce',
  'schéma 2 : frozen texte': 'refus : horloge : frozen doit être un booléen',
  'schéma 2 : foodStyle inconnu': 'refus : rendu des granulés inconnu (« cubes »)',
  'schéma 2 : foodStyle absent': 'ok 065f762e 81430201',
  'schéma 2 : room absente': 'ok 065f762e 81430201',
  'schéma 2 : room texte': 'refus : pièce : doit être un objet',
  'schéma 2 : room texte et vitesse': 'refus : vitesse inconnue (3) ; pièce : doit être un objet',
  'schéma 2 : room et horloge':
    'refus : heure de l’horloge hors de [0, 24) ; durée de la journée hors de [60, 86400] s ; horloge : frozen doit être un booléen ; pièce : doit être un objet',
  'schéma 2 : ordre : vitesse, heure, journée, frozen, foodStyle':
    'refus : vitesse inconnue (3) ; heure de l’horloge hors de [0, 24) ; durée de la journée hors de [60, 86400] s ; horloge : frozen doit être un booléen ; rendu des granulés inconnu (« x »)',
};

describe('caractérisation de la relecture des sauvegardes (#686, lot 5)', () => {
  it('chaque cas a un nom unique et un seul groupe', () => {
    expect(new Set(CASES.map(([name]) => name)).size).toBe(CASES.length);
    for (const [name] of CASES) {
      expect(GROUPS.filter((group) => name.startsWith(group))).toHaveLength(1);
    }
  });

  it('chaque cas a un résultat attendu', () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(CASES.map(([name]) => name).sort());
  });

  // Un test par groupe de cas : plusieurs centaines de relectures, trop pour un seul test
  // sous le délai de 5 s de la CI.
  for (const group of GROUPS) {
    it(`résultats identiques (${group}) : messages exacts, résultats acceptés au JSON près`, () => {
      const actual: Record<string, string> = {};
      const expected: Record<string, string> = {};
      for (const [name, base, mutation] of CASES.filter(([n]) => n.startsWith(group))) {
        actual[name] = outcome(base, mutation);
        expected[name] = EXPECTED[name] as string;
      }
      expect(actual).toEqual(expected);
    }, 30_000);
  }

  it('textes de premier niveau : non-objets, JSON invalide, schéma 1 migré', () => {
    for (const text of ['', 'null', '3', '"x"', '[]', '{', JSON.stringify({ format: 'aqfish' })]) {
      expect(parseWorld(text).ok).toBe(false);
      expect(parseSave(text).ok).toBe(false);
    }
    const migrated = parseSave(JSON.stringify(TROPICAL));
    expect(migrated.ok && migrated.schema).toBe(1);
    expect(migrateSchema1).toBeTypeOf('function');
  });
});
