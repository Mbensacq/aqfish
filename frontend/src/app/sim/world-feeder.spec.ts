// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { FEEDER_DEFAULT_HOURS } from './auto-feeder';
import { DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { FOOD_PER_DROP } from './food';
import { advanceInPlace, cloneWorld, createDefaultWorld, setWorldFeederInPlace } from './world';
import { FEEDER_PELLETS_PER_ANIMAL, feederDropsDue, feederRationDrops } from './world-feeder';
import type { Entity, MutableWorld } from './world-types';
import type { SpeciesId } from './species';

/** Pas par jour de jeu au pas fin (`SIM_DT` = 1/60 s). */
const STEPS_PER_DAY = DEFAULT_DAY_LENGTH_SECONDS * 60;

/**
 * Jours de jeu simulés au pas fin par le test de la ration. Deux suffisent à montrer que la
 * ration revient chaque jour et tient la faim basse : le troisième coûtait 40 s de plus sur un
 * runner chargé (130 s en tout), sans rien éprouver de nouveau (#1313).
 */
const FINE_STEP_DAYS = 2;

/**
 * Délai du test qui simule deux jours de jeu au pas fin (~9 s en local, ~90 s sur un runner
 * chargé) : au moins dix fois la durée locale (`docs/PIEGES.md`, tests longs).
 */
const FINE_STEP_TEST_MS = 180_000;

/** Faim moyenne des animaux de `world`. */
function meanHunger(world: MutableWorld): number {
  const { entities } = world;
  return entities.reduce((sum, animal) => sum + animal.hunger, 0) / entities.length;
}

/** `count` animaux de l'espèce `species`, copiés d'un poisson du bac par défaut. */
function animals(species: SpeciesId, count: number): Entity[] {
  const model = createDefaultWorld(7).entities[0];
  return Array.from({ length: count }, () => ({ ...model, species }));
}

describe('ration du distributeur réglée sur le bac (#1296)', () => {
  it('au moins un lâcher, même dans un bac vide', () => {
    expect(feederRationDrops([])).toBe(1);
    expect(feederRationDrops(animals('neon', 1))).toBe(1);
  });

  it(`${FEEDER_PELLETS_PER_ANIMAL} granulés par animal, arrondis au lâcher supérieur`, () => {
    const perDrop = FOOD_PER_DROP / FEEDER_PELLETS_PER_ANIMAL;
    expect(feederRationDrops(animals('guppy', 24))).toBe(
      Math.ceil((24 * FEEDER_PELLETS_PER_ANIMAL) / FOOD_PER_DROP),
    );
    expect(feederRationDrops(animals('guppy', 25))).toBe(Math.ceil(25 / perDrop));
    expect(feederRationDrops(animals('guppy', 26))).toBe(Math.ceil(26 / perDrop));
  });

  it('la faim ne change pas la ration : l’appareil ne voit pas les poissons', () => {
    const hungry = animals('neon', 12).map((animal) => ({ ...animal, hunger: 1 }));
    const full = animals('neon', 12).map((animal) => ({ ...animal, hunger: 0 }));
    expect(feederRationDrops(hungry)).toBe(feederRationDrops(full));
  });

  it('charognards comptés comme au gros pas ; marcheurs et amphibies non', () => {
    const fish = feederRationDrops(animals('neon', 10));
    expect(feederRationDrops([...animals('neon', 10), ...animals('cerise', 5)])).toBe(
      feederRationDrops(animals('neon', 15)),
    );
    expect(feederRationDrops([...animals('neon', 10), ...animals('axolotl', 5)])).toBe(fish);
    expect(feederRationDrops([...animals('neon', 10), ...animals('grenouille', 5)])).toBe(fish);
  });

  it('rations dues : lâchers retirés de la réserve ; aucun sans distributeur ni réserve', () => {
    const world = cloneWorld(createDefaultWorld(7));
    world.time = DEFAULT_DAY_LENGTH_SECONDS;
    expect(feederDropsDue(world, DEFAULT_DAY_CLOCK, 0)).toBe(0);
    expect(setWorldFeederInPlace(world, [9, 18])).toBe(true);
    expect(feederDropsDue(world, DEFAULT_DAY_CLOCK, world.time)).toBe(0);
    // Un jour de jeu depuis midi : 18 h puis 9 h, deux rations.
    expect(feederDropsDue(world, DEFAULT_DAY_CLOCK, 0)).toBe(2 * feederRationDrops(world.entities));
    expect(world.feeder!.stock).toBe(12);
    (world.feeder as { stock: number }).stock = 0;
    expect(feederDropsDue(world, DEFAULT_DAY_CLOCK, 0)).toBe(0);
    expect(world.feeder!.stock).toBe(0);
  });

  it(
    'pas fin, bac tropical par défaut, une ration par jour : faim moyenne sous 0,8 deux jours de suite',
    () => {
      const world = cloneWorld(createDefaultWorld(1));
      expect(setWorldFeederInPlace(world, FEEDER_DEFAULT_HOURS[1])).toBe(true);
      const ammoniaBefore = world.water.ammonia;
      const means: number[] = [];
      for (let day = 1; day <= FINE_STEP_DAYS; day++) {
        advanceInPlace(world, STEPS_PER_DAY, DEFAULT_DAY_CLOCK);
        means.push(meanHunger(world));
      }
      // Avant #1296 : 0,9 à 1 dès le premier jour (granulés tombés au coin, pas mangés).
      for (const mean of means) {
        expect(mean).toBeLessThan(0.8);
      }
      expect(means).toHaveLength(FINE_STEP_DAYS);
      expect(world.feeder!.stock).toBe(14 - FINE_STEP_DAYS);
      // Les rations sont mangées : aucun granulé ne reste à pourrir au fond.
      expect(world.food).toHaveLength(0);
      expect(world.water.ammonia).toBeGreaterThan(ammoniaBefore);
    },
    FINE_STEP_TEST_MS,
  );
});
