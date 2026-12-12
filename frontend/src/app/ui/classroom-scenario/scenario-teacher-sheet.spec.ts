import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { CLASSROOM_SCENARIOS } from '../../sim/classroom-scenarios';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { FR } from '../i18n/catalog-fr';
import { I18n, LOCALE_STORE } from '../i18n/i18n';
import { expectedValueText } from './scenario-condition-text';
import { ScenarioTeacherSheet } from './scenario-teacher-sheet';
import { SCENARIO_KEYS } from './scenario-texts';

/** Hôte de la fiche : scénario affiché et nombre de fermetures. */
@Component({
  imports: [ScenarioTeacherSheet],
  template: `<app-scenario-teacher-sheet [scenario]="scenario()" (closed)="closes = closes + 1" />`,
})
class Host {
  readonly scenario = signal<ClassroomScenario>(CLASSROOM_SCENARIOS[0]);
  closes = 0;
}

/** Lettres accentuées et mots outils du français (`e2e/outils-francais.ts`, sans exception). */
const FRENCH = /[éèêàùç]|\b(le|la|les|des|une|pour|avec)\b/iu;

describe('fiche de l’enseignant (#1146)', () => {
  let fixture: ComponentFixture<Host>;
  const q = (selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
  const all = (selector: string) =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector)].map(
      (element) => element.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );

  function create(locale: 'fr' | 'en' = 'fr'): void {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale(locale);
    fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  }

  function show(scenario: ClassroomScenario): void {
    fixture.componentInstance.scenario.set(scenario);
    fixture.detectChanges();
  }

  afterEach(() => {
    (fixture.nativeElement as HTMLElement).remove();
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('chaque scénario : but, niveau et durée, consignes, valeurs attendues, réponse', () => {
    create();
    for (const scenario of CLASSROOM_SCENARIOS) {
      show(scenario);
      const keys = SCENARIO_KEYS[scenario.id];
      expect(q('#scenario-teacher-title')?.textContent?.trim(), scenario.id).toBe(
        `Fiche de l’enseignant : ${scenario.title}`,
      );
      expect(q('[data-teacher-sheet-meta]')?.textContent, scenario.id).toContain(
        `environ ${scenario.durationMinutes} min`,
      );
      expect(q('[data-teacher-sheet-goal]')?.textContent?.trim(), scenario.id).toBe(scenario.goal);
      expect(FR[keys.goal], scenario.id).toBe(scenario.goal);
      const steps = all('[data-teacher-sheet-step]');
      expect(steps.length, scenario.id).toBe(scenario.steps.length);
      scenario.steps.forEach((step, index) => {
        expect(steps[index], step.id).toContain(step.title);
        expect(steps[index], step.id).toContain(step.action);
        expect(steps[index], step.id).toContain(step.why);
      });
      expect(all('[data-teacher-sheet-expected]'), scenario.id).toEqual(
        scenario.steps.map(
          (step) =>
            `Valeur attendue : ${expectedValueText(TestBed.inject(I18n).t, step.condition, 'fr')}`,
        ),
      );
      expect(q('[data-teacher-sheet-answer]')?.textContent?.trim(), scenario.id).toBe(
        scenario.conclusion,
      );
    }
  });

  it('même feuille d’impression que le bilan : `data-scenario-report`, dialogue modal', () => {
    create();
    const sheet = q('[data-teacher-sheet]');
    expect(sheet?.hasAttribute('data-scenario-report')).toBe(true);
    expect(sheet?.getAttribute('role')).toBe('dialog');
    expect(sheet?.getAttribute('aria-modal')).toBe('true');
    expect(sheet?.getAttribute('aria-labelledby')).toBe('scenario-teacher-title');
  });

  it('en anglais : aucun reste français, sur chaque scénario', () => {
    create('en');
    for (const scenario of CLASSROOM_SCENARIOS) {
      show(scenario);
      expect(q('#scenario-teacher-title')?.textContent?.trim(), scenario.id).toMatch(
        /^Teacher's sheet: /,
      );
      const lines = (q('[data-teacher-sheet]')?.innerText ??
        q('[data-teacher-sheet]')?.textContent)!
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => FRENCH.test(line));
      expect(lines, scenario.id).toEqual([]);
    }
  });

  it('« Imprimer » ouvre l’impression du navigateur, sans requête réseau', () => {
    create();
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const fetch = vi.spyOn(globalThis, 'fetch');
    q('[data-teacher-sheet-print]')!.click();
    expect(print).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('« Fermer » et Échap : fermeture demandée, touche gardée par la fiche', () => {
    create();
    q('[data-teacher-sheet-close]')!.click();
    expect(fixture.componentInstance.closes).toBe(1);

    const outside = vi.fn();
    document.addEventListener('keydown', outside);
    try {
      const escape = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      q('[data-teacher-sheet]')!.dispatchEvent(escape);
      expect(escape.defaultPrevented).toBe(true);
      expect(fixture.componentInstance.closes).toBe(2);
      q('[data-teacher-sheet]')!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'g', bubbles: true }),
      );
      expect(outside).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener('keydown', outside);
    }
  });

  it('Tab et Maj+Tab tournent entre « Imprimer » et « Fermer »', () => {
    create();
    const print = q('[data-teacher-sheet-print]')!;
    const close = q('[data-teacher-sheet-close]')!;
    const tab = (target: HTMLElement, shiftKey: boolean) => {
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey,
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(event);
      return event;
    };
    close.focus();
    expect(tab(close, false).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(print);
    expect(tab(print, true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(close);
    // Sens naturel : le navigateur passe d'un bouton à l'autre.
    expect(tab(close, true).defaultPrevented).toBe(false);
    print.focus();
    expect(tab(print, false).defaultPrevented).toBe(false);
  });
});
