import type { ScenarioFacts, ScenarioProgress } from './classroom-scenario';
import { TAP_STRESS_COUNT, TAP_STRESS_WINDOW } from './glass-tap';

/**
 * Tapotements sur la vitre vus par les scénarios guidés (#1261, ADR 0214) : condition
 * `glass-tap-stress-at-most`, vraie quand **au moins un** tapotement a eu lieu depuis le début du
 * scénario, et que jamais plus de `count` tapotements ne se sont suivis dans une fenêtre de
 * `TAP_STRESS_WINDOW` secondes. Au-delà de `TAP_STRESS_COUNT` dans la fenêtre, les poissons sont
 * stressés et perdent de la santé (`sim/glass-tap.ts`) : un seuil dans [1, `TAP_STRESS_COUNT`]
 * vérifie donc que leur santé a été épargnée.
 *
 * Le module du tapotement n'expose que les temps des tapotements récents (`GlassTapState.recent`),
 * état transitoire retiré du monde une fois la fenêtre passée. Le plus fort compte vu
 * (`ScenarioProgress.tapPeak`) se mémorise donc dans l'avancement, jamais dans le monde : ni le
 * modèle du tapotement ni le format de sauvegarde ne changent. Une fois dépassé, le seuil ne
 * redevient jamais vrai : il faut relancer le scénario.
 *
 * Sans tapotement, la condition est fausse : un seuil « au plus » sur un compte parti de 0
 * serait vrai dès le départ, et la validation refuserait le scénario.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Aucun tapotement récent (relevé d'un monde sans `glassTap`). */
export const NO_GLASS_TAPS: readonly number[] = [];

/**
 * Tapotements depuis le début du scénario (`startedAt`) dans les `TAP_STRESS_WINDOW` secondes qui
 * précèdent le dernier d'entre eux, au relevé `facts`. `GlassTapState.recent` ne garde que ces
 * tapotements-là : le compte vaut donc celui de l'instant du dernier tapotement, quel que soit le
 * moment du relevé. Les temps non finis ou postérieurs au relevé sont ignorés.
 */
export function glassTapBurst(
  startedAt: number,
  facts: Pick<ScenarioFacts, 'time' | 'glassTaps'>,
): number {
  let last = -Infinity;
  for (const at of facts.glassTaps) {
    if (at >= startedAt && at <= facts.time && at > last) {
      last = at;
    }
  }
  let count = 0;
  for (const at of facts.glassTaps) {
    if (at >= startedAt && at <= last && at > last - TAP_STRESS_WINDOW) {
      count += 1;
    }
  }
  return count;
}

/**
 * Avancement après le relevé `facts` : un compte de tapotements plus fort que tous ceux vus
 * depuis le début du scénario est noté (`tapPeak`). Le même objet si rien ne change (aucune
 * allocation à chaque relevé).
 */
export function noteGlassTaps(
  progress: ScenarioProgress,
  facts: Pick<ScenarioFacts, 'time' | 'glassTaps'>,
): ScenarioProgress {
  if (facts.glassTaps.length === 0 || !Number.isFinite(facts.time)) {
    return progress;
  }
  const burst = glassTapBurst(progress.startedAt, facts);
  return burst > (progress.tapPeak ?? 0) ? { ...progress, tapPeak: burst } : progress;
}

/**
 * Vrai si au moins un tapotement a eu lieu depuis le début du scénario et que jamais plus de
 * `count` ne se sont suivis dans la fenêtre de stress (`progress.tapPeak`).
 */
export function glassTapStressMet(
  count: number,
  progress: Pick<ScenarioProgress, 'tapPeak'>,
): boolean {
  const peak = progress.tapPeak ?? 0;
  return peak >= 1 && peak <= count;
}

/** Bornes de `count` de `glass-tap-stress-at-most` : au-delà de `TAP_STRESS_COUNT`, stress. */
export const GLASS_TAP_COUNT_BOUNDS = [1, TAP_STRESS_COUNT] as const;
