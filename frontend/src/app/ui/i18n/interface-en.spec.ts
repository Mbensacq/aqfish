import { TestBed } from '@angular/core/testing';

import { AboutPage } from '../about-page/about-page';
import { AboutState } from '../about-page/about-state';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { CommandsHelp } from '../commands-help/commands-help';
import { DashboardFrame } from '../dashboard-frame/dashboard-frame';
import { DashboardStatus } from '../dashboard-frame/dashboard-status';
import { SETTINGS_CATEGORIES } from '../settings-window/settings-categories';
import { buildSettingsIndex, searchSettings } from '../settings-window/settings-index';
import { SettingsWindow } from '../settings-window/settings-window';
import { ViewPresetsBar } from '../view-presets-bar/view-presets-bar';
import { I18n, LOCALE_STORE } from './i18n';

/** Lettres et signes propres au français : absents d'un texte anglais. */
const FRENCH_MARKS = /[àâçéèêëîïôûùœ«»’]/i;

/**
 * Zones extraites au #1017 et au #1018, affichées en anglais : aucun texte français ne reste dans leurs
 * gabarits (les textes venus de `sim/` et `core/` seront traduits avec leur zone, #1018).
 */
describe('Interface en anglais (#1017, #1018)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale('en');
  });

  /** Élément rendu du composant `type`, après détection des changements. */
  function render(type: Parameters<typeof TestBed.createComponent>[0]): HTMLElement {
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('barre du bas : vues, outils, photo et album', () => {
    const bar = render(ViewPresetsBar);
    expect(bar.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toBe('View presets');
    expect(bar.querySelector('[data-preset]')?.textContent?.trim()).toMatch(/Top$/);
    expect(bar.querySelector('[data-action="nourrir"]')?.textContent?.trim()).toMatch(/Feed$/);
    expect(bar.querySelector('[data-scraper]')?.textContent?.trim()).toBe('Scraper');
    expect(bar.querySelector('[data-action="photo"]')?.getAttribute('aria-label')).toBe(
      'Tank photo: download a PNG image of the view',
    );
    expect(bar.querySelector('[data-album-toggle]')?.textContent?.trim()).toBe('Album');
  });

  it('aide-mémoire : titre, prise en main et bouton de repli', () => {
    const help = render(CommandsHelp);
    expect(help.querySelector('h2')?.textContent?.trim()).toBe('Controls');
    expect(help.querySelector('[data-help-tour]')?.textContent?.trim()).toBe('Getting started');
    expect(help.querySelector('[aria-controls="aide-commandes"]')?.getAttribute('aria-label')).toBe(
      'Fold the reminder (? key)',
    );
  });

  it('fenêtre des réglages : en-tête et recherche', () => {
    const window = render(SettingsWindow);
    expect(window.querySelector('h2')?.textContent?.trim()).toBe('Settings');
    expect(window.querySelector('[data-settings-close]')?.getAttribute('aria-label')).toBe('Close');
    expect(window.querySelector('[data-settings-search]')?.getAttribute('placeholder')).toBe(
      'Search (/ key)',
    );
  });

  it('tableau de bord : cadre haut et bandeau bas', () => {
    const frame = render(DashboardFrame);
    expect(frame.querySelector('[data-dashboard]')?.getAttribute('aria-label')).toBe(
      'Water dashboard',
    );
    expect(frame.querySelector('.dashboard__toggle')?.getAttribute('aria-label')).toMatch(
      /^Water: .+\. Fold the gauges$/,
    );
    const status = render(DashboardStatus);
    expect(status.querySelector('[data-dashboard-status]')?.getAttribute('aria-label')).toBe(
      'Animal health and alerts',
    );
  });

  it('fenêtre des réglages : groupes, catégories et catégorie ouverte (#1018)', () => {
    const window = render(SettingsWindow);
    const groups = [...window.querySelectorAll('.settings-window__group')].map((el) =>
      el.textContent?.trim(),
    );
    expect(groups).toEqual(['The tank', 'Simulation', 'Preferences', 'Data']);
    const titles = [...window.querySelectorAll('[data-settings-category]')].map((el) =>
      el.textContent?.trim(),
    );
    expect(titles).toHaveLength(SETTINGS_CATEGORIES.length);
    expect(titles.slice(0, 3)).toEqual(['Tank and setting', 'Population', 'Water and equipment']);
    expect(window.querySelector('#fenetre-reglages-categorie')?.textContent?.trim()).toBe(
      'Tank and setting',
    );
    for (const text of [
      ...titles,
      window.querySelector('.settings-window__explanation')?.textContent,
    ]) {
      expect(text ?? '').not.toMatch(FRENCH_MARKS);
    }
  });

  it('recherche des réglages en anglais : noms, explications et mots voisins anglais (#1018)', () => {
    const t = TestBed.inject(I18n).t;
    const index = buildSettingsIndex(SETTINGS_CATEGORIES, [], t);
    const found = searchSettings(index, 'light');
    expect(found.map((result) => result.name).slice(0, 2)).toEqual(['Lighting', 'Lamp']);
    expect(found[0].categoryTitle).toBe('Water and equipment');
    expect(searchSettings(index, 'chlorine').map((result) => result.setting)).toEqual([
      'tap',
      'dechlorinate',
    ]);
    for (const result of searchSettings(index, 'e')) {
      expect(`${result.name} ${result.explanation}`, result.name).not.toMatch(FRENCH_MARKS);
    }
  });

  it('page « À propos » : titre, sections, liens et licence des textes en anglais (#1018)', () => {
    TestBed.inject(AboutState).show();
    const page = render(AboutPage);
    expect(page.querySelector('h2')?.textContent?.trim()).toBe('About aqfish');
    expect(page.querySelector('[data-about-close]')?.textContent?.trim()).toBe('Close');
    expect(page.querySelector('[data-about-section="licence"] h3')?.textContent?.trim()).toBe(
      'Licence',
    );
    expect(page.querySelector('[data-about-page]')?.textContent ?? '').not.toMatch(FRENCH_MARKS);
    const links = [...page.querySelectorAll<HTMLAnchorElement>('a')];
    expect(links.map((link) => link.href)).toContain(
      'https://creativecommons.org/licenses/by-sa/4.0/deed.en',
    );
  });
});
