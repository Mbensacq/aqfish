import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import {
  ALERT_TOPICS,
  GUIDE_STEPS,
  helpStatusText,
  whyTopic,
  whyTopics,
  WHY_TOPIC_ORDER,
} from '../../sim/beginner-help';
import {
  DENSITY_THRESHOLDS,
  describedTankReview,
  tankReview,
  type DescribedReviewPoint,
  type ReviewInput,
} from '../../sim/bilan';
import type { DescribedValue } from '../../sim/described-text';
import { REVIEW_TEXTS, type ReviewTextKey } from '../../sim/review-text';
import { DEFAULT_WATER_SAMPLE } from '../../sim/water-dashboard';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { HELP_EN } from '../i18n/catalog-help-en';
import { HELP_FR } from '../i18n/catalog-help-fr';
import {
  guideStepPrefix,
  guideStepView,
  reviewKey,
  reviewPointView,
  whyTopicPrefix,
  whyTopicTitle,
  whyTopicView,
} from './help-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/** Textes français du catalogue de l'aide et du bilan qui changent en anglais. */
const FRENCH = Object.entries(HELP_FR)
  .filter(([key, text]) => text !== HELP_EN[key as keyof typeof HELP_EN])
  .map(([, text]) => text);

/** Parties fixes (hors valeurs insérées) d'un texte français du catalogue présentes dans `text`. */
function frenchIn(text: string): string[] {
  return FRENCH.flatMap((french) => french.split(/\{\w+\}/))
    .map((part) => part.trim())
    .filter((part) => part.length > 4 && text.includes(part));
}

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

const water = (values: Partial<typeof DEFAULT_WATER_SAMPLE>): ReviewInput =>
  input({ sample: { ...DEFAULT_WATER_SAMPLE, ...values } });

/** Bilans qui atteignent chaque texte décrit, chaque variante et chaque accord. */
const SCENARIOS: readonly ReviewInput[] = [
  input({ load: DENSITY_THRESHOLDS.watch * LITERS * 1.1 }),
  input({ load: DENSITY_THRESHOLDS.bad * LITERS * 2 }),
  input({ liters: 0 }),
  water({ ammonia: 6 }),
  water({ nitrite: 5 }),
  water({ nitrate: 200 }),
  water({ ammonia: NaN }),
  water({ temperature: 31 }),
  water({ temperature: NaN }),
  input({ averageHunger: 0.9 }),
  input({ pellets: NaN }),
  input({ pellets: 15 }),
  input({ averageHunger: null, pellets: 20 }),
  input({ mixes: [{ first: 'neon', second: 'gourami', reason: 'predateur' }] }),
  input({
    mixes: [
      { first: 'neon', second: 'gourami', reason: 'predateur' },
      { first: 'guppy', second: 'gourami', reason: 'territorial' },
    ],
  }),
  input({ species: ['neon', 'molly'], hardness: { gh: 20, kh: 4 } }),
  input({ species: ['neon', 'molly'], hardness: { gh: 13, kh: 4 } }),
  input({ species: ['neon', 'molly'], hardness: { gh: NaN, kh: 4 } }),
  input({ fry: { fry: 5, sheltered: 2 } }),
  input({ fry: { fry: 3, sheltered: 0 } }),
  input({ fry: { fry: 4, sheltered: 1 } }),
];

const POINTS: readonly DescribedReviewPoint[] = SCENARIOS.flatMap(describedTankReview);

/** Clés des textes décrits de `value`, valeurs imbriquées comprises. */
function keysOf(value: DescribedValue<ReviewTextKey>): ReviewTextKey[] {
  if (typeof value !== 'object') {
    return [];
  }
  return [value.key, ...Object.values(value.params ?? {}).flatMap(keysOf)];
}

describe('aide au débutant : catalogue français identique à sim/ (#1052)', () => {
  it('explications « Pourquoi ? » : titre, paragraphes et statut mot pour mot', () => {
    for (const topic of whyTopics()) {
      const view = whyTopicView(fr, topic);
      expect(view.title).toBe(topic.title);
      expect(view.paragraphs).toEqual(topic.paragraphs);
      expect(view.status).toBe(helpStatusText(topic.status));
      expect(whyTopicTitle(fr, topic.id)).toBe(topic.title);
    }
  });

  it('étapes du guide : titre, texte, « Dans le jeu » et statut mot pour mot', () => {
    for (const step of GUIDE_STEPS) {
      const view = guideStepView(fr, step);
      expect([view.title, view.text, view.inGame, view.status]).toEqual([
        step.title,
        step.text,
        step.inGame,
        helpStatusText(step.status),
      ]);
    }
  });

  it('chaque texte a sa clé, et aucune clé de trop', () => {
    const expected = [
      'help.approximation',
      ...whyTopics().flatMap((topic) => {
        const prefix = whyTopicPrefix(topic.id);
        return [
          `${prefix}.title`,
          ...topic.paragraphs.map((_, index) => `${prefix}.p${index + 1}`),
          ...(topic.status.kind === 'source' ? [`${prefix}.source`] : []),
        ];
      }),
      ...GUIDE_STEPS.flatMap((step) => {
        const prefix = guideStepPrefix(step.id);
        return [
          `${prefix}.title`,
          `${prefix}.text`,
          `${prefix}.inGame`,
          ...(step.status.kind === 'source' ? [`${prefix}.source`] : []),
        ];
      }),
    ];
    const help = Object.keys(HELP_FR).filter((key) => key.startsWith('help.'));
    expect(help.sort()).toEqual(expected.sort());
    expect(new Set(expected).size).toBe(expected.length);
  });

  it('chaque alerte a le titre de son explication', () => {
    for (const topic of Object.values(ALERT_TOPICS)) {
      expect(whyTopicTitle(fr, topic)).toBe(whyTopic(topic).title);
    }
  });
});

describe('bilan du bac : catalogue français identique à sim/ (#1052)', () => {
  it('chaque texte décrit a sa clé, mot pour mot, et aucune clé de trop', () => {
    for (const [key, text] of Object.entries(REVIEW_TEXTS)) {
      expect(FR[reviewKey(key as ReviewTextKey)]).toBe(text);
    }
    const review = Object.keys(HELP_FR).filter((key) => key.startsWith('review.'));
    expect(review.sort()).toEqual(
      Object.keys(REVIEW_TEXTS)
        .map((key) => `review.${key}`)
        .sort(),
    );
  });

  it('les scénarios atteignent chaque texte décrit', () => {
    const reached = new Set(
      POINTS.flatMap((point) => Object.values(point.texts).flatMap((text) => keysOf(text))),
    );
    expect([...reached].sort()).toEqual(Object.keys(REVIEW_TEXTS).sort());
  });

  it('points composés en français : ceux de tankReview, mot pour mot', () => {
    for (const scenario of SCENARIOS) {
      const plain = tankReview(scenario);
      const views = describedTankReview(scenario).map((point) => reviewPointView(fr, point));
      expect(views).toEqual(
        plain.map(({ title, measure, action }) => ({ title, measure, action })),
      );
    }
    expect(POINTS.length).toBeGreaterThan(20);
  });

  it('un point sans textes décrits garde ceux de sim/', () => {
    const [plain] = tankReview(water({ ammonia: 6 }));
    expect(reviewPointView(en, plain)).toBe(plain);
  });
});

describe('aide au débutant et bilan en anglais (#1052)', () => {
  it('catalogue anglais : mêmes clés et mêmes valeurs insérées', () => {
    expect(catalogIssues(HELP_FR, HELP_EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
    expect(catalogIssues(FR, EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
  });

  it('aucune partie fixe d’un libellé français du catalogue', () => {
    const texts = [
      ...whyTopics().flatMap((topic) => {
        const view = whyTopicView(en, topic);
        return [view.title, ...view.paragraphs, view.status];
      }),
      ...GUIDE_STEPS.flatMap((step) => {
        const view = guideStepView(en, step);
        return [view.title, view.text, view.inGame, view.status];
      }),
      ...WHY_TOPIC_ORDER.map((id) => whyTopicTitle(en, id)),
      ...POINTS.flatMap((point) => Object.values(reviewPointView(en, point))),
    ];
    const found = texts.flatMap((text) => frenchIn(text).map((part) => `${part} ← ${text}`));
    expect(found).toEqual([]);
    expect(whyTopicTitle(en, 'azote')).toBe('The nitrogen cycle');
    expect(guideStepView(en, GUIDE_STEPS[0]).status).toBe('Game approximation');
  });

  it('bilan composé en anglais, valeurs de sim/ insérées', () => {
    const [point] = describedTankReview(water({ ammonia: 6 }));
    expect(reviewPointView(en, point)).toEqual({
      title: 'Too much ammonia',
      measure: expect.stringMatching(
        /^Ammonia at .+ mg\/L \(keep it below .+ mg\/L\): toxic waste the filter cannot convert$/,
      ),
      action: 'Change the water (30% renewed) and feed less for a few days',
    });
  });
});
