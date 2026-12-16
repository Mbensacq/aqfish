import type { ScenarioKeys } from './scenario-texts';

/**
 * Clés des textes des scénarios de l'épopée « Classe : les maladies et leurs erreurs » (v1.56,
 * #1225, ADR 0214), reprises par `SCENARIO_KEYS`. À part de `scenario-texts.ts`, qui atteint la
 * limite de taille des fichiers.
 */
export const DISEASE_SCENARIO_KEYS: Readonly<Record<string, ScenarioKeys>> = {
  'nageoires-effilochees': {
    title: 'scenario.nageoiresEffilochees.title',
    conclusion: 'scenario.nageoiresEffilochees.conclusion',
    goal: 'scenario.nageoiresEffilochees.goal',
    steps: {
      observe: {
        title: 'scenario.nageoiresEffilochees.observe.title',
        action: 'scenario.nageoiresEffilochees.observe.action',
        why: 'scenario.nageoiresEffilochees.observe.why',
        hint: 'scenario.nageoiresEffilochees.observe.hint',
      },
      change: {
        title: 'scenario.nageoiresEffilochees.change.title',
        action: 'scenario.nageoiresEffilochees.change.action',
        why: 'scenario.nageoiresEffilochees.change.why',
        hint: 'scenario.nageoiresEffilochees.change.hint',
      },
      nitrite: {
        title: 'scenario.nageoiresEffilochees.nitrite.title',
        action: 'scenario.nageoiresEffilochees.nitrite.action',
        why: 'scenario.nageoiresEffilochees.nitrite.why',
        hint: 'scenario.nageoiresEffilochees.nitrite.hint',
      },
      heal: {
        title: 'scenario.nageoiresEffilochees.heal.title',
        action: 'scenario.nageoiresEffilochees.heal.action',
        why: 'scenario.nageoiresEffilochees.heal.why',
        hint: 'scenario.nageoiresEffilochees.heal.hint',
      },
    },
  },
};
