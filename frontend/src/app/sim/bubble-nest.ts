import { deriveSeed, prngOutput } from '../core/random/prng';
import type { Fish } from './swimmer';
import type { CurrentLevel } from './water-current';

/**
 * Nid de bulles du gourami nain (issue #907, ADR 0199).
 *
 * Un gourami mâle adulte, bien nourri, en bonne santé, dans une eau chaude et calme, souffle à
 * la surface un petit radeau de bulles collées par sa salive, le garde, puis le laisse se
 * défaire quand les conditions se dégradent. Le nid suit quatre états : absent, en
 * construction, achevé, abandonné (il se défait alors en `NEST_DISSOLVE_SECONDS`).
 *
 * Deux seuils pour chaque condition (hystérésis) : il faut des conditions **favorables** pour
 * commencer et faire avancer la construction, et des conditions seulement **tenables** pour ne
 * pas l'abandonner. Un nid ne bascule donc pas d'un état à l'autre à chaque repas.
 *
 * Fonctions pures, sans tirage pris aux générateurs des poissons : la durée de construction
 * est tirée du hachage de la graine et de l'identifiant du bâtisseur.
 *
 * Valeurs : **approximations de jeu** (temps compressé). En vrai, le mâle de Trichogaster
 * lalius bâtit son nid en un à deux jours, dans une eau de 26 à 28 °C sans courant (Seriously
 * Fish) ; on le ramène ici à une à trois minutes simulées.
 */

/** Espèce bâtisseuse (gourami miel et autres : hors périmètre de #907). */
export const NEST_BUILDER_SPECIES = 'gourami';
/** Durée de construction minimale et maximale, en secondes simulées (1 à 3 minutes). */
export const NEST_MIN_BUILD_SECONDS = 60;
export const NEST_MAX_BUILD_SECONDS = 180;
/** Durée pendant laquelle un nid abandonné se défait, en secondes simulées. */
export const NEST_DISSOLVE_SECONDS = 60;
/** Faim maximale pour construire (bien nourri), et faim à partir de laquelle il abandonne. */
export const NEST_FED_HUNGER = 0.6;
export const NEST_ABANDON_HUNGER = 0.9;
/** Santé minimale pour construire, et santé sous laquelle il abandonne. */
export const NEST_MIN_HEALTH = 0.8;
export const NEST_ABANDON_HEALTH = 0.5;
/** Eau chaude : température minimale pour construire, et sous laquelle il abandonne (°C). */
export const NEST_WARM_CELSIUS = 25;
export const NEST_ABANDON_CELSIUS = 24;
/** Force du courant qui interdit et défait le nid. */
export const NEST_FORBIDDEN_CURRENT: CurrentLevel = 'fort';
/** Nombre de bulles (voxels) d'un nid achevé. */
export const NEST_BUBBLES = 12;
/** Rayon du nid, en mètres : il est posé à cette distance au moins des parois. */
export const NEST_RADIUS = 0.05;

const UINT32_RANGE = 4294967296;
const NEST_SALT = 0xb0b1;

/** États d'un nid présent. */
export type BubbleNestPhase = 'construction' | 'acheve' | 'abandonne';
/** États du nid d'un bac, `absent` compris. */
export type BubbleNestState = 'absent' | BubbleNestPhase;
/** État visé d'un nid (scénarios guidés, #1229) : en construction au moins, ou achevé. */
export type NestGoal = Exclude<BubbleNestPhase, 'abandonne'>;

/** Nid de bulles posé à la surface : objet de données pur, sérialisable en JSON. */
export interface BubbleNest {
  /** Identifiant du gourami bâtisseur. */
  readonly builder: number;
  /** Centre du nid à la surface, en mètres. */
  readonly x: number;
  readonly z: number;
  readonly phase: BubbleNestPhase;
  /** Durée de construction de ce nid, en secondes, dans [`NEST_MIN_BUILD_SECONDS`, `NEST_MAX_BUILD_SECONDS`]. */
  readonly buildSeconds: number;
  /** Temps de construction déjà passé, en secondes, dans [0, `buildSeconds`]. */
  readonly built: number;
  /** Temps simulé d'entrée dans l'état courant, en secondes. */
  readonly since: number;
}

/** Ce qu'un nid lit de l'eau. */
export interface NestWater {
  readonly temperature: number;
}

/** Conditions d'un gourami pour son nid : favorables, tenables ou défavorables. */
export type NestConditions = 'favorable' | 'tenable' | 'defavorable';

/** Ce qu'un nid lit d'un animal. */
export type NestAnimal = Pick<Fish, 'id' | 'species' | 'hunger' | 'health' | 'growth'>;

/**
 * Vrai si l'animal peut bâtir un nid : gourami nain adulte et mâle. Le gourami nain n'a pas de
 * femelle rendue : un individu sur deux, les identifiants pairs, est le mâle (comme
 * l'alternance des vivipares sans dimorphisme, `isFemale`, `sim/fry.ts`, où les impairs sont
 * les femelles).
 */
export function isNestBuilder(animal: Pick<Fish, 'id' | 'species' | 'growth'>): boolean {
  return (
    animal.species === NEST_BUILDER_SPECIES &&
    animal.growth === undefined &&
    Number.isInteger(animal.id) &&
    animal.id % 2 === 0
  );
}

/**
 * Conditions de `animal` pour un nid dans l'eau `water` et le courant `current` :
 * `favorable` (construire), `tenable` (garder sans avancer) ou `defavorable` (abandonner).
 * Un animal absent, ou qui n'est pas un mâle adulte de gourami, est toujours défavorable.
 */
export function nestConditions(
  animal: NestAnimal | undefined,
  water: NestWater,
  current: CurrentLevel,
): NestConditions {
  if (animal === undefined || !isNestBuilder(animal) || current === NEST_FORBIDDEN_CURRENT) {
    return 'defavorable';
  }
  if (
    !(animal.hunger < NEST_ABANDON_HUNGER) ||
    !(animal.health >= NEST_ABANDON_HEALTH) ||
    !(water.temperature >= NEST_ABANDON_CELSIUS)
  ) {
    return 'defavorable';
  }
  const fed = animal.hunger <= NEST_FED_HUNGER && animal.health >= NEST_MIN_HEALTH;
  return fed && water.temperature >= NEST_WARM_CELSIUS ? 'favorable' : 'tenable';
}

/** Durée de construction du nid du bâtisseur `builder`, tirée de la graine du monde. */
export function nestBuildSeconds(seed: number, builder: number): number {
  const u = prngOutput(deriveSeed(deriveSeed(seed, builder), NEST_SALT)) / UINT32_RANGE;
  return NEST_MIN_BUILD_SECONDS + u * (NEST_MAX_BUILD_SECONDS - NEST_MIN_BUILD_SECONDS);
}

/** Ce que lit un pas du nid. */
export interface NestStep {
  readonly seed: number;
  /** Temps simulé en fin de pas, en secondes. */
  readonly time: number;
  /** Durée du pas, en secondes (> 0). */
  readonly dt: number;
  /** Conditions du bâtisseur (celles du candidat, sans nid). */
  readonly conditions: NestConditions;
  /** Candidat bâtisseur sans nid : identifiant et position (centre du nid). */
  readonly candidate?: { readonly id: number; readonly x: number; readonly z: number };
}

/**
 * Nid après un pas (fonction pure) : absent, il commence sous le candidat si ses conditions sont
 * favorables ; en construction, il avance par conditions favorables, attend par conditions
 * tenables, est abandonné sinon, et s'achève quand `built` atteint `buildSeconds` ; achevé, il
 * tient tant que les conditions sont tenables ; abandonné, il se défait et devient absent
 * (`undefined`) `NEST_DISSOLVE_SECONDS` après l'abandon. Renvoie `nest` lui-même s'il ne change pas.
 */
export function nextBubbleNest(
  nest: BubbleNest | undefined,
  step: NestStep,
): BubbleNest | undefined {
  if (nest === undefined) {
    return startedNest(step);
  }
  switch (nest.phase) {
    case 'abandonne':
      return step.time - nest.since >= NEST_DISSOLVE_SECONDS ? undefined : nest;
    case 'acheve':
      return step.conditions === 'defavorable' ? abandoned(nest, step.time) : nest;
    case 'construction':
      return builtFurther(nest, step);
  }
}

function startedNest(step: NestStep): BubbleNest | undefined {
  const { candidate } = step;
  if (candidate === undefined || step.conditions !== 'favorable') {
    return undefined;
  }
  return {
    builder: candidate.id,
    x: candidate.x,
    z: candidate.z,
    phase: 'construction',
    buildSeconds: nestBuildSeconds(step.seed, candidate.id),
    built: 0,
    since: step.time,
  };
}

function builtFurther(nest: BubbleNest, step: NestStep): BubbleNest {
  if (step.conditions === 'defavorable') {
    return abandoned(nest, step.time);
  }
  if (step.conditions === 'tenable') {
    return nest;
  }
  const built = Math.min(nest.buildSeconds, nest.built + step.dt);
  if (built >= nest.buildSeconds) {
    return { ...nest, phase: 'acheve', built, since: step.time };
  }
  return { ...nest, built };
}

function abandoned(nest: BubbleNest, time: number): BubbleNest {
  return { ...nest, phase: 'abandonne', since: time };
}

/** État du nid `nest` (absent : `undefined`). */
export function bubbleNestState(nest: BubbleNest | undefined): BubbleNestState {
  return nest === undefined ? 'absent' : nest.phase;
}

/**
 * Nombre de bulles visibles du nid au temps `time`, dans [0, `NEST_BUBBLES`] : il croît avec la
 * construction (au moins une dès le début), plein une fois achevé, et décroît pendant que le nid
 * abandonné se défait.
 */
export function nestBubbleCount(nest: BubbleNest | undefined, time: number): number {
  if (nest === undefined) {
    return 0;
  }
  const share =
    nest.buildSeconds > 0 ? Math.min(1, Math.max(0, nest.built / nest.buildSeconds)) : 1;
  const built = Math.max(1, Math.ceil(share * NEST_BUBBLES));
  if (nest.phase !== 'abandonne') {
    return built;
  }
  const left = 1 - Math.min(1, Math.max(0, (time - nest.since) / NEST_DISSOLVE_SECONDS));
  return Math.ceil(built * left);
}
