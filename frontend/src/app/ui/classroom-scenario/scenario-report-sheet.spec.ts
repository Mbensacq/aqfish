import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NITROGEN_CYCLE_SCENARIO } from '../../sim/classroom-scenario';
import { parseWorld } from '../../sim/save';
import { applySpeciesCountsInPlace } from '../../sim/species-counts';
import type { MutableWaterState } from '../../sim/water';
import { cloneWorld } from '../../sim/world';
import type { World } from '../../sim/world-types';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { I18n, LOCALE_STORE } from '../i18n/i18n';
import { ClassroomScenarioPanel } from './classroom-scenario';
import { ClassroomScenarioSession, type ScenarioHost } from './classroom-scenario-session';
import { ScenarioReportChart } from './scenario-report-chart';
import { formatReportNumber } from './scenario-report-format';

/** Panneau du cycle de l'azote lancé ; `finish` mène le bac au bout des consignes. */
function setup() {
  TestBed.configureTestingModule({
    providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
  });
  const session = TestBed.inject(ClassroomScenarioSession);
  let world: World | null = null;
  const host: ScenarioHost = {
    saves: { suspendAutosave: () => undefined, resumeAutosave: () => undefined },
    importSave: (text) => {
      const result = parseWorld(text);
      world = result.ok ? result.world : null;
      return result.ok;
    },
    get world() {
      return world;
    },
    water: () => null,
    population: () => null,
    maintenance: () => null,
  };
  TestBed.runInInjectionContext(() => session.follow(() => host));
  session.launch('cycle-azote');
  const fixture = TestBed.createComponent(ClassroomScenarioPanel);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const q = (selector: string) => root.querySelector<HTMLElement>(selector);
  const finish = () => {
    const next = cloneWorld(world!);
    applySpeciesCountsInPlace(next, [{ species: 'guppy', count: 3 }]);
    next.nextFoodId += 1;
    const water = next.water as MutableWaterState;
    water.ammonia = 0.126;
    water.nitrite = 0.031;
    next.time += 1200;
    next.maintenance = {
      lastDone: { waterChange: 0, filter: 0, waterTest: 0, prune: 0 },
      log: [
        { task: 'waterTest', time: next.time },
        { task: 'waterChange', time: next.time },
      ],
    };
    world = next;
    session.refresh(next);
    fixture.detectChanges();
  };
  return { fixture, root, q, session, finish };
}

describe('bilan imprimable du scénario (#1134)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('scénario non terminé : pas de bouton « Imprimer le bilan »', () => {
    const { q } = setup();
    expect(q('[data-scenario-print]')).toBeNull();
    expect(q('[data-scenario-report]')).toBeNull();
  });

  it('scénario terminé : le bouton ouvre le bilan (titre, durée, consignes, pics, fin)', () => {
    const { q, root, finish, fixture } = setup();
    finish();
    const button = q('[data-scenario-print]');
    expect(button?.textContent?.trim()).toBe('Imprimer le bilan');
    expect(q('[data-scenario-report]')).toBeNull();

    button!.click();
    fixture.detectChanges();
    const report = q('[data-scenario-report]');
    expect(report?.getAttribute('role')).toBe('dialog');
    expect(q('#scenario-report-title')?.textContent).toContain(
      'Bilan du scénario : Le cycle de l’azote',
    );
    expect(q('[data-scenario-report-duration]')?.textContent?.trim()).toBe('Durée : 24 h de jeu');
    const steps = [...root.querySelectorAll('[data-scenario-report-step]')].map((li) =>
      li.textContent?.trim(),
    );
    expect(steps).toEqual(NITROGEN_CYCLE_SCENARIO.steps.map((step) => step.title));
    expect(q('[data-scenario-report-peak="ammonia"] td')?.textContent).toBe('0,13 mg/L');
    expect(q('[data-scenario-report-peak="nitrite"] td')?.textContent).toBe('0,03 mg/L');
    expect(q('[data-scenario-report-peak="temperature"] td')?.textContent).toMatch(/°C$/);
    expect(report?.textContent).toContain(NITROGEN_CYCLE_SCENARIO.conclusion);
    expect(fixture.nativeElement.classList).toContain('scenario-host--report');
  });

  it('contient la courbe de la grandeur suivie, du départ à la fin, valeurs aux axes (#1148)', () => {
    const { q, root, finish, fixture } = setup();
    finish();
    q('[data-scenario-print]')!.click();
    fixture.detectChanges();
    const curve = q('[data-scenario-report-curve]');
    expect(curve?.getAttribute('data-series')).toBe('ammonia');
    expect(curve?.querySelector('figcaption')?.textContent?.trim()).toBe('Ammoniaque, en mg/L');
    expect(root.querySelectorAll('[data-scenario-report-curve-mark]')).toHaveLength(2);
    expect(curve?.querySelector('path')?.getAttribute('d')).toMatch(
      /^M[\d.]+ [\d.]+ L[\d.]+ [\d.]+$/,
    );
    const yLabels = [...root.querySelectorAll('[data-scenario-report-curve-y]')].map((text) =>
      text.textContent?.trim(),
    );
    expect(yLabels).toEqual(['0,00', '0,06', '0,13']);
    const xLabels = [...root.querySelectorAll('[data-scenario-report-curve-x]')].map((text) =>
      text.textContent?.trim(),
    );
    expect(xLabels).toEqual(['0 h', '24 h']);
    expect(curve?.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'Courbe : Ammoniaque, en mg/L, sur 24 h de jeu, de 0,00 au plus bas à 0,13 au plus haut.',
    );
  });

  it('« Imprimer » ouvre l’impression du navigateur, sans aucune requête réseau', () => {
    const { q, finish, fixture } = setup();
    finish();
    q('[data-scenario-print]')!.click();
    fixture.detectChanges();
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const fetch = vi.spyOn(globalThis, 'fetch');
    const beacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    const open = vi.spyOn(XMLHttpRequest.prototype, 'open');

    q('[data-scenario-report-print]')!.click();
    expect(print).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });

  it('« Fermer » et Échap referment le bilan', () => {
    const { q, finish, fixture } = setup();
    finish();
    q('[data-scenario-print]')!.click();
    fixture.detectChanges();
    q('[data-scenario-report-close]')!.click();
    fixture.detectChanges();
    expect(q('[data-scenario-report]')).toBeNull();
    expect(fixture.nativeElement.classList).not.toContain('scenario-host--report');

    q('[data-scenario-print]')!.click();
    fixture.detectChanges();
    q('[data-scenario-report]')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    fixture.detectChanges();
    expect(q('[data-scenario-report]')).toBeNull();
  });

  it('en anglais : textes du catalogue anglais et point décimal', () => {
    const { q, finish, fixture } = setup();
    TestBed.inject(I18n).setLocale('en');
    finish();
    expect(q('[data-scenario-print]')?.textContent?.trim()).toBe('Print the report');
    q('[data-scenario-print]')!.click();
    fixture.detectChanges();
    expect(q('#scenario-report-title')?.textContent).toContain(
      'Scenario report: The nitrogen cycle',
    );
    expect(q('[data-scenario-report-duration]')?.textContent?.trim()).toBe(
      'Duration: 24 game hours',
    );
    expect(q('[data-scenario-report-peak="ammonia"] td')?.textContent).toBe('0.13 mg/L');
    expect(q('[data-scenario-report-close]')?.textContent?.trim()).toBe('Close');
  });
});

describe('courbe du bilan (#1148)', () => {
  afterEach(() => TestBed.resetTestingModule());

  function render(points: readonly { hours: number; value: number }[], series = 'ph' as const) {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    const fixture = TestBed.createComponent(ScenarioReportChart);
    fixture.componentRef.setInput('curve', { series, intervalHours: 0.25, points });
    fixture.componentRef.setInput('endHours', 3);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('historique vide : un message, aucun graphique', () => {
    const root = render([]);
    expect(root.querySelector('svg')).toBeNull();
    expect(root.querySelector('[data-scenario-report-curve-empty]')?.textContent?.trim()).toBe(
      'Aucune mesure relevée pendant le scénario.',
    );
  });

  it('un seul relevé : une marque, aucun trait, valeurs aux deux axes', () => {
    const root = render([{ hours: 0, value: 6.5 }]);
    expect(root.querySelectorAll('[data-scenario-report-curve-mark]')).toHaveLength(1);
    expect(root.querySelector('path')).toBeNull();
    expect(
      [...root.querySelectorAll('[data-scenario-report-curve-y]')].map((t) =>
        t.textContent?.trim(),
      ),
    ).toEqual(['6,25', '6,50', '6,75']);
    expect(
      [...root.querySelectorAll('[data-scenario-report-curve-x]')].map((t) =>
        t.textContent?.trim(),
      ),
    ).toEqual(['0 h', '3 h']);
  });
});

describe('formatReportNumber', () => {
  it('chiffres demandés, virgule en français, point en anglais, sans séparateur de milliers', () => {
    expect(formatReportNumber(6.4, 2, 'fr')).toBe('6,40');
    expect(formatReportNumber(1234.56, 1, 'en')).toBe('1234.6');
    expect(formatReportNumber(-0, 1, 'fr')).toBe('0,0');
    expect(formatReportNumber(Number.NaN, 2, 'en')).toBe('0.00');
  });
});
