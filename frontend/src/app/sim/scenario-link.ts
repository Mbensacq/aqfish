import type { ClassroomScenario } from './classroom-scenario';
import { classroomScenarioById } from './classroom-scenarios';

/**
 * Lien qui ouvre un scénario guidé (#1119, ADR 0214) : `?scenario=<identifiant>` dans la
 * requête de l'adresse du bac complet. Le paramètre est dans la requête, pas dans le fragment :
 * `#integrer` (module intégrable, ADR 0211) et `#partage=` (lien partagé, ADR 0105) restent
 * inchangés. Analyse pure : la chaîne de requête est passée par l'interface, jamais lue ici.
 */

/** Nom du paramètre de requête. */
export const SCENARIO_PARAM = 'scenario';

/**
 * Longueur maximale d'un identifiant analysé, en caractères : au-delà, l'identifiant est inconnu
 * sans être cherché, et seul son début est gardé pour le message. Les identifiants réels font
 * moins de 20 caractères (`sim/classroom-scenarios.ts`).
 */
export const MAX_SCENARIO_ID_LENGTH = 64;

/** Résultat de l'analyse du paramètre `scenario=`. */
export type ScenarioLink =
  /** Aucun scénario demandé (paramètre absent, vide ou fait d'espaces). */
  | { readonly kind: 'none' }
  /** Scénario connu, à lancer. */
  | { readonly kind: 'ok'; readonly scenario: ClassroomScenario }
  /** Identifiant inconnu, borné à `MAX_SCENARIO_ID_LENGTH` caractères (suivi de `…` s'il l'est). */
  | { readonly kind: 'unknown'; readonly id: string };

/**
 * Analyse le paramètre `scenario=` de `search` (`location.search`, avec ou sans `?`). Paramètre
 * répété : seul le premier compte. La valeur est décodée (`%20`, `+`) puis débarrassée de ses
 * espaces de bord. Ne lève jamais.
 */
export function parseScenarioLink(search: string): ScenarioLink {
  const raw = new URLSearchParams(search).get(SCENARIO_PARAM);
  const id = raw?.trim() ?? '';
  if (id === '') {
    return { kind: 'none' };
  }
  if (id.length > MAX_SCENARIO_ID_LENGTH) {
    return { kind: 'unknown', id: `${id.slice(0, MAX_SCENARIO_ID_LENGTH)}…` };
  }
  const scenario = classroomScenarioById(id);
  return scenario ? { kind: 'ok', scenario } : { kind: 'unknown', id };
}

/**
 * Lien qui ouvre le scénario `id` : `baseUrl` (adresse du bac complet, sans requête ni
 * fragment) suivie de `?scenario=<id>` encodé.
 */
export function scenarioLinkUrl(baseUrl: string, id: string): string {
  return `${baseUrl}?${SCENARIO_PARAM}=${encodeURIComponent(id)}`;
}
