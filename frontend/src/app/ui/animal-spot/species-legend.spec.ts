import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { NO_FISH, type PopulationCounts } from '../../sim/population';
import type { SpeciesId } from '../../sim/species';
import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { legendEntries, showSpeciesLabel, SpeciesLegend } from './species-legend';

/** Texte de référence (français) d'une clé du catalogue. */
const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);

const counts = (values: Partial<Record<SpeciesId, number>>): PopulationCounts => ({
  ...NO_FISH,
  ...values,
});

describe('legendEntries (#919)', () => {
  it('espèces présentes seulement, dans l’ordre du catalogue, avec leur effectif', () => {
    const entries = legendEntries(counts({ corydora: 4, neon: 12 }), fr);
    expect(entries.map((entry) => [entry.species, entry.count])).toEqual([
      ['neon', 12],
      ['corydora', 4],
    ]);
    expect(entries[0]!.scientificName).toBe('Paracheirodon innesi');
  });

  it('bac vide : aucune ligne', () => {
    expect(legendEntries(NO_FISH, fr)).toEqual([]);
  });
});

describe('showSpeciesLabel (#919)', () => {
  it('singulier avec l’article du genre, pluriel avec l’effectif', () => {
    expect(showSpeciesLabel('neon', 1, fr)).toBe('Montrer le néon');
    expect(showSpeciesLabel('cerise', 1, fr)).toBe('Montrer la crevette cerise');
    expect(showSpeciesLabel('neon', 12, fr)).toBe('Montrer les 12 néons');
  });
});

describe('SpeciesLegend (#919)', () => {
  let fixture: ComponentFixture<SpeciesLegend>;
  let requested: SpeciesId[];

  const root = () => fixture.nativeElement as HTMLElement;
  const toggle = () => root().querySelector<HTMLButtonElement>('[data-legend-toggle]')!;
  const entry = (species: SpeciesId) =>
    root().querySelector<HTMLButtonElement>(`[data-legend-species="${species}"]`);
  const count = (species: SpeciesId) =>
    entry(species)?.querySelector('[data-legend-count]')?.textContent?.trim();

  beforeEach(async () => {
    fixture = TestBed.createComponent(SpeciesLegend);
    requested = [];
    fixture.componentInstance.highlightRequested.subscribe((species) => requested.push(species));
    fixture.componentRef.setInput('population', counts({ neon: 12, corydora: 4 }));
    await fixture.whenStable();
  });

  it('repliée par défaut ; le bouton la déplie et la replie', async () => {
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(entry('neon')).toBeNull();
    toggle().click();
    await fixture.whenStable();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(entry('neon')).not.toBeNull();
    toggle().click();
    await fixture.whenStable();
    expect(entry('neon')).toBeNull();
  });

  it('compte juste après ajout et retrait', async () => {
    toggle().click();
    await fixture.whenStable();
    expect(count('neon')).toBe('12');
    fixture.componentRef.setInput('population', counts({ neon: 13, corydora: 0, guppy: 1 }));
    await fixture.whenStable();
    expect(count('neon')).toBe('13');
    expect(entry('corydora')).toBeNull();
    expect(count('guppy')).toBe('1');
    expect(entry('guppy')!.getAttribute('aria-label')).toBe('Montrer le guppy');
  });

  it('un clic sur une espèce demande la mise en évidence de ses individus', async () => {
    toggle().click();
    await fixture.whenStable();
    entry('corydora')!.click();
    expect(requested).toEqual(['corydora']);
  });

  it('bac vide : le dit', async () => {
    fixture.componentRef.setInput('population', NO_FISH);
    toggle().click();
    await fixture.whenStable();
    expect(root().textContent).toContain('Aucun animal dans le bac.');
  });
});
