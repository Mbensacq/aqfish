import { deriveSeed, prngOutput } from '../core/random/prng';
import type { DecorItem } from './decor';
import { environmentWater } from './environment';
import { fryCover } from './fry';
import {
  ADULT_SHRIMP_RISK,
  canHatch,
  clutchSize,
  endedWindow,
  endedWindowCount,
  isColonySpecies,
  isShrimpFemale,
  shrimpPlace,
  stepShrimpColonyInPlace,
  YOUNG_SHRIMP_RISK,
  type BirthYoung,
} from './shrimp-colony';
import { isShrimpHiding } from './shrimp-molt';
import type { SpeciesId } from './species';
import type { MutableWaterState } from './water';
import { cloneWorld, createWorld } from './world';
import type { Entity, Mutable, World } from './world-types';

/** Colonie de crevettes (#836, ADR 0180) : valeurs exactes et seuils du modèle (#26). */

const SEED = 4;
/** Sel des tirages de prédation, recopié du modèle : le tirage attendu est recalculé ici. */
const HUNT_SALT = 0x5a7e;

/** Groupe d'animaux d'une espèce ; `growth` : âge des jeunes, absent pour des adultes. */
interface Group {
  readonly species: SpeciesId;
  readonly count: number;
  readonly growth?: number;
}

/**
 * Bac tropical au temps `time`, à l'eau bonne, peuplé à la main (aucun plafond de naissance) :
 * animaux en pleine santé, sans faim, au point (0 ; 0,05 ; 0), identifiants 0, 1, 2…
 */
function tankAt(time: number, groups: readonly Group[], decor: DecorItem[] = []): Mutable<World> {
  const world = cloneWorld(
    createWorld(SEED, [{ species: 'cerise', count: 1 }], [], decor, 'tropical'),
  );
  (world.water as MutableWaterState).filter = 1;
  const model = world.entities[0];
  const entities = groups.flatMap(({ species, count, growth }) =>
    Array.from({ length: count }, () => ({ species, ...(growth === undefined ? {} : { growth }) })),
  );
  world.entities = entities.map((own, id): Entity => ({
    ...model,
    ...own,
    id,
    x: 0,
    y: 0.05,
    z: 0,
    health: 1,
    hunger: 0,
  }));
  world.time = time;
  return world;
}

/** Ajoute un jeune en pleine eau (y = 0,3), sans plafond. */
const birth: BirthYoung = (world, species, near) => {
  const young = { ...(near as Entity), id: world.entities.length, species, y: 0.3, growth: 0 };
  (world.entities as Entity[]).push(young);
  return young;
};

const noBirth: BirthYoung = () => {
  throw new Error('aucune naissance attendue');
};

const shrimpIds = (world: World): number[] =>
  world.entities.filter((animal) => animal.species === 'cerise').map((animal) => animal.id);

/** Crevettes attendues après la fenêtre `window`, mangées avec la probabilité 1 − exp(−`load`). */
function expectedSurvivors(world: World, window: number, load: number): number[] {
  const draw = (id: number): number =>
    prngOutput(deriveSeed(deriveSeed(SEED, id), window ^ HUNT_SALT)) / 2 ** 32;
  return world.entities
    .filter((animal) => animal.species === 'cerise')
    .filter(
      (shrimp) =>
        isShrimpHiding(shrimp, SEED, world.time) || draw(shrimp.id) >= 1 - Math.exp(-load),
    )
    .map((shrimp) => shrimp.id);
}

describe('colonie de crevettes : règles simples', () => {
  it('seule la crevette cerise vit en colonie ; les femelles ont un identifiant entier impair', () => {
    expect(isColonySpecies('cerise')).toBe(true);
    expect(isColonySpecies('neritine')).toBe(false);
    expect([0, 1, 2, 3, 1.5].map((id) => isShrimpFemale({ id }))).toEqual([
      false,
      true,
      false,
      true,
      false,
    ]);
  });

  it('shrimpPlace : une place tous les 3 L, au litre près, aucune pour un volume négatif', () => {
    expect([2.99, 3, 5.99, 6, 54].map(shrimpPlace)).toEqual([0, 1, 1, 2, 18]);
    expect(Object.is(shrimpPlace(-3), 0)).toBe(true);
  });

  it('clutchSize : tailles figées, qui dépendent de la graine, de la mère et de la couvée', () => {
    const clutches = [0, 1, 2, 3, 4, 5, 6, 7];
    expect(clutches.map((k) => clutchSize(9, 3, k))).toEqual([2, 3, 2, 2, 3, 2, 3, 4]);
    expect(clutches.map((k) => clutchSize(9, 5, k))).toEqual([4, 4, 4, 2, 2, 4, 4, 3]);
    expect(clutches.map((k) => clutchSize(10, 3, k))).toEqual([3, 3, 4, 3, 4, 3, 2, 4]);
  });

  it('endedWindow : rang de la dernière fenêtre achevée, départ exclu et fin incluse', () => {
    expect(endedWindow(119, 120, 60)).toBe(1);
    expect(endedWindow(120, 179.9, 60)).toBe(-1);
    expect(endedWindow(0, 180, 60)).toBe(2);
    expect(endedWindowCount(119, 120, 60)).toBe(1);
    expect(endedWindowCount(120, 60, 60)).toBe(0);
  });

  it('endedWindow : une fin arrondie juste sous la fenêtre l’achève quand même', () => {
    expect(endedWindow(55, 59.99999999999999, 60)).toBe(0);
    expect(endedWindowCount(55, 59.99999999999999, 60)).toBe(1);
  });

  it('canHatch : juste sous le seuil de faim oui, santé à peine entamée non', () => {
    const [, female] = tankAt(0, [{ species: 'cerise', count: 2 }]).entities;
    const good = { goodWater: true, phOut: false };
    expect(canHatch({ ...female, hunger: 0.749 }, good)).toBe(true);
    expect(canHatch({ ...female, hunger: 0.75 }, good)).toBe(false);
    expect(canHatch({ ...female, health: 0.999 }, good)).toBe(false);
  });
});

describe('colonie de crevettes : éclosions', () => {
  it('chaque femelle pose sa couvée au fond, à sa hauteur, à la fin de la couvée', () => {
    const world = tankAt(1200, [{ species: 'cerise', count: 4 }]);
    const size = clutchSize(SEED, 1, 0) + clutchSize(SEED, 3, 0);

    expect(stepShrimpColonyInPlace(world, 5, birth, 300)).toBe(size);
    expect(world.entities).toHaveLength(4 + size);
    expect(world.entities.slice(4).every((young) => young.y === 0.05)).toBe(true);
  });

  it('rien hors d’une fin de couvée, ni sans crevette', () => {
    const between = tankAt(1260, [{ species: 'cerise', count: 4 }]);
    const without = tankAt(1200, [{ species: 'neritine', count: 4 }]);

    expect(stepShrimpColonyInPlace(between, 5, noBirth, 300)).toBe(0);
    expect(stepShrimpColonyInPlace(without, 5, noBirth, 300)).toBe(0);
  });

  it('la colonie s’arrête exactement à sa place, les autres espèces ne comptent pas', () => {
    const world = tankAt(1200, [
      { species: 'cerise', count: 4 },
      { species: 'neritine', count: 6 },
    ]);

    expect(stepShrimpColonyInPlace(world, 5, birth, 15)).toBe(1);
    expect(shrimpIds(world)).toHaveLength(5);
  });

  it('sans volume donné, la place est celle du bac', () => {
    const world = tankAt(1200, [{ species: 'cerise', count: 4 }]);
    const given = tankAt(1200, [{ species: 'cerise', count: 4 }]);

    expect(stepShrimpColonyInPlace(world, 5, birth)).toBe(
      stepShrimpColonyInPlace(given, 5, birth, 300),
    );
  });

  it('un plafond de naissance atteint arrête toutes les mères, les jeunes déjà nés comptent', () => {
    const world = tankAt(1200, [{ species: 'cerise', count: 4 }]);
    let calls = 0;
    const capped: BirthYoung = (...args) => (++calls > 1 ? null : birth(...args));

    expect(stepShrimpColonyInPlace(world, 5, capped, 300)).toBe(1);
    expect(calls).toBe(2);
  });

  it('une couvée sans naissance arrête le pas : les couvées suivantes ne sont pas tentées', () => {
    const world = tankAt(2400, [{ species: 'cerise', count: 4 }]);
    let calls = 0;
    const full: BirthYoung = () => {
      calls += 1;
      return null;
    };

    expect(endedWindowCount(0, 2400, 1200)).toBe(2);
    expect(stepShrimpColonyInPlace(world, 2400, full, 300)).toBe(0);
    expect(calls).toBe(1);
  });

  it('eau à surveiller ou pH hors de la plage tolérée : aucune éclosion', () => {
    const dirty = tankAt(1200, [{ species: 'cerise', count: 4 }]);
    (dirty.water as MutableWaterState).ammonia = 1;
    const acid = tankAt(1200, [{ species: 'cerise', count: 4 }]);
    (acid.water as MutableWaterState).ph = 4.5;

    expect(stepShrimpColonyInPlace(dirty, 5, noBirth, 300)).toBe(0);
    expect(stepShrimpColonyInPlace(acid, 5, noBirth, 300)).toBe(0);
  });
});

describe('colonie de crevettes : prédation', () => {
  /** Vérifie les crevettes restantes et la perte renvoyée, au risque cumulé `load`. */
  function expectHunt(world: Mutable<World>, window: number, load: number, dt = 5): void {
    const before = shrimpIds(world);
    const expected = expectedSurvivors(world, window, load);
    const change = stepShrimpColonyInPlace(world, dt, noBirth, 0);

    expect(shrimpIds(world)).toEqual(expected);
    expect(change).toBe(expected.length - before.length);
    expect(expected.length).toBeLessThan(before.length);
  }

  it('risques : un adulte en 2 400 s, un jeune à découvert en 600 s', () => {
    expect(ADULT_SHRIMP_RISK).toBe(1 / 2400);
    expect(YOUNG_SHRIMP_RISK).toBe(1 / 600);
  });

  it('adultes : deux poissons rouges, risque 2 × 60 / 2 400 par fenêtre', () => {
    const world = tankAt(120, [
      { species: 'rouge', count: 2 },
      { species: 'cerise', count: 300 },
    ]);
    expectHunt(world, 1, 0.05);
  });

  it('jeunes à découvert : mangeurs d’adultes et de jeunes s’ajoutent', () => {
    const world = tankAt(120, [
      { species: 'rouge', count: 1 },
      { species: 'guppy', count: 2 },
      { species: 'cerise', count: 300, growth: 0 },
    ]);
    expectHunt(world, 1, 0.3);
  });

  it('autant de mangeurs d’adultes que de jeunes : les deux comptent', () => {
    const world = tankAt(120, [
      { species: 'rouge', count: 1 },
      { species: 'guppy', count: 1 },
      { species: 'cerise', count: 300, growth: 0 },
    ]);
    expectHunt(world, 1, 0.2);
  });

  it('la première crevette de la liste est chassée comme les autres', () => {
    const world = tankAt(120, [
      { species: 'cerise', count: 3, growth: 0 },
      { species: 'guppy', count: 60 },
    ]);
    expectHunt(world, 1, 6);
    expect(shrimpIds(world)).not.toContain(0);
  });

  it('un pas de trois fenêtres compose leur risque, tiré à la dernière', () => {
    const world = tankAt(180, [
      { species: 'guppy', count: 2 },
      { species: 'cerise', count: 300, growth: 0 },
    ]);
    expectHunt(world, 2, 0.6, 180);
  });

  it('les guppys laissent les adultes, les alevins de guppy laissent tout le monde', () => {
    const adults = tankAt(120, [
      { species: 'guppy', count: 4 },
      { species: 'cerise', count: 50 },
    ]);
    const fry = tankAt(120, [
      { species: 'guppy', count: 4, growth: 0 },
      { species: 'cerise', count: 50, growth: 0 },
    ]);

    expect(stepShrimpColonyInPlace(adults, 5, noBirth, 0)).toBe(0);
    expect(stepShrimpColonyInPlace(fry, 5, noBirth, 0)).toBe(0);
    expect(shrimpIds(fry)).toHaveLength(50);
  });

  it('un refuge partiel réduit le risque des jeunes de la part couverte', () => {
    const tuft: DecorItem = {
      kind: 'plant',
      form: 'tuft',
      x: 0,
      z: 0,
      rotation: 0,
      scale: 1,
      seed: 300,
    };
    const world = tankAt(
      120,
      [
        { species: 'guppy', count: 6 },
        { species: 'cerise', count: 300, growth: 0 },
      ],
      [tuft],
    );
    const surface = environmentWater(world).maxY;
    const covered = fryCover([tuft], 0, 0, world.water.plantGrowth, surface) / 0.03;

    expect(covered).toBeGreaterThan(0.1);
    expect(covered).toBeLessThan(0.9);
    expectHunt(world, 1, 0.6 * (1 - covered));
  });
});
