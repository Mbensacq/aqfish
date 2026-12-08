import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { alertText } from '../../sim/alert-text';
import { ALERT_ORDER, type AlertId, type DashboardAlert } from '../../sim/dashboard-alerts';
import {
  FOOD_FAMILIES,
  FOOD_FAMILY_LABELS,
  FOOD_KIND_INFO,
  FOOD_KINDS,
} from '../../sim/food-kind-catalog';
import {
  PHARMACY_INFO,
  PHARMACY_PRODUCTS,
  PHARMACY_STATUS_LABELS,
  pharmacyAdvice,
  type PharmacyProduct,
  type PharmacyState,
  type PharmacyStatus,
} from '../../sim/pharmacy';
import { PHARMACY_TEXTS } from '../../sim/pharmacy-text';
import { createRoom } from '../../sim/room-state';
import { parseSave, serializeRoom } from '../../sim/room-save';
import {
  describedRefusal,
  SAVE_REFUSAL_TEXTS,
  type SaveRefusal,
} from '../../sim/save-refusal-text';
import { parseSharedText, readShare, shareOutcome, splitShareFragment } from '../../sim/share-link';
import { CONTENT_EN } from '../i18n/catalog-content-en';
import { CONTENT_FR } from '../i18n/catalog-content-fr';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { alertTextIn } from '../dashboard-texts/dashboard-texts';
import {
  FOOD_NAMES,
  foodFamilyLabel,
  foodKindCartel,
  foodKindLabel,
  pharmacyAdviceText,
  pharmacyProductView,
  pharmacyStatusLabel,
  refusalTextIn,
} from './content-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/**
 * Parties fixes (hors valeurs insérées) des textes français du catalogue qui changent en anglais,
 * sans celles que l'anglais garde (« , version »).
 */
const FRENCH_PARTS = Object.entries(CONTENT_FR).flatMap(([key, text]) => {
  const english = CONTENT_EN[key as keyof typeof CONTENT_EN];
  return text
    .split(/\{\w+\}/)
    .map((part) => part.trim())
    .filter((part) => part.length > 4 && !english.includes(part));
});

/** Parties fixes d'un texte français du catalogue présentes dans `text`. */
function frenchIn(text: string): string[] {
  return FRENCH_PARTS.filter((part) => text.includes(part));
}

/** Alerte `id` dont l'action est composée en français depuis son texte décrit. */
function alertOf(id: AlertId): DashboardAlert {
  const texts = {
    message: alertText('ph.abnormal'),
    cause: alertText('invalid.cause'),
    action: alertText('temperature.setHeater', { temperature: '25' }),
  };
  return {
    id,
    severity: 'critique',
    message: alertTextIn(fr, texts.message),
    cause: alertTextIn(fr, texts.cause),
    action: alertTextIn(fr, texts.action),
    texts,
  };
}

const PRODUCT_SETS: readonly (readonly PharmacyProduct[])[] = [
  [],
  ['amorce'],
  ['medicament'],
  ['sel'],
  ['charbon'],
  [...PHARMACY_PRODUCTS],
];

/** États variés de la pharmacie : produits qui agissent, filtre jeune ou mûr. */
const STATES: readonly PharmacyState[] = PRODUCT_SETS.flatMap((active) =>
  [false, true].map((filterMature) => ({ active, used: active, filterMature })),
);

/** Conseils de chaque alerte dans chaque état, avec l'alerte qui l'a produit. */
const ADVICES = ALERT_ORDER.flatMap((id) =>
  STATES.map((state) => {
    const alert = alertOf(id);
    return { alert, advice: pharmacyAdvice([alert], state)! };
  }),
);

/** Fragments refusés : chaque raison de `splitShareFragment`. */
const FRAGMENTS = [
  '#partage=1.z.' + 'A'.repeat(40_000),
  '#autre=1',
  '#partage=9.z.AAAA',
  '#partage=',
  '#partage=1.z',
  '#partage=1.x.AAAA',
  '#partage=1.z.',
  '#partage=1.z.@@@@',
];

/** Textes partagés refusés : chaque raison de `parseSharedText`. */
const SHARED = [
  'x'.repeat(1_000_000),
  '{',
  '{"format":"autre"}',
  '{"format":"aqfish","schema":9}',
  '{"format":"aqfish","schema":1,"others":[]}',
];

/** Sauvegardes refusées : chaque raison décrite de `parseSave`. */
const SAVES = [
  'x'.repeat(10_000_000),
  '{',
  '[]',
  '{"format":"autre"}',
  '{"format":"aqfish","schema":"neuf"}',
];

/** Refus de toutes les raisons décrites (le filet de sécurité et le plafond, composés ici). */
async function refusals(): Promise<SaveRefusal[]> {
  const results = [
    splitShareFragment(42 as unknown as string),
    ...FRAGMENTS.map(splitShareFragment),
    // Octet 0xFF : texte UTF-8 invalide.
    await readShare('#partage=1.j._w'),
    describedRefusal('save.unreadable'),
    describedRefusal('share.tooManyAnimals', { animals: 260, max: 250 }),
    ...SHARED.map(parseSharedText),
    ...SAVES.map(parseSave),
    parseSave(42 as unknown as string),
  ];
  return results.filter((result): result is SaveRefusal & typeof result => !result.ok);
}

describe('pharmacie, nourritures, partage et sauvegarde traduits (#1055)', () => {
  it('le français du catalogue est mot pour mot celui de sim/, sans clé de trop', () => {
    const expected = {
      ...Object.fromEntries(
        Object.entries(PHARMACY_TEXTS).map(([k, v]) => [`pharmacyText.${k}`, v]),
      ),
      ...Object.fromEntries(
        FOOD_FAMILIES.map((family) => [`foodText.family.${family}`, FOOD_FAMILY_LABELS[family]]),
      ),
      ...Object.fromEntries(
        FOOD_KINDS.flatMap((kind) => [
          [`foodText.kind.${FOOD_NAMES[kind]}.label`, FOOD_KIND_INFO[kind].label],
          [`foodText.kind.${FOOD_NAMES[kind]}.cartel`, FOOD_KIND_INFO[kind].cartel],
        ]),
      ),
      ...Object.fromEntries(
        Object.entries(SAVE_REFUSAL_TEXTS).map(([k, v]) => [`refusalText.${k}`, v]),
      ),
    };
    expect(CONTENT_FR).toEqual(expected);
  });

  it('les libellés de sim/ sont ceux du catalogue français', () => {
    for (const status of Object.keys(PHARMACY_STATUS_LABELS) as PharmacyStatus[]) {
      expect(pharmacyStatusLabel(fr, status)).toBe(PHARMACY_STATUS_LABELS[status]);
    }
    for (const product of PHARMACY_PRODUCTS) {
      expect(pharmacyProductView(fr, product)).toEqual(PHARMACY_INFO[product]);
    }
    for (const family of FOOD_FAMILIES) {
      expect(foodFamilyLabel(fr, family)).toBe(FOOD_FAMILY_LABELS[family]);
    }
    for (const kind of FOOD_KINDS) {
      expect(foodKindLabel(fr, kind)).toBe(FOOD_KIND_INFO[kind].label);
      expect(foodKindCartel(fr, kind)).toBe(FOOD_KIND_INFO[kind].cartel);
    }
  });

  it('mêmes clés en anglais : catalogIssues vide', () => {
    expect(catalogIssues(CONTENT_FR, CONTENT_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('conseils de la pharmacie composés en français mot pour mot', () => {
    const keys = new Set(ADVICES.map(({ advice }) => advice.texts.key));
    // Chaque conseil de `PHARMACY_TEXTS` est atteint (hors morceau inséré `changeWater`).
    const adviceKeys = Object.keys(PHARMACY_TEXTS).filter(
      (key) => key.startsWith('advice.') && key !== 'advice.changeWater',
    );
    expect([...keys].sort()).toEqual(adviceKeys.sort());
    for (const { alert, advice } of ADVICES) {
      expect(pharmacyAdviceText(fr, advice, alert)).toBe(advice.text);
    }
  });

  it('refus de lien et de sauvegarde composés en français mot pour mot', async () => {
    const all = await refusals();
    const keys = new Set(all.map((refusal) => refusal.texts?.key));
    const outcome = shareOutcome('https://exemple.org/', 'x'.repeat(40_000));
    expect(outcome.kind).toBe('fichier');
    if (outcome.kind === 'fichier') {
      keys.add(outcome.texts.key);
      expect(refusalTextIn(fr, { error: outcome.reason, texts: outcome.texts })).toBe(
        outcome.reason,
      );
    }
    for (const refusal of all) {
      expect(refusal.texts).toBeDefined();
      expect(refusalTextIn(fr, refusal)).toBe(refusal.error);
    }
    const missed = Object.keys(SAVE_REFUSAL_TEXTS).filter((key) => !keys.has(key as never));
    // « vide » n'est qu'inséré (version ou codage vide) : vérifié en anglais plus bas.
    expect(missed).toEqual(['empty']);
  });

  it('un diagnostic de champ est décrit, nom du champ inséré tel quel (#1081)', () => {
    const room = createRoom(1);
    const text = serializeRoom(room, room.tanks[0]!.id).replace(
      /"nextTankId":\d+/,
      '"nextTankId":-1',
    );
    const result = parseSave(text);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('nextTankId doit être un entier 32 bits non signé');
      expect(refusalTextIn(fr, result)).toBe(result.error);
      expect(refusalTextIn(en, result)).toBe('nextTankId must be an unsigned 32-bit integer');
    }
  });

  it('en anglais : aucune partie fixe d’un texte français du catalogue', async () => {
    const shown = [
      ...(Object.keys(PHARMACY_STATUS_LABELS) as PharmacyStatus[]).map((status) =>
        pharmacyStatusLabel(en, status),
      ),
      ...PHARMACY_PRODUCTS.flatMap((product) => Object.values(pharmacyProductView(en, product))),
      ...ADVICES.map(({ alert, advice }) => pharmacyAdviceText(en, advice, alert)),
      ...FOOD_FAMILIES.map((family) => foodFamilyLabel(en, family)),
      ...FOOD_KINDS.flatMap((kind) => [foodKindLabel(en, kind), foodKindCartel(en, kind)]),
      ...(await refusals()).map((refusal) => refusalTextIn(en, refusal)),
    ];
    expect(shown.flatMap(frenchIn)).toEqual([]);
    const noProduct = ADVICES.find(({ advice }) => advice.texts.key === 'advice.noProduct');
    expect(pharmacyAdviceText(en, noProduct!.advice, noProduct!.alert)).toMatch(/^No product/);
    expect(refusalTextIn(en, splitShareFragment('#partage=.z.AAAA') as SaveRefusal)).toBe(
      'unknown link version (empty, version 1 expected): please update the app',
    );
  });
});
