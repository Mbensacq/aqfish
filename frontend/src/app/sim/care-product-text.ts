import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedValue,
} from './described-text';

/** Renvoi des messages des produits vers le wiki. */
const PRODUCTS_PAGE = 'voir la page « Produits et traitements » du wiki';

/**
 * Messages des produits du panneau « Soins » autres que les traitements des points blancs
 * (#1102, ADR 0212) : conditionneur (`sim/water-conditioner.ts`), charbon actif
 * (`sim/water-carbon.ts`), régulateur de pH (`sim/ph-regulator.ts`) et amorce de bactéries
 * (`sim/bacteria-starter.ts`). Partie de `TREATMENT_GESTURE_TEXTS` (`sim/treatment-gesture-text.ts`),
 * dont l'interface compose les messages (clé `treatmentGesture.<clé>`) ; recueil à part, sans
 * autre dépendance, pour que les modules de l'eau le lisent sans cycle d'import. Le pH s'insère
 * décrit (`ph.value`) : le séparateur décimal suit la langue.
 */
export const CARE_PRODUCT_TEXTS = {
  'warning.carbon':
    'Charbon actif présent : il retire le médicament de l’eau. Le retirer pendant le traitement.',
  'conditioner.invalidDose': 'Dose de conditionneur invalide.',
  'conditioner.noChlorine': `Aucun chlore dans l’eau : le conditionneur n’apporterait rien (${PRODUCTS_PAGE}).`,
  'conditioner.chlorine': `Chlore neutralisé (${PRODUCTS_PAGE}).`,
  'conditioner.ammonia': `Chlore neutralisé, ammoniaque liée pour deux jours : elle reste mesurée, le filtre doit suivre (${PRODUCTS_PAGE}).`,
  'carbon.removed': 'Charbon actif retiré du filtre.',
  'carbon.added': 'Charbon actif dans le filtre : il retire médicaments et couleur des tanins.',
  'ph.value': '{units},{tenths}',
  'ph.set': 'pH : {ph}.',
  'ph.limit': 'Dose refusée : le pH est déjà à sa limite ({ph}).',
  'ph.tooSoon': 'Dose refusée : attendre avant de corriger encore le pH. {warning}',
  'ph.warning':
    'Éviter les variations brusques : au plus 0,3 de pH par jour, elles stressent les animaux.',
  'starter.invalidDose': 'Dose d’amorce invalide.',
  'starter.matureFilter': `Filtre déjà mûr : l’amorce de bactéries n’apporterait rien (${PRODUCTS_PAGE}).`,
  'starter.stillActive': 'Amorce encore active : attendre avant d’en verser de nouveau.',
  'starter.dosed': `Amorce de bactéries versée : le filtre (efficace à {percent} %) mûrit plus vite, sans effet immédiat sur l’eau (${PRODUCTS_PAGE}).`,
} as const;

/** Clé d'un message d'un produit. */
export type CareProductKey = keyof typeof CARE_PRODUCT_TEXTS;

/** Message d'un produit décrit par sa clé et ses valeurs. */
export type CareProductText = DescribedText<CareProductKey>;

/** Message d'un produit : son français (`message`) et sa description (`texts`). */
export interface CareProductMessage {
  readonly message: string;
  readonly texts: CareProductText;
}

/** Message décrit par `key` et `params`. */
export function productText(
  key: CareProductKey,
  params?: Readonly<Record<string, DescribedValue<CareProductKey>>>,
): CareProductText {
  return describedText(key, params);
}

const FRENCH = frenchOf<CareProductKey>(CARE_PRODUCT_TEXTS);

/** Texte français de `text`, celui des messages des produits. */
export function frenchProductText(text: CareProductText): string {
  return composeDescribed(text, FRENCH);
}

/** Message décrit par `key` et `params`, avec son français. */
export function productMessage(
  key: CareProductKey,
  params?: Readonly<Record<string, DescribedValue<CareProductKey>>>,
): CareProductMessage {
  const texts = productText(key, params);
  return { message: frenchProductText(texts), texts };
}
