import type {
  ClassroomScenario,
  ScenarioCondition,
  ScenarioStartTank,
  ScenarioStep,
} from './classroom-scenario';
import { isEnvironmentId, livesIn } from './environment';
import { isMaintenanceTask } from './maintenance';
import { isSpeciesId, MAX_TOTAL_FISH } from './population';
import { isScenarioLevel } from './scenario-level';
import { scenarioProblem, type ScenarioProblem } from './scenario-validation';
import { isCurrentLevel } from './water-current';
import { isNestGoal } from './scenario-bubble-nest';
import { isPlantSpeciesId } from './plant-species';
import { MAX_CONCENTRATIONS } from './water-units';

/**
 * Import d'un scénario guidé depuis un fichier JSON (#1194, ADR 0214) : un enseignant fournit le
 * sien sans modifier le code. Le fichier est une **donnée non fiable** : sa forme est vérifiée
 * champ par champ (types, champs inconnus, longueurs, valeurs connues), puis le scénario passe
 * par `validateScenario` (conditions atteignables et fausses au départ, bac de départ dans les
 * bornes). Chaque refus porte un code, le chemin du champ fautif et un détail structuré, sans
 * texte : l'interface compose le message dans sa langue (#1204). Les textes sont gardés tels
 * quels : l'interface les affiche en texte, jamais en HTML. Pur, ne lève jamais.
 */

/**
 * Taille maximale d'un fichier de scénario, en caractères (les scénarios proposés font moins de
 * 6 000).
 */
export const MAX_SCENARIO_FILE_CHARS = 64_000;

/** Nombre maximal de consignes d'un scénario importé. */
export const MAX_IMPORTED_STEPS = 12;

/** Nombre maximal d'espèces dans la population de départ. */
const MAX_POPULATION_ENTRIES = 20;

/** Longueurs maximales des textes, en caractères. */
export const MAX_TEXT_LENGTHS = {
  id: 40,
  title: 120,
  goal: 400,
  conclusion: 600,
  action: 400,
  why: 600,
  hint: 300,
} as const;

/** Identifiant de scénario ou de consigne : minuscules, chiffres et tirets. */
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Raison d'un refus. */
export type ScenarioImportCode =
  | 'too-large'
  | 'invalid-json'
  | 'wrong-type'
  | 'missing-field'
  | 'unknown-field'
  | 'empty-text'
  | 'text-too-long'
  | 'invalid-id'
  | 'unknown-value'
  | 'unknown-condition'
  | 'too-many-items'
  | 'invalid-scenario';

/** Type attendu d'une valeur. */
export type ScenarioImportExpected = 'number' | 'boolean' | 'text' | 'object' | 'list';

/** Liste fermée d'une valeur refusée car inconnue. */
export type ScenarioImportList =
  | 'species'
  | 'environment'
  | 'compound'
  | 'maintenance-task'
  | 'current-level'
  | 'nest-phase'
  | 'level'
  | 'plant-species';

/**
 * Précision d'un refus, sans texte (#1204) : les valeurs `received` sont recopiées du fichier
 * (40 caractères au plus) et affichées en texte.
 */
export type ScenarioImportDetail =
  | { readonly kind: 'none' }
  | { readonly kind: 'expected'; readonly expected: ScenarioImportExpected }
  | { readonly kind: 'integer'; readonly min: number; readonly max: number }
  | { readonly kind: 'max-chars'; readonly max: number; readonly received: number }
  | { readonly kind: 'max-items'; readonly max: number; readonly received: number }
  | { readonly kind: 'unknown'; readonly list: ScenarioImportList; readonly received: string }
  | { readonly kind: 'foreign-species'; readonly species: string; readonly environment: string }
  | { readonly kind: 'unknown-condition'; readonly received: string }
  | { readonly kind: 'scenario'; readonly problem: ScenarioProblem };

/** Refus : code, chemin du champ (`steps[2].condition.kind`, vide pour le fichier) et détail. */
export interface ScenarioImportError {
  readonly code: ScenarioImportCode;
  readonly path: string;
  readonly detail: ScenarioImportDetail;
}

/** Aucune précision. */
const NONE: ScenarioImportDetail = { kind: 'none' };

/** Résultat de `parseScenario`. */
export type ScenarioImport =
  | { readonly ok: true; readonly scenario: ClassroomScenario }
  | { readonly ok: false; readonly error: ScenarioImportError };

/** Vérification d'une valeur au chemin `path` : `null` si elle est acceptée. */
type Check = (value: unknown, path: string) => ScenarioImportError | null;

/** Règle d'un champ : sa vérification, et s'il peut manquer. */
interface FieldRule {
  readonly check: Check;
  readonly optional?: true;
}

function refuse(
  code: ScenarioImportCode,
  path: string,
  detail: ScenarioImportDetail,
): ScenarioImportError {
  return { code, path, detail };
}

function expected(type: ScenarioImportExpected): ScenarioImportDetail {
  return { kind: 'expected', expected: type };
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isNumber: Check = (value, path) =>
  typeof value === 'number' && Number.isFinite(value)
    ? null
    : refuse('wrong-type', path, expected('number'));

const isBoolean: Check = (value, path) =>
  typeof value === 'boolean' ? null : refuse('wrong-type', path, expected('boolean'));

/** Texte non vide d'au plus `max` caractères. */
function text(max: number): Check {
  return (value, path) => {
    if (typeof value !== 'string') {
      return refuse('wrong-type', path, expected('text'));
    }
    if (value.trim() === '') {
      return refuse('empty-text', path, NONE);
    }
    return value.length > max
      ? refuse('text-too-long', path, { kind: 'max-chars', max, received: value.length })
      : null;
  };
}

const identifier: Check = (value, path) => {
  if (typeof value !== 'string') {
    return refuse('wrong-type', path, expected('text'));
  }
  return (
    text(MAX_TEXT_LENGTHS.id)(value, path) ??
    (ID_PATTERN.test(value) ? null : refuse('invalid-id', path, NONE))
  );
};

/** Entier dans [`min`, `max`]. */
function integer(min: number, max: number): Check {
  return (value, path) =>
    typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
      ? null
      : refuse('wrong-type', path, { kind: 'integer', min, max });
}

/** Valeur de la liste fermée `list` décrite par `isKnown`. */
function oneOf(isKnown: (value: unknown) => boolean, list: ScenarioImportList): Check {
  return (value, path) => {
    if (typeof value !== 'string') {
      return refuse('wrong-type', path, expected('text'));
    }
    return isKnown(value)
      ? null
      : refuse('unknown-value', path, { kind: 'unknown', list, received: value.slice(0, 40) });
  };
}

const isCompound = (value: unknown) =>
  typeof value === 'string' && Object.hasOwn(MAX_CONCENTRATIONS, value);

/** Objet dont chaque champ suit `rules` : champ inconnu ou requis manquant refusés. */
function checkObject(
  value: unknown,
  path: string,
  rules: Readonly<Record<string, FieldRule>>,
): ScenarioImportError | null {
  if (!isRecord(value)) {
    return refuse('wrong-type', path, expected('object'));
  }
  const unknown = Object.keys(value).find((key) => !Object.hasOwn(rules, key));
  if (unknown !== undefined) {
    return refuse('unknown-field', join(path, unknown.slice(0, 40)), NONE);
  }
  for (const [key, rule] of Object.entries(rules)) {
    const error = checkField(value, key, rule, join(path, key));
    if (error !== null) {
      return error;
    }
  }
  return null;
}

function checkField(
  value: Readonly<Record<string, unknown>>,
  key: string,
  rule: FieldRule,
  path: string,
): ScenarioImportError | null {
  if (!Object.hasOwn(value, key)) {
    return rule.optional ? null : refuse('missing-field', path, NONE);
  }
  return rule.check(value[key], path);
}

function join(path: string, key: string): string {
  return path === '' ? key : `${path}.${key}`;
}

/** Tableau d'au plus `max` éléments, chacun vérifié par `item` (vide : `validateScenario` juge). */
function list(max: number, item: Check): Check {
  return (value, path) => {
    if (!Array.isArray(value)) {
      return refuse('wrong-type', path, expected('list'));
    }
    if (value.length > max) {
      return refuse('too-many-items', path, { kind: 'max-items', max, received: value.length });
    }
    for (const [index, element] of value.entries()) {
      const error = item(element, `${path}[${index}]`);
      if (error !== null) {
        return error;
      }
    }
    return null;
  };
}

const populationEntry: Check = (value, path) =>
  checkObject(value, path, {
    species: { check: oneOf(isSpeciesId, 'species') },
    count: { check: integer(1, MAX_TOTAL_FISH) },
  });

/**
 * Champs du bac de départ : chaque champ de `ScenarioStartTank` a sa règle (vérifié à la
 * compilation).
 */
const START_FIELDS: { readonly [K in keyof ScenarioStartTank]-?: FieldRule } = {
  environment: { check: oneOf(isEnvironmentId, 'environment') },
  newFilter: { check: isBoolean },
  population: { check: list(MAX_POPULATION_ENTRIES, populationEntry), optional: true },
  heater: { check: isNumber, optional: true },
  temperature: { check: isNumber, optional: true },
  withoutPlants: { check: isBoolean, optional: true },
  fragilePlant: { check: oneOf(isPlantSpeciesId, 'plant-species'), optional: true },
  nitrate: { check: isNumber, optional: true },
  ammonia: { check: isNumber, optional: true },
  nitrite: { check: isNumber, optional: true },
  ph: { check: isNumber, optional: true },
  ichInfected: { check: isNumber, optional: true },
  finRotVisible: { check: isNumber, optional: true },
  velvetVisible: { check: isNumber, optional: true },
  fungusVisible: { check: isNumber, optional: true },
  dropsyVisible: { check: isNumber, optional: true },
  fry: { check: isNumber, optional: true },
  lighting: { check: isNumber, optional: true },
  algae: { check: isNumber, optional: true },
  spongeDirt: { check: isNumber, optional: true },
  leftoverFood: { check: isNumber, optional: true },
  dayOfYear: { check: isNumber, optional: true },
  chlorine: { check: isNumber, optional: true },
  untreatedTap: { check: isBoolean, optional: true },
  carbon: { check: isBoolean, optional: true },
  startHour: { check: isNumber, optional: true },
  gh: { check: isNumber, optional: true },
  kh: { check: isNumber, optional: true },
  herbivoreDeficiency: { check: isNumber, optional: true },
};

/** Genre de condition. */
type ConditionKind = ScenarioCondition['kind'];

/**
 * Champs de chaque genre de condition, hors `kind` : chaque genre et chacun de ses champs a sa
 * règle (vérifié à la compilation), un genre absent d'ici serait une condition inconnue.
 */
const CONDITION_FIELDS: {
  readonly [K in ConditionKind]: Readonly<
    Required<Record<Exclude<keyof Extract<ScenarioCondition, { kind: K }>, 'kind'>, Check>>
  >;
} = {
  'animals-at-least': { count: isNumber },
  fed: {},
  'compound-at-least': { compound: oneOf(isCompound, 'compound'), mgPerLiter: isNumber },
  'maintenance-done': { task: oneOf(isMaintenanceTask, 'maintenance-task') },
  'animals-at-most': { count: isNumber },
  'temperature-at-most': { celsius: isNumber },
  'temperature-at-least': { celsius: isNumber },
  'heater-at-least': { celsius: isNumber },
  'ich-visible-at-least': { count: isNumber },
  'plants-at-least': { count: isNumber },
  'compound-at-most': { compound: oneOf(isCompound, 'compound'), mgPerLiter: isNumber },
  'ph-at-least': { ph: isNumber },
  'ph-at-most': { ph: isNumber },
  'kh-at-least': { kh: isNumber },
  'ich-treatment-active': {},
  'ich-infected-at-most': { count: isNumber },
  'lighting-at-most': { hours: isNumber },
  'algae-visible-at-most': { count: isNumber },
  'algae-coverage-at-most': { coverage: isNumber },
  'sponge-dirt-at-most': { dirt: isNumber },
  'filter-maturity-at-least': { maturity: isNumber },
  'bacteria-starter-active': {},
  'feeder-installed-and-filled': {},
  'days-elapsed-at-least': { days: isNumber },
  'eggs-at-least': { count: isNumber },
  'fin-rot-visible-at-most': { count: isNumber },
  'velvet-visible-at-most': { count: isNumber },
  'fungus-visible-at-most': { count: isNumber },
  'exuviae-at-least': { count: isNumber },
  'bubble-nest-at-least': { phase: oneOf(isNestGoal, 'nest-phase') },
  'chlorine-at-most': { mgPerLiter: isNumber },
  'dropsy-visible-at-most': { count: isNumber },
  'fry-alive-at-least': { count: isNumber },
  'egg-hatched': {},
  'animal-in-quarantine': { species: oneOf(isSpeciesId, 'species') },
  'quarantine-days-at-least': { species: oneOf(isSpeciesId, 'species'), days: isNumber },
  'tannins-at-least': { strength: isNumber },
  'carbon-absent': {},
  'ph-regulator-doses-at-most': { doses: isNumber },
  'glass-tap-stress-at-most': { count: isNumber },
  'shrimp-count-at-least': { count: isNumber },
  'sludge-at-most': { count: isNumber },
  'scavengers-at-least': { count: isNumber },
  'anemone-guests-at-least': { count: isNumber },
  'night-rest-observed': { rest: isNumber, health: isNumber },
  'transfer-acclimated': {
    species: oneOf(isSpeciesId, 'species'),
    temperature: isNumber,
    ph: isNumber,
  },
  'grazer-balance': { grazers: isNumber, coverage: isNumber, growth: isNumber },
  'sponge-clean-bacteria-kept': { dirt: isNumber, maturity: isNumber },
  'lighting-balance': { min: isNumber, max: isNumber, coverage: isNumber, growth: isNumber },
  'feeder-rations-at-most': { rations: isNumber, stock: isNumber },
  'hardness-compatible-species': { count: isNumber },
  'nitrate-algae-at-most': { nitrate: isNumber, coverage: isNumber },
  'school-complete': { count: isNumber },
  'neighbours-compatible': { count: isNumber },
  'deficiency-at-most': { deficiency: isNumber },
  'capacity-respected-with-animals': { species: oneOf(isSpeciesId, 'species'), count: isNumber },
  'quarantine-treatment-active': {},
  'leftover-food-at-most': { count: isNumber },
  'ration-at-most': { pellets: isNumber },
  'ration-kept-days': { pellets: isNumber, days: isNumber },
  'current-at-least': { level: oneOf(isCurrentLevel, 'current-level') },
};

/** Genres de condition connus. */
export const CONDITION_KINDS = Object.keys(CONDITION_FIELDS) as readonly ConditionKind[];

function isConditionKind(value: unknown): value is ConditionKind {
  return typeof value === 'string' && Object.hasOwn(CONDITION_FIELDS, value);
}

const condition: Check = (value, path) => {
  if (!isRecord(value)) {
    return refuse('wrong-type', path, expected('object'));
  }
  const kind = value['kind'];
  if (!isConditionKind(kind)) {
    const received = typeof kind === 'string' ? kind.slice(0, 40) : String(kind);
    return refuse('unknown-condition', join(path, 'kind'), { kind: 'unknown-condition', received });
  }
  const rules: Record<string, FieldRule> = { kind: { check: () => null } };
  for (const [key, check] of Object.entries<Check>(CONDITION_FIELDS[kind])) {
    rules[key] = { check };
  }
  return checkObject(value, path, rules);
};

/** Champs d'une consigne : chacun a sa règle (vérifié à la compilation). */
const STEP_FIELDS: { readonly [K in keyof ScenarioStep]-?: FieldRule } = {
  id: { check: identifier },
  title: { check: text(MAX_TEXT_LENGTHS.title) },
  action: { check: text(MAX_TEXT_LENGTHS.action) },
  why: { check: text(MAX_TEXT_LENGTHS.why) },
  hint: { check: text(MAX_TEXT_LENGTHS.hint) },
  condition: { check: condition },
};

/** Champs d'un scénario : chacun a sa règle (vérifié à la compilation). */
const SCENARIO_FIELDS: { readonly [K in keyof ClassroomScenario]-?: FieldRule } = {
  id: { check: identifier },
  title: { check: text(MAX_TEXT_LENGTHS.title) },
  level: { check: oneOf(isScenarioLevel, 'level') },
  durationMinutes: { check: isNumber },
  goal: { check: text(MAX_TEXT_LENGTHS.goal) },
  start: { check: (value, path) => checkObject(value, path, START_FIELDS) },
  steps: {
    check: list(MAX_IMPORTED_STEPS, (value, path) => checkObject(value, path, STEP_FIELDS)),
  },
  conclusion: { check: text(MAX_TEXT_LENGTHS.conclusion) },
};

/**
 * Refus si une espèce de la population de départ ne vit pas dans l'environnement du bac :
 * `applySpeciesCountsInPlace` l'ignorerait sans rien dire.
 */
function foreignSpecies(start: ScenarioStartTank): ScenarioImportError | null {
  const index = (start.population ?? []).findIndex(
    (entry) => !isSpeciesId(entry.species) || !livesIn(start.environment, entry.species),
  );
  if (index < 0) {
    return null;
  }
  const species = (start.population?.[index].species ?? '').slice(0, 40);
  const detail = { kind: 'foreign-species', species, environment: start.environment } as const;
  return refuse('unknown-value', `start.population[${index}].species`, detail);
}

/** Lit `text` en JSON ; `undefined` s'il n'en est pas. */
function readJson(text: string): { readonly value: unknown } | undefined {
  try {
    return { value: JSON.parse(text) as unknown };
  } catch {
    return undefined;
  }
}

/**
 * Analyse le contenu `text` d'un fichier de scénario (#1194) : taille bornée
 * (`MAX_SCENARIO_FILE_CHARS`), JSON, forme exacte de `ClassroomScenario` (aucun champ inconnu,
 * textes non vides et bornés, valeurs connues), puis `scenarioProblem` (`validateScenario`). Ne
 * lève jamais.
 */
export function parseScenario(text: string): ScenarioImport {
  if (text.length > MAX_SCENARIO_FILE_CHARS) {
    const detail = {
      kind: 'max-chars',
      max: MAX_SCENARIO_FILE_CHARS,
      received: text.length,
    } as const;
    return { ok: false, error: refuse('too-large', '', detail) };
  }
  const json = readJson(text);
  if (json === undefined) {
    return { ok: false, error: refuse('invalid-json', '', NONE) };
  }
  const shape = checkObject(json.value, '', SCENARIO_FIELDS);
  if (shape !== null) {
    return { ok: false, error: shape };
  }
  // Forme vérifiée champ par champ juste au-dessus : la valeur est un `ClassroomScenario`.
  const scenario = json.value as ClassroomScenario;
  const stranger = foreignSpecies(scenario.start);
  if (stranger !== null) {
    return { ok: false, error: stranger };
  }
  const problem = scenarioProblem(scenario);
  if (problem !== null) {
    return { ok: false, error: refuse('invalid-scenario', '', { kind: 'scenario', problem }) };
  }
  return { ok: true, scenario };
}

/**
 * Fichier JSON de `scenario`, indenté et relu à l'identique par `parseScenario` (#1194, #1209).
 * Seuls les champs de `ClassroomScenario` y figurent, dans l'ordre de `SCENARIO_FIELDS` : un
 * objet portant d'autres données (bac enregistré, état de session) n'en laisse rien passer.
 */
export function exportScenario(scenario: ClassroomScenario): string {
  const fields: Record<string, unknown> = {};
  for (const key of Object.keys(SCENARIO_FIELDS) as (keyof ClassroomScenario)[]) {
    fields[key] = scenario[key];
  }
  return `${JSON.stringify(fields, null, 2)}\n`;
}

/** Nom du fichier exporté du scénario `id` (#1209) : `scenario-<id>.json`. */
export function scenarioFileName(id: string): string {
  return `scenario-${id}.json`;
}
