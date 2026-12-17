import type { ScenarioKeys } from './scenario-texts';

/**
 * Clés des textes des scénarios de l'épopée « Classe : l'eau et les soins, suite » (v1.57, #1242,
 * #1243, #1244, #1245, #1246, ADR 0214), reprises par `SCENARIO_KEYS`. À part de `scenario-texts.ts`, qui atteint la limite de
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
  hydropisie: {
    title: 'scenario.hydropisie.title',
    conclusion: 'scenario.hydropisie.conclusion',
    goal: 'scenario.hydropisie.goal',
    steps: {
      observe: {
        title: 'scenario.hydropisie.observe.title',
        action: 'scenario.hydropisie.observe.action',
        why: 'scenario.hydropisie.observe.why',
        hint: 'scenario.hydropisie.observe.hint',
      },
      isolate: {
        title: 'scenario.hydropisie.isolate.title',
        action: 'scenario.hydropisie.isolate.action',
        why: 'scenario.hydropisie.isolate.why',
        hint: 'scenario.hydropisie.isolate.hint',
      },
      water: {
        title: 'scenario.hydropisie.water.title',
        action: 'scenario.hydropisie.water.action',
        why: 'scenario.hydropisie.water.why',
        hint: 'scenario.hydropisie.water.hint',
      },
      check: {
        title: 'scenario.hydropisie.check.title',
        action: 'scenario.hydropisie.check.action',
        why: 'scenario.hydropisie.check.why',
        hint: 'scenario.hydropisie.check.hint',
      },
    },
  },
  alevins: {
    title: 'scenario.alevins.title',
    conclusion: 'scenario.alevins.conclusion',
    goal: 'scenario.alevins.goal',
    steps: {
      observe: {
        title: 'scenario.alevins.observe.title',
        action: 'scenario.alevins.observe.action',
        why: 'scenario.alevins.observe.why',
        hint: 'scenario.alevins.observe.hint',
      },
      plant: {
        title: 'scenario.alevins.plant.title',
        action: 'scenario.alevins.plant.action',
        why: 'scenario.alevins.plant.why',
        hint: 'scenario.alevins.plant.hint',
      },
      feed: {
        title: 'scenario.alevins.feed.title',
        action: 'scenario.alevins.feed.action',
        why: 'scenario.alevins.feed.why',
        hint: 'scenario.alevins.feed.hint',
      },
      check: {
        title: 'scenario.alevins.check.title',
        action: 'scenario.alevins.check.action',
        why: 'scenario.alevins.check.why',
        hint: 'scenario.alevins.check.hint',
      },
    },
  },
  quarantaine: {
    title: 'scenario.quarantaine.title',
    conclusion: 'scenario.quarantaine.conclusion',
    goal: 'scenario.quarantaine.goal',
    steps: {
      isolate: {
        title: 'scenario.quarantaine.isolate.title',
        action: 'scenario.quarantaine.isolate.action',
        why: 'scenario.quarantaine.isolate.why',
        hint: 'scenario.quarantaine.isolate.hint',
      },
      observe: {
        title: 'scenario.quarantaine.observe.title',
        action: 'scenario.quarantaine.observe.action',
        why: 'scenario.quarantaine.observe.why',
        hint: 'scenario.quarantaine.observe.hint',
      },
      wait: {
        title: 'scenario.quarantaine.wait.title',
        action: 'scenario.quarantaine.wait.action',
        why: 'scenario.quarantaine.wait.why',
        hint: 'scenario.quarantaine.wait.hint',
      },
      test: {
        title: 'scenario.quarantaine.test.title',
        action: 'scenario.quarantaine.test.action',
        why: 'scenario.quarantaine.test.why',
        hint: 'scenario.quarantaine.test.hint',
      },
    },
  },
  catappa: {
    title: 'scenario.catappa.title',
    conclusion: 'scenario.catappa.conclusion',
    goal: 'scenario.catappa.goal',
    steps: {
      test: {
        title: 'scenario.catappa.test.title',
        action: 'scenario.catappa.test.action',
        why: 'scenario.catappa.test.why',
        hint: 'scenario.catappa.test.hint',
      },
      leaves: {
        title: 'scenario.catappa.leaves.title',
        action: 'scenario.catappa.leaves.action',
        why: 'scenario.catappa.leaves.why',
        hint: 'scenario.catappa.leaves.hint',
      },
      ph: {
        title: 'scenario.catappa.ph.title',
        action: 'scenario.catappa.ph.action',
        why: 'scenario.catappa.ph.why',
        hint: 'scenario.catappa.ph.hint',
      },
      low: {
        title: 'scenario.catappa.low.title',
        action: 'scenario.catappa.low.action',
        why: 'scenario.catappa.low.why',
        hint: 'scenario.catappa.low.hint',
      },
    },
  },
};
