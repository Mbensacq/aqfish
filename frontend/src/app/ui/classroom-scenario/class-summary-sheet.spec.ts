import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createFallbackStore } from '../commands-help/commands-help-store';
import { I18n, LOCALE_STORE } from '../i18n/i18n';
import { ClassSummarySheet, formatClassDate, type ClassSummaryLine } from './class-summary-sheet';

const LINES: readonly ClassSummaryLine[] = [
  { id: 'a', title: 'Le cycle de l’azote', status: 'termine', date: '2026-12-16', hints: 2 },
  { id: 'b', title: 'Les plantes', status: 'termine', date: null, hints: null },
  { id: 'c', title: 'Le pH', status: 'en-cours', date: null, hints: 1 },
  { id: 'd', title: 'La canicule', status: 'non-commence', date: null, hints: null },
];

/** Hôte du bilan : lignes affichées et nombre de fermetures. */
@Component({
  imports: [ClassSummarySheet],
  template: `<app-class-summary-sheet [lines]="lines()" (closed)="closes = closes + 1" />`,
})
class Host {
  readonly lines = signal<readonly ClassSummaryLine[]>(LINES);
  closes = 0;
}

describe('bilan de la classe (#1212)', () => {
  let fixture: ComponentFixture<Host>;
  const q = (selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
  const cells = (id: string) =>
    [...(q(`[data-class-summary-row="${id}"]`)?.children ?? [])].map(
      (cell) => cell.textContent?.trim() ?? '',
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

  function key(name: string, shiftKey = false): KeyboardEvent {
    const event = new KeyboardEvent('keydown', {
      key: name,
      shiftKey,
      bubbles: true,
      cancelable: true,
    });
    q('[data-class-summary]')!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  afterEach(() => {
    (fixture.nativeElement as HTMLElement).remove();
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('une ligne par scénario : statut, date de fin et indices, « non noté » si absent', () => {
    create();
    expect(q('[data-class-summary]')?.hasAttribute('data-scenario-report')).toBe(true);
    expect(q('#class-summary-title')?.textContent?.trim()).toBe('Bilan de la classe');
    expect(q('[data-class-summary-meta]')?.textContent?.trim()).toBe(
      'Scénarios terminés : 2 sur 4',
    );
    expect(cells('a')).toEqual(['Le cycle de l’azote', 'Terminé', '16 décembre 2026', '2']);
    expect(cells('b')).toEqual(['Les plantes', 'Terminé', 'non noté', 'non noté']);
    expect(cells('c')).toEqual(['Le pH', 'En cours', '', '1']);
    expect(cells('d')).toEqual(['La canicule', 'Non commencé', '', '']);
    expect(q('[data-class-summary-row="c"]')?.getAttribute('data-status')).toBe('en-cours');
  });

  it('en anglais : libellés et date en anglais', () => {
    create('en');
    expect(q('#class-summary-title')?.textContent?.trim()).toBe('Class report');
    expect(q('[data-class-summary-meta]')?.textContent?.trim()).toBe('Scenarios completed: 2 of 4');
    expect(cells('a').slice(1)).toEqual(['Completed', '16 December 2026', '2']);
    expect(cells('b').slice(2)).toEqual(['not recorded', 'not recorded']);
    expect(cells('d')[1]).toBe('Not started');
  });

  it('titres échappés : du texte, jamais du HTML', () => {
    create();
    const title = '<img src=x onerror="alert(1)"><b>gras</b>';
    fixture.componentInstance.lines.set([
      { id: 'x', title, status: 'non-commence', date: null, hints: null },
    ]);
    fixture.detectChanges();
    const row = q('[data-class-summary-row="x"]')!;
    expect(row.querySelector('img, b')).toBeNull();
    expect(row.querySelector('th')?.textContent).toBe(title);
  });

  it('aucun scénario : tableau vide, « 0 sur 0 »', () => {
    create();
    fixture.componentInstance.lines.set([]);
    fixture.detectChanges();
    expect(q('[data-class-summary-row]')).toBeNull();
    expect(q('[data-class-summary-meta]')?.textContent?.trim()).toBe(
      'Scénarios terminés : 0 sur 0',
    );
  });

  it('« Imprimer » ouvre l’impression du navigateur ; « Fermer » et Échap ferment', async () => {
    create();
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await vi.waitFor(() =>
      expect(document.activeElement?.hasAttribute('data-class-summary-print')).toBe(true),
    );
    q('[data-class-summary-print]')!.click();
    expect(print).toHaveBeenCalledTimes(1);
    q('[data-class-summary-close]')!.click();
    expect(fixture.componentInstance.closes).toBe(1);
    const escape = key('Escape');
    expect(escape.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.closes).toBe(2);
  });

  it('Tab et Maj+Tab tournent entre les deux boutons ; aucune touche ne sort du dialogue', async () => {
    create();
    const print = q('[data-class-summary-print]')!;
    const close = q('[data-class-summary-close]')!;
    await vi.waitFor(() => expect(document.activeElement).toBe(print));
    const outside = vi.fn();
    document.body.addEventListener('keydown', outside);
    key('Tab', true);
    expect(document.activeElement).toBe(close);
    key('Tab');
    expect(document.activeElement).toBe(print);
    close.focus();
    expect(key('Tab').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(print);
    expect(key('a').defaultPrevented).toBe(false);
    document.body.removeEventListener('keydown', outside);
    expect(outside).not.toHaveBeenCalled();
  });
});

describe('formatClassDate (#1212)', () => {
  it('date en toutes lettres selon la langue ; absente ou invalide : null', () => {
    expect(formatClassDate('2026-01-05', 'fr')).toBe('5 janvier 2026');
    expect(formatClassDate('2026-01-05', 'en')).toBe('5 January 2026');
    expect(formatClassDate(null, 'fr')).toBeNull();
    expect(formatClassDate('2026-02-30', 'fr')).toBeNull();
  });
});
