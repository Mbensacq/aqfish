import { EAT_DISTANCE, SURFACE_REACH } from './feeding';
import { SPECIES, type SpeciesId } from './species';
import { verticalMargin } from './swim-margins';
import type { SurfaceRipple } from './surface-ripples';

/**
 * Bouche ouverte du poisson de bassin qui gobe un granulé en surface (issue #1366) : le koï et
 * le poisson rouge aspirent la nourriture flottante, bouche ouverte un court instant, pendant
 * que le rond de la gobée (`sim/surface-ripples.ts`, issue #1326) s'élargit autour.
 *
 * Aucun état nouveau : le geste se lit des ronds du monde (`World.surfaceRipples`), comme la
 * pose de la crevette qui broute se lit du temps (`sim/shrimp-grazing.ts`). Un rond né il y a
 * moins de `SURFACE_GAPE_SECONDS` appartient à l'animal le plus proche de son centre (vue de
 * dessus) : s'il s'agit d'un `SURFACE_GAPERS` resté à la surface, sa bouche est ouverte. La
 * nage, la faim et l'eau restent celles d'avant, au bit près. Le rendu dessine la bouche
 * (`render/surface-gape-layer.ts`).
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Durée de la bouche ouverte, en secondes simulées. */
export const SURFACE_GAPE_SECONDS = 0.3;

/** Espèces qui aspirent la nourriture en surface, bouche ouverte. */
export const SURFACE_GAPERS: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['koi', 'rouge']);

/**
 * Distance horizontale au centre du rond, en mètres, en deçà de laquelle un animal peut en être
 * l'auteur : portée de la gobée (`EAT_DISTANCE`) plus le chemin d'un poisson rapide pendant
 * l'ouverture (0,12 m/s × 0,3 s, arrondi).
 */
export const SURFACE_GAPE_REACH = EAT_DISTANCE + 0.04;

/**
 * Profondeur sous la limite haute de nage (surface moins `verticalMargin`) en deçà de laquelle le
 * poisson est encore à la surface, en mètres : portée verticale de la gobée (`SURFACE_REACH`)
 * plus une marge pour la descente qui suit.
 */
export const SURFACE_GAPE_DEPTH = SURFACE_REACH + 0.02;

/** Museau relevé vers la surface au plus fort du geste, en radians (rendu seulement). */
export const SURFACE_GAPE_NOD = 0.35;

/**
 * Inclinaison ajoutée par le rendu au poisson qui gobe, en radians : `SURFACE_GAPE_NOD` ×
 * ouverture (`surfaceGape`), multiplié par `motion` (1 : mouvements normaux ; 0 : coupé par
 * « Réduire les mouvements »). Lecture seule : la simulation ne voit jamais `motion`.
 */
export function surfaceGapeNod(gape: number, motion: number): number {
  if (!(gape > 0) || !(motion > 0)) {
    return 0;
  }
  return SURFACE_GAPE_NOD * Math.min(1, gape) * Math.min(1, motion);
}

/** Animal vu par le geste : identifiant, espèce et position (m, repère du bac). */
export interface GapeAnimal {
  readonly id: number;
  readonly species: SpeciesId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Ouverture de la bouche de `fish` au temps `time`, dans [0, 1] : 0, fermée ; 1, grande ouverte
 * à mi-geste (arche sur `SURFACE_GAPE_SECONDS`). Non nulle seulement si un rond de `ripples`,
 * né depuis moins de `SURFACE_GAPE_SECONDS`, a pour plus proche animal de `animals` (`fish`
 * compris) ce poisson, de `SURFACE_GAPERS`, à moins de `SURFACE_GAPE_REACH` et à moins de
 * `SURFACE_GAPE_DEPTH` sous sa limite haute de nage (`surfaceY` : surface de l'eau).
 */
export function surfaceGape(
  fish: GapeAnimal,
  animals: readonly GapeAnimal[],
  ripples: readonly SurfaceRipple[] | undefined,
  time: number,
  surfaceY: number,
): number {
  if (ripples === undefined || !SURFACE_GAPERS.has(fish.species) || !Number.isFinite(time)) {
    return 0;
  }
  if (fish.y < surfaceY - verticalMargin(SPECIES[fish.species]) - SURFACE_GAPE_DEPTH) {
    return 0;
  }
  let gape = 0;
  for (const ripple of ripples) {
    const age = time - ripple.at;
    if (age >= 0 && age < SURFACE_GAPE_SECONDS && ownsRipple(fish, animals, ripple)) {
      gape = Math.max(gape, Math.sin((Math.PI * age) / SURFACE_GAPE_SECONDS));
    }
  }
  return gape;
}

/** Vrai si `fish` est, parmi `animals`, le plus proche du rond et à portée de lui. */
function ownsRipple(
  fish: GapeAnimal,
  animals: readonly GapeAnimal[],
  ripple: SurfaceRipple,
): boolean {
  const own = horizontalDistanceSq(fish, ripple);
  if (!(own < SURFACE_GAPE_REACH * SURFACE_GAPE_REACH)) {
    return false;
  }
  for (const other of animals) {
    const d = horizontalDistanceSq(other, ripple);
    if (other.id !== fish.id && (d < own || (d === own && other.id < fish.id))) {
      return false;
    }
  }
  return true;
}

function horizontalDistanceSq(a: { readonly x: number; readonly z: number }, b: SurfaceRipple) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return dx * dx + dz * dz;
}
