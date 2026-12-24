import { activeBehavior } from './behaviors';
import type { Environment } from './environment';
import type { Fish } from './swimmer';

/**
 * Nuage de sable du corydora qui fouille (issue #1364) : à chaque coup de museau, quelques
 * grains du substrat se soulèvent devant lui puis retombent. Le nuage se lit du temps simulé,
 * comme le geste de la fouille (`activeBehavior`, `behaviorGesture`) : aucun état dans le
 * monde, rien de sauvegardé, la nage et l'eau restent celles d'avant au bit près.
 *
 * Un nuage naît toutes les `SAND_PUFF_PERIOD` secondes (phase décalée par l'identifiant, pour
 * que deux voisins ne soulèvent pas le sable à l'unisson) si la fouille est en cours à cet
 * instant, et dure `SAND_PUFF_SECONDS` : il finit de retomber même si l'épisode s'achève entre
 * temps. Le rendu le dessine (`render/sand-puff-layer.ts`).
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Écart entre deux nuages d'un même poisson, en secondes simulées (quatre hochements). */
export const SAND_PUFF_PERIOD = 1.6;
/** Durée d'un nuage, de la levée à la retombée, en secondes simulées (moins de 2 s). */
export const SAND_PUFF_SECONDS = 1.2;
/** Décalage de phase entre deux identifiants voisins, en secondes. */
const PHASE_STEP = 0.23;
/** Nombre de phases distinctes (décalage par `id % PHASE_COUNT`). */
const PHASE_COUNT = 7;

/** Tons de la palette qui sont du sable (dessus du sol). */
const SAND_TONES: readonly string[] = ['sable', 'sableClair', 'sableSombre'];

/**
 * Ton de la palette du nuage soulevé : le sable vu à travers l'eau (`sableOmbre`), plus sombre
 * que le dessus éclairé et ses mouchetures (essai du cycle 534 : en `sable` ou `sableSombre`, les
 * grains se fondaient dans le sol en vue trois-quarts).
 */
export const SAND_PUFF_TONE = 'sableOmbre';

/**
 * Ton du nuage dans `environment` (`SAND_PUFF_TONE`) si le sol est une dalle de sable ; `null`
 * sinon (vase du bassin, sol du récif, berge du paludarium) : rien n'y est soulevé.
 */
export function sandPuffTone(environment: Pick<Environment, 'terrain' | 'ground'>): string | null {
  const { terrain, ground } = environment;
  return terrain === null && SAND_TONES.includes(ground.top) ? SAND_PUFF_TONE : null;
}

/**
 * Âge, en secondes, du nuage soulevé par `fish` au temps `time`, ou `null` s'il n'y en a pas :
 * entre deux nuages, ou si la fouille n'était pas en cours à la naissance du dernier (autre
 * espèce, aucun granulé posé, hors épisode). `landedFood` : un granulé est posé (au temps
 * affiché, comme pour le geste). `null` aussi pour un temps non fini.
 */
export function sandPuffAge(
  fish: Fish,
  seed: number,
  time: number,
  landedFood: boolean,
): number | null {
  if (!landedFood || !Number.isFinite(time)) {
    return null;
  }
  const shifted = time + (fish.id % PHASE_COUNT) * PHASE_STEP;
  const age = shifted - Math.floor(shifted / SAND_PUFF_PERIOD) * SAND_PUFF_PERIOD;
  if (age >= SAND_PUFF_SECONDS) {
    return null;
  }
  return activeBehavior(fish, seed, time - age, landedFood) === 'fouille' ? age : null;
}
