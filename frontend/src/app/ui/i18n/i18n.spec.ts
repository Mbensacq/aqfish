import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { catalogIssues, LOCALE_STORAGE_KEY, LOCALES } from '../../core/i18n/i18n';
import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import { DisplaySection } from '../control-panel/display-section';
import { EN } from './catalog-en';
import { FR } from './catalog-fr';
import { BROWSER_LANGUAGES, CATALOGS, I18n, LOCALE_STORE } from './i18n';

/** Service neuf, avec un magasin et des langues de navigateur choisis. */
function service(store: KeyValueStore, languages: readonly string[] = []): I18n {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: LOCALE_STORE, useValue: store },
      { provide: BROWSER_LANGUAGES, useValue: languages },
    ],
  });
  return TestBed.inject(I18n);
}

describe('ui/i18n : catalogue français', () => {
  it('est complet : chaque clé a un texte, sans valeur insérée mal formée', () => {
    expect(catalogIssues(FR, FR)).toEqual({ missing: [], unknown: [], placeholders: [] });
    for (const [key, text] of Object.entries(FR)) {
      expect(text, key).toBe(text.trim());
      expect(text, key).not.toMatch(/\s{2,}|\n/);
      expect(text.replace(/\{\w+\}/g, ''), key).not.toMatch(/[{}]/);
    }
  });

  it('les clés suivent la forme « zone.element »', () => {
    for (const key of Object.keys(FR)) {
      expect(key).toMatch(/^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)+$/);
    }
  });

  it('chaque langue a un catalogue, sans clé inconnue de la référence', () => {
    for (const locale of LOCALES) {
      expect(catalogIssues(FR, CATALOGS[locale]).unknown, locale).toEqual([]);
    }
  });
});

describe('ui/i18n : catalogue anglais (#1010)', () => {
  it('a exactement les clés du français, chacune avec les mêmes valeurs insérées', () => {
    expect(Object.keys(EN).sort()).toEqual(Object.keys(FR).sort());
    expect(catalogIssues(FR, EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
    expect(CATALOGS.en).toBe(EN);
  });

  it('chaque texte est bien formé et traduit (aucune lettre accentuée du français)', () => {
    for (const [key, text] of Object.entries(EN)) {
      expect(text, key).toBe(text.trim());
      expect(text, key).not.toMatch(/\s{2,}|\n/);
      expect(text.replace(/\{\w+\}/g, ''), key).not.toMatch(/[{}]/);
      expect(text, key).not.toMatch(/[àâçéèêëîïôûùœ«»’]/i);
    }
  });
});

describe('ui/i18n : service de traduction', () => {
  let store: KeyValueStore;

  beforeEach(() => {
    store = createFallbackStore(null);
  });

  it('démarre dans la langue du navigateur et la pose sur le document', () => {
    const english = service(store, ['en-US']);
    TestBed.tick();
    expect(english.locale()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    const french = service(store, ['de-DE', 'fr-CA']);
    TestBed.tick();
    expect(french.locale()).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('change de langue sans recharger : `t` suit la langue courante', () => {
    const i18n = service(store, ['fr-FR']);
    expect(i18n.t('path.toggle')).toBe('Mon premier aquarium');
    i18n.setLocale('en');
    expect(i18n.t('path.toggle')).toBe('My first aquarium');
    expect(i18n.t('tour.count', { number: 1, total: 3 })).toBe('Getting started · 1/3');
  });

  it('traduit une clé, avec ses valeurs insérées', () => {
    const i18n = service(store);
    expect(i18n.t('path.toggle')).toBe('Mon premier aquarium');
    expect(i18n.t('tour.count', { number: 2, total: 3 })).toBe('Prise en main · 2/3');
  });

  it('une langue sans la clé affiche le texte de référence', () => {
    const i18n = service(store);
    const english = CATALOGS.en as Record<string, string>;
    const saved = english['buy.close'];
    delete english['buy.close'];
    try {
      i18n.locale.set('en');
      expect(i18n.t('buy.close')).toBe('Fermer');
    } finally {
      english['buy.close'] = saved;
    }
  });

  it('mémorise une langue proposée, ignore une langue inconnue', () => {
    const i18n = service(store);
    i18n.setLocale('en');
    expect(store.read(LOCALE_STORAGE_KEY)).toBe('en');
    expect(service(store, ['fr-FR']).locale()).toBe('en');
    i18n.setLocale('de' as never);
    expect(i18n.locale()).toBe('en');
    expect(store.read(LOCALE_STORAGE_KEY)).toBe('en');
  });

  it('ignore un choix mémorisé illisible', () => {
    store.write(LOCALE_STORAGE_KEY, 'klingon');
    expect(service(store).locale()).toBe('fr');
  });
});

describe('ui/i18n : choix de la langue dans « Affichage »', () => {
  it('propose le français et l’anglais par leur autonyme, et change de langue', async () => {
    const i18n = service(createFallbackStore(null), ['fr-FR']);
    const fixture = TestBed.createComponent(DisplaySection);
    await fixture.whenStable();
    const select = fixture.nativeElement.querySelector(
      '[data-language-select]',
    ) as HTMLSelectElement;
    const options = [...select.options].map((option) => ({
      value: option.value,
      text: option.textContent?.trim(),
      disabled: option.disabled,
    }));
    expect(options).toEqual([
      { value: 'fr', text: 'Français', disabled: false },
      { value: 'en', text: 'English', disabled: false },
    ]);
    expect(select.value).toBe('fr');
    expect(fixture.nativeElement.querySelector('[data-language]')?.textContent).toContain('Langue');

    select.value = 'en';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(i18n.locale()).toBe('en');
    expect(fixture.nativeElement.querySelector('[data-language]')?.textContent).toContain(
      'Language',
    );
  });
});
