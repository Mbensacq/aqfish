// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  CRAMPED_ADVISED_WIDTH_CM,
  CRAMPED_COUNT,
  CRAMPED_GOLDFISH_SCENARIO,
  CRAMPED_NEED_LITERS,
  CRAMPED_SPECIES,
  CRAMPED_START_LITERS,
} from './classroom-scenario-cramped-goldfish';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { feedAnimalsInPlace } from './ecosystem-step';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { setPopulationInPlace } from './population';
import {
  CAPACITY_COUNT_BOUNDS,
  capacityFacts,
  capacityRespectedWithAnimals,
} from './scenario-capacity';
import { careUnreachable } from './scenario-care-conditions';
import { validateScenario } from './scenario-validation';
import type { SpeciesId } from './species';
import type { TankDimensions } from './tank';
import { tankCapacity } from './tank-capacity-limits';
import { setTankDimensionsInPlace } from './tank-resize';
import type { MutableWorld } from './world-types';

const STEPS = CRAMPED_GOLDFISH_SCENARIO.steps.length;

/** Bac conseillé par le scénario : 150 cm de long, hauteur et profondeur du bac d'eau froide. */
const ADVISED: TankDimensions = {
  width: CRAMPED_ADVISED_WIDTH_CM / 100,
  height: 0.45,
  depth: 0.45,
};

/** Agrandissement insuffisant de l'issue : 185 L d'eau réelle, 108 %. */
const TOO_SMALL: TankDimensions = { width: 1.2, height: 0.5, depth: 0.4 };

/** Partie simulée. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(CRAMPED_GOLDFISH_SCENARIO);
  return { world, progress: startScenario(CRAMPED_GOLDFISH_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(CRAMPED_GOLDFISH_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** Repas du bouton « Nourrir » : le compteur de granulés avance (`docs/PIEGES.md`, cycle 445). */
function feed(run: Run): number {
  feedAnimalsInPlace(run.world);
  run.world.nextFoodId += 1;
  return follow(run);
}

/** Dimensions réglées comme dans « Dimensions du bac » de l'éditeur de décor. */
function resize(run: Run, dims: TankDimensions): number {
  expect(setTankDimensionsInPlace(run.world, dims)).toEqual(dims);
  return follow(run);
}

/** Effectif de `species` porté à `count` (panneau Population). */
function setCount(run: Run, species: SpeciesId, count: number): number {
  setPopulationInPlace(run.world, species, count);
  return follow(run);
}

/** Test de l'eau noté maintenant au calendrier (bouton « Fait »). */
function noteWaterTest(run: Run): number {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
  return follow(run);
}

describe('scénario « Les poissons rouges à l’étroit » (#1306)', () => {
  it('valide, proposé en dernier, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(CRAMPED_GOLDFISH_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('poissons-rouges-etroit')).toBe(CRAMPED_GOLDFISH_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-1)).toBe(CRAMPED_GOLDFISH_SCENARIO);
    expect(CRAMPED_GOLDFISH_SCENARIO.level).toBe('decouverte');
    expect(CRAMPED_GOLDFISH_SCENARIO.durationMinutes).toBe(15);
    const respected = {
      kind: 'capacity-respected-with-animals',
      species: 'rouge',
      count: 3,
    } as const;
    expect(CRAMPED_GOLDFISH_SCENARIO.steps.map((step) => [step.id, step.condition])).toEqual([
      ['read', { kind: 'fed' }],
      ['resize', respected],
      ['test', { kind: 'maintenance-done', task: 'waterTest' }],
      ['check', respected],
    ]);
    const run = startRun();
    for (const step of CRAMPED_GOLDFISH_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });

  it('part du bac d’eau froide par défaut, trois poissons rouges : 200 L pour environ 154 L, surpeuplé', () => {
    const world = scenarioStartWorld(CRAMPED_GOLDFISH_SCENARIO);
    expect(world.environment).toBe('eaufroide');
    expect(world.entities.map((animal) => animal.species)).toEqual(['rouge', 'rouge', 'rouge']);
    const readout = tankCapacity(world);
    expect(readout.status.needLiters).toBe(CRAMPED_NEED_LITERS);
    expect(CRAMPED_NEED_LITERS).toBe(200);
    expect(Math.round(readout.liters)).toBe(CRAMPED_START_LITERS);
    expect(readout.status.over).toBe(true);
    expect(Math.round(readout.status.occupation * 100)).toBe(130);
    const facts = scenarioFacts(world);
    expect(facts.capacityOccupation).toBe(readout.status.occupation);
    expect(facts.speciesCounts).toEqual({ rouge: CRAMPED_COUNT });
  });

  it('bon geste : nourrir, agrandir à 150 cm, tester l’eau, le scénario se termine', () => {
    const run = startRun();
    expect(feed(run)).toBe(1);
    expect(resize(run, ADVISED)).toBe(2);
    expect(Math.round(scenarioFacts(run.world).capacityOccupation * 100)).toBe(87);
    expect(noteWaterTest(run)).toBe(STEPS);
  });

  it('agrandissement insuffisant (1,2 × 0,5 × 0,4 m, 108 %) : la consigne reste fausse', () => {
    const run = startRun();
    feed(run);
    expect(resize(run, TOO_SMALL)).toBe(1);
    expect(Math.round(scenarioFacts(run.world).capacityOccupation * 100)).toBe(108);
    expect(resize(run, ADVISED)).toBe(2);
  });

  it('retirer des poissons rouges fait baisser l’occupation mais ne coche pas la consigne', () => {
    const run = startRun();
    feed(run);
    expect(setCount(run, CRAMPED_SPECIES, 1)).toBe(1);
    expect(scenarioFacts(run.world).capacityOccupation).toBeLessThan(1);
    expect(setCount(run, CRAMPED_SPECIES, 0)).toBe(1);
    expect(resize(run, ADVISED)).toBe(1);
    expect(setCount(run, CRAMPED_SPECIES, CRAMPED_COUNT)).toBe(2);
  });

  it('dernier relevé : retirer un poisson après le test laisse la consigne fausse', () => {
    const run = startRun();
    feed(run);
    resize(run, ADVISED);
    expect(setCount(run, CRAMPED_SPECIES, CRAMPED_COUNT - 1)).toBe(2);
    expect(noteWaterTest(run)).toBe(3);
    expect(setCount(run, CRAMPED_SPECIES, CRAMPED_COUNT)).toBe(STEPS);
  });

  it('remettre le bac trop petit après l’agrandissement laisse le dernier relevé faux', () => {
    const run = startRun();
    feed(run);
    resize(run, ADVISED);
    expect(resize(run, TOO_SMALL)).toBe(2);
    expect(noteWaterTest(run)).toBe(3);
    expect(resize(run, ADVISED)).toBe(STEPS);
  });
});

describe('condition « capacity-respected-with-animals » (#1306)', () => {
  const condition = { species: 'rouge', count: 3 } as const;

  it('vraie à 100 % tout juste, fausse au-delà ou sans assez de poissons de l’espèce', () => {
    const facts = (capacityOccupation: number, rouge?: number) => ({
      capacityOccupation,
      speciesCounts: rouge === undefined ? {} : { rouge },
    });
    expect(capacityRespectedWithAnimals(condition, facts(1, 3))).toBe(true);
    expect(capacityRespectedWithAnimals(condition, facts(0, 12))).toBe(true);
    expect(capacityRespectedWithAnimals(condition, facts(1 + 1e-9, 3))).toBe(false);
    expect(capacityRespectedWithAnimals(condition, facts(0.5, 2))).toBe(false);
    expect(capacityRespectedWithAnimals(condition, facts(0.5))).toBe(false);
  });

  it('relevé non fini : jamais vraie', () => {
    for (const occupation of [Number.NaN, Infinity, -Infinity]) {
      expect(
        capacityRespectedWithAnimals(condition, {
          capacityOccupation: occupation,
          speciesCounts: { rouge: 3 },
        }),
        String(occupation),
      ).toBe(false);
    }
    for (const rouge of [Number.NaN, Infinity]) {
      expect(
        capacityRespectedWithAnimals(condition, {
          capacityOccupation: 0.5,
          speciesCounts: { rouge },
        }),
        String(rouge),
      ).toBe(false);
    }
  });

  it('bornes : espèce du catalogue, nombre entier dans [1, MAX_TOTAL_FISH]', () => {
    const [min, max] = CAPACITY_COUNT_BOUNDS;
    const check = (species: string, count: number) =>
      careUnreachable({
        kind: 'capacity-respected-with-animals',
        species: species as SpeciesId,
        count,
      });
    expect(check('rouge', min)).toBeNull();
    expect(check('rouge', max)).toBeNull();
    for (const count of [0, -1, max + 1, 1.5, Number.NaN, Infinity]) {
      expect(check('rouge', count), String(count)).toMatch(/animaux de l’espèce gardés/);
    }
    expect(check('licorne', 3)).toMatch(/espèce du catalogue attendue/);
  });

  it('bac vide d’eau : occupation infinie, jamais vraie', () => {
    const world = scenarioStartWorld(CRAMPED_GOLDFISH_SCENARIO);
    const facts = capacityFacts({ ...world, dimensions: { width: 0.6, height: 0, depth: 0.3 } });
    expect(facts.capacityOccupation).toBeGreaterThan(1);
    expect(capacityRespectedWithAnimals(condition, facts)).toBe(false);
  });

  it('cache : même décor, mêmes dimensions, même volume ; il suit un changement de dimensions', () => {
    const world = scenarioStartWorld(CRAMPED_GOLDFISH_SCENARIO);
    const before = capacityFacts(world).capacityOccupation;
    expect(capacityFacts(world).capacityOccupation).toBe(before);
    expect(capacityFacts(structuredClone(world)).capacityOccupation).toBe(before);
    setTankDimensionsInPlace(world, ADVISED);
    expect(capacityFacts(world).capacityOccupation).toBe(tankCapacity(world).status.occupation);
    expect(capacityFacts(world).capacityOccupation).toBeLessThan(before);
    // Même tableau de décor, autres dimensions (copie superficielle) : le volume est recalculé.
    const reshaped = { ...world, dimensions: TOO_SMALL };
    expect(capacityFacts(reshaped).capacityOccupation).toBe(
      tankCapacity(reshaped).status.occupation,
    );
  });
});
