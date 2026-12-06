import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { GUIDE_PAGES, guideView, type GuidePage } from '../../sim/care-guide';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { Pharmacy } from '../pharmacy/pharmacy';
import { SpeciesWiki } from '../species-wiki/species-wiki';
import { GUIDES_EN } from './catalog-guides-en';
import { GUIDES_FR } from './catalog-guides-fr';
import { I18n, LOCALE_STORE } from './i18n';

/** Textes français du catalogue des guides qui changent en anglais (#1046). */
const FRENCH = new Set<string>(
  Object.entries(GUIDES_FR)
    .filter(([key, text]) => text !== GUIDES_EN[key as keyof typeof GUIDES_EN])
    .map(([, text]) => text),
);

/** Textes des éléments `selector` de `root`, blancs réduits. */
function texts(root: HTMLElement, selector: string): string[] {
  return [...root.querySelectorAll(selector)].map(
    (el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  );
}

/** Wiki ouvert sur la page `page`, dans la langue `locale`. */
function wikiPage(locale: 'fr' | 'en', page: GuidePage): HTMLElement {
  TestBed.inject(I18n).setLocale(locale);
  const fixture: ComponentFixture<SpeciesWiki> = TestBed.createComponent(SpeciesWiki);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  root.querySelector<HTMLButtonElement>('[data-wiki-toggle]')?.click();
  fixture.detectChanges();
  root.querySelector<HTMLButtonElement>(`[data-wiki-page="${page}"]`)?.click();
  fixture.detectChanges();
  return root;
}

/** Guides de soins du wiki (#1046) : en anglais par le catalogue, en français ceux de `sim/`. */
describe('Interface en anglais : guides de soins du wiki (#1046)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
  });

  it('liste des guides : titres traduits', () => {
    TestBed.inject(I18n).setLocale('en');
    const fixture = TestBed.createComponent(SpeciesWiki);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[data-wiki-toggle]')?.click();
    fixture.detectChanges();
    expect(texts(root, '[data-wiki-page]')).toEqual([
      'Products and treatments',
      'Diseases',
      'Maintenance',
    ]);
  });

  it.each(GUIDE_PAGES)('page « %s » en anglais : aucun libellé français du catalogue', (page) => {
    const root = wikiPage('en', page);
    const view = root.querySelector<HTMLElement>('[data-wiki-page-view]')!;
    expect(view.querySelector('h3')?.textContent?.trim()).toBe(GUIDES_EN[`guides.title.${page}`]);
    expect(texts(view, '.species-wiki__warning')).toEqual([GUIDES_EN['guides.disclaimer']]);
    const shown = [
      ...texts(view, 'h3, h4, dt, dd, .species-wiki__warning, [data-wiki-status]'),
      ...[...view.querySelectorAll('[data-wiki-status] a')].map((a) => a.textContent ?? ''),
    ];
    expect(shown.filter((text) => FRENCH.has(text))).toEqual([]);
    expect(texts(view, '[data-wiki-status]').every((text) => text.startsWith('Source: '))).toBe(
      true,
    );
    expect(view.querySelectorAll('[data-wiki-status] a').length).toBeGreaterThan(0);
  });

  it.each(GUIDE_PAGES)('page « %s » en français : textes de sim/ à l’identique', (page) => {
    const root = wikiPage('fr', page);
    const entries = guideView(page);
    expect(texts(root, '[data-wiki-entry] h4')).toEqual(entries.map((entry) => entry.name));
    expect(texts(root, '[data-wiki-entry] dt')).toEqual(
      entries.flatMap((entry) => entry.lines.map((line) => line.label)),
    );
    expect(texts(root, '[data-wiki-entry] dd')).toEqual(
      entries.flatMap((entry) => entry.lines.map((line) => line.text)),
    );
    expect(texts(root, '[data-wiki-status]')).toEqual(entries.map((entry) => entry.status));
  });

  it('pharmacie : le conseil du wiki sur les tests d’eau, traduit', () => {
    TestBed.inject(I18n).setLocale('en');
    const fixture = TestBed.createComponent(Pharmacy);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[data-pharmacy-toggle]')?.click();
    fixture.detectChanges();
    const advice = root.querySelector('[data-water-test-guide]')?.textContent ?? '';
    expect(advice).toContain(GUIDES_EN['guides.produits.tests.advice']);
    expect(advice).not.toContain(GUIDES_FR['guides.produits.tests.advice']);
  });
});
