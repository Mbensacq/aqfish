import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { TEMPERAMENTS, type Compatibility } from '../../sim/compatibility';
import { SPECIES, type SpeciesId } from '../../sim/species';
import {
  cohabitationReason,
  feedingRows,
  feedingZone,
  tankComparison,
} from '../../sim/species-care';
import {
  confidenceText,
  legalStatus,
  legalText,
  type Confidence,
  type LegalRegime,
  type LegalStatus,
} from '../../sim/species-legal';
import { wikiCare } from '../../sim/species-wiki';
import { CARE_EN } from '../i18n/catalog-care-en';
import { CARE_FR } from '../i18n/catalog-care-fr';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { cohabitationReasonIn, feedingRowsIn, feedingZoneIn, wikiCareIn } from './care-texts';
import { frenchTextIn, keyOfFrench } from './catalog-text';
import { confidenceTextIn, legalTextIn } from './legal-texts';
import { tankComparisonIn } from './tank-texts';

const fr: Translate = (key, params) => formatMessage(FR[key], params);
const en: Translate = (key, params) => formatMessage(EN[key], params);

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
const COMPATIBILITIES: readonly Compatibility[] = [
  'compatible',
  'predateur',
  'territorial',
  'temperature',
];
const CONFIDENCES: readonly Confidence[] = ['elevee', 'moyenne', 'faible', 'non-verifie'];
const REGIMES: readonly LegalRegime[] = [
  'sans-formalite',
  'declaration',
  'certificat',
  'interdit',
  'a-verifier',
];

/** Eaux de test : dans la plage, à la limite, hors plage, inconnue, extrêmes. */
const WATERS: readonly (readonly [number, number, { gh: number; kh: number } | undefined])[] = [
  [24, 7, { gh: 8, kh: 8 }],
  [18.04, 6.06, { gh: 2, kh: 3 }],
  [30.96, 8.44, { gh: 25, kh: 14 }],
  [Number.NaN, Number.NaN, { gh: Number.NaN, kh: Number.NaN }],
  [0, 0, { gh: 0, kh: 0 }],
  [-5, 14, undefined],
];

/** Textes français du catalogue de la tranche qui changent en anglais, sans valeur insérée. */
const FRENCH_TEXTS: readonly string[] = Object.entries(CARE_FR)
  .filter(([key, text]) => !text.includes('{') && text !== CARE_EN[key as keyof typeof CARE_EN])
  .map(([, text]) => text);

/** Traduction française qui note chaque clé lue. */
function recording(): { readonly t: Translate; readonly keys: Set<MessageKey> } {
  const keys = new Set<MessageKey>();
  const t = (key: MessageKey, params?: MessageParams): string => {
    keys.add(key);
    return fr(key, params);
  };
  return { t, keys };
}

/** Tous les textes affichés de la tranche pour `id`, composés par `t`. */
function shownTexts(t: Translate, id: SpeciesId): string[] {
  const legal = legalStatus(id);
  const care = wikiCareIn(t, id);
  const comparison = WATERS.flatMap(([temperature, ph, hardness]) =>
    tankComparisonIn(t, id, temperature, ph, hardness),
  );
  return [
    legalTextIn(t, legal),
    confidenceTextIn(t, legal.confidence),
    ...care.feeding.flatMap((row) => [row.label, row.value, row.status]),
    ...care.cohabitation.avoid.map((item) => item.reason),
    ...care.cohabitation.together.map((item) => item.reason),
    care.cohabitation.status,
    ...comparison.flatMap((row) => [
      row.label,
      row.tank,
      row.preferred,
      row.rangeLabel,
      row.fitLabel,
      row.gap,
    ]),
  ];
}

/** Statut légal de test, hors catalogue. */
function status(regime: LegalRegime, note = '', max: number | null = null): LegalStatus {
  return {
    regime,
    maxWithoutFormality: max,
    confidence: 'faible',
    confirmed: false,
    reference: 'r',
    note,
  };
}

describe('Statut légal et soins des espèces traduits (#1070)', () => {
  it.each(SPECIES_IDS)('%s : en français, textes identiques mot pour mot à sim/', (id) => {
    const legal = legalStatus(id);
    expect(legalTextIn(fr, legal)).toBe(legalText(legal));
    expect(confidenceTextIn(fr, legal.confidence)).toBe(confidenceText(legal.confidence));
    expect(feedingRowsIn(fr, id)).toEqual(feedingRows(id));
    expect(wikiCareIn(fr, id)).toEqual(wikiCare(id));
    for (const [temperature, ph, hardness] of WATERS) {
      expect(tankComparisonIn(fr, id, temperature, ph, hardness)).toEqual(
        tankComparison(id, temperature, ph, hardness),
      );
    }
  });

  it('en français : chaque régime, confiance et statut confirmé égaux à sim/', () => {
    for (const regime of REGIMES) {
      for (const max of [null, 0, 40]) {
        const entry = status(regime, '', max);
        expect(legalTextIn(fr, entry)).toBe(legalText(entry));
        const confirmed = {
          ...entry,
          confirmed: true,
          note: 'aucune ligne de l’annexe 2 vérifiée',
        };
        expect(legalTextIn(fr, confirmed)).toBe(legalText(confirmed));
      }
    }
    for (const confidence of CONFIDENCES) {
      expect(confidenceTextIn(fr, confidence)).toBe(confidenceText(confidence));
    }
  });

  it('en français : zone de repas égale à sim/ sur toute la grille des tiers', () => {
    const ratios = [0, 0.2, 1 / 3, 0.5, 2 / 3, 0.8, 1];
    for (const min of ratios) {
      for (const max of ratios) {
        expect(feedingZoneIn(fr, min, max)).toBe(feedingZone(min, max));
      }
    }
  });

  it('en français : chaque verdict, dont « territorial », a la raison de sim/', () => {
    for (const id of SPECIES_IDS) {
      for (const other of SPECIES_IDS) {
        for (const verdict of COMPATIBILITIES) {
          expect(cohabitationReasonIn(fr, id, other, verdict)).toBe(
            cohabitationReason(id, other, verdict),
          );
        }
      }
    }
  });

  it('chaque clé du catalogue de la tranche est lue par une espèce du jeu', () => {
    const { t, keys } = recording();
    for (const id of SPECIES_IDS) {
      shownTexts(t, id);
      for (const verdict of COMPATIBILITIES) {
        for (const other of SPECIES_IDS) {
          cohabitationReasonIn(t, id, other, verdict);
        }
      }
    }
    for (const regime of REGIMES) {
      legalTextIn(t, status(regime, '', 40));
      legalTextIn(t, status(regime));
    }
    for (const confidence of CONFIDENCES) {
      confidenceTextIn(t, confidence);
    }
    feedingZoneIn(t, 0, 0.5);
    const unread = Object.keys(CARE_FR).filter((key) => !keys.has(key as MessageKey));
    expect(unread).toEqual([]);
  });

  it('chaque précision légale et chaque fréquence de sim/ a sa clé', () => {
    for (const id of SPECIES_IDS) {
      const { note } = legalStatus(id);
      if (note !== '') {
        expect(keyOfFrench('legalText.note.', note), id).toBeDefined();
      }
      const [, frequency, quantity] = feedingRows(id);
      expect(keyOfFrench('careText.frequency.', frequency?.value ?? ''), id).toBeDefined();
      expect(keyOfFrench('careText.quantity', quantity?.value ?? ''), id).toBeDefined();
    }
  });

  it('un texte de sim/ sans clé reste tel quel', () => {
    expect(frenchTextIn(en, 'legalText.note.', 'précision inconnue')).toBe('précision inconnue');
    expect(legalTextIn(en, status('a-verifier', 'précision inconnue'))).toBe(
      'status not established; précision inconnue; to be checked with the DDPP (French veterinary services)',
    );
  });

  it('mêmes clés en anglais : catalogIssues vide', () => {
    expect(catalogIssues(CARE_FR, CARE_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
    expect(catalogIssues(FR, EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
  });

  it('en anglais : aucun libellé français du catalogue de la tranche', () => {
    for (const id of SPECIES_IDS) {
      const texts = shownTexts(en, id);
      for (const text of texts) {
        // Un mot seul peut figurer dans une référence (« corydoras ») : égalité exigée.
        const french = FRENCH_TEXTS.filter((candidate) =>
          candidate.includes(' ') ? text.includes(candidate) : text === candidate,
        );
        expect(french, `${id} : ${text}`).toEqual([]);
      }
      expect(texts.join(' ')).not.toMatch(/mangent|aucune ligne|Préférée|plage|inconnue/);
    }
  });

  it('en anglais : statut légal, alimentation et cohabitation lisibles', () => {
    expect(legalTextIn(en, legalStatus('axolotl'))).toBe(
      'no formality required up to 40 animals; certificate of competence beyond that; never release into the wild; to be checked with the DDPP (French veterinary services)',
    );
    expect(confidenceTextIn(en, 'non-verifie')).toBe('not verified');
    const [foods, frequency] = feedingRowsIn(en, 'neon');
    expect(foods?.label).toBe('Food');
    expect(frequency?.value).toBe('once or twice a day, one fasting day a week is possible');
    expect(feedingRowsIn(en, 'rouge')[1]?.value).toContain('water temperature');
    expect(feedingZoneIn(en, 0, 1)).toBe('the whole water column');
    expect(feedingZoneIn(en, 0, 0.5)).toBe('bottom and mid-water');
    expect(cohabitationReasonIn(en, 'neon', 'koi', 'predateur')).toBe(
      'koi eat or injure neon tetras, which are smaller',
    );
    expect(cohabitationReasonIn(en, 'neon', 'guppy', 'compatible')).toBe(
      `no temperament conflict (${EN[`careText.temperament.${TEMPERAMENTS.neon}`]} and ${EN[`careText.temperament.${TEMPERAMENTS.guppy}`]})`,
    );
    expect(wikiCareIn(en, 'neon').cohabitation.status).toBe('Game approximation');
  });

  it('en anglais : comparaison avec le bac, point décimal et écarts', () => {
    const rows = tankComparisonIn(en, 'neon', 30.96, 8.44, { gh: 25, kh: 14 });
    expect(rows.map((row) => row.parameter)).toEqual(['temperature', 'ph', 'hardness']);
    const [temperature, , hardness] = rows;
    expect(temperature?.label).toBe('Temperature');
    expect(temperature?.tank).toBe('31.0 °C');
    expect(temperature?.rangeLabel).toBe('Preferred');
    expect(temperature?.fitLabel).toBe('out of range');
    expect(temperature?.gap).toMatch(/^\d+(\.\d)? °C above the preferred range$/);
    expect(hardness?.label).toBe('Hardness (GH)');
    expect(hardness?.rangeLabel).toBe('Range');
    expect(hardness?.gap).toMatch(/°dGH above the range$/);
    const unknown = tankComparisonIn(en, 'neon', Number.NaN, 7);
    expect(unknown[0]?.tank).toBe('unknown');
    expect(unknown[0]?.gap).toBe('tank value unknown');
    expect(tankComparisonIn(en, 'chromis', 25, 8.2, { gh: 8, kh: 8 })[2]?.label).toBe(
      'Carbonate hardness (KH)',
    );
  });
});
