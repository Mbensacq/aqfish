import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedValue,
} from './described-text';

/**
 * Problèmes d'une sauvegarde refusée (#1081, ADR 0212) : diagnostics des champs relus par
 * `sim/save-schema.ts`, `sim/save.ts`, `sim/room-save.ts`, `sim/save-settings.ts`,
 * `sim/save-bubble-nest.ts`, `sim/save-exuviae.ts` et `sim/save-animals.ts` (poissons, corps,
 * granulés, œufs, #1088). Chaque problème est décrit par une clé de `SAVE_PROBLEM_TEXTS` et ses
 * valeurs ; les noms de champ JSON (`seed`, `nextTankId`…), d'espèce et d'environnement sont des
 * valeurs insérées, jamais traduites. Les problèmes encore écrits en français par leur module
 * (eau, journal, entretien…) restent des textes, insérés tels quels.
 *
 * La liste des problèmes d'un refus est elle-même un texte décrit (`problemList`) : les cinq
 * premiers, joints deux à deux (`problems.join`), puis « … » s'il en reste.
 */
export const SAVE_PROBLEM_TEXTS = {
  'problems.one': '{problem}',
  'problems.join': '{first} ; {rest}',
  'problems.more': '…',
  'value.text': '« {text} »',
  'value.absent': 'absente',
  'item.notObject': 'doit être un objet',
  'field.notObject': '{field} doit être un objet',
  'field.notList': '{field} doit être une liste',
  'field.uint32': '{field} doit être un entier 32 bits non signé',
  'field.finite': '{field} doit être un nombre fini',
  'field.nonNegative': '{field} doit être un entier positif ou nul',
  'field.integerIn': '{field} doit être un entier dans [{min}, {max}]',
  'field.mustBeTrue': '{field} doit valoir true (reçu : {value})',
  'field.missing': '{field} manquant',
  'field.unknown': '{field} inconnu',
  'field.outOfBounds': '{field} hors bornes',
  'field.upTo': '{field} hors de [0, {max}]',
  'field.below': '{field} hors de [0, {max}[',
  'field.angle': '{field} hors de [-π, π]',
  'field.phase': '{field} hors de [0, 2π]',
  'field.outOfWater': '{field} hors de l’eau',
  'in.tank': 'bac {id} : {problem}',
  'in.furniture': 'meuble {index} : {problem}',
  'in.other': 'autre environnement {name} : {problem}',
  'in.exuvia': 'exuvie {index} : {problem}',
  'in.decor': 'décor : {problem}',
  'in.dimensions': 'dimensions : {problem}',
  'in.bubbleNest': 'nid de bulles : {problem}',
  'in.fish': 'poisson {index} : {problem}',
  'in.body': 'corps {index} : {problem}',
  'in.pellet': 'granulé {index} : {problem}',
  'in.egg': 'œuf {index} : {problem}',
  'ids.notIncreasing': 'identifiants non strictement croissants',
  'ids.atLeastCounter': 'identifiant ≥ {counter}',
  'ids.idAtLeastCounter': 'identifiant {id} ≥ {counter}',
  'ids.duplicate': 'identifiant en double',
  'ids.usedByLiving': 'identifiant {id} déjà porté par un animal vivant',
  'save.unknownVersion1': 'version de sauvegarde inconnue ({schema}, version {expected} attendue)',
  'world.unknownEnvironment': 'environnement inconnu ({value})',
  'world.tooManyOthers': 'trop d’autres environnements ({count}, {max} au plus)',
  'world.duplicateOther': 'en double',
  'world.unknownCareMode': 'mode de bac inconnu ({value})',
  'world.unknownCurrent': 'force de courant inconnue ({value})',
  'world.tooManyDecor': 'trop d’éléments de décor ({count}, {max} au plus)',
  'world.noFeeder': 'distributeur impossible dans l’environnement {environment}',
  'world.notResizable': 'dimensions non réglables dans l’environnement {environment}',
  'world.unknownShape': 'forme de bassin inconnue ({value})',
  'world.notShapeable': 'forme non réglable dans l’environnement {environment}',
  'room.tankCount': 'nombre de bacs hors de [1, {max}] ({count})',
  'room.oneGarden': 'un seul bac au jardin',
  'room.tooManyFurniture': 'trop de meubles ({count}, {max} au plus)',
  'room.furnitureInvalid': 'id, kind ({kinds}), x, z ou quarter invalide',
  'tank.nameEmpty': 'name doit être un texte non vide',
  'tank.nameTooLong': 'name trop long ({max} caractères au plus)',
  'tank.gardenPlacement': 'placement interdit au jardin',
  'tank.wrongPlace': 'place doit valoir « {place} » pour l’environnement {environment}',
  'tank.worldTooLarge': 'world trop volumineux ({max} Kio au plus)',
  'placement.supportId': 'placement.supportId doit être null ou un entier 32 bits non signé',
  'placement.position': 'placement.x et placement.z doivent être des mètres au centimètre',
  'placement.quarter': 'placement.quarter doit être 0, 1, 2 ou 3',
  'placement.level': 'placement.level doit être un entier de 0 à {max}',
  'settings.unknownSpeed': 'vitesse inconnue ({value})',
  'settings.clockHour': 'heure de l’horloge hors de [0, 24)',
  'settings.dayLength': 'durée de la journée hors de [{min}, {max}] s',
  'settings.frozen': 'horloge : frozen doit être un booléen',
  'settings.noClock': 'horloge absente',
  'settings.unknownFoodStyle': 'rendu des granulés inconnu ({value})',
  'nest.builder': 'bâtisseur invalide',
  'nest.position': 'position invalide',
  'nest.phase': 'état inconnu',
  'nest.buildSeconds': 'durée de construction hors bornes',
  'nest.built': 'construction hors de [0, durée]',
  'nest.since': 'temps d’état invalide',
  'exuvia.tooMany': 'trop d’exuvies ({count}, {max} au plus)',
  'exuvia.species': 'espèce sans mue ({value})',
  'exuvia.position': 'position hors de l’eau',
  'exuvia.yaw': 'cap invalide',
  'exuvia.size': 'taille hors de ]0, 1]',
  'exuvia.time': 'temps de mue invalide',
  'animal.outOfWater': 'position hors de l’eau',
  'fish.tooMany': 'trop de poissons ({count}, {max} au plus)',
  'fish.tooManyOfSpecies': 'trop de {species} ({count}, {max} au plus)',
  'fish.unknownSpecies': 'espèce inconnue ({value})',
  'fish.wrongEnvironment': 'l’espèce {species} ne vit pas dans l’environnement {environment}',
  'fish.noFry': 'l’espèce {species} n’a pas d’alevins',
  'fish.position': 'position hors de la zone de nage',
  'fish.previousPosition': 'position précédente hors de la zone de nage',
  'fish.speed': 'vitesse hors bornes',
  'fish.health': 'health hors de [plancher, 1]',
  'body.tooMany': 'trop de corps ({count}, {max} au plus)',
  'body.unknownCause': 'cause inconnue ({value})',
  'food.tooMany': 'trop de granulés ({count}, {max} au plus)',
  'food.restY': 'restY hors de [fond, floatY]',
  'egg.tooMany': 'trop d’œufs ({count}, {max} au plus)',
  'egg.species': 'espèce sans œufs ({value})',
  'egg.unknownSurface': 'surface inconnue ({value})',
} as const;

/** Clé d'un problème de sauvegarde. */
export type SaveProblemKey = keyof typeof SAVE_PROBLEM_TEXTS;

/** Problème décrit par sa clé et ses valeurs. */
export type SaveProblemText = DescribedText<SaveProblemKey>;

/**
 * Problème d'une sauvegarde : décrit, ou encore écrit en français par son module (inséré tel
 * quel dans toutes les langues).
 */
export type SaveProblem = string | SaveProblemText;

/** Valeur insérée dans un problème. */
export type SaveProblemValue = DescribedValue<SaveProblemKey>;

/** Nombre de problèmes cités dans un refus ; au-delà, « … ». */
export const MAX_LISTED_PROBLEMS = 5;

/** Problème décrit par `key` et `params`. */
export function saveProblem(
  key: SaveProblemKey,
  params?: Readonly<Record<string, SaveProblemValue>>,
): SaveProblemText {
  return describedText(key, params);
}

/** Problème d'un champ `key` qui doit être un entier 32 bits non signé. */
export function uint32Problem(key: string): SaveProblemText {
  return saveProblem('field.uint32', { field: key });
}

/** Problème d'un environnement inconnu (`value` reçu). */
export function unknownEnvironmentProblem(value: unknown): SaveProblemText {
  return saveProblem('world.unknownEnvironment', { value: describedValue(value) });
}

/** Problème d'une option `key` qui ne peut valoir que `true` (`value` reçu). */
export function mustBeTrueProblem(key: string, value: unknown): SaveProblemText {
  return saveProblem('field.mustBeTrue', { field: key, value: describedValue(value) });
}

/** Problème `problem` d'un élément, préfixé par `key` (`in.tank`, `in.exuvia`…). */
export function problemIn(
  key: SaveProblemKey,
  problem: SaveProblem,
  params: Readonly<Record<string, SaveProblemValue>> = {},
): SaveProblemText {
  return saveProblem(key, { ...params, problem });
}

/**
 * Valeur reçue décrite pour un message (jamais le texte entier) : un texte entre guillemets
 * (20 caractères au plus), un nombre ou un booléen tel quel, « absente », ou son type.
 */
export function describedValue(value: unknown): SaveProblemValue {
  if (typeof value === 'string') {
    return saveProblem('value.text', {
      text: `${value.slice(0, 20)}${value.length > 20 ? '…' : ''}`,
    });
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return value === undefined ? saveProblem('value.absent') : typeof value;
}

/**
 * Liste des problèmes d'un refus (au moins un) : les `MAX_LISTED_PROBLEMS` premiers, joints
 * dans l'ordre, puis « … » s'il en reste.
 * @throws RangeError si `problems` est vide.
 */
export function problemList(problems: readonly SaveProblem[]): SaveProblemText {
  if (problems.length === 0) {
    throw new RangeError('problemList : aucun problème à décrire');
  }
  const listed: SaveProblem[] = problems.slice(0, MAX_LISTED_PROBLEMS);
  if (problems.length > MAX_LISTED_PROBLEMS) {
    listed.push(saveProblem('problems.more'));
  }
  let text = listed[listed.length - 1] as SaveProblem;
  for (let index = listed.length - 2; index >= 0; index--) {
    text = saveProblem('problems.join', { first: listed[index] as SaveProblem, rest: text });
  }
  return typeof text === 'string' ? saveProblem('problems.one', { problem: text }) : text;
}

const FRENCH = frenchOf<SaveProblemKey>(SAVE_PROBLEM_TEXTS);

/** Problème composé en français (message d'une erreur levée à l'écriture d'une sauvegarde). */
export function frenchProblem(problem: SaveProblem): string {
  return typeof problem === 'string' ? problem : composeDescribed(problem, FRENCH);
}
