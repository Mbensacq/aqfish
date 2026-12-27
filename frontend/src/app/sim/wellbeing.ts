import { ichHealthStress } from './disease';
import { finRotHealthStress } from './fin-rot';
import { velvetHealthStress } from './velvet';
import { fungusHealthStress } from './fungus';
import { dropsyHealthStress } from './dropsy';
import { SUCTION_FEEDERS } from './feeding-constants';
import { deficiencyHealthStress } from './food-deficiency';
import { starvesWithoutFood } from './grazing';
import { HEALTH_FLOOR, HEALTH_START } from './health-scale';
import type { SpeciesDefinition } from './species';
import { likesAcidWater, phOutOfTolerance } from './water-ph';

/**
 * Bien-être des animaux, première partie : santé (issue #208, ADR 0054).
 *
 * La faim existe déjà (`Fish.hunger`, `sim/feeding.ts`, ADR 0023) : elle monte avec le temps
 * simulé et baisse à chaque granulé mangé. La santé `health` ∈ [`HEALTH_FLOOR`, 1] en découle :
 * elle baisse tant que l'animal est affamé au maximum (`hunger` = 1) ou que l'eau est
 * « mauvaise » (`waterQuality`, `sim/water-quality.ts`, lu tel quel), d'autant plus vite que
 * les deux causes se cumulent ; sinon elle remonte, plus lentement. Elle ne descend jamais
 * sous le plancher : aucune mort dans ce sprint.
 *
 * Un pH hors de la plage tolérée de l'espèce (`sim/water-ph.ts`, issue #236, ADR 0057) est
 * une cause de plus, de poids `PH_STRESS` : la santé baisse deux fois moins vite que pour
 * la faim ou l'eau mauvaise.
 *
 * Les points blancs aux stades visible et aggravé (`sim/disease.ts`, issue #360, ADR 0088)
 * sont une cause de plus (`ichHealthStress`) ; un animal sain ou en incubation n'en a aucune.
 *
 * Effets : nage plus lente (`vigor`, facteur du déplacement) et couleurs ternies au rendu
 * (`dullness`), dans `sim/health-scale.ts` (#687) avec les bornes de la santé. À santé 1, `vigor` vaut exactement 1 et `dullness` exactement 0 : un animal
 * en bonne santé nage et s'affiche comme avant l'issue #208, au bit près.
 *
 * Aucun tirage aléatoire, aucune allocation. Exprimé en temps simulé (`dt`), donc
 * indépendant de la vitesse de simulation (`sim/sim-speed.ts`), qui ne change que le nombre
 * de pas par image.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/**
 * Perte de santé par seconde et par cause (faim maximale, eau mauvaise) : de 1 au plancher
 * en 8 minutes simulées pour une cause, 4 pour deux.
 */
export const HEALTH_DECAY_RATE = (1 - HEALTH_FLOOR) / 480;
/** Regain de santé par seconde sans aucune cause : du plancher à 1 en 16 minutes simulées. */
export const HEALTH_RECOVERY_RATE = (1 - HEALTH_FLOOR) / 960;
/** Faim à partir de laquelle l'animal souffre : la faim maximale. */
export const STARVING_HUNGER = 1;
/**
 * Poids d'un pH hors de la plage tolérée (issue #236) : demi-cause, de 1 au plancher en
 * 16 minutes simulées s'il est la seule cause.
 */
export const PH_STRESS = 0.5;
/**
 * Santé plancher des espèces d'eau acide (`likesAcidWater`) tant qu'une feuille de catappa
 * agit (issue #239, ADR 0071) : « légèrement relevée », **valeur de jeu**. La santé n'y est
 * pas portée d'un coup : elle cesse seulement de baisser en dessous (`stepHealth`).
 */
export const CATAPPA_HEALTH_FLOOR = HEALTH_FLOOR + 0.1;

/**
 * Vrai si l'espèce mange les granulés en nageant (`sim/feeding.ts`) : ni les marcheurs du fond,
 * ni les amphibiens (grenouille, triton), qui n'en cherchent pas.
 */
function swimsToPellets(def: SpeciesDefinition): boolean {
  return def.walker === undefined && def.amphibian === undefined;
}

/**
 * Vrai si la faim de l'espèce compte : **seule règle** pour la santé, la mortalité, les alertes,
 * la liste des bacs, le repas à gros pas et le distributeur (#1411). Elle mange les granulés
 * (`swimsToPellets`), aspire les pastilles du fond (`SUCTION_FEEDERS`, axolotl, #1395), ou c'est
 * un brouteur sans autre ressource que les algues, les restes et la nourriture d'appoint
 * (néritine, issue #833 ; crevette cerise, issue #959 ; `starvesWithoutFood`). Faux pour les
 * grenouilles et les tritons : seule l'eau compte dans leur santé.
 */
export function hungerCounts(def: SpeciesDefinition): boolean {
  return swimsToPellets(def) || SUCTION_FEEDERS.has(def.id) || starvesWithoutFood(def.id);
}

/**
 * Poids des causes de souffrance, de 0 à 2,5 : faim maximale (1, seulement pour une espèce
 * dont la faim compte, `hungerCounts`), eau mauvaise (1) et pH hors de la plage tolérée
 * (`PH_STRESS`, issue #236). Une faim non finie ne compte pas.
 */
export function healthStress(
  hunger: number,
  def: SpeciesDefinition,
  badWater: boolean,
  phOut = false,
): number {
  const starving = hungerCounts(def) && hunger >= STARVING_HUNGER ? 1 : 0;
  return starving + (badWater ? 1 : 0) + (phOut ? PH_STRESS : 0);
}

/**
 * Santé après `dt` secondes avec `stress` causes (`healthStress`) : baisse de
 * `stress · HEALTH_DECAY_RATE · dt`, ou regain de `HEALTH_RECOVERY_RATE · dt` sans cause,
 * bornée à [`HEALTH_FLOOR`, 1]. Une valeur non finie (état corrompu) repart de
 * `HEALTH_START`. Avec un plancher relevé `floor` (catappa, issue #239), la baisse s'arrête à
 * `floor`, ou à la santé de départ si elle est déjà en dessous : jamais de saut vers le haut.
 */
export function stepHealth(
  health: number,
  stress: number,
  dt: number,
  floor = HEALTH_FLOOR,
): number {
  const base = Number.isFinite(health) ? health : HEALTH_START;
  if (stress > 0) {
    const lowest = Math.max(HEALTH_FLOOR, Math.min(base, floor));
    return clamp(base - stress * HEALTH_DECAY_RATE * dt, lowest, 1);
  }
  return clamp(base + HEALTH_RECOVERY_RATE * dt, HEALTH_FLOOR, 1);
}

/** Animal vu par le bien-être. */
export interface WellbeingSubject {
  readonly species: SpeciesDefinition['id'];
  hunger: number;
  health: number;
  /** Âge de l'infection par les points blancs (`sim/disease.ts`) ; absent : sain. */
  readonly ich?: number;
  /** Progression de la pourriture des nageoires (`sim/fin-rot.ts`, issue #485). */
  readonly finRot?: number;
  /** Progression du velours (`sim/velvet.ts`, issue #532). */
  readonly velvet?: number;
  /** Progression des champignons (`sim/fungus.ts`, issue #548). */
  readonly fungus?: number;
  /** Progression de l'hydropisie (`sim/dropsy.ts`, issue #565). */
  readonly dropsy?: number;
  /** Carence alimentaire (`sim/food-deficiency.ts`, issue #943) ; absente : aucune. */
  readonly deficiency?: number;
}

/**
 * Santé d'un pas pour tous les animaux, **en place** (aucune allocation), sur leur faim de
 * fin de pas (après les repas). `speciesOf` donne la définition d'une espèce ; `badWater` :
 * eau « mauvaise » pendant le pas ; `ph` : pH de l'eau (issue #236), comparé à la plage
 * tolérée de chaque espèce (absent : le pH ne compte pas) ; `catappa` : une feuille de catappa
 * agit (issue #239), la santé des espèces d'eau acide ne baisse plus sous
 * `CATAPPA_HEALTH_FLOOR`. Les points blancs (`ich`, issue #360) ajoutent leur poids
 * (`ichHealthStress`) aux autres causes, la pourriture des nageoires (`finRot`, issue #485)
 * aussi (`finRotHealthStress`), comme le velours (`velvet`, issue #532, `velvetHealthStress`)
 * et les champignons (`fungus`, issue #548, `fungusHealthStress`), comme l'hydropisie
 * (`dropsy`, issue #565, `dropsyHealthStress`), et la carence alimentaire (`deficiency`, issue
 * #943, `deficiencyHealthStress`).
 */
export function stepWellbeingInPlace<S extends WellbeingSubject>(
  animals: readonly S[],
  dt: number,
  badWater: boolean,
  speciesOf: (species: S['species']) => SpeciesDefinition,
  ph?: number,
  catappa = false,
): void {
  for (const animal of animals) {
    const phOut = ph !== undefined && phOutOfTolerance(ph, animal.species);
    const stress =
      healthStress(animal.hunger, speciesOf(animal.species), badWater, phOut) +
      ichHealthStress(animal.ich) +
      finRotHealthStress(animal.finRot) +
      velvetHealthStress(animal.velvet) +
      fungusHealthStress(animal.fungus) +
      dropsyHealthStress(animal.dropsy) +
      deficiencyHealthStress(animal.deficiency);
    const floor = catappa && likesAcidWater(animal.species) ? CATAPPA_HEALTH_FLOOR : HEALTH_FLOOR;
    animal.health = stepHealth(animal.health, stress, dt, floor);
  }
}

/**
 * Animaux affamés de longue date, **en place** : faim maximale et santé au plancher (paramètre
 * de capture `affames=1`, issue #208).
 */
export function starveInPlace(animals: readonly WellbeingSubject[]): void {
  for (const animal of animals) {
    animal.hunger = STARVING_HUNGER;
    animal.health = HEALTH_FLOOR;
  }
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}
