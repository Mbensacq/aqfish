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
  let lastPick = Number.NEGATIVE_INFINITY;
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
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      return;
    }
    if (event.buttons !== 0) {
      ports.store.leave();
      return;
    }
    if (event.timeStamp - lastPick < SPOT_PICK_INTERVAL_MS) {
      return;
    }
    lastPick = event.timeStamp;
    spotAt(event.clientX, event.clientY);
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
  const onLeave = (): void => ports.store.leave();

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  return () => {
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointerleave', onLeave);
  };
}
