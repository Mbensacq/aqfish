import { LAMP_ADVISED_MAX_HOURS, LAMP_ADVISED_MIN_HOURS, type LampAdvice } from '../../sim/lamp';
import type { CurrentLevel } from '../../sim/water-current';
import type { WaterKit } from '../../sim/water-test';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Textes de l'équipement du bac dans la langue de l'interface (#1101, ADR 0212) : force du
 * courant (`sim/water-current.ts`), nom des kits de test de l'eau (`sim/water-test.ts`) et avis
 * sur la durée d'éclairage (`sim/lamp.ts`). La simulation garde ses textes (tests, empreintes) ;
 * le français du catalogue est le sien mot pour mot (un test le vérifie). Module sans Angular.
 */

/** Clé du catalogue de la force du courant `level`. */
export function currentLevelKey(level: CurrentLevel): MessageKey {
  return `water.currentLevel.${level}`;
}

/** Clé du catalogue du nom du kit de test `kit`. */
export function waterKitKey(kit: WaterKit): MessageKey {
  return `pharmacy.kit.${kit}`;
}

/**
 * Avis du tableau de bord sur la durée d'éclairage dans la langue de `t` : même texte que
 * `lampReadout(…).text` en français.
 */
export function lampAdviceText(t: Translate, advice: LampAdvice): string {
  return t('status.lampAdvice', {
    advice: t(`status.lampAdvice.${advice}`),
    min: LAMP_ADVISED_MIN_HOURS,
    max: LAMP_ADVISED_MAX_HOURS,
  });
}
