import { placeDimensions, isTankResizable } from './environment';
import type { RoomQuarter } from './room';
import {
  cm,
  cmBoxesOverlap as overlaps,
  insideRoomFloor as insideFloor,
  isCentimetric,
  type CmBox,
} from './room-cm-box';
import {
  ROOM_CEILING_CM,
  SUPPORT_CATALOG,
  placementLevel,
  supportLevel,
  type RoomSupport,
  type SupportLevel,
  type TankPlacement,
} from './room-support-catalog';
import type { RoomState, RoomTank } from './room-state';
import type { TankDimensions } from './tank';

/**
 * Règles de pose de la pièce de N bacs (lot 2, ADR 0073 ; niveaux : ADR 0102) : boîtes au
 * centimètre des meubles et des bacs, refus de pose d'un bac ou d'un meuble, refus de
 * redimensionnement. Extrait de `room-state.ts` (#1214), qui le réexporte. Pur.
 */

/** Raisons d'un refus de pose, d'ajout ou de retrait. */
export type RoomLayoutRefusal =
  | 'piece-pleine'
  | 'bac-inconnu'
  | 'meuble-inconnu'
  | 'hors-piece'
  | 'hors-support'
  | 'chevauchement'
  | 'support-occupe'
  | 'trop-haut'
  | 'jardin'
  | 'dernier-bac'
  | 'position-invalide';

/** Vrai si `value` est un quart de tour (0 à 3). */
export function isQuarter(value: unknown): value is RoomQuarter {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

/** Centre (mètres, au centimètre) et quart de tour d'une emprise au sol. */
interface FootprintCenter {
  readonly x: number;
  readonly z: number;
  readonly quarter: RoomQuarter;
}

/** Centre de la colonne réservée aux bacs à la position historique. */
const ROOM_CENTER: FootprintCenter = { x: 0, z: 0, quarter: 0 };

/**
 * Boîte centrée en `center` d'une emprise `width` × `depth` tournée de `center.quarter`, de
 * `minY` à `maxY` (cm).
 */
function footprintBox(
  { x, z, quarter }: FootprintCenter,
  width: number,
  depth: number,
  minY: number,
  maxY: number,
): CmBox {
  const [w, d] = quarter % 2 === 0 ? [width, depth] : [depth, width];
  // Les demi-cotes impaires tombent au demi-centimètre : on compte en demi-centimètres.
  const cx = cm(x) * 2;
  const cz = cm(z) * 2;
  return {
    minX: cx - w,
    maxX: cx + w,
    minY: minY * 2,
    maxY: maxY * 2,
    minZ: cz - d,
    maxZ: cz + d,
  };
}

/** Dimensions d'un bac (les siennes, sinon celles de son environnement). */
export function tankDimensionsOf(tank: RoomTank): TankDimensions {
  return placeDimensions(
    tank.world.dimensions === undefined
      ? tank.world.environment
      : { environment: tank.world.environment, dimensions: tank.world.dimensions },
  );
}

function supportBox(support: RoomSupport): CmBox {
  const model = SUPPORT_CATALOG[support.kind];
  return footprintBox(support, model.width, model.depth, 0, model.height);
}

/** Hauteur maximale d'une colonne réservée (bac à la position historique). */
const COLUMN_TOP = 1_000_000;

/**
 * Boîte d'un bac posé, ou colonne réservée au centre pour un bac à la position historique
 * (`placement` `null` : bac et meuble implicite, jusqu'au plafond), ou `null` au jardin.
 */
function tankBox(room: RoomState, tank: RoomTank, placement = tank.placement): CmBox | null {
  if (tank.place === 'jardin') {
    return null;
  }
  const dims = tankDimensionsOf(tank);
  const width = cm(dims.width);
  const depth = cm(dims.depth);
  if (placement === null) {
    return footprintBox(ROOM_CENTER, width + 4, depth + 4, 0, COLUMN_TOP);
  }
  const support =
    placement.supportId === null
      ? null
      : room.furniture.find((item) => item.id === placement.supportId);
  const level =
    support === undefined || support === null
      ? undefined
      : supportLevel(support.kind, placementLevel(placement));
  const base = level?.height ?? 0;
  return footprintBox(placement, width, depth, base, base + cm(dims.height));
}

/**
 * Raison du refus de poser le bac `tank` à `placement` dans `room` (le bac lui-même, s'il y
 * est déjà, est ignoré), ou `null` si la pose est permise : coordonnées au centimètre, support
 * existant et niveau de ce support (0 au sol), emprise entièrement sur le plateau du niveau
 * (ou sur le sol de la pièce), bac sous la tablette du dessus et sous le plafond
 * (`trop-haut`), aucun chevauchement avec un autre meuble ou un autre bac (se toucher est
 * permis).
 */
export function tankPlacementRefusal(
  room: RoomState,
  tank: RoomTank,
  placement: TankPlacement,
): RoomLayoutRefusal | null {
  if (tank.place === 'jardin') {
    return 'jardin';
  }
  if (!isCentimetric(placement.x) || !isCentimetric(placement.z) || !isQuarter(placement.quarter)) {
    return 'position-invalide';
  }
  const seat = placementSeat(room, placement);
  if (typeof seat === 'string') {
    return seat;
  }
  const box = tankBox(room, tank, placement) as CmBox;
  if (!insideFloor(box)) {
    return 'hors-piece';
  }
  const refusal = seat === null ? null : seatRefusal(box, seat);
  if (refusal !== null) {
    return refusal;
  }
  if (box.maxY > ROOM_CEILING_CM * 2) {
    return 'trop-haut';
  }
  return collides(room, tank, box, seat?.support.id) ? 'chevauchement' : null;
}

/** Meuble et niveau qui portent un bac. */
interface TankSeat {
  readonly support: RoomSupport;
  readonly level: SupportLevel;
}

/** Siège visé par `placement` (`null` : au sol), ou refus : meuble ou niveau inconnu. */
function placementSeat(
  room: RoomState,
  placement: TankPlacement,
): TankSeat | null | RoomLayoutRefusal {
  const levelIndex = placementLevel(placement);
  if (placement.supportId === null) {
    return levelIndex === 0 ? null : 'position-invalide';
  }
  const support = room.furniture.find((item) => item.id === placement.supportId);
  if (support === undefined) {
    return 'meuble-inconnu';
  }
  const level = supportLevel(support.kind, levelIndex);
  return level === undefined ? 'position-invalide' : { support, level };
}

/** Refus du siège : emprise hors du plateau du niveau, ou bac plus haut que sa hauteur libre. */
function seatRefusal(box: CmBox, { support, level }: TankSeat): RoomLayoutRefusal | null {
  const top = footprintBox(support, level.width, level.depth, 0, level.height);
  if (box.minX < top.minX || box.maxX > top.maxX || box.minZ < top.minZ || box.maxZ > top.maxZ) {
    return 'hors-support';
  }
  if (level.clearance !== null && box.maxY > (level.height + level.clearance) * 2) {
    return 'trop-haut';
  }
  return null;
}

/**
 * Vrai si `box` chevauche un meuble autre que son support (`supportId`) ou un autre bac que
 * `tank` : son propre meuble ne gêne pas, plateau et hauteur libre sont vérifiés à part.
 */
function collides(
  room: RoomState,
  tank: RoomTank,
  box: CmBox,
  supportId: number | undefined,
): boolean {
  for (const item of room.furniture) {
    if (item.id !== supportId && overlaps(box, supportBox(item))) {
      return true;
    }
  }
  for (const other of room.tanks) {
    const otherBox = other.id === tank.id ? null : tankBox(room, other);
    if (otherBox !== null && overlaps(box, otherBox)) {
      return true;
    }
  }
  return false;
}

/** Raison du refus d'un meuble `support` dans `room` (lui-même ignoré), ou `null`. */
export function supportRefusal(room: RoomState, support: RoomSupport): RoomLayoutRefusal | null {
  const box = supportBox(support);
  if (!insideFloor(box)) {
    return 'hors-piece';
  }
  for (const item of room.furniture) {
    if (item.id !== support.id && overlaps(box, supportBox(item))) {
      return 'chevauchement';
    }
  }
  for (const tank of room.tanks) {
    const carried = tank.placement?.supportId === support.id;
    const other = carried ? null : tankBox(room, tank);
    if (other !== null && overlaps(box, other)) {
      return 'chevauchement';
    }
  }
  return null;
}

/**
 * Raison du refus de redimensionner le bac `id` à `dimensions` (#311), ou `null` si la
 * disposition reste cohérente : un bac posé doit tenir sur son plateau sans chevaucher ; la
 * colonne d'un bac à la position historique ne doit chevaucher ni meuble ni bac posé. Sans
 * cette vérification, la sauvegarde (`serializeRoom`) refuserait la pièce. Au jardin, ou pour
 * un environnement aux dimensions fixes, toujours `null` (rien ne change dans la pièce).
 */
export function tankResizeRefusal(
  room: RoomState,
  id: number,
  dimensions: TankDimensions,
): RoomLayoutRefusal | null {
  const tank = room.tanks.find((item) => item.id === id);
  if (tank === undefined) {
    return 'bac-inconnu';
  }
  if (tank.place === 'jardin' || !isTankResizable(tank.world.environment)) {
    return null;
  }
  const resized: RoomTank = { ...tank, world: { ...tank.world, dimensions } };
  if (resized.placement !== null) {
    return tankPlacementRefusal(room, resized, resized.placement);
  }
  const column = tankBox(room, resized) as CmBox;
  for (const item of room.furniture) {
    if (overlaps(column, supportBox(item))) {
      return 'chevauchement';
    }
  }
  // Les bacs à la position historique partagent le centre (un seul affiché à la fois).
  for (const other of room.tanks) {
    const otherBox = other.id === id || other.placement === null ? null : tankBox(room, other);
    if (otherBox !== null && overlaps(column, otherBox)) {
      return 'chevauchement';
    }
  }
  return null;
}
