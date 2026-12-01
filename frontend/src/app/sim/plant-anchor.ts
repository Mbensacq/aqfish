import { decorBaseY, decorElevation, decorSpheres, isFloatingPlant, type DecorItem } from './decor';
import { DROP_SKIN } from './decor-drop';
import { SUPPORT_GAP } from './decor-release';
import { plantFieldSource, plantSpeciesOf, type PlantSpecies } from './plant-species';
import type { PlantAnchor } from './plant-species-data';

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
 * de collision est la plus proche de sa base, à condition qu'elle en soit assez proche pour
 * la porter (`maxSupportGap`, #942). Sans rocher ni bois à portée (plante élevée loin de tout,
 * décor importé), `sable` : rien ne la porte, elle finira sur le sable
 * (`releaseUnsupportedDecor`).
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
  const maxGap = maxSupportGap(item);
  decor.forEach((other, n) => {
    if (n === index || other.kind === 'plant') {
      return;
    }
    for (const s of decorSpheres(other)) {
      const gap = Math.hypot(s.x - item.x, s.y - baseY, s.z - item.z) - s.radius;
      if (gap <= maxGap && gap < bestGap) {
        bestGap = gap;
        best = other;
      }
    }
  });
  return best === null ? 'sable' : supportOf(best);
}

/**
 * Écart maximal (m) entre la base de `item` et la sphère d'un support pour qu'il la porte :
 * la plus grande sphère de collision de `item` (le contact peut se faire sur son bord), plus
 * les tolérances de contact de la chute (`DROP_SKIN`) et du maintien (`SUPPORT_GAP`).
 */
function maxSupportGap(item: DecorItem): number {
  const radius = Math.max(0, ...decorSpheres(item).map((s) => s.radius));
  return radius + DROP_SKIN + SUPPORT_GAP;
}

function supportOf(item: DecorItem): PlantSupport {
  return item.kind === 'wood' ? 'bois' : 'roche';
}

/**
 * Raison du refus selon le mode de fixation de l'espèce (#942) : le texte ne suppose pas une
 * épiphyte. Aujourd'hui, seul le refus d'une épiphyte est atteignable depuis l'éditeur (une
 * plante de sol est acceptée partout, une flottante est toujours posée à la surface).
 */
const REFUSAL_REASON: Readonly<Record<PlantAnchor, string>> = {
  epiphyte:
    'épiphyte : son rhizome se fixe sur un bois ou une roche et pourrit enterré dans le sable',
  sol: 'plante de sol : ses racines se plantent dans le sable ou sur un élément du décor',
  surface: 'plante flottante : elle vit à la surface de l’eau et ne se plante pas',
};

/** Conseil qui suit la raison du refus, selon le mode de fixation de l'espèce. */
const REFUSAL_ADVICE: Readonly<Record<PlantAnchor, string>> = {
  epiphyte: 'Posez-la sur un bois ou une roche.',
  sol: 'Posez-la dans le sable.',
  surface: 'Posez-la à la surface de l’eau.',
};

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
  return canAnchorOn(species, decorSupport(decor, index)) ? null : anchorRefusalText(species);
}

/**
 * Texte du refus de fixation de `species`, au format cartel : la raison et le conseil suivent
 * son mode de fixation (#942).
 */
export function anchorRefusalText(species: PlantSpecies): string {
  return (
    `Pose refusée. ${species.name} · ${species.scientificName} — ${REFUSAL_REASON[species.anchor]} ` +
    `(${plantFieldSource(species, 'anchor')}). ${REFUSAL_ADVICE[species.anchor]}`
  );
}
