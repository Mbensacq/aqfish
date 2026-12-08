import type { SpeciesId } from '../../sim/species';
import {
  tenthText,
  TREATMENT_KINDS,
  TREATMENTS,
  treatmentGroup,
  type TreatmentEvidence,
  type TreatmentGroup,
  type TreatmentKind,
} from '../../sim/treatment';
import {
  composeGestureText,
  gesturePluralSpecies,
  type TreatmentGestureText,
  type TreatmentGesturePhraseKey,
} from '../../sim/treatment-gesture-text';
import type { TreatmentReadout } from '../../sim/treatment-text';
import type { WaterProducts } from '../../sim/water';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Textes des traitements des points blancs dans la langue de l'interface (#1048, ADR 0212) :
 * boutons, sources, niveaux de preuve, état et avis d'eau traitée. Mêmes phrases que
 * `sim/treatment-text.ts` (le français du catalogue est le sien, mot pour mot), composées par
 * les clés de `catalog-treatments-*.ts`. Fonctions pures : la traduction est un paramètre.
 */

/** Champ d'un traitement dans le catalogue. */
export type TreatmentField = 'button' | 'aria' | 'name' | 'source' | 'shortSource';

/** Clé du champ `field` du traitement `kind`. */
export function treatmentKey(kind: TreatmentKind, field: TreatmentField) {
  return `treatments.${kind}.${field}` as const satisfies MessageKey;
}

/** Clé du libellé du bouton d'un traitement (« Sel »). */
export function treatmentButtonKey(kind: TreatmentKind) {
  return treatmentKey(kind, 'button');
}

/** Clé du nom accessible du bouton d'un traitement (« Ajouter 1 g/L de sel »). */
export function treatmentAriaKey(kind: TreatmentKind) {
  return treatmentKey(kind, 'aria');
}

/** Clé du libellé d'un niveau de preuve (`EVIDENCE_LABELS`). */
export function evidenceKey(evidence: TreatmentEvidence) {
  return `treatments.evidence.${evidence}` as const satisfies MessageKey;
}

/** Source complète et niveau de preuve d'un traitement (infobulle du bouton). */
export function treatmentSourceLabel(t: Translate, kind: TreatmentKind): string {
  return t('treatments.sourceTitle', {
    source: t(treatmentKey(kind, 'source')),
    evidence: t(evidenceKey(TREATMENTS[kind].evidence)),
  });
}

/** `items` joints deux à deux par la clé de liaison (« a ; b ; c »). */
function joinItems(t: Translate, items: readonly string[]): string {
  return items.reduce((first, second) => t('treatments.sources.join', { first, second }));
}

/**
 * Ligne des sources du panneau « Soins » (`treatmentSourcesLine`) : chaque traitement, sa
 * source courte, et le niveau de preuve écrit une fois par groupe consécutif de même niveau.
 */
export function treatmentSourcesText(t: Translate): string {
  const groups: string[] = [];
  let run: string[] = [];
  TREATMENT_KINDS.forEach((kind, i) => {
    const evidence = TREATMENTS[kind].evidence;
    run.push(
      t('treatments.sources.item', {
        name: t(treatmentKey(kind, 'name')),
        source: t(treatmentKey(kind, 'shortSource')),
      }),
    );
    const next = TREATMENT_KINDS[i + 1];
    if (next === undefined || TREATMENTS[next].evidence !== evidence) {
      const level = t(`treatments.evidence.${evidence}.${run.length > 1 ? 'many' : 'one'}`);
      groups.push(t('treatments.sources.group', { items: joinItems(t, run), level }));
      run = [];
    }
  });
  return t('treatments.sources.line', { groups: joinItems(t, groups) });
}

/** Produits qui agissent (« sel 5,0 g/L et médicament 1,0 dose »), comme `readout.products`. */
export function treatmentProductsText(t: Translate, readout: TreatmentReadout): string {
  const salt =
    readout.salt === null ? null : t('treatments.product.salt', { dose: tenthText(readout.salt) });
  const medication =
    readout.medication === null
      ? null
      : t('treatments.product.medication', { dose: tenthText(readout.medication) });
  if (salt !== null && medication !== null) {
    return t('treatments.product.both', { salt, medication });
  }
  return salt ?? medication ?? '';
}

/** Ligne d'état du traitement (`treatmentStatusText`), rappel de dose compris. */
export function treatmentStatusLine(t: Translate, readout: TreatmentReadout | null): string {
  if (readout === null) {
    return t('treatments.status.none');
  }
  const products = treatmentProductsText(t, readout);
  const days = tenthText(readout.remainingDays);
  return readout.medicationDays === null
    ? t('treatments.status.running', { products, days })
    : t('treatments.status.redose', {
        products,
        days,
        medication: tenthText(readout.medicationDays),
      });
}

/**
 * Avis à l'ajout d'un animal dans une eau déjà traitée (`treatedWaterWarning`), ou `null` : un
 * poisson, ou une eau sans produit. `groupOf` donne le groupe de l'espèce.
 */
export function treatedWaterText(
  t: Translate,
  species: SpeciesId,
  products: WaterProducts,
  groupOf: (species: SpeciesId) => TreatmentGroup = treatmentGroup,
): string | null {
  const group = groupOf(species);
  if (group === 'poisson' || (!products.salted && !products.medicated)) {
    return null;
  }
  const both = products.salted && products.medicated;
  const what = t(
    `treatments.treatedWater.what.${both ? 'both' : products.salted ? 'salt' : 'medication'}`,
  );
  const key = group === 'amphibien' ? 'amphibian' : 'text';
  return t(`treatments.treatedWater.${key}`, { what, animals: t(`careText.plural.${species}`) });
}

/**
 * Message d'un geste de soin contre les points blancs (`sim/treatment-gesture-text.ts`, #1082)
 * dans la langue de `t` : phrases `treatmentGesture.*`, espèces par `careText.plural.*`.
 */
export function treatmentGestureTextIn(t: Translate, text: TreatmentGestureText): string {
  return composeGestureText(text, (key, params) => {
    const species = gesturePluralSpecies(key);
    return species === null
      ? t(`treatmentGesture.${key as TreatmentGesturePhraseKey}`, params)
      : t(`careText.plural.${species}`);
  });
}
