// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioProgress,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import {
  CLASSROOM_SCENARIOS,
  COLD_WATER,
  HEATER_FAILURE,
  HEATER_FAILURE_SCENARIO,
  HEATER_REPAIRED,
  NIGHT_TEMPERATURE,
  OVERSTOCK_AMMONIA,
  OVERSTOCK_MAX_ANIMALS,
  OVERSTOCK_SCENARIO,
  PLANTS_NITRATE_SCENARIO,
  PLANTS_START_NITRATE,
  PLANTS_TARGET_NITRATE,
  PH_DRIFT_IDEAL,
  PH_DRIFT_SCENARIO,
  PH_DRIFT_START,
  PH_DRIFT_TOLERATED,
  PLANTS_TO_ADD,
  WARM_AGAIN,
} from './classroom-scenarios';
import { addDecorItem, setDecorInPlace, type DecorChoiceId } from './decor-edit';
import { isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { NORMAL_CARE, runScenario } from './testing/ecosystem-scenario';
import { setHeaterInPlace, type MutableWaterState } from './water';
import {
  advanceInPlace,
  changeWorldWaterInPlace,
  cloneWorld,
  doseWorldPhRegulatorInPlace,
} from './world';
import { phBands, phZone } from './water-ph';
import type { MutableWorld, World } from './world-types';

/** Pas de simulation par seconde (`SIM_DT` = 1/60 s). */
const STEPS_PER_SECOND = 60;

function stepOf(scenario: ClassroomScenario, id: string): ScenarioCondition {
  const step = scenario.steps.find((candidate) => candidate.id === id);
  if (!step) {
    throw new Error(`consigne inconnue : ${id}`);
  }
  return step.condition;
}

/** Vrai si toutes les consignes de `scenario` sont fausses sur son bac de départ. */
function allFalseAtStart(scenario: ClassroomScenario): boolean {
  const facts = scenarioFacts(scenarioStartWorld(scenario));
  const progress = startScenario(scenario, facts);
  return scenario.steps.every((step) => !conditionMet(step.condition, progress, facts));
}

/** Plus forte ammoniaque sur `days` jours de jeu, nourri une fois par jour, en mg/L. */
function ammoniaPeak(world: World, days: number): number {
  let current = world;
  let peak = 0;
  for (let day = 0; day < days; day++) {
    current = runScenario({
      world: current,
      care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
      days: 1,
    }).world;
    peak = Math.max(peak, current.water.ammonia);
  }
  return peak;
}

/** Monde complet (maladies comprises) avancé de `seconds` secondes simulées, en place. */
function advanceSeconds(world: MutableWorld, seconds: number): void {
  advanceInPlace(world, seconds * STEPS_PER_SECOND);
}

describe('scénarios proposés (#1118)', () => {
  it('quarante-six scénarios, dans l’ordre, tous valides', () => {
    expect(CLASSROOM_SCENARIOS.map((scenario) => scenario.id)).toEqual([
      'cycle-azote',
      'trop-de-poissons',
      'panne-chauffage',
      'plantes-nitrates',
      'ph-derive',
      'poisson-malade',
      'trop-de-lumiere',
      'filtre-encrasse',
      'amorce-bacteries',
      'partir-en-vacances',
      'nouvel-arrivant',
      'trop-a-manger',
      'roche-calcaire',
      'hiver-bassin',
      'courant-riviere',
      'oeufs-triton',
      'canicule-bassin',
      'nageoires-effilochees',
      'velours-dore',
      'coton-blanc',
      'mue-des-crevettes',
      'nid-de-bulles',
      'eau-du-robinet',
      'hydropisie',
      'alevins',
      'quarantaine',
      'catappa',
      'charbon-medicament',
      'ph-une-dose',
      'vitre-tapotee',
      'colonie-crevettes',
      'bac-bouche',
      'nettoyeurs-fond',
      'recif-anemones',
      'nuit-repos',
      'bac-transfert',
      'brouteur-plante',
      'filtre-robinet',
      'lampe-algues',
      'distributeur-week-end',
      'eau-dure',
      'plantes-boivent-nitrates',
      'banc-seul',
      'qui-mange-qui',
      'chacun-son-regime',
      'poissons-rouges-etroit',
    ]);
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(validateScenario(scenario), scenario.id).toEqual({ ok: true });
    }
  });

  it('de 4 à 6 consignes chacun', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(scenario.steps.length, scenario.id).toBeGreaterThanOrEqual(4);
      expect(scenario.steps.length, scenario.id).toBeLessThanOrEqual(6);
    }
  });
});

describe('scénario « Trop de poissons » (#1118)', () => {
  const start = scenarioStartWorld(OVERSTOCK_SCENARIO);
  const progress = startScenario(OVERSTOCK_SCENARIO, scenarioFacts(start));

  /** Bac de départ ramené à `count` animaux au plus (guppys retirés d'abord). */
  function reduced(count: number): MutableWorld {
    const world = cloneWorld(start);
    world.entities = world.entities.slice(world.entities.length - count);
    return world;
  }

  it('bac de départ : tropical, 50 animaux, filtre mûr, sans ammoniaque', () => {
    expect(start.environment).toBe('tropical');
    expect(start.entities.length).toBe(50);
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.water.ammonia).toBe(0);
  });

  it('chaque consigne est fausse au départ', () => {
    expect(allFalseAtStart(OVERSTOCK_SCENARIO)).toBe(true);
  });

  it('« nourrir » : vraie après un granulé déposé', () => {
    const fed = cloneWorld(start);
    fed.nextFoodId = start.nextFoodId + 1;
    expect(conditionMet(stepOf(OVERSTOCK_SCENARIO, 'feed'), progress, scenarioFacts(fed))).toBe(
      true,
    );
  });

  it('« ammoniaque » : vraie en trois jours avec 50 animaux, jamais en six avec 24', () => {
    expect(ammoniaPeak(start, 3)).toBeGreaterThanOrEqual(OVERSTOCK_AMMONIA);
    expect(ammoniaPeak(reduced(OVERSTOCK_MAX_ANIMALS), 6)).toBeLessThan(OVERSTOCK_AMMONIA);
  }, 60_000);

  it('« retirer des animaux » : fausse à 25, vraie à 24 et en dessous', () => {
    const condition = stepOf(OVERSTOCK_SCENARIO, 'remove');
    expect(conditionMet(condition, progress, scenarioFacts(reduced(25)))).toBe(false);
    expect(conditionMet(condition, progress, scenarioFacts(reduced(24)))).toBe(true);
    expect(conditionMet(condition, progress, scenarioFacts(reduced(0)))).toBe(true);
  });

  it('« mesurer » et « changer l’eau » : vraies une fois notées au journal', () => {
    for (const [id, task] of [
      ['test-water', 'waterTest'],
      ['change-water', 'waterChange'],
    ] as const) {
      const world = cloneWorld(start);
      world.maintenance = maintenanceDone(initialMaintenance(0), task, 10);
      expect(conditionMet(stepOf(OVERSTOCK_SCENARIO, id), progress, scenarioFacts(world))).toBe(
        true,
      );
    }
  });

  it('parcours complet : nourrir, observer, mesurer, retirer, changer l’eau', () => {
    let current: ScenarioProgress = progress;
    let world: MutableWorld = cloneWorld(start);
    world.nextFoodId += 1;
    current = advanceScenario(OVERSTOCK_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(1);
    world = cloneWorld(
      runScenario({
        world,
        care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
        days: 3,
      }).world,
    );
    current = advanceScenario(OVERSTOCK_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(2);
    world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
    world.entities = world.entities.slice(0, OVERSTOCK_MAX_ANIMALS);
    current = advanceScenario(OVERSTOCK_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(4);
    world.maintenance = maintenanceDone(world.maintenance, 'waterChange', world.time);
    current = advanceScenario(OVERSTOCK_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(OVERSTOCK_SCENARIO.steps.length);
  }, 60_000);
});

describe('scénario « La panne de chauffage » (#1118)', () => {
  const start = scenarioStartWorld(HEATER_FAILURE_SCENARIO);
  const progress = startScenario(HEATER_FAILURE_SCENARIO, scenarioFacts(start));

  it('bac de départ : tropical déjà refroidi, chauffage en panne, poissons sains', () => {
    const facts = scenarioFacts(start);
    expect(start.environment).toBe('tropical');
    expect(start.entities.length).toBe(12);
    expect(facts.temperature).toBe(NIGHT_TEMPERATURE);
    expect(facts.heater).toBe(HEATER_FAILURE);
    expect(facts.ichVisible).toBe(0);
  });

  it('chaque consigne est fausse au départ', () => {
    expect(allFalseAtStart(HEATER_FAILURE_SCENARIO)).toBe(true);
  });

  it('l’eau refroidit, puis des points blancs apparaissent ; le chauffage réparé, elle remonte', () => {
    const world = cloneWorld(start);
    let current = progress;
    let coldAt: number | null = null;
    let spotsAt: number | null = null;
    for (let seconds = 50; seconds <= 1800 && spotsAt === null; seconds += 50) {
      advanceSeconds(world, 50);
      const facts = scenarioFacts(world);
      if (coldAt === null && facts.temperature <= COLD_WATER) {
        coldAt = seconds;
      }
      if (facts.ichVisible >= 1) {
        spotsAt = seconds;
      }
    }
    expect(coldAt).not.toBeNull();
    expect(spotsAt).not.toBeNull();
    current = advanceScenario(HEATER_FAILURE_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(1);

    world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
    current = advanceScenario(HEATER_FAILURE_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(3);

    setHeaterInPlace(world.water as MutableWaterState, HEATER_REPAIRED);
    current = advanceScenario(HEATER_FAILURE_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(4);
    expect(world.water.temperature).toBeLessThan(WARM_AGAIN);

    const warmed = runScenario({ world, care: {}, days: 2 }).world;
    current = advanceScenario(HEATER_FAILURE_SCENARIO, current, scenarioFacts(warmed));
    expect(current.done).toBe(HEATER_FAILURE_SCENARIO.steps.length);
  }, 60_000);

  it('chauffage remis trop bas : la consigne n’est pas faite', () => {
    const world = cloneWorld(start);
    setHeaterInPlace(world.water as MutableWaterState, HEATER_REPAIRED - 0.1);
    const facts = scenarioFacts(world);
    expect(conditionMet(stepOf(HEATER_FAILURE_SCENARIO, 'heater'), progress, facts)).toBe(false);
  });

  it('sans chauffage réglé, la température visée est celle du milieu', () => {
    const world = cloneWorld(start);
    delete (world.water as { heater?: number }).heater;
    expect(scenarioFacts(world).heater).toBe(HEATER_REPAIRED);
  });
});

describe('scénario « Les plantes et les nitrates » (#1131)', () => {
  const start = scenarioStartWorld(PLANTS_NITRATE_SCENARIO);
  const progress = startScenario(PLANTS_NITRATE_SCENARIO, scenarioFacts(start));
  /** Jours de jeu au plus pour atteindre le seuil (35 min à la vitesse ×4 ; six suffisent). */
  const MAX_DAYS = 7;

  /** Copie de `world` où l'on a posé, à l'éditeur, six radeaux de salvinia et quatre grandes plantes. */
  function planted(world: World): MutableWorld {
    const copy = cloneWorld(world);
    const choices: readonly (readonly [DecorChoiceId, number, number])[] = [
      ...[-0.4, -0.24, -0.08, 0.08, 0.24, 0.4].map(
        (x, i) => ['floating', x, i % 2 === 0 ? 0.05 : -0.05] as const,
      ),
      ...[-0.36, -0.12, 0.12, 0.36].map((x) => ['tall', x, -0.17] as const),
    ];
    let decor = copy.decor;
    for (const [choice, x, z] of choices) {
      const next = addDecorItem(decor, choice, { x, z }, copy.seed, copy.environment);
      if (next === null) {
        throw new Error(`pose refusée : ${choice} en (${x}, ${z})`);
      }
      decor = next;
    }
    setDecorInPlace(copy, decor);
    return copy;
  }

  /** Nitrates relevés à la fin de chaque jour de jeu, nourri une fois par jour. */
  function nitrateByDay(world: World, days: number): number[] {
    const values: number[] = [];
    let current = world;
    for (let day = 0; day < days; day++) {
      current = runScenario({
        world: current,
        care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
        days: 1,
      }).world;
      values.push(current.water.nitrate);
    }
    return values;
  }

  it('bac de départ : tropical mûr, six néons, sans plante, rochers et bois gardés, nitrates élevés', () => {
    const facts = scenarioFacts(start);
    expect(start.environment).toBe('tropical');
    expect(start.entities.length).toBe(6);
    expect(isFilterCycling(start.water)).toBe(false);
    expect(facts.plants).toBe(0);
    expect(start.decor.length).toBeGreaterThan(0);
    expect(start.obstacles.length).toBeGreaterThanOrEqual(start.decor.length);
    expect(facts.compounds.nitrate).toBe(PLANTS_START_NITRATE);
  });

  it('chaque consigne est fausse au départ', () => {
    expect(allFalseAtStart(PLANTS_NITRATE_SCENARIO)).toBe(true);
  });

  it('dix plantes posées : « planter » vraie, à neuf non', () => {
    const condition = stepOf(PLANTS_NITRATE_SCENARIO, 'plant');
    const world = planted(start);
    expect(scenarioFacts(world).plants).toBe(PLANTS_TO_ADD);
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(true);
    const fewer = cloneWorld(world);
    setDecorInPlace(fewer, world.decor.slice(0, -1));
    expect(conditionMet(condition, progress, scenarioFacts(fewer))).toBe(false);
  });

  it(`plantées, les nitrates passent sous le seuil en ${MAX_DAYS} jours au plus ; sans plante, ils montent`, () => {
    const withPlants = nitrateByDay(planted(start), MAX_DAYS);
    const day = withPlants.findIndex((nitrate) => nitrate <= PLANTS_TARGET_NITRATE);
    expect(day).toBeGreaterThanOrEqual(0);
    const without = nitrateByDay(start, MAX_DAYS);
    expect(Math.min(...without)).toBeGreaterThan(PLANTS_TARGET_NITRATE);
    expect(without[MAX_DAYS - 1]).toBeGreaterThan(PLANTS_START_NITRATE);
    // Déterministe : même bac, mêmes relevés.
    expect(nitrateByDay(planted(start), MAX_DAYS)).toEqual(withPlants);
  }, 60_000);

  it('parcours complet : mesurer, planter, nourrir, attendre la baisse des nitrates', () => {
    let world: MutableWorld = cloneWorld(start);
    world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
    let current = advanceScenario(PLANTS_NITRATE_SCENARIO, progress, scenarioFacts(world));
    expect(current.done).toBe(1);
    world = planted(world);
    world.nextFoodId += 1;
    current = advanceScenario(PLANTS_NITRATE_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(3);
    for (let day = 0; day < MAX_DAYS && current.done < 4; day++) {
      world = cloneWorld(
        runScenario({
          world,
          care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
          days: 1,
        }).world,
      );
      current = advanceScenario(PLANTS_NITRATE_SCENARIO, current, scenarioFacts(world));
    }
    expect(current.done).toBe(PLANTS_NITRATE_SCENARIO.steps.length);
  }, 60_000);
});

describe('scénario « Le pH qui dérive » (#1132)', () => {
  const start = scenarioStartWorld(PH_DRIFT_SCENARIO);
  const progress = startScenario(PH_DRIFT_SCENARIO, scenarioFacts(start));

  /** Copie de `world` après `count` changements d'eau notés au journal. */
  function changed(world: World, count: number): MutableWorld {
    const copy = cloneWorld(world);
    for (let i = 0; i < count; i++) {
      changeWorldWaterInPlace(copy);
      copy.maintenance = maintenanceDone(
        copy.maintenance ?? initialMaintenance(0),
        'waterChange',
        copy.time,
      );
    }
    return copy;
  }

  /** `world` après `days` jours de jeu à gros pas, nourri une fois par jour. */
  function days(world: World, count: number): MutableWorld {
    return cloneWorld(
      runScenario({
        world,
        care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
        days: count,
      }).world,
    );
  }

  it('bac de départ : tropical mûr, huit guppys, pH sous leur plage tolérée', () => {
    const facts = scenarioFacts(start);
    expect(start.environment).toBe('tropical');
    expect(start.entities.length).toBe(8);
    expect(start.entities.every((animal) => animal.species === 'guppy')).toBe(true);
    expect(isFilterCycling(start.water)).toBe(false);
    expect(facts.ph).toBe(PH_DRIFT_START);
    expect(PH_DRIFT_START).toBeLessThan(PH_DRIFT_TOLERATED);
    expect(PH_DRIFT_TOLERATED).toBeLessThan(PH_DRIFT_IDEAL);
    expect(phZone(facts.ph, phBands(['guppy']))).toBe('hors-plage');
  });

  it('chaque consigne est fausse au départ', () => {
    expect(allFalseAtStart(PH_DRIFT_SCENARIO)).toBe(true);
  });

  it('sans correction, le pH ne remonte pas seul en sept jours de jeu', () => {
    const later = days(start, 7);
    expect(later.water.ph).toBeLessThanOrEqual(PH_DRIFT_START);
    expect(later.entities.length).toBeGreaterThan(0);
  });

  it('un changement d’eau ramène dans la plage tolérée (orange), trois ne suffisent pas pour l’idéal, quatre oui', () => {
    const tolerated = stepOf(PH_DRIFT_SCENARIO, 'tolerated');
    const ideal = stepOf(PH_DRIFT_SCENARIO, 'ideal');
    const once = scenarioFacts(changed(start, 1));
    expect(once.ph).toBeCloseTo(6.58, 10);
    expect(conditionMet(tolerated, progress, once)).toBe(true);
    expect(phZone(once.ph, phBands(['guppy']))).toBe('tolere');
    expect(conditionMet(ideal, progress, scenarioFacts(changed(start, 3)))).toBe(false);
    const four = scenarioFacts(changed(start, 4));
    expect(conditionMet(ideal, progress, four)).toBe(true);
    expect(phZone(four.ph, phBands(['guppy']))).toBe('ideal');
  });

  it('parcours complet à gros pas : mesurer, changer l’eau, attendre, changer, une dose de pH +', () => {
    let world: MutableWorld = cloneWorld(start);
    world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
    let current = advanceScenario(PH_DRIFT_SCENARIO, progress, scenarioFacts(world));
    expect(current.done).toBe(1);
    world = changed(days(world, 1), 1);
    current = advanceScenario(PH_DRIFT_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(3);
    world = changed(days(world, 1), 1);
    expect(doseWorldPhRegulatorInPlace(world, 1).ok).toBe(true);
    expect(doseWorldPhRegulatorInPlace(world, 1).ok).toBe(false);
    current = advanceScenario(PH_DRIFT_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(PH_DRIFT_SCENARIO.steps.length);
    expect(world.water.ph).toBeLessThan(PH_DRIFT_IDEAL + 0.05);
    // Déterministe : même parcours, même pH.
    const again = changed(days(changed(days(start, 1), 1), 1), 1);
    doseWorldPhRegulatorInPlace(again, 1);
    expect(again.water.ph).toBe(world.water.ph);
  }, 60_000);
});
