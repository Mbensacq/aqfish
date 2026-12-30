import type { ScenarioKeys } from './scenario-texts';

/**
 * Clés des textes des scénarios de l'épopée v1.61 « Classe : qui vit avec qui » à partir de #1306
 * (ADR 0214), reprises par `SCENARIO_KEYS`. À part de `scenario-texts-products.ts`, qui atteint la
 * limite de taille des fichiers ; les scénarios précédents de l'épopée (#1302 à #1304) y restent.
 */
export const COHABITATION_SCENARIO_KEYS: Readonly<Record<string, ScenarioKeys>> = {
  'poissons-rouges-etroit': {
    title: 'scenario.poissonsRougesEtroit.title',
    conclusion: 'scenario.poissonsRougesEtroit.conclusion',
    goal: 'scenario.poissonsRougesEtroit.goal',
    steps: {
      read: {
        title: 'scenario.poissonsRougesEtroit.read.title',
        action: 'scenario.poissonsRougesEtroit.read.action',
        why: 'scenario.poissonsRougesEtroit.read.why',
        hint: 'scenario.poissonsRougesEtroit.read.hint',
      },
      resize: {
        title: 'scenario.poissonsRougesEtroit.resize.title',
        action: 'scenario.poissonsRougesEtroit.resize.action',
        why: 'scenario.poissonsRougesEtroit.resize.why',
        hint: 'scenario.poissonsRougesEtroit.resize.hint',
      },
      test: {
        title: 'scenario.poissonsRougesEtroit.test.title',
        action: 'scenario.poissonsRougesEtroit.test.action',
        why: 'scenario.poissonsRougesEtroit.test.why',
        hint: 'scenario.poissonsRougesEtroit.test.hint',
      },
      check: {
        title: 'scenario.poissonsRougesEtroit.check.title',
        action: 'scenario.poissonsRougesEtroit.check.action',
        why: 'scenario.poissonsRougesEtroit.check.why',
        hint: 'scenario.poissonsRougesEtroit.check.hint',
      },
    },
  },
};
