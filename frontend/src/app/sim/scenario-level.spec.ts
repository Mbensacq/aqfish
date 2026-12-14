import { describe, expect, it } from 'vitest';

import {
  validateScenario,
  NITROGEN_CYCLE_SCENARIO,
  type ClassroomScenario,
} from './classroom-scenario';
import { NEWCOMER_SCENARIO } from './classroom-scenario-newcomer';
import { OVERFEEDING_SCENARIO } from './classroom-scenario-overfeeding';
import { VACATION_SCENARIO } from './classroom-scenario-vacation';
import { CLASSROOM_SCENARIOS } from './classroom-scenarios';
import {
  MAX_SCENARIO_MINUTES,
  MIN_SCENARIO_MINUTES,
  SCENARIO_LEVELS,
  atLevel,
  invalidLevelOrDuration,
  isScenarioLevel,
} from './scenario-level';

/** Scénario « Le cycle de l'azote » avec un niveau et une durée donnés. */
function withMeta(level: unknown, durationMinutes: number): ClassroomScenario {
  // Niveau volontairement hors du type : donnée mal formée que la validation doit refuser.
  return {
    ...NITROGEN_CYCLE_SCENARIO,
    level: level as ClassroomScenario['level'],
    durationMinutes,
  };
}

describe('niveau et durée des scénarios (#1147)', () => {
  it('chaque scénario proposé a un niveau connu et une durée dans les bornes', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(isScenarioLevel(scenario.level), scenario.id).toBe(true);
      expect(
        invalidLevelOrDuration(scenario.level, scenario.durationMinutes),
        scenario.id,
      ).toBeNull();
    }
  });

  it('« Partir en vacances » : découverte, 40 minutes, dans les bornes (#1176)', () => {
    expect(VACATION_SCENARIO.level).toBe('decouverte');
    expect(VACATION_SCENARIO.durationMinutes).toBe(40);
    expect(
      invalidLevelOrDuration(VACATION_SCENARIO.level, VACATION_SCENARIO.durationMinutes),
    ).toBeNull();
    expect(atLevel(CLASSROOM_SCENARIOS, 'decouverte')).toContain(VACATION_SCENARIO);
    expect(atLevel(CLASSROOM_SCENARIOS, 'intermediaire')).not.toContain(VACATION_SCENARIO);
  });

  it('« Un nouvel arrivant » : intermédiaire, 45 minutes, dans les bornes (#1177)', () => {
    expect(NEWCOMER_SCENARIO.level).toBe('intermediaire');
    expect(NEWCOMER_SCENARIO.durationMinutes).toBe(45);
    expect(
      invalidLevelOrDuration(NEWCOMER_SCENARIO.level, NEWCOMER_SCENARIO.durationMinutes),
    ).toBeNull();
    expect(atLevel(CLASSROOM_SCENARIOS, 'intermediaire')).toContain(NEWCOMER_SCENARIO);
    expect(atLevel(CLASSROOM_SCENARIOS, 'decouverte')).not.toContain(NEWCOMER_SCENARIO);
  });

  it('« Trop à manger » : découverte, 20 minutes, dans les bornes (#1178)', () => {
    expect(OVERFEEDING_SCENARIO.level).toBe('decouverte');
    expect(OVERFEEDING_SCENARIO.durationMinutes).toBe(20);
    expect(
      invalidLevelOrDuration(OVERFEEDING_SCENARIO.level, OVERFEEDING_SCENARIO.durationMinutes),
    ).toBeNull();
    expect(atLevel(CLASSROOM_SCENARIOS, 'decouverte')).toContain(OVERFEEDING_SCENARIO);
    expect(atLevel(CLASSROOM_SCENARIOS, 'intermediaire')).not.toContain(OVERFEEDING_SCENARIO);
  });

  it('les deux niveaux sont représentés dans la liste', () => {
    for (const level of SCENARIO_LEVELS) {
      expect(atLevel(CLASSROOM_SCENARIOS, level).length, level).toBeGreaterThan(0);
    }
  });

  it('validateScenario refuse un niveau inconnu, sans lever', () => {
    for (const level of ['expert', '', undefined, null, 1, 'Decouverte']) {
      expect(validateScenario(withMeta(level, 20))).toEqual({
        ok: false,
        error: `cycle-azote : niveau inconnu (reçu : ${String(level)})`,
      });
    }
  });

  it('validateScenario refuse une durée hors bornes, non entière ou non finie', () => {
    for (const minutes of [
      0,
      -5,
      MIN_SCENARIO_MINUTES - 1,
      MAX_SCENARIO_MINUTES + 1,
      12.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      expect(validateScenario(withMeta('decouverte', minutes))).toEqual({
        ok: false,
        error: `cycle-azote : durée entière dans [${MIN_SCENARIO_MINUTES}, ${MAX_SCENARIO_MINUTES}] min attendue (reçu : ${minutes})`,
      });
    }
  });

  it('validateScenario accepte les deux niveaux et les durées aux bornes', () => {
    for (const level of SCENARIO_LEVELS) {
      for (const minutes of [MIN_SCENARIO_MINUTES, MAX_SCENARIO_MINUTES]) {
        expect(validateScenario(withMeta(level, minutes)), `${level} ${minutes}`).toEqual({
          ok: true,
        });
      }
    }
  });

  it('atLevel : « tous » garde tout, un niveau garde les siens dans l’ordre', () => {
    const items = [
      { id: 'a', level: 'decouverte' },
      { id: 'b', level: 'intermediaire' },
      { id: 'c', level: 'decouverte' },
    ] as const;
    expect(atLevel(items, 'tous')).toEqual(items);
    expect(atLevel(items, 'decouverte').map((item) => item.id)).toEqual(['a', 'c']);
    expect(atLevel(items, 'intermediaire').map((item) => item.id)).toEqual(['b']);
    expect(atLevel([], 'decouverte')).toEqual([]);
  });
});

describe('but de la fiche de l’enseignant (#1146)', () => {
  it('chaque scénario proposé a un but écrit', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(scenario.goal.trim().length, scenario.id).toBeGreaterThan(0);
    }
  });

  it('validateScenario refuse un but vide ou fait de blancs', () => {
    for (const goal of ['', '   ', '\n']) {
      expect(validateScenario({ ...NITROGEN_CYCLE_SCENARIO, goal })).toEqual({
        ok: false,
        error: 'cycle-azote : but de la fiche de l’enseignant manquant',
      });
    }
  });
});
