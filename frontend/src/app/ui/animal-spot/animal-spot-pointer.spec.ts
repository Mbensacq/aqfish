import { createWorld } from '../../sim/world';
import type { World } from '../../sim/world-types';
import { listenAnimalSpot, SPOT_PICK_INTERVAL_MS, SPOT_TAP_SLOP_PX } from './animal-spot-pointer';
import { AnimalSpotStore } from './animal-spot-store';

/** Événement de pointeur (MouseEvent complété : l'environnement de test n'a pas PointerEvent). */
function pointer(
  type: string,
  x: number,
  y: number,
  options: { kind?: string; buttons?: number; time?: number } = {},
): Event {
  const event = new MouseEvent(type, { clientX: x, clientY: y, buttons: options.buttons ?? 0 });
  Object.defineProperty(event, 'pointerType', { value: options.kind ?? 'mouse' });
  Object.defineProperty(event, 'timeStamp', { value: options.time ?? 0 });
  return event;
}

describe('listenAnimalSpot (#919)', () => {
  let canvas: HTMLCanvasElement;
  let store: AnimalSpotStore;
  let world: World | null;
  let enabled: boolean;
  let picks: number;
  let stop: () => void;
  /** Bac de deux néons ; le rayon vise le premier depuis la position (x) de l'écran. */
  let target: World['entities'][number];

  beforeEach(() => {
    vi.useFakeTimers();
    canvas = document.createElement('canvas');
    store = new AnimalSpotStore();
    world = createWorld(7, [{ species: 'neon', count: 2 }], [], [], 'tropical');
    target = world.entities[0]!;
    enabled = true;
    picks = 0;
    // Pointeur à x < 100 : rayon vertical à l'aplomb du premier néon ; sinon, loin du bac.
    stop = listenAnimalSpot(canvas, {
      store,
      pickRay: (x) => {
        picks += 1;
        const above: [number, number, number] = [target.x, target.y + 1, target.z];
        return x < 100 ? { origin: above, direction: [0, -1, 0] } : null;
      },
      world: () => world,
      enabled: () => enabled,
    });
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it('survol à la souris : le cartel montre l’animal visé, au point du pointeur', () => {
    canvas.dispatchEvent(pointer('pointermove', 40, 30));
    expect(store.spot()).toEqual({ id: target.id, species: 'neon', clientX: 40, clientY: 30 });
  });

  it('survol hors de tout animal : le cartel s’efface après un moment', () => {
    canvas.dispatchEvent(pointer('pointermove', 40, 30));
    canvas.dispatchEvent(pointer('pointermove', 400, 30, { time: SPOT_PICK_INTERVAL_MS }));
    expect(store.spot()).not.toBeNull();
    vi.runAllTimers();
    expect(store.spot()).toBeNull();
  });

  it('une recherche au plus par SPOT_PICK_INTERVAL_MS', () => {
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 1000 }));
    canvas.dispatchEvent(
      pointer('pointermove', 41, 30, { time: 1000 + SPOT_PICK_INTERVAL_MS - 1 }),
    );
    expect(picks).toBe(1);
    canvas.dispatchEvent(pointer('pointermove', 42, 30, { time: 1000 + SPOT_PICK_INTERVAL_MS }));
    expect(picks).toBe(2);
  });

  it('pointeur arrêté dans l’intervalle (#999) : sa dernière position est cherchée à la fin', () => {
    // Mouvement rapide : départ loin du bac, arrêt sur le néon 10 ms plus tard.
    canvas.dispatchEvent(pointer('pointermove', 400, 30, { time: 1000 }));
    canvas.dispatchEvent(pointer('pointermove', 200, 30, { time: 1005 }));
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 1010 }));
    expect(picks).toBe(1);
    expect(store.spot()).toBeNull();
    // Fin de l'intervalle ouvert à 1000 : 45 ms après le premier événement retenu (1005).
    vi.advanceTimersByTime(SPOT_PICK_INTERVAL_MS - 6);
    expect(picks).toBe(1);
    vi.advanceTimersByTime(1);
    // Une seule recherche différée, à la dernière position.
    expect(picks).toBe(2);
    expect(store.spot()).toEqual({ id: target.id, species: 'neon', clientX: 40, clientY: 30 });
    vi.advanceTimersByTime(10 * SPOT_PICK_INTERVAL_MS);
    expect(picks).toBe(2);
  });

  it('recherche différée oubliée : bouton enfoncé, sortie du canvas, désabonnement (#999)', () => {
    canvas.dispatchEvent(pointer('pointermove', 400, 30, { time: 1000 }));
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 1010 }));
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 1020, buttons: 1 }));
    vi.advanceTimersByTime(SPOT_PICK_INTERVAL_MS);
    expect(picks).toBe(1);

    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 2000 }));
    canvas.dispatchEvent(pointer('pointermove', 41, 30, { time: 2010 }));
    canvas.dispatchEvent(pointer('pointerleave', 41, 30));
    vi.advanceTimersByTime(SPOT_PICK_INTERVAL_MS);
    expect(picks).toBe(2);

    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 3000 }));
    canvas.dispatchEvent(pointer('pointermove', 41, 30, { time: 3010 }));
    stop();
    vi.advanceTimersByTime(SPOT_PICK_INTERVAL_MS);
    expect(picks).toBe(3);
  });

  it('bouton enfoncé (geste de caméra), édition du décor, bac absent : aucun cartel', () => {
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { buttons: 1 }));
    expect(picks).toBe(0);
    enabled = false;
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 100 }));
    world = null;
    enabled = true;
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 200 }));
    expect(store.spot()).toBeNull();
  });

  it('toucher bref au doigt : le cartel montre l’animal touché', () => {
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { kind: 'touch' }));
    expect(store.spot()).toBeNull();
    canvas.dispatchEvent(pointer('pointerdown', 40, 30, { kind: 'touch' }));
    canvas.dispatchEvent(pointer('pointerup', 42, 31, { kind: 'touch' }));
    expect(store.spot()?.id).toBe(target.id);
  });

  it('glisser du doigt (geste de caméra) : aucun cartel', () => {
    canvas.dispatchEvent(pointer('pointerdown', 40, 30, { kind: 'touch' }));
    canvas.dispatchEvent(pointer('pointerup', 40 + SPOT_TAP_SLOP_PX + 1, 30, { kind: 'touch' }));
    canvas.dispatchEvent(pointer('pointerup', 40, 30, { kind: 'touch' }));
    expect(store.spot()).toBeNull();
    expect(picks).toBe(0);
  });

  it('pointeur sorti du canvas : effacement prévu ; désabonné : plus rien', () => {
    canvas.dispatchEvent(pointer('pointermove', 40, 30));
    canvas.dispatchEvent(pointer('pointerleave', 40, 30));
    vi.runAllTimers();
    expect(store.spot()).toBeNull();
    stop();
    canvas.dispatchEvent(pointer('pointermove', 40, 30, { time: 500 }));
    expect(store.spot()).toBeNull();
  });
});
