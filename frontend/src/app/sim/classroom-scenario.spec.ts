// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  NITROGEN_CYCLE_SCENARIO,
  NITROGEN_FISH,
  scenarioFacts,
  scenarioStartWorld,
  scenarioView,
  startScenario,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioFacts,
  type ScenarioProgress,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_DECOR_ITEMS, setDecorInPlace } from './decor-edit';
import { isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { FRESH_PH, MAX_PH, MIN_PH } from './water-ph';
import { MAX_CONCENTRATIONS } from './water-units';
import {
  MAX_HEATER_TEMPERATURE,
  MAX_WATER_TEMPERATURE,
  MIN_HEATER_TEMPERATURE,
  MIN_WATER_TEMPERATURE,
} from './water';
import { applySpeciesCountsInPlace } from './species-counts';
import { NORMAL_CARE, runScenario } from './testing/ecosystem-scenario';
import { cloneWorld, createDefaultWorld } from './world';
import type { MutableWorld, World } from './world-types';

/** Jours de jeu au plus pour voir monter un composé (pics vers les jours 6 et 17). */
const MAX_DAYS = 30;

function stepOf(id: string): ScenarioCondition {
  const step = NITROGEN_CYCLE_SCENARIO.steps.find((candidate) => candidate.id === id);
  if (!step) {
    throw new Error(`consigne inconnue : ${id}`);
  }
  return step.condition;
}

/** Bac de départ peuplé de trois guppys. */
function withFish(): MutableWorld {
  const world = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
  applySpeciesCountsInPlace(world, [{ species: 'guppy', count: NITROGEN_FISH }]);
  return world;
}

/**
 * Fait tourner `world` jour après jour, nourri une fois par jour de jeu, jusqu'à ce que
 * `condition` soit vraie : renvoie le premier jour où elle l'est, `null` après `MAX_DAYS`.
 */
function dayWhenMet(
  world: World,
  condition: ScenarioCondition,
  progress: ScenarioProgress,
): number | null {
  let current = world;
  for (let day = 1; day <= MAX_DAYS; day++) {
    current = runScenario({
      world: current,
      care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
      days: 1,
    }).world;
    if (conditionMet(condition, progress, scenarioFacts(current))) {
      return day;
    }
  }
  return null;
}

describe('scénario « Le cycle de l’azote » (#1117)', () => {
  const start = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
  const progress = startScenario(NITROGEN_CYCLE_SCENARIO, scenarioFacts(start));

  it('bac de départ : tropical, sans animal, filtre neuf, sans ammoniaque ni nitrites', () => {
    expect(start.environment).toBe('tropical');
    expect(start.entities).toEqual([]);
    expect(isFilterCycling(start.water)).toBe(true);
    expect(start.water.ammonia).toBe(0);
    expect(start.water.nitrite).toBe(0);
  });

  it('bac de départ : même graine, même bac ; le bac par défaut n’est pas touché', () => {
    const reference = createDefaultWorld(1, 'tropical');
    const before = JSON.stringify(reference);
    expect(JSON.stringify(scenarioStartWorld(NITROGEN_CYCLE_SCENARIO))).toBe(JSON.stringify(start));
    expect(JSON.stringify(reference)).toBe(before);
  });

  it('chaque condition est fausse au départ', () => {
    for (const step of NITROGEN_CYCLE_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, scenarioFacts(start)), step.id).toBe(false);
    }
  });

  it('« ajouter trois poissons » : vraie après trois guppys, fausse à deux', () => {
    const two = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
    applySpeciesCountsInPlace(two, [{ species: 'guppy', count: NITROGEN_FISH - 1 }]);
    expect(conditionMet(stepOf('add-fish'), progress, scenarioFacts(two))).toBe(false);
    expect(conditionMet(stepOf('add-fish'), progress, scenarioFacts(withFish()))).toBe(true);
  });

  it('« nourrir » : vraie après un granulé déposé, fausse sans animal', () => {
    const fed = withFish();
    fed.nextFoodId = start.nextFoodId + 1;
    const empty = cloneWorld(start);
    empty.nextFoodId = start.nextFoodId + 1;
    expect(conditionMet(stepOf('feed'), progress, scenarioFacts(fed))).toBe(true);
    expect(conditionMet(stepOf('feed'), progress, scenarioFacts(empty))).toBe(false);
  });

  it('« ammoniaque » puis « nitrites » : vraies en nourrissant trois guppys, l’ammoniaque d’abord', () => {
    const ammoniaDay = dayWhenMet(withFish(), stepOf('ammonia'), progress);
    const nitriteDay = dayWhenMet(withFish(), stepOf('nitrite'), progress);
    expect(ammoniaDay).not.toBeNull();
    expect(nitriteDay).not.toBeNull();
    expect(ammoniaDay!).toBeLessThan(nitriteDay!);
  }, 30_000);

  it('« mesurer » et « changer l’eau » : vraies une fois notées au journal après le départ', () => {
    for (const [id, task] of [
      ['test-water', 'waterTest'],
      ['change-water', 'waterChange'],
    ] as const) {
      const world = withFish();
      world.maintenance = maintenanceDone(initialMaintenance(0), task, 10);
      expect(conditionMet(stepOf(id), progress, scenarioFacts(world)), id).toBe(true);
      expect(
        conditionMet(stepOf(id), { ...progress, startedAt: 11 }, scenarioFacts(world)),
        id,
      ).toBe(false);
    }
  });

  it('les consignes se valident dans l’ordre : des nitrites sans poissons ne cochent rien', () => {
    const facts: ScenarioFacts = {
      ...scenarioFacts(start),
      compounds: { ammonia: 1, nitrite: 1, nitrate: 0 },
    };
    expect(advanceScenario(NITROGEN_CYCLE_SCENARIO, progress, facts)).toBe(progress);
  });

  it('tout rempli d’un coup : toutes les consignes cochées, puis le texte de fin', () => {
    const facts: ScenarioFacts = {
      time: 100,
      animals: 3,
      foodDropped: start.nextFoodId + 2,
      compounds: { ammonia: 1, nitrite: 1, nitrate: 0 },
      log: [
        { task: 'waterTest', time: 50 },
        { task: 'waterChange', time: 60 },
      ],
      temperature: 24,
      heater: 24,
      ichVisible: 0,
      plants: 0,
      ph: 7,
      kh: 6,
      ichInfected: 0,
      ichTreatment: false,
      lighting: 8,
      algaeVisible: 0,
      algaeCoverage: 0,
      spongeDirt: 0,
      filterMaturity: 0.05,
      bacteriaStarter: false,
      feederFilled: false,
      quarantined: [],
      quarantineTreatment: false,
      leftoverFood: 0,
      current: 'coupe',
      eggs: 0,
      finRotVisible: 0,
      velvetVisible: 0,
      fungusVisible: 0,
      exuviae: 0,
      bubbleNest: 'absent',
      chlorine: 0,
      dropsyVisible: 0,
      fryAlive: 0,
      tannins: 0,
      carbon: false,
      phRegulatorWait: 0,
      glassTaps: [],
      shrimp: 0,
      sludge: 0,
      scavengers: 0,
      anemoneGuests: 0,
      nightRest: 0,
      diurnalHealth: 0,
      speciesHere: [],
      transferGaps: [],
      grazers: 0,
      fragileGrowth: -1,
      feederRations: 0,
      feederStock: 0,
      hardnessFit: 0,
      hardnessMisfit: 0,
      schoolsComplete: 0,
      schoolsShort: 0,
      speciesPresent: 0,
      incompatiblePairs: 0,
      predatorPairs: 0,
      herbivores: 0,
      worstDeficiency: 0,
      capacityOccupation: 0.5,
      speciesCounts: {},
    };
    const next = advanceScenario(NITROGEN_CYCLE_SCENARIO, progress, facts);
    const view = scenarioView(NITROGEN_CYCLE_SCENARIO, next);
    expect(next.done).toBe(NITROGEN_CYCLE_SCENARIO.steps.length);
    expect(view.current).toBeNull();
    expect(advanceScenario(NITROGEN_CYCLE_SCENARIO, next, facts)).toBe(next);
  });

  it('une consigne faite le reste, même si sa condition redevient fausse', () => {
    const withAnimals: ScenarioFacts = { ...scenarioFacts(start), time: 5, animals: 3 };
    const one = advanceScenario(NITROGEN_CYCLE_SCENARIO, progress, withAnimals);
    expect(one.done).toBe(1);
    expect(advanceScenario(NITROGEN_CYCLE_SCENARIO, one, { ...withAnimals, animals: 0 })).toBe(one);
    expect(scenarioView(NITROGEN_CYCLE_SCENARIO, one).current?.id).toBe('feed');
  });

  it('bac revenu en arrière : le scénario repart de zéro ; instantané non fini : rien ne change', () => {
    const later = { ...progress, startedAt: 100, done: 2 };
    const back = advanceScenario(NITROGEN_CYCLE_SCENARIO, later, {
      ...scenarioFacts(start),
      time: 50,
    });
    expect(back.done).toBe(0);
    expect(back.startedAt).toBe(50);
    expect(
      advanceScenario(NITROGEN_CYCLE_SCENARIO, later, {
        ...scenarioFacts(start),
        time: Number.NaN,
      }),
    ).toBe(later);
  });

  it('instantané non fini (#1224) : un nombre d’animaux ou de granulés non fini ne change rien, même bac revenu en arrière', () => {
    const later = { ...progress, startedAt: 100, done: 2 };
    const back: ScenarioFacts = { ...scenarioFacts(start), time: 50 };
    expect(advanceScenario(NITROGEN_CYCLE_SCENARIO, later, { ...back, animals: Number.NaN })).toBe(
      later,
    );
    expect(
      advanceScenario(NITROGEN_CYCLE_SCENARIO, later, {
        ...back,
        foodDropped: Number.POSITIVE_INFINITY,
      }),
    ).toBe(later);
  });

  it('granulés revenus en arrière, temps qui avance (#1224) : le scénario repart de zéro', () => {
    const later = { ...progress, startedAt: 100, foodAtStart: 10, done: 2 };
    const back = advanceScenario(NITROGEN_CYCLE_SCENARIO, later, {
      ...scenarioFacts(start),
      time: 150,
      foodDropped: 9,
    });
    expect(back).toEqual({
      scenario: NITROGEN_CYCLE_SCENARIO.id,
      startedAt: 150,
      foodAtStart: 9,
      done: 0,
    });
  });
});

describe('validation d’un scénario (#1117)', () => {
  function variant(condition: ScenarioCondition): ClassroomScenario {
    return {
      ...NITROGEN_CYCLE_SCENARIO,
      steps: [
        ...NITROGEN_CYCLE_SCENARIO.steps,
        { ...NITROGEN_CYCLE_SCENARIO.steps[0], id: 'x', condition },
      ],
    };
  }

  it('chaque scénario proposé est valide, et retrouvé par son identifiant', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(validateScenario(scenario)).toEqual({ ok: true });
      expect(classroomScenarioById(scenario.id)).toBe(scenario);
    }
    expect(classroomScenarioById('inconnu')).toBeUndefined();
  });

  it('refuse une consigne impossible : nitrites au-delà du plafond de la simulation', () => {
    const result = validateScenario(
      variant({
        kind: 'compound-at-least',
        compound: 'nitrite',
        mgPerLiter: MAX_CONCENTRATIONS.nitrite + 1,
      }),
    );
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain('impossible à atteindre');
  });

  it('refuse un seuil nul, négatif, non fini ou hors bornes, et un effectif hors bornes', () => {
    for (const condition of [
      { kind: 'compound-at-least', compound: 'ammonia', mgPerLiter: 0 },
      { kind: 'compound-at-least', compound: 'ammonia', mgPerLiter: -1 },
      { kind: 'compound-at-least', compound: 'ammonia', mgPerLiter: Number.NaN },
      { kind: 'animals-at-least', count: 0 },
      { kind: 'animals-at-least', count: 1000 },
      { kind: 'animals-at-least', count: 2.5 },
      { kind: 'animals-at-most', count: -1 },
      { kind: 'animals-at-most', count: 1000 },
      { kind: 'ich-visible-at-least', count: 0 },
      { kind: 'temperature-at-most', celsius: -5 },
      { kind: 'temperature-at-least', celsius: 50 },
      { kind: 'temperature-at-least', celsius: Number.NaN },
      { kind: 'heater-at-least', celsius: 10 },
      { kind: 'heater-at-least', celsius: 40 },
      { kind: 'plants-at-least', count: 0 },
      { kind: 'plants-at-least', count: MAX_DECOR_ITEMS + 1 },
      { kind: 'plants-at-least', count: 1.5 },
      { kind: 'compound-at-most', compound: 'nitrate', mgPerLiter: -1 },
      { kind: 'compound-at-most', compound: 'nitrate', mgPerLiter: Number.NaN },
      { kind: 'compound-at-most', compound: 'nitrate', mgPerLiter: MAX_CONCENTRATIONS.nitrate },
    ] as const) {
      expect(validateScenario(variant(condition)).ok, JSON.stringify(condition)).toBe(false);
    }
  });

  it('refuse une consigne déjà vraie au départ, une liste vide et des identifiants en double', () => {
    const always = validateScenario({
      ...NITROGEN_CYCLE_SCENARIO,
      start: { ...NITROGEN_CYCLE_SCENARIO.start, population: [{ species: 'guppy', count: 3 }] },
    });
    const empty = validateScenario({ ...NITROGEN_CYCLE_SCENARIO, steps: [] });
    const twice = validateScenario({
      ...NITROGEN_CYCLE_SCENARIO,
      steps: [NITROGEN_CYCLE_SCENARIO.steps[0], NITROGEN_CYCLE_SCENARIO.steps[0]],
    });
    expect(always).toEqual({
      ok: false,
      error: 'cycle-azote, add-fish : déjà vraie sur le bac de départ',
    });
    expect(empty.ok).toBe(false);
    expect(twice.ok).toBe(false);
  });

  it('bac de départ : refuse une température ou une consigne hors bornes, accepte les bornes (#1128)', () => {
    function startWith(start: {
      heater?: number;
      temperature?: number;
      nitrate?: number;
    }): ClassroomScenario {
      return { ...NITROGEN_CYCLE_SCENARIO, start: { ...NITROGEN_CYCLE_SCENARIO.start, ...start } };
    }
    for (const start of [
      { temperature: MIN_WATER_TEMPERATURE - 0.1 },
      { temperature: MAX_WATER_TEMPERATURE + 0.1 },
      { temperature: Number.NaN },
      { heater: MIN_HEATER_TEMPERATURE - 0.1 },
      { heater: MAX_HEATER_TEMPERATURE + 0.1 },
      { heater: Number.POSITIVE_INFINITY },
      { heater: 24, temperature: MAX_WATER_TEMPERATURE + 1 },
      { nitrate: -0.1 },
      { nitrate: MAX_CONCENTRATIONS.nitrate + 0.1 },
      { nitrate: Number.NaN },
    ]) {
      const result = validateScenario(startWith(start));
      expect(result.ok, JSON.stringify(start)).toBe(false);
      expect(!result.ok && result.error, JSON.stringify(start)).toContain('bac de départ invalide');
    }
    for (const start of [
      { temperature: MIN_WATER_TEMPERATURE },
      { temperature: MAX_WATER_TEMPERATURE },
      { heater: MIN_HEATER_TEMPERATURE },
      { heater: MAX_HEATER_TEMPERATURE },
      { nitrate: 0 },
      { nitrate: MAX_CONCENTRATIONS.nitrate },
    ]) {
      expect(validateScenario(startWith(start)), JSON.stringify(start)).toEqual({ ok: true });
    }
  });

  it('points blancs visibles : comptés sans changer le bac', () => {
    const world = withFish();
    expect(scenarioFacts(world).ichVisible).toBe(0);
    const before = JSON.stringify(world);
    scenarioFacts(world);
    expect(JSON.stringify(world)).toBe(before);
  });
});

describe('conditions « plantes » et « composé au plus » (#1131)', () => {
  const start = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
  const progress = startScenario(NITROGEN_CYCLE_SCENARIO, scenarioFacts(start));
  const plants = start.decor.filter((item) => item.kind === 'plant');

  /** Bac de départ réduit aux `count` premières plantes de son décor, rochers et bois gardés. */
  function withPlants(count: number): MutableWorld {
    const world = cloneWorld(start);
    setDecorInPlace(world, [
      ...start.decor.filter((item) => item.kind !== 'plant'),
      ...plants.slice(0, count),
    ]);
    return world;
  }

  it('plantes : comptées dans le décor, sans changer le bac ; bac sans plante à zéro', () => {
    expect(plants.length).toBeGreaterThan(2);
    expect(scenarioFacts(start).plants).toBe(plants.length);
    expect(scenarioFacts(withPlants(0)).plants).toBe(0);
    const before = JSON.stringify(start);
    scenarioFacts(start);
    expect(JSON.stringify(start)).toBe(before);
  });

  it('« au moins n plantes » : fausse sans plante et à n − 1, vraie à n et au-delà', () => {
    const condition: ScenarioCondition = { kind: 'plants-at-least', count: 2 };
    expect(conditionMet(condition, progress, scenarioFacts(withPlants(0)))).toBe(false);
    expect(conditionMet(condition, progress, scenarioFacts(withPlants(1)))).toBe(false);
    expect(conditionMet(condition, progress, scenarioFacts(withPlants(2)))).toBe(true);
    expect(conditionMet(condition, progress, scenarioFacts(withPlants(3)))).toBe(true);
  });

  it('« composé au plus » : vraie au seuil et en dessous, fausse au-dessus', () => {
    const condition: ScenarioCondition = {
      kind: 'compound-at-most',
      compound: 'nitrate',
      mgPerLiter: 25,
    };
    const facts = (nitrate: number): ScenarioFacts => ({
      ...scenarioFacts(start),
      compounds: { ammonia: 0, nitrite: 0, nitrate },
    });
    expect(conditionMet(condition, progress, facts(25.01))).toBe(false);
    expect(conditionMet(condition, progress, facts(25))).toBe(true);
    expect(conditionMet(condition, progress, facts(0))).toBe(true);
  });

  it('seuils aux bornes acceptés : une plante, le plafond du décor, des nitrates nuls', () => {
    for (const condition of [
      { kind: 'plants-at-least', count: 1 },
      { kind: 'plants-at-least', count: MAX_DECOR_ITEMS },
    ] as const) {
      const scenario: ClassroomScenario = {
        ...NITROGEN_CYCLE_SCENARIO,
        start: { ...NITROGEN_CYCLE_SCENARIO.start, withoutPlants: true },
        steps: [{ ...NITROGEN_CYCLE_SCENARIO.steps[0], condition }],
      };
      expect(validateScenario(scenario), JSON.stringify(condition)).toEqual({ ok: true });
    }
    const atMost: ClassroomScenario = {
      ...NITROGEN_CYCLE_SCENARIO,
      start: { ...NITROGEN_CYCLE_SCENARIO.start, nitrate: 10 },
      steps: [
        {
          ...NITROGEN_CYCLE_SCENARIO.steps[0],
          condition: { kind: 'compound-at-most', compound: 'nitrate', mgPerLiter: 0 },
        },
      ],
    };
    expect(validateScenario(atMost)).toEqual({ ok: true });
  });

  it('« au moins une plante » refusée sur un bac de départ qui en a déjà', () => {
    const scenario: ClassroomScenario = {
      ...NITROGEN_CYCLE_SCENARIO,
      steps: [
        {
          ...NITROGEN_CYCLE_SCENARIO.steps[0],
          condition: { kind: 'plants-at-least', count: 1 },
        },
      ],
    };
    expect(validateScenario(scenario)).toEqual({
      ok: false,
      error: 'cycle-azote, add-fish : déjà vraie sur le bac de départ',
    });
  });
});

describe('conditions « pH au moins / au plus » (#1132)', () => {
  const start = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
  const progress = startScenario(NITROGEN_CYCLE_SCENARIO, scenarioFacts(start));
  const facts = (ph: number): ScenarioFacts => ({ ...scenarioFacts(start), ph });

  /** `NITROGEN_CYCLE_SCENARIO` réduit à une consigne `condition`, bac de départ à pH `ph`. */
  function single(condition: ScenarioCondition, ph?: number): ClassroomScenario {
    return {
      ...NITROGEN_CYCLE_SCENARIO,
      start: { ...NITROGEN_CYCLE_SCENARIO.start, ph },
      steps: [{ ...NITROGEN_CYCLE_SCENARIO.steps[0], condition }],
    };
  }

  it('pH relevé tel quel, sans changer le bac ; départ sans pH : celui de l’eau neuve', () => {
    expect(scenarioFacts(start).ph).toBe(FRESH_PH.tropical);
    const before = JSON.stringify(start);
    scenarioFacts(start);
    expect(JSON.stringify(start)).toBe(before);
    expect(scenarioFacts(scenarioStartWorld(single({ kind: 'fed' }, 5.5))).ph).toBe(5.5);
  });

  it('« pH au moins » : vraie au seuil et au-dessus, fausse juste en dessous', () => {
    const condition: ScenarioCondition = { kind: 'ph-at-least', ph: 6.8 };
    expect(conditionMet(condition, progress, facts(6.79))).toBe(false);
    expect(conditionMet(condition, progress, facts(6.8))).toBe(true);
    expect(conditionMet(condition, progress, facts(MAX_PH))).toBe(true);
    expect(conditionMet(condition, progress, facts(Number.NaN))).toBe(false);
  });

  it('« pH au plus » : vraie au seuil et en dessous, fausse juste au-dessus', () => {
    const condition: ScenarioCondition = { kind: 'ph-at-most', ph: 6.5 };
    expect(conditionMet(condition, progress, facts(6.51))).toBe(false);
    expect(conditionMet(condition, progress, facts(6.5))).toBe(true);
    expect(conditionMet(condition, progress, facts(MIN_PH))).toBe(true);
    expect(conditionMet(condition, progress, facts(Number.NaN))).toBe(false);
  });

  it('seuils aux bornes : le maximum pour « au moins », le minimum pour « au plus »', () => {
    expect(validateScenario(single({ kind: 'ph-at-least', ph: MAX_PH }))).toEqual({ ok: true });
    expect(validateScenario(single({ kind: 'ph-at-most', ph: MIN_PH }))).toEqual({ ok: true });
    expect(validateScenario(single({ kind: 'ph-at-least', ph: 6.5 }, 6.4))).toEqual({ ok: true });
  });

  it('refuse un seuil toujours vrai, hors bornes ou non fini', () => {
    const cases: readonly [ScenarioCondition, string][] = [
      [
        { kind: 'ph-at-least', ph: MIN_PH },
        `pH dans ]${MIN_PH}, ${MAX_PH}] attendu (reçu : ${MIN_PH})`,
      ],
      [{ kind: 'ph-at-least', ph: 10 }, `pH dans ]${MIN_PH}, ${MAX_PH}] attendu (reçu : 10)`],
      [
        { kind: 'ph-at-most', ph: MAX_PH },
        `pH dans [${MIN_PH}, ${MAX_PH}[ attendu (reçu : ${MAX_PH})`,
      ],
      [{ kind: 'ph-at-most', ph: 3 }, `pH dans [${MIN_PH}, ${MAX_PH}[ attendu (reçu : 3)`],
      [
        { kind: 'ph-at-most', ph: Number.NaN },
        `pH dans [${MIN_PH}, ${MAX_PH}[ attendu (reçu : NaN)`,
      ],
    ];
    for (const [condition, reason] of cases) {
      const result = validateScenario(single(condition));
      expect(result.ok, JSON.stringify(condition)).toBe(false);
      expect(result.ok ? '' : result.error).toContain(reason);
    }
  });

  it('refuse une consigne de pH déjà vraie au départ', () => {
    expect(validateScenario(single({ kind: 'ph-at-least', ph: 7 }))).toEqual({
      ok: false,
      error: 'cycle-azote, add-fish : déjà vraie sur le bac de départ',
    });
    expect(validateScenario(single({ kind: 'ph-at-most', ph: 7 }))).toEqual({
      ok: false,
      error: 'cycle-azote, add-fish : déjà vraie sur le bac de départ',
    });
  });

  it('bac de départ : refuse un pH hors bornes ou non fini, accepte les bornes', () => {
    const fed: ScenarioCondition = { kind: 'fed' };
    expect(validateScenario(single(fed, MIN_PH))).toEqual({ ok: true });
    expect(validateScenario(single(fed, MAX_PH))).toEqual({ ok: true });
    for (const ph of [MIN_PH - 0.1, MAX_PH + 0.1, Number.NaN]) {
      const result = validateScenario(single(fed, ph));
      expect(result.ok, String(ph)).toBe(false);
      expect(result.ok ? '' : result.error).toContain(`pH dans [${MIN_PH}, ${MAX_PH}] attendu`);
    }
  });
});
