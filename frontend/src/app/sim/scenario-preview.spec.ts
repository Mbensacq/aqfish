// @vitest-environment node
import type { ClassroomScenario } from './classroom-scenario';
import { NITROGEN_CYCLE_SCENARIO } from './classroom-scenario';
import { CLASSROOM_SCENARIOS } from './classroom-scenarios';
import { WINTER_START_DAY } from './classroom-scenario-winter';
import { HEATWAVE_START_DAY } from './classroom-scenario-heatwave';
import { DAYS_PER_YEAR, seasonOfDay } from './pond-season';
import { exportScenario, parseScenario } from './scenario-import';
import { scenarioPreview } from './scenario-preview';

/** `NITROGEN_CYCLE_SCENARIO` avec un bac de départ modifié. */
function withStart(start: Partial<ClassroomScenario['start']>): ClassroomScenario {
  return { ...NITROGEN_CYCLE_SCENARIO, start: { ...NITROGEN_CYCLE_SCENARIO.start, ...start } };
}

describe('Aperçu d’un scénario avant lancement (#1213)', () => {
  it.each(CLASSROOM_SCENARIOS.map((scenario) => [scenario.id, scenario] as const))(
    '%s : valeurs lues dans les données du scénario',
    (_id, scenario) => {
      const preview = scenarioPreview(scenario);
      expect(preview.environment).toBe(scenario.start.environment);
      expect(preview.stepCount).toBe(scenario.steps.length);
      expect(preview.stepCount).toBeGreaterThan(0);
      expect(preview.level).toBe(scenario.level);
      expect(preview.durationMinutes).toBe(scenario.durationMinutes);
      const population = (scenario.start.population ?? []).filter((entry) => entry.count > 0);
      expect(preview.animals).toEqual(population.map(({ species, count }) => ({ species, count })));
      expect(preview.animalCount).toBe(population.reduce((sum, entry) => sum + entry.count, 0));
      const day = scenario.start.dayOfYear;
      expect(preview.startDay).toEqual(
        day === undefined ? null : { dayOfYear: day, season: seasonOfDay(day) },
      );
    },
  );

  it('chaque scénario proposé a son aperçu, deux avec un jour de départ, au bassin (fin d’automne, plein été)', () => {
    const previews = CLASSROOM_SCENARIOS.map(scenarioPreview);
    expect(previews).toHaveLength(CLASSROOM_SCENARIOS.length);
    const fixed = previews.filter((preview) => preview.startDay !== null);
    expect(fixed).toEqual([
      expect.objectContaining({
        environment: 'bassin',
        startDay: { dayOfYear: WINTER_START_DAY, season: 'automne' },
      }),
      expect.objectContaining({
        environment: 'bassin',
        startDay: { dayOfYear: HEATWAVE_START_DAY, season: 'ete' },
      }),
    ]);
  });

  it('bac de départ sans animaux : liste vide, total nul', () => {
    const preview = scenarioPreview(withStart({ population: undefined }));
    expect(preview.animals).toEqual([]);
    expect(preview.animalCount).toBe(0);
    expect(scenarioPreview(withStart({ population: [] })).animals).toEqual([]);
  });

  it('effectifs comme le bac les réglera : arrondis, nuls et non finis retirés, inconnus ignorés', () => {
    const preview = scenarioPreview(
      withStart({
        population: [
          { species: 'neon', count: 2.6 },
          { species: 'guppy', count: 0 },
          { species: 'requin', count: 4 },
          { species: 'platy', count: Number.NaN },
          { species: 'toString', count: 1 },
          { species: 'corydora', count: -3 },
        ],
      }),
    );
    expect(preview.animals).toEqual([{ species: 'neon', count: 3 }]);
    expect(preview.animalCount).toBe(3);
  });

  it('espèce donnée deux fois : première place, dernier effectif (réglage successif)', () => {
    const preview = scenarioPreview(
      withStart({
        population: [
          { species: 'neon', count: 5 },
          { species: 'guppy', count: 2 },
          { species: 'neon', count: 1 },
        ],
      }),
    );
    expect(preview.animals).toEqual([
      { species: 'neon', count: 1 },
      { species: 'guppy', count: 2 },
    ]);
  });

  it('jour de départ aux bords de l’année : premier et dernier jour', () => {
    const first = scenarioPreview(withStart({ environment: 'bassin', dayOfYear: 0 }));
    expect(first.startDay).toEqual({ dayOfYear: 0, season: 'hiver' });
    const last = scenarioPreview(
      withStart({ environment: 'bassin', dayOfYear: DAYS_PER_YEAR - 1 }),
    );
    expect(last.startDay).toEqual({ dayOfYear: DAYS_PER_YEAR - 1, season: 'hiver' });
  });

  it('scénario importé : même aperçu que le scénario proposé exporté puis réimporté', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      const parsed = parseScenario(exportScenario(scenario));
      expect(parsed.ok, scenario.id).toBe(true);
      if (parsed.ok) {
        expect(scenarioPreview(parsed.scenario), scenario.id).toEqual(scenarioPreview(scenario));
      }
    }
  });

  it('ne modifie pas le scénario', () => {
    const scenario = withStart({ population: [{ species: 'neon', count: 2.4 }] });
    const before = JSON.stringify(scenario);
    scenarioPreview(scenario);
    expect(JSON.stringify(scenario)).toBe(before);
  });
});
