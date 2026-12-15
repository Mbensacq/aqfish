import { deriveSeed } from '../core/random/prng';
import {
  ENVIRONMENT_IDS,
  environmentById,
  isTankResizable,
  type EnvironmentId,
} from './environment';
import type { RoomQuarter } from './room';
import { isCentimetric } from './room-cm-box';
import {
  isQuarter,
  supportRefusal,
  tankPlacementRefusal,
  type RoomLayoutRefusal,
} from './room-placement';
import {
  MAX_ROOM_SUPPORTS,
  SUPPORT_KINDS,
  TANK_SIZE_IDS,
  TANK_SIZES,
  type RoomSupport,
  type SupportKind,
  type TankPlacement,
  type TankSizeId,
} from './room-support-catalog';
import { startFilterCyclingInPlace } from './filter-maturation';
import type { MutableWaterState } from './water';
import { withTankDimensions } from './tank-resize';
import { advance, createDefaultWorld, createWorld } from './world';
import type { SimClock, World } from './world-types';

/**
 * État de la pièce de N bacs (épopée #264, ADR 0061 et 0069), lot 1 : modèle de données
 * seulement. Chaque bac porte un `World` inchangé, dans son propre repère ; la pièce ajoute
 * autour un identifiant, un nom, un lieu (pièce ou jardin), une graine et un compteur de pas.
 *
 * Aucune lecture croisée : une fonction qui avance un bac ne voit jamais les autres
 * (`stepRoom`). Lot 2 (ADR 0073) : meubles supports et position des bacs dans la pièce
 * (`addSupport`, `addTank`, `moveTank`, `removeTank`…), pose analytique au centimètre ; la
 * pièce graphique des réglages (`sim/room.ts`) reste celle du bac affiché.
 */

/** Nombre maximal de bacs dans une pièce (borne de validation provisoire, ADR 0061). */
export const MAX_ROOM_TANKS = 32;

/**
 * Plafond de performance des bacs (lot 4, ADR 0096) : `addTank` refuse d'aller au-delà. Plus
 * bas que `MAX_ROOM_TANKS`, qui reste la borne de validation (une pièce plus grande, venue
 * d'une ancienne sauvegarde, se charge toujours). Voir `sim/room-limits.ts`.
 */
export const ROOM_TANK_CAP = 16;

/** Longueur maximale du nom d'un bac, en caractères. */
export const MAX_TANK_NAME_LENGTH = 40;

/**
 * Sel de domaine des graines des bacs (ADR 0061) : sans lui, la graine du bac `k` serait
 * celle du sous-générateur du poisson `k` du bac 0 (`deriveSeed(seed, k)`).
 */
export const TANK_SEED_SALT = 0x6261_6373; // « bacs »

/** Lieu d'un bac : dans la pièce, ou au jardin (le bassin, seul environnement extérieur). */
export type TankPlace = 'piece' | 'jardin';

/** Un bac de la pièce. */
export interface RoomTank {
  /** Identifiant entier 32 bits non signé, jamais réutilisé ; 0 pour le premier bac. */
  readonly id: number;
  /** Nom affiché (1 à `MAX_TANK_NAME_LENGTH` caractères). */
  readonly name: string;
  readonly place: TankPlace;
  /**
   * Position dans la pièce (lot 2, ADR 0073). `null` : position historique, au centre de la
   * pièce sur le meuble implicite des réglages (`sim/room.ts`) ; toujours `null` au jardin.
   */
  readonly placement: TankPlacement | null;
  /** Monde du bac, inchangé par rapport au bac unique d'avant la pièce. */
  readonly world: World;
}

/** État de la pièce. */
export interface RoomState {
  /** Graine de la pièce (celle de l'URL ou tirée) : graine du bac 0. */
  readonly seed: number;
  /**
   * Pas de la pièce. Lot 1 : celui du bac sélectionné, tant que les autres bacs restent figés
   * (ADR 0063) ; il deviendra l'âge de la pièce quand tous les bacs avanceront ensemble.
   */
  readonly tick: number;
  /** Bacs, triés par identifiant strictement croissant ; au moins un. */
  readonly tanks: readonly RoomTank[];
  /** Prochain identifiant de bac, supérieur à tous les identifiants. */
  readonly nextTankId: number;
  /** Meubles supports, triés par identifiant strictement croissant (lot 2, ADR 0073). */
  readonly furniture: readonly RoomSupport[];
  /** Prochain identifiant de meuble, supérieur à tous les identifiants. */
  readonly nextFurnitureId: number;
}

/** Lieu d'un environnement : le bassin est au jardin, tous les autres dans la pièce. */
export function placeOf(environment: EnvironmentId): TankPlace {
  return environment === 'bassin' ? 'jardin' : 'piece';
}

/** Nom par défaut d'un bac : celui de son environnement. */
export function defaultTankName(environment: EnvironmentId): string {
  return environmentById(environment).name;
}

/**
 * Graine d'un bac : celle de la pièce pour le bac 0 (migration et captures à l'octet),
 * `deriveSeed(deriveSeed(graine, TANK_SEED_SALT), id)` sinon. Ajouter ou retirer un bac ne
 * change pas la graine des autres.
 * @throws RangeError si la graine ou l'identifiant n'est pas un entier 32 bits non signé.
 */
export function tankSeed(roomSeed: number, id: number): number {
  // Valide aussi la graine de la pièce (lève si elle n'est pas un entier 32 bits non signé).
  const salted = deriveSeed(roomSeed, TANK_SEED_SALT);
  return id === 0 ? roomSeed : deriveSeed(salted, id);
}

/**
 * Pièce neuve : un bac par environnement de `environments` (identifiants 0, 1, …), chacun
 * dans son monde de départ (`createDefaultWorld`) avec la graine `tankSeed`.
 * @throws RangeError si la graine est invalide, ou si la liste est vide ou trop longue.
 */
export function createRoom(
  seed: number,
  environments: readonly EnvironmentId[] = ['tropical'],
): RoomState {
  if (environments.length === 0 || environments.length > MAX_ROOM_TANKS) {
    throw new RangeError(`nombre de bacs hors de [1, ${MAX_ROOM_TANKS}]`);
  }
  const tanks = environments.map((environment, id) =>
    newTank(id, createDefaultWorld(tankSeed(seed, id), environment)),
  );
  return { seed, tick: 0, tanks, nextTankId: tanks.length, furniture: [], nextFurnitureId: 0 };
}

/**
 * Avance tous les bacs de `steps` pas, par identifiant croissant, avec l'horloge commune,
 * puis le compteur de la pièce. `exceptTankId` : bac laissé tel quel (même objet), celui que
 * l'hôte avance lui-même en place à chaque image (#316, ADR 0076). Fonction pure : `room` et ses mondes ne sont pas modifiés.
 * Chaque bac est avancé seul (`advance`) : son état est identique, au bit près, à celui
 * d'un bac sans voisin.
 * @throws RangeError si `steps` n'est pas un entier positif ou nul.
 */
export function stepRoom(
  room: RoomState,
  steps: number,
  clock: SimClock = null,
  exceptTankId: number | null = null,
): RoomState {
  const tanks = room.tanks.map((tank) =>
    tank.id === exceptTankId ? tank : { ...tank, world: advance(tank.world, steps, clock) },
  );
  return { ...room, tick: room.tick + steps, tanks };
}

/**
 * Nom saisi, normalisé (#316) : caractères de contrôle et suites de blancs ramenés à une
 * espace, blancs de tête et de fin retirés.
 */
export function normalizeTankName(name: string): string {
  let spaced = '';
  for (const char of name) {
    const code = char.charCodeAt(0);
    spaced += code < 0x20 || code === 0x7f ? ' ' : char;
  }
  return spaced.replace(/\s+/g, ' ').trim();
}

/** Bac d'identifiant `id`, ou `undefined`. */
export function findTank(room: RoomState, id: number): RoomTank | undefined {
  return room.tanks.find((tank) => tank.id === id);
}

/**
 * Identifiant du bac sélectionné : `wanted` s'il existe, sinon le plus petit identifiant
 * (bac supprimé, sauvegarde modifiée ou sélection absente, ADR 0061).
 */
export function resolveSelectedTank(room: RoomState, wanted: number | null | undefined): number {
  const first = room.tanks[0];
  if (first === undefined) {
    throw new RangeError('pièce sans bac');
  }
  return wanted !== null && wanted !== undefined && findTank(room, wanted) !== undefined
    ? wanted
    : first.id;
}

/** Mondes d'une pièce vus par l'hôte : le bac sélectionné et les autres (mondes rangés). */
export interface RoomWorlds {
  readonly world: World;
  readonly others: readonly World[];
  readonly selectedTankId: number;
}

/**
 * Mondes de la pièce pour l'hôte du lot 1, qui garde au plus un bac par environnement
 * (ADR 0063) : le monde du bac sélectionné et ceux des autres bacs à la position historique,
 * dans l'ordre des identifiants. Les bacs posés (lot 2) restent dans la pièce, figés.
 * @throws RangeError si deux bacs à la position historique ont le même environnement, ou si
 * aucun bac n'est à la position historique.
 */
export function roomWorlds(room: RoomState, selectedTankId: number | null): RoomWorlds {
  // Lot 2b : seuls les bacs à la position historique s'affichent ; un bac posé reste figé
  // (ADR 0073, 0074) et n'est pas encore sélectionnable (lot 3) : la sélection retombe alors
  // sur le premier bac à la position historique.
  const shown = room.tanks.filter((tank) => tank.placement === null);
  const firstShown = shown[0];
  if (firstShown === undefined) {
    throw new RangeError('pièce sans bac affichable');
  }
  const wanted = resolveSelectedTank(room, selectedTankId);
  const selected = shown.some((tank) => tank.id === wanted) ? wanted : firstShown.id;
  const seen = new Set<EnvironmentId>();
  for (const tank of shown) {
    if (seen.has(tank.world.environment)) {
      throw new RangeError(
        `plusieurs bacs du même environnement (${tank.world.environment}) : pas encore pris en charge`,
      );
    }
    seen.add(tank.world.environment);
  }
  const world = (findTank(room, selected) as RoomTank).world;
  const others = shown.filter((tank) => tank.id !== selected).map((tank) => tank.world);
  return { world, others, selectedTankId: selected };
}

/**
 * Pièce de l'hôte du lot 1, à partir du monde affiché et des mondes rangés (au plus un par
 * environnement). Les bacs déjà présents dans `previous` (même environnement) gardent leur
 * identifiant et leur nom ; un environnement nouveau reçoit le prochain identifiant. Sans
 * pièce précédente, le monde affiché est le bac 0 et les autres suivent dans l'ordre de
 * `ENVIRONMENT_IDS` (comme la migration du schéma 1). Le compteur de la pièce est celui du
 * monde affiché ; les mondes ne sont pas copiés.
 * @throws RangeError si deux mondes ont le même environnement, ou s'il y a trop de bacs.
 */
export function syncRoom(
  previous: RoomState | null,
  shown: World,
  others: readonly World[],
): { readonly room: RoomState; readonly selectedTankId: number } {
  const byEnvironment = worldsByEnvironment(shown, others);
  const base = previous ?? emptyRoom(shown.seed);
  // Les bacs posés (lot 2, ADR 0073) sont figés et gardés tels quels : seuls les bacs à la
  // position historique suivent le monde affiché et les mondes rangés.
  const tanks: RoomTank[] = base.tanks.filter((tank) => tank.placement !== null);
  if (tanks.length + byEnvironment.size > MAX_ROOM_TANKS) {
    throw new RangeError(`trop de bacs (${MAX_ROOM_TANKS} au plus)`);
  }
  let nextTankId = base.nextTankId;
  for (const tank of base.tanks) {
    const world = tank.placement === null ? byEnvironment.get(tank.world.environment) : undefined;
    if (world !== undefined) {
      tanks.push({ ...tank, world });
      byEnvironment.delete(tank.world.environment);
    }
  }
  const remaining = [shown.environment, ...ENVIRONMENT_IDS].filter(
    (id, i, all) => byEnvironment.has(id) && all.indexOf(id) === i,
  );
  for (const environment of remaining) {
    tanks.push(newTank(nextTankId++, byEnvironment.get(environment) as World));
  }
  tanks.sort((a, b) => a.id - b.id);
  const selected = tanks.find((tank) => tank.world === shown) as RoomTank;
  return {
    room: {
      seed: base.seed,
      tick: shown.tick,
      tanks,
      nextTankId,
      furniture: base.furniture,
      nextFurnitureId: base.nextFurnitureId,
    },
    selectedTankId: selected.id,
  };
}

/**
 * Mondes de l'hôte par environnement, le monde affiché d'abord.
 * @throws RangeError si deux mondes ont le même environnement, ou s'il y en a trop.
 */
function worldsByEnvironment(shown: World, others: readonly World[]): Map<EnvironmentId, World> {
  const byEnvironment = new Map<EnvironmentId, World>([[shown.environment, shown]]);
  for (const world of others) {
    if (byEnvironment.has(world.environment)) {
      throw new RangeError(`environnement en double (${world.environment})`);
    }
    byEnvironment.set(world.environment, world);
  }
  if (byEnvironment.size > MAX_ROOM_TANKS) {
    throw new RangeError(`trop de bacs (${byEnvironment.size}, ${MAX_ROOM_TANKS} au plus)`);
  }
  return byEnvironment;
}

/** Pièce sans bac ni meuble, point de départ de `syncRoom` sans pièce précédente. */
function emptyRoom(seed: number): RoomState {
  return { seed, tick: 0, tanks: [], nextTankId: 0, furniture: [], nextFurnitureId: 0 };
}

function newTank(id: number, world: World): RoomTank {
  return {
    id,
    name: defaultTankName(world.environment),
    place: placeOf(world.environment),
    placement: null,
    world,
  };
}

// ─── Lot 2 : bacs et meubles (ADR 0073) ──────────────────────────────────────────────────
// Catalogue : `room-support-catalog.ts` ; règles de pose : `room-placement.ts` (#1214).

export {
  MAX_ROOM_SUPPORTS,
  MAX_SUPPORT_LEVELS,
  RACK_POST_CM,
  RACK_SHELF_CM,
  ROOM_CEILING_CM,
  SUPPORT_CATALOG,
  SUPPORT_KINDS,
  TANK_SIZE_IDS,
  TANK_SIZES,
  placementLevel,
  supportLevel,
} from './room-support-catalog';
export type {
  RoomSupport,
  SupportKind,
  SupportLevel,
  SupportModel,
  TankPlacement,
  TankSize,
  TankSizeId,
} from './room-support-catalog';
export {
  supportRefusal,
  tankDimensionsOf,
  tankPlacementRefusal,
  tankResizeRefusal,
} from './room-placement';
export type { RoomLayoutRefusal } from './room-placement';

/** Résultat d'une modification de la disposition : nouvelle pièce et identifiant, ou refus. */
export type RoomLayoutResult =
  | { readonly ok: true; readonly room: RoomState; readonly id: number }
  | { readonly ok: false; readonly reason: RoomLayoutRefusal };

/**
 * Pose un meuble support au sol. Refus : pièce pleine (`MAX_ROOM_SUPPORTS`), position non
 * centimétrique, emprise hors du sol, chevauchement d'un meuble ou d'un bac. Pur.
 */
export function addSupport(
  room: RoomState,
  kind: SupportKind,
  x: number,
  z: number,
  quarter: RoomQuarter = 0,
): RoomLayoutResult {
  if (room.furniture.length >= MAX_ROOM_SUPPORTS) {
    return { ok: false, reason: 'piece-pleine' };
  }
  if (
    !SUPPORT_KINDS.includes(kind) ||
    !isCentimetric(x) ||
    !isCentimetric(z) ||
    !isQuarter(quarter)
  ) {
    return { ok: false, reason: 'position-invalide' };
  }
  const support: RoomSupport = { id: room.nextFurnitureId, kind, x, z, quarter };
  const refusal = supportRefusal(room, support);
  if (refusal !== null) {
    return { ok: false, reason: refusal };
  }
  return {
    ok: true,
    room: {
      ...room,
      furniture: [...room.furniture, support],
      nextFurnitureId: room.nextFurnitureId + 1,
    },
    id: support.id,
  };
}

/** Retire le meuble `id`. Refus : meuble inconnu, ou un bac repose dessus (`support-occupe`). */
export function removeSupport(room: RoomState, id: number): RoomLayoutResult {
  if (!room.furniture.some((item) => item.id === id)) {
    return { ok: false, reason: 'meuble-inconnu' };
  }
  if (room.tanks.some((tank) => tank.placement?.supportId === id)) {
    return { ok: false, reason: 'support-occupe' };
  }
  return { ok: true, room: { ...room, furniture: room.furniture.filter((i) => i.id !== id) }, id };
}

/** Demande d'ajout d'un bac : environnement, taille (environnements réglables) et position. */
export interface AddTankRequest {
  readonly environment: EnvironmentId;
  /** Taille du catalogue ; ignorée si l'environnement a des dimensions fixes. */
  readonly size: TankSizeId;
  readonly placement: TankPlacement;
  /** Nom ; par défaut celui de l'environnement. */
  readonly name?: string;
}

/**
 * Ajoute un bac **vide** (décor de départ de l'environnement, aucun animal, filtre neuf en
 * maturation, issue #538) avec l'identifiant
 * `nextTankId` et la graine `tankSeed` : ajouter un bac ne change ni la graine ni l'état des
 * autres. Refus : pièce pleine (`ROOM_TANK_CAP`, ADR 0096), bassin (il est au jardin), pose refusée
 * (`tankPlacementRefusal`). Pur.
 * @throws RangeError si l'environnement est inconnu.
 */
export function addTank(room: RoomState, request: AddTankRequest): RoomLayoutResult {
  if (room.tanks.length >= ROOM_TANK_CAP) {
    return { ok: false, reason: 'piece-pleine' };
  }
  const { environment } = request;
  const env = environmentById(environment);
  if (placeOf(environment) === 'jardin') {
    return { ok: false, reason: 'jardin' };
  }
  // Taille hors catalogue (interface ou import) : refus typé plutôt qu'une `TypeError` (#311).
  if (!(TANK_SIZE_IDS as readonly string[]).includes(request.size)) {
    return { ok: false, reason: 'position-invalide' };
  }
  const id = room.nextTankId;
  const empty = createWorld(tankSeed(room.seed, id), [], [], env.decor, environment);
  // Bac neuf (#538) : filtre presque vide, qui mûrit seul (`sim/filter-maturation.ts`).
  startFilterCyclingInPlace(empty.water as MutableWaterState);
  const world = isTankResizable(environment)
    ? (withTankDimensions(empty, TANK_SIZES[request.size].dimensions) as World)
    : empty;
  const name = cleanTankName(request.name) ?? defaultTankName(environment);
  const tank: RoomTank = { ...newTank(id, world), name, placement: request.placement };
  const refusal = tankPlacementRefusal(room, tank, request.placement);
  if (refusal !== null) {
    return { ok: false, reason: refusal };
  }
  return { ok: true, room: { ...room, tanks: [...room.tanks, tank], nextTankId: id + 1 }, id };
}

/** Déplace (ou tourne) le bac `id` à `placement`. Refus comme `tankPlacementRefusal`. Pur. */
export function moveTank(room: RoomState, id: number, placement: TankPlacement): RoomLayoutResult {
  const tank = findTank(room, id);
  if (tank === undefined) {
    return { ok: false, reason: 'bac-inconnu' };
  }
  const refusal = tankPlacementRefusal(room, tank, placement);
  if (refusal !== null) {
    return { ok: false, reason: refusal };
  }
  return { ok: true, room: replaceTank(room, { ...tank, placement }), id };
}

/**
 * Retire le bac `id` et ses animaux. Refus : bac inconnu, ou dernier bac de la pièce. La
 * confirmation d'un bac peuplé revient à l'interface (`tankAnimalCount`). Les identifiants et
 * graines des autres bacs ne changent pas. Pur.
 */
export function removeTank(room: RoomState, id: number): RoomLayoutResult {
  if (findTank(room, id) === undefined) {
    return { ok: false, reason: 'bac-inconnu' };
  }
  if (room.tanks.length === 1) {
    return { ok: false, reason: 'dernier-bac' };
  }
  return { ok: true, room: { ...room, tanks: room.tanks.filter((t) => t.id !== id) }, id };
}

/**
 * Renomme le bac `id` (nom normalisé par `normalizeTankName`, 1 à `MAX_TANK_NAME_LENGTH`
 * caractères en unités UTF-16, comme la validation du schéma 2). `null` si refusé.
 */
export function renameTank(room: RoomState, id: number, name: string): RoomState | null {
  const tank = findTank(room, id);
  const clean = cleanTankName(name);
  return tank === undefined || clean === null ? null : replaceTank(room, { ...tank, name: clean });
}

/** Nombre d'animaux du bac (confirmation avant de retirer un bac peuplé). */
export function tankAnimalCount(tank: RoomTank): number {
  return tank.world.entities.length;
}

function cleanTankName(name: string | undefined): string | null {
  const clean = typeof name === 'string' ? normalizeTankName(name) : '';
  return clean.length === 0 || clean.length > MAX_TANK_NAME_LENGTH ? null : clean;
}

function replaceTank(room: RoomState, tank: RoomTank): RoomState {
  return { ...room, tanks: room.tanks.map((t) => (t.id === tank.id ? tank : t)) };
}

/**
 * Problèmes de disposition d'une pièce relue (lot 2) : meubles aux identifiants strictement
 * croissants inférieurs au compteur, sans chevauchement ; bacs posés valides
 * (`tankPlacementRefusal`). Liste vide si la pièce est cohérente.
 */
export function roomLayoutProblems(room: RoomState): string[] {
  const problems: string[] = [];
  if (room.furniture.length > MAX_ROOM_SUPPORTS) {
    problems.push(`trop de meubles (${MAX_ROOM_SUPPORTS} au plus)`);
  }
  room.furniture.forEach((item, i) => {
    const previous = room.furniture[i - 1];
    if (previous !== undefined && item.id <= previous.id) {
      problems.push(`meuble ${item.id} : identifiants non strictement croissants`);
    }
    if (item.id >= room.nextFurnitureId) {
      problems.push(`meuble ${item.id} : identifiant ≥ nextFurnitureId`);
    }
    const refusal = supportRefusal(room, item);
    if (refusal !== null) {
      problems.push(`meuble ${item.id} : ${refusal}`);
    }
  });
  for (const tank of room.tanks) {
    const refusal =
      tank.placement === null ? null : tankPlacementRefusal(room, tank, tank.placement);
    if (refusal !== null) {
      problems.push(`bac ${tank.id} : ${refusal}`);
    }
  }
  return problems;
}
