import type { Confidence, LegalStatus } from '../../sim/species-legal';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { frenchTextIn } from './catalog-text';

/**
 * Statut légal des espèces dans la langue de l'interface (#1070, ADR 0212) : texte du régime,
 * précision, prudence « à vérifier auprès de la DDPP » et niveau de confiance de
 * `sim/species-legal.ts`, recomposés avec les clés `legalText.*` du catalogue. La simulation
 * garde ses textes français, identiques à ceux composés ici en français (un test le vérifie).
 * Les références restent telles quelles. Module sans Angular.
 */

/** Clé de chaque niveau de confiance (les clés n'ont pas de tiret). */
const CONFIDENCE_KEYS = {
  elevee: 'legalText.confidence.elevee',
  moyenne: 'legalText.confidence.moyenne',
  faible: 'legalText.confidence.faible',
  'non-verifie': 'legalText.confidence.nonVerifie',
} as const satisfies Readonly<Record<Confidence, MessageKey>>;

/** Niveau de confiance (`confidenceText`) dans la langue de `t`. */
export function confidenceTextIn(t: Translate, confidence: Confidence): string {
  return t(CONFIDENCE_KEYS[confidence]);
}

/** Texte du régime de `status` dans la langue de `t`. */
function regimeIn(t: Translate, status: LegalStatus): string {
  switch (status.regime) {
    case 'sans-formalite':
      return status.maxWithoutFormality === null
        ? t('legalText.regime.sansFormalite')
        : t('legalText.regime.sansFormaliteMax', { count: status.maxWithoutFormality });
    case 'declaration':
      return t('legalText.regime.declaration');
    case 'certificat':
      return t('legalText.regime.certificat');
    case 'interdit':
      return t('legalText.regime.interdit');
    case 'a-verifier':
      return t('legalText.regime.aVerifier');
  }
}

/**
 * Texte affiché d'un statut légal (`legalText`) dans la langue de `t` : régime, précision,
 * puis la prudence s'il n'est pas confirmé. Une précision sans clé reste en français.
 */
export function legalTextIn(t: Translate, status: LegalStatus): string {
  const parts = [regimeIn(t, status)];
  if (status.note !== '') {
    parts.push(frenchTextIn(t, 'legalText.note.', status.note));
  }
  if (!status.confirmed) {
    parts.push(t('legalText.ddpp'));
  }
  return parts.reduce((first, next) => t('legalText.join', { first, next }));
}
