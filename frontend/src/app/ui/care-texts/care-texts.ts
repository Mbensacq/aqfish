import { compatibility, TEMPERAMENTS, eaterOf, type Compatibility } from '../../sim/compatibility';
import type { FieldStatus } from '../../sim/sheet-field';
import { SPECIES_LABELS } from '../../sim/species-catalog';
import { feedingGuide, type CareRow } from '../../sim/species-care';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { wikiCare, type CohabitationItem, type WikiCare } from '../../sim/species-wiki';
import type { Translate } from '../i18n/i18n';
import { sheetStatusText, sheetStatusView } from '../sheet-texts/sheet-texts';
import { cohabitationIn } from '../species-texts/species-texts';
import { frenchTextIn } from './catalog-text';

/**
 * Soins des espèces dans la langue de l'interface (#1070, ADR 0212) : alimentation et raisons
 * de la cohabitation de `sim/species-care.ts`, recomposées avec les clés `careText.*` du
 * catalogue. La simulation garde ses textes français, identiques à ceux composés ici en
 * français (un test le vérifie). Module sans Angular.
 */

const APPROXIMATION: FieldStatus = { kind: 'approximation' };

/** Zone où l'espèce mange (`feedingZone`) dans la langue de `t`. */
export function feedingZoneIn(
  t: Translate,
  minHeightRatio: number,
  maxHeightRatio: number,
): string {
  const parts: string[] = [];
  if (minHeightRatio < 1 / 3) {
    parts.push(t('careText.zone.bottom'));
  }
  if (minHeightRatio < 2 / 3 && maxHeightRatio > 1 / 3) {
    parts.push(t('careText.zone.middle'));
  }
  if (maxHeightRatio > 2 / 3) {
    parts.push(t('careText.zone.surface'));
  }
  if (parts.length === 3) {
    return t('careText.zone.all');
  }
  const [first = '', second] = parts;
  return second === undefined ? first : t('careText.zone.pair', { first, second });
}

function careRow(
  t: Translate,
  field: string,
  label: string,
  value: string,
  status: FieldStatus,
): CareRow {
  return { field, label, value, ...sheetStatusView(t, status) };
}

/** Lignes « Alimentation » de la fiche de `id` (`feedingRows`) dans la langue de `t`. */
export function feedingRowsIn(t: Translate, id: SpeciesId): readonly CareRow[] {
  const guide = feedingGuide(id);
  const { minHeightRatio, maxHeightRatio } = SPECIES[id].feeding;
  return [
    careRow(t, 'foods', t('careText.label.foods'), t(`careText.foods.${id}`), guide.foods.status),
    careRow(
      t,
      'frequency',
      t('careText.label.frequency'),
      frenchTextIn(t, 'careText.frequency.', guide.frequency.value),
      guide.frequency.status,
    ),
    careRow(
      t,
      'quantity',
      t('careText.label.quantity'),
      frenchTextIn(t, 'careText.quantity', guide.quantity.value),
      guide.quantity.status,
    ),
    careRow(
      t,
      'zone',
      t('careText.label.zone'),
      feedingZoneIn(t, minHeightRatio, maxHeightRatio),
      APPROXIMATION,
    ),
  ];
}

/** Raison du verdict `verdict` entre `id` et `other` (`cohabitationReason`) dans la langue de `t`. */
export function cohabitationReasonIn(
  t: Translate,
  id: SpeciesId,
  other: SpeciesId,
  verdict: Compatibility,
): string {
  switch (verdict) {
    case 'predateur': {
      const [big, small] = eaterOf(id, other) === other ? [other, id] : [id, other];
      const params = { big: t(`careText.plural.${big}`), small: t(`careText.plural.${small}`) };
      if (SPECIES[small].bodyLength >= SPECIES[big].bodyLength) {
        return t('careText.reason.predator', params);
      }
      return SPECIES_LABELS[small].feminine
        ? t('careText.reason.predatorSmallerFeminine', params)
        : t('careText.reason.predatorSmaller', params);
    }
    case 'territorial':
      return t('careText.reason.territorial');
    case 'temperature':
      return t('careText.reason.temperature');
    case 'compatible':
      return t('careText.reason.compatible', {
        first: t(`careText.temperament.${TEMPERAMENTS[id]}`),
        second: t(`careText.temperament.${TEMPERAMENTS[other]}`),
      });
  }
}

/**
 * Soins de la fiche de `id` (`wikiCare`) dans la langue de `t` : alimentation, noms des
 * espèces (`cohabitationIn`), raisons et statut de la cohabitation.
 */
export function wikiCareIn(t: Translate, id: SpeciesId): WikiCare {
  const shown = cohabitationIn(t, wikiCare(id).cohabitation);
  const withReason = (item: CohabitationItem): CohabitationItem => ({
    ...item,
    reason: cohabitationReasonIn(t, id, item.species, compatibility(id, item.species)),
  });
  return {
    feeding: feedingRowsIn(t, id),
    cohabitation: {
      ...shown,
      avoid: shown.avoid.map(withReason),
      together: shown.together.map(withReason),
      status: sheetStatusText(t, APPROXIMATION),
    },
  };
}
