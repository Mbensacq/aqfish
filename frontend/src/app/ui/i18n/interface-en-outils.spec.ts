import type { Type } from '@angular/core';
import { DOCUMENT } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { NO_FISH } from '../../sim/population';
import { AnimalCartel } from '../animal-spot/animal-cartel';
import { AnimalSpotStore } from '../animal-spot/animal-spot-store';
import { SpeciesLegend } from '../animal-spot/species-legend';
import { BeginnerGuide } from '../beginner-guide/beginner-guide';
import { BeginnerGuideState } from '../beginner-guide/beginner-guide-state';
import { createFallbackStore } from '../commands-help/commands-help-store';
import { EmbedPage } from '../embed/embed-page';
import { FoodKindPicker } from '../food-kind-picker/food-kind-picker';
import { Pharmacy } from '../pharmacy/pharmacy';
import { ALBUM_STORAGE, PhotoAlbum } from '../photo-album/photo-album';
import { ShareOffer } from '../share-offer/share-offer';
import { TOOLS_EN } from './catalog-tools-en';
import { TOOLS_FR } from './catalog-tools-fr';
import { I18n, LOCALE_STORE } from './i18n';

/**
 * Textes français du catalogue des outils (#1030) qui changent en anglais, sans valeur insérée :
 * aucun ne doit rester affiché, ni en texte ni en nom accessible.
 */
const FRENCH_LABELS = new Set<string>(
  Object.entries(TOOLS_FR)
    .filter(([key, text]) => !text.includes('{') && text !== TOOLS_EN[key as keyof typeof TOOLS_EN])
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

/**
 * Outils du bac extraits au #1030, affichés en anglais : pharmacie, album, sélecteur de
 * nourriture, cartel et légende, guide du débutant, offre de partage, module intégrable. Les
 * noms et textes venus de `sim/` restent en français pour l'instant (#1028).
 */
describe('Interface en anglais : outils du bac (#1030)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_STORE, useValue: createFallbackStore(null) },
        { provide: ALBUM_STORAGE, useValue: null },
      ],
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

  it('pharmacie : bouton, titre, sections, tests de l’eau et lien du wiki', () => {
    const fixture = render(Pharmacy);
    const root = click(fixture, '[data-pharmacy-toggle]');
    const toggle = root.querySelector('[data-pharmacy-toggle]');
    expect(toggle?.textContent?.trim()).toBe('Pharmacy');
    expect(toggle?.getAttribute('aria-label')).toBe('Tank pharmacy');
    expect(root.querySelector('h2')?.textContent?.trim()).toBe('Tank pharmacy');
    expect(
      [...root.querySelectorAll('.pharmacy__section')].map((h) => h.textContent?.trim()),
    ).toEqual(['Water tests', 'Products']);
    expect(root.querySelector('[data-water-test] p')?.textContent?.trim()).toBe(
      'Pick a kit: the result arrives after a few seconds of simulation.',
    );
    expect(root.querySelector('[data-pharmacy-wiki]')?.textContent?.trim()).toBe(
      'Products and treatments (wiki)',
    );
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('pharmacie : test en cours, avec le kit et les secondes restantes', () => {
    const fixture = render(Pharmacy, {
      waterTest: {
        kit: 'ph',
        startTick: 0,
        done: false,
        remainingSeconds: 4,
        results: [],
        advice: null,
      },
    });
    const root = click(fixture, '[data-pharmacy-toggle]');
    expect(root.querySelector('[data-water-test] p')?.textContent?.trim()).toMatch(
      /^.+ test in progress: result in 4 s\.$/,
    );
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('album photo : titre, présentation, bouton et album vide', () => {
    const fixture = render(PhotoAlbum);
    fixture.componentInstance.toggle();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h2')?.textContent?.trim()).toBe('Photo album');
    expect(root.querySelector('[data-album-add]')?.textContent?.trim()).toBe('Keep this view');
    expect(root.querySelector('[data-album-empty]')?.textContent?.trim()).toBe('No photos yet.');
    fixture.componentInstance.add(null);
    fixture.detectChanges();
    expect(root.querySelector('[data-album-notice]')?.textContent?.trim()).toBe(
      'Photo failed: the browser could not read the view back.',
    );
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('sélecteur de nourriture : nom du bouton, du panneau et régime de chaque choix', () => {
    const fixture = render(FoodKindPicker);
    const root = click(fixture, '[data-food-kind-toggle]');
    expect(root.querySelector('[data-food-kind-toggle]')?.getAttribute('aria-label')).toMatch(
      /^Food type: .+ \(change\)$/,
    );
    expect(root.querySelector('#food-kind-panel')?.getAttribute('aria-label')).toBe('Food type');
    expect(root.querySelector('[data-food-kind="calcium"]')?.getAttribute('aria-label')).toMatch(
      /, for snails$/,
    );
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('cartel et légende des espèces', () => {
    TestBed.inject(AnimalSpotStore).show({ id: 1, species: 'neon', clientX: 10, clientY: 10 });
    const cartel = render(AnimalCartel).nativeElement as HTMLElement;
    const sheet = cartel.querySelector('[data-action="fiche-animal"]');
    expect(sheet?.textContent?.trim()).toBe('Sheet');
    expect(sheet?.getAttribute('aria-label')).toMatch(/^Sheet: /);
    expect(frenchLeftovers(cartel)).toEqual([]);

    const legend = click(
      render(SpeciesLegend, { population: { ...NO_FISH, neon: 3 } }),
      '[data-legend-toggle]',
    );
    expect(legend.querySelector('[data-species-legend]')?.getAttribute('aria-label')).toBe(
      'Species legend',
    );
    expect(legend.querySelector('.species-legend__hint')?.textContent?.trim()).toBe(
      'Click a species to see where its animals are.',
    );
    expect(legend.querySelector('[data-legend-species]')?.getAttribute('aria-label')).toMatch(
      /^Show the 3 /,
    );
    expect(frenchLeftovers(legend)).toEqual([]);
  });

  it('guide du débutant : titre, présentation, « Pourquoi ? » et avertissement', () => {
    TestBed.inject(BeginnerGuideState).show();
    const root = render(BeginnerGuide).nativeElement as HTMLElement;
    expect(root.querySelector('h2')?.textContent?.trim()).toBe("Beginner's guide");
    expect(root.querySelector('.guide__group')?.textContent?.trim()).toBe('Why?');
    expect(root.querySelector('.guide__in-game b')?.textContent?.trim()).toBe('In the game:');
    expect(root.querySelector('.guide__disclaimer')?.textContent?.trim()).toBe(
      'This game is not veterinary advice: a really sick animal calls for a veterinarian.',
    );
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('offre de partage : texte composé et boutons', () => {
    const offer = { kind: 'offre', environment: 'Reef', animals: 7, tanks: 2 };
    const root = render(ShareOffer, { offer }).nativeElement as HTMLElement;
    expect(root.querySelector('#share-offer-text')?.textContent?.trim()).toBe(
      'Shared aquarium: Reef, 7 animals. Importing it replaces your 2 current tanks; export them first to keep them.',
    );
    expect([...root.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual([
      'Import this aquarium',
      'Ignore',
    ]);
    expect(frenchLeftovers(root)).toEqual([]);
  });

  it('module intégrable : titre du document, lien et mentions', async () => {
    const fixture = render(EmbedPage);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(TestBed.inject(DOCUMENT).title).toBe('Before buying an aquarium - aqfish');
    expect(root.querySelector('[data-embed-open]')?.textContent?.trim()).toBe(
      'Open in aqfish (new tab)',
    );
    expect(root.querySelector('[data-embed-privacy]')?.textContent?.trim()).toContain('no cookies');
  });
});
