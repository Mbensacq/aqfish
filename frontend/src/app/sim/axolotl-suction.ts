import { hasLineOfSight, isHungry } from './feeding';
import { SUCTION_FEEDERS } from './feeding-constants';
import { isLanded, pelletMass, type FoodPellet } from './food';
import { eatForDeficiencyInPlace } from './food-deficiency';
import { dietOf, pelletKind, satiateWith } from './food-kind';
import type { Obstacle } from './obstacles';
import { clamp } from './motion';
import { SPECIES, type SpeciesDefinition, type SpeciesId } from './species';
import type { Box3 } from './tank';

/**
 * Repas de l'axolotl au fond (issue #1395) : affamé, il sent une pastille posée sur le sable,
 * marche vers elle, puis l'aspire d'un coup, bouche grande ouverte et branchies plaquées.
 *
 * L'approche pilote la marche (`stepWalker`, `sim/axolotl.ts`) ; la prise se fait au **museau**,
 * pas au centre du corps comme chez les nageurs (`eatMassInPlace`, qui ignore ces espèces) : la
 * pastille disparaît devant la tête, pas sous le ventre. L'instant de la prise est gardé par
 * l'animal (`Fish.suctionAt`), transitoire comme les ronds à la surface : jamais sauvegardé,
 * retiré après `SUCTION_REST_SECONDS` (un monde rechargé pendant cette seconde l'écourte). À ne pas confondre avec la bouffée d'air en surface
 * (`sim/axolotl-gulp.ts`), empêchée tant qu'il y a de la nourriture dans le bac.
 *
 * Pur et déterministe, sans tirage. Valeurs de jeu (approximations, pas des mesures) : la vraie
 * aspiration dure moins d'un dixième de seconde, allongée ici pour se voir.
 */

/** Durée de la bouche ouverte, en secondes simulées. */
export const SUCTION_SECONDS = 0.3;
/** Part finale de l'ouverture pendant laquelle la bouche se referme. */
const CLOSING_SHARE = 0.4;
/** Pause entre deux prises d'un même animal, en secondes (il avale). */
export const SUCTION_REST_SECONDS = 1;
/** Distance horizontale du museau à la pastille en deçà de laquelle elle est aspirée, en mètres. */
export const SUCTION_REACH = 0.012;
/** Écart de hauteur au-delà duquel une pastille est hors d'atteinte de l'animal posé, en mètres. */
export const SUCTION_HEIGHT = 0.03;
/**
 * Distance aux obstacles gardée par l'axolotl, en allant manger puis en marche (#1411), en mètres :
 * plus près que l'écart où il tourne (`wallMargin`, 7 cm), sinon le décor lui ferme le passage vers une pastille posée à son pied
 * (`slideOffDecor` les pose à 4 cm). Le corps fait moins de 2 cm de demi-largeur.
 */
export const SUCTION_CLEARANCE = 0.04;
/** Marge de plus demandée au trajet choisi, pour ne pas buter sur `SUCTION_CLEARANCE`. */
const PATH_CLEARANCE = SUCTION_CLEARANCE + 0.005;
/** Écart de cap au-delà duquel il tourne presque sur place avant d'avancer, en radians. */
const FACING_ANGLE = 0.5;
/** Distance du museau à la pastille en deçà de laquelle il ralentit pour viser, en mètres. */
const AIMING_DISTANCE = 0.02;

/** Points de passage essayés autour d'une pastille cachée : distances (m) et directions. */
const DETOUR_RADII = [0.15, 0.3, 0.45] as const;
const DETOUR_DIRECTIONS = 12;

/** Animal qui aspire, vu par l'approche. */
export interface SuctionAnimal {
  readonly species: SpeciesId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly hunger: number;
  /** Instant de la dernière prise (`Fish.suctionAt`) ; absent : aucune récente. */
  readonly suctionAt?: number;
}

/** Approche d'une pastille : cap visé (`null` : trop près, continuer tout droit) et vitesse. */
export interface SuctionApproach {
  heading: number | null;
  speed: number;
  /** Vrai si la pastille est à la verticale du corps, museau compris : il ne reste qu'à descendre. */
  above: boolean;
}

/** Où l'animal peut aller : bornes du centre et obstacles contournés. */
export interface SuctionPlace {
  readonly hard: Box3;
  readonly obstacles: readonly Obstacle[];
  /**
   * Distance de l'animal à l'obstacle le plus proche, en mètres. Déjà plus près que
   * `PATH_CLEARANCE`, il garde son trajet : sans cela, frôler le décor lui faisait perdre la
   * pastille à chaque virage.
   */
  readonly clearance: number;
}

/** Point horizontal, en mètres. */
interface FloorPoint {
  x: number;
  z: number;
}

/** Point visé, distance de la pastille (m) et vrai si le point est la pastille elle-même. */
interface SuctionAim extends FloorPoint {
  distance: number;
  direct: boolean;
}

/** Point visé par l'approche (aucune allocation par pas). */
const AIM: SuctionAim = { x: 0, z: 0, distance: 0, direct: false };
/** Candidat de `detourInto`. */
const TRIAL: FloorPoint = { x: 0, z: 0 };

/**
 * Approche de la pastille posée la plus proche que `animal` peut rejoindre, écrite dans `out` et
 * renvoyée ; `null` s'il n'aspire pas, n'a pas faim ou n'en sent aucune (`perceptionRadius` de
 * l'espèce, à l'horizontale). Il la sent sans la voir : cachée par le décor, il le contourne par
 * un point de passage (`detourInto`). Égalité : la première déposée. Juste après une prise, il
 * avale sur place, sans chercher (`SUCTION_REST_SECONDS`).
 */
export function suctionApproachInto(
  animal: SuctionAnimal,
  food: readonly FoodPellet[],
  place: SuctionPlace,
  out: SuctionApproach,
): SuctionApproach | null {
  out.above = false;
  if (animal.suctionAt !== undefined) {
    out.heading = animal.yaw;
    out.speed = SPECIES[animal.species].minSpeed;
    return out;
  }
  if (food.length === 0 || !SUCTION_FEEDERS.has(animal.species) || !isHungry(animal.hunger)) {
    return null;
  }
  if (!aimInto(animal, food, place, AIM)) {
    return null;
  }
  const def = SPECIES[animal.species];
  const { direct, distance } = AIM;
  const half = def.bodyLength / 2;
  out.above = direct && distance <= half + SUCTION_REACH;
  if (direct && distance < half - SUCTION_REACH) {
    // Pastille sous le ventre : il avance pour la dégager, puis se retourne vers elle.
    out.heading = null;
    out.speed = def.cruiseSpeed;
    return out;
  }
  out.heading = Math.atan2(AIM.z - animal.z, AIM.x - animal.x);
  const facing = Math.cos(out.heading - animal.yaw) > Math.cos(FACING_ANGLE);
  const aiming = direct && distance - half < AIMING_DISTANCE;
  out.speed = !facing ? def.minSpeed : aiming ? def.walker!.walkSpeed : def.cruiseSpeed;
  return out;
}

/**
 * Point visé vers une pastille que `animal` sent, écrit dans `aim` : la plus proche qu'il peut
 * rejoindre en ligne droite ; sinon, un point de passage vers la plus proche de toutes. Le détour,
 * coûteux, n'est cherché que pour une pastille par pas. Faux s'il n'y a aucun chemin.
 */
function aimInto(
  animal: SuctionAnimal,
  food: readonly FoodPellet[],
  place: SuctionPlace,
  aim: SuctionAim,
): boolean {
  const def = SPECIES[animal.species];
  const half = def.bodyLength / 2;
  let hidden: FoodPellet | null = null;
  let hiddenDistance = def.feeding.perceptionRadius;
  aim.direct = false;
  aim.distance = def.feeding.perceptionRadius;
  for (const pellet of food) {
    const d = Math.hypot(pellet.x - animal.x, pellet.z - animal.z);
    if (d >= aim.distance || !isWithinReach(pellet, place.hard, half)) {
      continue;
    }
    if (isPathClear(animal, pellet, animal, place, def)) {
      aim.direct = true;
      aim.distance = d;
      aim.x = pellet.x;
      aim.z = pellet.z;
    } else if (d < hiddenDistance) {
      hidden = pellet;
      hiddenDistance = d;
    }
  }
  return aim.direct || (hidden !== null && detourInto(animal, hidden, place, def, aim));
}

/** Vrai si la pastille est posée au sol, à portée de museau depuis les bornes du centre. */
function isWithinReach(pellet: FoodPellet, hard: Box3, half: number): boolean {
  const outX = Math.max(hard.minX - pellet.x, pellet.x - hard.maxX, 0);
  const outZ = Math.max(hard.minZ - pellet.z, pellet.z - hard.maxZ, 0);
  return (
    isLanded(pellet) && pellet.y <= hard.minY + SUCTION_HEIGHT && Math.hypot(outX, outZ) <= half
  );
}

/**
 * Vrai si l'animal, parti de `from` à sa hauteur, amène son museau à la pastille en ligne droite :
 * chemin à `PATH_CLEARANCE` des obstacles jusqu'au point où il s'arrête, une
 * demi-longueur avant elle, et place au sol pour s'y poser.
 */
function isPathClear(
  from: Readonly<FloorPoint>,
  pellet: Readonly<FloorPoint>,
  animal: SuctionAnimal,
  place: SuctionPlace,
  def: SpeciesDefinition,
): boolean {
  const { obstacles, hard } = place;
  const distance = Math.hypot(pellet.x - from.x, pellet.z - from.z);
  const half = def.bodyLength / 2;
  const share = distance > half ? 1 - half / distance : 0;
  const x = from.x + (pellet.x - from.x) * share;
  const z = from.z + (pellet.z - from.z) * share;
  const { y } = animal;
  return (
    hasLineOfSight(from.x, y, from.z, x, y, z, obstacles, pathClearance(place)) &&
    hasLineOfSight(x, hard.minY, z, x, hard.minY, z, obstacles, pathClearance(place))
  );
}

/** Distance aux obstacles demandée au trajet, en mètres (voir `SuctionPlace.clearance`). */
function pathClearance(place: SuctionPlace): number {
  return Math.min(PATH_CLEARANCE, place.clearance - 0.001);
}

/**
 * Point de passage qui contourne le décor vers une pastille cachée, écrit dans `out` : parmi des
 * points fixes autour d'elle (`DETOUR_RADII`, `DETOUR_DIRECTIONS`, ramenés dans `hard`), celui du
 * plus court trajet dont les deux moitiés sont libres. Faux s'il n'y en a aucun.
 */
function detourInto(
  animal: SuctionAnimal,
  pellet: FoodPellet,
  place: SuctionPlace,
  def: SpeciesDefinition,
  out: FloorPoint,
): boolean {
  const { hard, obstacles } = place;
  let shortest = Number.POSITIVE_INFINITY;
  for (const radius of DETOUR_RADII) {
    for (let i = 0; i < DETOUR_DIRECTIONS; i++) {
      const angle = (2 * Math.PI * i) / DETOUR_DIRECTIONS;
      TRIAL.x = clamp(pellet.x + radius * Math.cos(angle), hard.minX, hard.maxX);
      TRIAL.z = clamp(pellet.z + radius * Math.sin(angle), hard.minZ, hard.maxZ);
      const { x, z } = TRIAL;
      const { y } = animal;
      const length =
        Math.hypot(x - animal.x, z - animal.z) + Math.hypot(pellet.x - x, pellet.z - z);
      if (
        length < shortest &&
        isPathClear(TRIAL, pellet, animal, place, def) &&
        hasLineOfSight(animal.x, y, animal.z, x, y, z, obstacles, pathClearance(place))
      ) {
        shortest = length;
        out.x = x;
        out.z = z;
      }
    }
  }
  return shortest < Number.POSITIVE_INFINITY;
}

/** Animal modifiable par la prise. */
export interface SuctionEater extends SuctionAnimal {
  hunger: number;
  deficiency?: number;
  suctionAt?: number;
}

/**
 * Prises d'un pas au temps `time`, **en place** : dans l'ordre de `animals`, chaque animal affamé
 * qui aspire et dont le museau est à `SUCTION_REACH` d'une pastille posée la retire de `food`
 * (deux animaux n'ont jamais la même) ; sa faim baisse selon son régime et l'instant est noté
 * (`suctionAt`). Oublie les prises de plus de `SUCTION_REST_SECONDS`. Renvoie la masse mangée.
 */
export function suctionFeedInPlace(
  animals: readonly SuctionEater[],
  food: FoodPellet[],
  time: number,
): number {
  let mass = 0;
  for (const animal of animals) {
    if (!SUCTION_FEEDERS.has(animal.species)) {
      continue;
    }
    if (animal.suctionAt !== undefined) {
      if (time - animal.suctionAt < SUCTION_REST_SECONDS) {
        continue;
      }
      delete animal.suctionAt;
    }
    const index = isHungry(animal.hunger) ? pelletAtMouth(animal, food) : -1;
    if (index < 0) {
      continue;
    }
    const pellet = food[index];
    const diet = dietOf(animal.species);
    const kind = pelletKind(pellet);
    animal.hunger = satiateWith(animal.hunger, diet, kind);
    eatForDeficiencyInPlace(animal, diet, kind);
    animal.suctionAt = time;
    mass += pelletMass(pellet);
    food.splice(index, 1);
  }
  return mass;
}

/** Indice de la pastille posée la plus proche du museau, à `SUCTION_REACH` au plus ; -1 sinon. */
function pelletAtMouth(animal: SuctionAnimal, food: readonly FoodPellet[]): number {
  const half = SPECIES[animal.species].bodyLength / 2;
  const mouthX = animal.x + Math.cos(animal.yaw) * half;
  const mouthZ = animal.z + Math.sin(animal.yaw) * half;
  let best = -1;
  let bestDistance = SUCTION_REACH;
  for (let i = 0; i < food.length; i++) {
    const pellet = food[i];
    const d = Math.hypot(pellet.x - mouthX, pellet.z - mouthZ);
    const level = Math.abs(pellet.y - animal.y) <= SUCTION_HEIGHT;
    if (level && isLanded(pellet) && (d < bestDistance || (best < 0 && d === bestDistance))) {
      best = i;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * Pose de l'aspiration au temps `time`, dans [0, 1] : ouverture de la bouche et plaquage des
 * branchies, ensemble. 1 dès l'instant où la pastille disparaît, puis retour à 0 à la fin de
 * `SUCTION_SECONDS` ; 0 sans prise. Lecture seule, pour le rendu.
 */
export function suctionPose(fish: { readonly suctionAt?: number }, time: number): number {
  if (fish.suctionAt === undefined) {
    return 0;
  }
  const left = 1 - (time - fish.suctionAt) / SUCTION_SECONDS;
  return left > 0 && left <= 1 ? Math.min(1, left / CLOSING_SHARE) : 0;
}
