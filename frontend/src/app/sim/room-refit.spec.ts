import { createPrng, type Prng } from '../core/random/prng';
import { DEFAULT_ROOM, ROOM_ITEM_KINDS, ROOM_LIMITS, type Room, type RoomItem } from './room';
import {
  boxesOverlap,
  dropRoomItem,
  floatingRoomItems,
  footprintRefusal,
  footprintsOverlap,
  roomArea,
  roomHeadroom,
  roomItemBox,
  tidyRoom,
  type Footprint,
  type RoomDropRequest,
} from './room-furniture';
import { refitRoom } from './room-refit';
import { DEFAULT_TANK, MAX_TANK, TANK_LIMITS, type TankDimensions } from './tank';

const MIN_TANK: TankDimensions = {
  width: TANK_LIMITS.width.min,
  height: TANK_LIMITS.height.min,
  depth: TANK_LIMITS.depth.min,
};
const SHOWN: Room = { ...DEFAULT_ROOM, shown: true };
/** Table contre le meuble du bac par défaut (face droite à x = 0,62 m). */
const TABLE_BESIDE: RoomItem = { kind: 'table-basse', x: 1.12, z: 0, quarter: 0 };

function roomOf(...items: RoomItem[]): Room {
  return { ...SHOWN, items };
}

/** Raisons pour lesquelles la pièce n'est pas en ordre autour de `dims` (vide : en ordre). */
function disorder(room: Room, dims: TankDimensions, obstacles: readonly Footprint[] = []) {
  const items = room.items ?? [];
  const boxes = items.map(roomItemBox);
  const found = boxes.flatMap((box, i) => [
    ...[footprintRefusal(box, dims, obstacles)].filter((reason) => reason !== null),
    ...(box.maxY > roomHeadroom(room, dims) + 1e-6 ? ['trop-haut'] : []),
    ...boxes.slice(i + 1).flatMap((other) => (boxesOverlap(box, other) ? ['chevauche'] : [])),
  ]);
  return [...found, ...floatingRoomItems(items).map(() => 'en-l-air')];
}

function pick<T>(prng: Prng, values: readonly T[]): T {
  return values[Math.floor(prng.next() * values.length)];
}

/** Pièce de `count` lâchers au hasard, acceptés par `dropRoomItem` autour de `dims`. */
function randomRoom(prng: Prng, dims: TankDimensions, count: number): Room {
  const area = roomArea(dims);
  let room = SHOWN;
  for (let i = 0; i < count; i++) {
    const request: RoomDropRequest = {
      kind: pick(prng, ROOM_ITEM_KINDS),
      x: area.minX + prng.next() * (area.maxX - area.minX),
      z: area.minZ + prng.next() * (area.maxZ - area.minZ),
      quarter: pick(prng, [0, 1, 2, 3] as const),
    };
    const result = dropRoomItem(room, dims, request);
    room = result.ok ? { ...room, items: result.items } : room;
  }
  return room;
}

describe('refitRoom : meubles gênés par un bac redimensionné (#200)', () => {
  it('sans élément, ou sans élément gêné : même objet', () => {
    expect(refitRoom(SHOWN, MAX_TANK)).toBe(SHOWN);
    const far = roomOf({ kind: 'canape', x: 0, z: 2, quarter: 2 });
    expect(refitRoom(far, MAX_TANK)).toBe(far);
  });

  it('bac agrandi : l’élément gêné s’écarte juste assez, à côté du nouveau meuble', () => {
    const room = roomOf(TABLE_BESIDE);
    expect(disorder(room, MAX_TANK)).toEqual(['meuble-bac']);
    const refitted = refitRoom(room, MAX_TANK);
    // Meuble du bac de 2 m : face droite à x = 1,02 m, table d'un mètre de long.
    expect(refitted.items).toEqual([{ ...TABLE_BESIDE, x: 1.52 }]);
    expect(disorder(refitted, MAX_TANK)).toEqual([]);
    expect(room.items).toEqual([TABLE_BESIDE]);
  });

  it('bac réduit : le mur qui se rapproche repousse l’élément, la porte aussi', () => {
    const wall = roomArea(MAX_TANK);
    const plant: RoomItem = { kind: 'plante-pot', x: wall.minX + 0.16, z: 0, quarter: 0 };
    const refitted = refitRoom(roomOf(plant), MIN_TANK);
    expect(refitted.items?.[0].x).toBeCloseTo(roomArea(MIN_TANK).minX + 0.16, 9);
    expect(refitted.items?.[0].z).toBe(0);

    const { door } = roomArea(MIN_TANK);
    const inDoorway: RoomItem = { kind: 'plante-pot', x: 2.9, z: 2, quarter: 0 };
    expect(footprintsOverlap(roomItemBox(inDoorway), door)).toBe(true);
    expect(disorder(refitRoom(roomOf(inDoorway), MIN_TANK), MIN_TANK)).toEqual([]);
  });

  it('un élément déplacé emporte ce qu’il porte, même pose relative ; les autres ne bougent pas', () => {
    const plant: RoomItem = { kind: 'plante-pot', x: 1.3, z: 0.05, quarter: 1, elevation: 0.4 };
    const sofa: RoomItem = { kind: 'canape', x: -2, z: 1, quarter: 1 };
    const refitted = refitRoom(roomOf(plant, sofa, TABLE_BESIDE), MAX_TANK);
    expect(refitted.items).toEqual([{ ...plant, x: 1.7 }, sofa, { ...TABLE_BESIDE, x: 1.52 }]);
    expect(refitted.items?.[1]).toBe(sofa);
  });

  it('élément porté seul gêné : il descend au parquet, son support reste', () => {
    // Table à 2 cm du nouveau meuble ; le pot, à cheval sur son bord, entre dedans.
    const table: RoomItem = { ...TABLE_BESIDE, x: 1.54 };
    const plant: RoomItem = { kind: 'plante-pot', x: 1.1, z: 0, quarter: 0, elevation: 0.4 };
    const room = roomOf(table, plant);
    const refitted = refitRoom(room, MAX_TANK);
    expect(refitted.items?.[0]).toBe(table);
    expect(refitted.items?.[1].elevation).toBeUndefined();
    expect(disorder(refitted, MAX_TANK)).toEqual([]);
  });

  it('la place libre tient compte des autres éléments et des bacs et meubles posés', () => {
    const neighbour: RoomItem = { kind: 'etagere', x: 1.77, z: 0, quarter: 1 };
    const obstacle: Footprint = { minX: 0.3, maxX: 2.4, minZ: 0.4, maxZ: 1 };
    const refitted = refitRoom(roomOf(TABLE_BESIDE, neighbour), MAX_TANK, [obstacle]);
    expect(refitted.items?.[1]).toBe(neighbour);
    expect(disorder(refitted, MAX_TANK, [obstacle])).toEqual([]);
  });

  it('à distance égale, vers l’avant puis vers la droite', () => {
    const plant: RoomItem = { kind: 'plante-pot', x: 0, z: 1.5, quarter: 0 };
    const aside: Footprint = { minX: -0.3, maxX: 0.3, minZ: 1, maxZ: 2 };
    expect(refitRoom(roomOf(plant), DEFAULT_TANK, [aside]).items).toEqual([{ ...plant, x: 0.46 }]);
    const ahead: Footprint = { minX: -1, maxX: 1, minZ: 1.2, maxZ: 1.8 };
    expect(refitRoom(roomOf(plant), DEFAULT_TANK, [ahead]).items).toEqual([{ ...plant, z: 1.96 }]);
  });

  it('bac ou meuble du bac moins haut : ce qui dépasse les poutres descend au parquet', () => {
    const shelf: RoomItem = { kind: 'etagere', x: -2, z: 1, quarter: 0 };
    const pile = [shelf, { ...shelf, elevation: 0.8 }, { ...shelf, elevation: 1.6 }];
    const high: Room = { shown: true, cabinetHeight: ROOM_LIMITS.cabinetHeight.max, items: pile };
    const tall = { ...DEFAULT_TANK, height: TANK_LIMITS.height.max };
    expect(disorder(high, tall)).toEqual([]);

    const low: Room = { ...high, cabinetHeight: ROOM_LIMITS.cabinetHeight.min };
    for (const [room, dims] of [
      [low, DEFAULT_TANK],
      [
        { ...high, cabinetHeight: 0.75 },
        { ...DEFAULT_TANK, height: TANK_LIMITS.height.min },
      ],
    ] as const) {
      expect(disorder(room, dims)).toContain('trop-haut');
      const refitted = refitRoom(room, dims);
      expect(refitted.items?.slice(0, 2)).toEqual(pile.slice(0, 2));
      expect(refitted.items?.[2].elevation).toBeUndefined();
      expect(disorder(refitted, dims)).toEqual([]);
    }
  });

  it('sans place libre : l’élément reste où il est, rien n’est supprimé', () => {
    const area = roomArea(MAX_TANK);
    const room = roomOf(TABLE_BESIDE);
    expect(refitRoom(room, MAX_TANK, [area])).toBe(room);
  });

  it('pile sans place d’un bloc : ce qu’elle porte part seul, puis elle trouve la sienne', () => {
    // Le pot dépasse de la table, donc du couloir. Couloir libre d'un mètre sur cinquante centimètres, et une case pour le pot.
    const plant: RoomItem = { kind: 'plante-pot', x: 1.58, z: 0.2, quarter: 0, elevation: 0.4 };
    const area = roomArea(MAX_TANK);
    const walls: Footprint[] = [
      { ...area, maxX: 1.02 },
      { ...area, minX: 2.02, maxZ: 1 },
      { ...area, minX: 1.02, maxX: 2.02, minZ: 0.25, maxZ: 1 },
      { ...area, minX: 1.02, maxX: 2.02, maxZ: -0.25 },
      { ...area, minX: 1.4, minZ: 1 },
    ];
    const refitted = refitRoom(roomOf({ ...TABLE_BESIDE, x: 1.42 }, plant), MAX_TANK, walls);
    expect(refitted.items?.[0]).toEqual({ ...TABLE_BESIDE, x: 1.52 });
    expect(refitted.items?.[1]).toMatchObject({ kind: 'plante-pot' });
    expect(disorder(refitted, MAX_TANK, walls)).toEqual([]);
  });

  it('la place trouvée est la plus proche de toutes (recherche exhaustive au centimètre)', () => {
    const plant: RoomItem = { kind: 'plante-pot', x: 1.3, z: 0.1, quarter: 0 };
    const obstacles: Footprint[] = [
      { minX: 1.1, maxX: 1.6, minZ: -0.2, maxZ: 0.5 },
      { minX: 1.5, maxX: 2, minZ: 0.3, maxZ: 0.9 },
      { minX: 1, maxX: 1.4, minZ: 0.6, maxZ: 1.1 },
    ];
    const [moved] = refitRoom(roomOf(plant), MAX_TANK, obstacles).items ?? [];
    let nearest = Infinity;
    for (let dx = -150; dx <= 150; dx++) {
      for (let dz = -150; dz <= 150; dz++) {
        const box = roomItemBox({ ...plant, x: plant.x + dx / 100, z: plant.z + dz / 100 });
        if (dx * dx + dz * dz < nearest && footprintRefusal(box, MAX_TANK, obstacles) === null) {
          nearest = dx * dx + dz * dz;
        }
      }
    }
    expect(nearest).toBeGreaterThan(0);
    expect(nearest).toBeLessThan(Infinity);
    const distance = ((moved.x - plant.x) * 100) ** 2 + ((moved.z - plant.z) * 100) ** 2;
    expect(distance).toBeCloseTo(nearest, 6);
  });

  it('pièces au hasard : en ordre aux dimensions minimales et maximales, rien de perdu ni de gratuit', () => {
    let moves = 0;
    for (let seed = 1; seed <= 60; seed++) {
      for (const [from, to] of [
        [DEFAULT_TANK, MAX_TANK],
        [DEFAULT_TANK, MIN_TANK],
        [MAX_TANK, MIN_TANK],
        [MIN_TANK, MAX_TANK],
      ]) {
        const room = randomRoom(createPrng(seed), from, 8);
        expect(disorder(room, from)).toEqual([]);
        const refitted = refitRoom(room, to);
        expect(disorder(refitted, to)).toEqual([]);
        expect(refitted.items?.map((item) => [item.kind, item.quarter])).toEqual(
          room.items?.map((item) => [item.kind, item.quarter]),
        );
        moves += refitted === room ? 0 : 1;
        // Déterministe, stable, et relue d'une sauvegarde à l'identique.
        expect(refitRoom(room, to)).toEqual(refitted);
        expect(refitRoom(refitted, to)).toBe(refitted);
        expect(tidyRoom(refitted)).toEqual(refitted);
      }
    }
    expect(moves).toBeGreaterThan(60);
  });

  it('curseur cran par cran : pas de dérive, l’élément ne bouge que poussé', () => {
    let room = roomOf(TABLE_BESIDE);
    const widths = [1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2];
    for (const width of widths) {
      room = refitRoom(room, { ...DEFAULT_TANK, width });
    }
    expect(room.items).toEqual([{ ...TABLE_BESIDE, x: 1.52 }]);
    const grown = room;
    for (const width of [...widths].reverse()) {
      room = refitRoom(room, { ...DEFAULT_TANK, width });
    }
    expect(room).toBe(grown);
  });
});
