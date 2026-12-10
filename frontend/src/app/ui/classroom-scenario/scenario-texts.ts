import type { MessageKey } from '../i18n/catalog-fr';

/** Clés des textes d'une consigne. */
export interface ScenarioStepKeys {
  readonly title: MessageKey;
  readonly action: MessageKey;
  readonly why: MessageKey;
}

/** Clés des textes d'un scénario. */
export interface ScenarioKeys {
  readonly title: MessageKey;
  readonly conclusion: MessageKey;
  /** Par identifiant de consigne. */
  readonly steps: Readonly<Record<string, ScenarioStepKeys>>;
}

/**
 * Textes de chaque scénario guidé (#1117, ADR 0214) : la simulation décrit le scénario
 * (`sim/classroom-scenario.ts`, en français), l'interface l'affiche par ces clés dans la langue
 * choisie. En français, les textes du catalogue sont ceux de la simulation (vérifié par
 * `scenario-texts.spec.ts`).
 */
export const SCENARIO_KEYS: Readonly<Record<string, ScenarioKeys>> = {
  'cycle-azote': {
    title: 'scenario.cycleAzote.title',
    conclusion: 'scenario.cycleAzote.conclusion',
    steps: {
      'add-fish': {
        title: 'scenario.cycleAzote.addFish.title',
        action: 'scenario.cycleAzote.addFish.action',
        why: 'scenario.cycleAzote.addFish.why',
      },
      feed: {
        title: 'scenario.cycleAzote.feed.title',
        action: 'scenario.cycleAzote.feed.action',
        why: 'scenario.cycleAzote.feed.why',
      },
      ammonia: {
        title: 'scenario.cycleAzote.ammonia.title',
        action: 'scenario.cycleAzote.ammonia.action',
        why: 'scenario.cycleAzote.ammonia.why',
      },
      nitrite: {
        title: 'scenario.cycleAzote.nitrite.title',
        action: 'scenario.cycleAzote.nitrite.action',
        why: 'scenario.cycleAzote.nitrite.why',
      },
      'test-water': {
        title: 'scenario.cycleAzote.testWater.title',
        action: 'scenario.cycleAzote.testWater.action',
        why: 'scenario.cycleAzote.testWater.why',
      },
      'change-water': {
        title: 'scenario.cycleAzote.changeWater.title',
        action: 'scenario.cycleAzote.changeWater.action',
        why: 'scenario.cycleAzote.changeWater.why',
      },
    },
  },
};
