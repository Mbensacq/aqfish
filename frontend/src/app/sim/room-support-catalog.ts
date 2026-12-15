import type { RoomQuarter } from './room';
import type { TankDimensions } from './tank';

/**
 * Catalogue de la pièce de N bacs (lot 2, ADR 0073 ; niveaux : ADR 0102) : tailles de bac,
 * meubles supports et leurs niveaux, positions des meubles et des bacs. Extrait de
 * `room-state.ts` (#1214), qui le réexporte.
 */

/** Nombre maximal de meubles supports dans la pièce (borne provisoire, comme `MAX_ROOM_ITEMS`). */
export const MAX_ROOM_SUPPORTS = 24;

/** Tailles de bac du catalogue, pour les environnements aux dimensions réglables. */
export const TANK_SIZE_IDS = ['petit', 'moyen', 'grand'] as const;
export type TankSizeId = (typeof TANK_SIZE_IDS)[number];

/** Taille de bac du catalogue : nom affiché et dimensions intérieures (dans `TANK_LIMITS`). */
export interface TankSize {
  readonly name: string;
  readonly dimensions: TankDimensions;
}

/**
 * Catalogue des tailles de bac (ADR 0073). Toutes dans `TANK_LIMITS` (60 à 200 cm de long) ;
 * le nano-bac, sous ces limites, attend leur élargissement.
 */
export const TANK_SIZES: Readonly<Record<TankSizeId, TankSize>> = {
  petit: { name: 'Petit bac (60 cm)', dimensions: { width: 0.6, height: 0.5, depth: 0.3 } },
  moyen: { name: 'Bac moyen (100 cm)', dimensions: { width: 1, height: 0.5, depth: 0.4 } },
  grand: { name: 'Grand bac (150 cm)', dimensions: { width: 1.5, height: 0.6, depth: 0.5 } },
};

/** Types de meubles supports. */
export const SUPPORT_KINDS = ['commode', 'etagere-bacs', 'etagere-animalerie'] as const;
export type SupportKind = (typeof SUPPORT_KINDS)[number];

/**
 * Hauteur sous plafond retenue pour la pose (cm) : aucun bac ne dépasse ce niveau. Sous le
 * plus bas plafond de la pièce graphique (meuble implicite de 60 cm, bac de 45 cm, murs de
 * 1,2 m au-dessus du bac : 2,25 m ; ADR 0102).
 */
export const ROOM_CEILING_CM = 220;

/**
 * Niveau d'un meuble support (ADR 0102) : hauteur de sa tablette depuis le parquet, plateau
 * utilisable (emprise du meuble moins ses montants, avant le quart de tour) et hauteur libre
 * au-dessus (`null` : jusqu'au plafond, `ROOM_CEILING_CM`), en centimètres entiers.
 */
export interface SupportLevel {
  readonly height: number;
  readonly width: number;
  readonly depth: number;
  readonly clearance: number | null;
}

/**
 * Modèle d'un meuble support : emprise et hauteur du plateau supérieur, en centimètres
 * entiers, et ses niveaux, du bas vers le haut (le dernier est le plateau supérieur).
 */
export interface SupportModel {
  readonly name: string;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly levels: readonly SupportLevel[];
}

/** Épaisseur des tablettes de l'étagère d'animalerie (cm). */
export const RACK_SHELF_CM = 3;

/** Largeur des montants de l'étagère d'animalerie (cm), de chaque côté. */
export const RACK_POST_CM = 4;

/**
 * Catalogue des meubles supports (ADR 0073). L'étagère d'animalerie (ADR 0102) a trois
 * niveaux : tablettes à 10, 76 et 142 cm, 63 cm libres sous les deux tablettes du haut
 * (approximation de jeu des étagères de bacs du commerce, de 1,4 à 1,8 m de haut) ; ses
 * montants réduisent le plateau des niveaux bas.
 */
export const SUPPORT_CATALOG: Readonly<Record<SupportKind, SupportModel>> = {
  commode: {
    name: 'Commode',
    width: 120,
    depth: 50,
    height: 75,
    levels: [{ height: 75, width: 120, depth: 50, clearance: null }],
  },
  'etagere-bacs': {
    name: 'Étagère basse',
    width: 160,
    depth: 45,
    height: 40,
    levels: [{ height: 40, width: 160, depth: 45, clearance: null }],
  },
  'etagere-animalerie': {
    name: 'Étagère d’animalerie',
    width: 130,
    depth: 50,
    height: 142,
    levels: [
      { height: 10, width: 130 - 2 * RACK_POST_CM, depth: 50, clearance: 76 - RACK_SHELF_CM - 10 },
      {
        height: 76,
        width: 130 - 2 * RACK_POST_CM,
        depth: 50,
        clearance: 142 - RACK_SHELF_CM - 76,
      },
      { height: 142, width: 130, depth: 50, clearance: null },
    ],
  },
};

/**
 * Plus grand nombre de niveaux d'un meuble du catalogue (validation de la sauvegarde),
 * dérivé du catalogue (#421) : un meuble ajouté avec plus de niveaux le relève de lui-même.
 */
export const MAX_SUPPORT_LEVELS = Math.max(
  ...SUPPORT_KINDS.map((kind) => SUPPORT_CATALOG[kind].levels.length),
);

/** Niveau `level` (0 : le plus bas) du meuble `kind`, ou `undefined` s'il n'existe pas. */
export function supportLevel(kind: SupportKind, level: number): SupportLevel | undefined {
  return Number.isInteger(level) ? SUPPORT_CATALOG[kind].levels[level] : undefined;
}

/** Meuble support posé au sol : centre de son emprise (mètres, au centimètre) et quart de tour. */
export interface RoomSupport {
  readonly id: number;
  readonly kind: SupportKind;
  readonly x: number;
  readonly z: number;
  readonly quarter: RoomQuarter;
}

/**
 * Position d'un bac dans la pièce : support (`null` : le sol), centre de son emprise
 * (mètres, au centimètre, repère de la pièce), quart de tour et niveau du support (ADR 0102,
 * 0 le plus bas ; absent : 0, seul niveau des meubles à un plateau et du sol).
 */
export interface TankPlacement {
  readonly supportId: number | null;
  readonly x: number;
  readonly z: number;
  readonly quarter: RoomQuarter;
  readonly level?: number;
}

/** Niveau d'une position (`level` absent : 0). */
export function placementLevel(placement: TankPlacement): number {
  return placement.level ?? 0;
}
