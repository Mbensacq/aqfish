import type { Eldest } from '../../sim/aging';
import {
  describedAge,
  describedAgeSpan,
  describedLifespan,
  type AgeRow,
  type AgeSpan,
  type AgingText,
  type AgingTextKey,
} from '../../sim/aging-text';
import { composeDescribed } from '../../sim/described-text';
import { feedingAdvice, type FeedingTextKey } from '../../sim/feeding-advice';
import type { PharmacyProduct } from '../../sim/pharmacy';
import { describedSideEffectWarning, type SideEffectTextKey } from '../../sim/side-effects';
import { NO_DOCUMENTS } from '../../sim/source-reference';
import type { SpeciesId } from '../../sim/species';
import { speciesSheet } from '../../sim/species-sheet';
import { foodKindLabel } from '../content-texts/content-texts';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { sheetNumber, sheetStatusView } from '../sheet-texts/sheet-texts';
import { speciesNameIn } from '../species-texts/species-texts';

/**
 * Âge et durée de vie, conseil de nourrissage et effets secondaires des produits dans la langue
 * de l'interface (#1093, ADR 0212). Les textes sont décrits par `sim/aging-text.ts`,
 * `sim/feeding-advice.ts` et `sim/side-effects.ts`, et composés ici avec les clés
 * `agingText.*`, `feedingText.*` et `sideEffectText.*` du catalogue (une clé absente du
 * catalogue ne compile pas). Module sans Angular.
 */

/** Clé du catalogue d'un texte de l'âge. */
export function agingKey(key: AgingTextKey): MessageKey {
  return `agingText.${key}`;
}

/** Clé du catalogue d'un texte du conseil de nourrissage. */
export function feedingKey(key: FeedingTextKey): MessageKey {
  return `feedingText.${key}`;
}

/** Clé du catalogue d'un texte des effets secondaires. */
export function sideEffectKey(key: SideEffectTextKey): MessageKey {
  return `sideEffectText.${key}`;
}

/** Texte de l'âge `text` dans la langue de `t` ; les nombres prennent son séparateur décimal. */
export function agingTextIn(t: Translate, text: AgingText): string {
  return composeDescribed(text, (key, params) =>
    t(
      agingKey(key),
      Object.fromEntries(
        Object.entries(params).map(([name, value]) => [
          name,
          typeof value === 'number' ? sheetNumber(t, value) : value,
        ]),
      ),
    ),
  );
}

/**
 * Lignes « Âge dans le bac » (si l'espèce y est) et « Durée de vie moyenne » de `species` dans
 * la langue de `t` : mêmes lignes que `ageRows` de `sim/aging-text.ts`, statut compris.
 */
export function ageRowsIn(
  t: Translate,
  species: SpeciesId,
  span: AgeSpan | undefined,
): readonly AgeRow[] {
  const average: AgeRow = {
    field: 'averageLifespan',
    label: t('agingText.label.averageLifespan'),
    value: agingTextIn(t, describedLifespan(species)),
    ...sheetStatusView(t, speciesSheet(species).lifespan.status),
  };
  if (span === undefined) {
    return [average];
  }
  return [
    {
      field: 'age',
      label: t('agingText.label.age'),
      value: agingTextIn(t, describedAgeSpan(species, span)),
      status: t(agingKey('status')),
      documents: NO_DOCUMENTS,
    },
    average,
  ];
}

/** Ligne du doyen du bac dans la langue de `t` ; `null` : bac vide. */
export function eldestTextIn(t: Translate, oldest: Eldest | null): string | null {
  if (oldest === null) {
    return null;
  }
  return t(agingKey('eldest'), {
    species: speciesNameIn(t, oldest.species),
    age: agingTextIn(t, describedAge(oldest.age)),
  });
}

/** Ligne « quoi et combien donner » du cartel de `id` dans la langue de `t`. */
export function feedingLineIn(t: Translate, id: SpeciesId): string {
  const { first, second, frequency } = feedingAdvice(id);
  return t(feedingKey('line'), {
    first: foodKindLabel(t, first).toLowerCase(),
    second: foodKindLabel(t, second).toLowerCase(),
    frequency: t(feedingKey(`frequency.${frequency}`)),
  });
}

/** Avertissement des effets secondaires de `product` dans la langue de `t`, ou `null`. */
export function sideEffectWarningIn(t: Translate, product: PharmacyProduct): string | null {
  const warning = describedSideEffectWarning(product);
  return warning === null
    ? null
    : composeDescribed(warning, (key, params) => t(sideEffectKey(key), params));
}
