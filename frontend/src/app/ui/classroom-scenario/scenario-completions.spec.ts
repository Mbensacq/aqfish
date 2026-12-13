import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import {
  parseCompletions,
  SCENARIO_COMPLETIONS_STORAGE_KEY,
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

function completions(store: KeyValueStore): ScenarioCompletions {
  TestBed.configureTestingModule({
    providers: [{ provide: SCENARIO_COMPLETIONS_STORE, useValue: store }],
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
