// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { scenarioStartWorld } from './classroom-scenario';
import { CLASSROOM_SCENARIOS, DIRTY_FILTER_START_SPONGE } from './classroom-scenarios';
import { TAP_RINSE_LOSS, rinseFilterInPlace, spongeDirt } from './filter-rinse';
import { addTank, createRoom } from './room-state';
import { parseWorld, parseWorldBody, savedWorld, serializeWorld } from './save';
import { frenchProblem, type SaveProblem } from './save-problem-text';
import { changeWaterInPlace, copyWater, freshWater, readWater } from './water';
import { createDefaultWorld, rinseWorldFilterInPlace } from './world';
import type { MutableWorld } from './world-types';
import { SLUDGE_START_SPONGE } from './classroom-scenario-sludge';
import { TAP_RINSE_START_SPONGE } from './classroom-scenario-tap-rinse';

/** Bac tropical par défaut dont l'éponge est encrassée à `dirt`. */
function dirtyWorld(dirt: number): MutableWorld {
  const world = createDefaultWorld(7, 'tropical') as MutableWorld;
  world.water = { ...world.water, spongeDirt: dirt };
  return world;
}

/** Corps de sauvegarde (unités mg/L) d'un bac dont l'eau porte `spongeDirt: value`. */
function bodyWithDirt(value: unknown): Record<string, unknown> {
  const body = structuredClone(savedWorld(createDefaultWorld(7, 'tropical'))) as unknown as Record<
    string,
    unknown
  >;
  body['water'] = { ...(body['water'] as Record<string, unknown>), spongeDirt: value };
  return body;
}

/** Relit `body` avec `parseWorldBody` : le monde, ou les problèmes en français. */
function parseBody(body: Record<string, unknown>): MutableWorld | string[] {
  const problems: SaveProblem[] = [];
  const world = parseWorldBody(body, problems);
  return world ?? problems.map(frenchProblem);
}

describe('encrassement de l’éponge : état de départ (#1162)', () => {
  it('vaut 0 dans le bac par défaut de chaque environnement, sans champ écrit', () => {
    for (const environment of ['tropical', 'bassin', 'paludarium', 'recif'] as const) {
      const world = createDefaultWorld(1, environment);
      expect(spongeDirt(world.water)).toBe(0);
      expect('spongeDirt' in world.water).toBe(false);
    }
  });

  it('vaut 0 dans un bac neuf ajouté à la pièce', () => {
    const result = addTank(createRoom(3), {
      environment: 'tropical',
      size: 'petit',
      placement: { supportId: null, x: 2.5, z: 2, quarter: 0 },
    });
    if (!result.ok) {
      throw new Error(`ajout refusé : ${result.reason}`);
    }
    const added = result.room.tanks.find((t) => t.id === result.id);
    expect(added).toBeDefined();
    expect(spongeDirt(added!.world.water)).toBe(0);
    expect('spongeDirt' in added!.world.water).toBe(false);
  });

  it('vaut 0 au départ de chaque scénario guidé, sauf « Le filtre encrassé » (#1165), « Le bac qui se bouche » (#1263) et « Le filtre qu’on ne rince pas au robinet » (#1287)', () => {
    expect(CLASSROOM_SCENARIOS.length).toBeGreaterThan(0);
    const dirty: Readonly<Record<string, number>> = {
      'filtre-encrasse': DIRTY_FILTER_START_SPONGE,
      'bac-bouche': SLUDGE_START_SPONGE,
      'filtre-robinet': TAP_RINSE_START_SPONGE,
    };
    for (const scenario of CLASSROOM_SCENARIOS) {
      const start = scenarioStartWorld(scenario);
      const expected = dirty[scenario.id] ?? 0;
      expect(spongeDirt(start.water), scenario.id).toBe(expected);
    }
  });
});

describe('spongeDirt : lecture défensive (#1162)', () => {
  it('rend la valeur dans [0, 1] telle quelle', () => {
    expect(spongeDirt({ spongeDirt: 0 })).toBe(0);
    expect(spongeDirt({ spongeDirt: 0.37 })).toBe(0.37);
    expect(spongeDirt({ spongeDirt: 1 })).toBe(1);
  });

  it('absent ou non fini : 0 ; hors bornes : ramené dans [0, 1]', () => {
    expect(spongeDirt({})).toBe(0);
    expect(spongeDirt({ spongeDirt: Number.NaN })).toBe(0);
    expect(spongeDirt({ spongeDirt: Number.POSITIVE_INFINITY })).toBe(0);
    expect(spongeDirt({ spongeDirt: -0.2 })).toBe(0);
    expect(spongeDirt({ spongeDirt: 1.5 })).toBe(1);
  });
});

describe('encrassement de l’éponge : rinçage (#1162)', () => {
  it('dans l’eau du bac : remis à 0, rien d’autre ne change', () => {
    const rest = copyWater(freshWater('tropical'));
    const water = copyWater({ ...rest, spongeDirt: 0.8 });
    rinseFilterInPlace(water, 'bac');
    expect(spongeDirt(water)).toBe(0);
    expect('spongeDirt' in water).toBe(false);
    expect(water).toEqual(rest);
  });

  it('au robinet : remis à 0, et le chlore tue toujours une part des bactéries (#606)', () => {
    const water = copyWater({ ...freshWater('tropical'), spongeDirt: 1 });
    rinseFilterInPlace(water, 'robinet');
    expect('spongeDirt' in water).toBe(false);
    expect(water.filter).toBeCloseTo(1 - TAP_RINSE_LOSS, 12);
    expect(water.cycling).toBe(true);
  });

  it('au robinet sans filtre (efficacité nulle) : l’éponge est quand même propre', () => {
    const water = copyWater({ ...freshWater('tropical'), filter: 0, spongeDirt: 0.5 });
    rinseFilterInPlace(water, 'robinet');
    expect('spongeDirt' in water).toBe(false);
    expect(water.filter).toBe(0);
    expect(water.cycling).toBeUndefined();
  });

  it('éponge déjà propre : le rinçage dans l’eau du bac ne change rien', () => {
    const water = copyWater(freshWater('tropical'));
    const before = { ...water };
    rinseFilterInPlace(water, 'bac');
    expect(water).toEqual(before);
  });

  it('par le monde (`rinseWorldFilterInPlace`), dans les deux eaux', () => {
    for (const rinse of ['bac', 'robinet'] as const) {
      const world = dirtyWorld(0.6);
      rinseWorldFilterInPlace(world, rinse);
      expect(spongeDirt(world.water), rinse).toBe(0);
    }
  });

  it('le changement d’eau n’y touche pas (l’éponge reste dans le filtre)', () => {
    const water = copyWater({ ...freshWater('tropical'), spongeDirt: 0.4 });
    changeWaterInPlace(water, 'tropical', 0.5);
    expect(water.spongeDirt).toBe(0.4);
  });
});

describe('encrassement de l’éponge : sauvegarde (#1162)', () => {
  it('traverse une sauvegarde, bornes comprises', () => {
    for (const dirt of [0, 0.25, 1]) {
      const parsed = parseWorld(serializeWorld(dirtyWorld(dirt)));
      if (!parsed.ok) {
        throw new Error(`sauvegarde refusée : ${parsed.error}`);
      }
      expect(parsed.world.water.spongeDirt).toBe(dirt);
      expect(spongeDirt(parsed.world.water)).toBe(dirt);
    }
  });

  it('une sauvegarde sans le champ se relit avec une éponge propre', () => {
    const world = parseBody(bodyWithDirt(undefined));
    // `spongeDirt: undefined` n'est pas une propriété écrite en JSON : on la retire.
    const body = bodyWithDirt(0);
    delete (body['water'] as Record<string, unknown>)['spongeDirt'];
    const old = parseBody(body);
    for (const read of [world, old]) {
      if (Array.isArray(read)) {
        throw new Error(`corps refusé : ${read.join(' ; ')}`);
      }
      expect(spongeDirt(read.water)).toBe(0);
      expect('spongeDirt' in read.water).toBe(false);
    }
  });

  it('parseWorldBody relit une valeur dans [0, 1]', () => {
    for (const dirt of [0, Number.MIN_VALUE, 0.5, 1]) {
      const read = parseBody(bodyWithDirt(dirt));
      if (Array.isArray(read)) {
        throw new Error(`corps refusé : ${read.join(' ; ')}`);
      }
      expect(read.water.spongeDirt).toBe(dirt);
    }
  });

  it('parseWorldBody refuse une valeur hors bornes ou non numérique, avec un message', () => {
    const invalid: unknown[] = [
      -Number.MIN_VALUE,
      -0.1,
      1.0000001,
      2,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      '0.5',
      null,
      true,
      [0.5],
      {},
    ];
    for (const value of invalid) {
      expect(parseBody(bodyWithDirt(value)), String(value)).toEqual([
        'eau : spongeDirt doit être un nombre dans [0, 1]',
      ]);
    }
  });

  it('readWater : même message, et l’éponge n’empêche pas la lecture du reste', () => {
    expect(readWater({ ...freshWater('tropical'), spongeDirt: -1 }, 'tropical')).toEqual({
      ok: false,
      error: 'eau : spongeDirt doit être un nombre dans [0, 1]',
    });
    const ok = readWater({ ...freshWater('tropical'), spongeDirt: 0.3 }, 'tropical');
    expect(ok.ok && ok.water.spongeDirt).toBe(0.3);
  });
});
