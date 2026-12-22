import type { DepthPreference, SpeciesDefinition, SpeciesId } from './species';
import type { SwimStep } from './swim-steering';

/**
 * Remontée d'air d'une espèce de fond à respiration intestinale (`AIR_BREATHERS`, le
 * corydora, issue #1324) : le poisson file jusqu'à la surface, puis replonge aussitôt vers sa
 * hauteur préférée. Approximation de jeu : vitesse, durée et fréquence choisies pour que le
 * geste se voie, sans source chiffrée.
 *
 * État : `fish.ascent`, temps restant de l'excursion entière (`depth.ascentDuration` au
 * départ). Au-dessus de la moitié de cette durée, le poisson monte ; à la surface, ou passé
 * la moitié sans l'avoir atteinte, il redescend. L'excursion finit quand il est revenu sous
 * sa hauteur préférée, au bout de la durée, ou dès qu'il vise un granulé (la nourriture garde
 * la priorité) ; elle ne commence pas tant qu'il y a de la nourriture dans le bac. Aucun
 * tirage aléatoire ici : le déclenchement reste dans `sim/swimmer.ts`.
 */

/** Distance sous la limite haute de nage à laquelle la surface est atteinte, en mètres. */
export const SURFACE_TOUCH = 0.005;

/** Vitesse visée pendant l'excursion, en fraction de `maxSpeed` (approximation de jeu). */
export const GULP_SPEED_RATIO = 0.9;

/**
 * Espèces qui montent avaler de l'air jusqu'à la surface : le corydora (respiration
 * intestinale, issue #1324) et les gouramis nain et miel (organe labyrinthe, issue #1325) ; les
 * autres espèces à remontée (`depth.ascentRate`) s'arrêtent sous la surface, comme avant.
 */
export const AIR_BREATHERS: ReadonlySet<SpeciesId> = new Set<SpeciesId>([
  'corydora',
  'gourami',
  'miel',
]);

/** Vrai si l'espèce monte avaler de l'air jusqu'à la surface. */
export function gulpsAir(def: SpeciesDefinition): boolean {
  return def.depth !== undefined && AIR_BREATHERS.has(def.id);
}

/**
 * Vrai si une excursion peut commencer : aucun granulé visé, ni de nourriture dans le bac (le
 * corydora reste au fond à l'attendre, approximation de jeu).
 */
export function mayGulp(c: SwimStep): boolean {
  return c.food === null && !c.foodInTank;
}

/**
 * Temps restant de l'excursion après ce pas (`fish.ascent` en cours, strictement positif) :
 * passage de la montée à la descente (surface atteinte, ou nourriture dans le bac), fin de
 * l'excursion, ou décompte.
 */
export function nextGulpAscent(c: SwimStep, depth: DepthPreference): number {
  const { fish, bounds } = c;
  if (c.food !== null) {
    return 0;
  }
  const half = depth.ascentDuration / 2;
  const left = Math.max(0, fish.ascent - c.dt);
  if (fish.ascent > half) {
    // Surface atteinte, ou nourriture tombée dans le bac pendant la montée : demi-tour.
    return fish.y >= bounds.hard.maxY - SURFACE_TOUCH || c.foodInTank ? half : left;
  }
  return fish.y <= bounds.preferredMaxY ? 0 : left;
}

/** Renseigne les phases de l'excursion (`ascending`, `diving`) d'après `fish.ascent`. */
export function gulpPhasesInPlace(c: SwimStep, depth: DepthPreference): void {
  const half = depth.ascentDuration / 2;
  c.ascending = c.fish.ascent > half;
  c.diving = c.fish.ascent > 0 && !c.ascending;
}

/** Vitesse visée pendant l'excursion, en m/s. */
export function gulpSpeedGoal(def: SpeciesDefinition): number {
  return def.maxSpeed * GULP_SPEED_RATIO;
}

/** Poissons à labyrinthe : le rendu ajoute un hochement pendant leur montée (issue #1325). */
export const LABYRINTH_FISH: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['gourami', 'miel']);

/** Note de fiche des poissons à labyrinthe (`sim/species-sheet.ts`), approximation de jeu. */
export const LABYRINTH_AIR_NOTE =
  'Respiration : poisson à labyrinthe, il monte régulièrement toucher la surface pour respirer l’air, puis reprend sa nage';

/** Hochement du museau vers l'air pendant la montée : amplitude (rad) et fréquence (Hz). */
export const GULP_NOD = 0.2;
export const GULP_NOD_HZ = 2;

/**
 * Inclinaison ajoutée par le rendu à un poisson à labyrinthe qui monte vers l'air (première
 * moitié de l'excursion, `fish.ascent`), en radians : hochement museau vers le haut, multiplié
 * par `motion` (1 : mouvements normaux ; 0 : coupé par « Réduire les mouvements »). Nul hors
 * montée et pour les autres espèces. Lecture seule : la simulation ne voit jamais `motion`.
 */
export function airGulpNod(
  def: SpeciesDefinition,
  fish: { readonly id: number; readonly ascent: number },
  time: number,
  motion: number,
): number {
  const depth = def.depth;
  if (
    depth === undefined ||
    !LABYRINTH_FISH.has(def.id) ||
    !(fish.ascent > depth.ascentDuration / 2) ||
    !(motion > 0)
  ) {
    return 0;
  }
  const m = Math.min(1, motion);
  const phase = (fish.id % 5) * 1.3;
  return GULP_NOD * m * (0.5 - 0.5 * Math.cos(2 * Math.PI * GULP_NOD_HZ * time + phase));
}
