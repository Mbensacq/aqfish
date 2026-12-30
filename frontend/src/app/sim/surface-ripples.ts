import { SURFACE_TOUCH } from './air-gulp';

/**
 * Ronds à la surface quand un animal la touche (issue #1326) : montée pour respirer l'air
 * (`sim/air-gulp.ts`) ou granulé gobé alors qu'il flotte encore. Chaque contact laisse un rond
 * bref au point touché, que le rendu dessine (`render/surface-ripple-layer.ts`).
 *
 * L'état (`World.surfaceRipples`) est transitoire, comme le tapotement (`sim/glass-tap.ts`) :
 * absent tant qu'aucun rond n'est actif, retiré après la nage qui suit l'effacement du dernier
 * (`sim/swim-aftermath.ts`, aussi en mode décor), jamais
 * sauvegardé. Il n'agit sur rien : la nage, la faim et l'eau sont celles d'avant, au bit près.
 * Au plus `SURFACE_RIPPLE_CAPACITY` ronds : au-delà, le plus ancien laisse sa place.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Durée d'un rond, en secondes simulées. */
export const SURFACE_RIPPLE_SECONDS = 0.9;
/** Nombre maximal de ronds actifs en même temps. */
export const SURFACE_RIPPLE_CAPACITY = 8;
/**
 * Marge sous la limite haute de nage dans laquelle un demi-tour de la montée compte comme un
 * contact (le poisson a pu bouger d'un pas depuis le test de `nextGulpAscent`), en mètres.
 */
export const GULP_TOUCH_MARGIN = 2 * SURFACE_TOUCH;

/** Un contact avec la surface : point touché (m, repère du bac) et instant (s simulées). */
export interface SurfaceRipple {
  readonly x: number;
  readonly z: number;
  readonly at: number;
}

/** Part du monde lue et écrite ici. */
export interface SurfaceRippleHolder {
  surfaceRipples?: readonly SurfaceRipple[];
  readonly time: number;
}

/** Vrai si le rond né à `at` est encore visible au temps `time`. */
export function surfaceRippleActive(ripple: Pick<SurfaceRipple, 'at'>, time: number): boolean {
  const age = time - ripple.at;
  return age >= 0 && age < SURFACE_RIPPLE_SECONDS;
}

/**
 * Note un contact avec la surface en (`x`, `z`) au temps du monde, **en modifiant** `world` :
 * les ronds effacés sont retirés, puis le plus ancien s'il en reste `SURFACE_RIPPLE_CAPACITY`.
 * Sans effet pour un point non fini.
 */
export function noteSurfaceTouchInPlace(world: SurfaceRippleHolder, x: number, z: number): void {
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    return;
  }
  const ripples = activeRipplesInPlace(mutable(world.surfaceRipples), world.time);
  if (ripples.length >= SURFACE_RIPPLE_CAPACITY) {
    ripples.splice(0, ripples.length - SURFACE_RIPPLE_CAPACITY + 1);
  }
  ripples.push({ x, z, at: world.time });
  world.surfaceRipples = ripples;
}

/** Retire les ronds effacés ; retire l'état quand il n'en reste aucun. */
export function forgetSurfaceRipplesInPlace(world: SurfaceRippleHolder): void {
  const ripples = world.surfaceRipples;
  if (ripples === undefined) {
    return;
  }
  if (activeRipplesInPlace(mutable(ripples), world.time).length === 0) {
    delete world.surfaceRipples;
  }
}

/** Tableau des ronds du monde, modifiable en place (le monde en est le seul propriétaire). */
function mutable(ripples: readonly SurfaceRipple[] | undefined): SurfaceRipple[] {
  return ripples === undefined ? [] : (ripples as SurfaceRipple[]);
}

/** Garde, dans l'ordre, les ronds encore visibles au temps `time` ; renvoie le tableau. */
function activeRipplesInPlace(ripples: SurfaceRipple[], time: number): SurfaceRipple[] {
  let kept = 0;
  for (const ripple of ripples) {
    if (surfaceRippleActive(ripple, time)) {
      ripples[kept++] = ripple;
    }
  }
  ripples.length = kept;
  return ripples;
}

/** Nageur vu au demi-tour de sa montée vers l'air. */
export interface GulpSwimmer {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ascent: number;
}

/**
 * Vrai si le nageur vient de toucher la surface en montant respirer : son excursion vient de
 * passer à la descente (`fish.ascent` vaut exactement la moitié de `ascentDuration`, valeur
 * posée par `nextGulpAscent` au seul pas du demi-tour) et il est à la surface (`surfaceY` :
 * sa limite haute de nage). Un demi-tour sous la surface (nourriture tombée) ne compte pas.
 */
export function touchedSurfaceOnGulp(
  fish: GulpSwimmer,
  ascentDuration: number,
  surfaceY: number,
): boolean {
  return fish.ascent === ascentDuration / 2 && fish.y >= surfaceY - GULP_TOUCH_MARGIN;
}

/** Granulé vu au moment où un poisson le gobe. */
export interface SurfacePellet {
  readonly y: number;
  readonly floatY: number;
}

/** Vrai si le granulé flotte encore à la surface (altitude de flottaison, pas encore coulé). */
export function pelletAtSurface(pellet: SurfacePellet): boolean {
  return pellet.y >= pellet.floatY;
}
