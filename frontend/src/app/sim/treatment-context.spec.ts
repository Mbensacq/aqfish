// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { ICH_AGGRAVATED_AT } from './disease';
import { FIN_ROT_ADVANCED_AT, FIN_ROT_VISIBLE_AT } from './fin-rot';
import { applyTreatmentInPlace, TREATMENT_KINDS, type TreatmentContext } from './treatment';
import { treatmentContextOf, type TreatmentContextAnimal } from './treatment-context';
import { copyWater, freshWater } from './water';
import { createWorld, treatWorldInPlace } from './world';

const neon = (sick: Partial<TreatmentContextAnimal> = {}): TreatmentContextAnimal => ({
  species: 'neon',
  ...sick,
});

/** Contexte d'un bac tropical sans malade soignable, `finRot` nageoires effilochées. */
const frayed = (finRot: number, more: Partial<TreatmentContext> = {}): TreatmentContext => ({
  environment: 'tropical',
  species: ['neon', 'neon', 'neon'],
  infected: 0,
  finRot,
  ...more,
});

describe('contexte d’un geste de soin (#1234)', () => {
  it('bac vide : aucun malade, aucune espèce', () => {
    expect(treatmentContextOf('tropical', [])).toEqual({
      environment: 'tropical',
      species: [],
      infected: 0,
      velvet: 0,
      fungus: 0,
      dropsy: 0,
      finRot: 0,
    });
  });

  it('compte une fois un animal à plusieurs maladies soignables, à part hydropisie et nageoires', () => {
    const context = treatmentContextOf('tropical', [
      neon({ ich: 1, velvet: 1, fungus: 1 }),
      neon({ velvet: 0 }),
      neon({ dropsy: 0, finRot: FIN_ROT_ADVANCED_AT }),
      neon(),
    ]);
    expect(context).toMatchObject({ infected: 2, velvet: 2, fungus: 1, dropsy: 1, finRot: 1 });
    expect(context.species).toEqual(['neon', 'neon', 'neon', 'neon']);
  });

  it('nageoires : seul le stade visible compte (début sans signe exclu)', () => {
    const count = (finRot: number | undefined): number | undefined =>
      treatmentContextOf('tropical', [neon({ finRot })]).finRot;
    expect(count(undefined)).toBe(0);
    expect(count(0)).toBe(0);
    expect(count(FIN_ROT_VISIBLE_AT - 0.1)).toBe(0);
    expect(count(FIN_ROT_VISIBLE_AT)).toBe(1);
    expect(count(Number.NaN)).toBe(0);
  });

  it('points blancs à l’âge aggravé : soignable', () => {
    expect(treatmentContextOf('tropical', [neon({ ich: ICH_AGGRAVATED_AT })]).infected).toBe(1);
  });
});

describe('refus des gestes sur nageoires effilochées (#1234)', () => {
  it('chaque geste est refusé pour la cause dans l’eau, sans toucher l’eau', () => {
    const water = copyWater(freshWater('tropical'));
    for (const kind of TREATMENT_KINDS) {
      const outcome = applyTreatmentInPlace(water, kind, 1, frayed(3));
      expect(outcome).toMatchObject({ ok: false, kind, reason: 'cause-eau' });
      expect(outcome.texts).toEqual({ key: `finRot.${kind}` });
      expect(outcome.message).toContain('ne soigne pas les nageoires effilochées');
      expect(outcome.message).toContain("la cause est l'eau");
    }
    expect(water).toEqual(freshWater('tropical'));
  });

  it('sans nageoires effilochées ni malade : toujours « aucun malade »', () => {
    for (const finRot of [0, Number.NaN, -1, undefined]) {
      const outcome = applyTreatmentInPlace(copyWater(freshWater('tropical')), 'medicament', 1, {
        ...frayed(0),
        finRot,
      });
      expect(outcome).toMatchObject({ ok: false, reason: 'aucun-malade' });
    }
  });

  it('dose invalide prime ; un malade soignable fait accepter le geste', () => {
    const water = copyWater(freshWater('tropical'));
    expect(applyTreatmentInPlace(water, 'medicament', 0, frayed(3))).toMatchObject({
      reason: 'dose-invalide',
    });
    expect(applyTreatmentInPlace(water, 'medicament', 1, frayed(3, { infected: 1 })).ok).toBe(true);
  });

  it('cause dans l’eau prime sur la toxicité (aucun malade à traiter)', () => {
    const outcome = applyTreatmentInPlace(
      copyWater(freshWater('tropical')),
      'sel',
      1,
      frayed(1, { species: ['axolotl', 'neon'] }),
    );
    expect(outcome).toMatchObject({ ok: false, reason: 'cause-eau' });
  });

  it('dans le monde : les nageoires effilochées du bac donnent le bon refus', () => {
    const world = createWorld(7, [{ species: 'neon', count: 3 }]);
    expect(treatWorldInPlace(world, 'medicament', 1)).toMatchObject({ reason: 'aucun-malade' });
    (world.entities[0] as { finRot?: number }).finRot = FIN_ROT_VISIBLE_AT + 1;
    expect(treatWorldInPlace(world, 'medicament', 1)).toMatchObject({ reason: 'cause-eau' });
    expect(world.water.medication).toBeUndefined();
  });
});
