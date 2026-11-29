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

  it('ouvre les trois types, choisit, referme et rend le focus', () => {
    const { root, store, detect } = setup();
    const toggle = root.querySelector<HTMLButtonElement>('[data-food-kind-toggle]')!;
    toggle.click();
    detect();
    const choices = root.querySelectorAll<HTMLButtonElement>('[data-food-kind]');
    expect([...choices].map((b) => b.dataset['foodKind'])).toEqual([
      'paillettes',
      'pastilles',
      'proies',
    ]);
    expect(choices[0].getAttribute('aria-pressed')).toBe('true');
    choices[2].click();
    detect();
    expect(store.kind()).toBe('proies');
    expect(root.querySelector('[role="group"]')).toBeNull();
    expect(document.activeElement === toggle || !toggle.isConnected).toBe(true);
    expect(toggle.getAttribute('aria-label')).toContain('Proies congelées');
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
