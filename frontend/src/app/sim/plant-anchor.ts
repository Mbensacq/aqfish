import { decorBaseY, decorElevation, decorSpheres, isFloatingPlant, type DecorItem } from './decor';
import { plantFieldSource, plantSpeciesOf, type PlantSpecies } from './plant-species';

/**
 * Fixation des plantes (issue #940, ADR 0195) : une épiphyte (anubias, fougère et mousse de
 * Java) se fixe sur un bois ou une roche et pourrit enterrée ; elle est refusée sur le sable.
 * Une plante de sol est acceptée partout où l'éditeur la pose (sable, ou sur un élément comme
 * avant #940) ; une plante flottante reste à la surface. Module pur et déterministe.
 */

/** Ce sur quoi repose une plante du décor. */
export type PlantSupport = 'sable' | 'roche' | 'bois' | 'surface';

/** Vrai si une plante de l'espèce `species` peut se fixer sur `support`. */
export function canAnchorOn(species: PlantSpecies, support: PlantSupport): boolean {
  switch (species.anchor) {
    case 'epiphyte':
      return support === 'roche' || support === 'bois';
    case 'surface':
      return support === 'surface';
    default:
      return support !== 'surface';
  }
}

/**
 * Support de l'élément `index` de `decor` : `surface` pour une plante flottante, `sable` pour
 * un élément posé sur le sable (élévation nulle) ; sinon le rocher ou le bois dont une sphère
 * de collision est la plus proche de sa base (`sable` s'il n'y en a aucun).
 * @throws RangeError si l'indice n'existe pas.
 */
export function decorSupport(decor: readonly DecorItem[], index: number): PlantSupport {
  const item = decor[index];
  if (!Number.isInteger(index) || item === undefined) {
    throw new RangeError(`indice de décor inexistant (reçu : ${index})`);
  }
  if (isFloatingPlant(item)) {
    return 'surface';
  }
  if (decorElevation(item) === 0) {
    return 'sable';
  }
  const baseY = decorBaseY(item);
  let best: DecorItem | null = null;
  let bestGap = Infinity;
  decor.forEach((other, n) => {
    if (n === index || other.kind === 'plant') {
      return;
    }
    for (const s of decorSpheres(other)) {
      const gap = Math.hypot(s.x - item.x, s.y - baseY, s.z - item.z) - s.radius;
      if (gap < bestGap) {
        bestGap = gap;
        best = other;
      }
    }
  });
  return best === null ? 'sable' : supportOf(best);
}

function supportOf(item: DecorItem): PlantSupport {
  return item.kind === 'wood' ? 'bois' : 'roche';
}

/**
 * Refus de fixation de la plante `index` de `decor`, au format cartel (`docs/INTERFACE.md`) :
 * nom courant, nom scientifique, raison et source ; `null` si la pose est acceptée ou si
 * l'élément n'est pas une plante.
 */
export function plantAnchorRefusal(decor: readonly DecorItem[], index: number): string | null {
  const item = decor[index];
  if (item?.kind !== 'plant' || item.form === undefined) {
    return null;
  }
  const species = plantSpeciesOf({ form: item.form, species: item.species });
  if (canAnchorOn(species, decorSupport(decor, index))) {
    return null;
  }
  return (
    `Pose refusée. ${species.name} · ${species.scientificName} — épiphyte : son rhizome se ` +
    `fixe sur un bois ou une roche et pourrit enterré dans le sable ` +
    `(${plantFieldSource(species, 'anchor')}). Posez-la sur un bois ou une roche.`
  );
}
