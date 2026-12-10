import { composeAddWarning, type AddWarning } from '../../sim/add-warnings';
import { composeDescribed } from '../../sim/described-text';
import type { QuarantineText, TankCareRefusal } from '../../sim/quarantine-text';
import { speciesLabelsIn } from '../catalog-texts/catalog-texts';
import type { Translate } from '../i18n/i18n';
import { treatmentGestureTextIn } from '../treatment-texts/treatment-texts';

/**
 * Avertissements d'ajout et messages de la quarantaine dans la langue de l'interface (#1113,
 * ADR 0212). Les textes sont décrits par `sim/add-warnings.ts` et `sim/quarantine-text.ts` et
 * composés ici : phrases `addWarning.*` et `quarantineText.*`, espèces par `speciesLabelsIn`,
 * raisons d'un mélange par `catalogText.mix.reason.*`, message d'un geste par
 * `treatmentGestureTextIn`. Module sans Angular.
 */

/** Avertissement d'ajout (`addWarningText`) dans la langue de `t`. */
export function addWarningTextIn(t: Translate, warning: AddWarning): string {
  return composeAddWarning(warning, {
    phrase: (key, params) => t(`addWarning.${key}`, params),
    labels: (id) => speciesLabelsIn(t, id),
    reason: (reason) => t(`catalogText.mix.reason.${reason}`),
  });
}

/** Message de la quarantaine dans la langue de `t`. */
export function quarantineTextIn(t: Translate, text: QuarantineText): string {
  return composeDescribed(text, (key, params) => t(`quarantineText.${key}`, params));
}

/** Refus d'un soin ou d'une amorce dans un bac posé, dans la langue de `t`. */
export function tankCareRefusalIn(t: Translate, refusal: TankCareRefusal): string {
  return 'quarantine' in refusal
    ? quarantineTextIn(t, refusal.quarantine)
    : treatmentGestureTextIn(t, refusal.gesture);
}

/** Message `message` (déjà composé) rapporté au bac posé `name` : « « Q » : … ». */
export function tankMessageIn(t: Translate, name: string, message: string): string {
  return t('quarantineText.tankMessage', { name, message });
}
