import { rockSpheres, validateDecorItem, withElevation, type DecorItem } from '../../sim/decor';
import { setDecorInPlace } from '../../sim/decor-edit';
import { placeDimensions } from '../../sim/environment';
import { isPlantSpeciesId, plantSpecies } from '../../sim/plant-species';
import { SAND_THICKNESS } from '../../sim/tank';
import type { MutableWorld } from '../../sim/world-types';

/**
 * Plante seule de capture (`plante=`, issue #968) : le décor du monde est remplacé par une
 * plante de l'espèce demandée, au milieu du bac, assez grande pour être lue de face ; une
 * épiphyte est posée sur une roche (son rhizome affleure le haut de la roche, comme une plante
 * de sol affleure le sable). Espèce inconnue ou absente : décor inchangé.
 */

/** Échelle de la plante de capture. */
export const CAPTURE_PLANT_SCALE = 2;
/** Graines fixes de la plante et de sa roche. */
const PLANT_SEED = 404;
const ROCK_SEED = 11;

export function applyCapturePlant(world: MutableWorld, raw: string | null): void {
  if (!isPlantSpeciesId(raw)) {
    return;
  }
  const species = plantSpecies(raw);
  const plant: DecorItem = {
    kind: 'plant',
    form: species.form,
    species: species.id,
    x: 0,
    z: 0.05,
    rotation: 0.3,
    scale: CAPTURE_PLANT_SCALE,
    seed: PLANT_SEED,
  };
  const decor = species.anchor === 'epiphyte' ? epiphyteOnRock(plant) : [plant];
  const dims = placeDimensions(world);
  if (decor.every((item) => validateDecorItem(item, dims).length === 0)) {
    setDecorInPlace(world, decor);
  }
}

/** Roche sous la plante, et la plante à l'élévation du haut de la roche à sa verticale. */
function epiphyteOnRock(plant: DecorItem): DecorItem[] {
  const rock: DecorItem = {
    kind: 'rock',
    x: plant.x,
    z: plant.z,
    rotation: 0,
    scale: 1,
    seed: ROCK_SEED,
  };
  let top = SAND_THICKNESS;
  for (const s of rockSpheres(rock)) {
    const d2 = (s.x - plant.x) ** 2 + (s.z - plant.z) ** 2;
    if (d2 < s.radius * s.radius) {
      top = Math.max(top, s.y + Math.sqrt(s.radius * s.radius - d2));
    }
  }
  const elevation = Math.round((top - SAND_THICKNESS) * 1e6) / 1e6;
  return [rock, withElevation(plant, elevation)];
}
