import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { NO_FISH, type PopulationCounts } from '../../sim/population';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { PopulationSection } from '../control-panel/population-section';
import { SpeciesWiki } from '../species-wiki/species-wiki';
import { SPECIES_EN } from './catalog-species-en';
import { SPECIES_FR } from './catalog-species-fr';
import { I18n, LOCALE_STORE } from './i18n';

/**
 * Noms d'espèces français du catalogue (#1069) qui changent en anglais : aucun ne doit être
 * affiché dans les zones de la tranche (listes et fiche du wiki, tuiles du panneau).
 */
const FRENCH_NAMES = new Set<string>(
  Object.entries(SPECIES_FR)
    .filter(
      ([key, text]) => !text.includes('{') && text !== SPECIES_EN[key as keyof typeof SPECIES_EN],
    )
    .map(([, text]) => text),
);

/** Textes (blancs retirés) des éléments `selector` de `root` qui sont des noms français. */
function frenchNames(root: Element, selector: string): string[] {
  return [...root.querySelectorAll(selector)]
    .map((element) => element.textContent?.trim() ?? '')
    .filter((text) => FRENCH_NAMES.has(text));
}

const MAX: PopulationCounts = Object.fromEntries(
  Object.keys(NO_FISH).map((id) => [id, 20]),
) as unknown as PopulationCounts;

describe('Interface en anglais : noms des espèces et cartel du wiki (#1069)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale('en');
  });

  it('wiki : listes, recherche, nom, cartel et cohabitation en anglais', async () => {
    const fixture = TestBed.createComponent(SpeciesWiki);
    fixture.componentRef.setInput('environment', 'tropical');
    fixture.componentRef.setInput('population', { ...NO_FISH, neon: 4 });
    fixture.componentRef.setInput('populationMax', MAX);
    fixture.componentRef.setInput('tankLiters', 120);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[data-wiki-toggle]')?.click();
    await fixture.whenStable();
    const neon = root.querySelector('[data-wiki-species="neon"]');
    expect(neon?.textContent).toContain('Neon tetra');
    expect(root.querySelectorAll('[data-wiki-species]').length).toBeGreaterThan(5);
    expect(frenchNames(root, '[data-wiki-species] span')).toEqual([]);

    (neon as HTMLButtonElement | null)?.click();
    await fixture.whenStable();
    const sheet = root.querySelector('[data-wiki-sheet="neon"]');
    expect(sheet?.querySelector('.species-wiki__name')?.textContent).toMatch(/^\s*Neon tetra\s/);
    expect(sheet?.querySelector('[data-wiki-cartel]')?.textContent?.trim()).toMatch(
      /^Adult: .+ cm\. Water at .+ °C, pH .+\. In groups of at least \d+ individuals, .+ recommended\.$/,
    );
    expect(frenchNames(sheet!, '[data-wiki-cartel]')).toEqual([]);
    expect(sheet?.textContent).not.toMatch(/Poisson-clown|Tétra citron|Rasbora arlequin/);
  });

  it('wiki : la recherche anglaise trouve le nom traduit', async () => {
    const fixture = TestBed.createComponent(SpeciesWiki);
    fixture.componentRef.setInput('environment', 'tropical');
    fixture.componentRef.setInput('population', NO_FISH);
    fixture.componentRef.setInput('populationMax', MAX);
    fixture.componentRef.setInput('tankLiters', 120);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[data-wiki-toggle]')?.click();
    await fixture.whenStable();
    const search = root.querySelector<HTMLInputElement>('input[type="search"]');
    expect(search).not.toBeNull();
    search!.value = 'lemon';
    search!.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    const found = [...root.querySelectorAll('[data-wiki-species]')].map((item) =>
      item.getAttribute('data-wiki-species'),
    );
    expect(found).toEqual(['tetra']);
  });

  it('panneau « Population » : tuiles et nom accessible de la fiche en anglais', () => {
    const fixture = TestBed.createComponent(PopulationSection);
    fixture.componentRef.setInput('population', { ...NO_FISH, neon: 3 });
    fixture.componentRef.setInput('populationMax', MAX);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const label = root.querySelector('[data-species="neon"] .control-panel__count-label');
    expect(label?.textContent?.trim()).toBe('Neon tetra');
    expect(root.querySelector('[data-sheet-toggle="neon"]')?.getAttribute('aria-label')).toBe(
      'Sheet: Neon tetra',
    );
    expect(frenchNames(root, '.control-panel__count-label')).toEqual([]);
  });
});
