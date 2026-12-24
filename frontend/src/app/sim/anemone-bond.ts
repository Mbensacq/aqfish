import type { AnemoneHome } from './anemones';
import type { Vec3 } from './flocking';
import type { FoodPellet } from './food';
import type { Obstacle } from './obstacles';
import type { AnemoneBondParams } from './species';
import { worldFeatures } from './world-features';
import type { Entity, World } from './world-types';

/**
 * Poisson attaché à une anémone (poisson-clown, issue #150) : point visé (`bondTarget`, sorti
 * de `sim/world.ts` au cycle 525) et obstacles qui lui cachent la nourriture (#1343).
 */

/**
 * Obstacles qui cachent la nourriture à un poisson attaché à une anémone (poisson-clown,
 * #1343) : ceux du bac sans les pieds d'anémone.
 *
 * Le repas du distributeur tombe à `ANEMONE_MEAL_OFFSET` (4 cm) de l'anémone des clowns
 * (`sim/feeder-meal-point.ts`) ; une paillette posée là, ramenée au plancher de nage du clown,
 * est à moins de `SIGHT_CLEARANCE_RATIO` × `wallMargin` (2,25 cm) du pied de l'anémone
 * (`anemoneBox`) : `hasLineOfSight` la déclarait cachée, quel que soit le point de vue.
 * Aucun clown ne voyait les paillettes au pied de son anémone ; celui qui les avait manquées
 * dans leur chute restait un jour sans rien (graines 6 et 10 au pas fin, faim à 1,00). Le
 * clown vit dans les tentacules : l'anémone ne lui cache rien. Elle reste un obstacle pour la
 * nage (évitement) et pour les autres espèces.
 *
 * Mis en cache par tableau d'obstacles (jamais modifié en place) : aucune allocation par pas.
 */
export function bondedSightObstacles(world: World): readonly Obstacle[] {
  const hit = CACHE.get(world.obstacles);
  if (hit !== undefined) {
    return hit;
  }
  const { anemones } = worldFeatures(world);
  const sight =
    anemones.length === 0
      ? world.obstacles
      : world.obstacles.filter(
          (o) => o.shape !== 'box' || !anemones.some((a) => a.x === o.x && a.z === o.z),
        );
  CACHE.set(world.obstacles, sight);
  return sight;
}

const CACHE = new WeakMap<readonly Obstacle[], readonly Obstacle[]>();

/** Point d'attache visé au retour vers l'anémone, réutilisé (aucune allocation). */
const HOME_TARGET: Vec3 = { x: 0, y: 0, z: 0 };

/** Cœur des tentacules visé pendant la chute d'un granulé (refuge), réutilisé. */
const REFUGE_TARGET: Vec3 = { x: 0, y: 0, z: 0 };

/**
 * Vrai si `target` est le point d'attache visé par un poisson revenu de trop loin vers son
 * anémone (`bondTarget`, au-delà de `leashRadius`) : ni la nourriture, ni le refuge (#1356).
 */
export function isLeashReturn(target: Vec3 | null): boolean {
  return target === HOME_TARGET;
}

/**
 * Point visé par un poisson attaché à l'anémone `home` (issue #150), passé à `stepFish` à la
 * place de la nourriture : le cœur des tentacules (`refugeY`) tant qu'un granulé déposé il y
 * a moins de `refugeDuration` secondes est à moins de `refugeRadius` de l'anémone (à
 * l'horizontale) ; sinon la nourriture visée (`food`), s'il y en a ; sinon le point d'attache
 * (`hoverY`) quand le poisson s'en est éloigné de plus de `leashRadius` ; sinon rien (nage
 * libre). Sans anémone (`home` nul) : `food` inchangé.
 */
export function bondTarget(
  fish: Entity,
  bond: AnemoneBondParams,
  home: AnemoneHome | null,
  pellets: readonly FoodPellet[],
  food: Vec3 | null,
): Vec3 | null {
  if (home === null) {
    return food;
  }
  const r2 = bond.refugeRadius * bond.refugeRadius;
  for (const p of pellets) {
    const dx = p.x - home.x;
    const dz = p.z - home.z;
    if (p.age < bond.refugeDuration && dx * dx + dz * dz < r2) {
      REFUGE_TARGET.x = home.x;
      REFUGE_TARGET.y = home.refugeY;
      REFUGE_TARGET.z = home.z;
      return REFUGE_TARGET;
    }
  }
  if (food !== null) {
    return food;
  }
  const dx = fish.x - home.x;
  const dy = fish.y - home.hoverY;
  const dz = fish.z - home.z;
  if (dx * dx + dy * dy + dz * dz > bond.leashRadius * bond.leashRadius) {
    HOME_TARGET.x = home.x;
    HOME_TARGET.y = home.hoverY;
    HOME_TARGET.z = home.z;
    return HOME_TARGET;
  }
  return null;
}
