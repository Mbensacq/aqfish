import { environmentWater, type Place } from './environment';
import { clampIntoBounds } from './pond-shape';
import { insideBox } from './save-schema';
import { SPECIES, type SpeciesId } from './species';
import { swimBox } from './swim-margins';
import type { Fish } from './swimmer';
import { boundsFor } from './world-place-tables';

/**
 * Marges aux parois d'avant un agrandissement d'espèce, en mètres : une sauvegarde de l'époque
 * peut tenir un animal plus près du bord que ne l'admettent les bornes actuelles. Koï : 7 cm
 * jusqu'à la v1.74 (#99, ADR 0233).
 */
const FORMER_WALL_MARGINS: Readonly<Partial<Record<SpeciesId, number>>> = Object.freeze({
  koi: 0.07,
});

/**
 * `fish` relu d'une sauvegarde, ramené dans ses bornes de nage actuelles (position courante et
 * précédente) s'il respecte celles d'avant ; sinon le même objet, que les règles de position
 * acceptent ou refusent.
 */
export function fitFormerBounds(fish: Fish, place: Place): Fish {
  const wallMargin = FORMER_WALL_MARGINS[fish.species];
  if (wallMargin === undefined) {
    return fish;
  }
  const former = swimBox({ ...SPECIES[fish.species], wallMargin }, environmentWater(place));
  const bounds = boundsFor(fish.species, place);
  const now = { x: fish.x, y: fish.y, z: fish.z };
  const before = { x: fish.px, y: fish.py, z: fish.pz };
  const spots = [now, before];
  if (
    spots.every((p) => insideBox(bounds.hard, p.x, p.y, p.z)) ||
    !spots.every((p) => insideBox(former, p.x, p.y, p.z))
  ) {
    return fish;
  }
  spots.forEach((p) => clampIntoBounds(p, bounds));
  return { ...fish, ...now, px: before.x, py: before.y, pz: before.z };
}
