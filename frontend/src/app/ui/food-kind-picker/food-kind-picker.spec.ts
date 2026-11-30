import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { FoodKindPicker } from './food-kind-picker';
import { FoodKindStore } from './food-kind-store';

/** Panneau de nourrissage (#892) : ouverture, choix, Échap. */
describe('FoodKindPicker', () => {
  function setup(): { root: HTMLElement; store: FoodKindStore; detect: () => void } {
    const fixture = TestBed.createComponent(FoodKindPicker);
    fixture.detectChanges();
    return {
      root: fixture.nativeElement as HTMLElement,
      store: TestBed.inject(FoodKindStore),
      detect: () => fixture.detectChanges(),
    };
  }

  it('fermé par défaut, paillettes choisies, nom accessible explicite', () => {
    const { root, store } = setup();
    const toggle = root.querySelector<HTMLButtonElement>('[data-food-kind-toggle]')!;
    expect(store.kind()).toBe('paillettes');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toBe('Type de nourriture : Paillettes (changer)');
    expect(root.querySelector('[role="group"]')).toBeNull();
  });

  it('ouvre les neuf types groupés par famille, choisit, referme et rend le focus', () => {
    const { root, store, detect } = setup();
    const toggle = root.querySelector<HTMLButtonElement>('[data-food-kind-toggle]')!;
    toggle.click();
    detect();
    const choices = root.querySelectorAll<HTMLButtonElement>('[data-food-kind]');
    expect([...choices].map((b) => b.dataset['foodKind'])).toEqual([
      'paillettes',
      'granules-flottants',
      'pastilles',
      'granules-coulants',
      'spiruline',
      'legumes',
      'artemias',
      'daphnies',
      'proies',
    ]);
    expect(choices[0].getAttribute('aria-pressed')).toBe('true');
    const proies = root.querySelector<HTMLButtonElement>('[data-food-kind="proies"]')!;
    proies.click();
    detect();
    expect(store.kind()).toBe('proies');
    expect(root.querySelector('[role="group"]')).toBeNull();
    expect(document.activeElement === toggle || !toggle.isConnected).toBe(true);
    expect(toggle.getAttribute('aria-label')).toContain('Proies congelées');
  });

  it('chaque famille a son titre, et chaque type son cartel d’une ligne (#943)', () => {
    const { root, detect } = setup();
    root.querySelector<HTMLButtonElement>('[data-food-kind-toggle]')!.click();
    detect();
    const families = root.querySelectorAll<HTMLElement>('[data-food-family]');
    expect([...families].map((f) => f.dataset['foodFamily'])).toEqual([
      'seche',
      'vegetale',
      'vivante',
    ]);
    expect([...families].map((f) => f.querySelector('p')!.textContent!.trim())).toEqual([
      'Flottante ou coulante',
      'Végétale',
      'Congelée ou vivante',
    ]);
    const sinking = root.querySelector<HTMLButtonElement>('[data-food-kind="granules-coulants"]')!;
    expect(sinking.closest('[data-food-family]')!.getAttribute('data-food-family')).toBe('seche');
    expect(sinking.textContent).toContain('Granulés coulants');
    expect(sinking.textContent).toContain('poissons de fond');
    expect(sinking.getAttribute('aria-label')).toBe('Granulés coulants, pour les poissons de fond');
    expect(sinking.getAttribute('aria-description')).toContain('Coulent aussitôt');
  });

  it('Échap ferme sans changer le choix', () => {
    const { root, store, detect } = setup();
    root.querySelector<HTMLButtonElement>('[data-food-kind-toggle]')!.click();
    detect();
    const panel = root.querySelector<HTMLElement>('[role="group"]')!;
    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    detect();
    expect(root.querySelector('[role="group"]')).toBeNull();
    expect(store.kind()).toBe('paillettes');
  });
});
