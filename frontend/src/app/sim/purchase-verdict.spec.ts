import { describe, expect, it } from 'vitest';

import { ENVIRONMENT_IDS, livesIn } from './environment';
import { PLANT_SPECIES_IDS } from './plant-species';
import {
  GAME_APPROXIMATION_LABEL,
  purchaseVerdict,
  type PurchaseLine,
  type PurchasePlan,
} from './purchase-verdict';
import { SPECIES, type SpeciesId } from './species';

const ALL_SPECIES = Object.keys(SPECIES) as SpeciesId[];

function plan(overrides: Partial<PurchasePlan>): PurchasePlan {
  return { liters: 60, environment: 'tropical', animals: [], plants: [], ...overrides };
}

function topics(lines: readonly PurchaseLine[], topic: PurchaseLine['topic']): PurchaseLine[] {
  return lines.filter((line) => line.topic === topic);
}

describe('verdict « avant d’acheter » (#981)', () => {
  it('120 L et deux poissons rouges : défavorable, la capacité l’explique et le poisson rouge peut vivre seul (règle de groupe #889)', () => {
    const result = purchaseVerdict(
      plan({ liters: 120, environment: 'eaufroide', animals: [{ species: 'rouge', count: 2 }] }),
    );

    expect(result.level).toBe('defavorable');
    const [capacity] = topics(result.lines, 'capacite');
    expect(capacity.level).toBe('defavorable');
    expect(capacity.text).toContain('la population demande 150 L');
    expect(capacity.text).toContain('100 L, puis 50 L par poisson rouge en plus');
    expect(capacity.source).toBe('OATA');
    const [group] = topics(result.lines, 'groupe');
    expect(group).toMatchObject({ level: 'favorable', subject: 'poisson rouge', source: 'OATA' });
    expect(group.text).toContain('peut vivre seul');
  });

  it('120 L et un seul poisson rouge : favorable, sans groupe imposé', () => {
    const result = purchaseVerdict(
      plan({ liters: 120, environment: 'eaufroide', animals: [{ species: 'rouge', count: 1 }] }),
    );

    expect(result.level).toBe('favorable');
    expect(topics(result.lines, 'capacite')[0].text).toContain('83 % de la capacité');
  });

  it.each([
    [112, 15],
    [127, 17],
    [142, 19],
    [157, 21],
  ])(
    '%i L et %i guppys : ligne de capacité défavorable, jamais « 100 % » (#1331)',
    (liters, count) => {
      const result = purchaseVerdict(plan({ liters, animals: [{ species: 'guppy', count }] }));

      const [capacity] = topics(result.lines, 'capacite');
      expect(capacity.level).toBe('defavorable');
      expect(capacity.text).toContain('soit 101 % de la capacité');
      expect(capacity.text).not.toContain('100 %');
    },
  );

  it('bocal de 10 L et un poisson rouge (scénario S1) : défavorable, volume minimal de 100 L motivé et sourcé', () => {
    const result = purchaseVerdict(
      plan({ liters: 10, environment: 'eaufroide', animals: [{ species: 'rouge', count: 1 }] }),
    );

    expect(result.level).toBe('defavorable');
    const [minimal] = topics(result.lines, 'volume-minimal');
    expect(minimal).toMatchObject({ level: 'defavorable', source: 'OATA' });
    expect(minimal.text).toBe('10 L : un poisson rouge demande un bac d’au moins 100 L');
    expect(topics(result.lines, 'capacite')[0].level).toBe('defavorable');
  });

  it('bac planté de 60 L, six néons et six crevettes cerises : favorable', () => {
    const result = purchaseVerdict(
      plan({
        animals: [
          { species: 'neon', count: 6 },
          { species: 'cerise', count: 6 },
        ],
        plants: ['anubias-nana', 'cryptocoryne-wendtii', 'fougere-java'],
      }),
    );

    expect(result.level).toBe('favorable');
    expect(result.lines.filter((line) => line.level === 'favorable').length).toBeGreaterThan(0);
    expect(topics(result.lines, 'compatibilite')).toEqual([
      expect.objectContaining({ level: 'favorable', source: GAME_APPROXIMATION_LABEL }),
    ]);
  });

  it('groupe trop petit : précautions chiffrées', () => {
    const result = purchaseVerdict(plan({ animals: [{ species: 'neon', count: 3 }] }));

    expect(result.level).toBe('precautions');
    expect(topics(result.lines, 'groupe')[0].text).toBe(
      'groupe trop petit : 3 néons, 6 au moins conseillés',
    );
  });

  it('espèces d’eau froide et tropicale ensemble : incompatibilité motivée', () => {
    const result = purchaseVerdict(
      plan({
        liters: 300,
        animals: [
          { species: 'rouge', count: 1 },
          { species: 'neon', count: 6 },
        ],
      }),
    );

    const pair = topics(result.lines, 'compatibilite');
    expect(pair[0]).toMatchObject({ level: 'defavorable', subject: 'poisson rouge et néon' });
    expect(topics(result.lines, 'milieu')[0].subject).toBe('poisson rouge');
  });

  it('plante d’un autre milieu, et plante mangée par un animal envisagé', () => {
    const result = purchaseVerdict(
      plan({
        liters: 200,
        environment: 'eaufroide',
        animals: [{ species: 'rouge', count: 1 }],
        plants: ['anubias-nana', 'lentille-eau'],
      }),
    );

    const plants = topics(result.lines, 'plante');
    expect(plants.map((line) => [line.subject, line.level])).toEqual([
      ['Anubias nain', 'defavorable'],
      ['Petite lentille d’eau', 'favorable'],
      ['Petite lentille d’eau', 'precautions'],
    ]);
    expect(plants[2].text).toBe('mangée par les poissons rouges');
    expect(result.level).toBe('defavorable');
  });

  it('doublons cumulés, effectifs nuls ou non finis ignorés, volume non fini compté 0', () => {
    const result = purchaseVerdict(
      plan({
        liters: Number.NaN,
        animals: [
          { species: 'neon', count: 3 },
          { species: 'neon', count: 3 },
          { species: 'cerise', count: 0 },
          { species: 'guppy', count: Number.POSITIVE_INFINITY },
        ],
      }),
    );

    expect(topics(result.lines, 'groupe')).toHaveLength(1);
    expect(topics(result.lines, 'groupe')[0].text).toContain('6 néons');
    expect(topics(result.lines, 'capacite')[0].text).toContain('plus de 100 %');
    expect(result.level).toBe('defavorable');
  });

  it('plan vide : aucune ligne, verdict favorable', () => {
    expect(purchaseVerdict(plan({}))).toEqual({ level: 'favorable', lines: [] });
  });

  it('taille adulte et durée de vie, à titre d’information, sans peser sur le verdict', () => {
    const result = purchaseVerdict(
      plan({ liters: 120, environment: 'eaufroide', animals: [{ species: 'rouge', count: 1 }] }),
    );

    expect(topics(result.lines, 'taille')[0]).toMatchObject({
      level: 'information',
      text: 'taille adulte : 25 cm',
      source: 'OATA',
    });
    expect(topics(result.lines, 'duree-de-vie')[0].text).toBe('durée de vie : 6 à 20 ans');
  });

  it('chaque ligne porte une raison et une source, pour toutes les espèces et plantes du catalogue', () => {
    for (const environment of ENVIRONMENT_IDS) {
      const animals = ALL_SPECIES.filter((id) => livesIn(environment, id)).map((species) => ({
        species,
        count: 1,
      }));
      const result = purchaseVerdict({
        liters: 50,
        environment,
        animals: ALL_SPECIES.map((species) => ({ species, count: 1 })),
        plants: PLANT_SPECIES_IDS,
      });
      const alone = animals.flatMap(
        (entry) =>
          purchaseVerdict({ liters: 500, environment, animals: [entry], plants: [] }).lines,
      );
      for (const line of [...result.lines, ...alone]) {
        expect(line.text.trim(), `${line.topic} ${line.subject}`).not.toBe('');
        expect(line.subject.trim()).not.toBe('');
        expect(line.source.trim(), `${line.topic} ${line.subject} : ${line.text}`).not.toBe('');
        expect(line.source).not.toMatch(/docs\//);
      }
    }
  });

  it('déterministe : même plan, même verdict', () => {
    const input = plan({ animals: [{ species: 'neon', count: 6 }], plants: ['anubias-nana'] });

    expect(purchaseVerdict(input)).toEqual(purchaseVerdict(input));
  });
});
