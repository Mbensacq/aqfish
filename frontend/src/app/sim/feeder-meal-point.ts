import type { AnemoneHome } from './anemones';
import { feederFlakePoint, type FeederGround } from './feeder-landing';
import { SPECIES } from './species';
import { homeForRank, worldAnemoneHomes } from './world-features';
import type { World } from './world-types';

/**
 * Point d'arrivée du repas du distributeur (#1333) : là où tombent les paillettes
 * (`sim/world-feeder.ts`) et où les poissons attendent la ration (`sim/feeding-anticipation.ts`).
 *
 * Au récif, les poissons-clowns ne quittent pas leur anémone (laisse de 8 cm, perception de
 * 15 cm) : posées sur le sol libre près du point de chute (`feederFlakePoint`), à 12 cm de
 * l'anémone à la graine 1 et à 25 ou 30 cm aux graines 2 et 3, les paillettes n'étaient jamais
 * à leur portée. Les clowns restaient à une faim de 0,9 à 1, et les paillettes que les
 * chirurgiens laissaient couler au fond (sous leur tranche de repas) pourrissaient sur le sable.
 * Avec des poissons attachés à une anémone, le point d'arrivée est donc à côté de l'anémone du
 * premier d'entre eux, décalé de `ANEMONE_MEAL_OFFSET` vers le milieu du bac : les chirurgiens y
 * mangent en pleine eau, les clowns ce qui coule. Sans anémone habitée, rien ne change.
 *
 * Pur et déterministe : il ne dépend que du décor, des anémones (tirées de la graine, en
 * cache, `worldAnemoneHomes`), des espèces présentes et du lieu.
 */

/**
 * Écart du point d'arrivée au centre de l'anémone, vers le milieu du bac, en mètres : les
 * paillettes tombent dans un disque de 3 cm (`FOOD_DROP_RADIUS`), le plus souvent à côté des
 * tentacules. Mesures au pas fin sur trois jours (cycle 518) : à 4 cm, les trois clowns finissent
 * les jours 2 et 3 sous 0,8 de faim aux graines 1 à 4 ; aux graines 5 et 6, l'un d'eux reste
 * encore un jour sans rien (concurrence entre clowns, hors de #1333). **Approximation de jeu.**
 */
export const ANEMONE_MEAL_OFFSET = 0.04;

/**
 * Point d'arrivée du repas dans `world`, au lieu `ground` (`groundFor(world)`) : à
 * `ANEMONE_MEAL_OFFSET` de l'anémone du premier poisson attaché (`homeForRank`, rang 0), vers
 * le milieu du bac (au centre de l'anémone si elle est au milieu) ; sans poisson attaché ou
 * sans anémone, `feederFlakePoint`. Le point renvoyé près d'une anémone est réutilisé d'un appel
 * à l'autre : le lire aussitôt.
 */
export function feederMealPoint(
  world: World,
  ground: FeederGround,
): { readonly x: number; readonly z: number } {
  const home = firstBondedHome(world);
  if (home === null) {
    return feederFlakePoint(world.decor, ground);
  }
  const { water } = ground;
  const dx = (water.minX + water.maxX) / 2 - home.x;
  const dz = (water.minZ + water.maxZ) / 2 - home.z;
  const length = Math.hypot(dx, dz);
  const scale = length <= ANEMONE_MEAL_OFFSET ? 1 : ANEMONE_MEAL_OFFSET / length;
  POINT.x = home.x + dx * scale;
  POINT.z = home.z + dz * scale;
  return POINT;
}

/**
 * Point renvoyé près d'une anémone, réutilisé (l'attente du repas le demande à chaque pas de sa
 * fenêtre, sans allocation) : le lire aussitôt, ne pas le garder.
 */
const POINT = { x: 0, z: 0 };

/** Anémone du premier poisson attaché de `world`, ou `null` (aucun, ou aucune anémone). */
function firstBondedHome(world: World): AnemoneHome | null {
  for (const animal of world.entities) {
    const bond = SPECIES[animal.species].anemone;
    if (bond !== undefined) {
      return homeForRank(worldAnemoneHomes(world), bond, 0);
    }
  }
  return null;
}
