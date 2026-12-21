import type { ScenarioLevel } from '../../sim/scenario-level';
import type { MessageKey } from '../i18n/catalog-fr';
import { DISEASE_SCENARIO_KEYS } from './scenario-texts-diseases';
import { WATER_CARE_SCENARIO_KEYS } from './scenario-texts-water-care';
import { PRODUCTS_SCENARIO_KEYS } from './scenario-texts-products';
import { COHABITATION_SCENARIO_KEYS } from './scenario-texts-cohabitation';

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
  /** Indice de la consigne (#1180). */
  readonly hint: MessageKey;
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
 * Textes de chaque scénario guidé (#1117, #1118, #1131, #1132, #1133, #1145, #1149, #1172, #1176, #1177, #1178, #1180, #1190, #1191, #1192, #1210, #1211, #1225, ADR 0214) : la simulation décrit le scénario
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
        hint: 'scenario.cycleAzote.addFish.hint',
      },
      feed: {
        title: 'scenario.cycleAzote.feed.title',
        action: 'scenario.cycleAzote.feed.action',
        why: 'scenario.cycleAzote.feed.why',
        hint: 'scenario.cycleAzote.feed.hint',
      },
      ammonia: {
        title: 'scenario.cycleAzote.ammonia.title',
        action: 'scenario.cycleAzote.ammonia.action',
        why: 'scenario.cycleAzote.ammonia.why',
        hint: 'scenario.cycleAzote.ammonia.hint',
      },
      nitrite: {
        title: 'scenario.cycleAzote.nitrite.title',
        action: 'scenario.cycleAzote.nitrite.action',
        why: 'scenario.cycleAzote.nitrite.why',
        hint: 'scenario.cycleAzote.nitrite.hint',
      },
      'test-water': {
        title: 'scenario.cycleAzote.testWater.title',
        action: 'scenario.cycleAzote.testWater.action',
        why: 'scenario.cycleAzote.testWater.why',
        hint: 'scenario.cycleAzote.testWater.hint',
      },
      'change-water': {
        title: 'scenario.cycleAzote.changeWater.title',
        action: 'scenario.cycleAzote.changeWater.action',
        why: 'scenario.cycleAzote.changeWater.why',
        hint: 'scenario.cycleAzote.changeWater.hint',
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
        hint: 'scenario.tropDePoissons.feed.hint',
      },
      ammonia: {
        title: 'scenario.tropDePoissons.ammonia.title',
        action: 'scenario.tropDePoissons.ammonia.action',
        why: 'scenario.tropDePoissons.ammonia.why',
        hint: 'scenario.tropDePoissons.ammonia.hint',
      },
      'test-water': {
        title: 'scenario.tropDePoissons.testWater.title',
        action: 'scenario.tropDePoissons.testWater.action',
        why: 'scenario.tropDePoissons.testWater.why',
        hint: 'scenario.tropDePoissons.testWater.hint',
      },
      remove: {
        title: 'scenario.tropDePoissons.remove.title',
        action: 'scenario.tropDePoissons.remove.action',
        why: 'scenario.tropDePoissons.remove.why',
        hint: 'scenario.tropDePoissons.remove.hint',
      },
      'change-water': {
        title: 'scenario.tropDePoissons.changeWater.title',
        action: 'scenario.tropDePoissons.changeWater.action',
        why: 'scenario.tropDePoissons.changeWater.why',
        hint: 'scenario.tropDePoissons.changeWater.hint',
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
        hint: 'scenario.panneChauffage.cooling.hint',
      },
      'test-water': {
        title: 'scenario.panneChauffage.testWater.title',
        action: 'scenario.panneChauffage.testWater.action',
        why: 'scenario.panneChauffage.testWater.why',
        hint: 'scenario.panneChauffage.testWater.hint',
      },
      spots: {
        title: 'scenario.panneChauffage.spots.title',
        action: 'scenario.panneChauffage.spots.action',
        why: 'scenario.panneChauffage.spots.why',
        hint: 'scenario.panneChauffage.spots.hint',
      },
      heater: {
        title: 'scenario.panneChauffage.heater.title',
        action: 'scenario.panneChauffage.heater.action',
        why: 'scenario.panneChauffage.heater.why',
        hint: 'scenario.panneChauffage.heater.hint',
      },
      warm: {
        title: 'scenario.panneChauffage.warm.title',
        action: 'scenario.panneChauffage.warm.action',
        why: 'scenario.panneChauffage.warm.why',
        hint: 'scenario.panneChauffage.warm.hint',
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
        hint: 'scenario.plantesNitrates.testWater.hint',
      },
      plant: {
        title: 'scenario.plantesNitrates.plant.title',
        action: 'scenario.plantesNitrates.plant.action',
        why: 'scenario.plantesNitrates.plant.why',
        hint: 'scenario.plantesNitrates.plant.hint',
      },
      feed: {
        title: 'scenario.plantesNitrates.feed.title',
        action: 'scenario.plantesNitrates.feed.action',
        why: 'scenario.plantesNitrates.feed.why',
        hint: 'scenario.plantesNitrates.feed.hint',
      },
      nitrate: {
        title: 'scenario.plantesNitrates.nitrate.title',
        action: 'scenario.plantesNitrates.nitrate.action',
        why: 'scenario.plantesNitrates.nitrate.why',
        hint: 'scenario.plantesNitrates.nitrate.hint',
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
        hint: 'scenario.phDerive.testWater.hint',
      },
      'change-water': {
        title: 'scenario.phDerive.changeWater.title',
        action: 'scenario.phDerive.changeWater.action',
        why: 'scenario.phDerive.changeWater.why',
        hint: 'scenario.phDerive.changeWater.hint',
      },
      tolerated: {
        title: 'scenario.phDerive.tolerated.title',
        action: 'scenario.phDerive.tolerated.action',
        why: 'scenario.phDerive.tolerated.why',
        hint: 'scenario.phDerive.tolerated.hint',
      },
      ideal: {
        title: 'scenario.phDerive.ideal.title',
        action: 'scenario.phDerive.ideal.action',
        why: 'scenario.phDerive.ideal.why',
        hint: 'scenario.phDerive.ideal.hint',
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
        hint: 'scenario.poissonMalade.spots.hint',
      },
      heat: {
        title: 'scenario.poissonMalade.heat.title',
        action: 'scenario.poissonMalade.heat.action',
        why: 'scenario.poissonMalade.heat.why',
        hint: 'scenario.poissonMalade.heat.hint',
      },
      treat: {
        title: 'scenario.poissonMalade.treat.title',
        action: 'scenario.poissonMalade.treat.action',
        why: 'scenario.poissonMalade.treat.why',
        hint: 'scenario.poissonMalade.treat.hint',
      },
      cured: {
        title: 'scenario.poissonMalade.cured.title',
        action: 'scenario.poissonMalade.cured.action',
        why: 'scenario.poissonMalade.cured.why',
        hint: 'scenario.poissonMalade.cured.hint',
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
        hint: 'scenario.tropDeLumiere.light.hint',
      },
      note: {
        title: 'scenario.tropDeLumiere.note.title',
        action: 'scenario.tropDeLumiere.note.action',
        why: 'scenario.tropDeLumiere.note.why',
        hint: 'scenario.tropDeLumiere.note.hint',
      },
      scrape: {
        title: 'scenario.tropDeLumiere.scrape.title',
        action: 'scenario.tropDeLumiere.scrape.action',
        why: 'scenario.tropDeLumiere.scrape.why',
        hint: 'scenario.tropDeLumiere.scrape.hint',
      },
      coverage: {
        title: 'scenario.tropDeLumiere.coverage.title',
        action: 'scenario.tropDeLumiere.coverage.action',
        why: 'scenario.tropDeLumiere.coverage.why',
        hint: 'scenario.tropDeLumiere.coverage.hint',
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
        hint: 'scenario.filtreEncrasse.test.hint',
      },
      rinse: {
        title: 'scenario.filtreEncrasse.rinse.title',
        action: 'scenario.filtreEncrasse.rinse.action',
        why: 'scenario.filtreEncrasse.rinse.why',
        hint: 'scenario.filtreEncrasse.rinse.hint',
      },
      ammonia: {
        title: 'scenario.filtreEncrasse.ammonia.title',
        action: 'scenario.filtreEncrasse.ammonia.action',
        why: 'scenario.filtreEncrasse.ammonia.why',
        hint: 'scenario.filtreEncrasse.ammonia.hint',
      },
      nitrite: {
        title: 'scenario.filtreEncrasse.nitrite.title',
        action: 'scenario.filtreEncrasse.nitrite.action',
        why: 'scenario.filtreEncrasse.nitrite.why',
        hint: 'scenario.filtreEncrasse.nitrite.hint',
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
        hint: 'scenario.amorceBacteries.test.hint',
      },
      dose: {
        title: 'scenario.amorceBacteries.dose.title',
        action: 'scenario.amorceBacteries.dose.action',
        why: 'scenario.amorceBacteries.dose.why',
        hint: 'scenario.amorceBacteries.dose.hint',
      },
      feed: {
        title: 'scenario.amorceBacteries.feed.title',
        action: 'scenario.amorceBacteries.feed.action',
        why: 'scenario.amorceBacteries.feed.why',
        hint: 'scenario.amorceBacteries.feed.hint',
      },
      maturity: {
        title: 'scenario.amorceBacteries.maturity.title',
        action: 'scenario.amorceBacteries.maturity.action',
        why: 'scenario.amorceBacteries.maturity.why',
        hint: 'scenario.amorceBacteries.maturity.hint',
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
        hint: 'scenario.partirEnVacances.change.hint',
      },
      feeder: {
        title: 'scenario.partirEnVacances.feeder.title',
        action: 'scenario.partirEnVacances.feeder.action',
        why: 'scenario.partirEnVacances.feeder.why',
        hint: 'scenario.partirEnVacances.feeder.hint',
      },
      away: {
        title: 'scenario.partirEnVacances.away.title',
        action: 'scenario.partirEnVacances.away.action',
        why: 'scenario.partirEnVacances.away.why',
        hint: 'scenario.partirEnVacances.away.hint',
      },
      test: {
        title: 'scenario.partirEnVacances.test.title',
        action: 'scenario.partirEnVacances.test.action',
        why: 'scenario.partirEnVacances.test.why',
        hint: 'scenario.partirEnVacances.test.hint',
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
        hint: 'scenario.nouvelArrivant.isolate.hint',
      },
      treat: {
        title: 'scenario.nouvelArrivant.treat.title',
        action: 'scenario.nouvelArrivant.treat.action',
        why: 'scenario.nouvelArrivant.treat.why',
        hint: 'scenario.nouvelArrivant.treat.hint',
      },
      observe: {
        title: 'scenario.nouvelArrivant.observe.title',
        action: 'scenario.nouvelArrivant.observe.action',
        why: 'scenario.nouvelArrivant.observe.why',
        hint: 'scenario.nouvelArrivant.observe.hint',
      },
      healthy: {
        title: 'scenario.nouvelArrivant.healthy.title',
        action: 'scenario.nouvelArrivant.healthy.action',
        why: 'scenario.nouvelArrivant.healthy.why',
        hint: 'scenario.nouvelArrivant.healthy.hint',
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
        hint: 'scenario.tropAManger.siphon.hint',
      },
      ration: {
        title: 'scenario.tropAManger.ration.title',
        action: 'scenario.tropAManger.ration.action',
        why: 'scenario.tropAManger.ration.why',
        hint: 'scenario.tropAManger.ration.hint',
      },
      eaten: {
        title: 'scenario.tropAManger.eaten.title',
        action: 'scenario.tropAManger.eaten.action',
        why: 'scenario.tropAManger.eaten.why',
        hint: 'scenario.tropAManger.eaten.hint',
      },
      ammonia: {
        title: 'scenario.tropAManger.ammonia.title',
        action: 'scenario.tropAManger.ammonia.action',
        why: 'scenario.tropAManger.ammonia.why',
        hint: 'scenario.tropAManger.ammonia.hint',
      },
    },
  },
  'roche-calcaire': {
    title: 'scenario.rocheCalcaire.title',
    conclusion: 'scenario.rocheCalcaire.conclusion',
    goal: 'scenario.rocheCalcaire.goal',
    steps: {
      test: {
        title: 'scenario.rocheCalcaire.test.title',
        action: 'scenario.rocheCalcaire.test.action',
        why: 'scenario.rocheCalcaire.test.why',
        hint: 'scenario.rocheCalcaire.test.hint',
      },
      inert: {
        title: 'scenario.rocheCalcaire.inert.title',
        action: 'scenario.rocheCalcaire.inert.action',
        why: 'scenario.rocheCalcaire.inert.why',
        hint: 'scenario.rocheCalcaire.inert.hint',
      },
      limestone: {
        title: 'scenario.rocheCalcaire.limestone.title',
        action: 'scenario.rocheCalcaire.limestone.action',
        why: 'scenario.rocheCalcaire.limestone.why',
        hint: 'scenario.rocheCalcaire.limestone.hint',
      },
      ph: {
        title: 'scenario.rocheCalcaire.ph.title',
        action: 'scenario.rocheCalcaire.ph.action',
        why: 'scenario.rocheCalcaire.ph.why',
        hint: 'scenario.rocheCalcaire.ph.hint',
      },
    },
  },
  'hiver-bassin': {
    title: 'scenario.hiverBassin.title',
    conclusion: 'scenario.hiverBassin.conclusion',
    goal: 'scenario.hiverBassin.goal',
    steps: {
      test: {
        title: 'scenario.hiverBassin.test.title',
        action: 'scenario.hiverBassin.test.action',
        why: 'scenario.hiverBassin.test.why',
        hint: 'scenario.hiverBassin.test.hint',
      },
      cold: {
        title: 'scenario.hiverBassin.cold.title',
        action: 'scenario.hiverBassin.cold.action',
        why: 'scenario.hiverBassin.cold.why',
        hint: 'scenario.hiverBassin.cold.hint',
      },
      ration: {
        title: 'scenario.hiverBassin.ration.title',
        action: 'scenario.hiverBassin.ration.action',
        why: 'scenario.hiverBassin.ration.why',
        hint: 'scenario.hiverBassin.ration.hint',
      },
      winter: {
        title: 'scenario.hiverBassin.winter.title',
        action: 'scenario.hiverBassin.winter.action',
        why: 'scenario.hiverBassin.winter.why',
        hint: 'scenario.hiverBassin.winter.hint',
      },
    },
  },
  'courant-riviere': {
    title: 'scenario.courantRiviere.title',
    conclusion: 'scenario.courantRiviere.conclusion',
    goal: 'scenario.courantRiviere.goal',
    steps: {
      calm: {
        title: 'scenario.courantRiviere.calm.title',
        action: 'scenario.courantRiviere.calm.action',
        why: 'scenario.courantRiviere.calm.why',
        hint: 'scenario.courantRiviere.calm.hint',
      },
      gentle: {
        title: 'scenario.courantRiviere.gentle.title',
        action: 'scenario.courantRiviere.gentle.action',
        why: 'scenario.courantRiviere.gentle.why',
        hint: 'scenario.courantRiviere.gentle.hint',
      },
      strong: {
        title: 'scenario.courantRiviere.strong.title',
        action: 'scenario.courantRiviere.strong.action',
        why: 'scenario.courantRiviere.strong.why',
        hint: 'scenario.courantRiviere.strong.hint',
      },
      food: {
        title: 'scenario.courantRiviere.food.title',
        action: 'scenario.courantRiviere.food.action',
        why: 'scenario.courantRiviere.food.why',
        hint: 'scenario.courantRiviere.food.hint',
      },
    },
  },
  'oeufs-triton': {
    title: 'scenario.oeufsTriton.title',
    conclusion: 'scenario.oeufsTriton.conclusion',
    goal: 'scenario.oeufsTriton.goal',
    steps: {
      test: {
        title: 'scenario.oeufsTriton.test.title',
        action: 'scenario.oeufsTriton.test.action',
        why: 'scenario.oeufsTriton.test.why',
        hint: 'scenario.oeufsTriton.test.hint',
      },
      feed: {
        title: 'scenario.oeufsTriton.feed.title',
        action: 'scenario.oeufsTriton.feed.action',
        why: 'scenario.oeufsTriton.feed.why',
        hint: 'scenario.oeufsTriton.feed.hint',
      },
      egg: {
        title: 'scenario.oeufsTriton.egg.title',
        action: 'scenario.oeufsTriton.egg.action',
        why: 'scenario.oeufsTriton.egg.why',
        hint: 'scenario.oeufsTriton.egg.hint',
      },
      hatch: {
        title: 'scenario.oeufsTriton.hatch.title',
        action: 'scenario.oeufsTriton.hatch.action',
        why: 'scenario.oeufsTriton.hatch.why',
        hint: 'scenario.oeufsTriton.hatch.hint',
      },
    },
  },
  'canicule-bassin': {
    title: 'scenario.caniculeBassin.title',
    conclusion: 'scenario.caniculeBassin.conclusion',
    goal: 'scenario.caniculeBassin.goal',
    steps: {
      test: {
        title: 'scenario.caniculeBassin.test.title',
        action: 'scenario.caniculeBassin.test.action',
        why: 'scenario.caniculeBassin.test.why',
        hint: 'scenario.caniculeBassin.test.hint',
      },
      ration: {
        title: 'scenario.caniculeBassin.ration.title',
        action: 'scenario.caniculeBassin.ration.action',
        why: 'scenario.caniculeBassin.ration.why',
        hint: 'scenario.caniculeBassin.ration.hint',
      },
      cool: {
        title: 'scenario.caniculeBassin.cool.title',
        action: 'scenario.caniculeBassin.cool.action',
        why: 'scenario.caniculeBassin.cool.why',
        hint: 'scenario.caniculeBassin.cool.hint',
      },
      heatwave: {
        title: 'scenario.caniculeBassin.heatwave.title',
        action: 'scenario.caniculeBassin.heatwave.action',
        why: 'scenario.caniculeBassin.heatwave.why',
        hint: 'scenario.caniculeBassin.heatwave.hint',
      },
    },
  },
  ...DISEASE_SCENARIO_KEYS,
  ...WATER_CARE_SCENARIO_KEYS,
  ...PRODUCTS_SCENARIO_KEYS,
  ...COHABITATION_SCENARIO_KEYS,
};
