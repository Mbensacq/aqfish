import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { MAX_DECOR_ITEMS } from '../../sim/decor-edit';
import { startCareSession, type CareSession } from '../../sim/care-session';
import { DEFAULT_TANK } from '../../sim/tank';
import { CareSessionPanel } from '../care-session/care-session';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { DecorEditor } from '../decor-editor/decor-editor';
import { SpeciesWiki } from '../species-wiki/species-wiki';
import { I18n, LOCALE_STORE } from './i18n';

/**
 * Panneaux extraits au #1026, affichés en anglais : wiki des espèces, séance d'entretien,
 * éditeur de décor. Les fiches, consignes et noms venus de `sim/` restent en français pour
 * l'instant (suite de #1026) : seuls les textes du catalogue sont vérifiés ici.
 */
describe('Interface en anglais : panneaux (#1026)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale('en');
  });

  /** Composant `type` rendu, entrées appliquées. */
  function render<T>(
    type: Type<T>,
    inputs: Readonly<Record<string, unknown>> = {},
  ): ComponentFixture<T> {
    const fixture = TestBed.createComponent(type);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture;
  }

  /** Textes des éléments `selector` de `root`, sans les blancs des bords. */
  function texts(root: HTMLElement, selector: string): (string | undefined)[] {
    return [...root.querySelectorAll(selector)].map((el) => el.textContent?.trim());
  }

  it('wiki des espèces : bouton, titre, recherche et groupes de la liste', () => {
    const fixture = render(SpeciesWiki);
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector<HTMLButtonElement>('[data-wiki-toggle]');
    expect(toggle?.getAttribute('aria-label')).toBe('Species wiki');
    toggle?.click();
    fixture.detectChanges();
    expect(root.querySelector('h2')?.textContent?.trim()).toBe('Species wiki');
    expect(root.querySelector('input[type="search"]')?.getAttribute('placeholder')).toBe(
      'Common or scientific name',
    );
    expect(texts(root, '.species-wiki__group')).toEqual([
      'In the tank',
      'Can be added here',
      'Guides',
    ]);
    expect(root.querySelector('[data-wiki-beginner-guide]')?.textContent?.trim()).toBe(
      "Beginner's guide",
    );
  });

  it('wiki des espèces : intitulés de la fiche et bouton de retour', () => {
    const fixture = render(SpeciesWiki);
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('[data-wiki-toggle]')?.click();
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('[data-wiki-species]')?.click();
    fixture.detectChanges();
    expect(texts(root, 'h4.species-wiki__section')).toEqual([
      'Compared with the tank',
      'Needs',
      'Feeding',
      'Tank mates',
    ]);
    expect(root.querySelector('[data-wiki-back]')?.textContent?.trim()).toBe('Back to the list');
    expect(root.querySelector('[data-wiki-compare] dd')?.textContent?.trim()).toMatch(/^Tank: /);
  });

  it('séance d’entretien : compteur, boutons et bilan', () => {
    const fixture = render(CareSessionPanel, { session: startCareSession() });
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.care-session__count')?.textContent?.trim()).toBe('Step 1 of 5');
    expect(root.querySelector('[data-care-done]')?.textContent?.trim()).toBe('Step done');
    expect(root.querySelector('[data-care-skip]')?.textContent?.trim()).toBe('Skip');
    expect(root.querySelector('[data-care-close]')?.getAttribute('aria-label')).toBe(
      'Pause the session (it will resume at this step)',
    );
    const done: CareSession = { step: 'bilan', outcomes: { vitres: 'fait' } };
    fixture.componentRef.setInput('session', done);
    fixture.detectChanges();
    expect(root.querySelector('.care-session__count')?.textContent?.trim()).toBe(
      'Session complete',
    );
    const lines = texts(root, '[data-care-summary] li');
    expect(lines[0]).toMatch(/: done$/);
    expect(lines.slice(1).every((line) => line?.endsWith(': skipped'))).toBe(true);
    expect(root.querySelector('[data-care-close]')?.textContent?.trim()).toBe('Finish the session');
  });

  it('éditeur de décor : titre, outils, pose, compteur, dimensions et consigne', () => {
    const fixture = render(DecorEditor, { tool: 'rock', count: 3, dimensions: DEFAULT_TANK });
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h2')?.textContent?.trim()).toBe('Editing the decor');
    expect(root.querySelector('[data-tool="select"]')?.textContent?.trim()).toBe('Select');
    expect(root.querySelector('[data-pose="gauche"]')?.getAttribute('aria-label')).toBe(
      'Turn by −15°',
    );
    expect(root.querySelector('[data-decor-count]')?.textContent?.trim()).toBe(
      `3 / ${MAX_DECOR_ITEMS} items`,
    );
    expect(root.querySelector('legend')?.textContent?.trim()).toBe('Tank size');
    expect(root.querySelector('[data-dimension="width"]')?.getAttribute('aria-label')).toBe(
      'Tank length, in centimetres',
    );
    const hint = root.querySelector('[data-decor-hint]')?.textContent?.trim() ?? '';
    expect(hint).toMatch(/^Click the sand to place: .+\. Inert rock: no effect on the water/);
  });
});
