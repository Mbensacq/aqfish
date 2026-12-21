// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  scenarioFacts,
  unreachable,
  type ScenarioCompound,
  type ScenarioFacts,
} from './classroom-scenario';
import { MAX_TOTAL_FISH } from './constants';
import {
  isWaterCondition,
  waterConditionMet,
  waterUnreachable,
  type WaterCondition,
} from './scenario-water-conditions';
import { MAX_PH, MIN_PH } from './water-ph';
import { MAX_CONCENTRATIONS } from './water-units';
import { createDefaultWorld } from './world';

/** Instantané du bac tropical par défaut, modifié par `overrides`. */
function factsWith(overrides: Partial<ScenarioFacts>): ScenarioFacts {
  return { ...scenarioFacts(createDefaultWorld(1, 'tropical')), ...overrides };
}

/** Instantané où seul `compound` vaut `mgPerLiter`, les autres composés à 0. */
function compoundFacts(compound: ScenarioCompound, mgPerLiter: number): ScenarioFacts {
  return factsWith({ compounds: { ammonia: 0, nitrite: 0, nitrate: 0, [compound]: mgPerLiter } });
}

const COMPOUNDS: readonly ScenarioCompound[] = ['ammonia', 'nitrite', 'nitrate'];

describe('conditions sur l’eau : tri (#1238)', () => {
  it('reconnaît les conditions sur l’eau, et elles seules', () => {
    expect(isWaterCondition({ kind: 'ph-at-least', ph: 7 })).toBe(true);
    expect(isWaterCondition({ kind: 'filter-maturity-at-least', maturity: 0.5 })).toBe(true);
    expect(isWaterCondition({ kind: 'animals-at-least', count: 1 })).toBe(false);
    expect(isWaterCondition({ kind: 'ich-treatment-active' })).toBe(false);
  });
});

describe('waterConditionMet : seuils inclus (#1232)', () => {
  it.each(COMPOUNDS)(
    'compound-at-least sur %s : vraie au seuil exact, fausse juste dessous',
    (c) => {
      const condition: WaterCondition = { kind: 'compound-at-least', compound: c, mgPerLiter: 0.5 };
      expect(waterConditionMet(condition, compoundFacts(c, 0.5))).toBe(true);
      expect(waterConditionMet(condition, compoundFacts(c, 0.49))).toBe(false);
    },
  );

  it('compound-at-least lit le composé demandé, pas un autre', () => {
    const condition: WaterCondition = {
      kind: 'compound-at-least',
      compound: 'nitrite',
      mgPerLiter: 0.5,
    };
    expect(waterConditionMet(condition, compoundFacts('ammonia', 1))).toBe(false);
    expect(waterConditionMet(condition, compoundFacts('nitrite', 1))).toBe(true);
  });

  it('compound-at-most : vraie au seuil exact, fausse juste dessus', () => {
    const condition: WaterCondition = {
      kind: 'compound-at-most',
      compound: 'nitrate',
      mgPerLiter: 20,
    };
    expect(waterConditionMet(condition, compoundFacts('nitrate', 20))).toBe(true);
    expect(waterConditionMet(condition, compoundFacts('nitrate', 20.01))).toBe(false);
  });

  it('temperature-at-least : vraie au degré exact, fausse juste dessous', () => {
    const condition: WaterCondition = { kind: 'temperature-at-least', celsius: 24 };
    expect(waterConditionMet(condition, factsWith({ temperature: 24 }))).toBe(true);
    expect(waterConditionMet(condition, factsWith({ temperature: 23.99 }))).toBe(false);
  });

  it('temperature-at-most : vraie au degré exact, fausse juste dessus', () => {
    const condition: WaterCondition = { kind: 'temperature-at-most', celsius: 24 };
    expect(waterConditionMet(condition, factsWith({ temperature: 24 }))).toBe(true);
    expect(waterConditionMet(condition, factsWith({ temperature: 24.01 }))).toBe(false);
  });

  it('heater-at-least et filter-maturity-at-least : vraies au seuil exact', () => {
    expect(
      waterConditionMet({ kind: 'heater-at-least', celsius: 26 }, factsWith({ heater: 26 })),
    ).toBe(true);
    expect(
      waterConditionMet({ kind: 'heater-at-least', celsius: 26 }, factsWith({ heater: 25.9 })),
    ).toBe(false);
    expect(
      waterConditionMet(
        { kind: 'filter-maturity-at-least', maturity: 0.6 },
        factsWith({ filterMaturity: 0.6 }),
      ),
    ).toBe(true);
    expect(
      waterConditionMet(
        { kind: 'filter-maturity-at-least', maturity: 0.6 },
        factsWith({ filterMaturity: 0.59 }),
      ),
    ).toBe(false);
  });
});

describe('waterUnreachable : bornes des concentrations (#1232)', () => {
  it.each(COMPOUNDS)('compound-at-least sur %s : ]0, max]', (compound) => {
    const max = MAX_CONCENTRATIONS[compound];
    const atLeast = (mgPerLiter: number): WaterCondition => ({
      kind: 'compound-at-least',
      compound,
      mgPerLiter,
    });
    expect(waterUnreachable(atLeast(0))).toBe(
      `${compound} dans ]0, ${max}] mg/L attendu (reçu : 0)`,
    );
    expect(waterUnreachable(atLeast(max / 2))).toBeNull();
    expect(waterUnreachable(atLeast(max))).toBeNull();
    expect(waterUnreachable(atLeast(max * 1.01))).not.toBeNull();
    expect(waterUnreachable(atLeast(Number.NaN))).not.toBeNull();
  });

  it.each(COMPOUNDS)('compound-at-most sur %s : [0, max[', (compound) => {
    const max = MAX_CONCENTRATIONS[compound];
    const atMost = (mgPerLiter: number): WaterCondition => ({
      kind: 'compound-at-most',
      compound,
      mgPerLiter,
    });
    expect(waterUnreachable(atMost(0))).toBeNull();
    expect(waterUnreachable(atMost(max / 2))).toBeNull();
    expect(waterUnreachable(atMost(max))).toBe(
      `${compound} dans [0, ${max}[ mg/L attendu (reçu : ${max})`,
    );
    expect(waterUnreachable(atMost(-0.01))).not.toBeNull();
    expect(waterUnreachable(atMost(Number.POSITIVE_INFINITY))).not.toBeNull();
  });

  it('pH : ]MIN_PH, MAX_PH] au moins, [MIN_PH, MAX_PH[ au plus', () => {
    expect(waterUnreachable({ kind: 'ph-at-least', ph: MIN_PH })).toBe(
      `pH dans ]${MIN_PH}, ${MAX_PH}] attendu (reçu : ${MIN_PH})`,
    );
    expect(waterUnreachable({ kind: 'ph-at-least', ph: MAX_PH })).toBeNull();
    expect(waterUnreachable({ kind: 'ph-at-most', ph: MIN_PH })).toBeNull();
    expect(waterUnreachable({ kind: 'ph-at-most', ph: MAX_PH })).toBe(
      `pH dans [${MIN_PH}, ${MAX_PH}[ attendu (reçu : ${MAX_PH})`,
    );
  });
});

describe('unreachable : branches propres à chaque condition (#1232)', () => {
  it('ich-visible-at-least refuse 0, contrairement aux conditions « au plus »', () => {
    expect(unreachable({ kind: 'ich-visible-at-least', count: 0 })).not.toBeNull();
    expect(unreachable({ kind: 'ich-visible-at-least', count: 1 })).toBeNull();
    expect(unreachable({ kind: 'ich-visible-at-least', count: MAX_TOTAL_FISH })).toBeNull();
    expect(unreachable({ kind: 'ich-visible-at-least', count: MAX_TOTAL_FISH + 1 })).not.toBeNull();
    expect(unreachable({ kind: 'ich-infected-at-most', count: 0 })).toBeNull();
  });

  it('compound-at-least passe par le module de l’eau', () => {
    expect(
      unreachable({ kind: 'compound-at-least', compound: 'ammonia', mgPerLiter: 0 }),
    ).not.toBeNull();
    expect(
      unreachable({ kind: 'compound-at-most', compound: 'ammonia', mgPerLiter: 0 }),
    ).toBeNull();
  });
});
