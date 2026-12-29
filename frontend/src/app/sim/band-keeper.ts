import type { Obstacle } from './obstacles';
import type { SpeciesId } from './species';
import type { SwimBounds } from './swimmer';

/**
 * Tenue d'étage (issue #424, ADR 0228) : une espèce de `BAND_KEEPERS` passée au-dessus de sa
 * hauteur préférée n'est plus poussée vers le haut, ni par un rival qui nage sous elle
 * (`enforceRivalDistance`, `sim/compatibility.ts`), ni par le dessus d'un obstacle
 * (`avoidanceInPlace`, `sim/swim-steering.ts`) : elle redescend, et contourne les coraux, vus
 * comme des colonnes (`columnsOf`), au lieu de les survoler.
 *
 * Sans elle, au récif, un gramma sous la blennie la portait sur son dos (écart minimal de 15 cm)
 * jusqu'à la moitié de la hauteur d'eau, au-dessus des coraux. Pur, sans tirage : les autres
 * espèces gardent leur nage au bit près.
 */

/** Espèces qui tiennent leur étage : la blennie bicolore, poisson de roche. */
export const BAND_KEEPERS: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['blennie']);

/** Vrai si le poisson tient son étage et se trouve au-dessus de sa hauteur préférée. */
export function aboveKeptBand(
  fish: { readonly species: SpeciesId; readonly y: number },
  bounds: SwimBounds,
): boolean {
  return BAND_KEEPERS.has(fish.species) && fish.y > bounds.preferredMaxY;
}

/** Demi-hauteur d'une colonne, en mètres : bien plus que celle de tout bac. */
const COLUMN_HALF_HEIGHT = 1000;
const COLUMNS = new WeakMap<readonly Obstacle[], readonly Obstacle[]>();

/**
 * Obstacles vus comme des colonnes : chaque boîte (colonie de corail) monte jusqu'à la surface et
 * au-delà, donc ne repousse plus qu'à l'horizontale. Les rochers (sphères) sont rendus tels
 * quels. Mis en cache par liste d'obstacles, donnée immuable : aucune allocation par pas.
 */
export function columnsOf(obstacles: readonly Obstacle[]): readonly Obstacle[] {
  let columns = COLUMNS.get(obstacles);
  if (columns === undefined) {
    columns = obstacles.map((o) => (o.shape === 'box' ? { ...o, halfY: COLUMN_HALF_HEIGHT } : o));
    COLUMNS.set(obstacles, columns);
  }
  return columns;
}
