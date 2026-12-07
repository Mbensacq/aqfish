import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { createFallbackStore } from '../commands-help/commands-help-store';
import { PurchaseVerdict } from '../purchase-verdict/purchase-verdict';
import { PURCHASE_EN } from './catalog-purchase-en';
import { PURCHASE_FR } from './catalog-purchase-fr';
import { I18n, LOCALE_STORE } from './i18n';

/** Parties fixes (plus de 4 caractères) des textes français du catalogue qui changent en anglais. */
const FRENCH_PARTS = Object.entries(PURCHASE_FR)
  .filter(([key, text]) => text !== PURCHASE_EN[key as keyof typeof PURCHASE_EN])
  .flatMap(([, text]) => text.split(/\{\w+\}/))
  .map((part) => part.trim())
  .filter((part) => part.length > 4);

/** Panneau « Avant d'acheter » dans la langue `locale`, un bac de 60 L tropical rempli. */
function openPanel(locale: 'fr' | 'en'): HTMLElement {
  TestBed.inject(I18n).setLocale(locale);
  const fixture = TestBed.createComponent(PurchaseVerdict);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const change = (selector: string, value: string): void => {
    const input = root.querySelector<HTMLInputElement | HTMLSelectElement>(selector);
    if (input === null) {
      throw new Error(`champ absent : ${selector}`);
    }
    input.value = value;
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  change('[data-purchase-liters]', '60');
  change('[data-purchase-count="neon"]', '3');
  root.querySelector<HTMLInputElement>('[data-purchase-plant]')?.click();
  fixture.detectChanges();
  root.querySelector<HTMLButtonElement>('[data-purchase-forecast-run]')?.click();
  fixture.detectChanges();
  return root;
}

/** Lignes du verdict et des trois mois (#1053) : en anglais par le catalogue. */
describe('Interface en anglais : verdict « avant d’acheter » (#1053)', () => {
  afterEach(() => TestBed.resetTestingModule());

  function configure(): void {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
  }

  it('en français : lignes de sim/', () => {
    configure();
    const root = openPanel('fr');
    const shown = root.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(shown).toContain('Avec précautions');
    expect(shown).toContain('groupe trop petit : 3 néons');
    expect(shown).toContain('Cycle de l’azote : jour 1 : mise en eau avec un filtre neuf');
  });

  it('en anglais : aucune partie fixe d’un libellé français du catalogue', () => {
    configure();
    const root = openPanel('en');
    const lines = [...root.querySelectorAll('.buy__line')].map((line) => {
      // Les références des sources restent telles quelles : seuls niveau, sujet et raison.
      const level = line.querySelector('.buy__level')?.textContent ?? '';
      const text = line.querySelector('.buy__text')?.textContent ?? '';
      return `${level} ${text}`.replace(/\s+/g, ' ');
    });
    expect(lines.length).toBeGreaterThan(5);
    const shown = lines.join(' | ');
    expect(FRENCH_PARTS.filter((part) => shown.includes(part))).toEqual([]);
    expect(shown).toContain('group too small: 3 néons');
    expect(shown).toContain('Nitrogen cycle: day 1: tank filled with a new filter');
  });
});
