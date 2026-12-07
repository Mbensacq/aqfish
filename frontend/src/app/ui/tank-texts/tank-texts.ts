import type { CapacityText, CapacityTextKey } from '../../sim/capacity-text';
import { composeCapacityText } from '../../sim/capacity-text';
import type { CareSessionStep } from '../../sim/care-session';
import { careStepKeys } from '../../sim/care-session';
import { composeCareText, type CareText, type CareTextKey } from '../../sim/care-session-text';
import type { JournalFilter, JournalLine } from '../../sim/journal';
import type { JournalDay, JournalView } from '../../sim/journal-days';
import {
  composeJournalText,
  describedJournalDayHeading,
  type JournalText,
  type JournalTextKey,
} from '../../sim/journal-text';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Séance d'entretien, journal et capacité du bac dans la langue de l'interface (#1054, ADR 0212).
 * Les textes sont décrits par `sim/care-session-text.ts`, `sim/journal-text.ts` et
 * `sim/capacity-text.ts`, et composés ici avec les clés `careText.*`, `journalText.*` et
 * `capacityText.*` du catalogue (une clé absente du catalogue ne compile pas). Module sans
 * Angular.
 */

/** Clé du catalogue d'un texte de la séance. */
export function careKey(key: CareTextKey): MessageKey {
  return `careText.${key}`;
}

/** Clé du catalogue d'un texte du journal. */
export function journalKey(key: JournalTextKey): MessageKey {
  return `journalText.${key}`;
}

/** Clé du catalogue d'un texte de la capacité. */
export function capacityKey(key: CapacityTextKey): MessageKey {
  return `capacityText.${key}`;
}

/** Texte de la séance décrit, composé dans la langue de `t`. */
export function careTextIn(t: Translate, text: CareText): string {
  return composeCareText(text, (key, params) => t(careKey(key), params));
}

/** Titre court de l'étape `step` dans la langue de `t`. */
export function careStepTitle(t: Translate, step: CareSessionStep): string {
  return t(careKey(careStepKeys(step).title));
}

/** Phrase « pourquoi » de l'étape `step` dans la langue de `t`. */
export function careStepWhy(t: Translate, step: CareSessionStep): string {
  return t(careKey(careStepKeys(step).why));
}

/** Texte du journal décrit, composé dans la langue de `t`. */
export function journalTextIn(t: Translate, text: JournalText): string {
  return composeJournalText(text, (key, params) => t(journalKey(key), params));
}

/** Texte de la ligne `line` du journal dans la langue de `t`. */
export function journalLineText(t: Translate, line: JournalLine): string {
  return journalTextIn(t, line.texts);
}

/** Libellé du bouton de filtre `filter` dans la langue de `t`. */
export function journalFilterLabel(t: Translate, filter: JournalFilter): string {
  return t(journalKey(`filter.${filter}`));
}

/** Libellé du bouton de présentation `view` dans la langue de `t`. */
export function journalViewLabel(t: Translate, view: JournalView): string {
  return t(journalKey(`view.${view}`));
}

/** Texte d'un journal vide dans la langue de `t`. */
export function journalEmptyText(t: Translate): string {
  return t(journalKey('empty'));
}

/** En-tête du jour `group` de la vue « Par jour » dans la langue de `t`. */
export function journalDayHeadingIn(t: Translate, group: JournalDay): string {
  return journalTextIn(t, describedJournalDayHeading(group.day, group.season, group.lines.length));
}

/** Texte de la capacité décrit, composé dans la langue de `t` (`null` : `null`). */
export function capacityTextIn(t: Translate, text: CapacityText): string;
export function capacityTextIn(t: Translate, text: CapacityText | null): string | null;
export function capacityTextIn(t: Translate, text: CapacityText | null): string | null {
  return text === null
    ? null
    : composeCapacityText(text, (key, params) => t(capacityKey(key), params));
}
