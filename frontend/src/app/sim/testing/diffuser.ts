import { DIFFUSER_HEIGHT, DIFFUSER_SIZE } from '../bubbles';
import { diffuserOf } from '../diffuser';
import { environmentById, type TankPlace } from '../environment';
import { SPECIES, type SpeciesId } from '../species';
import type { Fish } from '../swimmer';
import { SAND_THICKNESS } from '../tank';
import { cloneWorld, createWorld } from '../world';
import type { MutableWorld } from '../world-types';

const HALF = DIFFUSER_SIZE / 2;
const DECOR = environmentById('tropical').decor;
/** Points relevés le long du corps, du bout de la queue au museau (parts de la longueur). */
const BODY = [-0.5, -0.375, -0.25, -0.125, 0, 0.125, 0.25, 0.375, 0.5];

/** Bac tropical de `count` animaux d'une espèce, dans le décor de départ. */
export function diffuserTank(seed: number, species: SpeciesId, count = 8): MutableWorld {
  return cloneWorld(createWorld(seed, [{ species, count }], [], DECOR));
}

/** Distance du dessous du corps à l'axe : pattes d'un marcheur, demi-hauteur d'un nageur. */
function underside(species: SpeciesId): number {
  return SPECIES[species].walker?.clearance ?? SPECIES[species].bodyLength / 4;
}

/** Vrai si un point du dessous du corps est dans le volume du diffuseur de `place`. */
export function isInsideDiffuser(fish: Fish, place: TankPlace | 'tropical' = 'tropical'): boolean {
  const source = diffuserOf(place)!;
  const top = SAND_THICKNESS + DIFFUSER_HEIGHT - 1e-9;
  return BODY.some((part) => {
    const along = part * SPECIES[fish.species].bodyLength;
    const flat = along * Math.cos(fish.pitch);
    return (
      Math.abs(fish.x + Math.cos(fish.yaw) * flat - source.x) < HALF &&
      Math.abs(fish.z + Math.sin(fish.yaw) * flat - source.z) < HALF &&
      fish.y - underside(fish.species) + Math.sin(fish.pitch) * along < top
    );
  });
}
