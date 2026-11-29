import { environmentWater } from './environment';
import { glassTapActive, stressGlassTapInPlace, tapGlass, type GlassTapPoint } from './glass-tap';
import type { Entity, Mutable, MutableWorld, World } from './world-types';

/**
 * Tapotement sur la vitre du bac (issue #905, `sim/glass-tap.ts`), côté monde : pose du
 * tapotement, stress des tapotements répétés et retrait de l'état fini.
 */

/** Vrai si le lieu a des vitres : tout bac sauf le bassin (berges de terre). */
export function worldHasGlass(world: Pick<World, 'environment'>): boolean {
  return world.environment !== 'bassin';
}

/**
 * Tapotement sur la vitre au point `tap`, au temps courant du monde, **en modifiant** `world`
 * (`tapGlass`). Renvoie le nombre d'animaux qui sursautent ; sans effet (0) sur un lieu sans
 * vitre ou pour un point non fini.
 */
export function tapWorldGlassInPlace(world: MutableWorld, tap: GlassTapPoint): number {
  if (!worldHasGlass(world)) {
    return 0;
  }
  const state = tapGlass(world.glassTap, world.entities, tap, world.time);
  if (state === undefined || state === world.glassTap) {
    return 0;
  }
  world.glassTap = state;
  return state.startled.length;
}

/**
 * Point d'impact au centre de la vitre avant (z maximal), à mi-hauteur de l'eau : tapotement
 * d'exemple des captures (`tapotement=1`).
 */
export function frontGlassCenter(world: World): GlassTapPoint {
  const water = environmentWater(world);
  return { x: (water.minX + water.maxX) / 2, y: (water.minY + water.maxY) / 2, z: water.maxZ };
}

/**
 * Pas du tapotement, après la santé : stress des tapotements répétés (`stressGlassTapInPlace`),
 * puis retrait de l'état quand il n'agit plus (`glassTapActive`), pour que le monde redevienne
 * celui d'un bac jamais tapoté.
 */
export function stepGlassTapInPlace(world: MutableWorld, dt: number): void {
  const state = world.glassTap;
  if (state === undefined) {
    return;
  }
  stressGlassTapInPlace(world.entities as Mutable<Entity>[], state, world.time, dt);
  if (!glassTapActive(state, world.time)) {
    delete world.glassTap;
  }
}
