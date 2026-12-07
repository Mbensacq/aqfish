import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { environmentById } from '../../sim/environment';
import { NO_FISH, type PopulationCounts } from '../../sim/population';
import { possibleSpecies } from '../../sim/possible-species';
import { speciesCatalog } from '../../sim/species-catalog';
import {
  ROOM_LAYOUT_MESSAGE_KEYS,
  supportPlaceLabel,
} from '../aquarium-host/room-layout-controller';
import { createFallbackStore } from '../commands-help/commands-help-store';
import {
  populationSummary,
  POPULATION_FILTERS,
  POPULATION_SORTS,
} from '../control-panel/population-view';
import { PossibleSpeciesList } from '../control-panel/possible-species-list';
import { FeederPanel } from '../dashboard-frame/feeder-panel';
import { JournalPanel } from '../dashboard-frame/journal-panel';
import {
  curveGeometry,
  curveSummary,
  WaterHistoryChart,
} from '../dashboard-frame/water-history-chart';
import { DAY_PHASE_KEYS, DayIndicator } from '../day-indicator/day-indicator';
import { FollowBadge } from '../follow/follow-badge';
import { followLabel, followingText } from '../follow/follow-label';
import { FollowStore } from '../follow/follow-store';
import { FreeCameraPad } from '../free-camera-pad/free-camera-pad';
import { HiddenInterfaceHint } from '../hidden-interface/hidden-interface-hint';
import { HiddenInterfaceState } from '../hidden-interface/hidden-interface-state';
import { LowCapacitySuggestion } from '../render-quality/low-capacity-suggestion';
import { RenderQualityState } from '../render-quality/render-quality-state';
import { EN } from './catalog-en';
import type { MessageKey } from './catalog-fr';
import { HOST_EN } from './catalog-host-en';
import { HOST_FR } from './catalog-host-fr';
import { I18n, LOCALE_STORE } from './i18n';
import { describedJournalEntry } from '../../sim/journal-text';

/** Textes français du catalogue de l'hôte et des restes de `ui/` (#1038), qui changent en anglais. */
const CHANGED = Object.entries(HOST_FR)
  .filter(([key, text]) => text !== HOST_EN[key as keyof typeof HOST_EN])
  .map(([, text]) => text);

/** Textes sans valeur insérée : aucun ne doit être un texte ou un nom accessible affiché. */
const FRENCH_LABELS = new Set<string>(CHANGED.filter((text) => !text.includes('{')));

/** Textes à valeurs insérées, par leur partie fixe la plus longue, cherchée dans chaque texte. */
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

/** Composant `type` rendu, entrées appliquées ; renvoie son élément. */
function render<T>(type: Type<T>, inputs: Readonly<Record<string, unknown>> = {}): HTMLElement {
  const fixture: ComponentFixture<T> = TestBed.createComponent(type);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

function textOf(root: HTMLElement, selector: string): string | undefined {
  return root.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
}

const FEEDER = { stock: 0, capacity: 14, hours: [9, 18], schedule: '09:00 · 18:00', empty: true };

/**
 * Hôte du bac, reste du tableau de bord et petits composants de `ui/`, en anglais (#1038). Les
 * noms d'espèces, de jauges et les raisons venues de `sim/` restent en français (#1028).
 */
describe('Interface en anglais : hôte, tableau de bord, restes de ui/ (#1038)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_STORE, useValue: createFallbackStore(null) }],
    });
    TestBed.inject(I18n).setLocale('en');
  });

  it('le contrôle trouve bien les libellés français (témoin)', () => {
    const root = document.createElement('div');
    root.innerHTML = `<p>Plus tard</p><b title="Courbe sur 24 h : pH">x</b>`;
    expect(frenchLeftovers(root)).toEqual(['Plus tard', 'Courbe sur 24 h :']);
    expect(FRENCH_LABELS.has('Arrêter de suivre')).toBe(true);
  });

  it('distributeur : posé et vide, puis absent', () => {
    let root = render(FeederPanel, { feeder: FEEDER });
    expect(textOf(root, '[data-feeder]')).toBe('Feeder: 0 / 14 portions (empty)');
    expect(textOf(root, '[data-feeder-refill]')).toBe('Refill');
    expect(root.querySelector('[data-feeder-hour="1"]')?.getAttribute('aria-label')).toBe(
      'Time of portion 2',
    );
    expect(frenchLeftovers(root)).toEqual([]);
    root = render(FeederPanel, { feeder: null });
    expect(textOf(root, '[data-feeder]')).toBe('Feeder: none');
    expect(textOf(root, '[data-feeder-install]')).toBe('Install a feeder');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('journal : groupes nommés et date des lignes', () => {
    const entry = { time: 0, kind: 'naissance', detail: 'guppy', count: 2 } as const;
    const texts = describedJournalEntry(entry);
    const line = { kind: 'naissance', group: 'reproduction', day: 3, text: 'x', texts } as const;
    const root = render(JournalPanel, { lines: [line] });
    expect(textOf(root, '.journal__line b')).toBe('Day 3:');
    expect(root.querySelectorAll('[aria-label="Filter the journal"]')).toHaveLength(1);
    // Boutons de présentation et de filtre, texte des lignes : traduits depuis #1054.
    expect(textOf(root, '.journal__line span')).toBe('Day 3: Birth: 2 fry (Guppy)');
    const buttons = [...root.querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(buttons).toEqual(['List', 'By day', 'All', 'Health', 'Breeding', 'Upkeep', 'Alerts']);
  });

  it('mini-courbe : échelle, légende et phrase lue', () => {
    const root = render(WaterHistoryChart, { gauge: 'nitrate' });
    const scale = [...root.querySelectorAll('.curve__scale span')].map((span) => span.textContent);
    expect(scale).toEqual(['-24 h', 'no reading yet', 'now']);
    expect(textOf(root, '.curve__legend')).toBe('Hatching: tolerated range · Line: water change');
    expect(frenchLeftovers(root)).toEqual([]);
    const geometry = curveGeometry([1, 2], [], null, 1);
    expect(curveSummary('ph', 7, geometry, 2, en)).toContain('over the last 24 h');
    expect(curveSummary('ph', 7, geometry, 2, en)).toContain('2 water changes.');
  });

  it('indicateur du moment de la journée', () => {
    const root = render(DayIndicator, { phase: 'crepuscule' });
    expect(root.querySelector('svg')?.getAttribute('aria-label')).toBe('Time of day: dusk');
    expect(Object.values(DAY_PHASE_KEYS).map((key) => EN[key])).toEqual([
      'day',
      'dawn',
      'dusk',
      'night',
    ]);
  });

  it('suivi : bouton, indicateur et « Arrêter de suivre »', () => {
    TestBed.inject(FollowStore).follow('neon');
    const root = render(FollowBadge);
    expect(textOf(root, '.follow-badge__text')).toBe(followingText('neon', en));
    expect(textOf(root, '[data-action="arreter-suivi"]')).toBe('Stop following');
    expect(frenchLeftovers(root)).toEqual([]);
    expect(followLabel('neon', en)).toMatch(/^Follow a /);
    expect(followingText('neon', en)).toMatch(/^Camera: following a /);
  });

  it('caméra libre, interface masquée, faible capacité', () => {
    let root = render(FreeCameraPad);
    expect(root.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe(
      'Free camera movement',
    );
    expect(root.querySelector('[data-free-move="avancer"]')?.getAttribute('title')).toBe('Forward');
    TestBed.inject(HiddenInterfaceState).hintShown.set(true);
    TestBed.inject(HiddenInterfaceState).touch.set(false);
    root = render(HiddenInterfaceHint);
    expect(textOf(root, '[data-hidden-interface-hint]')).toBe('I or Esc to come back');
    TestBed.inject(RenderQualityState).suggested.set(true);
    root = render(LowCapacitySuggestion);
    expect(textOf(root, '.low-capacity-suggestion__title')).toBe('The image is lagging');
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('population : filtres, tris, résumé et espèces encore possibles', () => {
    const labels = [...POPULATION_FILTERS, ...POPULATION_SORTS].map((entry) => EN[entry.label]);
    expect(labels).toContain('In the tank');
    expect(labels).toContain('Adult size');
    const tropical = speciesCatalog('tropical');
    const counts: PopulationCounts = { ...NO_FISH, neon: 1 };
    expect(populationSummary(tropical, counts, en)).toBe('1 animal, 1 species');
    expect(populationSummary(tropical, NO_FISH, en)).toBe('0 animals, 0 species');
    const bounds = Object.fromEntries(
      Object.keys(NO_FISH).map((id) => [id, 20]),
    ) as unknown as PopulationCounts;
    const entries = possibleSpecies({
      liters: 300,
      population: [],
      species: environmentById('tropical').species,
      bounds,
    });
    const root = render(PossibleSpeciesList, { entries });
    expect(textOf(root, '[data-possible-toggle]')).toMatch(
      /^Species still possible \(\d+ of \d+\)$/,
    );
  });

  it('hôte : refus du catalogue « Bacs et meubles » et place d’un bac', () => {
    for (const key of Object.values(ROOM_LAYOUT_MESSAGE_KEYS)) {
      expect(EN[key], key).not.toBe(HOST_FR[key as keyof typeof HOST_FR]);
    }
    const rack = { id: 1, kind: 'etagere-animalerie', x: 0, z: 0, quarter: 0 } as const;
    expect(supportPlaceLabel(rack, 2, en)).toMatch(/, level 3$/);
  });
});
