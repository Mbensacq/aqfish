import { describe, expect, it } from 'vitest';

import { parseCaptureParams } from '../core/capture/capture-params';
import { PELLET_SATIATION, eatMassInPlace, foodTarget, type MutableFeeder } from './feeding';
import type { FoodPellet } from './food';
import {
  DEFAULT_FOOD_KIND,
  DIET_MATCH_SATIATION,
  DIET_MISMATCH_SATIATION,
  FOOD_KINDS,
  dietOf,
  hasKind,
  isFoodKind,
  kindSatiation,
  pelletKind,
  preferredKind,
  satiateWith,
  tagLastPelletsInPlace,
  type FoodKind,
} from './food-kind';
import { parseWorld, serializeWorld } from './save';
import { scavengeFoodInPlace } from './scavenging';
import { SPECIES, type SpeciesId } from './species';
import { speciesSheet } from './species-sheet';
import { createWorld, feed, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
const BAND = { minY: 0, maxY: 1 };
const BOX = { minX: -1, maxX: 1, minY: 0, maxY: 1, minZ: -1, maxZ: 1 };

function pellet(id: number, x: number, kind?: FoodKind): FoodPellet {
  const base = { id, x, y: 0.5, z: 0, vy: 0, age: 0, floatY: 0.9, floatTime: 2, restY: 0.1 };
  return kind === undefined ? base : { ...base, kind };
}

/** Faim d'un animal de `species` après un granulé de `kind` mangé à portée (faim 1 au départ). */
function hungerAfter(species: SpeciesId, kind: FoodKind): number {
  const fishes: MutableFeeder[] = [{ x: 0, y: 0.5, z: 0, hunger: 1, species }];
  eatMassInPlace(
    fishes,
    [pellet(0, 0, kind)],
    () => BAND,
    () => BOX,
  );
  return fishes[0].hunger;
}

describe('régimes des espèces (#892)', () => {
  it('chaque espèce du catalogue porte un régime, sourcé ou en approximation de jeu', () => {
    for (const id of SPECIES_IDS) {
      const diet = speciesSheet(id).diet;
      expect(['herbivore', 'omnivore', 'carnivore'], id).toContain(diet.value);
      expect(['source', 'approximation'], id).toContain(diet.status.kind);
      if (diet.status.kind === 'source') {
        expect(diet.status.reference.trim().length, id).toBeGreaterThan(0);
      }
      expect(dietOf(id)).toBe(diet.value);
    }
  });

  it('le régime donne le type de nourriture propre ; sans espèce, omnivore', () => {
    expect(preferredKind('herbivore')).toBe('pastilles');
    expect(preferredKind('carnivore')).toBe('proies');
    expect(preferredKind('omnivore')).toBe('paillettes');
    expect(dietOf(undefined)).toBe('omnivore');
    expect(dietOf('neritine')).toBe('herbivore');
    expect(dietOf('axolotl')).toBe('carnivore');
  });
});

describe('types de nourriture et faim (#892)', () => {
  it('les paillettes calment la faim de tous comme avant ; un omnivore mange tout pareil', () => {
    for (const diet of ['herbivore', 'omnivore', 'carnivore'] as const) {
      expect(kindSatiation(diet, 'paillettes')).toBe(PELLET_SATIATION);
    }
    for (const kind of FOOD_KINDS) {
      expect(kindSatiation('omnivore', kind)).toBe(PELLET_SATIATION);
    }
  });

  it('la nourriture du régime calme davantage, un type inadapté moins', () => {
    expect(DIET_MATCH_SATIATION).toBeGreaterThan(PELLET_SATIATION);
    expect(DIET_MISMATCH_SATIATION).toBeGreaterThan(0);
    expect(DIET_MISMATCH_SATIATION).toBeLessThan(PELLET_SATIATION);
    expect(kindSatiation('herbivore', 'pastilles')).toBe(DIET_MATCH_SATIATION);
    expect(kindSatiation('carnivore', 'proies')).toBe(DIET_MATCH_SATIATION);
    expect(kindSatiation('herbivore', 'proies')).toBe(DIET_MISMATCH_SATIATION);
    expect(kindSatiation('carnivore', 'pastilles')).toBe(DIET_MISMATCH_SATIATION);
  });

  it('satiateWith ne descend jamais sous 0', () => {
    expect(satiateWith(0.05, 'herbivore', 'pastilles')).toBe(0);
    expect(satiateWith(0, 'omnivore', 'paillettes')).toBe(0);
    expect(satiateWith(1, 'carnivore', 'proies')).toBeCloseTo(1 - DIET_MATCH_SATIATION, 12);
  });

  it('au repas, un herbivore et un carnivore profitent mieux de leur nourriture', () => {
    expect(hungerAfter('otocinclus', 'pastilles')).toBeLessThan(
      hungerAfter('otocinclus', 'paillettes'),
    );
    expect(hungerAfter('otocinclus', 'paillettes')).toBeLessThan(
      hungerAfter('otocinclus', 'proies'),
    );
    expect(hungerAfter('kuhli', 'proies')).toBeLessThan(hungerAfter('kuhli', 'paillettes'));
    expect(hungerAfter('kuhli', 'pastilles')).toBeGreaterThan(hungerAfter('kuhli', 'paillettes'));
    // Omnivore : même faim quel que soit le type.
    expect(hungerAfter('neon', 'proies')).toBe(hungerAfter('neon', 'paillettes'));
  });

  it('sans nourriture, la faim ne change pas', () => {
    const fishes: MutableFeeder[] = [{ x: 0, y: 0.5, z: 0, hunger: 0.8, species: 'kuhli' }];
    expect(
      eatMassInPlace(
        fishes,
        [],
        () => BAND,
        () => BOX,
      ),
    ).toBe(0);
    expect(fishes[0].hunger).toBe(0.8);
  });

  it('un affamé vise d’abord la nourriture de son régime, sinon la plus proche', () => {
    const def = SPECIES.kuhli;
    const fish = { x: 0, y: 0.5, z: 0, hunger: 1 };
    const out = { x: 0, y: 0, z: 0 };
    const near = pellet(0, 0.05);
    const far = pellet(1, 0.1, 'proies');
    expect(foodTarget(fish, def, [near, far], BAND, BOX, out)?.x).toBeCloseTo(0.1, 12);
    expect(foodTarget(fish, def, [near, pellet(1, 0.1)], BAND, BOX, out)?.x).toBeCloseTo(0.05, 12);
    // Proies hors de portée de perception : repli sur la paillette proche.
    const unseen = pellet(1, 0.99, 'proies');
    expect(foodTarget(fish, def, [near, unseen], BAND, BOX, out)?.x).toBeCloseTo(0.05, 12);
    // Omnivore : la plus proche, quel que soit son type.
    expect(foodTarget(fish, SPECIES.neon, [near, far], BAND, BOX, out)?.x).toBeCloseTo(0.05, 12);
  });

  it('les charognards suivent aussi leur régime', () => {
    const landed = (kind: FoodKind): FoodPellet[] => [{ ...pellet(0, 0, kind), age: 1e3 }];
    const snail = (kind: FoodKind): number => {
      const animals = [{ species: 'neritine' as SpeciesId, hunger: 1 }];
      scavengeFoodInPlace(animals, landed(kind));
      return animals[0].hunger;
    };
    expect(snail('pastilles')).toBeLessThan(snail('paillettes'));
    expect(snail('proies')).toBeGreaterThan(snail('paillettes'));
  });
});

describe('dépôt typé (#892)', () => {
  it('pelletKind : un granulé sans type est une paillette ; isFoodKind refuse l’inconnu', () => {
    expect(pelletKind(pellet(0, 0))).toBe(DEFAULT_FOOD_KIND);
    expect(pelletKind(pellet(0, 0, 'proies'))).toBe('proies');
    expect(isFoodKind('pastilles')).toBe(true);
    expect(isFoodKind('miettes')).toBe(false);
    expect(isFoodKind(3)).toBe(false);
  });

  it('tagLastPelletsInPlace type les derniers granulés seulement', () => {
    const food = [pellet(0, 0), pellet(1, 0), pellet(2, 0)];
    tagLastPelletsInPlace(food, 2, 'pastilles');
    expect(food.map(pelletKind)).toEqual(['paillettes', 'pastilles', 'pastilles']);
    tagLastPelletsInPlace(food, 0, 'proies');
    tagLastPelletsInPlace(food, 10, 'paillettes');
    expect(food.map(pelletKind)).toEqual(['paillettes', 'pastilles', 'pastilles']);
    expect(hasKind(food, 'pastilles')).toBe(true);
    expect(hasKind(food, 'proies')).toBe(false);
    expect(hasKind([], 'paillettes')).toBe(false);
  });

  it('feedInPlace dépose le type demandé ; par défaut, des granulés sans type', () => {
    const world = createWorld(7, [{ species: 'neon', count: 1 }]) as MutableWorld;
    const added = feedInPlace(world, 0, 0, 'pastilles');
    expect(added).toBeGreaterThan(0);
    expect(world.food.every((p) => p.kind === 'pastilles')).toBe(true);
    const plain = feed(createWorld(7, [{ species: 'neon', count: 1 }]), 0, 0);
    expect(plain.food.every((p) => !('kind' in p))).toBe(true);
    // Hors du bac : rien n'est déposé ni typé.
    expect(feedInPlace(world, 50, 0, 'proies')).toBe(0);
    expect(hasKind(world.food, 'proies')).toBe(false);
  });
});

describe('sauvegarde et capture (#892)', () => {
  it('une sauvegarde d’avant (granulés sans type) se relit : paillettes', () => {
    const world = feed(createWorld(3, [{ species: 'neon', count: 1 }]), 0, 0);
    const text = serializeWorld(world);
    expect(text).not.toContain('"kind"');
    const result = parseWorld(text);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.world.food.length).toBe(world.food.length);
      expect(result.world.food.every((p) => pelletKind(p) === 'paillettes')).toBe(true);
    }
  });

  it('le type des granulés est sauvegardé et relu ; un type inconnu est refusé', () => {
    const world = feed(createWorld(3, [{ species: 'neon', count: 1 }]), 0, 0, 'proies');
    const result = parseWorld(serializeWorld(world));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.world.food.map(pelletKind)).toEqual(world.food.map(() => 'proies'));
    }
    const broken = serializeWorld(world).replaceAll('"kind":"proies"', '"kind":"miettes"');
    const refused = parseWorld(broken);
    expect(refused.ok).toBe(false);
  });

  it('nourriture= donne le type des dépôts de nourrir= ; absent ou invalide : paillettes', () => {
    const kinds = (query: string): (FoodKind | undefined)[] =>
      parseCaptureParams(query).feedings.map((f) => f.kind);
    expect(kinds('?nourrir=0,5:0.1:0&nourriture=pastilles')).toEqual(['pastilles', 'pastilles']);
    expect(kinds('?nourrir=0')).toEqual([undefined]);
    expect(kinds('?nourrir=0&nourriture=miettes')).toEqual([undefined]);
    expect(kinds('?nourrir=0&nourriture=paillettes')).toEqual([undefined]);
    expect(kinds('?nourriture=proies')).toEqual([]);
  });
});
