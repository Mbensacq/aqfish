import type { ScenarioFacts, ScenarioProgress } from './classroom-scenario';
import { PH_REGULATOR_DOSES_PER_DAY, PH_REGULATOR_WAIT_SECONDS } from './ph-regulator';
import { countOutOf, MAX_SCENARIO_DAYS } from './scenario-bounds';

/**
 * Doses de régulateur de pH vues par les scénarios guidés (#1260, ADR 0214) : condition
 * `ph-regulator-doses-at-most`, vraie quand **au moins une** dose a été versée depuis le début du
 * scénario, et **au plus** `doses`. Le régulateur (`sim/ph-regulator.ts`) ne compte pas ses
 * doses : il n'expose que l'attente avant la suivante (`WaterState.phRegulatorWait`, remise à
 * `PH_REGULATOR_WAIT_SECONDS` à chaque dose, puis décomptée). Le compte se mémorise donc dans
 * l'avancement du scénario (`ScenarioProgress.phDoses`), jamais dans le monde : ni le modèle du
 * régulateur ni le format de sauvegarde ne changent.
 *
 * Une dose se reconnaît à son heure, déduite du relevé : `time − (attente − reste)`. Deux doses
 * sont séparées d'au moins `PH_REGULATOR_WAIT_SECONDS` ; une heure plus tardive de plus d'une
 * demi-attente que la dernière notée est donc une nouvelle dose, quel que soit l'écart entre deux
 * relevés tant qu'il reste sous l'attente (les relevés suivent chaque pas de la simulation).
 *
 * Sans dose, la condition est fausse : un seuil « au plus » sur un compte parti de 0 serait vrai
 * dès le départ, et la validation refuserait le scénario.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Plus grand nombre de doses visé : trois par jour pendant la plus longue durée de scénario. */
export const MAX_SCENARIO_PH_DOSES = PH_REGULATOR_DOSES_PER_DAY * MAX_SCENARIO_DAYS;

/** Écart minimal entre les heures de deux doses distinctes, en secondes simulées. */
const DISTINCT_DOSES_GAP = PH_REGULATOR_WAIT_SECONDS / 2;

/**
 * Heure de la dose dont l'attente court au relevé `facts`, en secondes simulées ; `null` sans
 * attente en cours ou pour un relevé non fini.
 */
function doseTime(facts: Pick<ScenarioFacts, 'time' | 'phRegulatorWait'>): number | null {
  const wait = facts.phRegulatorWait;
  if (!(wait > 0) || !Number.isFinite(wait) || !Number.isFinite(facts.time)) {
    return null;
  }
  return facts.time - (PH_REGULATOR_WAIT_SECONDS - Math.min(wait, PH_REGULATOR_WAIT_SECONDS));
}

/**
 * Avancement après le relevé `facts` : une dose versée depuis le début du scénario et pas encore
 * comptée incrémente `phDoses` et note son heure (`phLastDoseAt`). Le même objet si rien ne
 * change (aucune allocation à chaque relevé).
 */
export function noteRegulatorDoses(
  progress: ScenarioProgress,
  facts: Pick<ScenarioFacts, 'time' | 'phRegulatorWait'>,
): ScenarioProgress {
  const at = doseTime(facts);
  if (at === null || at < progress.startedAt) {
    return progress;
  }
  const last = progress.phLastDoseAt;
  if (last !== undefined && at - last < DISTINCT_DOSES_GAP) {
    return progress;
  }
  return { ...progress, phDoses: (progress.phDoses ?? 0) + 1, phLastDoseAt: at };
}

/** Vrai si au moins une dose et au plus `doses` doses ont été versées (`progress.phDoses`). */
export function regulatorDosesMet(
  doses: number,
  progress: Pick<ScenarioProgress, 'phDoses'>,
): boolean {
  const given = progress.phDoses ?? 0;
  return given >= 1 && given <= doses;
}

/**
 * Raison pour laquelle `ph-regulator-doses-at-most` ne peut jamais devenir vraie : `doses` doit
 * être un entier dans [1, `MAX_SCENARIO_PH_DOSES`] (à 0, aucune dose ne la remplirait).
 */
export function regulatorDosesOutOf(doses: number): string | null {
  return countOutOf(doses, 1, MAX_SCENARIO_PH_DOSES, 'doses de régulateur de pH');
}
