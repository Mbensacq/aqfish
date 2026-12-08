import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { SPECIES } from '../../sim/species';
import {
  applyTreatmentInPlace,
  heatCeiling,
  type TreatmentContext,
  type TreatmentKind,
  type TreatmentOutcome,
} from '../../sim/treatment';
import { TREATMENT_GESTURE_TEXTS } from '../../sim/treatment-gesture-text';
import { freshWater, MAX_HEATER_TEMPERATURE, type MutableWaterState } from '../../sim/water';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { GESTURES_EN } from '../i18n/catalog-gestures-en';
import { GESTURES_FR } from '../i18n/catalog-gestures-fr';
import { treatmentGestureTextIn } from './treatment-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

const CEILING = heatCeiling(['guppy']);

/** Geste `kind` dans une eau tropicale (modifiée par `water`), un guppy malade par défaut. */
function gesture(
  kind: TreatmentKind,
  context: Partial<TreatmentContext> = {},
  water: Partial<MutableWaterState> = {},
  amount = 1,
): TreatmentOutcome {
  const fresh = { ...freshWater('tropical'), ...water } as MutableWaterState;
  return applyTreatmentInPlace(fresh, kind, amount, {
    environment: 'tropical',
    species: ['guppy'],
    infected: 1,
    ...context,
  });
}

/** Un geste par message : refus, doses acceptées, mises en garde, plafonds de la chaleur. */
const OUTCOMES: readonly TreatmentOutcome[] = [
  gesture('sel', {}, {}, 0),
  gesture('sel', { infected: 0 }),
  gesture('sel', { species: ['axolotl', 'crevette', 'guppy'] }),
  gesture('medicament', { species: ['axolotl'] }),
  gesture('sel', {}, { salt: 5 }),
  gesture('sel', { species: ['neon', 'tetra'] }, { temperature: 20 }),
  gesture('medicament', { dropsy: 1 }, { carbon: true }),
  gesture('medicament', {}, { medication: 1 }),
  gesture('medicament'),
  gesture('chaleur', { velvet: 1, fungus: 1, dropsy: 1 }),
  gesture('sel', { dropsy: 1 }),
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

/** Message et mise en garde décrits d'un geste. */
function descriptions(outcome: TreatmentOutcome) {
  return outcome.ok && outcome.warningTexts !== undefined
    ? [outcome.texts, outcome.warningTexts]
    : [outcome.texts];
}

/**
 * Parties françaises du catalogue (gestes, pluriels d'espèces) absentes du texte anglais de la
 * même clé : ce qu'un message anglais ne doit jamais contenir.
 */
const FRENCH = [
  ...Object.entries(GESTURES_FR).flatMap(([key, text]) => {
    const english = GESTURES_EN[key as keyof typeof GESTURES_EN];
    return text
      .split(/\{\w+\}/)
      .map((part) => part.trim())
      .filter((part) => /\p{L}{3}/u.test(part) && !english.includes(part));
  }),
  ...Object.keys(SPECIES)
    .map((id) => [
      FR[`careText.plural.${id}` as MessageKey],
      EN[`careText.plural.${id}` as MessageKey],
    ])
    .filter(([french, english]) => french !== english)
    .map(([french]) => french!),
];

describe('messages des gestes de soin dans la langue de l’interface (#1082)', () => {
  it('le catalogue français reprend les textes de sim/ mot pour mot', () => {
    const expected = Object.fromEntries(
      Object.entries(TREATMENT_GESTURE_TEXTS).map(([key, text]) => [
        `treatmentGesture.${key}`,
        text,
      ]),
    );
    expect(GESTURES_FR).toEqual(expected);
  });

  it('catalogue anglais : mêmes clés, mêmes valeurs à insérer', () => {
    expect(catalogIssues(GESTURES_FR, GESTURES_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('en français : chaque message et mise en garde, mot pour mot ceux de sim/', () => {
    for (const outcome of OUTCOMES) {
      expect(treatmentGestureTextIn(fr, outcome.texts)).toBe(outcome.message);
      if (outcome.ok) {
        const warning = outcome.warningTexts;
        expect(warning === undefined ? undefined : treatmentGestureTextIn(fr, warning)).toBe(
          outcome.warning,
        );
      }
    }
  });

  it('les gestes couvrent toutes les phrases du recueil', () => {
    const used = new Set<string>();
    const visit = (text: { key: string; params?: Readonly<Record<string, unknown>> }): void => {
      used.add(text.key);
      for (const value of Object.values(text.params ?? {})) {
        if (typeof value === 'object' && value !== null) {
          visit(value as { key: string });
        }
      }
    };
    OUTCOMES.flatMap(descriptions).forEach(visit);
    expect(Object.keys(TREATMENT_GESTURE_TEXTS).filter((key) => !used.has(key))).toEqual([]);
  });

  it('en anglais : aucun texte français du catalogue, espèces comprises', () => {
    const english = OUTCOMES.flatMap(descriptions).map((text) => treatmentGestureTextIn(en, text));
    expect(english.join('\n')).toContain('axolotls');
    for (const text of english) {
      expect(FRENCH.filter((french) => text.includes(french))).toEqual([]);
      expect(text).not.toMatch(/[éèàùç«»]/);
    }
  });
});
