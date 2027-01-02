import type { Room, RoomItem } from './room';
import {
  atElevation,
  carriedBy,
  EPS,
  footprintRefusal,
  footprintsOverlap,
  roomArea,
  roomHeadroom,
  roomItemBox,
  snap,
  type Footprint,
} from './room-furniture';
import type { TankDimensions } from './tank';

/**
 * Meubles de la pièce remis en place quand le bac ou son meuble change de taille (#200,
 * ADR 0234) : le meuble du bac, les murs et la porte suivent les dimensions du bac
 * (`roomArea`), les poutres suivent sa hauteur et celle de son meuble. Ce qui se retrouve
 * gêné va à la place libre la plus proche au parquet ; le reste ne bouge pas. Pur.
 */

/** Pièce d'arrivée : ce qui borne et occupe le parquet, et la hauteur sous les poutres. */
interface RefitSpace {
  readonly dims: TankDimensions;
  /** Meubles supports et bacs posés de la pièce de N bacs (`layoutFootprints`). */
  readonly obstacles: readonly Footprint[];
  readonly headroom: number;
}

/** Déplacement horizontal, en centimètres entiers. */
interface Shift {
  readonly dx: number;
  readonly dz: number;
}

/**
 * Pièce `room` autour d'un bac `dims`, éléments gênés déplacés : un élément hors de la pièce,
 * dans le meuble du bac, devant la porte, dans un obstacle (`obstacles`) ou plus haut que le
 * dessous des poutres va, avec ce qu'il porte, à la place libre la plus proche au parquet.
 * Un élément qui n'est pas gêné garde sa pose ; sans place libre, un élément reste où il est :
 * aucun n'est supprimé. L'ordre de la liste est gardé. Suppose une pièce posée (`tidyRoom`),
 * et la rend posée. Même objet si rien ne bouge ; ne modifie jamais `room`.
 */
export function refitRoom(
  room: Room,
  dims: TankDimensions,
  obstacles: readonly Footprint[] = [],
): Room {
  const space: RefitSpace = { dims, obstacles, headroom: roomHeadroom(room, dims) };
  let items = room.items ?? [];
  // Un élément déplacé n'est plus gêné et n'en gêne aucun autre : chaque tour en règle au
  // moins un, et peut libérer la place qui manquait à un autre.
  for (let next = firstMove(items, space); next !== null; next = firstMove(items, space)) {
    items = next;
  }
  return items === (room.items ?? items) ? room : { ...room, items };
}

/** Éléments après le premier déplacement possible, du plus bas au plus haut ; `null` sinon. */
function firstMove(items: readonly RoomItem[], space: RefitSpace): readonly RoomItem[] | null {
  const hindered = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => isHindered(item, space))
    .sort((a, b) => (a.item.elevation ?? 0) - (b.item.elevation ?? 0) || a.index - b.index);
  for (const { index } of hindered) {
    const moved = movedToFloor(items, index, space);
    if (moved !== null) {
      return moved;
    }
  }
  return null;
}

function isHindered(item: RoomItem, { dims, obstacles, headroom }: RefitSpace): boolean {
  const box = roomItemBox(item);
  return footprintRefusal(box, dims, obstacles) !== null || box.maxY > headroom + EPS;
}

/**
 * Élément `index` et ce qu'il porte, d'un bloc, à la place libre la plus proche au parquet ;
 * `null` s'il n'y en a aucune.
 */
function movedToFloor(
  items: readonly RoomItem[],
  index: number,
  space: RefitSpace,
): readonly RoomItem[] | null {
  const group = carriedBy(items, index).add(index);
  const base = items[index].elevation ?? 0;
  const lowered = items.map((item, i) =>
    group.has(i) ? atElevation(item, snap((item.elevation ?? 0) - base)) : item,
  );
  const boxes = lowered.filter((_, i) => group.has(i)).map(roomItemBox);
  if (boxes.some((box) => box.maxY > space.headroom + EPS)) {
    return null;
  }
  const area = roomArea(space.dims);
  const others = lowered.filter((_, i) => !group.has(i)).map(roomItemBox);
  const taken = [area.cabinet, area.door, ...space.obstacles, ...others];
  const shift = nearestShift(boxes, area, taken);
  if (shift === null) {
    return null;
  }
  return lowered.map((item, i) =>
    group.has(i)
      ? { ...item, x: snap(item.x + shift.dx / 100), z: snap(item.z + shift.dz / 100) }
      : item,
  );
}

/**
 * Plus petit déplacement qui met toutes les emprises `boxes`, d'un bloc, dans `area` et hors
 * de `taken`. Exact au centimètre : la place la plus proche est sur place, ou contre un bord
 * (de l'aire ou d'une emprise prise) selon chaque axe. À distance égale, vers l'avant (+Z) et
 * la droite (+X). `null` s'il n'y a aucune place.
 */
function nearestShift(
  boxes: readonly Footprint[],
  area: Footprint,
  taken: readonly Footprint[],
): Shift | null {
  const alongX = axisShifts(boxes.map(spanX), spanX(area), taken.map(spanX));
  const alongZ = axisShifts(boxes.map(spanZ), spanZ(area), taken.map(spanZ));
  let best: Shift | null = null;
  let bestDistance = Infinity;
  for (const dz of alongZ) {
    if (dz * dz >= bestDistance) {
      break;
    }
    const dx = alongX.find(
      (x) => x * x + dz * dz >= bestDistance || isFree(boxes, { dx: x, dz }, taken),
    );
    if (dx !== undefined && dx * dx + dz * dz < bestDistance) {
      best = { dx, dz };
      bestDistance = dx * dx + dz * dz;
    }
  }
  return best;
}

/** Étendue sur un axe (mètres). */
type Span = readonly [min: number, max: number];
const spanX = (box: Footprint): Span => [box.minX, box.maxX];
const spanZ = (box: Footprint): Span => [box.minZ, box.maxZ];

/**
 * Déplacements utiles sur un axe (cm), du plus petit au plus grand, positif d'abord : nul, et
 * ceux qui amènent une étendue de `spans` contre un bord de `area` ou de `taken`, du côté
 * libre. Seuls restent ceux qui gardent tout `spans` dans `area`.
 */
function axisShifts(spans: readonly Span[], area: Span, taken: readonly Span[]): number[] {
  const min = Math.max(...spans.map((span) => atLeast(area[0] - span[0])));
  const max = Math.min(...spans.map((span) => atMost(area[1] - span[1])));
  const shifts = new Set([0, min, max]);
  for (const span of spans) {
    for (const other of taken) {
      shifts.add(atMost(other[0] - span[1]));
      shifts.add(atLeast(other[1] - span[0]));
    }
  }
  return [...shifts]
    .filter((shift) => shift >= min && shift <= max)
    .sort((a, b) => Math.abs(a) - Math.abs(b) || b - a);
}

/** Plus petit nombre entier de centimètres qui vaut au moins `meters`. */
function atLeast(meters: number): number {
  return Math.ceil((meters - EPS) * 100);
}

/** Plus grand nombre entier de centimètres qui vaut au plus `meters`. */
function atMost(meters: number): number {
  return Math.floor((meters + EPS) * 100);
}

/** Vrai si les emprises `boxes`, déplacées de `shift`, ne touchent l'intérieur d'aucune de `taken`. */
function isFree(
  boxes: readonly Footprint[],
  { dx, dz }: Shift,
  taken: readonly Footprint[],
): boolean {
  return boxes.every((box) => {
    const moved = {
      minX: box.minX + dx / 100,
      maxX: box.maxX + dx / 100,
      minZ: box.minZ + dz / 100,
      maxZ: box.maxZ + dz / 100,
    };
    return !taken.some((other) => footprintsOverlap(moved, other));
  });
}
