import { describe, expect, it } from 'vitest';

import { scenarioStartWorld } from './classroom-scenario';
import { DIET_SCENARIO, DIET_SPECIES, DIET_START_DEFICIENCY } from './classroom-scenario-diet';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { FLOOR_FOOD_CLOSE_DISTANCE, nearsFloorFood } from './feeding';
import { DEFICIENCY_RELIEVED } from './scenario-deficiency';
import { advanceInPlace, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

/**
 * Pastilles végétales lâchées à l'écart du centre (#1315) : au bac de départ de « Chacun son
 * régime », six otocinclus carencés, deux dépôts matin et soir pendant trois jours de jeu au pas
 * fin. Avant le correctif, des granulés posés à quelques centimètres d'un rocher ou d'une plante
 * n'étaient presque jamais mangés : l'évitement des obstacles (portée `AVOID_ZONE`) repoussait
 * le poisson à chaque approche, et il tournait autour du granulé sans l'atteindre. Le poisson
 * qui vise de la nourriture posée au fond, à moins de 10 cm, passe maintenant à l'évitement
 * rapproché (`nearsFloorFood`, `closeAvoid`), comme le gardien d'une ponte.
 *
 * Grille (en mètres) : x ∈ {-0,15 ; 0 ; 0,15}, z ∈ {-0,1 ; 0 ; 0,1}. Les six points hors de
 * la colonne du centre (x ≠ 0) étaient à « aucun repas » ou presque sur `main` (#1315) ; cinq
 * sur six sont maintenant nourris (critère de l'issue : au moins cinq).
 */

/**
 * Délai des tests qui simulent des jours de jeu au pas fin (`docs/PIEGES.md`, tests longs) :
 * 1 à 2,5 s par point hors de vitest, quelques fois plus sous vitest et sur le runner.
 */
const LONG_TEST_MS = 180_000;

/** Pas fins d'une minute de jeu, et minutes entre deux repas (matin et soir). */
const CHUNK_STEPS = Math.round(60 / SIM_DT);
const MEAL_MINUTES = DEFAULT_DAY_LENGTH_SECONDS / 2 / 60;
/** Trois jours de jeu, deux repas par jour, deux clics (dépôts) par repas. */
const MEALS = 3 * 2;
const CLICKS_PER_MEAL = 2;

/** Otocinclus sous `DEFICIENCY_RELIEVED` (0,3) dans `world`. */
function relieved(world: MutableWorld): number {
  return world.entities.filter(
    (animal) => animal.species === DIET_SPECIES && (animal.deficiency ?? 0) < DEFICIENCY_RELIEVED,
  ).length;
}

/**
 * Nourrit le bac de départ en (x, z) de pastilles végétales, deux dépôts matin et soir, au pas
 * fin, jusqu'à trois jours de jeu ; s'arrête dès que `enough` otocinclus sont sous 0,3 (le
 * critère est atteint, la suite ne le défait pas dans ce délai). Renvoie leur nombre.
 */
function relievedAfterMeals(x: number, z: number, enough: number): number {
  const world = scenarioStartWorld(DIET_SCENARIO);
  for (let meal = 0; meal < MEALS; meal++) {
    for (let click = 0; click < CLICKS_PER_MEAL; click++) {
      feedInPlace(world, x, z, 'pastilles');
    }
    for (let minute = 0; minute < MEAL_MINUTES; minute++) {
      advanceInPlace(world, CHUNK_STEPS);
      if (relieved(world) >= enough) {
        return relieved(world);
      }
    }
  }
  return relieved(world);
}

/**
 * Points hors du centre où les pastilles se posent sur le sable. Le sixième, (-0,15 ; -0,1),
 * tombe sur la roche de gauche : voir `ON_ROCK` (#1344).
 */
const OFF_CENTER: readonly (readonly [number, number])[] = [
  [-0.15, 0],
  [-0.15, 0.1],
  [0.15, -0.1],
  [0.15, 0],
  [0.15, 0.1],
];

describe('nearsFloorFood : nourriture posée au fond, toute proche (#1315)', () => {
  const hard = { hard: { minX: -0.5, maxX: 0.5, minY: 0.09, maxY: 0.5, minZ: -0.2, maxZ: 0.2 } };

  it('vrai au plancher de nage, à moins de 10 cm à l’horizontale, quelle que soit la hauteur', () => {
    expect(FLOOR_FOOD_CLOSE_DISTANCE).toBe(0.1);
    expect(nearsFloorFood({ x: 0, z: 0 }, { x: 0, y: 0.09, z: 0 }, hard)).toBe(true);
    expect(nearsFloorFood({ x: 0.05, z: 0.05 }, { x: 0, y: 0.09, z: 0 }, hard)).toBe(true);
    expect(nearsFloorFood({ x: 0.0999, z: 0 }, { x: 0, y: 0.08, z: 0 }, hard)).toBe(true);
  });

  it('faux au-dessus du plancher (granulé en chute) ou à 10 cm et plus', () => {
    expect(nearsFloorFood({ x: 0, z: 0 }, { x: 0, y: 0.0901, z: 0 }, hard)).toBe(false);
    expect(nearsFloorFood({ x: 0.1, z: 0 }, { x: 0, y: 0.09, z: 0 }, hard)).toBe(false);
    expect(nearsFloorFood({ x: 0.08, z: 0.08 }, { x: 0, y: 0.09, z: 0 }, hard)).toBe(false);
  });
});

describe('otocinclus : pastilles lâchées à l’écart du centre (#1315)', () => {
  it('départ : six otocinclus carencés à 0,6', () => {
    const world = scenarioStartWorld(DIET_SCENARIO);
    const deficiencies = world.entities.map((animal) => animal.deficiency ?? 0);
    expect(deficiencies).toHaveLength(6);
    for (const deficiency of deficiencies) {
      expect(deficiency).toBeCloseTo(DIET_START_DEFICIENCY, 12);
    }
  });

  it(
    'au centre, les six passent sous 0,3 en trois jours',
    () => {
      expect(relievedAfterMeals(0, 0, 6)).toBe(6);
    },
    LONG_TEST_MS,
  );

  it.each(OFF_CENTER)(
    'en (%s ; %s), au moins quatre sur six passent sous 0,3 en trois jours',
    (x, z) => {
      expect(relievedAfterMeals(x, z, 4)).toBeGreaterThanOrEqual(4);
    },
    LONG_TEST_MS,
  );
});

/**
 * Pastilles lâchées sur un rocher (#1344) : elles glissent au sable libre, hors de la forme de
 * collision (`sim/pellet-slide.ts`). Avant le correctif, aucun otocinclus n'était nourri en ces
 * trois points (sonde de l'issue). Le quatrième point de la sonde, (-0,3 ; -0,1), glisse dans
 * le passage entre les deux rochers de gauche : trois otocinclus sur six seulement en trois
 * jours (mesure du cycle 524), couvert par `pellet-slide.spec.ts` (pastilles posées sur le sable
 * libre).
 */
const ON_ROCK: readonly (readonly [number, number])[] = [
  [-0.15, -0.1],
  [0.3, 0],
  [0.3, 0.1],
];

describe('otocinclus : pastilles lâchées sur un rocher (#1344)', () => {
  it.each(ON_ROCK)(
    'en (%s ; %s), au moins quatre sur six passent sous 0,3 en trois jours',
    (x, z) => {
      expect(relievedAfterMeals(x, z, 4)).toBeGreaterThanOrEqual(4);
    },
    LONG_TEST_MS,
  );
});
