import type { ScenarioKeys } from './scenario-texts';

/**
 * Clés des textes des scénarios de l'épopée « Classe : produits et gestes » (v1.58, #1259,
 * #1260, #1261, #1262, #1263, ADR 0214) et de l'épopée v1.59 « Classe : observer avant d'agir » (#1274, #1275, #1276, #1277, #1278) et de l'épopée v1.60 « Classe : les machines et le rythme du bac » (#1287, #1288, #1289, #1290, #1291) et de l'épopée v1.61 « Classe : qui vit avec qui » (#1302, #1303, #1304), reprises par `SCENARIO_KEYS`. À part de `scenario-texts.ts`, qui atteint la limite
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
  'ph-une-dose': {
    title: 'scenario.phUneDose.title',
    conclusion: 'scenario.phUneDose.conclusion',
    goal: 'scenario.phUneDose.goal',
    steps: {
      test: {
        title: 'scenario.phUneDose.test.title',
        action: 'scenario.phUneDose.test.action',
        why: 'scenario.phUneDose.test.why',
        hint: 'scenario.phUneDose.test.hint',
      },
      first: {
        title: 'scenario.phUneDose.first.title',
        action: 'scenario.phUneDose.first.action',
        why: 'scenario.phUneDose.first.why',
        hint: 'scenario.phUneDose.first.hint',
      },
      second: {
        title: 'scenario.phUneDose.second.title',
        action: 'scenario.phUneDose.second.action',
        why: 'scenario.phUneDose.second.why',
        hint: 'scenario.phUneDose.second.hint',
      },
      check: {
        title: 'scenario.phUneDose.check.title',
        action: 'scenario.phUneDose.check.action',
        why: 'scenario.phUneDose.check.why',
        hint: 'scenario.phUneDose.check.hint',
      },
    },
  },
  'vitre-tapotee': {
    title: 'scenario.vitreTapotee.title',
    conclusion: 'scenario.vitreTapotee.conclusion',
    goal: 'scenario.vitreTapotee.goal',
    steps: {
      observe: {
        title: 'scenario.vitreTapotee.observe.title',
        action: 'scenario.vitreTapotee.observe.action',
        why: 'scenario.vitreTapotee.observe.why',
        hint: 'scenario.vitreTapotee.observe.hint',
      },
      tap: {
        title: 'scenario.vitreTapotee.tap.title',
        action: 'scenario.vitreTapotee.tap.action',
        why: 'scenario.vitreTapotee.tap.why',
        hint: 'scenario.vitreTapotee.tap.hint',
      },
      calm: {
        title: 'scenario.vitreTapotee.calm.title',
        action: 'scenario.vitreTapotee.calm.action',
        why: 'scenario.vitreTapotee.calm.why',
        hint: 'scenario.vitreTapotee.calm.hint',
      },
      health: {
        title: 'scenario.vitreTapotee.health.title',
        action: 'scenario.vitreTapotee.health.action',
        why: 'scenario.vitreTapotee.health.why',
        hint: 'scenario.vitreTapotee.health.hint',
      },
    },
  },
  'colonie-crevettes': {
    title: 'scenario.colonieCrevettes.title',
    conclusion: 'scenario.colonieCrevettes.conclusion',
    goal: 'scenario.colonieCrevettes.goal',
    steps: {
      shelter: {
        title: 'scenario.colonieCrevettes.shelter.title',
        action: 'scenario.colonieCrevettes.shelter.action',
        why: 'scenario.colonieCrevettes.shelter.why',
        hint: 'scenario.colonieCrevettes.shelter.hint',
      },
      feed: {
        title: 'scenario.colonieCrevettes.feed.title',
        action: 'scenario.colonieCrevettes.feed.action',
        why: 'scenario.colonieCrevettes.feed.why',
        hint: 'scenario.colonieCrevettes.feed.hint',
      },
      hatch: {
        title: 'scenario.colonieCrevettes.hatch.title',
        action: 'scenario.colonieCrevettes.hatch.action',
        why: 'scenario.colonieCrevettes.hatch.why',
        hint: 'scenario.colonieCrevettes.hatch.hint',
      },
      count: {
        title: 'scenario.colonieCrevettes.count.title',
        action: 'scenario.colonieCrevettes.count.action',
        why: 'scenario.colonieCrevettes.count.why',
        hint: 'scenario.colonieCrevettes.count.hint',
      },
    },
  },
  'bac-bouche': {
    title: 'scenario.bacBouche.title',
    conclusion: 'scenario.bacBouche.conclusion',
    goal: 'scenario.bacBouche.goal',
    steps: {
      test: {
        title: 'scenario.bacBouche.test.title',
        action: 'scenario.bacBouche.test.action',
        why: 'scenario.bacBouche.test.why',
        hint: 'scenario.bacBouche.test.hint',
      },
      siphon: {
        title: 'scenario.bacBouche.siphon.title',
        action: 'scenario.bacBouche.siphon.action',
        why: 'scenario.bacBouche.siphon.why',
        hint: 'scenario.bacBouche.siphon.hint',
      },
      rinse: {
        title: 'scenario.bacBouche.rinse.title',
        action: 'scenario.bacBouche.rinse.action',
        why: 'scenario.bacBouche.rinse.why',
        hint: 'scenario.bacBouche.rinse.hint',
      },
      check: {
        title: 'scenario.bacBouche.check.title',
        action: 'scenario.bacBouche.check.action',
        why: 'scenario.bacBouche.check.why',
        hint: 'scenario.bacBouche.check.hint',
      },
    },
  },
  'nettoyeurs-fond': {
    title: 'scenario.nettoyeursFond.title',
    conclusion: 'scenario.nettoyeursFond.conclusion',
    goal: 'scenario.nettoyeursFond.goal',
    steps: {
      look: {
        title: 'scenario.nettoyeursFond.look.title',
        action: 'scenario.nettoyeursFond.look.action',
        why: 'scenario.nettoyeursFond.look.why',
        hint: 'scenario.nettoyeursFond.look.hint',
      },
      add: {
        title: 'scenario.nettoyeursFond.add.title',
        action: 'scenario.nettoyeursFond.add.action',
        why: 'scenario.nettoyeursFond.add.why',
        hint: 'scenario.nettoyeursFond.add.hint',
      },
      feed: {
        title: 'scenario.nettoyeursFond.feed.title',
        action: 'scenario.nettoyeursFond.feed.action',
        why: 'scenario.nettoyeursFond.feed.why',
        hint: 'scenario.nettoyeursFond.feed.hint',
      },
      check: {
        title: 'scenario.nettoyeursFond.check.title',
        action: 'scenario.nettoyeursFond.check.action',
        why: 'scenario.nettoyeursFond.check.why',
        hint: 'scenario.nettoyeursFond.check.hint',
      },
    },
  },
  'recif-anemones': {
    title: 'scenario.recifAnemones.title',
    conclusion: 'scenario.recifAnemones.conclusion',
    goal: 'scenario.recifAnemones.goal',
    steps: {
      test: {
        title: 'scenario.recifAnemones.test.title',
        action: 'scenario.recifAnemones.test.action',
        why: 'scenario.recifAnemones.test.why',
        hint: 'scenario.recifAnemones.test.hint',
      },
      water: {
        title: 'scenario.recifAnemones.water.title',
        action: 'scenario.recifAnemones.water.action',
        why: 'scenario.recifAnemones.water.why',
        hint: 'scenario.recifAnemones.water.hint',
      },
      guests: {
        title: 'scenario.recifAnemones.guests.title',
        action: 'scenario.recifAnemones.guests.action',
        why: 'scenario.recifAnemones.guests.why',
        hint: 'scenario.recifAnemones.guests.hint',
      },
      feed: {
        title: 'scenario.recifAnemones.feed.title',
        action: 'scenario.recifAnemones.feed.action',
        why: 'scenario.recifAnemones.feed.why',
        hint: 'scenario.recifAnemones.feed.hint',
      },
    },
  },
  'nuit-repos': {
    title: 'scenario.nuitRepos.title',
    conclusion: 'scenario.nuitRepos.conclusion',
    goal: 'scenario.nuitRepos.goal',
    steps: {
      test: {
        title: 'scenario.nuitRepos.test.title',
        action: 'scenario.nuitRepos.test.action',
        why: 'scenario.nuitRepos.test.why',
        hint: 'scenario.nuitRepos.test.hint',
      },
      feed: {
        title: 'scenario.nuitRepos.feed.title',
        action: 'scenario.nuitRepos.feed.action',
        why: 'scenario.nuitRepos.feed.why',
        hint: 'scenario.nuitRepos.feed.hint',
      },
      dusk: {
        title: 'scenario.nuitRepos.dusk.title',
        action: 'scenario.nuitRepos.dusk.action',
        why: 'scenario.nuitRepos.dusk.why',
        hint: 'scenario.nuitRepos.dusk.hint',
      },
      night: {
        title: 'scenario.nuitRepos.night.title',
        action: 'scenario.nuitRepos.night.action',
        why: 'scenario.nuitRepos.night.why',
        hint: 'scenario.nuitRepos.night.hint',
      },
    },
  },
  'bac-transfert': {
    title: 'scenario.bacTransfert.title',
    conclusion: 'scenario.bacTransfert.conclusion',
    goal: 'scenario.bacTransfert.goal',
    steps: {
      compare: {
        title: 'scenario.bacTransfert.compare.title',
        action: 'scenario.bacTransfert.compare.action',
        why: 'scenario.bacTransfert.compare.why',
        hint: 'scenario.bacTransfert.compare.hint',
      },
      match: {
        title: 'scenario.bacTransfert.match.title',
        action: 'scenario.bacTransfert.match.action',
        why: 'scenario.bacTransfert.match.why',
        hint: 'scenario.bacTransfert.match.hint',
      },
      transfer: {
        title: 'scenario.bacTransfert.transfer.title',
        action: 'scenario.bacTransfert.transfer.action',
        why: 'scenario.bacTransfert.transfer.why',
        hint: 'scenario.bacTransfert.transfer.hint',
      },
      watch: {
        title: 'scenario.bacTransfert.watch.title',
        action: 'scenario.bacTransfert.watch.action',
        why: 'scenario.bacTransfert.watch.why',
        hint: 'scenario.bacTransfert.watch.hint',
      },
    },
  },
  'brouteur-plante': {
    title: 'scenario.brouteurPlante.title',
    conclusion: 'scenario.brouteurPlante.conclusion',
    goal: 'scenario.brouteurPlante.goal',
    steps: {
      measure: {
        title: 'scenario.brouteurPlante.measure.title',
        action: 'scenario.brouteurPlante.measure.action',
        why: 'scenario.brouteurPlante.measure.why',
        hint: 'scenario.brouteurPlante.measure.hint',
      },
      add: {
        title: 'scenario.brouteurPlante.add.title',
        action: 'scenario.brouteurPlante.add.action',
        why: 'scenario.brouteurPlante.add.why',
        hint: 'scenario.brouteurPlante.add.hint',
      },
      wait: {
        title: 'scenario.brouteurPlante.wait.title',
        action: 'scenario.brouteurPlante.wait.action',
        why: 'scenario.brouteurPlante.wait.why',
        hint: 'scenario.brouteurPlante.wait.hint',
      },
      check: {
        title: 'scenario.brouteurPlante.check.title',
        action: 'scenario.brouteurPlante.check.action',
        why: 'scenario.brouteurPlante.check.why',
        hint: 'scenario.brouteurPlante.check.hint',
      },
    },
  },
  'filtre-robinet': {
    title: 'scenario.filtreRobinet.title',
    conclusion: 'scenario.filtreRobinet.conclusion',
    goal: 'scenario.filtreRobinet.goal',
    steps: {
      read: {
        title: 'scenario.filtreRobinet.read.title',
        action: 'scenario.filtreRobinet.read.action',
        why: 'scenario.filtreRobinet.read.why',
        hint: 'scenario.filtreRobinet.read.hint',
      },
      rinse: {
        title: 'scenario.filtreRobinet.rinse.title',
        action: 'scenario.filtreRobinet.rinse.action',
        why: 'scenario.filtreRobinet.rinse.why',
        hint: 'scenario.filtreRobinet.rinse.hint',
      },
      wait: {
        title: 'scenario.filtreRobinet.wait.title',
        action: 'scenario.filtreRobinet.wait.action',
        why: 'scenario.filtreRobinet.wait.why',
        hint: 'scenario.filtreRobinet.wait.hint',
      },
      check: {
        title: 'scenario.filtreRobinet.check.title',
        action: 'scenario.filtreRobinet.check.action',
        why: 'scenario.filtreRobinet.check.why',
        hint: 'scenario.filtreRobinet.check.hint',
      },
    },
  },
  'lampe-algues': {
    title: 'scenario.lampeAlgues.title',
    conclusion: 'scenario.lampeAlgues.conclusion',
    goal: 'scenario.lampeAlgues.goal',
    steps: {
      measure: {
        title: 'scenario.lampeAlgues.measure.title',
        action: 'scenario.lampeAlgues.measure.action',
        why: 'scenario.lampeAlgues.measure.why',
        hint: 'scenario.lampeAlgues.measure.hint',
      },
      light: {
        title: 'scenario.lampeAlgues.light.title',
        action: 'scenario.lampeAlgues.light.action',
        why: 'scenario.lampeAlgues.light.why',
        hint: 'scenario.lampeAlgues.light.hint',
      },
      scrape: {
        title: 'scenario.lampeAlgues.scrape.title',
        action: 'scenario.lampeAlgues.scrape.action',
        why: 'scenario.lampeAlgues.scrape.why',
        hint: 'scenario.lampeAlgues.scrape.hint',
      },
      wait: {
        title: 'scenario.lampeAlgues.wait.title',
        action: 'scenario.lampeAlgues.wait.action',
        why: 'scenario.lampeAlgues.wait.why',
        hint: 'scenario.lampeAlgues.wait.hint',
      },
      check: {
        title: 'scenario.lampeAlgues.check.title',
        action: 'scenario.lampeAlgues.check.action',
        why: 'scenario.lampeAlgues.check.why',
        hint: 'scenario.lampeAlgues.check.hint',
      },
    },
  },
  'distributeur-week-end': {
    title: 'scenario.distributeurWeekEnd.title',
    conclusion: 'scenario.distributeurWeekEnd.conclusion',
    goal: 'scenario.distributeurWeekEnd.goal',
    steps: {
      feeder: {
        title: 'scenario.distributeurWeekEnd.feeder.title',
        action: 'scenario.distributeurWeekEnd.feeder.action',
        why: 'scenario.distributeurWeekEnd.feeder.why',
        hint: 'scenario.distributeurWeekEnd.feeder.hint',
      },
      rations: {
        title: 'scenario.distributeurWeekEnd.rations.title',
        action: 'scenario.distributeurWeekEnd.rations.action',
        why: 'scenario.distributeurWeekEnd.rations.why',
        hint: 'scenario.distributeurWeekEnd.rations.hint',
      },
      away: {
        title: 'scenario.distributeurWeekEnd.away.title',
        action: 'scenario.distributeurWeekEnd.away.action',
        why: 'scenario.distributeurWeekEnd.away.why',
        hint: 'scenario.distributeurWeekEnd.away.hint',
      },
      check: {
        title: 'scenario.distributeurWeekEnd.check.title',
        action: 'scenario.distributeurWeekEnd.check.action',
        why: 'scenario.distributeurWeekEnd.check.why',
        hint: 'scenario.distributeurWeekEnd.check.hint',
      },
    },
  },
  'eau-dure': {
    title: 'scenario.eauDure.title',
    conclusion: 'scenario.eauDure.conclusion',
    goal: 'scenario.eauDure.goal',
    steps: {
      test: {
        title: 'scenario.eauDure.test.title',
        action: 'scenario.eauDure.test.action',
        why: 'scenario.eauDure.test.why',
        hint: 'scenario.eauDure.test.hint',
      },
      choose: {
        title: 'scenario.eauDure.choose.title',
        action: 'scenario.eauDure.choose.action',
        why: 'scenario.eauDure.choose.why',
        hint: 'scenario.eauDure.choose.hint',
      },
      wait: {
        title: 'scenario.eauDure.wait.title',
        action: 'scenario.eauDure.wait.action',
        why: 'scenario.eauDure.wait.why',
        hint: 'scenario.eauDure.wait.hint',
      },
      check: {
        title: 'scenario.eauDure.check.title',
        action: 'scenario.eauDure.check.action',
        why: 'scenario.eauDure.check.why',
        hint: 'scenario.eauDure.check.hint',
      },
    },
  },
  'plantes-boivent-nitrates': {
    title: 'scenario.plantesBoiventNitrates.title',
    conclusion: 'scenario.plantesBoiventNitrates.conclusion',
    goal: 'scenario.plantesBoiventNitrates.goal',
    steps: {
      measure: {
        title: 'scenario.plantesBoiventNitrates.measure.title',
        action: 'scenario.plantesBoiventNitrates.measure.action',
        why: 'scenario.plantesBoiventNitrates.measure.why',
        hint: 'scenario.plantesBoiventNitrates.measure.hint',
      },
      plant: {
        title: 'scenario.plantesBoiventNitrates.plant.title',
        action: 'scenario.plantesBoiventNitrates.plant.action',
        why: 'scenario.plantesBoiventNitrates.plant.why',
        hint: 'scenario.plantesBoiventNitrates.plant.hint',
      },
      wait: {
        title: 'scenario.plantesBoiventNitrates.wait.title',
        action: 'scenario.plantesBoiventNitrates.wait.action',
        why: 'scenario.plantesBoiventNitrates.wait.why',
        hint: 'scenario.plantesBoiventNitrates.wait.hint',
      },
      check: {
        title: 'scenario.plantesBoiventNitrates.check.title',
        action: 'scenario.plantesBoiventNitrates.check.action',
        why: 'scenario.plantesBoiventNitrates.check.why',
        hint: 'scenario.plantesBoiventNitrates.check.hint',
      },
    },
  },
  'banc-seul': {
    title: 'scenario.bancSeul.title',
    conclusion: 'scenario.bancSeul.conclusion',
    goal: 'scenario.bancSeul.goal',
    steps: {
      count: {
        title: 'scenario.bancSeul.count.title',
        action: 'scenario.bancSeul.count.action',
        why: 'scenario.bancSeul.count.why',
        hint: 'scenario.bancSeul.count.hint',
      },
      complete: {
        title: 'scenario.bancSeul.complete.title',
        action: 'scenario.bancSeul.complete.action',
        why: 'scenario.bancSeul.complete.why',
        hint: 'scenario.bancSeul.complete.hint',
      },
      wait: {
        title: 'scenario.bancSeul.wait.title',
        action: 'scenario.bancSeul.wait.action',
        why: 'scenario.bancSeul.wait.why',
        hint: 'scenario.bancSeul.wait.hint',
      },
      check: {
        title: 'scenario.bancSeul.check.title',
        action: 'scenario.bancSeul.check.action',
        why: 'scenario.bancSeul.check.why',
        hint: 'scenario.bancSeul.check.hint',
      },
    },
  },
  'qui-mange-qui': {
    title: 'scenario.quiMangeQui.title',
    conclusion: 'scenario.quiMangeQui.conclusion',
    goal: 'scenario.quiMangeQui.goal',
    steps: {
      observe: {
        title: 'scenario.quiMangeQui.observe.title',
        action: 'scenario.quiMangeQui.observe.action',
        why: 'scenario.quiMangeQui.observe.why',
        hint: 'scenario.quiMangeQui.observe.hint',
      },
      choose: {
        title: 'scenario.quiMangeQui.choose.title',
        action: 'scenario.quiMangeQui.choose.action',
        why: 'scenario.quiMangeQui.choose.why',
        hint: 'scenario.quiMangeQui.choose.hint',
      },
      wait: {
        title: 'scenario.quiMangeQui.wait.title',
        action: 'scenario.quiMangeQui.wait.action',
        why: 'scenario.quiMangeQui.wait.why',
        hint: 'scenario.quiMangeQui.wait.hint',
      },
      check: {
        title: 'scenario.quiMangeQui.check.title',
        action: 'scenario.quiMangeQui.check.action',
        why: 'scenario.quiMangeQui.check.why',
        hint: 'scenario.quiMangeQui.check.hint',
      },
    },
  },
  'chacun-son-regime': {
    title: 'scenario.chacunSonRegime.title',
    conclusion: 'scenario.chacunSonRegime.conclusion',
    goal: 'scenario.chacunSonRegime.goal',
    steps: {
      read: {
        title: 'scenario.chacunSonRegime.read.title',
        action: 'scenario.chacunSonRegime.read.action',
        why: 'scenario.chacunSonRegime.read.why',
        hint: 'scenario.chacunSonRegime.read.hint',
      },
      relief: {
        title: 'scenario.chacunSonRegime.relief.title',
        action: 'scenario.chacunSonRegime.relief.action',
        why: 'scenario.chacunSonRegime.relief.why',
        hint: 'scenario.chacunSonRegime.relief.hint',
      },
      keep: {
        title: 'scenario.chacunSonRegime.keep.title',
        action: 'scenario.chacunSonRegime.keep.action',
        why: 'scenario.chacunSonRegime.keep.why',
        hint: 'scenario.chacunSonRegime.keep.hint',
      },
      check: {
        title: 'scenario.chacunSonRegime.check.title',
        action: 'scenario.chacunSonRegime.check.action',
        why: 'scenario.chacunSonRegime.check.why',
        hint: 'scenario.chacunSonRegime.check.hint',
      },
    },
  },
};
