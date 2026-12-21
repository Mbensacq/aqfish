// @vitest-environment node
import { SPECIES_LABELS } from './species-catalog';
import {
  applyTreatmentInPlace,
  heatCeiling,
  type TreatmentContext,
  type TreatmentKind,
} from './treatment';
import {
  frenchGestureText,
  gesturePluralSpecies,
  gestureText,
  joinedGestureTexts,
  speciesListText,
  TREATMENT_GESTURE_TEXTS,
} from './treatment-gesture-text';
import { freshWater, MAX_HEATER_TEMPERATURE, type MutableWaterState } from './water';

const CEILING = heatCeiling(['guppy']);

/** Geste `kind` dans une eau tropicale (modifiée par `water`), un guppy malade par défaut. */
function gesture(
  kind: TreatmentKind,
  context: Partial<TreatmentContext> = {},
  water: Partial<MutableWaterState> = {},
  amount = 1,
) {
  const fresh = { ...freshWater('tropical'), ...water } as MutableWaterState;
  return applyTreatmentInPlace(fresh, kind, amount, {
    environment: 'tropical',
    species: ['guppy'],
    infected: 1,
    ...context,
  });
}

describe('messages des gestes de soin décrits (#1082)', () => {
  it('joint les textes deux à deux, de gauche à droite', () => {
    const texts = (['neon', 'guppy', 'axolotl'] as const).map((id) => gestureText(`plural.${id}`));
    expect(frenchGestureText(joinedGestureTexts('who.both', texts))).toBe(
      `${SPECIES_LABELS.neon.plural} et ${SPECIES_LABELS.guppy.plural} et ${SPECIES_LABELS.axolotl.plural}`,
    );
    expect(joinedGestureTexts('sentences', [texts[0]!])).toBe(texts[0]);
  });

  it('refuse de joindre une liste vide', () => {
    expect(() => joinedGestureTexts('list', [])).toThrow(RangeError);
  });

  it('liste des espèces : pluriels français, doublons retirés, ordre gardé', () => {
    expect(frenchGestureText(speciesListText(['neon', 'guppy', 'neon']))).toBe(
      `${SPECIES_LABELS.neon.plural}, ${SPECIES_LABELS.guppy.plural}`,
    );
    expect(gesturePluralSpecies('plural.axolotl')).toBe('axolotl');
    expect(gesturePluralSpecies('salt.dose')).toBeNull();
  });

  it('les mises en garde reprises des autres modules gardent leur texte', () => {
    expect(TREATMENT_GESTURE_TEXTS['warning.velvet']).toContain('Velours');
    expect(TREATMENT_GESTURE_TEXTS['warning.carbon']).toContain('Charbon actif');
  });

  it('chaque geste décrit son message et sa mise en garde, en français mot pour mot', () => {
    const outcomes = [
      gesture('sel', {}, {}, 0),
      gesture('sel', { infected: 0 }),
      gesture('sel', { species: ['axolotl', 'crevette', 'guppy'] }),
      gesture('medicament', { species: ['crevette'] }),
      gesture('sel', {}, { salt: 5 }),
      gesture('sel', { species: ['neon', 'tetra'] }, { temperature: 20 }),
      gesture('medicament', { dropsy: 1 }, { carbon: true }),
      gesture('medicament', {}, { medication: 1 }),
      gesture('chaleur', { velvet: 1, fungus: 1 }),
      gesture('chaleur', { dropsy: 1 }, {}, 0.5),
      gesture('chaleur', {}, { heater: 20, temperature: 26 }),
      gesture('chaleur', {}, { heater: 26, temperature: 22 }),
      gesture('chaleur', {}, { heater: CEILING, temperature: CEILING }),
      gesture('chaleur', { species: [] }, { heater: MAX_HEATER_TEMPERATURE }),
      gesture('chaleur', {}, { heater: CEILING - 0.5, temperature: CEILING - 0.5 }),
      gesture(
        'chaleur',
        { species: [] },
        { heater: MAX_HEATER_TEMPERATURE - 0.5, temperature: MAX_HEATER_TEMPERATURE - 0.5 },
      ),
    ];
    const keys = new Set(outcomes.map((outcome) => outcome.texts.key));
    expect(keys).toContain('heat.ceiling');
    expect(keys).toContain('heat.ceiling.species');
    expect(keys).toContain('heat.tooFast');
    for (const outcome of outcomes) {
      expect(frenchGestureText(outcome.texts)).toBe(outcome.message);
      if (outcome.ok) {
        expect(
          outcome.warningTexts === undefined ? undefined : frenchGestureText(outcome.warningTexts),
        ).toBe(outcome.warning);
      }
    }
    const messages = outcomes.map((outcome) => outcome.message);
    expect(messages.filter((text) => text.includes('Plafond atteint'))).toHaveLength(2);
    expect(outcomes.filter((outcome) => outcome.ok && outcome.warning !== undefined)).toHaveLength(
      4,
    );
  });
});
