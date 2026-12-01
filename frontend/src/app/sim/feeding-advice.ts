import { dietOf, FOOD_KIND_LABELS, type FoodKind } from './food-kind';
import { SPECIES, type SpeciesId } from './species';

/**
 * Conseil de nourrissage d'une espèce, en une ligne de cartel (issue #943, `docs/INTERFACE.md`) :
 * quoi donner (les types du panneau de nourrissage adaptés à son régime et à la hauteur où
 * elle mange) et combien (la règle prudente des fiches : ce qui est mangé en deux minutes).
 *
 * Choix des types : **approximation de jeu**, déduite du régime de la fiche (sourcé ou non,
 * `sim/species-sheet.ts`) et de la tranche d'eau de l'espèce (`FeedingParams`) ; aucun dosage
 * n'est imposé par la simulation.
 */

/** Hauteur (fraction de l'eau) sous laquelle une espèce mange au fond : il faut que ça coule. */
export const BOTTOM_FEEDER_MAX_RATIO = 0.3;

/** Types conseillés par régime, pour une espèce de fond puis de pleine eau ou de surface. */
const KINDS_BY_DIET = {
  herbivore: { bottom: ['pastilles', 'legumes'], open: ['spiruline', 'pastilles'] },
  carnivore: { bottom: ['proies', 'granules-coulants'], open: ['artemias', 'daphnies'] },
  omnivore: {
    bottom: ['granules-coulants', 'pastilles'],
    open: ['paillettes', 'granules-flottants'],
  },
} as const satisfies Record<string, Record<'bottom' | 'open', readonly FoodKind[]>>;

/**
 * Invertébrés nourris de la famille spéciale (issue #959) : la nourriture pour crevettes
 * d'abord pour la crevette cerise, la pastille végétale puis le complément calcium pour la
 * néritine (sa coquille). Approximation de jeu, d'après les aliments des fiches
 * (`sim/species-care.ts`, FishKeeper).
 */
const INVERTEBRATE_KINDS: Readonly<Partial<Record<SpeciesId, readonly FoodKind[]>>> = Object.freeze(
  {
    cerise: ['crevettes', 'pastilles'],
    neritine: ['pastilles', 'calcium'],
  },
);

/** Vrai si l'espèce `id` mange au fond (tranche d'eau sous `BOTTOM_FEEDER_MAX_RATIO`). */
export function isBottomFeeder(id: SpeciesId): boolean {
  return SPECIES[id].feeding.maxHeightRatio <= BOTTOM_FEEDER_MAX_RATIO;
}

/** Types de nourriture conseillés pour `id`, le plus adapté d'abord. */
export function recommendedKinds(id: SpeciesId): readonly FoodKind[] {
  const invertebrate = INVERTEBRATE_KINDS[id];
  if (invertebrate !== undefined) {
    return invertebrate;
  }
  const kinds = KINDS_BY_DIET[dietOf(id)];
  return isBottomFeeder(id) ? kinds.bottom : kinds.open;
}

/**
 * Ligne « quoi et combien donner » du cartel de `id`, par exemple « À donner : granulés
 * coulants ou pastilles végétales, ce qui est mangé en deux minutes, une à deux fois par
 * jour. » Les amphibiens et les espèces qui marchent sur le fond mangent moins souvent.
 */
export function feedingLine(id: SpeciesId): string {
  const def = SPECIES[id];
  const [first, second] = recommendedKinds(id).map((kind) => FOOD_KIND_LABELS[kind]);
  const frequency =
    def.walker === undefined && def.amphibian === undefined
      ? 'une à deux fois par jour'
      : 'deux à trois fois par semaine';
  return `À donner : ${first.toLowerCase()} ou ${second.toLowerCase()}, ce qui est mangé en deux minutes, ${frequency}.`;
}
