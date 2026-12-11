import { composeAddWarning, type AddWarning } from '../../sim/add-warnings';
import { composeUnsuitableReason } from '../../sim/care-return-text';
import type { UnsuitableAnimal } from '../../sim/care-return';
import { ENVIRONMENT_IDS, environmentById } from '../../sim/environment';
import { QUARANTINE_TANK_NAME } from '../../sim/quarantine';
import { composeDescribed } from '../../sim/described-text';
import type { QuarantineText, TankCareRefusal } from '../../sim/quarantine-text';
import { speciesLabelsIn } from '../catalog-texts/catalog-texts';
import type { Translate } from '../i18n/i18n';
import { speciesNameIn } from '../species-texts/species-texts';
import { treatmentGestureTextIn } from '../treatment-texts/treatment-texts';

/**
 * Avertissements d'ajout, messages de la quarantaine, animaux inadaptés et noms par défaut des
 * bacs dans la langue de l'interface (#1113, #1123, ADR 0212). Les textes sont décrits par
 * `sim/add-warnings.ts`, `sim/quarantine-text.ts` et `sim/care-return-text.ts` et composés ici :
 * phrases `addWarning.*`, `quarantineText.*` et `unsuitableText.*`, espèces par `speciesLabelsIn`,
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

/**
 * Message `message` (déjà composé) rapporté au bac posé `name` : « « Q » : … » ; un nom par
 * défaut suit la langue (`tankNameIn`).
 */
export function tankMessageIn(t: Translate, name: string, message: string): string {
  return t('quarantineText.tankMessage', { name: tankNameIn(t, name), message });
}

/**
 * Nom affiché d'un bac (#1123) : un nom par défaut (celui d'un milieu, `defaultTankName`, ou
 * « Quarantaine », `QUARANTINE_TANK_NAME`) suit la langue de `t` ; tout autre nom, choisi par le
 * joueur, reste tel quel. Le nom enregistré ne change pas. Limite : un nom choisi identique à un
 * nom par défaut est traduit lui aussi (rien ne les distingue dans la sauvegarde).
 */
export function tankNameIn(t: Translate, name: string): string {
  if (name === QUARANTINE_TANK_NAME) {
    return t('quarantineText.tankName');
  }
  const environment = ENVIRONMENT_IDS.find((id) => environmentById(id).name === name);
  return environment === undefined ? name : t(`environment.${environment}`);
}

/** Raison d'un animal inadapté (`unsuitableReasonText`) dans la langue de `t`. */
export function unsuitableReasonTextIn(t: Translate, animal: UnsuitableAnimal): string {
  return composeUnsuitableReason(animal.species, animal.reason, {
    phrase: (key, params) => t(`unsuitableText.${key}`, params),
    environment: (id) => t(`environment.${id}`),
    plural: (id) => speciesLabelsIn(t, id).plural,
    decimal: (value) => String(value).replace('.', t('sheetText.decimal')),
    addWarning: (warning) => addWarningTextIn(t, warning),
  });
}

/** Titre d'un animal inadapté (`unsuitableTitle`) dans la langue de `t` : « Neon tetra (8) ». */
export function unsuitableTitleIn(
  t: Translate,
  animal: Pick<UnsuitableAnimal, 'species' | 'count'>,
): string {
  return t('unsuitableText.title', { name: speciesNameIn(t, animal.species), count: animal.count });
}

/** Ligne d'un animal inadapté (`unsuitableLine`) dans la langue de `t`. */
export function unsuitableLineIn(t: Translate, animal: UnsuitableAnimal): string {
  return t('unsuitableText.line', {
    title: unsuitableTitleIn(t, animal),
    reason: unsuitableReasonTextIn(t, animal),
  });
}
