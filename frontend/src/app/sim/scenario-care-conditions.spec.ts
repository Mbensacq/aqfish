// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { scenarioFacts, type ScenarioFacts, type ScenarioProgress } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { careConditionMet, isCareCondition, type CareCondition } from './scenario-care-conditions';
import { createDefaultWorld } from './world';

/** Avancement lu par les conditions de soin. */
type CareProgress = Pick<
  ScenarioProgress,
  'startedAt' | 'foodAtStart' | 'quarantineSince' | 'phDoses' | 'tapPeak'
>;

/** Situation évaluée : avancement et relevé modifiés par rapport à ceux par défaut. */
interface Situation {
  readonly progress?: Partial<CareProgress>;
  readonly facts?: Partial<ScenarioFacts>;
}

/** Cas d'un genre de condition : situations qui la remplissent, et d'autres qui ne la remplissent pas. */
interface CareCase {
  readonly condition: CareCondition;
  readonly met: readonly Situation[];
  readonly unmet: readonly Situation[];
}

const BASE_FACTS = scenarioFacts(createDefaultWorld(1, 'tropical'));
const BASE_PROGRESS: CareProgress = { startedAt: 0, foodAtStart: 0 };
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

function evaluate(condition: CareCondition, situation: Situation): boolean {
  return careConditionMet(
    condition,
    { ...BASE_PROGRESS, ...situation.progress },
    { ...BASE_FACTS, ...situation.facts },
  );
}

/** Cas « au plus `count` » sur le fait compté `fact` : vraie au seuil exact, fausse juste dessus. */
function atMostCase(
  condition: Extract<CareCondition, { readonly count: number }>,
  fact: keyof ScenarioFacts,
): CareCase {
  return {
    condition,
    met: [{ facts: { [fact]: condition.count } }, { facts: { [fact]: 0 } }],
    unmet: [{ facts: { [fact]: condition.count + 1 } }, { facts: { [fact]: Number.NaN } }],
  };
}

/** Cas « au moins `count » sur le fait compté `fact` : vraie au seuil exact, fausse juste dessous. */
function atLeastCase(
  condition: Extract<CareCondition, { readonly count: number }>,
  fact: keyof ScenarioFacts,
): CareCase {
  return {
    condition,
    met: [{ facts: { [fact]: condition.count } }, { facts: { [fact]: condition.count + 5 } }],
    unmet: [{ facts: { [fact]: condition.count - 1 } }, { facts: { [fact]: Number.NaN } }],
  };
}

/** Cas d'une condition sans paramètre, lue sur le fait vrai ou faux `fact`. */
function flagCase(condition: CareCondition, fact: keyof ScenarioFacts): CareCase {
  return { condition, met: [{ facts: { [fact]: true } }], unmet: [{ facts: { [fact]: false } }] };
}

/**
 * Un cas par genre de condition de soin (#1271) : un genre ajouté à `CareCondition` sans son cas
 * ici ne compile pas.
 */
const CASES: Readonly<Record<CareCondition['kind'], CareCase>> = {
  'ich-treatment-active': flagCase({ kind: 'ich-treatment-active' }, 'ichTreatment'),
  'bacteria-starter-active': flagCase({ kind: 'bacteria-starter-active' }, 'bacteriaStarter'),
  'feeder-installed-and-filled': flagCase({ kind: 'feeder-installed-and-filled' }, 'feederFilled'),
  'quarantine-treatment-active': flagCase(
    { kind: 'quarantine-treatment-active' },
    'quarantineTreatment',
  ),
  'animal-in-quarantine': {
    condition: { kind: 'animal-in-quarantine', species: 'neon' },
    met: [{ facts: { quarantined: ['neon'] } }, { facts: { quarantined: ['guppy', 'neon'] } }],
    unmet: [{ facts: { quarantined: [] } }, { facts: { quarantined: ['guppy'] } }],
  },
  'quarantine-days-at-least': {
    condition: { kind: 'quarantine-days-at-least', species: 'neon', days: 2 },
    met: [{ progress: { quarantineSince: 0 }, facts: { time: 2 * DAY, quarantined: ['neon'] } }],
    unmet: [
      { progress: { quarantineSince: 0 }, facts: { time: 2 * DAY - 1, quarantined: ['neon'] } },
      { progress: { quarantineSince: 0 }, facts: { time: 2 * DAY, quarantined: [] } },
      { facts: { time: 2 * DAY, quarantined: ['neon'] } },
    ],
  },
  'leftover-food-at-most': atMostCase({ kind: 'leftover-food-at-most', count: 2 }, 'leftoverFood'),
  'ration-at-most': {
    condition: { kind: 'ration-at-most', pellets: 3 },
    met: [{ facts: { time: 0, foodDropped: 3 } }, { facts: { time: DAY, foodDropped: 6 } }],
    unmet: [
      { facts: { time: 0, foodDropped: 0 } },
      { facts: { time: 0, foodDropped: 4 } },
      { progress: { foodAtStart: 5 }, facts: { time: 0, foodDropped: 5 } },
    ],
  },
  'ration-kept-days': {
    condition: { kind: 'ration-kept-days', pellets: 2, days: 3 },
    met: [{ facts: { time: 3 * DAY, foodDropped: 8 } }],
    unmet: [
      { facts: { time: 3 * DAY - 1, foodDropped: 2 } },
      { facts: { time: 3 * DAY, foodDropped: 9 } },
      { facts: { time: 3 * DAY, foodDropped: 0 } },
    ],
  },
  'current-at-least': {
    condition: { kind: 'current-at-least', level: 'doux' },
    met: [{ facts: { current: 'doux' } }, { facts: { current: 'fort' } }],
    unmet: [{ facts: { current: 'coupe' } }],
  },
  'fin-rot-visible-at-most': atMostCase(
    { kind: 'fin-rot-visible-at-most', count: 1 },
    'finRotVisible',
  ),
  'velvet-visible-at-most': atMostCase(
    { kind: 'velvet-visible-at-most', count: 0 },
    'velvetVisible',
  ),
  'fungus-visible-at-most': atMostCase(
    { kind: 'fungus-visible-at-most', count: 2 },
    'fungusVisible',
  ),
  'dropsy-visible-at-most': atMostCase(
    { kind: 'dropsy-visible-at-most', count: 1 },
    'dropsyVisible',
  ),
  'exuviae-at-least': atLeastCase({ kind: 'exuviae-at-least', count: 2 }, 'exuviae'),
  'bubble-nest-at-least': {
    condition: { kind: 'bubble-nest-at-least', phase: 'construction' },
    met: [{ facts: { bubbleNest: 'construction' } }, { facts: { bubbleNest: 'acheve' } }],
    unmet: [{ facts: { bubbleNest: 'absent' } }],
  },
  'chlorine-at-most': {
    condition: { kind: 'chlorine-at-most', mgPerLiter: 0.5 },
    met: [{ facts: { chlorine: 0.5 } }, { facts: { chlorine: 0 } }],
    unmet: [{ facts: { chlorine: 0.51 } }, { facts: { chlorine: Number.NaN } }],
  },
  'fry-alive-at-least': atLeastCase({ kind: 'fry-alive-at-least', count: 3 }, 'fryAlive'),
  'tannins-at-least': {
    condition: { kind: 'tannins-at-least', strength: 0.4 },
    met: [{ facts: { tannins: 0.4 } }, { facts: { tannins: 1 } }],
    unmet: [{ facts: { tannins: 0.39 } }, { facts: { tannins: Number.NaN } }],
  },
  'carbon-absent': {
    condition: { kind: 'carbon-absent' },
    met: [{ facts: { carbon: false } }],
    unmet: [{ facts: { carbon: true } }],
  },
  'ph-regulator-doses-at-most': {
    condition: { kind: 'ph-regulator-doses-at-most', doses: 2 },
    met: [{ progress: { phDoses: 1 } }, { progress: { phDoses: 2 } }],
    unmet: [{}, { progress: { phDoses: 0 } }, { progress: { phDoses: 3 } }],
  },
  'glass-tap-stress-at-most': {
    condition: { kind: 'glass-tap-stress-at-most', count: 2 },
    met: [{ progress: { tapPeak: 1 } }, { progress: { tapPeak: 2 } }],
    unmet: [{}, { progress: { tapPeak: 0 } }, { progress: { tapPeak: 3 } }],
  },
  'shrimp-count-at-least': atLeastCase({ kind: 'shrimp-count-at-least', count: 4 }, 'shrimp'),
  'sludge-at-most': atMostCase({ kind: 'sludge-at-most', count: 3 }, 'sludge'),
  'scavengers-at-least': atLeastCase({ kind: 'scavengers-at-least', count: 2 }, 'scavengers'),
  'anemone-guests-at-least': atLeastCase(
    { kind: 'anemone-guests-at-least', count: 2 },
    'anemoneGuests',
  ),
  'night-rest-observed': {
    condition: { kind: 'night-rest-observed', rest: 1, health: 0.8 },
    met: [
      { facts: { nightRest: 1, diurnalHealth: 0.8 } },
      { facts: { nightRest: 1, diurnalHealth: 1 } },
    ],
    unmet: [
      { facts: { nightRest: 0.99, diurnalHealth: 1 } },
      { facts: { nightRest: 1, diurnalHealth: 0.79 } },
      { facts: { nightRest: Number.NaN, diurnalHealth: 1 } },
    ],
  },
  'transfer-acclimated': {
    condition: { kind: 'transfer-acclimated', species: 'platy', temperature: 1, ph: 0.2 },
    met: [
      { facts: { speciesHere: ['platy'], transferGaps: [{ temperature: 1, ph: 0.2 }] } },
      {
        facts: {
          speciesHere: ['neon', 'platy'],
          transferGaps: [
            { temperature: 3, ph: 0 },
            { temperature: 0, ph: 0.1 },
          ],
        },
      },
    ],
    unmet: [
      { facts: { speciesHere: ['platy'], transferGaps: [] } },
      { facts: { speciesHere: ['neon'], transferGaps: [{ temperature: 0, ph: 0 }] } },
      { facts: { speciesHere: ['platy'], transferGaps: [{ temperature: 1.01, ph: 0 }] } },
      { facts: { speciesHere: ['platy'], transferGaps: [{ temperature: 0, ph: 0.21 }] } },
      {
        facts: {
          speciesHere: ['platy'],
          transferGaps: [
            { temperature: 3, ph: 0 },
            { temperature: 0, ph: 0.5 },
          ],
        },
      },
      { facts: { speciesHere: ['platy'], transferGaps: [{ temperature: Number.NaN, ph: 0 }] } },
      { facts: { speciesHere: ['platy'], transferGaps: [{ temperature: 0, ph: Infinity }] } },
    ],
  },
  'grazer-balance': {
    condition: { kind: 'grazer-balance', grazers: 1, coverage: 0.15, growth: 5 },
    met: [
      { facts: { grazers: 1, algaeCoverage: 0.15, fragileGrowth: 5 } },
      { facts: { grazers: 3, algaeCoverage: 0, fragileGrowth: 13 } },
    ],
    unmet: [
      { facts: { grazers: 0, algaeCoverage: 0, fragileGrowth: 13 } },
      { facts: { grazers: 1, algaeCoverage: 0.16, fragileGrowth: 13 } },
      { facts: { grazers: 1, algaeCoverage: 0, fragileGrowth: 4.9 } },
      { facts: { grazers: 1, algaeCoverage: 0, fragileGrowth: -1 } },
      { facts: { grazers: 1, algaeCoverage: Number.NaN, fragileGrowth: 13 } },
      { facts: { grazers: 1, algaeCoverage: 0, fragileGrowth: Number.NaN } },
      { facts: { grazers: 1, algaeCoverage: -Infinity, fragileGrowth: Infinity } },
    ],
  },
  'sponge-clean-bacteria-kept': {
    condition: { kind: 'sponge-clean-bacteria-kept', dirt: 0.1, maturity: 0.9 },
    met: [
      { facts: { spongeDirt: 0.1, filterMaturity: 0.9 } },
      { facts: { spongeDirt: 0, filterMaturity: 1 } },
    ],
    unmet: [
      { facts: { spongeDirt: 0.11, filterMaturity: 1 } },
      { facts: { spongeDirt: 0, filterMaturity: 0.89 } },
      { facts: { spongeDirt: 0, filterMaturity: 0.5 } },
      { facts: { spongeDirt: 0.8, filterMaturity: 1 } },
      { facts: { spongeDirt: Number.NaN, filterMaturity: 1 } },
      { facts: { spongeDirt: 0, filterMaturity: Number.NaN } },
      { facts: { spongeDirt: -Infinity, filterMaturity: Infinity } },
    ],
  },
  'feeder-rations-at-most': {
    condition: { kind: 'feeder-rations-at-most', rations: 2, stock: 6 },
    met: [
      { facts: { feederRations: 1, feederStock: 6 } },
      { facts: { feederRations: 2, feederStock: 14 } },
    ],
    unmet: [
      { facts: { feederRations: 0, feederStock: 0 } },
      { facts: { feederRations: 0, feederStock: 14 } },
      { facts: { feederRations: 3, feederStock: 14 } },
      { facts: { feederRations: 4, feederStock: 14 } },
      { facts: { feederRations: 2, feederStock: 5 } },
      { facts: { feederRations: 1, feederStock: 0 } },
      { facts: { feederRations: Number.NaN, feederStock: 14 } },
      { facts: { feederRations: 1, feederStock: Number.NaN } },
      { facts: { feederRations: -Infinity, feederStock: Infinity } },
    ],
  },
  'school-complete': {
    condition: { kind: 'school-complete', count: 1 },
    met: [
      { facts: { schoolsComplete: 1, schoolsShort: 0 } },
      { facts: { schoolsComplete: 3, schoolsShort: 0 } },
    ],
    unmet: [
      { facts: { schoolsComplete: 0, schoolsShort: 0 } },
      { facts: { schoolsComplete: 0, schoolsShort: 1 } },
      { facts: { schoolsComplete: 2, schoolsShort: 1 } },
      { facts: { schoolsComplete: Number.NaN, schoolsShort: 0 } },
      { facts: { schoolsComplete: Infinity, schoolsShort: 0 } },
      { facts: { schoolsComplete: 1, schoolsShort: Number.NaN } },
    ],
  },
  'neighbours-compatible': {
    condition: { kind: 'neighbours-compatible', count: 3 },
    met: [
      { facts: { speciesPresent: 3, incompatiblePairs: 0 } },
      { facts: { speciesPresent: 5, incompatiblePairs: 0 } },
    ],
    unmet: [
      { facts: { speciesPresent: 2, incompatiblePairs: 0 } },
      { facts: { speciesPresent: 0, incompatiblePairs: 0 } },
      { facts: { speciesPresent: 3, incompatiblePairs: 1 } },
      { facts: { speciesPresent: 4, incompatiblePairs: 1 } },
      { facts: { speciesPresent: Number.NaN, incompatiblePairs: 0 } },
      { facts: { speciesPresent: Infinity, incompatiblePairs: 0 } },
      { facts: { speciesPresent: 3, incompatiblePairs: Number.NaN } },
    ],
  },
  'deficiency-at-most': {
    condition: { kind: 'deficiency-at-most', deficiency: 0.3 },
    met: [
      { facts: { herbivores: 6, worstDeficiency: 0.3 } },
      { facts: { herbivores: 1, worstDeficiency: 0 } },
    ],
    unmet: [
      { facts: { herbivores: 6, worstDeficiency: 0.31 } },
      { facts: { herbivores: 0, worstDeficiency: 0 } },
      { facts: { herbivores: 6, worstDeficiency: Number.NaN } },
      { facts: { herbivores: 6, worstDeficiency: Infinity } },
      { facts: { herbivores: Number.NaN, worstDeficiency: 0 } },
      { facts: { herbivores: Infinity, worstDeficiency: 0 } },
    ],
  },
  'capacity-respected-with-animals': {
    condition: { kind: 'capacity-respected-with-animals', species: 'rouge', count: 3 },
    met: [
      { facts: { capacityOccupation: 1, speciesCounts: { rouge: 3 } } },
      { facts: { capacityOccupation: 0.4, speciesCounts: { rouge: 5, neon: 2 } } },
    ],
    unmet: [
      { facts: { capacityOccupation: 1.0001, speciesCounts: { rouge: 3 } } },
      { facts: { capacityOccupation: 0.5, speciesCounts: { rouge: 2 } } },
      { facts: { capacityOccupation: 0.5, speciesCounts: { neon: 3 } } },
      { facts: { capacityOccupation: 0.5, speciesCounts: {} } },
      { facts: { capacityOccupation: Number.NaN, speciesCounts: { rouge: 3 } } },
      { facts: { capacityOccupation: Infinity, speciesCounts: { rouge: 3 } } },
      { facts: { capacityOccupation: 0.5, speciesCounts: { rouge: Number.NaN } } },
    ],
  },
  'hardness-compatible-species': {
    condition: { kind: 'hardness-compatible-species', count: 3 },
    met: [
      { facts: { hardnessFit: 3, hardnessMisfit: 0 } },
      { facts: { hardnessFit: 12, hardnessMisfit: 0 } },
    ],
    unmet: [
      { facts: { hardnessFit: 0, hardnessMisfit: 0 } },
      { facts: { hardnessFit: 2, hardnessMisfit: 0 } },
      { facts: { hardnessFit: 3, hardnessMisfit: 1 } },
      { facts: { hardnessFit: 12, hardnessMisfit: 3 } },
      { facts: { hardnessFit: Number.NaN, hardnessMisfit: 0 } },
      { facts: { hardnessFit: Infinity, hardnessMisfit: 0 } },
      { facts: { hardnessFit: 3, hardnessMisfit: Number.NaN } },
    ],
  },
  'nitrate-algae-at-most': {
    condition: { kind: 'nitrate-algae-at-most', nitrate: 20, coverage: 0.2 },
    met: [
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: 20 }, algaeCoverage: 0.2 } },
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: 0 }, algaeCoverage: 0 } },
    ],
    unmet: [
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: 20.1 }, algaeCoverage: 0 } },
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: 0 }, algaeCoverage: 0.21 } },
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: 24 }, algaeCoverage: 0.4 } },
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: Number.NaN }, algaeCoverage: 0 } },
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: -Infinity }, algaeCoverage: 0 } },
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: 10 }, algaeCoverage: Number.NaN } },
      { facts: { compounds: { ...BASE_FACTS.compounds, nitrate: 10 }, algaeCoverage: -Infinity } },
    ],
  },
  'lighting-balance': {
    condition: { kind: 'lighting-balance', min: 8, max: 10, coverage: 0.15, growth: 5 },
    met: [
      { facts: { lighting: 8, algaeCoverage: 0.15, fragileGrowth: 5 } },
      { facts: { lighting: 10, algaeCoverage: 0, fragileGrowth: 13 } },
    ],
    unmet: [
      { facts: { lighting: 7, algaeCoverage: 0, fragileGrowth: 13 } },
      { facts: { lighting: 11, algaeCoverage: 0, fragileGrowth: 13 } },
      { facts: { lighting: 9, algaeCoverage: 0.16, fragileGrowth: 13 } },
      { facts: { lighting: 9, algaeCoverage: 0, fragileGrowth: 4.9 } },
      { facts: { lighting: 9, algaeCoverage: 0, fragileGrowth: -1 } },
      { facts: { lighting: Number.NaN, algaeCoverage: 0, fragileGrowth: 13 } },
      { facts: { lighting: 9, algaeCoverage: Number.NaN, fragileGrowth: 13 } },
      { facts: { lighting: 9, algaeCoverage: -Infinity, fragileGrowth: Infinity } },
    ],
  },
};

describe('careConditionMet : chaque genre de condition de soin (#1271)', () => {
  const entries = Object.entries(CASES);

  it.each(entries)('%s est une condition de soin', (_kind, { condition }) => {
    expect(isCareCondition(condition)).toBe(true);
  });

  it.each(entries)('%s : vraie dans les situations qui la remplissent', (_kind, careCase) => {
    for (const situation of careCase.met) {
      expect(evaluate(careCase.condition, situation)).toBe(true);
    }
  });

  it.each(entries)('%s : fausse dans les autres situations', (_kind, careCase) => {
    for (const situation of careCase.unmet) {
      expect(evaluate(careCase.condition, situation)).toBe(false);
    }
  });

  it('le relevé par défaut du bac tropical ne remplit aucune condition au moins', () => {
    for (const kind of ['exuviae-at-least', 'fry-alive-at-least'] as const) {
      expect(evaluate({ kind, count: 1 }, {})).toBe(false);
    }
  });
});
