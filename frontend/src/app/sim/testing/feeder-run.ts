import { FEEDER_DEFAULT_HOURS } from '../auto-feeder';
import { DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS } from '../daylight';
import { expiryAge, type FoodPellet } from '../food';
import type { EnvironmentId } from '../environment';
import type { SpeciesId } from '../species';
import { advanceInPlace, cloneWorld, createDefaultWorld, setWorldFeederInPlace } from '../world';
import type { Entity, MutableWorld } from '../world-types';

/**
 * Simulation de test du distributeur au pas fin (`world-feeder.spec.ts`,
 * `testing/feeder-seed-suite.ts`, #1296, #1308) : ce n'est pas une spec, l'importer
 * n'enregistre aucun test. Hors du build de l'application (`tsconfig.app.json`).
 */

/** Pas par heure de jeu au pas fin (`SIM_DT` = 1/60 s). */
const STEPS_PER_HOUR = (DEFAULT_DAY_LENGTH_SECONDS * 60) / 24;

/**
 * Relevés des granulés par heure de jeu : toutes les 10 s simulées, plus court que la vie d'un
 * granulé (au moins 31,5 s : flottaison puis `FOOD_GROUND_SECONDS` au fond), pour voir chacun.
 */
const FOOD_CHECKS_PER_HOUR = 5;

/** Relevés d'une simulation au pas fin avec le distributeur (`feederRun`). */
export interface FeederRun {
  /** Ammoniaque avant la première ration. */
  readonly ammoniaBefore: number;
  /** Faim moyenne des corydoras à chaque heure de jeu (24 relevés par jour). */
  readonly coryHunger: readonly number[];
  /** Ammoniaque à chaque heure de jeu. */
  readonly ammonia: readonly number[];
  /** Granulés lâchés par le distributeur pendant la simulation. */
  readonly dropped: number;
  /** Granulés retirés en pourrissant (âge au moins `expiryAge`), non mangés. */
  readonly rotten: number;
  /** Faim moyenne du bac à la fin de chaque jour. */
  readonly dayEndHunger: readonly number[];
  /**
   * Granulés lâchés et pourris depuis le début, à la fin de chaque jour : les premiers jours
   * d'une simulation plus longue, sans la refaire (#1368).
   */
  readonly dayEndDropped: readonly number[];
  readonly dayEndRotten: readonly number[];
  /** Monde à la fin de la simulation. */
  readonly world: MutableWorld;
}

/** Faim moyenne des animaux `entities` ; lève une erreur s'il n'y en a aucun. */
export function meanHunger(entities: readonly Entity[]): number {
  if (entities.length === 0) {
    throw new RangeError('faim moyenne : aucun animal');
  }
  return entities.reduce((sum, animal) => sum + animal.hunger, 0) / entities.length;
}

const RUNS = new Map<string, FeederRun>();

/**
 * Bac tropical par défaut de graine `seed`, distributeur à une ration par jour, avancé de
 * `days` jours au pas fin et relevé heure par heure ; calculé une fois par graine et durée
 * (une simulation de trois jours coûte 25 à 40 s en local, bien plus sur la CI, #1313).
 */
export function feederRun(seed: number, days: number): FeederRun {
  const key = `${seed}:${days}`;
  const cached = RUNS.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const world = cloneWorld(createDefaultWorld(seed));
  if (!setWorldFeederInPlace(world, FEEDER_DEFAULT_HOURS[1])) {
    throw new RangeError(`distributeur refusé par le bac de graine ${seed}`);
  }
  const ammoniaBefore = world.water.ammonia;
  const firstFoodId = world.nextFoodId;
  const tracker = new RotTracker();
  const coryHunger: number[] = [];
  const ammonia: number[] = [];
  const dayEndHunger: number[] = [];
  const dayEndDropped: number[] = [];
  const dayEndRotten: number[] = [];
  for (let hour = 1; hour <= days * 24; hour++) {
    for (let check = 0; check < FOOD_CHECKS_PER_HOUR; check++) {
      advanceInPlace(world, STEPS_PER_HOUR / FOOD_CHECKS_PER_HOUR, DEFAULT_DAY_CLOCK);
      tracker.update(world.food);
    }
    coryHunger.push(meanHunger(world.entities.filter((animal) => animal.species === 'corydora')));
    ammonia.push(world.water.ammonia);
    if (hour % 24 === 0) {
      dayEndHunger.push(meanHunger(world.entities));
      dayEndDropped.push(world.nextFoodId - firstFoodId);
      dayEndRotten.push(tracker.rotten);
    }
  }
  const dropped = world.nextFoodId - firstFoodId;
  const run = {
    ammoniaBefore,
    coryHunger,
    ammonia,
    dropped,
    rotten: tracker.rotten,
    dayEndHunger,
    dayEndDropped,
    dayEndRotten,
    world,
  };
  RUNS.set(key, run);
  return run;
}

/** Faim et santé d'un animal à la fin d'un jour (`feederTankRun`). */
export interface AnimalHunger {
  readonly species: SpeciesId;
  readonly hunger: number;
  readonly health: number;
}

/** Relevés d'une simulation au pas fin d'un bac par défaut avec le distributeur (#1333). */
export interface FeederTankRun {
  /** Granulés lâchés par le distributeur pendant la simulation. */
  readonly dropped: number;
  /** Granulés retirés en pourrissant, non mangés. */
  readonly rotten: number;
  /** Faim et santé de chaque animal vivant à la fin de chaque jour (un tableau par jour). */
  readonly dayEnd: readonly (readonly AnimalHunger[])[];
}

const TANK_RUNS = new Map<string, FeederTankRun>();

/**
 * Bac par défaut de l'environnement `environment`, graine `seed`, distributeur à une ration par
 * jour (9 h), avancé de `days` jours au pas fin (récif et eau froide, #1333) ; calculé une fois
 * par bac, graine et durée.
 */
export function feederTankRun(
  environment: EnvironmentId,
  seed: number,
  days: number,
): FeederTankRun {
  const key = `${environment}:${seed}:${days}`;
  const cached = TANK_RUNS.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const world = cloneWorld(createDefaultWorld(seed, environment));
  if (!setWorldFeederInPlace(world, FEEDER_DEFAULT_HOURS[1])) {
    throw new RangeError(`distributeur refusé par le bac ${environment} de graine ${seed}`);
  }
  const firstFoodId = world.nextFoodId;
  const tracker = new RotTracker();
  const dayEnd: AnimalHunger[][] = [];
  for (let hour = 1; hour <= days * 24; hour++) {
    for (let check = 0; check < FOOD_CHECKS_PER_HOUR; check++) {
      advanceInPlace(world, STEPS_PER_HOUR / FOOD_CHECKS_PER_HOUR, DEFAULT_DAY_CLOCK);
      tracker.update(world.food);
    }
    if (hour % 24 === 0) {
      dayEnd.push(
        world.entities.map(({ species, hunger, health }) => ({ species, hunger, health })),
      );
    }
  }
  const run = { dropped: world.nextFoodId - firstFoodId, rotten: tracker.rotten, dayEnd };
  TANK_RUNS.set(key, run);
  return run;
}

/**
 * Compte les granulés pourris : un granulé vu à un relevé et absent du suivant a été mangé, ou
 * a pourri si son âge a atteint `expiryAge` (`stepFoodInPlace` le retire alors sans le
 * rajeunir ; l'objet retiré garde son dernier âge).
 */
class RotTracker {
  rotten = 0;
  private seen = new Set<FoodPellet>();

  update(food: readonly FoodPellet[]): void {
    const now = new Set(food);
    for (const pellet of this.seen) {
      if (!now.has(pellet) && pellet.age >= expiryAge(pellet)) {
        this.rotten++;
      }
    }
    this.seen = now;
  }
}
