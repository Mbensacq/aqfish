// @vitest-environment node
import { DROPSY_WRONG_TREATMENT } from './dropsy';
import { FUNGUS_WRONG_TREATMENT } from './fungus';
import {
  applyTreatmentInPlace,
  VELVET_WRONG_TREATMENT,
  type TreatmentContext,
  type TreatmentKind,
} from './treatment';
import { freshWater, type MutableWaterState } from './water';
import { CARBON_TREATMENT_WARNING } from './water-carbon';

/**
 * Caractérisation des mises en garde cumulées d'un geste accepté (cycle 376) : charbon,
 * mauvais traitement du velours ou des champignons, hydropisie, espèces sensibles au sel.
 * Fige l'ordre et les priorités actuels, y compris les cas où l'hydropisie n'est pas citée.
 */
function water(carbon = false): MutableWaterState {
  const fresh = freshWater('tropical') as MutableWaterState;
  return carbon ? { ...fresh, carbon: true } : fresh;
}

function warningOf(
  kind: TreatmentKind,
  extra: Partial<TreatmentContext>,
  options: { readonly carbon?: boolean; readonly amount?: number } = {},
): string | undefined {
  const outcome = applyTreatmentInPlace(water(options.carbon), kind, options.amount ?? 1, {
    environment: 'tropical',
    species: ['guppy'],
    infected: 1,
    ...extra,
  });
  expect(outcome.ok).toBe(true);
  return outcome.ok ? outcome.warning : undefined;
}

describe('mises en garde cumulées d’un traitement accepté', () => {
  it('médicament avec charbon : seule la mise en garde du charbon, hydropisie comprise', () => {
    expect(warningOf('medicament', { dropsy: 1 }, { carbon: true })).toBe(CARBON_TREATMENT_WARNING);
  });

  it('médicament sans charbon avec hydropisie : mise en garde d’hydropisie seule', () => {
    expect(warningOf('medicament', { dropsy: 1, velvet: 1, fungus: 1 })).toBe(
      DROPSY_WRONG_TREATMENT,
    );
  });

  it('médicament sans rien : aucune mise en garde', () => {
    expect(warningOf('medicament', { velvet: 1, fungus: 1 })).toBeUndefined();
  });

  it('sel avec velours et champignons : les deux, dans cet ordre, sans l’hydropisie', () => {
    expect(warningOf('sel', { velvet: 1, fungus: 1, dropsy: 1 })).toBe(
      `${VELVET_WRONG_TREATMENT} ${FUNGUS_WRONG_TREATMENT}`,
    );
  });

  it('sel pour une espèce sensible avec champignons : sensibilité puis champignons', () => {
    const warning = warningOf('sel', { species: ['neon'], fungus: 1 });
    expect(warning?.startsWith('Prudence : ')).toBe(true);
    expect(warning?.endsWith(` ${FUNGUS_WRONG_TREATMENT}`)).toBe(true);
  });

  it('sel pour une espèce sensible avec hydropisie : l’hydropisie n’est pas citée', () => {
    const warning = warningOf('sel', { species: ['neon'], dropsy: 1 });
    expect(warning?.startsWith('Prudence : ')).toBe(true);
    expect(warning).not.toContain(DROPSY_WRONG_TREATMENT);
  });

  it('sel avec hydropisie seule : mise en garde d’hydropisie', () => {
    expect(warningOf('sel', { dropsy: 1 })).toBe(DROPSY_WRONG_TREATMENT);
  });

  it('chaleur avec velours : mise en garde du velours seule', () => {
    expect(warningOf('chaleur', { velvet: 2, dropsy: 1 }, { amount: 0.5 })).toBe(
      VELVET_WRONG_TREATMENT,
    );
  });

  it('chaleur avec hydropisie seule : mise en garde d’hydropisie', () => {
    expect(warningOf('chaleur', { dropsy: 1 }, { amount: 0.5 })).toBe(DROPSY_WRONG_TREATMENT);
  });

  it('chaleur sans rien : aucune mise en garde', () => {
    expect(warningOf('chaleur', {}, { amount: 0.5 })).toBeUndefined();
  });

  it('compteurs à zéro : aucune mise en garde', () => {
    expect(warningOf('sel', { velvet: 0, fungus: 0, dropsy: 0 })).toBeUndefined();
  });
});

describe('refus avant toute mise en garde', () => {
  const base: TreatmentContext = { environment: 'tropical', species: ['guppy'], infected: 1 };

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('dose %s : dose-invalide', (amount) => {
    const w = water();
    const before = { ...w };
    const outcome = applyTreatmentInPlace(w, 'sel', amount, { ...base, dropsy: 1 });
    expect(outcome.ok ? null : outcome.reason).toBe('dose-invalide');
    expect(w).toEqual(before);
  });

  it('dose invalide prime sur l’absence de malade', () => {
    const outcome = applyTreatmentInPlace(water(), 'sel', 0, { ...base, infected: 0 });
    expect(outcome.ok ? null : outcome.reason).toBe('dose-invalide');
  });

  it('aucun malade prime sur la toxicité', () => {
    const outcome = applyTreatmentInPlace(water(), 'sel', 1, {
      ...base,
      species: ['axolotl'],
      infected: Number.NaN,
    });
    expect(outcome.ok ? null : outcome.reason).toBe('aucun-malade');
  });

  it('un geste refusé ne démarre pas la cure', () => {
    const w = water();
    applyTreatmentInPlace(w, 'sel', 6, base);
    expect(w.ichCure).toBeUndefined();
  });
});
