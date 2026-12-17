import type { ScenarioKeys } from './scenario-texts';

/**
 * Clés des textes des scénarios de l'épopée « Classe : les maladies et leurs erreurs » (v1.56,
 * #1225, #1226, #1227, #1228, #1229, ADR 0214), reprises par `SCENARIO_KEYS`. À part de `scenario-texts.ts`, qui atteint la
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
  'velours-dore': {
    title: 'scenario.veloursDore.title',
    conclusion: 'scenario.veloursDore.conclusion',
    goal: 'scenario.veloursDore.goal',
    steps: {
      observe: {
        title: 'scenario.veloursDore.observe.title',
        action: 'scenario.veloursDore.observe.action',
        why: 'scenario.veloursDore.observe.why',
        hint: 'scenario.veloursDore.observe.hint',
      },
      treat: {
        title: 'scenario.veloursDore.treat.title',
        action: 'scenario.veloursDore.treat.action',
        why: 'scenario.veloursDore.treat.why',
        hint: 'scenario.veloursDore.treat.hint',
      },
      watch: {
        title: 'scenario.veloursDore.watch.title',
        action: 'scenario.veloursDore.watch.action',
        why: 'scenario.veloursDore.watch.why',
        hint: 'scenario.veloursDore.watch.hint',
      },
      check: {
        title: 'scenario.veloursDore.check.title',
        action: 'scenario.veloursDore.check.action',
        why: 'scenario.veloursDore.check.why',
        hint: 'scenario.veloursDore.check.hint',
      },
    },
  },
  'coton-blanc': {
    title: 'scenario.cotonBlanc.title',
    conclusion: 'scenario.cotonBlanc.conclusion',
    goal: 'scenario.cotonBlanc.goal',
    steps: {
      observe: {
        title: 'scenario.cotonBlanc.observe.title',
        action: 'scenario.cotonBlanc.observe.action',
        why: 'scenario.cotonBlanc.observe.why',
        hint: 'scenario.cotonBlanc.observe.hint',
      },
      change: {
        title: 'scenario.cotonBlanc.change.title',
        action: 'scenario.cotonBlanc.change.action',
        why: 'scenario.cotonBlanc.change.why',
        hint: 'scenario.cotonBlanc.change.hint',
      },
      nitrite: {
        title: 'scenario.cotonBlanc.nitrite.title',
        action: 'scenario.cotonBlanc.nitrite.action',
        why: 'scenario.cotonBlanc.nitrite.why',
        hint: 'scenario.cotonBlanc.nitrite.hint',
      },
      treat: {
        title: 'scenario.cotonBlanc.treat.title',
        action: 'scenario.cotonBlanc.treat.action',
        why: 'scenario.cotonBlanc.treat.why',
        hint: 'scenario.cotonBlanc.treat.hint',
      },
    },
  },
  'mue-des-crevettes': {
    title: 'scenario.mueCrevettes.title',
    conclusion: 'scenario.mueCrevettes.conclusion',
    goal: 'scenario.mueCrevettes.goal',
    steps: {
      spot: {
        title: 'scenario.mueCrevettes.spot.title',
        action: 'scenario.mueCrevettes.spot.action',
        why: 'scenario.mueCrevettes.spot.why',
        hint: 'scenario.mueCrevettes.spot.hint',
      },
      test: {
        title: 'scenario.mueCrevettes.test.title',
        action: 'scenario.mueCrevettes.test.action',
        why: 'scenario.mueCrevettes.test.why',
        hint: 'scenario.mueCrevettes.test.hint',
      },
      leave: {
        title: 'scenario.mueCrevettes.leave.title',
        action: 'scenario.mueCrevettes.leave.action',
        why: 'scenario.mueCrevettes.leave.why',
        hint: 'scenario.mueCrevettes.leave.hint',
      },
      check: {
        title: 'scenario.mueCrevettes.check.title',
        action: 'scenario.mueCrevettes.check.action',
        why: 'scenario.mueCrevettes.check.why',
        hint: 'scenario.mueCrevettes.check.hint',
      },
    },
  },
  'nid-de-bulles': {
    title: 'scenario.nidBulles.title',
    conclusion: 'scenario.nidBulles.conclusion',
    goal: 'scenario.nidBulles.goal',
    steps: {
      test: {
        title: 'scenario.nidBulles.test.title',
        action: 'scenario.nidBulles.test.action',
        why: 'scenario.nidBulles.test.why',
        hint: 'scenario.nidBulles.test.hint',
      },
      heat: {
        title: 'scenario.nidBulles.heat.title',
        action: 'scenario.nidBulles.heat.action',
        why: 'scenario.nidBulles.heat.why',
        hint: 'scenario.nidBulles.heat.hint',
      },
      feed: {
        title: 'scenario.nidBulles.feed.title',
        action: 'scenario.nidBulles.feed.action',
        why: 'scenario.nidBulles.feed.why',
        hint: 'scenario.nidBulles.feed.hint',
      },
      nest: {
        title: 'scenario.nidBulles.nest.title',
        action: 'scenario.nidBulles.nest.action',
        why: 'scenario.nidBulles.nest.why',
        hint: 'scenario.nidBulles.nest.hint',
      },
    },
  },
};
