import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import type { EnvironmentId } from '../../sim/environment';
import type { SpeciesId } from '../../sim/species';
import { speciesCatalog } from '../../sim/species-catalog';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { I18n, LOCALE_STORE } from '../i18n/i18n';
import { SpeciesSheet } from './species-sheet';

describe('SpeciesSheet : mises en garde et informations (#1440)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
  });

  /** Notes de la fiche de `species` : nature, et mot qui annonce une mise en garde. */
  async function notesOf(environment: EnvironmentId, species: SpeciesId) {
    const fixture = TestBed.createComponent(SpeciesSheet);
    const entry = speciesCatalog(environment).find((item) => item.species === species);
    fixture.componentRef.setInput('entry', entry);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return [...root.querySelectorAll('[data-sheet-note]')].map((note) => ({
      kind: note.getAttribute('data-sheet-note'),
      word: note.querySelector('strong')?.textContent ?? null,
    }));
  }

  it('la nuance du néon est une information, sans mot de mise en garde', async () => {
    expect(await notesOf('tropical', 'neon')).toEqual([{ kind: 'information', word: null }]);
  });

  it('un risque est annoncé en toutes lettres, pas par la couleur seule', async () => {
    expect(await notesOf('recif', 'chirurgien')).toEqual([
      { kind: 'caution', word: 'Mise en garde' },
    ]);
  });

  it('les deux natures se distinguent dans une même fiche', async () => {
    expect(await notesOf('recif', 'clown')).toEqual([
      { kind: 'caution', word: 'Mise en garde' },
      { kind: 'information', word: null },
    ]);
  });

  it('le mot suit la langue de l’interface', async () => {
    TestBed.inject(I18n).setLocale('en');
    expect(await notesOf('recif', 'chirurgien')).toEqual([{ kind: 'caution', word: 'Caution' }]);
  });
});
