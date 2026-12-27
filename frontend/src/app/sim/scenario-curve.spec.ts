import { describe, expect, it } from 'vitest';

import {
  NITROGEN_CYCLE_SCENARIO,
  scenarioFacts,
  scenarioStartWorld,
  type ClassroomScenario,
  type ScenarioFacts,
} from './classroom-scenario';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS, HOURS_PER_DAY } from './daylight';
import {
  SCENARIO_CURVE_CAPACITY,
  SCENARIO_CURVE_START_INTERVAL_HOURS,
  curveValue,
  scenarioCurveSeries,
  startCurve,
  updateCurve,
  type ScenarioCurve,
} from './scenario-curve';

/** Secondes simulées d'une heure de jeu. */
const HOUR = DEFAULT_DAY_LENGTH_SECONDS / HOURS_PER_DAY;

/** Bac de départ du cycle de l'azote, construit une seule fois : 1 920 relevés en partent (#1323). */
const START_FACTS: ScenarioFacts = scenarioFacts(scenarioStartWorld(NITROGEN_CYCLE_SCENARIO));

/** Instantané du bac de départ du cycle de l'azote, modifié par `changes`. */
function facts(changes: Partial<ScenarioFacts> = {}): ScenarioFacts {
  return { ...START_FACTS, ...changes };
}

/** Relevé à `hours` heures de jeu du départ (temps 0) avec `ammonia` mg/L d'ammoniaque. */
function ammoniaAt(hours: number, ammonia: number): ScenarioFacts {
  const base = facts();
  return { ...base, time: hours * HOUR, compounds: { ...base.compounds, ammonia } };
}

function scenario(id: string): ClassroomScenario {
  const found = classroomScenarioById(id);
  if (!found) {
    throw new Error(`scénario ${id} introuvable`);
  }
  return found;
}

describe('grandeur tracée par le bilan (#1148)', () => {
  it('est une donnée du scénario : la mesure de sa première consigne sur l’eau', () => {
    expect(scenarioCurveSeries(scenario('cycle-azote'))).toBe('ammonia');
    expect(scenarioCurveSeries(scenario('trop-de-poissons'))).toBe('ammonia');
    expect(scenarioCurveSeries(scenario('panne-chauffage'))).toBe('temperature');
    expect(scenarioCurveSeries(scenario('plantes-nitrates'))).toBe('nitrate');
    expect(scenarioCurveSeries(scenario('ph-derive'))).toBe('ph');
    expect(scenarioCurveSeries(scenario('poisson-malade'))).toBe('temperature');
    expect(scenarioCurveSeries(scenario('filtre-encrasse'))).toBe('ammonia');
  });

  it('suit l’ammoniaque pour la maturité du filtre : c’est elle que le filtre élimine (#1172)', () => {
    expect(scenarioCurveSeries(scenario('amorce-bacteries'))).toBe('ammonia');
    const maturityOnly: ClassroomScenario = {
      ...NITROGEN_CYCLE_SCENARIO,
      steps: [
        {
          ...NITROGEN_CYCLE_SCENARIO.steps[0],
          condition: { kind: 'filter-maturity-at-least', maturity: 0.3 },
        },
      ],
    };
    expect(scenarioCurveSeries(maturityOnly)).toBe('ammonia');
  });

  it('vaut les nitrates pour un scénario sans consigne sur l’eau', () => {
    expect(scenarioCurveSeries(scenario('trop-de-lumiere'))).toBe('nitrate');
    const none: ClassroomScenario = { ...NITROGEN_CYCLE_SCENARIO, steps: [] };
    expect(scenarioCurveSeries(none)).toBe('nitrate');
  });

  it('change avec les consignes : une consigne de pH en tête trace le pH', () => {
    const ph: ClassroomScenario = {
      ...NITROGEN_CYCLE_SCENARIO,
      steps: [
        { ...NITROGEN_CYCLE_SCENARIO.steps[0]!, condition: { kind: 'ph-at-most', ph: 7 } },
        ...NITROGEN_CYCLE_SCENARIO.steps,
      ],
    };
    expect(scenarioCurveSeries(ph)).toBe('ph');
  });

  it('lit la valeur de chaque grandeur dans le relevé', () => {
    const at = facts({
      compounds: { ammonia: 0.1, nitrite: 0.02, nitrate: 12 },
      temperature: 23.5,
      ph: 6.8,
    });
    expect(curveValue('ammonia', at)).toBe(0.1);
    expect(curveValue('nitrite', at)).toBe(0.02);
    expect(curveValue('nitrate', at)).toBe(12);
    expect(curveValue('temperature', at)).toBe(23.5);
    expect(curveValue('ph', at)).toBe(6.8);
  });

  it('chaque scénario du catalogue démarre une courbe d’un point à 0 h', () => {
    for (const each of CLASSROOM_SCENARIOS) {
      const curve = startCurve(each, scenarioFacts(scenarioStartWorld(each)));
      expect(curve.series).toBe(scenarioCurveSeries(each));
      expect(curve.points).toHaveLength(1);
      expect(curve.points[0]!.hours).toBe(0);
      expect(Number.isFinite(curve.points[0]!.value)).toBe(true);
    }
  });
});

describe('relevés de la courbe (#1148)', () => {
  const start = startCurve(NITROGEN_CYCLE_SCENARIO, ammoniaAt(0, 0.01));

  it('part du relevé de départ, à l’écart d’un quart d’heure', () => {
    expect(start).toEqual({
      series: 'ammonia',
      intervalHours: SCENARIO_CURVE_START_INTERVAL_HOURS,
      points: [{ hours: 0, value: 0.01 }],
    });
  });

  it('part vide si la mesure de départ n’est pas finie, puis prend le premier relevé fini', () => {
    const empty = startCurve(NITROGEN_CYCLE_SCENARIO, ammoniaAt(0, Number.NaN));
    expect(empty.points).toEqual([]);
    const next = updateCurve(empty, ammoniaAt(0.1, 0.02), 0);
    expect(next.points).toEqual([{ hours: expect.closeTo(0.1, 9), value: 0.02 }]);
  });

  it('ajoute un point une fois l’écart atteint, en heures de jeu depuis le départ', () => {
    const next = updateCurve(start, ammoniaAt(0.25, 0.05), 0);
    expect(next.points).toEqual([
      { hours: 0, value: 0.01 },
      { hours: 0.25, value: 0.05 },
    ]);
    expect(start.points).toHaveLength(1);
  });

  it('renvoie le même objet avant l’écart, pour une valeur ou un temps non fini, ou avant le départ', () => {
    expect(updateCurve(start, ammoniaAt(0.2, 0.05), 0)).toBe(start);
    expect(updateCurve(start, ammoniaAt(1, Number.NaN), 0)).toBe(start);
    expect(updateCurve(start, ammoniaAt(1, Number.POSITIVE_INFINITY), 0)).toBe(start);
    expect(updateCurve(start, { ...ammoniaAt(1, 0.05), time: Number.NaN }, 0)).toBe(start);
    expect(updateCurve(start, ammoniaAt(1, 0.05), 2 * HOUR)).toBe(start);
  });

  it('compte les heures depuis `startedAt`', () => {
    const late = startCurve(NITROGEN_CYCLE_SCENARIO, { ...ammoniaAt(0, 0.01), time: 10 * HOUR });
    const next = updateCurve(late, ammoniaAt(12, 0.03), 10 * HOUR);
    expect(next.points[1]).toEqual({ hours: 2, value: 0.03 });
  });

  it('reste bornée sur un long scénario : éclaircie, départ et dernier relevé gardés', () => {
    let curve: ScenarioCurve = start;
    const lastHour = 24 * 20;
    for (let step = 1; step <= lastHour * 4; step++) {
      const hours = step / 4;
      curve = updateCurve(curve, ammoniaAt(hours, hours / 1000), 0);
      expect(curve.points.length).toBeLessThanOrEqual(SCENARIO_CURVE_CAPACITY);
    }
    expect(curve.points[0]).toEqual({ hours: 0, value: 0.01 });
    expect(curve.points.at(-1)!.hours).toBeGreaterThan(lastHour - curve.intervalHours);
    expect(curve.points.length).toBeGreaterThan(SCENARIO_CURVE_CAPACITY / 2);
    expect(curve.intervalHours).toBeGreaterThan(SCENARIO_CURVE_START_INTERVAL_HOURS);
    for (let rank = 1; rank < curve.points.length; rank++) {
      expect(curve.points[rank]!.hours).toBeGreaterThan(curve.points[rank - 1]!.hours);
    }
  });

  it('pleine, double l’écart et garde le point qui vient d’arriver', () => {
    let curve: ScenarioCurve = start;
    for (let step = 1; step < SCENARIO_CURVE_CAPACITY; step++) {
      curve = updateCurve(curve, ammoniaAt(step / 4, step), 0);
    }
    expect(curve.points).toHaveLength(SCENARIO_CURVE_CAPACITY);
    const thinned = updateCurve(curve, ammoniaAt(SCENARIO_CURVE_CAPACITY / 4, 999), 0);
    expect(thinned.points).toHaveLength(SCENARIO_CURVE_CAPACITY / 2 + 1);
    expect(thinned.intervalHours).toBe(SCENARIO_CURVE_START_INTERVAL_HOURS * 2);
    expect(thinned.points.at(-1)).toEqual({ hours: SCENARIO_CURVE_CAPACITY / 4, value: 999 });
  });
});
