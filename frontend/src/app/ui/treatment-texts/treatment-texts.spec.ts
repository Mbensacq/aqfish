import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { SPECIES, type SpeciesId } from '../../sim/species';
import {
  TREATMENT_KINDS,
  TREATMENTS,
  type TreatmentEvidence,
  type TreatmentGroup,
} from '../../sim/treatment';
import {
  EVIDENCE_LABELS,
  redoseText,
  treatedWaterWarning,
  treatmentReadout,
  treatmentSourcesLine,
  treatmentSourceText,
  treatmentStatusText,
  type TreatmentReadout,
} from '../../sim/treatment-text';
import { freshWater, type WaterProducts, type WaterState } from '../../sim/water';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { TREATMENTS_EN } from '../i18n/catalog-treatments-en';
import { TREATMENTS_FR } from '../i18n/catalog-treatments-fr';
import {
  evidenceKey,
  treatedWaterText,
  treatmentKey,
  treatmentProductsText,
  treatmentSourceLabel,
  treatmentSourcesText,
  treatmentStatusLine,
} from './treatment-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/** Textes français du catalogue des traitements qui changent en anglais. */
const FRENCH = Object.entries(TREATMENTS_FR)
  .filter(([key, text]) => text !== TREATMENTS_EN[key as keyof typeof TREATMENTS_EN])
  .map(([, text]) => text);

/** Vrai si `text` contient un texte français du catalogue (les valeurs insérées à part). */
function frenchIn(text: string): string[] {
  return FRENCH.filter((french) => text.includes(french));
}

/** Eaux en traitement : sel seul, médicament seul, les deux, aucun produit qui agit. */
const WATERS: readonly WaterState[] = [
  { ...freshWater('tropical'), salt: 5, ichCure: 0.5 },
  { ...freshWater('tropical'), medication: 0.8, ichCure: 0.2 },
  { ...freshWater('tropical'), medication: 0.35, ichCure: 0.9 },
  { ...freshWater('tropical'), salt: 5, medication: 1, ichCure: 0.5 },
  { ...freshWater('tropical'), salt: 3.04, medication: 0.66, ichCure: 0 },
  { ...freshWater('tropical'), ichCure: 0.5 },
];
const READOUTS: readonly TreatmentReadout[] = WATERS.map((water) => treatmentReadout(water)!);

const PRODUCTS: readonly WaterProducts[] = [
  { salted: false, medicated: false },
  { salted: true, medicated: false },
  { salted: false, medicated: true },
  { salted: true, medicated: true },
];
const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
const GROUPS: readonly TreatmentGroup[] = ['poisson', 'amphibien', 'invertebre'];

describe('textes des traitements (#1048)', () => {
  it('chaque traitement : bouton, nom accessible et sources mot pour mot ceux de sim/', () => {
    for (const kind of TREATMENT_KINDS) {
      const info = TREATMENTS[kind];
      expect(FR[treatmentKey(kind, 'button')]).toBe(info.button);
      expect(FR[treatmentKey(kind, 'aria')]).toBe(info.aria);
      expect(FR[treatmentKey(kind, 'name')]).toBe(info.button.toLowerCase());
      expect(FR[treatmentKey(kind, 'source')]).toBe(info.source);
      expect(FR[treatmentKey(kind, 'shortSource')]).toBe(info.shortSource);
      expect(treatmentSourceLabel(fr, kind)).toBe(treatmentSourceText(kind));
    }
    for (const evidence of Object.keys(EVIDENCE_LABELS) as TreatmentEvidence[]) {
      expect(FR[evidenceKey(evidence)]).toBe(EVIDENCE_LABELS[evidence]);
    }
    expect(treatmentSourcesText(fr)).toBe(treatmentSourcesLine());
  });

  it('chaque état du relevé : produits, ligne d’état et rappel de dose identiques à sim/', () => {
    expect(READOUTS.some((readout) => readout.medicationDays !== null)).toBe(true);
    expect(READOUTS.some((readout) => readout.products === '')).toBe(true);
    for (const readout of READOUTS) {
      expect(treatmentProductsText(fr, readout)).toBe(readout.products);
      expect(treatmentStatusLine(fr, readout)).toBe(treatmentStatusText(readout));
      expect(treatmentStatusLine(fr, readout)).toContain(redoseText(readout));
    }
    expect(treatmentStatusLine(fr, null)).toBe(treatmentStatusText(null));
  });

  it('avis d’eau traitée : identique à sim/ pour chaque espèce, groupe et produit', () => {
    for (const species of SPECIES_IDS) {
      for (const products of PRODUCTS) {
        expect(treatedWaterText(fr, species, products)).toBe(
          treatedWaterWarning(species, products),
        );
        for (const group of GROUPS) {
          expect(treatedWaterText(fr, species, products, () => group)).toBe(
            treatedWaterWarning(species, products, () => group),
          );
        }
      }
    }
  });

  it('catalogue anglais : mêmes clés, mêmes valeurs à insérer', () => {
    expect(catalogIssues(TREATMENTS_FR, TREATMENTS_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('en anglais : boutons, états, rappels et avis sans texte français du catalogue', () => {
    const texts = [
      ...TREATMENT_KINDS.flatMap((kind) => [
        en(treatmentKey(kind, 'button')),
        en(treatmentKey(kind, 'aria')),
        treatmentSourceLabel(en, kind),
      ]),
      treatmentSourcesText(en),
      treatmentStatusLine(en, null),
      ...READOUTS.map((readout) => treatmentStatusLine(en, readout)),
      ...PRODUCTS.flatMap((products) =>
        GROUPS.map((group) => treatedWaterText(en, 'axolotl', products, () => group) ?? ''),
      ),
    ];
    for (const text of texts) {
      expect(frenchIn(text), text).toEqual([]);
    }
    expect(treatmentStatusLine(en, READOUTS[3])).toBe(
      'In progress: salt 5,0 g/L and medication 1,0 dose, 2,5 d left; dose the medication again within 2,3 d.',
    );
    expect(treatmentSourcesText(en)).toBe(
      'Sources: heat, game approximation (supportive); salt, Merck; medication, Sera leaflet (effective).',
    );
  });
});
