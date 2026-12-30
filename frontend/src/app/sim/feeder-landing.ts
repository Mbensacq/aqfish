import { feederBottomDropPoint, feederDropPoint } from './auto-feeder';
import type { DecorItem } from './decor';
import { FOOD_DROP_RADIUS, restHeightAt } from './food';
import { DECOR_REST_TOLERANCE } from './pellet-slide';
import type { Box3 } from './tank';
import type { TerrainSettings } from './terrain';

/**
 * Point d'arrivée des paillettes du distributeur sur le sol libre (#1308) : le point de chute
 * sous l'appareil (`feederDropPoint`) tombait, au bac tropical par défaut, sur la roche du coin.
 * Les paillettes que les poissons de pleine eau laissaient s'y posaient à 14 à 16 cm, hors de la
 * tranche de repas de tous les poissons, et pourrissaient : environ un cinquième de la ration
 * chaque jour. La goulotte jette donc les paillettes vers le milieu du bac
 * (`feederBottomDropPoint`), puis le point d'arrivée glisse encore vers le milieu jusqu'au
 * premier endroit où aucun rocher ni bois ne dépasse du sol. Pur et déterministe : il ne dépend
 * que du décor, de l'eau et du terrain.
 */

/** Sol et eau d'un lieu (même forme que `WalkerGround`, `sim/axolotl.ts`). */
export interface FeederGround {
  readonly water: Box3;
  readonly terrain: TerrainSettings | null;
}

/**
 * Pas du glissement du point d'arrivée vers le milieu du bac, en fraction du trajet : 1/24
 * (environ 2 cm au bac tropical par défaut, l'ordre du rayon de dispersion d'un lâcher).
 */
export const FEEDER_SLIDE_STEPS = 24;

/**
 * Part du trajet entre le point de chute (`feederDropPoint`) et le milieu du bac où la goulotte
 * jette les paillettes : 1/2. Mesures au pas fin sur trois jours, graines 1 à 3 (granulés
 * pourris sur lâchés) : 30, 28, 30 sur 135 à 140 sur la roche du coin ; 26, 20, 15 au premier
 * sol libre près du coin ; 15, 19, 14 à mi-chemin, où passent plus de poissons. **Approximation
 * de jeu.**
 */
export const FEEDER_FLAKE_THROW = 0.5;

/**
 * Hauteur au-dessus du sol au-delà de laquelle un granulé est « posé sur le décor », en mètres :
 * le seuil où un granulé glisse du décor (`DECOR_REST_TOLERANCE`, #1344).
 */
export const FEEDER_FREE_GROUND_TOLERANCE = DECOR_REST_TOLERANCE;

/** Écarts (en x, z) des points de contrôle d'un lâcher : centre et quatre bords. */
const PROBES: readonly (readonly [number, number])[] = [
  [0, 0],
  [FOOD_DROP_RADIUS, 0],
  [-FOOD_DROP_RADIUS, 0],
  [0, FOOD_DROP_RADIUS],
  [0, -FOOD_DROP_RADIUS],
];

const NO_DECOR: readonly DecorItem[] = Object.freeze([]);

/**
 * Vrai si un lâcher centré en (x, z) tombe tout entier sur le sol libre : en son centre et sur
 * le bord de sa dispersion (`FOOD_DROP_RADIUS`), aucun rocher ni bois de `decor` ne dépasse le
 * sol de plus de `FEEDER_FREE_GROUND_TOLERANCE`. Les plantes sont traversées (`restHeightAt`).
 */
export function isFreeGround(
  decor: readonly DecorItem[],
  x: number,
  z: number,
  ground: FeederGround,
): boolean {
  const { water, terrain } = ground;
  for (const [dx, dz] of PROBES) {
    const px = x + dx;
    const pz = z + dz;
    const onDecor = restHeightAt(decor, px, pz, terrain, water);
    const bare = restHeightAt(NO_DECOR, px, pz, terrain, water);
    if (onDecor - bare > FEEDER_FREE_GROUND_TOLERANCE) {
      return false;
    }
  }
  return true;
}

/**
 * Point d'arrivée des paillettes du distributeur (#1296, #1308) : sur le trajet du point de
 * chute (`feederDropPoint`) au milieu du bac (`feederBottomDropPoint`), à `FEEDER_FLAKE_THROW`
 * du trajet s'il est sur le sol libre (`isFreeGround`), sinon le premier point libre plus loin
 * par pas de 1/`FEEDER_SLIDE_STEPS`, sinon le premier point libre en revenant vers le point de
 * chute (point de chute compris), et le milieu si aucun ne l'est. C'est là que tombent les paillettes et que les poissons
 * attendent le repas (`sim/feeding-anticipation.ts`).
 */
export function feederFlakePoint(
  decor: readonly DecorItem[],
  ground: FeederGround,
): { readonly x: number; readonly z: number } {
  if (decor !== LAST.decor || ground !== LAST.ground) {
    LAST.point = slideToFreeGround(decor, ground);
    LAST.decor = decor;
    LAST.ground = ground;
  }
  return LAST.point;
}

/**
 * Dernier point calculé (`feederFlakePoint`) : l'attente du repas le demande à chaque pas de la
 * fenêtre d'attente, et chaque rocher testé reconstruit ses voxels (`rockModel`, sans cache),
 * ce qui faisait dépasser son délai au test du week-end au pas fin sur la CI. Le décor d'un
 * monde n'est jamais modifié en place (une édition le remplace) et `groundFor` renvoie le même
 * objet pour un même lieu : comparer les références suffit.
 */
const LAST: {
  decor: readonly DecorItem[] | null;
  ground: FeederGround | null;
  point: { readonly x: number; readonly z: number };
} = { decor: null, ground: null, point: { x: 0, z: 0 } };

/** Calcul de `feederFlakePoint`, sans mémoire. */
function slideToFreeGround(
  decor: readonly DecorItem[],
  ground: FeederGround,
): { readonly x: number; readonly z: number } {
  const start = feederDropPoint(ground.water);
  const end = feederBottomDropPoint(ground.water);
  const first = Math.round(FEEDER_FLAKE_THROW * FEEDER_SLIDE_STEPS);
  const pointAt = (step: number): { readonly x: number; readonly z: number } => {
    const t = step / FEEDER_SLIDE_STEPS;
    return { x: start.x + (end.x - start.x) * t, z: start.z + (end.z - start.z) * t };
  };
  // Vers le milieu d'abord, puis, si tout est couvert jusque-là, en revenant vers le point de
  // chute (bac d'eau froide : le milieu est sur le décor, #1332).
  for (let step = first; step < FEEDER_SLIDE_STEPS; step++) {
    const point = pointAt(step);
    if (isFreeGround(decor, point.x, point.z, ground)) {
      return point;
    }
  }
  for (let step = first - 1; step >= 0; step--) {
    const point = pointAt(step);
    if (isFreeGround(decor, point.x, point.z, ground)) {
      return point;
    }
  }
  return end;
}

/**
 * Écart à la vitre avant du repas des espèces qui aspirent au fond (`feederFrontPoint`), en
 * mètres : 5 cm, un peu plus que la dispersion d'un lâcher (`FOOD_DROP_RADIUS`). L'axolotl y pose
 * le museau sans buter contre la vitre. **Approximation de jeu.**
 */
export const FEEDER_FRONT_INSET = 0.05;

/**
 * Point d'arrivée de la part du fond pour les espèces qui aspirent (`SUCTION_FEEDERS`, #1411) :
 * au milieu de la largeur, devant la vitre avant (`FEEDER_FRONT_INSET`), ou le premier sol libre
 * (`isFreeGround`) en reculant vers le milieu du bac ; le milieu si tout est couvert. Au milieu
 * (`feederBottomDropPoint`), les pastilles du bac d'eau froide tombaient entre le bois et la
 * roche : l'axolotl ne trouvait pas de chemin, ou restait perché au-dessus. Six jours au pas
 * fin : un axolotl affamé un à quatre jours dans 3 bacs sur 32 ; avec ce point et la marge de
 * marche `SUCTION_CLEARANCE`, dans aucun sur 40. **Approximation de jeu.**
 */
export function feederFrontPoint(
  decor: readonly DecorItem[],
  ground: FeederGround,
): { readonly x: number; readonly z: number } {
  const middle = feederBottomDropPoint(ground.water);
  const front = Math.max(middle.z, ground.water.maxZ - FEEDER_FRONT_INSET);
  for (let step = 0; step < FEEDER_SLIDE_STEPS; step++) {
    const z = front + ((middle.z - front) * step) / FEEDER_SLIDE_STEPS;
    if (isFreeGround(decor, middle.x, z, ground)) {
      return { x: middle.x, z };
    }
  }
  return middle;
}
