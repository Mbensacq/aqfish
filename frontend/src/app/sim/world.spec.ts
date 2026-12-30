import { DEFAULT_DECOR } from './decor';
import { MAX_SEED } from '../core/random/prng';
import { SIM_DT } from './constants';
import { sphereObstacle, type Obstacle, type SphereObstacle } from './obstacles';
import { CORYDORA, GUPPY, NEON, type SpeciesId } from './species';
import {
  advance,
  advanceInPlace,
  advanceTo,
  createDefaultWorld,
  createWorld,
  step,
  ticksFor,
} from './world';
import type { World } from './world-types';

describe('createWorld', () => {
  it('crée un monde vide à t = 0 avec la graine donnée', () => {
    expect(createWorld(42)).toEqual({
      seed: 42,
      environment: 'tropical',
      tick: 0,
      time: 0,
      entities: [],
      obstacles: [],
      decor: [],
      food: [],
      nextFoodId: 0,
      nextFishId: 0,
      // Eau saine du bac tropical (#206, `freshWater`).
      water: { temperature: 24, ammonia: 0, nitrite: 0, nitrate: 0, filter: 1, ph: 7 },
    });
  });

  it.each([0, MAX_SEED])('accepte la graine limite %s', (seed) => {
    expect(createWorld(seed).seed).toBe(seed);
  });

  it.each([-1, 0.5, MAX_SEED + 1, Number.NaN])('refuse la graine %s', (seed) => {
    expect(() => createWorld(seed)).toThrow(RangeError);
  });
});

describe('sérialisation', () => {
  it('aller-retour JSON identique, avant et après des pas', () => {
    for (const world of [createWorld(42), advance(createWorld(7), 123)]) {
      const copy = JSON.parse(JSON.stringify(world)) as World;
      expect(copy).toEqual(world);
      expect(JSON.stringify(copy)).toBe(JSON.stringify(world));
    }
  });
});

describe('step', () => {
  it('avance le temps de dt et le compteur de pas de 1', () => {
    const next = step(createWorld(42), SIM_DT);
    expect(next.tick).toBe(1);
    expect(next.time).toBe(SIM_DT);
    expect(next.seed).toBe(42);
    expect(next.entities).toEqual([]);
  });

  it('utilise SIM_DT par défaut', () => {
    expect(step(createWorld(1))).toEqual(step(createWorld(1), SIM_DT));
  });

  it('ne modifie jamais son entrée', () => {
    const world = Object.freeze({ ...createWorld(42), entities: Object.freeze([]) });
    const snapshot = JSON.stringify(world);
    const next = step(world); // lèverait une TypeError en mode strict si world était muté
    expect(JSON.stringify(world)).toBe(snapshot);
    expect(next).not.toBe(world);
    expect(next.entities).not.toBe(world.entities);
  });

  it('est déterministe', () => {
    let a = createWorld(42);
    let b = createWorld(42);
    for (let i = 0; i < 100; i++) {
      a = step(a);
      b = step(b);
    }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it.each([0, -SIM_DT, Number.NaN, Number.POSITIVE_INFINITY])('refuse dt = %s', (dt) => {
    expect(() => step(createWorld(42), dt)).toThrow(RangeError);
  });
});

describe('advance', () => {
  it('équivaut à n appels de step', () => {
    let stepped = createWorld(3);
    for (let i = 0; i < 37; i++) {
      stepped = step(stepped);
    }
    expect(advance(createWorld(3), 37)).toEqual(stepped);
  });

  it('0 pas : renvoie le monde tel quel', () => {
    const world = createWorld(42);
    expect(advance(world, 0)).toBe(world);
  });

  it('ne modifie pas son entrée', () => {
    const world = createWorld(42);
    advance(world, 10);
    expect(world).toEqual(createWorld(42));
  });

  it.each([-1, 1.5, Number.NaN])('refuse %s pas', (steps) => {
    expect(() => advance(createWorld(42), steps)).toThrow(RangeError);
  });
});

describe('ticksFor / advanceTo (mode capture)', () => {
  it('atteint le temps demandé à un pas près', () => {
    const world = advanceTo(createWorld(42), 30);
    expect(world.time).toBeCloseTo(30, 9);
  });

  it('ne fait que les pas manquants depuis un monde déjà avancé', () => {
    const halfway = advance(createWorld(42), 30);
    expect(advanceTo(halfway, 1)).toEqual(advanceTo(createWorld(42), 1));
  });

  it('ne revient pas en arrière', () => {
    const world = advance(createWorld(42), 120);
    expect(advanceTo(world, 1)).toBe(world);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])('refuse le temps %s', (time) => {
    expect(() => ticksFor(time)).toThrow(RangeError);
    expect(() => advanceTo(createWorld(42), time)).toThrow(RangeError);
  });
});

describe('monde peuplé', () => {
  it('createWorld peuple dans l’ordre demandé, identifiants consécutifs', () => {
    const world = createWorld(42, [{ species: 'neon', count: 3 }]);
    expect(world.entities.map((e) => [e.id, e.species])).toEqual([
      [0, 'neon'],
      [1, 'neon'],
      [2, 'neon'],
    ]);
  });

  it('createDefaultWorld : population par défaut de chaque espèce, dans l’ordre de SPECIES', () => {
    const species = createDefaultWorld(42).entities.map((e) => e.species);
    expect(species).toEqual([
      ...Array<string>(NEON.defaultPopulation).fill('neon'),
      ...Array<string>(GUPPY.defaultPopulation).fill('guppy'),
      ...Array<string>(CORYDORA.defaultPopulation).fill('corydora'),
    ]);
  });

  it('les guppys ne changent pas la trajectoire des néons (banc entre congénères seulement)', () => {
    const alone = advance(
      // Même décor que le monde par défaut : seule la présence des autres espèces diffère.
      createWorld(42, [{ species: 'neon', count: NEON.defaultPopulation }], [], DEFAULT_DECOR),
      600,
    );
    const mixed = advance(createDefaultWorld(42), 600);
    expect(mixed.entities.filter((e) => e.species === 'neon')).toEqual(alone.entities);
  }, 30_000);

  it('effectif nul : monde vide', () => {
    expect(createWorld(42, [{ species: 'neon', count: 0 }]).entities).toEqual([]);
  });

  it.each([-1, 1.5, Number.NaN])('refuse l’effectif %s', (count) => {
    expect(() => createWorld(42, [{ species: 'neon', count }])).toThrow(RangeError);
  });

  it.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])(
    'refuse l’espèce « %s » (clé héritée du prototype)',
    (species) => {
      expect(() => createWorld(42, [{ species: species as SpeciesId, count: 1 }])).toThrow(
        RangeError,
      );
    },
  );

  it('refuse une espèce inconnue', () => {
    expect(() => createWorld(42, [{ species: 'requin' as SpeciesId, count: 1 }])).toThrow(
      RangeError,
    );
  });

  it('même graine et même temps ⇒ même monde (positions comprises)', () => {
    const a = advanceTo(createDefaultWorld(42), 20);
    const b = advanceTo(createDefaultWorld(42), 20);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    expect(a.entities[0].x).not.toBe(createDefaultWorld(42).entities[0].x);
  }, 30_000);

  it('advance(n) équivaut à n appels de step', () => {
    let stepped = createDefaultWorld(9);
    for (let i = 0; i < 50; i++) {
      stepped = step(stepped);
    }
    expect(advance(createDefaultWorld(9), 50)).toEqual(stepped);
  });

  it('ajouter un poisson ne change pas l’état initial ni le hasard des autres', () => {
    // Depuis le comportement de banc (#27), les poissons d'une espèce grégaire s'influencent :
    // la trajectoire des autres change donc, par conception. L'indépendance qui reste
    // garantie est celle du hasard (sous-générateur par entité, ADR 0003).
    const few = createWorld(5, [{ species: 'neon', count: 2 }]);
    const many = createWorld(5, [{ species: 'neon', count: 5 }]);
    expect(many.entities.slice(0, 2)).toEqual(few.entities);
  });

  it('les poissons d’un banc s’influencent : en ajouter change la trajectoire des autres', () => {
    const few = advance(createWorld(5, [{ species: 'neon', count: 2 }]), 300);
    const many = advance(createWorld(5, [{ species: 'neon', count: 5 }]), 300);
    expect(many.entities.slice(0, 2)).not.toEqual(few.entities);
  });

  it('step ne modifie pas les poissons de son entrée', () => {
    const world = createDefaultWorld(42);
    const snapshot = JSON.stringify(world);
    step(world);
    expect(JSON.stringify(world)).toBe(snapshot);
  });

  it('aller-retour JSON identique après des pas', () => {
    const world = advance(createDefaultWorld(3), 777);
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
  });
});

describe('obstacles', () => {
  const rocks = [sphereObstacle(1, 0.35, 0.15, 0.1, 0.06), sphereObstacle(0, 0, 0.2, 0, 0.08)];

  it('copiés et triés par identifiant, sérialisables en JSON', () => {
    const input = rocks.map((r) => ({ ...r }));
    const world = createWorld(42, [], input);
    expect(world.obstacles.map((o) => o.id)).toEqual([0, 1]);
    expect(world.obstacles[0]).not.toBe(input[1]);
    input[1].x = 99 as never;
    expect((world.obstacles[0] as SphereObstacle).x).toBe(0);
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
  });

  it('refuse un obstacle invalide ou un identifiant en double', () => {
    const bad = { ...rocks[0], radius: 0 } as Obstacle;
    expect(() => createWorld(42, [], [bad])).toThrow(RangeError);
    const twin = { ...rocks[1], x: -0.3 } as Obstacle;
    expect(() => createWorld(42, [], [rocks[1], twin])).toThrow(/double/);
  });

  it('sans obstacle : monde identique à celui d’avant (liste vide par défaut)', () => {
    expect(createWorld(5, [{ species: 'neon', count: 4 }], [])).toEqual(
      createWorld(5, [{ species: 'neon', count: 4 }]),
    );
  });

  it('step ne modifie pas les obstacles de son entrée', () => {
    const world = createWorld(42, [{ species: 'neon', count: 3 }], rocks);
    const snapshot = JSON.stringify(world.obstacles);
    const next = step(world);
    expect(JSON.stringify(world.obstacles)).toBe(snapshot);
    expect(next.obstacles).toEqual(world.obstacles);
  });
});

describe('temps simulé (sans dérive)', () => {
  it('reste exact pas à pas, quel que soit le découpage', () => {
    let world = createWorld(1);
    for (const n of [1, 59, 7, 1000, 3]) {
      world = advance(world, n);
      expect(world.time).toBe(world.tick * SIM_DT);
    }
    expect(step(world).time).toBe((world.tick + 1) * SIM_DT);
  });

  it('un pas libre (dt ≠ SIM_DT) cumule dt', () => {
    expect(step(createWorld(42), 0.5).time).toBe(0.5);
    expect(step(step(createWorld(42), 0.25), 0.5).time).toBe(0.75);
  });
});

describe('advanceInPlace (boucle d’affichage)', () => {
  it('modifie le monde donné, sans le remplacer, comme advance', () => {
    const world = createDefaultWorld(42);
    const entities = world.entities;
    const firstFish = world.entities[0];
    advanceInPlace(world, 37);
    expect(world).toEqual(advance(createDefaultWorld(42), 37));
    // Mêmes objets : aucune copie de l'état.
    expect(world.entities).toBe(entities);
    expect(world.entities[0]).toBe(firstFish);
  });

  it('0 pas : monde inchangé', () => {
    const world = createDefaultWorld(3);
    advanceInPlace(world, 0);
    expect(world).toEqual(createDefaultWorld(3));
  });

  it('enchaîner les appels équivaut à un seul advance', () => {
    const world = createDefaultWorld(9);
    let total = 0;
    for (let i = 0; i < 20; i++) {
      advanceInPlace(world, i % 6);
      total += i % 6;
    }
    expect(world).toEqual(advance(createDefaultWorld(9), total));
  });

  it.each([-1, 1.5, Number.NaN])('refuse %s pas sans toucher au monde', (steps) => {
    const world = createWorld(42);
    expect(() => advanceInPlace(world, steps)).toThrow(RangeError);
    expect(world).toEqual(createWorld(42));
  });
});
