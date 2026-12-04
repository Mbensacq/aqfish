import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { catalogIssues, LOCALE_STORAGE_KEY, LOCALES } from '../../core/i18n/i18n';
import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import { DisplaySection } from '../control-panel/display-section';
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

  it('le catalogue anglais, pas encore livré, signale toutes ses clés manquantes', () => {
    expect(catalogIssues(FR, CATALOGS.en).missing).toHaveLength(Object.keys(FR).length);
  });
});

describe('ui/i18n : service de traduction', () => {
  let store: KeyValueStore;

  beforeEach(() => {
    store = createFallbackStore(null);
  });

  it('démarre en français et pose la langue sur le document', () => {
    const i18n = service(store, ['en-US']);
    TestBed.tick();
    expect(i18n.locale()).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('traduit une clé, avec ses valeurs insérées', () => {
    const i18n = service(store);
    expect(i18n.t('path.toggle')).toBe('Mon premier aquarium');
    expect(i18n.t('tour.count', { number: 2, total: 3 })).toBe('Prise en main · 2/3');
  });

  it('une langue sans la clé affiche le texte de référence', () => {
    store.write(LOCALE_STORAGE_KEY, 'fr');
    const i18n = service(store);
    i18n.locale.set('en');
    expect(i18n.t('buy.close')).toBe('Fermer');
  });

  it('mémorise une langue proposée, ignore une langue pas encore proposée', () => {
    const i18n = service(store);
    i18n.setLocale('fr');
    expect(store.read(LOCALE_STORAGE_KEY)).toBe('fr');
    i18n.setLocale('en');
    expect(i18n.locale()).toBe('fr');
    expect(store.read(LOCALE_STORAGE_KEY)).toBe('fr');
  });

  it('ignore un choix mémorisé illisible', () => {
    store.write(LOCALE_STORAGE_KEY, 'klingon');
    expect(service(store).locale()).toBe('fr');
  });
});

describe('ui/i18n : choix de la langue dans « Affichage »', () => {
  it('propose le français, annonce l’anglais « bientôt » sans le rendre choisissable', async () => {
    service(createFallbackStore(null));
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
      { value: 'en', text: 'English (bientôt)', disabled: true },
    ]);
    expect(select.value).toBe('fr');
    expect(fixture.nativeElement.querySelector('[data-language]')?.textContent).toContain('Langue');
  });
});
