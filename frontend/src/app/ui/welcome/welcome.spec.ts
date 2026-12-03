import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { ENVIRONMENT_IDS, type EnvironmentId } from '../../sim/environment';
import type { KeyValueStore } from '../commands-help/commands-help-store';
import { GuidedTour } from './guided-tour';
import { TOUR_TIPS } from './tour-tips';
import { MILIEU_HINTS, Welcome } from './welcome';
import {
  TOUR_PENDING,
  TOUR_STORAGE_KEY,
  WELCOME_SEEN,
  WELCOME_STORAGE_KEY,
  WELCOME_STORE,
  WelcomeState,
} from './welcome-state';

/** Magasin en mémoire. */
class MemoryStore implements KeyValueStore {
  readonly values = new Map<string, string>();
  read(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  write(key: string, value: string): void {
    this.values.set(key, value);
  }
}

@Component({
  imports: [Welcome, GuidedTour],
  template: `<app-welcome (environmentChosen)="chosen.push($event)" /><app-guided-tour />`,
})
class Host {
  readonly chosen: EnvironmentId[] = [];
}

function setup(values: Record<string, string> = {}): { store: MemoryStore; state: WelcomeState } {
  const store = new MemoryStore();
  for (const [key, value] of Object.entries(values)) {
    store.values.set(key, value);
  }
  TestBed.configureTestingModule({ providers: [{ provide: WELCOME_STORE, useValue: store }] });
  return { store, state: TestBed.inject(WelcomeState) };
}

describe('État de l’accueil et des bulles (#917)', () => {
  it('toute première visite : l’accueil s’ouvre, sans bulle', () => {
    const { state } = setup();
    expect(state.startup(true)).toBe(true);
    expect(state.open()).toBe(true);
    expect(state.tip()).toBeNull();
  });

  it('visiteur d’avant l’accueil (guide déjà vu) : ni accueil ni bulles', () => {
    const { state, store } = setup();
    expect(state.startup(false)).toBe(false);
    expect(state.open()).toBe(false);
    expect(state.tip()).toBeNull();
    expect(store.values.size).toBe(0);
  });

  it('accueil déjà passé : il ne s’ouvre plus', () => {
    const { state } = setup({ [WELCOME_STORAGE_KEY]: WELCOME_SEEN });
    expect(state.startup(true)).toBe(false);
    expect(state.open()).toBe(false);
  });

  it('valeur stockée inconnue : l’accueil s’ouvre (seule « vu » compte)', () => {
    const { state } = setup({ [WELCOME_STORAGE_KEY]: 'autre' });
    expect(state.startup(true)).toBe(true);
  });

  it('quitter l’accueil le mémorise et lance la première bulle, en attente', () => {
    const { state, store } = setup();
    state.startup(true);
    state.leave();
    expect(state.open()).toBe(false);
    expect(store.values.get(WELCOME_STORAGE_KEY)).toBe(WELCOME_SEEN);
    expect(store.values.get(TOUR_STORAGE_KEY)).toBe(TOUR_PENDING);
    expect(state.tip()).toBe(0);
  });

  it('quitter un accueil fermé ne fait rien', () => {
    const { state, store } = setup();
    state.leave();
    expect(store.values.size).toBe(0);
    expect(state.tip()).toBeNull();
  });

  it('bulles en attente au démarrage : elles reprennent à la première', () => {
    const { state } = setup({
      [WELCOME_STORAGE_KEY]: WELCOME_SEEN,
      [TOUR_STORAGE_KEY]: TOUR_PENDING,
    });
    expect(state.startup(false)).toBe(false);
    expect(state.tip()).toBe(0);
  });

  it('les trois bulles se suivent, puis la prise en main est finie pour de bon', () => {
    const { state, store } = setup();
    state.startup(true);
    state.leave();
    for (let index = 1; index < TOUR_TIPS.length; index++) {
      state.next();
      expect(state.tip()).toBe(index);
    }
    state.next();
    expect(state.tip()).toBeNull();
    expect(store.values.get(TOUR_STORAGE_KEY)).toBe(WELCOME_SEEN);
    state.next();
    expect(state.tip()).toBeNull();
  });

  it('bulles déjà vues : rouvrir puis quitter l’accueil ne les relance pas', () => {
    const { state } = setup({ [TOUR_STORAGE_KEY]: WELCOME_SEEN });
    state.show();
    state.leave();
    expect(state.tip()).toBeNull();
  });

  it('« Revoir la prise en main » : première bulle, accueil refermé ; rouvrir l’accueil les ferme', () => {
    const { state } = setup({ [TOUR_STORAGE_KEY]: WELCOME_SEEN });
    state.show();
    state.replayTour();
    expect(state.open()).toBe(false);
    expect(state.tip()).toBe(0);
    state.show();
    expect(state.tip()).toBeNull();
    expect(state.open()).toBe(true);
  });

  it('trois bulles : caméra, animal, réglages', () => {
    expect(TOUR_TIPS.map((tip) => tip.id)).toEqual(['camera', 'animal', 'reglages']);
  });

  it('chaque milieu a sa ligne d’explication', () => {
    for (const id of ENVIRONMENT_IDS) {
      expect(MILIEU_HINTS[id].length).toBeGreaterThan(0);
    }
  });
});

describe('Accueil et bulles affichés (#917)', () => {
  let fixture: ComponentFixture<Host>;
  let state: WelcomeState;
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const dialog = (): HTMLElement | null => root().querySelector('[data-welcome]');
  const tour = (): HTMLElement | null => root().querySelector('[data-guided-tour]');

  async function create(): Promise<void> {
    state = setup().state;
    fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
  }

  function press(target: EventTarget, key: string): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  }

  afterEach(() => {
    (fixture.nativeElement as HTMLElement).remove();
  });

  it('fermé : rien d’affiché', async () => {
    await create();
    expect(dialog()).toBeNull();
    expect(tour()).toBeNull();
  });

  it('ouvert : dialogue modal, deux portes, focus sur le dialogue', async () => {
    await create();
    state.startup(true);
    await fixture.whenStable();
    expect(dialog()?.getAttribute('aria-modal')).toBe('true');
    expect(root().querySelectorAll('[data-welcome-door]').length).toBe(2);
    expect(document.activeElement).toBe(dialog());
  });

  it('« Explorer un bac » : les cinq milieux ; en choisir un le transmet et lance les bulles', async () => {
    await create();
    state.startup(true);
    await fixture.whenStable();
    root().querySelector<HTMLElement>('[data-welcome-door="explorer"]')!.click();
    await fixture.whenStable();
    expect(root().querySelectorAll('[data-welcome-milieu]').length).toBe(ENVIRONMENT_IDS.length);
    root().querySelector<HTMLElement>('[data-welcome-milieu="recif"]')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.chosen).toEqual(['recif']);
    expect(dialog()).toBeNull();
    expect(tour()?.getAttribute('data-tour-tip')).toBe('camera');
    expect(document.activeElement).toBe(tour());
  });

  it('« Retour » ramène aux deux portes', async () => {
    await create();
    state.startup(true);
    await fixture.whenStable();
    root().querySelector<HTMLElement>('[data-welcome-door="explorer"]')!.click();
    await fixture.whenStable();
    root().querySelector<HTMLElement>('[data-welcome-back]')!.click();
    await fixture.whenStable();
    expect(root().querySelectorAll('[data-welcome-door]').length).toBe(2);
  });

  it('« Préparer mon futur bac » : le verdict remplace l’accueil ; le fermer quitte l’accueil', async () => {
    await create();
    state.startup(true);
    await fixture.whenStable();
    root().querySelector<HTMLElement>('[data-welcome-door="acheter"]')!.click();
    await fixture.whenStable();
    expect(dialog()).toBeNull();
    expect(root().querySelector('[data-purchase-verdict]')).not.toBeNull();
    root().querySelector<HTMLElement>('[data-purchase-close]')!.click();
    await fixture.whenStable();
    expect(state.open()).toBe(false);
    expect(root().querySelector('[data-purchase-verdict]')).toBeNull();
    expect(fixture.componentInstance.chosen).toEqual([]);
  });

  it('Échap dans l’accueil : on explore le bac affiché ; les touches ne sortent pas du dialogue', async () => {
    await create();
    state.startup(true);
    await fixture.whenStable();
    let reachedDocument = false;
    const listener = (): void => {
      reachedDocument = true;
    };
    document.addEventListener('keydown', listener);
    const event = press(dialog()!, 'Escape');
    document.removeEventListener('keydown', listener);
    await fixture.whenStable();
    expect(event.defaultPrevented).toBe(true);
    expect(reachedDocument).toBe(false);
    expect(state.open()).toBe(false);
    expect(tour()).not.toBeNull();
  });

  it('bulle : rang affiché, « Terminer » sur la dernière, Échap la passe', async () => {
    await create();
    state.replayTour();
    await fixture.whenStable();
    expect(tour()?.textContent).toContain('1/3');
    state.next();
    state.next();
    await fixture.whenStable();
    expect(tour()?.querySelector('[data-tour-next]')?.textContent?.trim()).toBe('Terminer');
    press(tour()!, 'Escape');
    await fixture.whenStable();
    expect(tour()).toBeNull();
  });

  it('« Passer » referme les bulles', async () => {
    await create();
    state.replayTour();
    await fixture.whenStable();
    tour()!.querySelector<HTMLElement>('[data-tour-skip]')!.click();
    await fixture.whenStable();
    expect(tour()).toBeNull();
  });
});
