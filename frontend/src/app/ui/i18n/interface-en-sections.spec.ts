import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { NO_FISH, type PopulationCounts } from '../../sim/population';
import type { QuarantineView } from '../../sim/quarantine';
import { speciesCatalog, SPECIES_LABELS } from '../../sim/species-catalog';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { EnvironmentSection } from '../control-panel/environment-section';
import {
  PopulationSection,
  speciesCountLabel,
  speciesSliderLabel,
  speciesStepLabel,
} from '../control-panel/population-section';
import { QuarantineSection } from '../control-panel/quarantine-section';
import { RoomSection } from '../control-panel/room-section';
import { settingsSummaries, type SettingsSummaryState } from '../control-panel/settings-summaries';
import { SpeciesSheet } from '../control-panel/species-sheet';
import { EN } from './catalog-en';
import type { MessageKey } from './catalog-fr';
import { SECTIONS_EN } from './catalog-sections-en';
import { SECTIONS_FR } from './catalog-sections-fr';
import { I18n, LOCALE_STORE } from './i18n';

/** Textes français du catalogue des sections, seconde moitié (#1037), qui changent en anglais. */
const CHANGED = Object.entries(SECTIONS_FR)
  .filter(([key, text]) => text !== SECTIONS_EN[key as keyof typeof SECTIONS_EN])
  .map(([, text]) => text);

/** Textes sans valeur insérée : aucun ne doit être un texte ou un nom accessible affiché. */
const FRENCH_LABELS = new Set<string>(CHANGED.filter((text) => !text.includes('{')));

/**
 * Textes à valeurs insérées, par leur partie fixe la plus longue (« Filtre neuf : efficace à »),
 * cherchée dans chaque texte ; les parties trop courtes (« animaux ») se retrouvent dans les
 * textes de `sim/`, encore français, et ne sont pas cherchées.
 */
const FRENCH_PIECES = CHANGED.filter((text) => text.includes('{'))
  .map((text) =>
    text
      .split(/\{\w+\}/)
      .map((piece) => piece.trim())
      .reduce((longest, piece) => (piece.length > longest.length ? piece : longest), ''),
  )
  .filter((piece) => piece.length >= 8);

/** Attributs lus ou affichés : leur valeur ne doit pas être un libellé français. */
const TEXT_ATTRIBUTES = ['aria-label', 'aria-description', 'aria-valuetext', 'title'];

/** Textes affichés de `root` (nœuds de texte, blancs retirés) et valeurs de ses attributs lus. */
function shownTexts(root: HTMLElement): string[] {
  const found: string[] = [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    found.push(node.textContent?.trim() ?? '');
  }
  for (const element of [root, ...root.querySelectorAll('*')]) {
    for (const name of TEXT_ATTRIBUTES) {
      found.push(element.getAttribute(name)?.trim() ?? '');
    }
  }
  return found.filter((text) => text !== '');
}

/** Libellés français du catalogue trouvés dans `root` (textes et attributs). */
function frenchLeftovers(root: HTMLElement): string[] {
  const texts = shownTexts(root);
  return [
    ...texts.filter((text) => FRENCH_LABELS.has(text)),
    ...FRENCH_PIECES.filter((piece) => texts.some((text) => text.includes(piece))),
  ];
}

/** Traduction anglaise, sans service : pour les fonctions de libellé. */
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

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

function textOf(root: HTMLElement, selector: string): string | undefined {
  return root.querySelector(selector)?.textContent?.trim();
}

function attrOf(root: HTMLElement, selector: string, name: string): string | null | undefined {
  return root.querySelector(selector)?.getAttribute(name);
}

/** Clique `selector` dans `fixture`, puis met la vue à jour. */
function click(fixture: ComponentFixture<unknown>, selector: string): HTMLElement {
  const root = fixture.nativeElement as HTMLElement;
  root.querySelector<HTMLElement>(selector)?.click();
  fixture.detectChanges();
  return root;
}

const POPULATION: PopulationCounts = { ...NO_FISH, neon: 3 };
const MAX: PopulationCounts = Object.fromEntries(
  Object.keys(NO_FISH).map((id) => [id, 20]),
) as unknown as PopulationCounts;

const QUARANTINE: QuarantineView = {
  tanks: [{ id: 2, name: 'Bac B', species: ['neon'], sick: 2, filter: 40, treating: false }],
  sickHere: 0,
};

/**
 * Sections du panneau « Réglages », seconde moitié, affichées en anglais (#1037). Les noms
 * d'espèces, de milieux, de meubles et de traitements viennent de `sim/` et restent en français
 * pour l'instant (#1028).
 */
describe('Interface en anglais : sections du panneau, seconde moitié (#1037)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale('en');
  });

  it('le contrôle trouve bien les libellés français (témoin)', () => {
    const root = document.createElement('div');
    root.innerHTML = `<p>Bacs et meubles</p><b title="Filtre neuf : efficace à 40 %">x</b>`;
    expect(frenchLeftovers(root)).toEqual(['Bacs et meubles', 'Filtre neuf : efficace à']);
  });

  it('« Environnement » : lieu, forme et saisons du bassin', () => {
    let root = render(EnvironmentSection, { environment: 'bassin' }).nativeElement as HTMLElement;
    expect(textOf(root, 'legend')).toBe('Environment');
    expect(textOf(root, 'label[for="panneau-environnement"]')).toBe('Place');
    expect(attrOf(root, '#panneau-environnement', 'aria-label')).toBe('Environment');
    expect(attrOf(root, '[data-pond-shape]', 'aria-label')).toBe('Pond shape');
    expect(textOf(root, '[data-pond-seasons]')).toBe('Seasons');
    expect(attrOf(root, '[data-pond-seasons] input', 'aria-label')).toBe('Pond seasons');
    expect(frenchLeftovers(root)).toEqual([]);

    root = render(EnvironmentSection, { environment: 'tropical' }).nativeElement as HTMLElement;
    expect(textOf(root, '[data-room]')).toBe('Show the room');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Population » : tuiles, compteurs, fiche ouverte et suivi', () => {
    const fixture = render(PopulationSection, { population: POPULATION, populationMax: MAX });
    let root = fixture.nativeElement as HTMLElement;
    expect(textOf(root, 'legend')).toBe('Population');
    expect(attrOf(root, '.population__filters', 'aria-label')).toBe('Filter species');
    expect(textOf(root, '.population__sort')).toMatch(/^Sort by/);
    expect(textOf(root, '[data-sheet-toggle="neon"]')).toBe('Sheet');
    expect(attrOf(root, '[data-sheet-toggle="neon"]', 'aria-label')).toMatch(/^Sheet: /);
    expect(textOf(root, '[data-follow-species="neon"]')).toBe('Follow');
    expect(attrOf(root, '[data-count-slider="neon"]', 'aria-label')).toMatch(
      /^Slider for the number of /,
    );
    expect(frenchLeftovers(root)).toEqual([]);

    root = click(fixture, '[data-sheet-toggle="neon"]');
    expect(textOf(root, '.species-sheet__title')).toMatch(/^Sheet: /);
    expect(textOf(root, '[data-sheet-close]')).toBe('Close the sheet');
  });

  it('« Population » : maximum permis lu par un curseur réduit (#204)', () => {
    const fixture = render(PopulationSection, {
      population: { ...NO_FISH, neon: 8 },
      populationMax: { ...NO_FISH, neon: 20 },
    });
    expect(attrOf(fixture.nativeElement, '[data-count-slider="neon"]', 'aria-valuetext')).toBe(
      '8 neon tetras, maximum allowed: 20',
    );
  });

  it.each([
    [0, '0 neon tetras'],
    [1, '1 neon tetra'],
    [2, '2 neon tetras'],
  ])('« Population » : curseur à %i, nom accordé en anglais (#1437)', (neon, expected) => {
    const fixture = render(PopulationSection, {
      population: { ...NO_FISH, neon },
      populationMax: { ...NO_FISH, neon: 40 },
    });
    expect(attrOf(fixture.nativeElement, '[data-count-slider="neon"]', 'aria-valuetext')).toBe(
      expected,
    );
  });

  it('« Population » : messages d’un milieu sans espèce ou d’un filtre vide', () => {
    const fixture = render(PopulationSection, { population: NO_FISH, populationMax: MAX });
    const root = click(fixture, '[data-population-filter="bac"]');
    expect(textOf(root, '[data-population-none]')).toBe('No species matches this filter.');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('libellés des compteurs : sans élision ni genre en anglais', () => {
    expect(speciesCountLabel('axolotl', en)).toBe('Number of axolotls');
    expect(speciesSliderLabel('neon', en)).toBe('Slider for the number of neon tetras');
    expect(speciesStepLabel('neon', 1, en)).toBe('Add one neon tetra');
    expect(speciesStepLabel('neon', -1, en)).toBe('Remove one neon tetra');
    const labels = { ...SPECIES_LABELS, neon: { ...SPECIES_LABELS.neon, feminine: true } };
    expect(speciesStepLabel('neon', 1, en, labels)).toBe('Add one néon');
  });

  it('« Fiche » seule : titre et fermeture', () => {
    const root = render(SpeciesSheet, {
      entry: speciesCatalog('tropical').find((entry) => entry.species === 'neon'),
    }).nativeElement as HTMLElement;
    expect(textOf(root, '.species-sheet__title')).toMatch(/^Sheet: Néon/);
    expect(textOf(root, '[data-sheet-close]')).toBe('Close the sheet');
  });

  it('« Quarantaine » : bac, malades, soins, amorce, filtre et retour', () => {
    const root = render(QuarantineSection, { quarantine: QUARANTINE }).nativeElement as HTMLElement;
    expect(textOf(root, '.control-panel__label')).toBe('Quarantine tank');
    expect(textOf(root, '[data-quarantine-tank] option')).toBe('Bac B (2 sick)');
    expect(attrOf(root, '[data-quarantine-treatment]', 'aria-label')).toMatch(/^Quarantine: /);
    expect(textOf(root, '[data-quarantine-starter]')).toBe('Bacteria');
    expect(attrOf(root, '[data-quarantine-starter]', 'aria-label')).toBe(
      'Bac B: add a dose of nitrifying bacteria starter',
    );
    expect(textOf(root, '[data-quarantine-filter]')).toBe('New filter: 40 % effective');
    expect(textOf(root, '[data-quarantine-return]')).toBe('Bring back to the shown tank');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('« Bacs et meubles » : ajout, liste, statut et confirmation du retrait', () => {
    const fixture = render(RoomSection, {
      roomCatalog: {
        tanks: [
          { id: 0, name: 'Bac A', animals: 1, shown: true, on: null },
          { id: 1, name: 'Bac B', animals: 3, shown: false, on: 'Meuble bas' },
          { id: 2, name: 'Bac C', animals: 0, shown: false, on: null },
        ],
        supports: [{ id: 5, name: 'Meuble bas', occupied: true }],
        message: null,
      },
    });
    let root = fixture.nativeElement as HTMLElement;
    expect(textOf(root, 'legend')).toBe('Tanks and furniture');
    expect(textOf(root, '[data-add-tank]')).toBe('Add the tank');
    expect(textOf(root, '[data-new-tank-support] option')).toBe('The floor');
    expect(attrOf(root, 'ul', 'aria-label')).toBe('Tanks in the room');
    const status = [...root.querySelectorAll('.control-panel__sheet-status')].map((node) =>
      node.textContent?.trim(),
    );
    expect(status).toEqual(['shown, 1 animal', 'placed on Meuble bas, 3 animals', 'stored, empty']);
    expect(attrOf(root, '[data-room-tank="1"] [data-remove-tank]', 'aria-label')).toBe(
      'Remove Bac B',
    );
    expect(frenchLeftovers(root)).toEqual([]);

    root = click(fixture, '[data-room-tank="1"] [data-remove-tank]');
    expect(textOf(root, '[data-confirm-remove]')).toBe('Remove with 3 animals');
    expect(attrOf(root, '[data-room-tank="1"] [role="group"]', 'aria-label')).toBe(
      'Confirm removal',
    );
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('résumés des catégories sur téléphone, en anglais', () => {
    const state: SettingsSummaryState = {
      environment: 'bassin',
      tankCount: 1,
      animals: 1,
      temperature: 18.2,
      current: 'coupe',
      ichCount: 2,
      treating: false,
      decorVisible: false,
      rain: true,
      speed: 1,
      hour: 9,
      clockRunning: false,
      soundOn: true,
      volume: 0.5,
      reducedMotion: true,
      saveStatus: 'plein',
    };
    const summaries = settingsSummaries(state, en);
    expect(summaries).toMatchObject({
      population: '1 animal',
      eau: 'Water at 18 °C',
      soins: '2 animals to treat',
      decor: 'Decor hidden',
      affichage: 'Rain on the pond',
      son: 'On, volume 50 %',
      accessibilite: 'Reduced motion',
      sauvegarde: 'Storage full',
    });
    expect(summaries.temps).toMatch(/, time frozen$/);
    expect(settingsSummaries({ ...state, animals: 0, saveStatus: null }, en)).toMatchObject({
      population: 'No animals',
      sauvegarde: 'Saving disabled',
    });
  });
});
