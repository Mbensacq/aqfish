import type { ScenarioLevel } from '../../sim/scenario-level';
import type { MessageKey } from '../i18n/catalog-fr';

/** Libellé de chaque niveau de scénario (#1147) : liste du guide et fiche de l'enseignant. */
export const SCENARIO_LEVEL_KEYS: Readonly<Record<ScenarioLevel, MessageKey>> = {
  decouverte: 'guide.level.decouverte',
  intermediaire: 'guide.level.intermediaire',
};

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
  /** But de la séance (fiche de l'enseignant, #1146). */
  readonly goal: MessageKey;
  /** Par identifiant de consigne. */
  readonly steps: Readonly<Record<string, ScenarioStepKeys>>;
}

/**
 * Textes de chaque scénario guidé (#1117, #1118, #1131, #1132, #1133, #1145, #1149, #1172, #1176, #1177, #1178, ADR 0214) : la simulation décrit le scénario
 * (`sim/classroom-scenario.ts`, en français), l'interface l'affiche par ces clés dans la langue
 * choisie. En français, les textes du catalogue sont ceux de la simulation (vérifié par
 * `scenario-texts.spec.ts`).
 */
export const SCENARIO_KEYS: Readonly<Record<string, ScenarioKeys>> = {
  'cycle-azote': {
    title: 'scenario.cycleAzote.title',
    conclusion: 'scenario.cycleAzote.conclusion',
    goal: 'scenario.cycleAzote.goal',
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
  'trop-de-poissons': {
    title: 'scenario.tropDePoissons.title',
    conclusion: 'scenario.tropDePoissons.conclusion',
    goal: 'scenario.tropDePoissons.goal',
    steps: {
      feed: {
        title: 'scenario.tropDePoissons.feed.title',
        action: 'scenario.tropDePoissons.feed.action',
        why: 'scenario.tropDePoissons.feed.why',
      },
      ammonia: {
        title: 'scenario.tropDePoissons.ammonia.title',
        action: 'scenario.tropDePoissons.ammonia.action',
        why: 'scenario.tropDePoissons.ammonia.why',
      },
      'test-water': {
        title: 'scenario.tropDePoissons.testWater.title',
        action: 'scenario.tropDePoissons.testWater.action',
        why: 'scenario.tropDePoissons.testWater.why',
      },
      remove: {
        title: 'scenario.tropDePoissons.remove.title',
        action: 'scenario.tropDePoissons.remove.action',
        why: 'scenario.tropDePoissons.remove.why',
      },
      'change-water': {
        title: 'scenario.tropDePoissons.changeWater.title',
        action: 'scenario.tropDePoissons.changeWater.action',
        why: 'scenario.tropDePoissons.changeWater.why',
      },
    },
  },
  'panne-chauffage': {
    title: 'scenario.panneChauffage.title',
    conclusion: 'scenario.panneChauffage.conclusion',
    goal: 'scenario.panneChauffage.goal',
    steps: {
      cooling: {
        title: 'scenario.panneChauffage.cooling.title',
        action: 'scenario.panneChauffage.cooling.action',
        why: 'scenario.panneChauffage.cooling.why',
      },
      'test-water': {
        title: 'scenario.panneChauffage.testWater.title',
        action: 'scenario.panneChauffage.testWater.action',
        why: 'scenario.panneChauffage.testWater.why',
      },
      spots: {
        title: 'scenario.panneChauffage.spots.title',
        action: 'scenario.panneChauffage.spots.action',
        why: 'scenario.panneChauffage.spots.why',
      },
      heater: {
        title: 'scenario.panneChauffage.heater.title',
        action: 'scenario.panneChauffage.heater.action',
        why: 'scenario.panneChauffage.heater.why',
      },
      warm: {
        title: 'scenario.panneChauffage.warm.title',
        action: 'scenario.panneChauffage.warm.action',
        why: 'scenario.panneChauffage.warm.why',
      },
    },
  },
  'plantes-nitrates': {
    title: 'scenario.plantesNitrates.title',
    conclusion: 'scenario.plantesNitrates.conclusion',
    goal: 'scenario.plantesNitrates.goal',
    steps: {
      'test-water': {
        title: 'scenario.plantesNitrates.testWater.title',
        action: 'scenario.plantesNitrates.testWater.action',
        why: 'scenario.plantesNitrates.testWater.why',
      },
      plant: {
        title: 'scenario.plantesNitrates.plant.title',
        action: 'scenario.plantesNitrates.plant.action',
        why: 'scenario.plantesNitrates.plant.why',
      },
      feed: {
        title: 'scenario.plantesNitrates.feed.title',
        action: 'scenario.plantesNitrates.feed.action',
        why: 'scenario.plantesNitrates.feed.why',
      },
      nitrate: {
        title: 'scenario.plantesNitrates.nitrate.title',
        action: 'scenario.plantesNitrates.nitrate.action',
        why: 'scenario.plantesNitrates.nitrate.why',
      },
    },
  },
  'ph-derive': {
    title: 'scenario.phDerive.title',
    conclusion: 'scenario.phDerive.conclusion',
    goal: 'scenario.phDerive.goal',
    steps: {
      'test-water': {
        title: 'scenario.phDerive.testWater.title',
        action: 'scenario.phDerive.testWater.action',
        why: 'scenario.phDerive.testWater.why',
      },
      'change-water': {
        title: 'scenario.phDerive.changeWater.title',
        action: 'scenario.phDerive.changeWater.action',
        why: 'scenario.phDerive.changeWater.why',
      },
      tolerated: {
        title: 'scenario.phDerive.tolerated.title',
        action: 'scenario.phDerive.tolerated.action',
        why: 'scenario.phDerive.tolerated.why',
      },
      ideal: {
        title: 'scenario.phDerive.ideal.title',
        action: 'scenario.phDerive.ideal.action',
        why: 'scenario.phDerive.ideal.why',
      },
    },
  },
  'poisson-malade': {
    title: 'scenario.poissonMalade.title',
    conclusion: 'scenario.poissonMalade.conclusion',
    goal: 'scenario.poissonMalade.goal',
    steps: {
      spots: {
        title: 'scenario.poissonMalade.spots.title',
        action: 'scenario.poissonMalade.spots.action',
        why: 'scenario.poissonMalade.spots.why',
      },
      heat: {
        title: 'scenario.poissonMalade.heat.title',
        action: 'scenario.poissonMalade.heat.action',
        why: 'scenario.poissonMalade.heat.why',
      },
      treat: {
        title: 'scenario.poissonMalade.treat.title',
        action: 'scenario.poissonMalade.treat.action',
        why: 'scenario.poissonMalade.treat.why',
      },
      cured: {
        title: 'scenario.poissonMalade.cured.title',
        action: 'scenario.poissonMalade.cured.action',
        why: 'scenario.poissonMalade.cured.why',
      },
    },
  },
  'trop-de-lumiere': {
    title: 'scenario.tropDeLumiere.title',
    conclusion: 'scenario.tropDeLumiere.conclusion',
    goal: 'scenario.tropDeLumiere.goal',
    steps: {
      light: {
        title: 'scenario.tropDeLumiere.light.title',
        action: 'scenario.tropDeLumiere.light.action',
        why: 'scenario.tropDeLumiere.light.why',
      },
      note: {
        title: 'scenario.tropDeLumiere.note.title',
        action: 'scenario.tropDeLumiere.note.action',
        why: 'scenario.tropDeLumiere.note.why',
      },
      scrape: {
        title: 'scenario.tropDeLumiere.scrape.title',
        action: 'scenario.tropDeLumiere.scrape.action',
        why: 'scenario.tropDeLumiere.scrape.why',
      },
      coverage: {
        title: 'scenario.tropDeLumiere.coverage.title',
        action: 'scenario.tropDeLumiere.coverage.action',
        why: 'scenario.tropDeLumiere.coverage.why',
      },
    },
  },
  'filtre-encrasse': {
    title: 'scenario.filtreEncrasse.title',
    conclusion: 'scenario.filtreEncrasse.conclusion',
    goal: 'scenario.filtreEncrasse.goal',
    steps: {
      test: {
        title: 'scenario.filtreEncrasse.test.title',
        action: 'scenario.filtreEncrasse.test.action',
        why: 'scenario.filtreEncrasse.test.why',
      },
      rinse: {
        title: 'scenario.filtreEncrasse.rinse.title',
        action: 'scenario.filtreEncrasse.rinse.action',
        why: 'scenario.filtreEncrasse.rinse.why',
      },
      ammonia: {
        title: 'scenario.filtreEncrasse.ammonia.title',
        action: 'scenario.filtreEncrasse.ammonia.action',
        why: 'scenario.filtreEncrasse.ammonia.why',
      },
      nitrite: {
        title: 'scenario.filtreEncrasse.nitrite.title',
        action: 'scenario.filtreEncrasse.nitrite.action',
        why: 'scenario.filtreEncrasse.nitrite.why',
      },
    },
  },
  'amorce-bacteries': {
    title: 'scenario.amorceBacteries.title',
    conclusion: 'scenario.amorceBacteries.conclusion',
    goal: 'scenario.amorceBacteries.goal',
    steps: {
      test: {
        title: 'scenario.amorceBacteries.test.title',
        action: 'scenario.amorceBacteries.test.action',
        why: 'scenario.amorceBacteries.test.why',
      },
      dose: {
        title: 'scenario.amorceBacteries.dose.title',
        action: 'scenario.amorceBacteries.dose.action',
        why: 'scenario.amorceBacteries.dose.why',
      },
      feed: {
        title: 'scenario.amorceBacteries.feed.title',
        action: 'scenario.amorceBacteries.feed.action',
        why: 'scenario.amorceBacteries.feed.why',
      },
      maturity: {
        title: 'scenario.amorceBacteries.maturity.title',
        action: 'scenario.amorceBacteries.maturity.action',
        why: 'scenario.amorceBacteries.maturity.why',
      },
    },
  },
  'partir-en-vacances': {
    title: 'scenario.partirEnVacances.title',
    conclusion: 'scenario.partirEnVacances.conclusion',
    goal: 'scenario.partirEnVacances.goal',
    steps: {
      change: {
        title: 'scenario.partirEnVacances.change.title',
        action: 'scenario.partirEnVacances.change.action',
        why: 'scenario.partirEnVacances.change.why',
      },
      feeder: {
        title: 'scenario.partirEnVacances.feeder.title',
        action: 'scenario.partirEnVacances.feeder.action',
        why: 'scenario.partirEnVacances.feeder.why',
      },
      away: {
        title: 'scenario.partirEnVacances.away.title',
        action: 'scenario.partirEnVacances.away.action',
        why: 'scenario.partirEnVacances.away.why',
      },
      test: {
        title: 'scenario.partirEnVacances.test.title',
        action: 'scenario.partirEnVacances.test.action',
        why: 'scenario.partirEnVacances.test.why',
      },
    },
  },
  'nouvel-arrivant': {
    title: 'scenario.nouvelArrivant.title',
    conclusion: 'scenario.nouvelArrivant.conclusion',
    goal: 'scenario.nouvelArrivant.goal',
    steps: {
      isolate: {
        title: 'scenario.nouvelArrivant.isolate.title',
        action: 'scenario.nouvelArrivant.isolate.action',
        why: 'scenario.nouvelArrivant.isolate.why',
      },
      treat: {
        title: 'scenario.nouvelArrivant.treat.title',
        action: 'scenario.nouvelArrivant.treat.action',
        why: 'scenario.nouvelArrivant.treat.why',
      },
      observe: {
        title: 'scenario.nouvelArrivant.observe.title',
        action: 'scenario.nouvelArrivant.observe.action',
        why: 'scenario.nouvelArrivant.observe.why',
      },
      healthy: {
        title: 'scenario.nouvelArrivant.healthy.title',
        action: 'scenario.nouvelArrivant.healthy.action',
        why: 'scenario.nouvelArrivant.healthy.why',
      },
    },
  },
  'trop-a-manger': {
    title: 'scenario.tropAManger.title',
    conclusion: 'scenario.tropAManger.conclusion',
    goal: 'scenario.tropAManger.goal',
    steps: {
      siphon: {
        title: 'scenario.tropAManger.siphon.title',
        action: 'scenario.tropAManger.siphon.action',
        why: 'scenario.tropAManger.siphon.why',
      },
      ration: {
        title: 'scenario.tropAManger.ration.title',
        action: 'scenario.tropAManger.ration.action',
        why: 'scenario.tropAManger.ration.why',
      },
      eaten: {
        title: 'scenario.tropAManger.eaten.title',
        action: 'scenario.tropAManger.eaten.action',
        why: 'scenario.tropAManger.eaten.why',
      },
      ammonia: {
        title: 'scenario.tropAManger.ammonia.title',
        action: 'scenario.tropAManger.ammonia.action',
        why: 'scenario.tropAManger.ammonia.why',
      },
    },
  },
};
