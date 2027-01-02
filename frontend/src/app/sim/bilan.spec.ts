import { describe, expect, it } from 'vitest';

import { ENVIRONMENT_IDS } from './environment';
import {
  DENSITY_THRESHOLDS,
  FRY_REFUGE_SUFFICIENT,
  MAX_REVIEW_POINTS,
  OVERFEEDING_PELLETS,
  REVIEW_ORDER,
  describedWorldReview,
  tankReview,
  worldReview,
  type ReviewInput,
} from './bilan';
import { setPopulation } from './population';
import { DEFAULT_WATER_SAMPLE } from './water-dashboard';
import { birthYoungInPlace, cloneWorld, createDefaultWorld, createWorld } from './world';

const LITERS = 288;

function input(overrides: Partial<ReviewInput> = {}): ReviewInput {
  return {
    sample: DEFAULT_WATER_SAMPLE,
    animals: 10,
    load: 20,
    liters: LITERS,
    averageHunger: 0.2,
    pellets: 0,
    mixes: [],
    species: ['neon'],
    hardness: { gh: 6, kh: 4 },
    ...overrides,
  };
}

const ALL: ReviewInput = input({
  sample: { ...DEFAULT_WATER_SAMPLE, ammonia: 6, temperature: 31 },
  load: DENSITY_THRESHOLDS.bad * LITERS,
  averageHunger: 0.9,
  mixes: [{ first: 'neon', second: 'gourami', reason: 'predateur' }],
  hardness: { gh: 25, kh: 4 },
});

describe('tankReview (#514)', () => {
  it('bac sain : aucun point', () => {
    expect(tankReview(input())).toEqual([]);
  });

  it('bac vide à l’eau saine : aucun point, même avec des granulés', () => {
    expect(
      tankReview(input({ animals: 0, load: 0, averageHunger: null, species: [], pellets: 60 })),
    ).toEqual([]);
  });

  it('tous les points touchés : trois au plus, critiques d’abord, ordre fixe', () => {
    const points = tankReview(ALL);
    expect(points).toHaveLength(MAX_REVIEW_POINTS);
    expect(points.map((p) => p.id)).toEqual(['density', 'nitrogen', 'temperature']);
    expect(points.every((p) => p.severity === 'critique')).toBe(true);
  });

  it('à gravité égale, l’ordre fixe ; une attention passe après une critique', () => {
    const sample = { ...DEFAULT_WATER_SAMPLE, nitrate: 25, temperature: 32 };
    const points = tankReview(input({ sample, pellets: OVERFEEDING_PELLETS }));
    expect(points.map((p) => [p.id, p.severity])).toEqual([
      ['temperature', 'critique'],
      ['nitrogen', 'attention'],
      ['feeding', 'attention'],
    ]);
    expect(REVIEW_ORDER.indexOf('nitrogen')).toBeLessThan(REVIEW_ORDER.indexOf('feeding'));
  });

  it('ordre stable d’un appel à l’autre', () => {
    expect(tankReview(ALL)).toEqual(tankReview(ALL));
  });

  it('chaque point cite une valeur et une action', () => {
    for (const point of tankReview(ALL)) {
      expect(point.measure).toMatch(/\d/);
      expect(point.action.length).toBeGreaterThan(5);
    }
    expect(tankReview(ALL)[0].measure).toBe(
      `10 animaux dans ${LITERS} L : 250 % de ce que le filtre peut traiter`,
    );
  });

  it('densité : bornes des seuils', () => {
    const at = (share: number) =>
      tankReview(input({ load: share * LITERS })).find((p) => p.id === 'density')?.severity;
    expect(at(DENSITY_THRESHOLDS.watch * 0.99)).toBeUndefined();
    expect(at(DENSITY_THRESHOLDS.watch)).toBe('attention');
    expect(at(DENSITY_THRESHOLDS.bad)).toBe('critique');
  });

  it('valeurs non finies : points critiques, jamais rassurants', () => {
    const points = tankReview(
      input({
        sample: { ...DEFAULT_WATER_SAMPLE, ammonia: NaN, temperature: Infinity },
        load: NaN,
      }),
    );
    expect(points.map((p) => [p.id, p.severity])).toEqual([
      ['density', 'critique'],
      ['nitrogen', 'critique'],
      ['temperature', 'critique'],
    ]);
    for (const point of points) {
      expect(point.measure).toContain('mesure invalide');
    }
  });

  it('litres nuls ou négatifs : mesure invalide', () => {
    for (const liters of [0, -5, NaN]) {
      expect(tankReview(input({ liters }))[0]).toMatchObject({
        id: 'density',
        severity: 'critique',
      });
    }
  });

  it('granulés non finis : point critique', () => {
    expect(tankReview(input({ pellets: NaN }))[0]).toMatchObject({
      id: 'feeding',
      severity: 'critique',
    });
  });

  it('nourrissage : faim moyenne, ou granulés en excès chez des animaux rassasiés', () => {
    expect(tankReview(input({ averageHunger: 1 }))[0]).toMatchObject({
      id: 'feeding',
      severity: 'critique',
      title: 'Animaux affamés',
    });
    expect(tankReview(input({ pellets: OVERFEEDING_PELLETS - 1 }))).toEqual([]);
    const fed = tankReview(input({ pellets: OVERFEEDING_PELLETS }))[0];
    expect(fed.title).toBe('Trop de nourriture');
    expect(fed.measure).toContain('15 granulés');
    expect(tankReview(input({ averageHunger: null, pellets: 20 }))[0].measure).toBe(
      '20 granulés non mangés dans l’eau',
    );
  });

  it('dureté absente du relevé : point ignoré', () => {
    expect(tankReview(input({ hardness: undefined }))).toEqual([]);
  });

  it('dureté hors plage : nomme l’espèce et la valeur ; non finie : critique', () => {
    const point = tankReview(input({ hardness: { gh: 20, kh: 4 } }))[0];
    expect(point.id).toBe('hardness');
    expect(point.severity).toBe('attention');
    expect(point.measure).toContain('20');
    expect(point.measure).toContain('néons');
    expect(tankReview(input({ hardness: { gh: NaN, kh: 4 } }))[0].severity).toBe('critique');
  });

  it('dureté : compte les espèces hors plage (0, 1, plusieurs) (#522)', () => {
    // Néons 1 – 12 °dGH, mollys 15 – 30 °dGH.
    expect(
      tankReview(input({ species: ['neon', 'molly'], hardness: { gh: 14, kh: 4 } })),
    ).toHaveLength(1);
    expect(tankReview(input({ species: ['neon'], hardness: { gh: 6, kh: 4 } }))).toEqual([]);
    const one = tankReview(input({ species: ['neon', 'molly'], hardness: { gh: 20, kh: 4 } }))[0];
    expect(one.measure).toBe('Dureté (GH) (minéraux dissous) à 20,0 °dGH, néons : 1 – 12 °dGH');
    const two = tankReview(input({ species: ['neon', 'molly'], hardness: { gh: 13, kh: 4 } }))[0];
    expect(two.id).toBe('hardness');
    expect(two.severity).toBe('attention');
    expect(two.title).toBe('Dureté de l’eau mal adaptée');
    expect(two.action).toBe('Choisir des espèces adaptées à cette eau (Réglages, Population)');
    expect(two.measure).toBe(
      'Dureté (GH) (minéraux dissous) à 13,0 °dGH, 2 espèces hors plage : néons (1 – 12 °dGH) ; mollys (15 – 30 °dGH)',
    );
    const unknown = tankReview(
      input({ species: ['neon', 'molly'], hardness: { gh: NaN, kh: 4 } }),
    )[0];
    expect(unknown.severity).toBe('critique');
  });

  it('compatibilité : compte les mélanges', () => {
    const point = tankReview(
      input({
        mixes: [
          { first: 'neon', second: 'gourami', reason: 'predateur' },
          { first: 'guppy', second: 'gourami', reason: 'territorial' },
        ],
      }),
    )[0];
    expect(point.id).toBe('compatibility');
    expect(point.measure).toContain('2 mélanges à risque');
  });
});

describe('worldReview (#514)', () => {
  it('population par défaut de chaque environnement : aucun point', () => {
    for (const environment of ENVIRONMENT_IDS) {
      expect(worldReview(createDefaultWorld(42, environment))).toEqual([]);
    }
  });

  it('bac tropical plein : la densité en premier', () => {
    const packed = setPopulation(setPopulation(createDefaultWorld(42), 'neon', 40), 'guppy', 20);
    expect(worldReview(packed)[0].id).toBe('density');
  });
});

describe('bilan : refuge des alevins (#823)', () => {
  it('signale des alevins trop peu à l’abri, avec la mesure et l’action', () => {
    const points = tankReview(input({ fry: { fry: 5, sheltered: 2 } }));
    expect(points).toEqual([
      {
        id: 'fry',
        severity: 'attention',
        title: 'Alevins sans refuge suffisant',
        measure:
          '2 alevins sur 5 à l’abri des plantes : il faut environ 300 cm² de feuillage à moins de 12 cm d’un alevin pour le cacher des adultes (approximation de jeu)',
        action:
          'Planter des touffes denses près des alevins ou laisser pousser les plantes (Réglages, Décor)',
      },
    ]);
    expect(tankReview(input({ fry: { fry: 3, sheltered: 0 } }))[0].measure).toMatch(
      /^0 alevin sur 3 /,
    );
  });

  it('aucun point sans alevin, ou à l’abri pour moitié au moins', () => {
    expect(tankReview(input({ fry: { fry: 0, sheltered: 0 } }))).toEqual([]);
    expect(tankReview(input({ fry: { fry: 4, sheltered: 2 } }))).toEqual([]);
    expect(tankReview(input({ fry: { fry: 4, sheltered: 4 } }))).toEqual([]);
    expect(FRY_REFUGE_SUFFICIENT).toBe(0.5);
  });

  it('dans le monde : des alevins sans plante sont signalés, sous une touffe dense non', () => {
    for (const [decor, flagged] of [
      [[], true],
      [[{ kind: 'plant', form: 'tuft', x: 0, z: 0, rotation: 0, scale: 1.8, seed: 3 }], false],
    ] as const) {
      const world = cloneWorld(createWorld(4, [{ species: 'guppy', count: 2 }], [], decor));
      for (let i = 0; i < 3; i++) {
        birthYoungInPlace(world, 'guppy', { x: 0, y: 0.1, z: 0 });
      }
      expect(worldReview(world).some((point) => point.id === 'fry')).toBe(flagged);
    }
  });
});

describe('bilan : valeurs et textes exacts (#26)', () => {
  it('sans animal, ni charge ni volume ne donnent de point de densité', () => {
    const empty = { animals: 0, averageHunger: null, species: [] };
    expect(tankReview(input({ ...empty, load: DENSITY_THRESHOLDS.bad * LITERS }))).toEqual([]);
    expect(tankReview(input({ ...empty, load: 0, liters: NaN }))).toEqual([]);
  });

  it('azote : un composé critique passe devant ceux à surveiller, sinon l’ammoniaque d’abord', () => {
    const nitrogen = (levels: { ammonia: number; nitrite: number; nitrate: number }) =>
      tankReview(input({ sample: { ...DEFAULT_WATER_SAMPLE, ...levels } })).map((p) => [
        p.severity,
        p.title,
        p.measure,
      ]);
    expect(nitrogen({ ammonia: 1, nitrite: 0.25, nitrate: 40 })).toEqual([
      [
        'critique',
        'Nitrates accumulés',
        'Nitrates à 40,0 mg/L (à garder sous 20 mg/L) : résidu du filtre, que seuls les changements d’eau retirent',
      ],
    ]);
    expect(nitrogen({ ammonia: 1, nitrite: 0.25, nitrate: 20 })).toEqual([
      [
        'attention',
        'Ammoniaque trop présente',
        'Ammoniaque à 1,00 mg/L (à garder sous 1 mg/L) : déchets toxiques que le filtre n’arrive pas à transformer',
      ],
    ]);
  });

  it('excès de nourriture : la faim moyenne mesurée et le seuil de faim sont cités', () => {
    const [point] = tankReview(input({ averageHunger: 0.2, pellets: OVERFEEDING_PELLETS }));
    expect(point.measure).toBe('15 granulés non mangés dans l’eau, faim moyenne à 20 %');
    expect(point.action).toBe(
      'Attendre que les granulés soient mangés : l’excès pollue l’eau (sous 70 % de faim, les animaux n’ont pas besoin d’être nourris)',
    );
  });

  it('un seul mélange à risque : au singulier, à surveiller', () => {
    const mixes = [{ first: 'neon', second: 'gourami', reason: 'predateur' }] as const;
    expect(tankReview(input({ mixes }))).toEqual([
      {
        id: 'compatibility',
        severity: 'attention',
        title: 'Espèces mal assorties',
        measure: '1 mélange à risque : néons et gouramis nains (prédateur)',
        action: 'Retirer l’une des espèces : Réglages, Population',
      },
    ]);
  });

  it('dureté : une seule mesure invalide suffit à rendre le point critique', () => {
    // Le néon lit la GH (invalide ici), le poisson-clown le KH (mesuré, mais trop bas).
    const hardness = { gh: NaN, kh: 1 };
    const [clown] = tankReview(input({ species: ['clown'], hardness }));
    expect([clown.id, clown.severity]).toEqual(['hardness', 'attention']);
    const [both] = tankReview(input({ species: ['neon', 'clown'], hardness }));
    expect([both.id, both.severity]).toEqual(['hardness', 'critique']);
    expect(both.measure).toBe('mesure invalide (état de l’eau abîmé)');
  });

  it('un seul alevin à l’abri : au singulier', () => {
    expect(tankReview(input({ fry: { fry: 3, sheltered: 1 } }))[0].measure).toMatch(
      /^1 alevin sur 3 /,
    );
  });

  it('dans le monde : les espèces présentes sont lues, chacune une fois', () => {
    const world = cloneWorld(createWorld(4, [{ species: 'neon', count: 3 }]));
    world.water = { ...world.water, gh: 20 };
    const review = worldReview(world);
    expect(review.map((point) => [point.id, point.measure])).toEqual([
      ['hardness', 'Dureté (GH) (minéraux dissous) à 20,0 °dGH, néons : 1 – 12 °dGH'],
    ]);
    const described = describedWorldReview(world);
    expect(described).toMatchObject(review);
    expect(described[0].texts.title.key).toBe('hardness.title');
  });
});
