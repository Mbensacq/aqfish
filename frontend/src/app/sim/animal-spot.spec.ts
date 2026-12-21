// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  animalsOfSpecies,
  animalUnderRay,
  SPOT_BODY_SHARE,
  SPOT_MIN_RADIUS,
  spotRadius,
  type SpottableAnimal,
} from './animal-spot';
import { SPECIES, type SpeciesId } from './species';

function at(id: number, x: number, y = 0, z = 0, species: SpeciesId = 'neon'): SpottableAnimal {
  return { id, species, x, y, z };
}

describe('spotRadius (#919)', () => {
  it('suit la longueur du corps, sans descendre sous le rayon minimal', () => {
    expect(spotRadius('koi')).toBeCloseTo(SPECIES.koi.bodyLength * SPOT_BODY_SHARE, 12);
    expect(spotRadius('neon')).toBeGreaterThanOrEqual(SPOT_MIN_RADIUS);
    for (const species of Object.keys(SPECIES) as SpeciesId[]) {
      expect(spotRadius(species)).toBeGreaterThanOrEqual(SPOT_MIN_RADIUS);
    }
  });
});

describe('animalUnderRay (#919)', () => {
  it('aucun animal, direction nulle ou non finie : rien', () => {
    expect(animalUnderRay([], [0, 0, 0], [1, 0, 0])).toBeNull();
    expect(animalUnderRay([at(1, 1)], [0, 0, 0], [0, 0, 0])).toBeNull();
    expect(animalUnderRay([at(1, 1)], [0, 0, 0], [Number.NaN, 0, 0])).toBeNull();
    expect(animalUnderRay([at(1, 1)], [0, 0, 0], [Number.POSITIVE_INFINITY, 0, 0])).toBeNull();
  });

  it('animal sur le rayon, à la limite de son rayon, au-delà, ou derrière la caméra', () => {
    const radius = spotRadius('neon');
    expect(animalUnderRay([at(1, 1)], [0, 0, 0], [5, 0, 0])?.id).toBe(1);
    expect(animalUnderRay([at(1, 1, radius * 0.99)], [0, 0, 0], [1, 0, 0])?.id).toBe(1);
    expect(animalUnderRay([at(1, 1, radius * 1.01)], [0, 0, 0], [1, 0, 0])).toBeNull();
    expect(animalUnderRay([at(1, -1)], [0, 0, 0], [1, 0, 0])).toBeNull();
  });

  it('deux voisins de banc : celui que le rayon vise le mieux, même plus loin', () => {
    const radius = spotRadius('neon');
    const near = at(1, 0.5, radius * 0.8);
    const aimed = at(2, 0.8, radius * 0.1);
    expect(animalUnderRay([near, aimed], [0, 0, 0], [1, 0, 0])?.id).toBe(2);
  });

  it('deux animaux alignés sur le rayon : le plus proche de la caméra', () => {
    const animals = [at(1, 0.9), at(2, 0.3), at(3, 0.6)];
    expect(animalUnderRay(animals, [0, 0, 0], [1, 0, 0])?.id).toBe(2);
  });

  it('un grand animal se vise de plus loin qu’un petit', () => {
    const offset = (spotRadius('neon') + spotRadius('koi')) / 2;
    const animals = [at(1, 1, offset, 0, 'neon'), at(2, 1, -offset, 0, 'koi')];
    expect(animalUnderRay(animals, [0, 0, 0], [1, 0, 0])?.id).toBe(2);
  });
});

describe('animalsOfSpecies (#919)', () => {
  it('identifiants de l’espèce, dans l’ordre du monde ; vide sinon', () => {
    const animals = [at(4, 0), at(7, 0, 0, 0, 'guppy'), at(9, 0)];
    expect(animalsOfSpecies(animals, 'neon')).toEqual([4, 9]);
    expect(animalsOfSpecies(animals, 'koi')).toEqual([]);
    expect(animalsOfSpecies([], 'neon')).toEqual([]);
  });
});
