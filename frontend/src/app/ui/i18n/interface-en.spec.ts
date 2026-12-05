import { TestBed } from '@angular/core/testing';

import { createFallbackStore } from '../commands-help/commands-help-store';
import { CommandsHelp } from '../commands-help/commands-help';
import { DashboardFrame } from '../dashboard-frame/dashboard-frame';
import { DashboardStatus } from '../dashboard-frame/dashboard-status';
import { SettingsWindow } from '../settings-window/settings-window';
import { ViewPresetsBar } from '../view-presets-bar/view-presets-bar';
import { I18n, LOCALE_STORE } from './i18n';

/**
 * Zones extraites au #1017, affichées en anglais : aucun texte français ne reste dans leurs
 * gabarits (les textes venus de `sim/` et `core/` seront traduits avec leur zone, #1018).
 */
describe('Interface en anglais (#1017)', () => {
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
});
