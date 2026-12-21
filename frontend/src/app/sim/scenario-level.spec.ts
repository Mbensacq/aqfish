// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { NITROGEN_CYCLE_SCENARIO, type ClassroomScenario } from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import { NEWCOMER_SCENARIO } from './classroom-scenario-newcomer';
import { OVERFEEDING_SCENARIO } from './classroom-scenario-overfeeding';
import { ROCK_SCENARIO } from './classroom-scenario-rock';
import { VACATION_SCENARIO } from './classroom-scenario-vacation';
import { WINTER_SCENARIO } from './classroom-scenario-winter';
import { CURRENT_SCENARIO } from './classroom-scenario-current';
import { CLASSROOM_SCENARIOS } from './classroom-scenarios';
import {
  MAX_SCENARIO_MINUTES,
  MIN_SCENARIO_MINUTES,
  SCENARIO_LEVELS,
  atLevel,
  completedCount,
  invalidLevelOrDuration,
  isScenarioLevel,
  nextRecommended,
  recommendedOrder,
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

  it('« Une roche qui change l’eau » : intermédiaire, 40 minutes, dans les bornes (#1190)', () => {
    expect(ROCK_SCENARIO.level).toBe('intermediaire');
    expect(ROCK_SCENARIO.durationMinutes).toBe(40);
    expect(invalidLevelOrDuration(ROCK_SCENARIO.level, ROCK_SCENARIO.durationMinutes)).toBeNull();
    expect(atLevel(CLASSROOM_SCENARIOS, 'intermediaire')).toContain(ROCK_SCENARIO);
    expect(atLevel(CLASSROOM_SCENARIOS, 'decouverte')).not.toContain(ROCK_SCENARIO);
  });

  it('« L’hiver au bassin » : intermédiaire, 25 minutes, dans les bornes (#1191)', () => {
    expect(WINTER_SCENARIO.level).toBe('intermediaire');
    expect(WINTER_SCENARIO.durationMinutes).toBe(25);
    expect(
      invalidLevelOrDuration(WINTER_SCENARIO.level, WINTER_SCENARIO.durationMinutes),
    ).toBeNull();
    expect(atLevel(CLASSROOM_SCENARIOS, 'intermediaire')).toContain(WINTER_SCENARIO);
    expect(atLevel(CLASSROOM_SCENARIOS, 'decouverte')).not.toContain(WINTER_SCENARIO);
  });

  it('« Le courant de la rivière » : découverte, 20 minutes, dans les bornes (#1192)', () => {
    expect(CURRENT_SCENARIO.level).toBe('decouverte');
    expect(CURRENT_SCENARIO.durationMinutes).toBe(20);
    expect(
      invalidLevelOrDuration(CURRENT_SCENARIO.level, CURRENT_SCENARIO.durationMinutes),
    ).toBeNull();
    expect(atLevel(CLASSROOM_SCENARIOS, 'decouverte')).toContain(CURRENT_SCENARIO);
    expect(atLevel(CLASSROOM_SCENARIOS, 'intermediaire')).not.toContain(CURRENT_SCENARIO);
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

describe('parcours conseillé des scénarios (#1179)', () => {
  const order = recommendedOrder(CLASSROOM_SCENARIOS);
  const rank = (level: ClassroomScenario['level']): number => SCENARIO_LEVELS.indexOf(level);

  it('liste entière : mêmes scénarios, chacun une fois, rien de modifié', () => {
    expect(order.length).toBe(CLASSROOM_SCENARIOS.length);
    expect(new Set(order.map((scenario) => scenario.id)).size).toBe(order.length);
    expect([...order].sort((a, b) => a.id.localeCompare(b.id))).toEqual(
      [...CLASSROOM_SCENARIOS].sort((a, b) => a.id.localeCompare(b.id)),
    );
    expect(order).not.toBe(CLASSROOM_SCENARIOS);
  });

  it('liste entière : niveau croissant, puis durée croissante, ordre de la liste à égalité', () => {
    for (let index = 1; index < order.length; index += 1) {
      const before = order[index - 1];
      const after = order[index];
      const levelGap = rank(after.level) - rank(before.level);
      expect(levelGap, `${before.id} → ${after.id}`).toBeGreaterThanOrEqual(0);
      if (levelGap === 0) {
        expect(after.durationMinutes, `${before.id} → ${after.id}`).toBeGreaterThanOrEqual(
          before.durationMinutes,
        );
      }
      if (levelGap === 0 && after.durationMinutes === before.durationMinutes) {
        expect(CLASSROOM_SCENARIOS.indexOf(after)).toBeGreaterThan(
          CLASSROOM_SCENARIOS.indexOf(before),
        );
      }
    }
    // Tous les scénarios de découverte avant le premier intermédiaire.
    const firstIntermediate = order.findIndex((scenario) => scenario.level === 'intermediaire');
    expect(order.slice(firstIntermediate).every((s) => s.level === 'intermediaire')).toBe(true);
  });

  it('liste entière : le premier conseillé est « Trop de poissons » (découverte, 15 min)', () => {
    expect(order[0].id).toBe('trop-de-poissons');
    expect(nextRecommended(CLASSROOM_SCENARIOS, [])?.id).toBe('trop-de-poissons');
  });

  it('tri stable à égalité, liste vide ou d’un seul élément', () => {
    const items = [
      { id: 'a', level: 'intermediaire', durationMinutes: 10 },
      { id: 'b', level: 'decouverte', durationMinutes: 30 },
      { id: 'c', level: 'decouverte', durationMinutes: 10 },
      { id: 'd', level: 'decouverte', durationMinutes: 10 },
    ] as const;
    expect(recommendedOrder(items).map((item) => item.id)).toEqual(['c', 'd', 'b', 'a']);
    expect(recommendedOrder(items).map((item) => item.id)).toEqual(['c', 'd', 'b', 'a']);
    expect(items.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(recommendedOrder([])).toEqual([]);
    expect(recommendedOrder([items[0]])).toEqual([items[0]]);
  });

  it('prochain conseillé : le premier non réussi, `null` si tous le sont', () => {
    const done: string[] = [];
    for (const scenario of order) {
      expect(nextRecommended(CLASSROOM_SCENARIOS, done)).toBe(scenario);
      done.push(scenario.id);
    }
    expect(nextRecommended(CLASSROOM_SCENARIOS, done)).toBeNull();
    expect(nextRecommended([], [])).toBeNull();
    // Réussi hors de l'ordre : le premier trou de l'ordre conseillé est proposé.
    expect(nextRecommended(CLASSROOM_SCENARIOS, [order[1].id, order[3].id])).toBe(order[0]);
    expect(nextRecommended(CLASSROOM_SCENARIOS, [order[0].id, order[2].id])).toBe(order[1]);
  });

  it('nombre de réussis : identifiants inconnus et doublons sans effet', () => {
    expect(completedCount(CLASSROOM_SCENARIOS, [])).toBe(0);
    expect(completedCount(CLASSROOM_SCENARIOS, ['cycle-azote', 'inconnu', 'cycle-azote'])).toBe(1);
    expect(
      completedCount(
        CLASSROOM_SCENARIOS,
        order.map((s) => s.id),
      ),
    ).toBe(order.length);
    expect(completedCount([], ['cycle-azote'])).toBe(0);
  });
});
