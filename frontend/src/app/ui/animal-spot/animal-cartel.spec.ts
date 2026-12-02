import { TestBed, type ComponentFixture } from '@angular/core/testing';

import type { SpeciesId } from '../../sim/species';
import {
  AnimalCartel,
  CARTEL_BOX_PX,
  CARTEL_MARGIN_PX,
  CARTEL_OFFSET_PX,
  cartelPosition,
} from './animal-cartel';
import { AnimalSpotStore } from './animal-spot-store';

describe('cartelPosition (#919)', () => {
  it('en bas à droite du pointeur', () => {
    expect(cartelPosition(100, 50, 1200, 800)).toEqual({
      left: 100 + CARTEL_OFFSET_PX,
      top: 50 + CARTEL_OFFSET_PX,
    });
  });

  it('ramené dans la fenêtre près des bords, jamais au-delà du bord haut gauche', () => {
    expect(cartelPosition(1190, 790, 1200, 800)).toEqual({
      left: 1200 - CARTEL_BOX_PX.width - CARTEL_MARGIN_PX,
      top: 800 - CARTEL_BOX_PX.height - CARTEL_MARGIN_PX,
    });
    expect(cartelPosition(0, 0, 100, 50)).toEqual({
      left: CARTEL_MARGIN_PX,
      top: CARTEL_MARGIN_PX,
    });
  });
});

describe('AnimalCartel (#919)', () => {
  let fixture: ComponentFixture<AnimalCartel>;
  let store: AnimalSpotStore;
  let sheets: SpeciesId[];

  const cartel = () =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-animal-cartel]');

  beforeEach(async () => {
    fixture = TestBed.createComponent(AnimalCartel);
    store = TestBed.inject(AnimalSpotStore);
    sheets = [];
    fixture.componentInstance.sheetRequested.subscribe((species) => sheets.push(species));
    await fixture.whenStable();
  });

  afterEach(() => {
    store.clear();
  });

  it('rien sans animal désigné', () => {
    expect(cartel()).toBeNull();
  });

  it('nom courant, nom scientifique et lien « Fiche » de l’animal désigné', async () => {
    store.show({ id: 4, species: 'corydora', clientX: 30, clientY: 40 });
    await fixture.whenStable();
    expect(cartel()!.getAttribute('data-animal-id')).toBe('4');
    expect(cartel()!.getAttribute('data-species')).toBe('corydora');
    expect(cartel()!.querySelector('.animal-cartel__name')!.textContent).toContain('Corydora');
    expect(cartel()!.querySelector('.animal-cartel__latin')!.textContent).toContain(
      'Hoplisoma paleatum',
    );
    expect(cartel()!.style.left).toBe(`${30 + CARTEL_OFFSET_PX}px`);
  });

  it('« Fiche » : demande la fiche de l’espèce et efface le cartel', async () => {
    store.show({ id: 4, species: 'neon', clientX: 30, clientY: 40 });
    await fixture.whenStable();
    cartel()!.querySelector<HTMLButtonElement>('[data-action="fiche-animal"]')!.click();
    await fixture.whenStable();
    expect(sheets).toEqual(['neon']);
    expect(cartel()).toBeNull();
  });

  it('pointeur sur le cartel : il reste après que le pointeur a quitté l’animal', async () => {
    store.show({ id: 4, species: 'neon', clientX: 30, clientY: 40 });
    await fixture.whenStable();
    vi.useFakeTimers();
    try {
      store.leave();
      cartel()!.dispatchEvent(new Event('pointerenter'));
      vi.runAllTimers();
      fixture.detectChanges();
      expect(cartel()).not.toBeNull();
      cartel()!.dispatchEvent(new Event('pointerleave'));
      vi.runAllTimers();
      fixture.detectChanges();
      expect(cartel()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
