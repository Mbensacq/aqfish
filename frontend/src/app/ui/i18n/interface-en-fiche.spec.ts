import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { NO_FISH } from '../../sim/population';
import { speciesCatalog } from '../../sim/species-catalog';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { SpeciesSheet } from '../control-panel/species-sheet';
import { SpeciesWiki } from '../species-wiki/species-wiki';
import { SHEET_EN } from './catalog-sheet-en';
import { SHEET_FR } from './catalog-sheet-fr';
import { I18n, LOCALE_STORE } from './i18n';

/**
 * Textes français du catalogue de la fiche des espèces (#1068) qui changent en anglais, sans
 * valeur insérée : aucun ne doit rester affiché dans la fiche, ni en texte ni en nom accessible.
 */
const FRENCH_LABELS = new Set<string>(
  Object.entries(SHEET_FR)
    .filter(([key, text]) => !text.includes('{') && text !== SHEET_EN[key as keyof typeof SHEET_EN])
    .map(([, text]) => text),
);

/**
 * Libellés français du catalogue de la fiche trouvés dans les éléments `selector` de `root`
 * (textes et noms accessibles, blancs retirés). Seules les lignes de la tranche sont lues : la
 * comparaison avec l'eau, l'alimentation et l'âge viennent d'autres fichiers de `sim/` (#1028).
 */
function frenchLeftovers(root: Element, selector: string): string[] {
  return [...root.querySelectorAll(selector)].flatMap(leftoversIn);
}

function leftoversIn(root: Element): string[] {
  const found: string[] = [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? '';
    if (FRENCH_LABELS.has(text)) found.push(text);
  }
  for (const element of root.querySelectorAll('[aria-label], [title]')) {
    for (const name of ['aria-label', 'title']) {
      const value = element.getAttribute(name)?.trim();
      if (value !== undefined && FRENCH_LABELS.has(value)) found.push(value);
    }
  }
  return found;
}

describe('Interface en anglais : fiche des espèces (#1068)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale('en');
  });

  it('wiki : lignes, fiche complète et mises en garde en anglais', async () => {
    const fixture = TestBed.createComponent(SpeciesWiki);
    fixture.componentRef.setInput('environment', 'tropical');
    fixture.componentRef.setInput('population', { ...NO_FISH, guppy: 4 });
    fixture.componentRef.setInput('populationMax', { ...NO_FISH, guppy: 20 });
    fixture.componentRef.setInput('tankLiters', 120);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[data-wiki-toggle]')?.click();
    await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('[data-wiki-species="guppy"]')?.click();
    await fixture.whenStable();
    const sheet = root.querySelector('[data-wiki-sheet="guppy"]');
    expect(sheet).not.toBeNull();
    const size = sheet?.querySelector('[data-wiki-field="adultSize"]');
    expect(size?.querySelector('dt')?.textContent?.trim()).toBe('Adult size');
    expect(size?.querySelector('dd')?.textContent).toContain('5 cm');
    expect(size?.querySelector('[data-wiki-status]')?.textContent?.trim()).toBe(
      'Game approximation',
    );
    const lifespan = sheet?.querySelector('[data-wiki-detail="lifespan"]');
    expect(lifespan?.querySelector('dt')?.textContent?.trim()).toBe('Lifespan');
    expect(lifespan?.querySelector('dd')?.textContent).toContain('2 to 3 years');
    expect(sheet?.querySelector('[data-wiki-note]')?.textContent).toContain('Breeding: livebearer');
    // Ligne « Comportement » du guppy depuis #1327 : la parade du mâle.
    expect(sheet?.querySelector('[data-wiki-field="behavior"] dd')?.textContent).toContain(
      'the male courts the females',
    );
    expect(sheet!.querySelectorAll('[data-wiki-field], [data-wiki-detail]')).toHaveLength(17);
    expect(
      frenchLeftovers(sheet!, '[data-wiki-field], [data-wiki-detail], [data-wiki-note]'),
    ).toEqual([]);
  });

  it('panneau « Population » : fiche de l’espèce en anglais', async () => {
    const fixture = TestBed.createComponent(SpeciesSheet);
    const entry = speciesCatalog('tropical').find((item) => item.species === 'corydora');
    fixture.componentRef.setInput('entry', entry);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const behavior = root.querySelector('[data-sheet-field="behavior"]');
    expect(behavior?.querySelector('dt')?.textContent?.trim()).toBe('Behavior');
    expect(behavior?.querySelector('dd')?.textContent).toContain('sifts the sand for fallen food');
    expect(root.querySelector('[data-sheet-note]')?.textContent).toContain('Breeding: egg layer');
    const own = ['age', 'averageLifespan'].map((field) => `:not([data-sheet-field="${field}"])`);
    expect(frenchLeftovers(root, `[data-sheet-field]${own.join('')}, [data-sheet-note]`)).toEqual(
      [],
    );
  });
});
