import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import {
  parseCompletions,
  SCENARIO_COMPLETIONS_CLOCK,
  SCENARIO_COMPLETIONS_STORAGE_KEY,
  SCENARIO_DETAILS_STORAGE_KEY,
  SCENARIO_COMPLETIONS_STORE,
  ScenarioCompletions,
} from './scenario-completions';

/** Stockage factice : valeurs en mémoire, lecture ou écriture qui peuvent lever. */
class FakeStorage {
  readonly values = new Map<string, string>();
  failRead = false;
  failWrite = false;
  getItem(key: string): string | null {
    if (this.failRead) {
      throw new Error('SecurityError');
    }
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrite) {
      throw new Error('QuotaExceededError');
    }
    this.values.set(key, value);
  }
}

function completions(
  store: KeyValueStore,
  clock: () => Date = () => new Date(2026, 11, 16, 9, 30),
): ScenarioCompletions {
  TestBed.configureTestingModule({
    providers: [
      { provide: SCENARIO_COMPLETIONS_STORE, useValue: store },
      { provide: SCENARIO_COMPLETIONS_CLOCK, useValue: clock },
    ],
  });
  return TestBed.inject(ScenarioCompletions);
}

describe('parseCompletions (#1135)', () => {
  it('garde les scénarios connus, sans doublon, dans l’ordre', () => {
    expect(parseCompletions('["cycle-azote","plantes-nitrates","cycle-azote"]')).toEqual([
      'cycle-azote',
      'plantes-nitrates',
    ]);
  });

  it('valeur absente, illisible ou d’une autre forme : liste vide', () => {
    expect(parseCompletions(null)).toEqual([]);
    expect(parseCompletions('')).toEqual([]);
    expect(parseCompletions('{pas du json')).toEqual([]);
    expect(parseCompletions('{"cycle-azote":true}')).toEqual([]);
    expect(parseCompletions('"cycle-azote"')).toEqual([]);
    expect(parseCompletions('null')).toEqual([]);
  });

  it('écarte les identifiants inconnus et les valeurs qui ne sont pas des chaînes', () => {
    expect(parseCompletions('["maree-noire", 3, null, "cycle-azote"]')).toEqual(['cycle-azote']);
  });

  it('format inchangé par le départ encrassé de « Le filtre encrassé » (#1165)', () => {
    expect(SCENARIO_COMPLETIONS_STORAGE_KEY).toBe('aqfish.scenarios-reussis.v1');
    expect(parseCompletions('["filtre-encrasse","cycle-azote"]')).toEqual([
      'filtre-encrasse',
      'cycle-azote',
    ]);
  });
});

describe('ScenarioCompletions (#1135)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('relit la liste enregistrée et note un nouveau scénario réussi', () => {
    const storage = new FakeStorage();
    storage.values.set(SCENARIO_COMPLETIONS_STORAGE_KEY, '["cycle-azote"]');
    const list = completions(createFallbackStore(storage));
    expect(list.done()).toEqual(['cycle-azote']);
    expect(list.has('cycle-azote')).toBe(true);
    expect(list.has('plantes-nitrates')).toBe(false);

    list.markDone('plantes-nitrates');
    expect(list.done()).toEqual(['cycle-azote', 'plantes-nitrates']);
    expect(storage.values.get(SCENARIO_COMPLETIONS_STORAGE_KEY)).toBe(
      '["cycle-azote","plantes-nitrates"]',
    );
  });

  it('scénario déjà noté ou inconnu : rien ne change', () => {
    const storage = new FakeStorage();
    const list = completions(createFallbackStore(storage));
    list.markDone('cycle-azote');
    list.markDone('cycle-azote');
    list.markDone('maree-noire');
    expect(list.done()).toEqual(['cycle-azote']);
    expect(storage.values.get(SCENARIO_COMPLETIONS_STORAGE_KEY)).toBe('["cycle-azote"]');
  });

  it('« Effacer ma progression » : liste vide, enregistrée vide', () => {
    const storage = new FakeStorage();
    storage.values.set(SCENARIO_COMPLETIONS_STORAGE_KEY, '["cycle-azote","plantes-nitrates"]');
    const list = completions(createFallbackStore(storage));
    list.clear();
    expect(list.done()).toEqual([]);
    expect(list.has('cycle-azote')).toBe(false);
    expect(parseCompletions(storage.values.get(SCENARIO_COMPLETIONS_STORAGE_KEY) ?? null)).toEqual(
      [],
    );
  });

  it('stockage indisponible : liste vide au départ, la session garde ce qui est réussi', () => {
    const storage = new FakeStorage();
    storage.failRead = true;
    storage.failWrite = true;
    const list = completions(createFallbackStore(storage));
    expect(list.done()).toEqual([]);
    expect(() => list.markDone('cycle-azote')).not.toThrow();
    expect(list.done()).toEqual(['cycle-azote']);
  });

  it('stockage plein : l’écriture échoue sans erreur, la liste reste juste', () => {
    const storage = new FakeStorage();
    storage.values.set(SCENARIO_COMPLETIONS_STORAGE_KEY, '["cycle-azote"]');
    storage.failWrite = true;
    const list = completions(createFallbackStore(storage));
    expect(() => list.markDone('plantes-nitrates')).not.toThrow();
    expect(list.done()).toEqual(['cycle-azote', 'plantes-nitrates']);
    expect(() => list.clear()).not.toThrow();
    expect(list.done()).toEqual([]);
  });

  it('sans stockage du tout : liste vide, sans erreur', () => {
    const list = completions(createFallbackStore(null));
    expect(list.done()).toEqual([]);
    list.markDone('cycle-azote');
    expect(list.has('cycle-azote')).toBe(true);
  });
});

describe('ScenarioCompletions, détails pour le bilan de la classe (#1212)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('réussite notée avec la date du jour et les indices, sous une clé à part', () => {
    const storage = new FakeStorage();
    const list = completions(createFallbackStore(storage));
    list.markDone('cycle-azote', 2);
    expect(list.details()).toEqual({ 'cycle-azote': { date: '2026-12-16', hints: 2 } });
    expect(storage.values.get(SCENARIO_COMPLETIONS_STORAGE_KEY)).toBe('["cycle-azote"]');
    expect(storage.values.get(SCENARIO_DETAILS_STORAGE_KEY)).toBe(
      '{"cycle-azote":{"date":"2026-12-16","hints":2}}',
    );
  });

  it('liste notée avant #1212 : relue telle quelle, sans détail', () => {
    const storage = new FakeStorage();
    storage.values.set(SCENARIO_COMPLETIONS_STORAGE_KEY, '["cycle-azote"]');
    const list = completions(createFallbackStore(storage));
    expect(list.done()).toEqual(['cycle-azote']);
    expect(list.details()).toEqual({});
  });

  it('relit les détails enregistrés ; détails illisibles ignorés', () => {
    const storage = new FakeStorage();
    storage.values.set(
      SCENARIO_DETAILS_STORAGE_KEY,
      '{"cycle-azote":{"date":"2026-12-01","hints":1},"maree-noire":{"date":"2026-12-01","hints":0}}',
    );
    expect(completions(createFallbackStore(storage)).details()).toEqual({
      'cycle-azote': { date: '2026-12-01', hints: 1 },
    });
    TestBed.resetTestingModule();
    storage.values.set(SCENARIO_DETAILS_STORAGE_KEY, '{illisible');
    expect(completions(createFallbackStore(storage)).details()).toEqual({});
  });

  it('réussi de nouveau : la liste ne change pas, les détails prennent la dernière réussite', () => {
    let now = new Date(2026, 11, 1, 10);
    const list = completions(createFallbackStore(new FakeStorage()), () => now);
    list.markDone('cycle-azote', 3);
    now = new Date(2026, 11, 16, 10);
    list.markDone('cycle-azote', 0);
    expect(list.done()).toEqual(['cycle-azote']);
    expect(list.details()).toEqual({ 'cycle-azote': { date: '2026-12-16', hints: 0 } });
  });

  it('scénario inconnu ou nombre d’indices invalide : rien d’inventé', () => {
    const list = completions(createFallbackStore(new FakeStorage()));
    list.markDone('maree-noire', 2);
    list.markDone('cycle-azote', Number.NaN);
    list.markDone('plantes-nitrates', -4);
    expect(list.details()).toEqual({
      'cycle-azote': { date: '2026-12-16', hints: 0 },
      'plantes-nitrates': { date: '2026-12-16', hints: 0 },
    });
  });

  it('« Effacer ma progression » efface aussi les détails', () => {
    const storage = new FakeStorage();
    const list = completions(createFallbackStore(storage));
    list.markDone('cycle-azote', 1);
    list.clear();
    expect(list.details()).toEqual({});
    expect(storage.values.get(SCENARIO_DETAILS_STORAGE_KEY)).toBe('{}');
  });
});
