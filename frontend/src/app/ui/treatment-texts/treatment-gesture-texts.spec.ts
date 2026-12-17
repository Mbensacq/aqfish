import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { BACTERIA_STARTER_REDOSE_AT, doseBacteriaStarterInPlace } from '../../sim/bacteria-starter';
import { dosePhRegulatorInPlace, type PhRegulatorDirection } from '../../sim/ph-regulator';
import { SPECIES } from '../../sim/species';
import {
  applyTreatmentInPlace,
  heatCeiling,
  type TreatmentContext,
  type TreatmentKind,
  type TreatmentOutcome,
} from '../../sim/treatment';
import {
  TREATMENT_GESTURE_TEXTS,
  type TreatmentGestureText,
} from '../../sim/treatment-gesture-text';
import { freshWater, MAX_HEATER_TEMPERATURE, type MutableWaterState } from '../../sim/water';
import { setCarbonInPlace } from '../../sim/water-carbon';
import { doseConditionerInPlace, type ConditionerKind } from '../../sim/water-conditioner';
import { MAX_PH } from '../../sim/water-ph';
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

/** Message d'un geste, en français et décrit (traitement ou autre produit du panneau). */
interface DescribedOutcome {
  readonly ok: boolean;
  readonly message: string;
  readonly texts: TreatmentGestureText;
  readonly warning?: string;
  readonly warningTexts?: TreatmentGestureText;
}

/** Eau tropicale neuve modifiée par `water`. */
function tropical(water: Partial<MutableWaterState> = {}): MutableWaterState {
  return { ...freshWater('tropical'), ...water } as MutableWaterState;
}

const conditioner = (kind: ConditionerKind, water = {}, amount = 1): DescribedOutcome =>
  doseConditionerInPlace(tropical(water), kind, amount);
const carbon = (present: boolean, water = {}): DescribedOutcome => ({
  ok: true,
  ...setCarbonInPlace(tropical(water), present),
});
const ph = (direction: PhRegulatorDirection, water = {}): DescribedOutcome =>
  dosePhRegulatorInPlace(tropical(water), direction);
const starter = (water = {}, amount = 1): DescribedOutcome =>
  doseBacteriaStarterInPlace(tropical(water), amount);

/** Un geste par message des autres produits du panneau « Soins » (#1102). */
const PRODUCT_OUTCOMES: readonly DescribedOutcome[] = [
  conditioner('thiosulfate', {}, 0),
  conditioner('thiosulfate'),
  conditioner('thiosulfate', { chlorine: 1 }),
  conditioner('liant'),
  carbon(false, { carbon: true }),
  carbon(true),
  carbon(true, { medication: 1 }),
  ph(1, { ph: 7 }),
  ph(1, { ph: MAX_PH }),
  ph(-1, { phRegulatorWait: 1 }),
  starter({ filter: 0.5 }, 0),
  starter({ filter: 1 }),
  starter({ filter: 0.5, bacteriaStarter: BACTERIA_STARTER_REDOSE_AT + 0.1 }),
  starter({ filter: 0.5 }),
];

/** Un geste par message : refus, doses acceptées, mises en garde, plafonds de la chaleur. */
const TREATMENT_OUTCOMES: readonly TreatmentOutcome[] = [
  gesture('sel', {}, {}, 0),
  gesture('sel', { infected: 0 }),
  gesture('sel', { infected: 0, finRot: 3 }),
  gesture('medicament', { infected: 0, finRot: 3 }),
  gesture('chaleur', { infected: 0, finRot: 3 }),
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

const OUTCOMES: readonly DescribedOutcome[] = [...TREATMENT_OUTCOMES, ...PRODUCT_OUTCOMES];

/** Message et mise en garde décrits d'un geste. */
function descriptions(outcome: DescribedOutcome) {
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

describe('messages des gestes de soin dans la langue de l’interface (#1082, #1102)', () => {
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
    expect(english).toContain('pH: 7.1.');
    for (const text of english) {
      expect(FRENCH.filter((french) => text.includes(french))).toEqual([]);
      expect(text).not.toMatch(/[éèàùç«»]/);
    }
  });
});
