import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';

/**
 * Indice automatique des consignes de scénario (#1180) : quand une consigne reste en cours un
 * moment sans que rien ne progresse, son indice s'affiche de lui-même, pour qu'un élève seul ne
 * reste pas bloqué. Le temps compté est le temps de jeu (`World.time`, en secondes), pas l'horloge
 * murale : une simulation en pause ne déclenche rien.
 */

/**
 * Temps de jeu sans progrès avant l'indice automatique, en secondes : une demi-journée de jeu à la
 * durée par défaut, soit deux minutes et demie à la vitesse ×4 d'un scénario. **Approximation de
 * jeu** : assez long pour laisser chercher, assez court pour tenir dans une séance.
 */
export const AUTO_HINT_DELAY_SECONDS = DEFAULT_DAY_LENGTH_SECONDS / 2;

/**
 * Vrai si l'indice de la consigne en cours doit s'afficher de lui-même : au moins
 * `AUTO_HINT_DELAY_SECONDS` de jeu écoulées depuis `since`, temps du dernier progrès (lancement du
 * scénario ou consigne cochée), jusqu'à `now`. Faux pour un temps non fini, ou si `now` précède
 * `since` (bac rechargé plus ancien : la session repart de ce temps-là).
 */
export function autoHintDue(since: number, now: number): boolean {
  if (!Number.isFinite(since) || !Number.isFinite(now)) {
    return false;
  }
  return now - since >= AUTO_HINT_DELAY_SECONDS;
}
