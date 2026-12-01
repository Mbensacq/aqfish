import { DEFAULT_DECOR, floatingPlantElevation, parseDecorItems, type DecorItem } from './decor';
import { DEFAULT_TANK, WATER_LEVEL_RATIO, waterVolume } from './tank';

/**
 * Décor de départ du bac tropical (issue #963) : le décor par défaut `DEFAULT_DECOR`, inchangé,
 * plus deux radeaux de salvinia à la surface. Ils absorbent une part des nitrates et donnent
 * au bac de départ une marge sous le seuil « à surveiller » (`docs/ECOSYSTEME.md` § 4) ; les
 * autres environnements et les décors chargés ne changent pas.
 */

/** Radeau de salvinia posé sur la surface de l'eau du bac tropical. */
function raft(x: number, z: number, rotation: number, scale: number, seed: number): DecorItem {
  const plant: DecorItem = { kind: 'plant', form: 'floating', x, z, rotation, scale, seed };
  const surfaceY = waterVolume(DEFAULT_TANK, WATER_LEVEL_RATIO).maxY;
  return { ...plant, elevation: floatingPlantElevation(plant, surfaceY) };
}

/** Radeaux de salvinia du bac tropical : un à gauche, un plus petit à droite. */
export const TROPICAL_RAFTS: readonly DecorItem[] = parseDecorItems(
  [raft(-0.32, 0.05, 1.1, 1, 707), raft(0.36, -0.08, 3.7, 0.9, 808)],
  DEFAULT_TANK,
);

/** Décor de départ du bac tropical : `DEFAULT_DECOR` puis les radeaux, dans cet ordre. */
export const TROPICAL_DECOR: readonly DecorItem[] = [...DEFAULT_DECOR, ...TROPICAL_RAFTS];
