import {
  findSupportSpot,
  findTankSpot,
  layoutFootprints,
  SPOT_STEP_CM,
  SUPPORT_GAP_CM,
  type FloorRect,
} from './room-layout';
import type { RoomQuarter } from './room';
import {
  createRoom,
  type RoomState,
  type RoomSupport,
  type RoomTank,
  type SupportKind,
  type TankPlacement,
} from './room-state';
import type { TankDimensions } from './tank';

/**
 * Recherche d'un emplacement libre, à valeurs exactes (#26) : ordre des places essayées, pas,
 * jour laissé, contact bord à bord. Cotes des cas : commode 120 × 50 cm, étagère basse
 * 160 × 45, étagère d'animalerie 122 × 50 au niveau 0 ; petit bac 60 × 30, moyen 100 × 40.
 */

/** Aire au sol, en mètres. */
function rect(minX: number, maxX: number, minZ: number, maxZ: number): FloorRect {
  return { minX, maxX, minZ, maxZ };
}

/** Pièce sans bac ni meuble : rien ne réserve le centre. */
const EMPTY: RoomState = { ...createRoom(42), tanks: [] };

/** Bac historique de la pièce par défaut, modèle des bacs posés à la main. */
const MODEL: RoomTank = createRoom(42).tanks[0]!;

/** Bac posé à la main, sans passer par les règles de pose. */
function posedTank(
  id: number,
  placement: TankPlacement,
  dimensions: TankDimensions,
  place: RoomTank['place'] = 'piece',
): RoomTank {
  return { ...MODEL, id, place, placement, world: { ...MODEL.world, dimensions } };
}

describe('réglages de la recherche', () => {
  it('pas de 10 cm, jour de 20 cm', () => {
    expect(SPOT_STEP_CM).toBe(10);
    expect(SUPPORT_GAP_CM).toBe(20);
  });
});

describe('findSupportSpot : bords de l’aire', () => {
  it('une aire à la taille exacte du meuble l’accepte, au centre ou décalée', () => {
    expect(findSupportSpot(EMPTY, 'commode', rect(-0.6, 0.6, 0.75, 1.25))).toEqual({ x: 0, z: 1 });
    expect(findSupportSpot(EMPTY, 'commode', rect(0.5, 1.7, 0.75, 1.25))).toEqual({
      x: 1.1,
      z: 1,
    });
  });

  it.each([
    ['à gauche', rect(-0.59, 0.6, 0.75, 1.25)],
    ['à droite', rect(-0.6, 0.59, 0.75, 1.25)],
    ['au fond', rect(-0.6, 0.6, 0.76, 1.25)],
    ['devant', rect(-0.6, 0.6, 0.75, 1.24)],
  ])('un centimètre de moins %s : aucune place', (_side, area) => {
    expect(findSupportSpot(EMPTY, 'commode', area)).toBeNull();
  });

  it('la place la plus éloignée du centre est essayée, même dans une aire décentrée', () => {
    const spot = findSupportSpot(EMPTY, 'commode', rect(-1.8, 0.7, 0.75, 1.25), [
      rect(-0.6, 0.7, 0, 2),
    ]);
    expect(spot).toEqual({ x: -1.2, z: 1 });
  });

  it('aucune place essayée au-delà du bord le plus proche du centre', () => {
    // L'obstacle gêne toutes les places de l'aire (−120 à 10) ; 20 cm, hors de l'aire, le touche.
    const spot = findSupportSpot(EMPTY, 'commode', rect(-1.8, 0.7, 0.75, 1.25), [
      rect(-0.7, -0.4, 0, 2),
    ]);
    expect(spot).toBeNull();
  });

  it('avance par pas de 10 cm jusqu’au dernier rang, puis renonce', () => {
    const area = rect(-0.6, 0.6, -1, -0.3);
    expect(findSupportSpot(EMPTY, 'commode', area)).toEqual({ x: 0, z: -0.75 });
    // Rangs −75 et −65 pris ; le rang −55, dernier de l'aire, touche l'obstacle.
    expect(findSupportSpot(EMPTY, 'commode', area, [rect(-1, 1, -1, -0.8)])).toEqual({
      x: 0,
      z: -0.55,
    });
    expect(findSupportSpot(EMPTY, 'commode', area, [rect(-1, 1, -1, -0.79)])).toBeNull();
  });
});

describe('findSupportSpot : obstacles', () => {
  /** Une seule place : centre (2 ; 1), emprise de 1,4 à 2,6 m sur 0,75 à 1,25 m. */
  const ONLY = rect(1.4, 2.6, 0.75, 1.25);

  it.each([
    ['à gauche', rect(1, 1.4, 0, 2), rect(1, 1.41, 0, 2)],
    ['à droite', rect(2.6, 3, 0, 2), rect(2.59, 3, 0, 2)],
    ['au fond', rect(1, 3, 0, 0.75), rect(1, 3, 0, 0.76)],
    ['devant', rect(1, 3, 1.25, 2), rect(1, 3, 1.24, 2)],
  ])('%s : se toucher est permis, mordre d’un centimètre non', (_side, touching, biting) => {
    expect(findSupportSpot(EMPTY, 'commode', ONLY, [touching])).toEqual({ x: 2, z: 1 });
    expect(findSupportSpot(EMPTY, 'commode', ONLY, [biting])).toBeNull();
    // Un seul obstacle gênant parmi plusieurs suffit.
    expect(findSupportSpot(EMPTY, 'commode', ONLY, [touching, biting])).toBeNull();
  });
});

describe('findSupportSpot : jour de 20 cm vers l’extérieur', () => {
  /** Obstacle central de 60 cm : premières places libres à ±90 cm. */
  const MIDDLE = rect(-0.3, 0.3, -3, 3);

  it('à droite d’abord, au fond, écarté de l’obstacle', () => {
    expect(findSupportSpot(EMPTY, 'commode', rect(-3, 3, -2, 2), [MIDDLE])).toEqual({
      x: 1.1,
      z: -1.75,
    });
  });

  it('le jour peut amener le meuble au bord de l’aire, pas au-delà', () => {
    const right = (maxX: number) =>
      findSupportSpot(EMPTY, 'commode', rect(-3, maxX, -2, 2), [MIDDLE]);
    expect(right(1.7)).toEqual({ x: 1.1, z: -1.75 });
    expect(right(1.69)).toEqual({ x: 0.9, z: -1.75 });
    const left = (minX: number) =>
      findSupportSpot(EMPTY, 'commode', rect(minX, 3, -2, 2), [rect(-0.3, 3, -3, 3)]);
    expect(left(-1.7)).toEqual({ x: -1.1, z: -1.75 });
    expect(left(-1.69)).toEqual({ x: -0.9, z: -1.75 });
  });

  it('pas de jour si un obstacle ou un autre meuble le prend', () => {
    const area = rect(-3, 3, -2, 2);
    const obstacles = [MIDDLE, rect(1.6, 2, -3, 3)];
    expect(findSupportSpot(EMPTY, 'commode', area, obstacles)).toEqual({ x: 0.9, z: -1.75 });
    const neighbour: RoomSupport = { id: 0, kind: 'commode', x: 2.2, z: -1.75, quarter: 0 };
    const room: RoomState = { ...EMPTY, furniture: [neighbour], nextFurnitureId: 1 };
    expect(findSupportSpot(room, 'commode', area, [MIDDLE])).toEqual({ x: 0.9, z: -1.75 });
  });
});

describe('findTankSpot : au sol', () => {
  const request = { environment: 'tropical', size: 'petit', supportId: null } as const;
  /** Aire à la taille exacte du petit bac (60 × 30 cm). */
  const ONLY = rect(1, 1.6, 1, 1.3);

  it('centre exact, sans niveau ; null si un obstacle prend la place', () => {
    const room = createRoom(42);
    expect(findTankSpot(room, request, ONLY)).toStrictEqual({
      supportId: null,
      x: 1.3,
      z: 1.15,
      quarter: 0,
    });
    expect(findTankSpot(room, request, ONLY, [rect(1.5, 2, 1, 2)])).toBeNull();
  });
});

describe('findTankSpot : ordre des places sur un plateau', () => {
  /** L'aire au sol ne compte pas pour un bac posé sur un meuble. */
  const NOWHERE = rect(0, 0, 0, 0);
  /** Centre du meuble, loin du bac historique (cm). */
  const CENTER = { x: 200, z: -150 };

  /**
   * Place trouvée, en centimètres depuis le centre du meuble. `taken` : zones du plateau déjà
   * prises [minX, maxX, minZ, maxZ], mêmes unités, du sol au plafond.
   */
  function spotOn(
    kind: SupportKind,
    size: 'petit' | 'moyen',
    taken: readonly (readonly [number, number, number, number])[] = [],
    quarter: RoomQuarter = 0,
  ): { x: number; z: number; level: number | undefined } | null {
    const support: RoomSupport = {
      id: 0,
      kind,
      x: CENTER.x / 100,
      z: CENTER.z / 100,
      quarter,
    };
    const blockers = taken.map(([minX, maxX, minZ, maxZ], i) =>
      posedTank(
        i + 1,
        {
          supportId: null,
          x: (CENTER.x + (minX + maxX) / 2) / 100,
          z: (CENTER.z + (minZ + maxZ) / 2) / 100,
          quarter: 0,
        },
        { width: (maxX - minX) / 100, depth: (maxZ - minZ) / 100, height: 2.2 },
      ),
    );
    const room: RoomState = {
      ...createRoom(42),
      tanks: [MODEL, ...blockers],
      nextTankId: blockers.length + 1,
      furniture: [support],
      nextFurnitureId: 1,
    };
    const spot = findTankSpot(room, { environment: 'tropical', size, supportId: 0 }, NOWHERE);
    return spot === null
      ? null
      : {
          x: Math.round(spot.x * 100) - CENTER.x,
          z: Math.round(spot.z * 100) - CENTER.z,
          level: spot.level,
        };
  }

  it('plateau de deux bacs ou plus : rangés depuis le bord gauche, puis vers la droite', () => {
    // Commode : exactement deux petits bacs. Étagère d'animalerie : reste impair, bord à −31.
    expect(spotOn('commode', 'petit')).toEqual({ x: -30, z: 0, level: undefined });
    expect(spotOn('etagere-animalerie', 'petit')).toEqual({ x: -31, z: 0, level: undefined });
    expect(spotOn('commode', 'petit', [[-60, -50, -25, 25]])).toEqual({
      x: -20,
      z: 0,
      level: undefined,
    });
  });

  it('plateau d’un seul bac : centré, puis à droite, puis à gauche, jusqu’au bord', () => {
    expect(spotOn('etagere-bacs', 'moyen')).toEqual({ x: 0, z: 0, level: undefined });
    expect(spotOn('etagere-bacs', 'moyen', [[-80, -40, -25, 25]])?.x).toBe(10);
    expect(spotOn('etagere-bacs', 'moyen', [[40, 80, -25, 25]])?.x).toBe(-10);
    expect(spotOn('etagere-bacs', 'moyen', [[-80, -20, -25, 25]])?.x).toBe(30);
    expect(spotOn('etagere-bacs', 'moyen', [[-80, -18, -25, 25]])).toBeNull();
  });

  it('en profondeur : au centre, puis 10 cm devant, puis 10 cm derrière', () => {
    expect(spotOn('commode', 'petit', [[-60, 60, -25, -11]])).toEqual({
      x: -30,
      z: 10,
      level: undefined,
    });
    expect(spotOn('commode', 'petit', [[-60, 60, 11, 25]])).toEqual({
      x: -30,
      z: -10,
      level: undefined,
    });
  });

  it('meuble retourné d’un demi-tour : même plateau ; d’un quart : trop étroit', () => {
    expect(spotOn('commode', 'petit', [], 2)).toEqual({ x: -30, z: 0, level: undefined });
    expect(spotOn('commode', 'petit', [], 1)).toBeNull();
  });

  it('bac aussi profond que le plateau : accepté (paludarium de 50 cm sur la commode)', () => {
    const room: RoomState = {
      ...createRoom(42),
      furniture: [{ id: 0, kind: 'commode', x: 2, z: -1.5, quarter: 0 }],
      nextFurnitureId: 1,
    };
    expect(
      findTankSpot(room, { environment: 'paludarium', size: 'petit', supportId: 0 }, NOWHERE),
    ).toStrictEqual({ supportId: 0, x: 2, z: -1.5, quarter: 0 });
  });
});

describe('layoutFootprints : emprises exactes', () => {
  /** Arrondi au millimètre : les sommes de mètres ne tombent pas juste. */
  const rounded = (room: RoomState) =>
    layoutFootprints(room).map((r) =>
      [r.minX, r.maxX, r.minZ, r.maxZ].map((v) => Math.round(v * 1000)),
    );

  it.each([
    [0, [1400, 2600, 750, 1250]],
    [1, [1750, 2250, 400, 1600]],
    [2, [1400, 2600, 750, 1250]],
    [3, [1750, 2250, 400, 1600]],
  ] as const)('commode tournée de %i quart(s) de tour', (quarter, expected) => {
    const commode: RoomSupport = { id: 0, kind: 'commode', x: 2, z: 1, quarter };
    expect(rounded({ ...EMPTY, furniture: [commode] })).toEqual([expected]);
  });

  it('bac posé au sol compté avec son quart de tour ; ni bac sur un meuble ni bac au jardin', () => {
    const size: TankDimensions = { width: 0.6, height: 0.5, depth: 0.3 };
    const floor: TankPlacement = { supportId: null, x: 2, z: 1, quarter: 0 };
    const tanks = [
      MODEL,
      posedTank(1, floor, size),
      posedTank(2, { ...floor, quarter: 1 }, size),
      posedTank(3, { ...floor, supportId: 0 }, size),
      posedTank(4, floor, size, 'jardin'),
    ];
    expect(rounded({ ...EMPTY, tanks })).toEqual([
      [1700, 2300, 850, 1150],
      [1850, 2150, 700, 1300],
    ]);
  });
});
