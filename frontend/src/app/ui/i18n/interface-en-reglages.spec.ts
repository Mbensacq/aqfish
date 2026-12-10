import type { Provider, Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { NO_FISH } from '../../sim/population';
import { MAX_SAVE_LENGTH } from '../../sim/save';
import type { TankListEntry } from '../../sim/tank-list';
import { DEFAULT_WATER_READOUT } from '../../sim/water-quality';
import { AUDIO_CONTEXT_FACTORY } from '../ambient-sound/ambient-sound-state';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { AccessibilitySection } from '../control-panel/accessibility-section';
import { CareSection } from '../control-panel/care-section';
import { DaySection } from '../control-panel/day-section';
import { DecorSection } from '../control-panel/decor-section';
import { DisplaySection } from '../control-panel/display-section';
import { ProductsSection } from '../control-panel/products-section';
import { SaveSection } from '../control-panel/save-section';
import { SimulationSection } from '../control-panel/simulation-section';
import { SoundSection } from '../control-panel/sound-section';
import { TanksSection } from '../control-panel/tanks-section';
import { WaterSection } from '../control-panel/water-section';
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

/**
 * Sections « Bacs » et « Produits » du panneau « Réglages », affichées en anglais (#1032). Les
 * noms d'espèces, de milieux, de modes et d'alertes viennent de `sim/` et restent en français
 * pour l'instant (#1028).
 */
/** Interface en anglais, sans choix de langue mémorisé ; `providers` en plus. */
function useEnglish(providers: Provider[] = []): void {
  TestBed.configureTestingModule({
    providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }, ...providers],
  });
  TestBed.inject(I18n).setLocale('en');
}

describe('Interface en anglais : sections « Bacs » et « Produits » (#1032)', () => {
  beforeEach(() => useEnglish());

  it('« Bacs » : titre, liste, transfert et renommage', () => {
    const fixture = render(TanksSection, {
      tankList: [
        tank(),
        tank({ id: 1, name: 'Bac B', selected: false, selectable: false, mode: 'decor' }),
        // Nom par défaut (celui du milieu) : suit la langue de l'interface (#1110).
        tank({ id: 2, name: 'Bac tropical', selected: false }),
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
    // Milieu et contenu de la ligne traduits (#1110) ; le nom choisi « Bac A » reste tel quel.
    expect(rows[0]?.getAttribute('aria-label')).toBe(
      'Bac A, selected tank, no alert, Tropical tank, 3 animals · 120 L · no pellets',
    );
    expect(rows[0]?.querySelector('.control-panel__sheet-status')?.textContent).toBe(
      'Tropical tank · 3 animals · 120 L · no pellets',
    );
    expect(rows[1]?.getAttribute('aria-label')).toMatch(
      /, decor mode, placed, not selectable yet$/,
    );
    expect(rows[2]?.querySelector('.control-panel__tank-name')?.textContent).toBe('Tropical tank');
    expect(rows[2]?.querySelector('.control-panel__sheet-status')?.textContent).toBe(
      '3 animals · 120 L · no pellets',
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

/** Texte de `selector` dans `root`, blancs retirés. */
function textOf(root: HTMLElement, selector: string): string | undefined {
  return root.querySelector(selector)?.textContent?.trim();
}

/** Valeur de l'attribut `name` de `selector` dans `root`. */
function attrOf(root: HTMLElement, selector: string, name: string): string | null | undefined {
  return root.querySelector(selector)?.getAttribute(name);
}

/**
 * Première moitié des autres sections du panneau, affichées en anglais (#1036). Restent en
 * français, venus de `sim/` (#1028) : gestes et état des soins, force du courant.
 */
describe('Interface en anglais : sections du panneau, première moitié (#1036)', () => {
  beforeEach(() => useEnglish([{ provide: AUDIO_CONTEXT_FACTORY, useValue: null }]));

  it('« Accessibilité », « Soins », « Journée » et « Simulation » : titres et curseurs', () => {
    let root = render(AccessibilitySection).nativeElement as HTMLElement;
    expect(textOf(root, 'legend')).toBe('Accessibility');
    expect(textOf(root, '[data-reduced-motion]')).toBe('Reduce motion');
    expect(frenchLeftovers(root)).toEqual([]);

    root = render(CareSection).nativeElement as HTMLElement;
    expect(textOf(root, '#panneau-soins-titre')).toBe('Care: white spot');
    expect(frenchLeftovers(root)).toEqual([]);

    root = render(DaySection).nativeElement as HTMLElement;
    expect(textOf(root, 'legend')).toBe('Day');
    expect(textOf(root, '.control-panel__label')).toMatch(/^Time \d\d:\d\d$/);
    expect(attrOf(root, '#panneau-heure', 'aria-label')).toBe('Time of day');
    expect(textOf(root, '.control-panel__check')).toBe('Automatic time');
    expect(frenchLeftovers(root)).toEqual([]);

    root = render(SimulationSection).nativeElement as HTMLElement;
    expect(textOf(root, '.control-panel__label')).toMatch(/^Speed /);
    expect(attrOf(root, '#panneau-vitesse', 'aria-label')).toBe('Simulation speed');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Décor » : édition, décor affiché, granulés ; bouton désactivé énuméré en anglais', () => {
    const fixture = render(DecorSection, { decorEditable: true });
    let root = fixture.nativeElement as HTMLElement;
    expect(textOf(root, '#panneau-decor-titre')).toBe('Decor');
    expect(textOf(root, '[data-decor-edit]')).toBe('Edit decor');
    expect(attrOf(root, '[data-decor-edit]', 'aria-label')).toBe('Edit decor');
    expect(textOf(root, '.control-panel__check')).toBe('Show decor');
    expect(textOf(root, '[data-food-style]')).toMatch(/^Pellets: \S+$/);
    expect(attrOf(root, '[data-food-style]', 'aria-label')).toMatch(
      /^Pellets: \S+, change rendering$/,
    );
    expect(frenchLeftovers(root)).toEqual([]);

    root = render(DecorSection, { decorEditable: false }).nativeElement as HTMLElement;
    expect(attrOf(root, '[data-decor-edit]', 'aria-label')).toBe(
      'Edit decor (tropical and coldwater tanks only)',
    );
    expect(attrOf(root, '[data-decor-edit]', 'title')).toBe(
      'Edit decor (tropical and coldwater tanks only)',
    );
  });

  it('« Affichage » : pluie au bassin, note ailleurs, lune, interface, faible capacité', () => {
    let root = render(DisplaySection, { environment: 'bassin' }).nativeElement as HTMLElement;
    expect(textOf(root, 'legend')).toBe('Display');
    expect(textOf(root, '[data-rain]')).toBe('Rain');
    expect(textOf(root, '[data-moon]')).toBe('Moon');
    expect(textOf(root, '[data-hide-interface]')).toBe('Hide the interface');
    expect(textOf(root, '[data-low-capacity]')).toBe('Low-capacity mode');
    expect(textOf(root, '.control-panel__note')).toMatch(/^Simple graphics, smoother /);
    expect(frenchLeftovers(root)).toEqual([]);

    root = render(DisplaySection, { environment: 'tropical' }).nativeElement as HTMLElement;
    expect(textOf(root, '[data-rain-note]')).toBe('It only rains on the pond.');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Son » : case, volume et explication sans Web Audio', () => {
    const root = render(SoundSection).nativeElement as HTMLElement;
    expect(textOf(root, 'legend')).toBe('Sound');
    expect(textOf(root, '[data-ambient-sound]')).toBe('Ambient sounds');
    expect(attrOf(root, '[data-ambient-volume]', 'aria-label')).toBe('Ambient sound volume');
    expect(textOf(root, '#panneau-son-indisponible')).toBe(
      'Sounds unavailable: this browser does not support Web Audio.',
    );
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Sauvegarde » : état, boutons, confirmation, lien de partage', () => {
    const fixture = render(SaveSection, { saveStatus: 'plein', shareLink: 'https://x/#b' });
    let root = fixture.nativeElement as HTMLElement;
    expect(textOf(root, '#panneau-sauvegarde-titre')).toBe('Save');
    expect(textOf(root, '[data-save-status]')).toBe('Browser storage full: aquarium not saved.');
    expect(
      [...root.querySelectorAll('.control-panel__button, .control-panel__edit')].map((b) =>
        b.textContent?.trim(),
      ),
    ).toEqual(['Share this tank', 'Export', 'Import', 'Start over']);
    expect(attrOf(root, '.control-panel__file', 'aria-label')).toBe('Save file to import');
    expect(attrOf(root, '[data-share-link]', 'aria-label')).toBe('Share link');
    expect(frenchLeftovers(root)).toEqual([]);

    root = click(fixture, '[data-restart]');
    expect(textOf(root, '#sauvegarde-recommencer')).toMatch(
      /^The current tank and the whole room /,
    );
    expect(textOf(root, '[data-restart-confirm]')).toBe('Erase and start over');
    expect(textOf(root, '.save-section__confirm button:last-child')).toBe('Cancel');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Sauvegarde » : fichier trop gros refusé, raison en anglais', () => {
    const fixture = render(SaveSection);
    const reasons: string[] = [];
    fixture.componentInstance.importRejected.subscribe((reason) => reasons.push(reason));
    const field = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '.control-panel__file',
    )!;
    Object.defineProperty(field, 'files', { value: [{ size: MAX_SAVE_LENGTH + 1 }] });
    field.dispatchEvent(new Event('change'));
    expect(reasons).toEqual(['file too large (257 KiB, 256 KiB at most)']);
  });

  it('« Eau » : courant, changement d’eau, chauffage, éclairage et lampe', () => {
    const root = render(WaterSection, {
      water: { ...DEFAULT_WATER_READOUT, target: 28, temperature: 25.3 },
    }).nativeElement as HTMLElement;
    expect(textOf(root, '#panneau-eau-titre')).toBe('Water');
    expect(textOf(root, '[data-current]')).toMatch(/^Current: \S+/);
    expect(attrOf(root, '[data-current]', 'aria-label')).toMatch(/, change strength$/);
    expect(textOf(root, '[data-water-change]')).toBe('Change the water');
    expect(attrOf(root, '#panneau-chauffage', 'aria-label')).toBe('Heater setting');
    expect(attrOf(root, '#panneau-chauffage', 'aria-valuetext')).toBe('28,0 °C · water 25,3 °C');
    expect(attrOf(root, '[data-lighting]', 'aria-label')).toBe('Lighting hours per day');
    expect(attrOf(root, '[data-lighting]', 'aria-valuetext')).toBe('8 h per day');
    expect(attrOf(root, '[data-lamp-on]', 'aria-label')).toBe('Lamp switch-on time');
    expect(attrOf(root, '[data-lamp-on]', 'aria-valuetext')).toBe('on at 10:00');
    expect(
      [...root.querySelectorAll('.control-panel__label')].map((l) =>
        l.firstChild?.textContent?.trim(),
      ),
    ).toEqual(['Heater', 'Lighting', 'Lamp']);
    expect(frenchLeftovers(root)).toEqual([]);
  });
});
