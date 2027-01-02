import { isBirthTime } from './aging';
import { acceptsSavedSpecies, type CareMode } from './care-mode';
import { DISEASES } from './diseases';
import { environmentWater, placeEnvironment, type EnvironmentId, type Place } from './environment';
import {
  EGG_HATCH_TIME,
  EGG_SURFACES,
  hatchesToFry,
  isEggAge,
  laysEggs,
  MAX_EGGS,
  type Egg,
  type EggSurface,
} from './eggs';
import { FOOD_MAX_FLOAT_SECONDS, FOOD_MIN_FLOAT_SECONDS, MAX_FOOD } from './food';
import type { FoodPellet } from './food';
import { isDeficiencyValue } from './food-deficiency';
import { DEFAULT_FOOD_KIND, isFoodKind } from './food-kind';
import { MAX_FOOD_SINK_SPEED } from './food-kind-catalog';
import { steepestDive } from './floor-dig';
import { FRY_GROWTH_TIME, hasFry, isFryAge } from './fry';
import { HEALTH_FLOOR, HEALTH_START } from './health-scale';
import { DEAD_MAX_AGE, isDeadAge, type DeadAnimal } from './mortality';
import { LOITER_KEYS, LOITERERS } from './pocket-exit';
import { isSpeciesId, MAX_TOTAL_FISH } from './population';
import { fitFormerBounds } from './save-former-margins';
import {
  field,
  finiteNumber,
  firstProblemOf,
  insideBox,
  isIntegerIn,
  isNumberIn,
  isRecord,
  isUint32,
  numberIn,
  optional,
  own,
  readList,
  uint32,
  type FieldRule,
  type ListRule,
  type Rule,
} from './save-schema';
import {
  describedValue,
  problemIn,
  saveProblem,
  uint32Problem,
  type SaveProblem,
  type SaveProblemKey,
} from './save-problem-text';
import { isColonySpecies } from './shrimp-colony';
import { SPECIES, type SpeciesId } from './species';
import type { Fish } from './swimmer';
import type { Box3 } from './tank';
import { boundsFor } from './world';
import type { Entity } from './world-types';

/**
 * Animaux et granulés d'une sauvegarde (`sim/save.ts`) : poissons, corps, granulés et œufs,
 * relus par des règles déclaratives (`sim/save-schema.ts`) dans l'ordre historique des
 * contrôles. Chaque élément invalide ajoute un problème décrit (#1088), préfixé de son rang.
 */

/** Élément relu, ou le premier problème qui l'écarte (un problème décrit n'est pas un texte). */
type Parsed<T> = { readonly value: T } | { readonly problem: SaveProblem };

/** Problème d'un objet attendu. */
const NOT_OBJECT = saveProblem('item.notObject');

/** Problème d'un champ `key` qui doit être un nombre fini. */
function finiteProblem(key: string): SaveProblem {
  return fieldProblem('field.finite', key);
}

/** Problème `problemKey` d'un champ `key` (« yaw hors de [-π, π] »…). */
function fieldProblem(problemKey: SaveProblemKey, key: string): SaveProblem {
  return saveProblem(problemKey, { field: key });
}

/** Position d'un granulé ou d'un œuf hors de l'eau. */
const OUT_OF_WATER = saveProblem('animal.outOfWater');

/** Tolérance sur les bornes angulaires et de vitesse. */
const VALUE_EPSILON = 1e-12;
/**
 * Durée maximale acceptée pour le temps de remontée d'un poisson et l'âge d'un granulé, en
 * secondes : bien au-delà des valeurs atteintes (un granulé disparaît avant 1 min).
 */
const MAX_DURATION_SECONDS = 3600;

/** Champs numériques d'un poisson, dans l'ordre d'écriture. */
export const FISH_NUMBER_KEYS = [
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
] as const;

/** Champs numériques d'un granulé, dans l'ordre d'écriture. */
export const FOOD_NUMBER_KEYS = [
  'id',
  'x',
  'y',
  'z',
  'vy',
  'age',
  'floatY',
  'floatTime',
  'restY',
] as const;

/** Contexte de lecture des animaux d'un monde (poissons vivants et corps). */
export interface AnimalContext {
  readonly place: Place;
  readonly nextFishId: unknown;
  readonly careMode: CareMode | undefined;
}

/**
 * Corps d'une sauvegarde (#582) : liste facultative de poissons enregistrés (mêmes règles que
 * `fish`) portant chacun un âge `deadFor` valide (`isDeadAge`).
 */
export function parseDeadList(
  value: unknown,
  context: AnimalContext,
  living: readonly { readonly id: number }[],
  problems: SaveProblem[],
): DeadAnimal[] {
  if (value === undefined) {
    return [];
  }
  const before = problems.length;
  const bodies = parseFishList(value, context, problems, DEAD_LIST);
  if (problems.length > before) {
    return [];
  }
  // `netTarget` et `removeDeadInPlace` travaillent par identifiant (#615) : un corps ne peut
  // pas porter celui d'un animal vivant.
  const livingIds = new Set(living.map((animal) => animal.id));
  const dead: DeadAnimal[] = [];
  (value as unknown[]).forEach((item, i) => {
    const age = own(item as Record<string, unknown>, 'deadFor');
    const bodyProblem = (problem: SaveProblem): void => {
      problems.push(problemIn('in.body', problem, { index: i }));
    };
    if (!isDeadAge(age)) {
      bodyProblem(saveProblem('field.upTo', { field: 'deadFor', max: DEAD_MAX_AGE }));
      return;
    }
    if (livingIds.has(bodies[i].id)) {
      bodyProblem(saveProblem('ids.usedByLiving', { id: bodies[i].id }));
      return;
    }
    const cause = own(item as Record<string, unknown>, 'cause');
    if (cause !== undefined && cause !== 'vieillesse') {
      bodyProblem(saveProblem('body.unknownCause', { value: describedValue(cause) }));
      return;
    }
    dead.push({ ...bodies[i], deadFor: age, ...(cause === undefined ? {} : { cause }) });
  });
  return dead;
}

/** Liste d'animaux enregistrés : règle de la liste et nom d'un élément dans les messages. */
interface AnimalListRule extends ListRule {
  /** Préfixe des problèmes d'un élément (« poisson 0 : … », « corps 0 : … »). */
  readonly item: SaveProblemKey;
  /**
   * Identifiants strictement croissants exigés (poissons) ; sinon seulement distincts : les
   * corps sont dans l'ordre des décès, pas des identifiants (#857).
   */
  readonly ordered: boolean;
}

const ORDER_PROBLEM = saveProblem('ids.notIncreasing');
const DUPLICATE_PROBLEM = saveProblem('ids.duplicate');

const FISH_LIST: AnimalListRule = {
  key: 'fish',
  item: 'in.fish',
  ordered: true,
  max: MAX_TOTAL_FISH,
  countMessage: (count) => saveProblem('fish.tooMany', { count, max: MAX_TOTAL_FISH }),
};

/** Corps (#582) : mêmes règles que `fish`, problèmes signalés comme tels (#717). */
const DEAD_LIST: AnimalListRule = {
  key: 'dead',
  item: 'in.body',
  ordered: false,
  max: MAX_TOTAL_FISH,
  countMessage: (count) => saveProblem('body.tooMany', { count, max: MAX_TOTAL_FISH }),
};

export function parseFishList(
  value: unknown,
  context: AnimalContext,
  problems: SaveProblem[],
  rule: AnimalListRule = FISH_LIST,
): Entity[] {
  const items = readList(value, rule, problems);
  if (items === null) {
    return [];
  }
  const fishes: Entity[] = [];
  const counts = new Map<SpeciesId, number>();
  let previousId = -1;
  const seen = new Set<number>();
  items.forEach((item: unknown, i) => {
    const itemProblem = (problem: SaveProblem): void => {
      problems.push(problemIn(rule.item, problem, { index: i }));
    };
    const parsed = parseFish(item, context);
    if ('problem' in parsed) {
      itemProblem(parsed.problem);
      return;
    }
    const fish = parsed.value;
    if (rule.ordered ? fish.id <= previousId : seen.has(fish.id)) {
      itemProblem(rule.ordered ? ORDER_PROBLEM : DUPLICATE_PROBLEM);
    }
    seen.add(fish.id);
    if (typeof context.nextFishId === 'number' && fish.id >= context.nextFishId) {
      itemProblem(saveProblem('ids.idAtLeastCounter', { id: fish.id, counter: 'nextFishId' }));
    }
    previousId = fish.id;
    counts.set(fish.species, (counts.get(fish.species) ?? 0) + 1);
    fishes.push(fish);
  });
  for (const [species, count] of counts) {
    if (count > SPECIES[species].maxPopulation) {
      problems.push(
        saveProblem('fish.tooManyOfSpecies', {
          species,
          count,
          max: SPECIES[species].maxPopulation,
        }),
      );
    }
  }
  return fishes;
}

/** Identité d'un poisson : identifiant, espèce connue et admise dans le bac. */
function fishIdentityRules(
  environment: EnvironmentId,
  careMode: CareMode | undefined,
): readonly FieldRule[] {
  return [
    field('id', uint32, uint32Problem('id')),
    field('species', isSpeciesId, (v) =>
      saveProblem('fish.unknownSpecies', { value: describedValue(v) }),
    ),
    field(
      'species',
      (v) => acceptsSavedSpecies(environment, careMode, v as SpeciesId),
      (v) => saveProblem('fish.wrongEnvironment', { species: v as string, environment }),
    ),
  ];
}

/**
 * Champs numériques d'un poisson, puis sa santé (issue #208) juste après la faim : facultative,
 * une sauvegarde antérieure n'en a pas (animal en pleine santé).
 */
const FISH_FIELD_RULES: readonly FieldRule[] = FISH_NUMBER_KEYS.flatMap((key) => {
  const rule = field(key, finiteNumber, finiteProblem(key));
  return key === 'hunger'
    ? [rule, field('health', optional(finiteNumber), finiteProblem('health'))]
    : [rule];
});

/** Poisson relu, ou son premier problème. */
function parseFish(item: unknown, context: AnimalContext): Parsed<Entity> {
  if (!isRecord(item)) {
    return { problem: NOT_OBJECT };
  }
  const environment = placeEnvironment(context.place);
  const problem =
    firstProblemOf(item, fishIdentityRules(environment, context.careMode)) ??
    firstProblemOf(item, FISH_FIELD_RULES);
  if (problem !== null) {
    return { problem };
  }
  const species = own(item, 'species') as SpeciesId;
  const fish: Record<string, number | string> = {
    id: own(item, 'id') as number,
    kind: 'fish',
    species,
  };
  for (const key of FISH_NUMBER_KEYS) {
    fish[key] = own(item, key) as number;
    if (key === 'hunger') {
      fish['health'] = (own(item, 'health') as number | undefined) ?? HEALTH_START;
    }
  }
  const extra =
    readDiseases(item, fish, environment) ??
    readGrowth(item, fish) ??
    readBirth(item, fish) ??
    readDeficiency(item, fish) ??
    readLoiter(item, fish);
  if (extra !== null) {
    return { problem: extra };
  }
  const f = fitFormerBounds(fish as unknown as Fish, context.place);
  const range = firstProblemOf(f, fishRangeRules(species, context.place));
  return range === null ? { value: f } : { problem: range };
}

/**
 * Maladies (table `DISEASES`, issues #360, #485, #532, #548, #562) : facultatives, absentes
 * pour un animal sain et dans toute sauvegarde antérieure ; présente, progression dans
 * [0, max]. Ignorée (sauvegarde modifiée à la main) pour un animal qui ne l'attrape pas ici
 * (#368). Renvoie le premier problème, ou `null`.
 */
function readDiseases(
  item: Record<string, unknown>,
  fish: Record<string, number | string>,
  environment: EnvironmentId,
): SaveProblem | null {
  const species = fish['species'] as SpeciesId;
  for (const disease of DISEASES) {
    const progress = own(item, disease.field);
    if (progress === undefined) {
      continue;
    }
    if (!disease.isProgress(progress)) {
      return saveProblem('field.upTo', { field: disease.field, max: disease.max });
    }
    if (disease.catches(species, environment)) {
      fish[disease.field] = progress;
    }
  }
  return null;
}

/**
 * Alevin (issue #459) : facultatif, absent pour un adulte et dans toute sauvegarde
 * antérieure ; présent, âge dans [0, FRY_GROWTH_TIME), pour une espèce vivipare ou ovipare
 * (alevin éclos d'un œuf, issue #478) ou en colonie (jeune crevette, #836) seulement. Renvoie
 * le problème, ou `null`.
 */
function readGrowth(
  item: Record<string, unknown>,
  fish: Record<string, number | string>,
): SaveProblem | null {
  const growth = own(item, 'growth');
  if (growth === undefined) {
    return null;
  }
  const species = fish['species'] as SpeciesId;
  if (!hasFry(species) && !hatchesToFry(species) && !isColonySpecies(species)) {
    return saveProblem('fish.noFry', { species });
  }
  if (!isFryAge(growth)) {
    return saveProblem('field.below', { field: 'growth', max: FRY_GROWTH_TIME });
  }
  fish['growth'] = growth;
  return null;
}

/**
 * Naissance (issue #857) : facultative, absente pour un animal du monde neuf et dans toute
 * sauvegarde antérieure (âge tiré de la graine, `birthTime`) ; présente, nombre fini.
 */
function readBirth(
  item: Record<string, unknown>,
  fish: Record<string, number | string>,
): SaveProblem | null {
  const bornAt = own(item, 'bornAt');
  if (bornAt === undefined) {
    return null;
  }
  if (!isBirthTime(bornAt)) {
    return finiteProblem('bornAt');
  }
  fish['bornAt'] = bornAt;
  return null;
}

/**
 * Carence alimentaire (issue #943, `sim/food-deficiency.ts`) : facultative, absente pour un
 * animal bien nourri et dans toute sauvegarde antérieure ; présente, nombre dans [0, 1].
 */
function readDeficiency(
  item: Record<string, unknown>,
  fish: Record<string, number | string>,
): SaveProblem | null {
  const deficiency = own(item, 'deficiency');
  if (deficiency === undefined) {
    return null;
  }
  if (!isDeficiencyValue(deficiency)) {
    return saveProblem('field.upTo', { field: 'deficiency', max: 1 });
  }
  fish['deficiency'] = deficiency;
  return null;
}

/**
 * Attente avant de quitter une poche (issue #424, `sim/pocket-exit.ts`) : facultative, absente
 * de toute sauvegarde antérieure ; présente, trois nombres finis. Ignorée pour une espèce qui n'en
 * a pas (sauvegarde modifiée à la main), ou s'il en manque un : l'attente repart alors de zéro.
 */
function readLoiter(
  item: Record<string, unknown>,
  fish: Record<string, number | string>,
): SaveProblem | null {
  const values = LOITER_KEYS.map((key) => own(item, key));
  if (values.includes(undefined) || !LOITERERS.has(fish['species'] as SpeciesId)) {
    return null;
  }
  for (const [i, key] of LOITER_KEYS.entries()) {
    const value = values[i];
    if (!finiteNumber(value)) {
      return finiteProblem(key);
    }
    fish[key] = value as number;
  }
  return null;
}

/** Bornes d'un poisson de l'espèce dans le lieu, contrôlées dans cet ordre. */
function fishRangeRules(species: SpeciesId, place: Place): readonly Rule<Fish>[] {
  const def = SPECIES[species];
  const hard = boundsFor(species, place).hard;
  const pitch = numberIn(-steepestDive(def), def.maxPitch, VALUE_EPSILON);
  const angle = numberIn(-Math.PI, Math.PI, VALUE_EPSILON);
  const phase = numberIn(0, 2 * Math.PI);
  return [
    { valid: (f) => insideBox(hard, f.x, f.y, f.z), message: saveProblem('fish.position') },
    {
      valid: (f) => insideBox(hard, f.px, f.py, f.pz),
      message: saveProblem('fish.previousPosition'),
    },
    { valid: (f) => angle(f.yaw), message: fieldProblem('field.angle', 'yaw') },
    { valid: (f) => angle(f.pyaw), message: fieldProblem('field.angle', 'pyaw') },
    { valid: (f) => pitch(f.pitch), message: fieldProblem('field.outOfBounds', 'pitch') },
    { valid: (f) => pitch(f.ppitch), message: fieldProblem('field.outOfBounds', 'ppitch') },
    {
      valid: (f) => pitch(f.pitchTarget),
      message: fieldProblem('field.outOfBounds', 'pitchTarget'),
    },
    {
      valid: (f) => isNumberIn(f.speed, def.minSpeed, def.maxSpeed, VALUE_EPSILON),
      message: saveProblem('fish.speed'),
    },
    {
      valid: (f) => isNumberIn(f.turn, -def.wanderTurnRate, def.wanderTurnRate, VALUE_EPSILON),
      message: fieldProblem('field.outOfBounds', 'turn'),
    },
    { valid: (f) => phase(f.phase), message: fieldProblem('field.phase', 'phase') },
    { valid: (f) => phase(f.pphase), message: fieldProblem('field.phase', 'pphase') },
    {
      valid: (f) => isNumberIn(f.ascent, 0, MAX_DURATION_SECONDS),
      message: fieldProblem('field.outOfBounds', 'ascent'),
    },
    {
      valid: (f) => isNumberIn(f.hunger, 0, 1),
      message: saveProblem('field.upTo', { field: 'hunger', max: 1 }),
    },
    {
      valid: (f) => isNumberIn(f.health, HEALTH_FLOOR, 1),
      message: saveProblem('fish.health'),
    },
    { valid: (f) => isUint32(f.rng), message: uint32Problem('rng') },
  ];
}

const FOOD_LIST: ListRule = {
  key: 'food',
  max: MAX_FOOD,
  countMessage: (count) => saveProblem('food.tooMany', { count, max: MAX_FOOD }),
};

/** Champs numériques d'un granulé. */
const FOOD_FIELD_RULES: readonly FieldRule[] = FOOD_NUMBER_KEYS.map((key) =>
  field(key, finiteNumber, finiteProblem(key)),
);

/** Bornes d'un granulé, après l'identifiant `previousId` du granulé précédent. */
function foodRangeRules(
  water: Box3,
  previousId: number,
  nextFoodId: unknown,
): readonly Rule<FoodPellet>[] {
  return [
    {
      valid: (p) => isIntegerIn(p.id, 0, Number.MAX_SAFE_INTEGER),
      message: saveProblem('field.nonNegative', { field: 'id' }),
    },
    { valid: (p) => p.id > previousId, message: ORDER_PROBLEM },
    {
      valid: (p) => typeof nextFoodId !== 'number' || p.id < nextFoodId,
      message: (p) => saveProblem('ids.idAtLeastCounter', { id: p.id, counter: 'nextFoodId' }),
    },
    { valid: (p) => insideBox(water, p.x, p.y, p.z), message: OUT_OF_WATER },
    {
      valid: (p) => isNumberIn(p.floatY, water.minY, water.maxY),
      message: fieldProblem('field.outOfWater', 'floatY'),
    },
    {
      valid: (p) => isNumberIn(p.restY, water.minY, p.floatY),
      message: saveProblem('food.restY'),
    },
    {
      valid: (p) => isNumberIn(p.vy, -MAX_FOOD_SINK_SPEED, 0),
      message: fieldProblem('field.outOfBounds', 'vy'),
    },
    {
      valid: (p) => isNumberIn(p.age, 0, MAX_DURATION_SECONDS),
      message: fieldProblem('field.outOfBounds', 'age'),
    },
    {
      valid: (p) => isNumberIn(p.floatTime, FOOD_MIN_FLOAT_SECONDS, FOOD_MAX_FLOAT_SECONDS),
      message: fieldProblem('field.outOfBounds', 'floatTime'),
    },
  ];
}

export function parseFoodList(
  value: unknown,
  place: Place,
  nextFoodId: unknown,
  problems: SaveProblem[],
): FoodPellet[] {
  const items = readList(value, FOOD_LIST, problems);
  if (items === null) {
    return [];
  }
  const water = environmentWater(place);
  const food: FoodPellet[] = [];
  let previousId = -1;
  items.forEach((item: unknown, i) => {
    const parsed = parsePellet(item, water, previousId, nextFoodId);
    if ('problem' in parsed) {
      problems.push(problemIn('in.pellet', parsed.problem, { index: i }));
      return;
    }
    const pellet = parsed.value;
    previousId = pellet.id;
    food.push(pellet);
  });
  return food;
}

/** Granulé relu (champs connus seulement), ou son premier problème. */
function parsePellet(
  item: unknown,
  water: Box3,
  previousId: number,
  nextFoodId: unknown,
): Parsed<FoodPellet> {
  if (!isRecord(item)) {
    return { problem: NOT_OBJECT };
  }
  const problem = firstProblemOf(item, FOOD_FIELD_RULES);
  if (problem !== null) {
    return { problem };
  }
  const pellet: Record<string, unknown> = {};
  for (const key of FOOD_NUMBER_KEYS) {
    pellet[key] = own(item, key) as number;
  }
  // Type de nourriture (issue #892, ADR 0192) : absent (sauvegarde d'avant) = paillettes.
  const kind = own(item, 'kind');
  if (kind !== undefined && !isFoodKind(kind)) {
    return { problem: fieldProblem('field.unknown', 'kind') };
  }
  if (kind !== undefined && kind !== DEFAULT_FOOD_KIND) {
    pellet['kind'] = kind;
  }
  const p = pellet as unknown as FoodPellet;
  const range = firstProblemOf(p, foodRangeRules(water, previousId, nextFoodId));
  return range === null ? { value: p } : { problem: range };
}

const EGG_LIST: ListRule = {
  key: 'eggs',
  max: MAX_EGGS,
  countMessage: (count) => saveProblem('egg.tooMany', { count, max: MAX_EGGS }),
};

/** Œuf d'une espèce ovipare, dans l'eau, d'âge et de surface valides. */
function eggRules(water: Box3): readonly FieldRule[] {
  return [
    field(
      'species',
      (v) => isSpeciesId(v) && laysEggs(v),
      (v) => saveProblem('egg.species', { value: describedValue(v) }),
    ),
    {
      valid: (egg) => {
        const [x, y, z] = [own(egg, 'x'), own(egg, 'y'), own(egg, 'z')];
        return (
          typeof x === 'number' &&
          typeof y === 'number' &&
          typeof z === 'number' &&
          insideBox(water, x, y, z)
        );
      },
      message: OUT_OF_WATER,
    },
    field('age', isEggAge, saveProblem('field.below', { field: 'age', max: EGG_HATCH_TIME })),
    field(
      'surface',
      (v) => EGG_SURFACES.includes(v as EggSurface),
      (v) => saveProblem('egg.unknownSurface', { value: describedValue(v) }),
    ),
  ];
}

/**
 * Œufs d'une sauvegarde (issue #478) : absents, aucun ; présents, une liste d'au plus
 * `MAX_EGGS` œufs d'une espèce ovipare, dans l'eau, d'âge dans [0, `EGG_HATCH_TIME`), sur une
 * surface connue. Seuls les champs connus sont copiés.
 */
export function parseEggList(value: unknown, place: Place, problems: SaveProblem[]): Egg[] {
  if (value === undefined) {
    return [];
  }
  const items = readList(value, EGG_LIST, problems);
  if (items === null) {
    return [];
  }
  const rules = eggRules(environmentWater(place));
  const eggs: Egg[] = [];
  items.forEach((item: unknown, i) => {
    const problem = isRecord(item) ? firstProblemOf(item, rules) : NOT_OBJECT;
    if (problem !== null) {
      problems.push(problemIn('in.egg', problem, { index: i }));
      return;
    }
    const egg = item as Record<string, unknown>;
    eggs.push({
      species: own(egg, 'species') as SpeciesId,
      x: own(egg, 'x') as number,
      y: own(egg, 'y') as number,
      z: own(egg, 'z') as number,
      age: own(egg, 'age') as number,
      surface: own(egg, 'surface') as EggSurface,
    });
  });
  return eggs;
}
