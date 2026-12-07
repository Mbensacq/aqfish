import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { DEFAULT_WATER_SAMPLE } from '../../sim/water-dashboard';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { FoodKindPicker } from '../food-kind-picker/food-kind-picker';
import { Pharmacy } from '../pharmacy/pharmacy';
import { CONTENT_EN } from './catalog-content-en';
import { CONTENT_FR } from './catalog-content-fr';
import { I18n, LOCALE_STORE } from './i18n';

/**
 * Textes français du catalogue de la pharmacie et des nourritures (#1055) qui changent en
 * anglais, sans valeur insérée : aucun ne doit rester affiché, ni en texte ni en nom accessible.
 */
const FRENCH_LABELS = new Set<string>(
  Object.entries(CONTENT_FR)
    .filter(
      ([key, text]) => !text.includes('{') && text !== CONTENT_EN[key as keyof typeof CONTENT_EN],
    )
    .map(([, text]) => text),
);

/** Attributs lus ou affichés : leur valeur ne doit pas être un libellé français. */
const TEXT_ATTRIBUTES = ['aria-label', 'aria-description', 'title'];

/** Libellés français du catalogue trouvés dans `root` (textes et attributs, blancs retirés). */
function frenchLeftovers(root: HTMLElement): string[] {
  const found: string[] = [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? '';
    if (FRENCH_LABELS.has(text)) found.push(text);
  }
  for (const element of [root, ...root.querySelectorAll('*')]) {
    for (const name of TEXT_ATTRIBUTES) {
      const value = element.getAttribute(name)?.trim();
      if (value !== undefined && FRENCH_LABELS.has(value)) found.push(value);
    }
  }
  return found;
}

describe('Interface en anglais : pharmacie et nourritures (#1055)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale('en');
  });

  /** Composant `type` rendu, entrées appliquées, puis `selector` cliqué. */
  function open<T>(
    type: Type<T>,
    selector: string,
    inputs: Readonly<Record<string, unknown>> = {},
  ): HTMLElement {
    const fixture: ComponentFixture<T> = TestBed.createComponent(type);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLElement>(selector)?.click();
    fixture.detectChanges();
    return root;
  }

  it('pharmacie : noms, états, usages et conseil en anglais', () => {
    const root = open(Pharmacy, '[data-pharmacy-toggle]', {
      sample: { ...DEFAULT_WATER_SAMPLE, chlorine: 0.5 },
    });
    const first = root.querySelector('[data-pharmacy-product="conditionneur"]');
    expect(first?.querySelector('.pharmacy__name')?.textContent?.trim()).toBe('Water conditioner');
    expect(first?.querySelector('.pharmacy__state')?.textContent?.trim()).toBe('Available');
    expect(first?.querySelector('.pharmacy__use')?.textContent?.trim()).toBe(
      'neutralizes chlorine; Settings, Care and products',
    );
    const advice = root.querySelector('[data-pharmacy-advice]')?.textContent ?? '';
    expect(advice).toContain('Water conditioner: it neutralizes chlorine at once.');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('sélecteur de nourriture : familles, noms et cartels en anglais', () => {
    const root = open(FoodKindPicker, '[data-food-kind-toggle]');
    expect(root.querySelector('[data-food-kind-toggle]')?.getAttribute('aria-label')).toBe(
      'Food type: Flakes (change)',
    );
    const calcium = root.querySelector('[data-food-kind="calcium"]');
    expect(calcium?.textContent).toContain('Calcium supplement');
    expect(calcium?.getAttribute('aria-description')).toBe(
      'Mineral block that sinks and lasts on the bottom: for snails and their shells.',
    );
    expect(frenchLeftovers(root)).toEqual([]);
  });
});
