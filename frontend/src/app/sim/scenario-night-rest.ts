import { dayIntensityAt } from './daylight';
import { DIURNAL, nightRest } from './day-rhythm';
import { aboveOutOf, outOf } from './scenario-bounds';
import type { Entity } from './world-types';

/**
 * Repos de nuit vu par les scénarios guidés (#1276, ADR 0214) : condition `night-rest-observed`,
 * vraie quand les poissons diurnes du bac se reposent au moins à `rest` (`nightRest` de
 * `sim/day-rhythm.ts`, ADR 0055 : 0 en plein jour, 1 en pleine nuit) et que la plus basse de leurs
 * santés reste au moins à `health`. Elle sert à lire le repos nocturne (nage lente, près du fond)
 * avant de croire à une maladie.
 *
 * L'heure n'est pas dans le monde : l'horloge de la journée appartient aux réglages de l'hôte
 * (`DayClock`, `sim/daylight.ts`). Le relevé la reçoit donc à part, comme la quarantaine de la
 * pièce : sans heure (tests, validation d'un scénario), c'est le plein jour, et la condition ne
 * peut pas être vraie sur le bac de départ. Aucun champ n'est ajouté au monde, ni la nage, ni le
 * format de sauvegarde ne changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge murale.
 */

/** Relevé du repos de nuit, lu par `night-rest-observed`. */
export interface NightRestFacts {
  /** Repos de nuit des poissons diurnes du bac, dans [0, 1] ; 0 sans poisson diurne. */
  readonly nightRest: number;
  /** Plus basse santé des poissons diurnes du bac, dans [0, 1] ; 0 sans poisson diurne. */
  readonly diurnalHealth: number;
}

/** Vrai si l'espèce `species` se repose la nuit (`DIURNAL`). */
function isDiurnal(species: string): boolean {
  return Object.hasOwn(DIURNAL, species) && DIURNAL[species as keyof typeof DIURNAL];
}

/**
 * Relevé du repos de nuit des animaux `entities` à l'heure `hour` (dans [0, 24), `null` : plein
 * jour, celui des tests). Le repos se lit à l'intensité du jour de cette heure, comme la nage
 * (`sim/world.ts`, `dayIntensityAt`) ; une heure non finie compte comme le plein jour.
 */
export function nightRestFacts(
  entities: readonly Pick<Entity, 'species' | 'health'>[],
  hour: number | null,
): NightRestFacts {
  const intensity = hour === null || !Number.isFinite(hour) ? 1 : dayIntensityAt(hour);
  let diurnal: string | null = null;
  let lowest = 1;
  for (const animal of entities) {
    if (isDiurnal(animal.species)) {
      diurnal = animal.species;
      lowest = Math.min(lowest, animal.health);
    }
  }
  // Toutes les espèces diurnes se reposent autant (`nightRest`) : une seule suffit.
  return diurnal === null
    ? { nightRest: 0, diurnalHealth: 0 }
    : { nightRest: nightRest(diurnal, intensity), diurnalHealth: lowest };
}

/** Condition `night-rest-observed`. */
export interface NightRestCondition {
  readonly kind: 'night-rest-observed';
  /** Repos de nuit à atteindre, dans ]0, 1] (1 : pleine nuit). */
  readonly rest: number;
  /** Santé que chaque poisson diurne garde au moins, dans [0, 1]. */
  readonly health: number;
}

/**
 * Vrai si les poissons diurnes se reposent au moins à `rest` et qu'aucun n'est sous `health`. Un
 * relevé non fini ne la rend jamais vraie.
 */
export function nightRestObserved(
  condition: Pick<NightRestCondition, 'rest' | 'health'>,
  facts: NightRestFacts,
): boolean {
  return (
    Number.isFinite(facts.nightRest) &&
    Number.isFinite(facts.diurnalHealth) &&
    facts.nightRest >= condition.rest &&
    facts.diurnalHealth >= condition.health
  );
}

/**
 * Raison pour laquelle `night-rest-observed` ne peut jamais devenir vraie, `null` si elle le peut :
 * repos dans ]0, 1] (à 0, la condition serait vraie en plein jour) et santé dans [0, 1].
 */
export function nightRestUnreachable(
  condition: Pick<NightRestCondition, 'rest' | 'health'>,
): string | null {
  return (
    aboveOutOf(condition.rest, 0, 1, 'repos de nuit') ??
    outOf(condition.health, 0, 1, 'santé des poissons diurnes')
  );
}
