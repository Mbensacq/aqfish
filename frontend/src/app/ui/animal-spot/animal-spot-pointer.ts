import { animalUnderRay } from '../../sim/animal-spot';
import type { World } from '../../sim/world-types';
import type { AnimalSpotStore } from './animal-spot-store';

/**
 * Intervalle minimal entre deux recherches d'animal au survol, en millisecondes : une
 * recherche parcourt tous les animaux du bac, le survol n'en fait donc pas une par événement.
 */
export const SPOT_PICK_INTERVAL_MS = 50;

/** Déplacement au-delà duquel un toucher est un geste de caméra, pas un toucher d'animal (px). */
export const SPOT_TAP_SLOP_PX = 10;

/**
 * Recherche au survol, au plus une par `SPOT_PICK_INTERVAL_MS` (#999) : la première position
 * est cherchée tout de suite ; celles qui arrivent ensuite dans l'intervalle ne sont pas
 * perdues, la dernière est cherchée à la fin de l'intervalle. Sans cette recherche différée,
 * un pointeur qui s'arrête juste après un mouvement rapide (moins de 50 ms entre deux
 * événements) ne désignait jamais l'animal sous sa position finale.
 */
interface HoverThrottle {
  /** Position du pointeur à l'instant `time` (`event.timeStamp`, ms). */
  move(x: number, y: number, time: number): void;
  /** Oublie la recherche différée (bouton enfoncé, sortie du canvas, désabonnement). */
  cancel(): void;
}

function hoverThrottle(spotAt: (x: number, y: number) => void): HoverThrottle {
  let lastPick = Number.NEGATIVE_INFINITY;
  let pending: { x: number; y: number } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const cancel = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = null;
    pending = null;
  };
  return {
    move(x, y, time) {
      const wait = lastPick + SPOT_PICK_INTERVAL_MS - time;
      if (wait <= 0) {
        cancel();
        lastPick = time;
        spotAt(x, y);
        return;
      }
      pending = { x, y };
      timer ??= setTimeout(() => {
        const last = pending;
        timer = null;
        pending = null;
        lastPick += SPOT_PICK_INTERVAL_MS;
        if (last !== null) {
          spotAt(last.x, last.y);
        }
      }, wait);
    },
    cancel,
  };
}

/** Ce dont le repérage au pointeur a besoin de l'hôte. */
export interface AnimalSpotPorts {
  readonly store: AnimalSpotStore;
  /** Rayon de la caméra sous un point de l'écran (`AquariumView.pickRay`), `null` hors vue. */
  pickRay(
    clientX: number,
    clientY: number,
  ): {
    readonly origin: readonly [number, number, number];
    readonly direction: readonly [number, number, number];
  } | null;
  /** Monde affiché, `null` avant le démarrage. */
  world(): World | null;
  /** Faux pendant l'édition du décor : le survol ne montre aucun cartel. */
  enabled(): boolean;
}

/**
 * Branche le repérage des animaux sur `canvas` (issue #919) : survol à la souris (ou au
 * stylet), toucher bref au doigt. Renvoie le désabonnement. Un bouton enfoncé (geste de
 * caméra, glissement du décor) ne désigne rien.
 */
export function listenAnimalSpot(canvas: HTMLElement, ports: AnimalSpotPorts): () => void {
  let down: { readonly x: number; readonly y: number } | null = null;

  const spotAt = (x: number, y: number): void => {
    const world = ports.world();
    const ray = world !== null && ports.enabled() ? ports.pickRay(x, y) : null;
    const animal =
      world === null || ray === null
        ? null
        : animalUnderRay(world.entities, ray.origin, ray.direction);
    if (animal === null) {
      ports.store.leave();
    } else {
      ports.store.show({ id: animal.id, species: animal.species, clientX: x, clientY: y });
    }
  };
  const hover = hoverThrottle(spotAt);
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      return;
    }
    if (event.buttons !== 0) {
      hover.cancel();
      ports.store.leave();
      return;
    }
    hover.move(event.clientX, event.clientY, event.timeStamp);
  };
  const onDown = (event: PointerEvent): void => {
    down = event.pointerType === 'touch' ? { x: event.clientX, y: event.clientY } : null;
  };
  const onUp = (event: PointerEvent): void => {
    const start = down;
    down = null;
    if (event.pointerType !== 'touch' || start === null) {
      return;
    }
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) <= SPOT_TAP_SLOP_PX) {
      spotAt(event.clientX, event.clientY);
    }
  };
  const onLeave = (): void => {
    hover.cancel();
    ports.store.leave();
  };

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  return () => {
    hover.cancel();
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointerleave', onLeave);
  };
}
