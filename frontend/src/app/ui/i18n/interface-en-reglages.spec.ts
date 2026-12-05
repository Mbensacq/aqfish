import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { NO_FISH } from '../../sim/population';
import type { TankListEntry } from '../../sim/tank-list';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { ProductsSection } from '../control-panel/products-section';
import { TanksSection } from '../control-panel/tanks-section';
import { CONTROL_EN } from './catalog-control-en';
import { CONTROL_FR } from './catalog-control-fr';
import { I18n, LOCALE_STORE } from './i18n';

/**
 * Textes français du catalogue des sections du panneau (#1032) qui changent en anglais, sans
 * valeur insérée : aucun ne doit rester affiché, ni en texte ni en nom accessible.
 */
const FRENCH_LABELS = new Set<string>(
  Object.entries(CONTROL_FR)
    .filter(
      ([key, text]) => !text.includes('{') && text !== CONTROL_EN[key as keyof typeof CONTROL_EN],
    )
    .map(([, text]) => text),
);

/** Attributs lus ou affichés : leur valeur ne doit pas être un libellé français. */
const TEXT_ATTRIBUTES = ['aria-label', 'aria-description', 'title', 'placeholder', 'alt'];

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

/** Ligne de la liste des bacs : bac sélectionné du bac tropical, sans alerte. */
function tank(overrides: Partial<TankListEntry> = {}): TankListEntry {
  return {
    id: 0,
    name: 'Bac A',
    environment: 'tropical',
    environmentName: 'Bac tropical',
    liters: 120,
    animals: 3,
    hunger: null,
    pelletFed: 0,
    mode: 'soins',
    worst: null,
    selected: true,
    selectable: true,
    ...overrides,
  };
}

/**
 * Sections « Bacs » et « Produits » du panneau « Réglages », affichées en anglais (#1032). Les
 * noms d'espèces, de milieux, de modes et d'alertes viennent de `sim/` et restent en français
 * pour l'instant (#1028).
 */
describe('Interface en anglais : sections « Bacs » et « Produits » (#1032)', () => {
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

  /** Clique `selector` dans `fixture`, puis met la vue à jour. */
  function click(fixture: ComponentFixture<unknown>, selector: string): HTMLElement {
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLElement>(selector)?.click();
    fixture.detectChanges();
    return root;
  }

  it('« Bacs » : titre, liste, transfert et renommage', () => {
    const fixture = render(TanksSection, {
      tankList: [
        tank(),
        tank({ id: 1, name: 'Bac B', selected: false, selectable: false, mode: 'decor' }),
      ],
      population: { ...NO_FISH, neon: 3 },
    });
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('#panneau-bacs-titre')?.textContent?.trim()).toBe('Tanks');
    expect(root.querySelector('[data-care-mode-toggle]')?.textContent?.trim()).toMatch(
      /^Mode: \S+/,
    );
    expect(root.querySelector('[data-care-mode-toggle]')?.getAttribute('aria-label')).toMatch(
      /^Mode of the shown tank: .+\. Change mode$/,
    );
    expect(root.querySelector('.control-panel__tanks')?.getAttribute('aria-label')).toBe(
      'Tank list',
    );
    const rows = [...root.querySelectorAll('.control-panel__tank')];
    expect(rows[0]?.getAttribute('aria-label')).toMatch(
      /^Bac A, selected tank, no alert, Bac tropical, \d/,
    );
    expect(rows[1]?.getAttribute('aria-label')).toMatch(
      /, decor mode, placed, not selectable yet$/,
    );
    expect(rows[1]?.querySelector('.control-panel__sheet-status')?.textContent).toMatch(
      / · decor · placed$/,
    );
    expect(root.querySelector('[data-transfer]')?.textContent?.trim()).toBe('Move with the net');
    expect(root.querySelector('[data-rename]')?.textContent?.trim()).toBe('Rename');
    expect(
      [...root.querySelectorAll('.control-panel__label')].map((l) => l.textContent?.trim()),
    ).toEqual(['Animal', 'To', 'Tank', 'New name']);
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Bacs » : confirmation du passage en mode décor, puis du retour en soins', () => {
    const fixture = render(TanksSection, { tankList: [tank()] });
    let root = click(fixture, '[data-care-mode-toggle]');
    expect(root.querySelector('#care-mode-title')?.textContent?.trim()).toBe(
      'Switch to decor mode?',
    );
    expect(root.querySelector('#care-mode-text')?.textContent?.trim()).toMatch(
      /^"Bac A" becomes a purely visual aquarium: /,
    );
    expect(root.querySelector('[data-care-mode-confirm-yes]')?.textContent?.trim()).toBe(
      'Switch to decor mode',
    );
    expect(frenchLeftovers(root)).toEqual([]);

    root = click(
      render(TanksSection, { tankList: [tank({ mode: 'decor' })], careMode: 'decor' }),
      '[data-care-mode-toggle]',
    );
    expect(root.querySelector('#care-mode-title')?.textContent?.trim()).toBe('Back to care mode?');
    expect(root.querySelector('[data-care-mode-confirm-yes]')?.textContent?.trim()).toBe(
      'Back to care mode',
    );
    expect(
      root.querySelector('[data-care-mode-confirm] button:last-child')?.textContent?.trim(),
    ).toBe('Cancel');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Bacs » : sans bac sélectionné, la confirmation parle de « this tank »', () => {
    const fixture = render(TanksSection);
    const root = click(fixture, '[data-care-mode-toggle]');
    expect(root.querySelector('#care-mode-text')?.textContent?.trim()).toMatch(/^"this tank" /);
  });

  it('« Bacs » : quarantaine proposée dès un malade', () => {
    const root = render(TanksSection, {
      quarantine: { tanks: [], sickHere: 1 },
    }).nativeElement as HTMLElement;
    const install = root.querySelector('[data-quarantine-install]');
    expect(install?.textContent?.trim()).toBe('Quarantine');
    expect(install?.getAttribute('aria-label')).toBe('Set up a quarantine tank');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Produits » : titre, boutons, infobulles et feuilles de catappa', () => {
    const root = render(ProductsSection).nativeElement as HTMLElement;
    expect(root.querySelector('#panneau-produits-titre')?.textContent?.trim()).toBe('Products');
    expect(
      [...root.querySelectorAll('.control-panel__edit')].map((b) => b.textContent?.trim()),
    ).toEqual(['Bacteria', 'Tap', 'Dechlorinate', 'Binder', 'Carbon', 'pH −', 'pH +']);
    expect(root.querySelector('[data-untreated-tap]')?.getAttribute('aria-label')).toBe(
      'Untreated tap water',
    );
    expect(root.querySelector('[data-ph-regulator="1"]')?.getAttribute('title')).toBe(
      'At most 0.3 pH per day: sudden changes stress the animals (game approximation).',
    );
    expect(root.querySelector('#panneau-catappa')?.textContent?.trim()).toBe('Catappa leaves');
    expect(root.querySelector('[data-catappa-note]')?.textContent?.trim()).toBe(
      'Simplified effect: does not replace a pH test.',
    );
    expect(
      [...root.querySelectorAll('.control-panel__step')].map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Remove a catappa leaf', 'Add a catappa leaf']);
    expect(frenchLeftovers(root)).toEqual([]);
  });
});
