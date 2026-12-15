import {
  validateScenario,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioStartTank,
  type ScenarioStep,
} from './classroom-scenario';
import { isEnvironmentId, livesIn } from './environment';
import { isMaintenanceTask } from './maintenance';
import { isSpeciesId, MAX_TOTAL_FISH } from './population';
import { isScenarioLevel } from './scenario-level';
import { isCurrentLevel } from './water-current';
import { MAX_CONCENTRATIONS } from './water-units';

/**
 * Import d'un scénario guidé depuis un fichier JSON (#1194, ADR 0214) : un enseignant fournit le
 * sien sans modifier le code. Le fichier est une **donnée non fiable** : sa forme est vérifiée
 * champ par champ (types, champs inconnus, longueurs, valeurs connues), puis le scénario passe
 * par `validateScenario` (conditions atteignables et fausses au départ, bac de départ dans les
 * bornes). Chaque refus porte un code, le chemin du champ fautif et un détail en français. Les
 * textes sont gardés tels quels : l'interface les affiche en texte, jamais en HTML. Pur, ne lève
 * jamais.
 */

/** Taille maximale d'un fichier de scénario, en caractères (les scénarios proposés font moins de 6 000). */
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

/** Refus : code, chemin du champ (`steps[2].condition.kind`, vide pour le fichier) et détail. */
export interface ScenarioImportError {
  readonly code: ScenarioImportCode;
  readonly path: string;
  readonly detail: string;
}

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

function refuse(code: ScenarioImportCode, path: string, detail: string): ScenarioImportError {
  return { code, path, detail };
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isNumber: Check = (value, path) =>
  typeof value === 'number' && Number.isFinite(value)
    ? null
    : refuse('wrong-type', path, 'nombre attendu');

const isBoolean: Check = (value, path) =>
  typeof value === 'boolean' ? null : refuse('wrong-type', path, 'booléen attendu');

/** Texte non vide d'au plus `max` caractères. */
function text(max: number): Check {
  return (value, path) => {
    if (typeof value !== 'string') {
      return refuse('wrong-type', path, 'texte attendu');
    }
    if (value.trim() === '') {
      return refuse('empty-text', path, 'texte vide');
    }
    return value.length > max
      ? refuse('text-too-long', path, `${max} caractères au plus (reçu : ${value.length})`)
      : null;
  };
}

const identifier: Check = (value, path) => {
  if (typeof value !== 'string') {
    return refuse('wrong-type', path, 'texte attendu');
  }
  return (
    text(MAX_TEXT_LENGTHS.id)(value, path) ??
    (ID_PATTERN.test(value)
      ? null
      : refuse('invalid-id', path, 'minuscules, chiffres et tirets seulement'))
  );
};

/** Entier dans [`min`, `max`]. */
function integer(min: number, max: number): Check {
  return (value, path) =>
    typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
      ? null
      : refuse('wrong-type', path, `entier dans [${min}, ${max}] attendu`);
}

/** Valeur de la liste fermée décrite par `isKnown` (`what` : nom de la liste). */
function oneOf(isKnown: (value: unknown) => boolean, what: string): Check {
  return (value, path) => {
    if (typeof value !== 'string') {
      return refuse('wrong-type', path, 'texte attendu');
    }
    return isKnown(value)
      ? null
      : refuse('unknown-value', path, `${what} inconnu (reçu : ${value.slice(0, 40)})`);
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
    return refuse('wrong-type', path, 'objet attendu');
  }
  const unknown = Object.keys(value).find((key) => !Object.hasOwn(rules, key));
  if (unknown !== undefined) {
    return refuse('unknown-field', join(path, unknown.slice(0, 40)), 'champ inconnu');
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
    return rule.optional ? null : refuse('missing-field', path, 'champ obligatoire');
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
      return refuse('wrong-type', path, 'liste attendue');
    }
    if (value.length > max) {
      return refuse('too-many-items', path, `${max} éléments au plus (reçu : ${value.length})`);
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
    species: { check: oneOf(isSpeciesId, 'espèce') },
    count: { check: integer(1, MAX_TOTAL_FISH) },
  });

/** Champs du bac de départ : chaque champ de `ScenarioStartTank` a sa règle (vérifié à la compilation). */
const START_FIELDS: { readonly [K in keyof ScenarioStartTank]-?: FieldRule } = {
  environment: { check: oneOf(isEnvironmentId, 'environnement') },
  newFilter: { check: isBoolean },
  population: { check: list(MAX_POPULATION_ENTRIES, populationEntry), optional: true },
  heater: { check: isNumber, optional: true },
  temperature: { check: isNumber, optional: true },
  withoutPlants: { check: isBoolean, optional: true },
  nitrate: { check: isNumber, optional: true },
  ammonia: { check: isNumber, optional: true },
  nitrite: { check: isNumber, optional: true },
  ph: { check: isNumber, optional: true },
  ichInfected: { check: isNumber, optional: true },
  lighting: { check: isNumber, optional: true },
  algae: { check: isNumber, optional: true },
  spongeDirt: { check: isNumber, optional: true },
  leftoverFood: { check: isNumber, optional: true },
  dayOfYear: { check: isNumber, optional: true },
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
  'compound-at-least': { compound: oneOf(isCompound, 'composé'), mgPerLiter: isNumber },
  'maintenance-done': { task: oneOf(isMaintenanceTask, 'tâche d’entretien') },
  'animals-at-most': { count: isNumber },
  'temperature-at-most': { celsius: isNumber },
  'temperature-at-least': { celsius: isNumber },
  'heater-at-least': { celsius: isNumber },
  'ich-visible-at-least': { count: isNumber },
  'plants-at-least': { count: isNumber },
  'compound-at-most': { compound: oneOf(isCompound, 'composé'), mgPerLiter: isNumber },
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
  'animal-in-quarantine': { species: oneOf(isSpeciesId, 'espèce') },
  'quarantine-treatment-active': {},
  'leftover-food-at-most': { count: isNumber },
  'ration-at-most': { pellets: isNumber },
  'current-at-least': { level: oneOf(isCurrentLevel, 'force de courant') },
};

/** Genres de condition connus. */
export const CONDITION_KINDS = Object.keys(CONDITION_FIELDS) as readonly ConditionKind[];

function isConditionKind(value: unknown): value is ConditionKind {
  return typeof value === 'string' && Object.hasOwn(CONDITION_FIELDS, value);
}

const condition: Check = (value, path) => {
  if (!isRecord(value)) {
    return refuse('wrong-type', path, 'objet attendu');
  }
  const kind = value['kind'];
  if (!isConditionKind(kind)) {
    const received = typeof kind === 'string' ? kind.slice(0, 40) : String(kind);
    return refuse(
      'unknown-condition',
      join(path, 'kind'),
      `condition inconnue (reçu : ${received})`,
    );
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
  level: { check: oneOf(isScenarioLevel, 'niveau') },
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
  const species = start.population?.[index].species ?? '';
  const detail = `${species} ne vit pas dans l’environnement ${start.environment}`;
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
 * textes non vides et bornés, valeurs connues), puis `validateScenario`. Ne lève jamais.
 */
export function parseScenario(text: string): ScenarioImport {
  if (text.length > MAX_SCENARIO_FILE_CHARS) {
    const detail = `${MAX_SCENARIO_FILE_CHARS} caractères au plus (reçu : ${text.length})`;
    return { ok: false, error: refuse('too-large', '', detail) };
  }
  const json = readJson(text);
  if (json === undefined) {
    return { ok: false, error: refuse('invalid-json', '', 'fichier JSON illisible') };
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
  const validation = validateScenario(scenario);
  if (!validation.ok) {
    return { ok: false, error: refuse('invalid-scenario', '', validation.error) };
  }
  return { ok: true, scenario };
}

/** Fichier JSON de `scenario`, lisible et relu à l'identique par `parseScenario` (#1194). */
export function exportScenario(scenario: ClassroomScenario): string {
  return `${JSON.stringify(scenario, null, 2)}\n`;
}
