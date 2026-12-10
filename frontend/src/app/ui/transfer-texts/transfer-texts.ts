import {
  composeTransferText,
  transferTextSubject,
  type TransferPhraseKey,
  type TransferText,
} from '../../sim/transfer-text';
import type { Translate } from '../i18n/i18n';

/**
 * Message d'un transfert refusé à l'épuisette dans la langue de l'interface (#1102, ADR 0212).
 * Le message est décrit par `sim/transfer-text.ts` et composé ici : phrases `transferText.*`,
 * espèces par `careText.plural.*`, milieux par `environment.*` (une clé absente du catalogue ne
 * compile pas). Module sans Angular.
 */
export function transferTextIn(t: Translate, text: TransferText): string {
  return composeTransferText(text, (key, params) => {
    const subject = transferTextSubject(key);
    if (subject === null) {
      return t(`transferText.${key as TransferPhraseKey}`, params);
    }
    return 'species' in subject
      ? t(`careText.plural.${subject.species}`)
      : t(`environment.${subject.environment}`);
  });
}
