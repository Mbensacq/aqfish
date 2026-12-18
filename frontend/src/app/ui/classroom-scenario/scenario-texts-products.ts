import type { ScenarioKeys } from './scenario-texts';

/**
 * Clés des textes des scénarios de l'épopée « Classe : produits et gestes » (v1.58, #1259,
 * ADR 0214), reprises par `SCENARIO_KEYS`. À part de `scenario-texts.ts`, qui atteint la limite
 * de taille des fichiers.
 */
export const PRODUCTS_SCENARIO_KEYS: Readonly<Record<string, ScenarioKeys>> = {
  'charbon-medicament': {
    title: 'scenario.charbonMedicament.title',
    conclusion: 'scenario.charbonMedicament.conclusion',
    goal: 'scenario.charbonMedicament.goal',
    steps: {
      spots: {
        title: 'scenario.charbonMedicament.spots.title',
        action: 'scenario.charbonMedicament.spots.action',
        why: 'scenario.charbonMedicament.spots.why',
        hint: 'scenario.charbonMedicament.spots.hint',
      },
      dose: {
        title: 'scenario.charbonMedicament.dose.title',
        action: 'scenario.charbonMedicament.dose.action',
        why: 'scenario.charbonMedicament.dose.why',
        hint: 'scenario.charbonMedicament.dose.hint',
      },
      carbon: {
        title: 'scenario.charbonMedicament.carbon.title',
        action: 'scenario.charbonMedicament.carbon.action',
        why: 'scenario.charbonMedicament.carbon.why',
        hint: 'scenario.charbonMedicament.carbon.hint',
      },
      treat: {
        title: 'scenario.charbonMedicament.treat.title',
        action: 'scenario.charbonMedicament.treat.action',
        why: 'scenario.charbonMedicament.treat.why',
        hint: 'scenario.charbonMedicament.treat.hint',
      },
      cured: {
        title: 'scenario.charbonMedicament.cured.title',
        action: 'scenario.charbonMedicament.cured.action',
        why: 'scenario.charbonMedicament.cured.why',
        hint: 'scenario.charbonMedicament.cured.hint',
      },
    },
  },
};
