import { formatMessage } from '../core/i18n/i18n';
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
 * Textes français du conseil de nourrissage, par clé (#1093, ADR 0212) : l'interface compose
 * la même ligne dans sa langue (clé `feedingText.<clé>` de son catalogue), avec les noms des
 * types de nourriture de son catalogue.
 */
export const FEEDING_TEXTS = {
  line: 'À donner : {first} ou {second}, ce qui est mangé en deux minutes, {frequency}.',
  'frequency.daily': 'une à deux fois par jour',
  'frequency.weekly': 'deux à trois fois par semaine',
} as const;

/** Clé d'un texte du conseil de nourrissage. */
export type FeedingTextKey = keyof typeof FEEDING_TEXTS;

/** Fréquence des repas : quotidienne, ou espacée pour les amphibiens et les marcheurs. */
export type FeedingFrequency = 'daily' | 'weekly';

/** Conseil de nourrissage : les deux types conseillés, le plus adapté d'abord, et la fréquence. */
export interface FeedingAdvice {
  readonly first: FoodKind;
  readonly second: FoodKind;
  readonly frequency: FeedingFrequency;
}

/**
 * Conseil de nourrissage de `id`. Les amphibiens et les espèces qui marchent sur le fond
 * mangent moins souvent.
 */
export function feedingAdvice(id: SpeciesId): FeedingAdvice {
  const def = SPECIES[id];
  const [first, second] = recommendedKinds(id);
  return {
    first,
    second,
    frequency: def.walker === undefined && def.amphibian === undefined ? 'daily' : 'weekly',
  };
}

/**
 * Ligne « quoi et combien donner » du cartel de `id`, par exemple « À donner : granulés
 * coulants ou pastilles végétales, ce qui est mangé en deux minutes, une à deux fois par
 * jour. »
 */
export function feedingLine(id: SpeciesId): string {
  const { first, second, frequency } = feedingAdvice(id);
  return formatMessage(FEEDING_TEXTS.line, {
    first: FOOD_KIND_LABELS[first].toLowerCase(),
    second: FOOD_KIND_LABELS[second].toLowerCase(),
    frequency: FEEDING_TEXTS[`frequency.${frequency}`],
  });
}
