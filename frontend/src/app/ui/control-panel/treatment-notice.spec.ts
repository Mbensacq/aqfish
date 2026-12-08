import { TestBed, type ComponentFixture } from '@angular/core/testing';

import type { GuidePage } from '../../sim/care-guide';
import { doseBacteriaStarterInPlace } from '../../sim/bacteria-starter';
import { applyTreatmentInPlace } from '../../sim/treatment';
import { freshWater, type MutableWaterState } from '../../sim/water';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { I18n, LOCALE_STORE } from '../i18n/i18n';
import { TreatmentNotice } from './treatment-notice';

describe('TreatmentNotice : lien « Produits et traitements » (#554)', () => {
  let fixture: ComponentFixture<TreatmentNotice>;
  let pages: GuidePage[];

  const root = () => fixture.nativeElement as HTMLElement;
  const link = () => root().querySelector<HTMLButtonElement>('[data-products-link]');

  async function show(text: string, warning: string | null = null): Promise<void> {
    fixture.componentRef.setInput('notice', { ok: true, text, warning });
    await fixture.whenStable();
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(TreatmentNotice);
    pages = [];
    fixture.componentInstance.wikiPageRequested.subscribe((page) => pages.push(page));
  });

  it('message de l’amorce : le titre est un bouton qui ouvre la page « produits »', async () => {
    const text = 'Amorce versée (voir la page « Produits et traitements » du wiki).';
    await show(text);
    expect(link()).not.toBeNull();
    expect(link()!.type).toBe('button');
    expect(link()!.textContent?.trim()).toBe('Produits et traitements');
    // Le texte lu est inchangé : guillemets et suite du message autour du lien.
    expect(root().textContent?.replace(/\s+/g, ' ').trim()).toBe(text);
    link()!.click();
    expect(pages).toEqual(['produits']);
  });

  it('vrai message de l’amorce (filtre déjà mûr) : lien présent', async () => {
    const water = { filter: 1 } as MutableWaterState;
    const outcome = doseBacteriaStarterInPlace(water, 1);
    expect(outcome.ok).toBe(false);
    await show(outcome.message);
    expect(link()).not.toBeNull();
    link()!.click();
    expect(pages).toEqual(['produits']);
  });

  it('message sans renvoi au wiki : pas de lien, texte tel quel', async () => {
    await show('Sel : 1,0 g/L.', 'Prudence : néons.');
    expect(link()).toBeNull();
    expect(root().textContent).toContain('Sel : 1,0 g/L.');
    expect(root().querySelector('[data-treatment-warning]')?.textContent?.trim()).toBe(
      'Prudence : néons.',
    );
    expect(pages).toEqual([]);
  });

  it('titre cité sans guillemets : pas de lien', async () => {
    await show('Voir Produits et traitements.');
    expect(link()).toBeNull();
  });

  it('renvoi en fin de message et mise en garde : lien et mise en garde', async () => {
    await show('Refusé ; voir la page « Produits et traitements »', 'Attention.');
    expect(link()).not.toBeNull();
    expect(root().textContent).toContain('»');
    expect(root().querySelector('[data-treatment-warning]')).not.toBeNull();
  });
});

describe('TreatmentNotice : message d’un geste contre les points blancs en anglais (#1082)', () => {
  let fixture: ComponentFixture<TreatmentNotice>;
  let pages: GuidePage[];

  const root = () => fixture.nativeElement as HTMLElement;
  const link = () => root().querySelector<HTMLButtonElement>('[data-products-link]');
  // Le blanc en tête du bouton (gabarit) n'est pas rendu : retiré après le guillemet ouvrant.
  const flat = () => root().textContent?.replace(/\s+/g, ' ').replace('“ ', '“').trim();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale('en');
    fixture = TestBed.createComponent(TreatmentNotice);
    pages = [];
    fixture.componentInstance.wikiPageRequested.subscribe((page) => pages.push(page));
  });

  async function treat(species: readonly ('neon' | 'axolotl' | 'guppy')[], dropsy = 0) {
    const outcome = applyTreatmentInPlace(freshWater('tropical') as MutableWaterState, 'sel', 1, {
      environment: 'tropical',
      species,
      infected: 1,
      dropsy,
    });
    const notice = outcome.ok
      ? { ok: true, text: outcome.message, warning: outcome.warning ?? null }
      : { ok: false, text: outcome.message, warning: null };
    fixture.componentRef.setInput('notice', {
      ...notice,
      texts: outcome.texts,
      ...(outcome.ok && outcome.warningTexts ? { warningTexts: outcome.warningTexts } : {}),
    });
    await fixture.whenStable();
  }

  it('refus composé en anglais, lien sur le titre anglais de la page', async () => {
    await treat(['axolotl', 'guppy']);
    expect(flat()).toBe(
      'Salt refused: toxic to amphibians (their skin absorbs the products); present: axolotls. Treat the fish separately; see the “Products and treatments” page of the wiki.',
    );
    expect(link()?.textContent?.trim()).toBe('Products and treatments');
    link()!.click();
    expect(pages).toEqual(['produits']);
  });

  it('dose acceptée et mises en garde composées en anglais', async () => {
    await treat(['neon'], 1);
    expect(link()).toBeNull();
    expect(flat()).toContain('Salt: 1,0 g/L. It takes 5 g/L to work.');
    expect(root().querySelector('[data-treatment-warning]')?.textContent?.trim()).toBe(
      'Caution: neon tetras tolerate salt poorly (tetras: UF/IFAS; others: not verified).',
    );
  });

  it('message non décrit (amorce, encore française) : lien sur le titre français', async () => {
    const outcome = doseBacteriaStarterInPlace({ filter: 1 } as MutableWaterState, 1);
    fixture.componentRef.setInput('notice', { ok: false, text: outcome.message, warning: null });
    await fixture.whenStable();
    expect(link()?.textContent?.trim()).toBe('Produits et traitements');
  });
});
