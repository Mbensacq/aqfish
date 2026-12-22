/**
 * Reproduction du bac, **en modifiant** le monde : œufs (prédation, éclosion, ponte, #478),
 * mise bas des portées (#459) et naissance d'un alevin (`birthYoungInPlace`, plafonds compris).
 * Déplacé de `sim/world.ts` (chantier #686, #1337) ; `world.ts` ré-exporte les symboles publics.
 */
import { MAX_TOTAL_FISH } from './constants';
import {
  ageEggsInPlace,
  clutchSize,
  eatEggsInPlace,
  EGG_HATCH_TIME,
  EGG_SPECIES,
  eggRoom,
  fitSpawners,
  hatchesToFry,
  SPAWN_MIN_ADULTS,
  spawnIndexAt,
  waterAllowsSpawn,
  type Egg,
  type MutableEgg,
  type SpawnConditions,
} from './eggs';
import { laySpeciesClutch } from './eggs-clutch';
import { environmentWater } from './environment';
import type { Vec3 } from './flocking';
import {
  birthBounds,
  broodIndexAt,
  broodSize,
  canBreed,
  fryPlants,
  hasFry,
  type BroodConditions,
} from './fry';
import { SPECIES, type SpeciesId } from './species';
import { createFish } from './swimmer';
import { phOutOfTolerance } from './water-ph';
import { waterQuality } from './water-quality';
import { worldFeatures } from './world-features';
import { worldLilyPads } from './world-lily-pads';
import { boundsFor } from './world-place-tables';
import type { Entity, Mutable, MutableWorld, World } from './world-types';

/**
 * Point d'éclosion réutilisé par `hatchEgg` (aucune allocation par œuf) : tampon de calcul
 * écrit puis lu aussitôt, jamais conservé (`birthYoungInPlace` en recopie les coordonnées).
 */
const HATCH_POINT: Vec3 = { x: 0, y: 0, z: 0 };
/**
 * Éclosion d'un œuf dans `world` (rappel de `ageEggsInPlace`, le monde en contexte, #501). Les
 * larves planctoniques du poisson-clown (#653) quittent le bac : aucun alevin.
 */
function hatchEgg(world: MutableWorld, egg: Egg): void {
  if (!hatchesToFry(egg.species)) {
    return;
  }
  HATCH_POINT.x = egg.x;
  HATCH_POINT.y = egg.y;
  HATCH_POINT.z = egg.z;
  birthYoungInPlace(world, egg.species, HATCH_POINT);
}

/**
 * Œufs du bac (`sim/eggs.ts`, issue #478), **en modifiant** `world` : les adultes nageurs
 * mangent les œufs de la vitre à leur portée, les œufs vieillissent de `dt` et ceux qui
 * atteignent `EGG_HATCH_TIME` éclosent en alevins (`birthYoungInPlace`, dans la limite des
 * plafonds : sinon l'œuf disparaît), puis la ponte de la période a lieu si le pas en achève
 * une (`spawnEggsInPlace`). Le champ `eggs` disparaît quand il ne reste aucun œuf.
 */
export function stepEggsInPlace(world: MutableWorld, dt: number): void {
  const eggs = world.eggs as MutableEgg[] | undefined;
  if (eggs !== undefined) {
    eatEggsInPlace(eggs, world.entities);
    ageEggsInPlace(eggs, dt, world, hatchEgg);
  }
  spawnEggsInPlace(world);
  if (world.eggs !== undefined && world.eggs.length === 0) {
    delete world.eggs;
  }
}

/**
 * Ponte (issue #478), **en modifiant** `world` : si le pas courant achève une période de
 * ponte (`spawnIndexAt`), chaque espèce ovipare qui compte au moins `SPAWN_MIN_ADULTS` adultes
 * en forme, dans une eau qui le permet (`waterAllowsSpawn`), pond `clutchSize` œufs, dans la
 * limite des plafonds (`eggRoom`). Renvoie le nombre d'œufs pondus.
 */
export function spawnEggsInPlace(world: MutableWorld): number {
  const spawn = spawnIndexAt(world.tick);
  if (spawn < 0) {
    return 0;
  }
  let laid = 0;
  for (const species of EGG_SPECIES) {
    if (fitSpawners(world.entities, species) < SPAWN_MIN_ADULTS) {
      continue;
    }
    const conditions: SpawnConditions = {
      goodWater: waterQuality(world.water, world.environment) === 'bonne',
      temperature: world.water.temperature,
      phOut: (id) => phOutOfTolerance(world.water.ph, id),
    };
    if (!waterAllowsSpawn(species, conditions)) {
      continue;
    }
    laid += layEggsInPlace(world, species, spawn, clutchSize(world.seed, species, spawn));
  }
  return laid;
}

/**
 * Pond au plus `count` œufs de la ponte `spawn` de `species` dans `world` (`layClutch`, dans
 * la limite de `eggRoom`), **en modifiant** `world`. Renvoie le nombre d'œufs pondus.
 */
function layEggsInPlace(
  world: MutableWorld,
  species: SpeciesId,
  spawn: number,
  count: number,
): number {
  const eggs = (world.eggs ?? []) as MutableEgg[];
  const room = Math.min(count, eggRoom(world.entities, eggs, species));
  const water = environmentWater(world);
  const { decor } = world;
  const clutch = laySpeciesClutch({ seed: world.seed, species, spawn, count: room }, water, {
    decor,
    plants: fryPlants(decor),
    anemones: worldFeatures(world).anemones,
    pads: padsOf(world),
    laid: eggs,
  });
  if (clutch.length > 0) {
    eggs.push(...clutch);
    world.eggs = eggs;
  }
  return clutch.length;
}

/**
 * Œufs d'exemple (paramètre d'URL `oeufs=1`, issue #478), **en modifiant** `world` (monde en
 * construction, avant le rendu) : chaque espèce ovipare présente pond sa première ponte, sans
 * condition de santé ni d'eau, dans la limite des plafonds ; les âges sont répartis sur
 * l'incubation pour que les éclosions s'étalent. Renvoie le nombre d'œufs.
 */
export function layEggsWorldInPlace(world: MutableWorld): number {
  let laid = 0;
  for (const species of EGG_SPECIES) {
    if (!world.entities.some((fish) => fish.species === species)) {
      continue;
    }
    const before = world.eggs?.length ?? 0;
    const count = layEggsInPlace(world, species, 0, clutchSize(world.seed, species, 0));
    const eggs = world.eggs as MutableEgg[] | undefined;
    for (let k = 0; k < count && eggs !== undefined; k++) {
      eggs[before + k].age = (k / Math.max(1, count)) * EGG_HATCH_TIME * 0.5;
    }
    laid += count;
  }
  return laid;
}

/** Nénuphars du monde (`worldLilyPads`). */
const padsOf = (world: World): ReturnType<typeof worldLilyPads> => worldLilyPads(world.seed, world);

/**
 * Mise bas d'une portée (`sim/fry.ts`, issue #459), **en modifiant** `world` : si le pas
 * courant achève une portée (`broodIndexAt`), chaque mère possible (`canBreed`), dans l'ordre
 * des identifiants, met bas `broodSize` alevins, tant que le plafond de l'espèce et celui du
 * bac le permettent (`birthFryInPlace`). Renvoie le nombre de naissances.
 */
export function stepBroodInPlace(world: MutableWorld): number {
  const brood = broodIndexAt(world.tick);
  if (brood < 0 || !world.entities.some((fish) => hasFry(fish.species))) {
    return 0;
  }
  const conditions: BroodConditions = {
    goodWater: waterQuality(world.water, world.environment) === 'bonne',
    phOut: (species) => phOutOfTolerance(world.water.ph, species),
  };
  const mothers = world.entities.filter((fish) => canBreed(fish, world.seed, conditions));
  let born = 0;
  for (const mother of mothers) {
    const size = broodSize(world.seed, mother.id, brood);
    for (let k = 0; k < size; k++) {
      if (birthFryInPlace(world, mother) === null) {
        return born;
      }
      born += 1;
    }
  }
  return born;
}

/**
 * Fait naître un alevin de `mother`, **en modifiant** `world` : identifiant
 * `world.nextFishId`, né près du point `near` (sa mère par défaut, `birthBounds`), âge 0,
 * ajouté en fin de tableau.
 * Renvoie l'alevin, ou `null` sans le créer si l'espèce est à `maxPopulation` ou le bac à
 * `MAX_TOTAL_FISH` (plafond de performance, alevins compris).
 */
export function birthFryInPlace(
  world: MutableWorld,
  mother: Entity,
  near: Vec3 = mother,
): Entity | null {
  return birthYoungInPlace(world, mother.species, near);
}

/**
 * Fait naître un alevin de `species` près du point `near`, **en modifiant** `world` (comme
 * `birthFryInPlace`) : mise bas d'une mère ou éclosion d'un œuf (issue #478). Renvoie
 * l'alevin, ou `null` sans le créer si un plafond est atteint.
 */
export function birthYoungInPlace(
  world: MutableWorld,
  species: SpeciesId,
  near: Vec3,
): Entity | null {
  let same = 0;
  for (const fish of world.entities) {
    if (fish.species === species) {
      same += 1;
    }
  }
  if (same >= SPECIES[species].maxPopulation || world.entities.length >= MAX_TOTAL_FISH) {
    return null;
  }
  const bounds = birthBounds(boundsFor(species, world), near);
  const fry: Mutable<Entity> = createFish(
    world.seed,
    world.nextFishId,
    species,
    bounds,
    world.obstacles,
  );
  fry.growth = 0;
  fry.bornAt = world.time;
  (world.entities as Entity[]).push(fry);
  world.nextFishId += 1;
  return fry;
}
