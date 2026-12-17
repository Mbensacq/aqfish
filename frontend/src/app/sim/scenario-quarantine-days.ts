import type { ScenarioFacts, ScenarioProgress } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { SpeciesId } from './species';

/**
 * Durée d'une quarantaine vue par les scénarios guidés (#1245, ADR 0214) : condition
 * `quarantine-days-at-least`, vraie quand un animal de l'espèce visée est en quarantaine **sans
 * interruption** depuis au moins `days` jours de jeu. La quarantaine elle-même ne change pas
 * (`sim/quarantine.ts`, bacs posés indépendants) : seul l'avancement du scénario retient le temps
 * du premier relevé où la quarantaine de la pièce n'était plus vide (`quarantineSince`), et
 * l'oublie au premier relevé où elle l'est de nouveau. Ramener l'animal trop tôt remet donc le
 * compte à zéro.
 *
 * Limite assumée : le compte porte sur la quarantaine de la pièce, toutes espèces confondues ; un
 * second animal isolé pendant la quarantaine du premier hérite de son début. Aucun scénario
 * proposé n'en isole deux.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/**
 * Avancement après le relevé `facts` : `quarantineSince` noté au temps du relevé quand la
 * quarantaine de la pièce compte un animal et qu'aucun début n'est noté, retiré quand elle est
 * vide. Le même objet si rien ne change (aucune allocation à chaque relevé).
 */
export function noteQuarantine(
  progress: ScenarioProgress,
  facts: Pick<ScenarioFacts, 'time' | 'quarantined'>,
): ScenarioProgress {
  const occupied = facts.quarantined.length > 0;
  if (occupied && progress.quarantineSince === undefined) {
    return { ...progress, quarantineSince: facts.time };
  }
  if (!occupied && progress.quarantineSince !== undefined) {
    const rest = { ...progress };
    delete rest.quarantineSince;
    return rest;
  }
  return progress;
}

/**
 * Vrai si un animal de l'espèce `species` est en quarantaine (`facts.quarantined`) et que la
 * quarantaine dure sans interruption depuis au moins `days` jours de jeu
 * (`DEFAULT_DAY_LENGTH_SECONDS` chacun) au temps du relevé. Faux sans début noté, ou pour une
 * durée ou un temps non finis.
 */
export function quarantineDaysMet(
  species: SpeciesId,
  days: number,
  progress: Pick<ScenarioProgress, 'quarantineSince'>,
  facts: Pick<ScenarioFacts, 'time' | 'quarantined'>,
): boolean {
  const since = progress.quarantineSince;
  if (since === undefined || !facts.quarantined.includes(species)) {
    return false;
  }
  return facts.time - since >= days * DEFAULT_DAY_LENGTH_SECONDS;
}
