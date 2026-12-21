// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  NITROGEN_CYCLE_SCENARIO,
  scenarioFacts,
  scenarioStartWorld,
  scenarioView,
  startScenario,
  type ScenarioFacts,
} from './classroom-scenario';
import { NEWCOMER_OBSERVATION_DAYS, NEWCOMER_SCENARIO } from './classroom-scenario-newcomer';
import { OVERFEEDING_SCENARIO, OVERFEEDING_START_AMMONIA } from './classroom-scenario-overfeeding';
import { ROCK_SCENARIO } from './classroom-scenario-rock';
import { VACATION_DAYS, VACATION_SCENARIO } from './classroom-scenario-vacation';
import { CLASSROOM_SCENARIOS } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { startCurve } from './scenario-curve';
import { scenarioReport, startPeaks, updatePeaks, type ScenarioPeaks } from './scenario-report';

/** Instantané du bac de départ du cycle de l'azote, modifié par `changes`. */
function facts(changes: Partial<ScenarioFacts> = {}): ScenarioFacts {
  return { ...scenarioFacts(scenarioStartWorld(NITROGEN_CYCLE_SCENARIO)), ...changes };
}

function compounds(ammonia: number, nitrite: number, nitrate: number): ScenarioFacts['compounds'] {
  return { ammonia, nitrite, nitrate };
}

describe('pics mesurés pendant un scénario (#1134)', () => {
  it('partent du relevé de départ', () => {
    const peaks = startPeaks(
      facts({ compounds: compounds(0.1, 0.02, 5), temperature: 24, ph: 7.1 }),
    );
    expect(peaks).toEqual({
      compounds: { ammonia: 0.1, nitrite: 0.02, nitrate: 5 },
      temperature: { min: 24, max: 24 },
      ph: { min: 7.1, max: 7.1 },
    });
  });

  it('gardent le plus fort de chaque composé et les extrêmes de température et de pH', () => {
    let peaks = startPeaks(facts({ compounds: compounds(0, 0, 0), temperature: 24, ph: 7 }));
    peaks = updatePeaks(
      peaks,
      facts({ compounds: compounds(0.12, 0, 1), temperature: 20, ph: 6.4 }),
    );
    peaks = updatePeaks(
      peaks,
      facts({ compounds: compounds(0.03, 0.025, 2), temperature: 26, ph: 6.8 }),
    );
    peaks = updatePeaks(peaks, facts({ compounds: compounds(0, 0, 1.5), temperature: 25, ph: 7 }));
    expect(peaks).toEqual({
      compounds: { ammonia: 0.12, nitrite: 0.025, nitrate: 2 },
      temperature: { min: 20, max: 26 },
      ph: { min: 6.4, max: 7 },
    });
  });

  it('renvoient le même objet quand le relevé ne change aucun extrême', () => {
    const peaks = startPeaks(facts({ compounds: compounds(0.2, 0.1, 10), temperature: 24, ph: 7 }));
    const same = updatePeaks(
      peaks,
      facts({ compounds: compounds(0.1, 0.05, 3), temperature: 24, ph: 7 }),
    );
    expect(same).toBe(peaks);
  });

  it('ne garde pas le même sous-objet de composés quand un composé monte', () => {
    const peaks = startPeaks(facts({ compounds: compounds(0, 0, 0), temperature: 24, ph: 7 }));
    const next = updatePeaks(
      peaks,
      facts({ compounds: compounds(0, 0, 0.5), temperature: 24, ph: 7 }),
    );
    expect(next).not.toBe(peaks);
    expect(next.temperature).toBe(peaks.temperature);
    expect(next.compounds.nitrate).toBe(0.5);
  });

  it('ignorent une mesure non finie (zéro au départ)', () => {
    const start = startPeaks(
      facts({ compounds: compounds(Number.NaN, 0, 0), temperature: Number.NaN, ph: Infinity }),
    );
    expect(start.compounds.ammonia).toBe(0);
    expect(start.temperature).toEqual({ min: 0, max: 0 });
    const peaks: ScenarioPeaks = startPeaks(
      facts({ compounds: compounds(0.1, 0, 0), temperature: 24, ph: 7 }),
    );
    const next = updatePeaks(
      peaks,
      facts({ compounds: compounds(Number.NaN, 0, 0), temperature: -Infinity, ph: Number.NaN }),
    );
    expect(next).toBe(peaks);
  });
});

describe('bilan imprimable d’un scénario (#1134)', () => {
  const scenario = NITROGEN_CYCLE_SCENARIO;
  const start = facts({ time: 1000 });
  const progress = startScenario(scenario, start);
  const peaks = startPeaks(start);
  const curve = startCurve(scenario, start);

  it('n’existe pas tant qu’une consigne reste à faire', () => {
    for (let done = 0; done < scenario.steps.length; done++) {
      const view = scenarioView(scenario, { ...progress, done });
      expect(scenarioReport({ view, progress, peaks, curve, time: 5000 })).toBeNull();
    }
  });

  it('liste les consignes réussies dans l’ordre, la durée en heures de jeu et les pics', () => {
    const finished = { ...progress, done: scenario.steps.length };
    const view = scenarioView(scenario, finished);
    const report = scenarioReport({
      view,
      progress: finished,
      peaks,
      curve,
      time: 1000 + DEFAULT_DAY_LENGTH_SECONDS * 1.5,
    });
    expect(report).toEqual({
      scenario: 'cycle-azote',
      steps: ['add-fish', 'feed', 'ammonia', 'nitrite', 'test-water', 'change-water'],
      gameHours: 36,
      peaks,
      curve,
    });
  });

  it('ne contient que le scénario, les consignes, la durée, les pics et la courbe : aucune donnée personnelle', () => {
    for (const each of CLASSROOM_SCENARIOS) {
      const first = scenarioFacts(scenarioStartWorld(each));
      const begun = startScenario(each, first);
      const finished = { ...begun, done: each.steps.length };
      const report = scenarioReport({
        view: scenarioView(each, finished),
        progress: finished,
        peaks: startPeaks(first),
        curve: startCurve(each, first),
        time: first.time,
      });
      expect(Object.keys(report ?? {}).sort()).toEqual([
        'curve',
        'gameHours',
        'peaks',
        'scenario',
        'steps',
      ]);
      expect(Object.keys(report?.curve ?? {}).sort()).toEqual([
        'intervalHours',
        'points',
        'series',
      ]);
      expect(report?.steps).toEqual(each.steps.map((step) => step.id));
    }
  });

  it('« Partir en vacances » : quatre consignes, une semaine de jeu, courbe de l’ammoniaque (#1176)', () => {
    const first = scenarioFacts(scenarioStartWorld(VACATION_SCENARIO));
    const begun = startScenario(VACATION_SCENARIO, first);
    const finished = { ...begun, done: VACATION_SCENARIO.steps.length };
    const report = scenarioReport({
      view: scenarioView(VACATION_SCENARIO, finished),
      progress: finished,
      peaks: startPeaks(first),
      curve: startCurve(VACATION_SCENARIO, first),
      time: first.time + VACATION_DAYS * DEFAULT_DAY_LENGTH_SECONDS,
    });
    expect(report?.scenario).toBe('partir-en-vacances');
    expect(report?.steps).toEqual(['change', 'feeder', 'away', 'test']);
    expect(report?.gameHours).toBe(VACATION_DAYS * 24);
    expect(report?.curve.series).toBe('ammonia');
  });

  it('« Un nouvel arrivant » : quatre consignes, l’observation, courbe des nitrates (#1177)', () => {
    const first = scenarioFacts(scenarioStartWorld(NEWCOMER_SCENARIO));
    const begun = startScenario(NEWCOMER_SCENARIO, first);
    const finished = { ...begun, done: NEWCOMER_SCENARIO.steps.length };
    const report = scenarioReport({
      view: scenarioView(NEWCOMER_SCENARIO, finished),
      progress: finished,
      peaks: startPeaks(first),
      curve: startCurve(NEWCOMER_SCENARIO, first),
      time: first.time + NEWCOMER_OBSERVATION_DAYS * DEFAULT_DAY_LENGTH_SECONDS,
    });
    expect(report?.scenario).toBe('nouvel-arrivant');
    expect(report?.steps).toEqual(['isolate', 'treat', 'observe', 'healthy']);
    expect(report?.gameHours).toBe(NEWCOMER_OBSERVATION_DAYS * 24);
    expect(report?.curve.series).toBe('nitrate');
  });

  it('« Trop à manger » : quatre consignes, courbe de l’ammoniaque partie de l’eau chargée (#1178)', () => {
    const first = scenarioFacts(scenarioStartWorld(OVERFEEDING_SCENARIO));
    const begun = startScenario(OVERFEEDING_SCENARIO, first);
    const finished = { ...begun, done: OVERFEEDING_SCENARIO.steps.length };
    const report = scenarioReport({
      view: scenarioView(OVERFEEDING_SCENARIO, finished),
      progress: finished,
      peaks: startPeaks(first),
      curve: startCurve(OVERFEEDING_SCENARIO, first),
      time: first.time + 2 * DEFAULT_DAY_LENGTH_SECONDS,
    });
    expect(report?.scenario).toBe('trop-a-manger');
    expect(report?.steps).toEqual(['siphon', 'ration', 'eaten', 'ammonia']);
    expect(report?.gameHours).toBe(48);
    expect(report?.curve.series).toBe('ammonia');
    expect(report?.curve.points[0]?.value).toBe(OVERFEEDING_START_AMMONIA);
  });

  it('« Une roche qui change l’eau » : quatre consignes, courbe du pH partie de 7 (#1190)', () => {
    const first = scenarioFacts(scenarioStartWorld(ROCK_SCENARIO));
    const begun = startScenario(ROCK_SCENARIO, first);
    const finished = { ...begun, done: ROCK_SCENARIO.steps.length };
    const report = scenarioReport({
      view: scenarioView(ROCK_SCENARIO, finished),
      progress: finished,
      peaks: startPeaks(first),
      curve: startCurve(ROCK_SCENARIO, first),
      time: first.time + 6 * DEFAULT_DAY_LENGTH_SECONDS,
    });
    expect(report?.scenario).toBe('roche-calcaire');
    expect(report?.steps).toEqual(['test', 'inert', 'limestone', 'ph']);
    expect(report?.gameHours).toBe(144);
    expect(report?.curve.series).toBe('ph');
    expect(report?.curve.points[0]?.value).toBe(7);
  });

  it('compte une durée nulle si le temps relevé est antérieur au départ ou non fini', () => {
    const finished = { ...progress, done: scenario.steps.length };
    const view = scenarioView(scenario, finished);
    expect(scenarioReport({ view, progress: finished, peaks, curve, time: 10 })?.gameHours).toBe(0);
    expect(
      scenarioReport({ view, progress: finished, peaks, curve, time: Number.NaN })?.gameHours,
    ).toBe(0);
  });
});
