import type { ClassroomScenario } from './classroom-scenario';
import {
  FLEE_MAX_SECONDS,
  FLEE_MIN_SECONDS,
  TAP_STRESS_COUNT,
  TAP_STRESS_WINDOW,
} from './glass-tap';

/**
 * Scénario « Ne tapez pas sur la vitre » (#1261, ADR 0214, épopée v1.58 « Classe : produits et
 * gestes ») : un tapotement sur la vitre (`sim/glass-tap.ts`, #905, ADR 0194) fait fuir les
 * poissons proches de `FLEE_MIN_SECONDS` à `FLEE_MAX_SECONDS` ; plus de `TAP_STRESS_COUNT`
 * tapotements en `TAP_STRESS_WINDOW` secondes les stressent et font baisser leur santé. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Animaux de départ : un banc de néons, l'espèce la plus craintive au tapotement. */
export const GLASS_TAP_POPULATION = [{ species: 'neon', count: 10 }] as const;

/**
 * Tapotements tolérés à l'étape « pour voir » (#1269) : la consigne en demande un seul, mais se
 * coche dès le premier tapotement tant que le banc n'est pas stressé. Un double clic involontaire
 * (pic 2) ne la bloque donc plus ; seul le mauvais geste (plus de `TAP_STRESS_COUNT` tapotements
 * en `TAP_STRESS_WINDOW` secondes) la laisse fausse, comme la vérification finale.
 */
export const GLASS_TAP_TRY = TAP_STRESS_COUNT;

/** Jours de jeu à laisser le banc tranquille après le tapotement. */
export const GLASS_TAP_CALM_DAYS = 1;

/**
 * « Ne tapez pas sur la vitre » : bac tropical mûr, dix néons. On observe le banc au repas, on
 * tapote une seule fois la vitre pour voir le sursaut, on laisse le banc tranquille un jour de
 * jeu, puis on vérifie que les poissons n'ont jamais été stressés. Tapoter plus de
 * `TAP_STRESS_COUNT` fois en `TAP_STRESS_WINDOW` secondes (le mauvais geste) laisse la
 * vérification fausse pour toute la séance : il faut relancer le scénario (testé). Un double clic
 * sur la vitre, lui, ne bloque rien (#1269).
 */
export const GLASS_TAP_SCENARIO: ClassroomScenario = {
  id: 'vitre-tapotee',
  title: 'Ne tapez pas sur la vitre',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Observer les poissons sans les déranger : comprendre qu’un coup sur la vitre les effraie, et que des coups répétés les stressent.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: GLASS_TAP_POPULATION,
  },
  steps: [
    {
      id: 'observe',
      title: 'Observer le banc au repas',
      action:
        'Bouton « Nourrir », une fois : regardez les néons monter manger, puis nager ensemble, sans hâte.',
      why: 'Un banc détendu nage groupé, à vitesse tranquille : c’est l’allure à retenir avant tout geste (approximation de jeu).',
      hint: 'Un seul clic sur « Nourrir » suffit ; suivez des yeux le banc.',
      condition: { kind: 'fed' },
    },
    {
      id: 'tap',
      title: 'Un seul tapotement, pour voir',
      action:
        'Vue « Face », puis un seul clic sur la vitre, sous la surface de l’eau, près du banc : regardez les néons.',
      why: `Les poissons proches sursautent et fuient la vitre pendant ${FLEE_MIN_SECONDS} à ${FLEE_MAX_SECONDS} secondes ; les néons, craintifs, plus que les gouramis, plus curieux (approximation de jeu).`,
      hint: 'Un clic sur la surface de l’eau nourrit : visez la vitre, plus bas. Un double clic ne compte pas pour un coup de trop ; après plus de cinq coups rapprochés, recommencez le scénario.',
      condition: { kind: 'glass-tap-stress-at-most', count: GLASS_TAP_TRY },
    },
    {
      id: 'calm',
      title: 'Laisser le banc tranquille',
      action:
        'Ne touchez plus la vitre et laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu.',
      why: 'La fuite est courte : le banc reprend sa nage de lui-même. Un poisson qu’on laisse en paix n’a besoin de rien d’autre.',
      hint: 'Rien à faire : accélérez le temps, et résistez à l’envie de tapoter encore.',
      condition: { kind: 'days-elapsed-at-least', days: GLASS_TAP_CALM_DAYS },
    },
    {
      id: 'health',
      title: 'Vérifier : la santé épargnée',
      action: 'Regardez « Santé » sous le bac : elle n’a pas baissé.',
      why: `Plus de ${TAP_STRESS_COUNT} tapotements en ${TAP_STRESS_WINDOW} secondes stressent les poissons : leur santé baisse tant que les coups continuent (approximation de jeu).`,
      hint: 'La consigne se coche si les tapotements n’ont jamais été trop rapprochés depuis le début ; sinon, recommencez le scénario.',
      condition: { kind: 'glass-tap-stress-at-most', count: TAP_STRESS_COUNT },
    },
  ],
  conclusion:
    'Un aquarium s’observe sans y toucher : un coup sur la vitre effraie les poissons, des coups répétés les stressent et les affaiblissent. Pour les voir de près, on s’approche doucement et on attend qu’ils viennent.',
};
