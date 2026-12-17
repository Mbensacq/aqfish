import type { ScenarioKeys } from './scenario-texts';

/**
 * Clés des textes des scénarios de l'épopée « Classe : l'eau et les soins, suite » (v1.57, #1242,
 * ADR 0214), reprises par `SCENARIO_KEYS`. À part de `scenario-texts.ts`, qui atteint la limite de
 * taille des fichiers.
 */
export const WATER_CARE_SCENARIO_KEYS: Readonly<Record<string, ScenarioKeys>> = {
  'eau-du-robinet': {
    title: 'scenario.eauRobinet.title',
    conclusion: 'scenario.eauRobinet.conclusion',
    goal: 'scenario.eauRobinet.goal',
    steps: {
      test: {
        title: 'scenario.eauRobinet.test.title',
        action: 'scenario.eauRobinet.test.action',
        why: 'scenario.eauRobinet.test.why',
        hint: 'scenario.eauRobinet.test.hint',
      },
      dose: {
        title: 'scenario.eauRobinet.dose.title',
        action: 'scenario.eauRobinet.dose.action',
        why: 'scenario.eauRobinet.dose.why',
        hint: 'scenario.eauRobinet.dose.hint',
      },
      change: {
        title: 'scenario.eauRobinet.change.title',
        action: 'scenario.eauRobinet.change.action',
        why: 'scenario.eauRobinet.change.why',
        hint: 'scenario.eauRobinet.change.hint',
      },
      check: {
        title: 'scenario.eauRobinet.check.title',
        action: 'scenario.eauRobinet.check.action',
        why: 'scenario.eauRobinet.check.why',
        hint: 'scenario.eauRobinet.check.hint',
      },
    },
  },
};
