import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';

/**
 * Textes de la pharmacie du bac (#1055, ADR 0212) : état, nom, usage et emplacement de chaque
 * produit, conseil qui répond à l'alerte la plus grave (`sim/pharmacy.ts`). Chaque texte est
 * décrit par une clé de `PHARMACY_TEXTS` et ses valeurs ; la simulation en compose son
 * français, l'interface le même texte dans sa langue (clé `pharmacyText.<clé>` de son
 * catalogue). L'action d'une alerte sans produit est insérée telle quelle (`action`) : c'est un
 * texte du tableau de bord, que l'interface compose de son côté.
 */
export const PHARMACY_TEXTS = {
  'status.disponible': 'Disponible',
  'status.enCours': 'En cours',
  'status.termine': 'Terminé',
  'where.water': 'Réglages, Soins et produits',
  'where.care': 'Réglages, Soins et produits (animal malade)',
  'product.conditionneur.label': 'Conditionneur',
  'product.conditionneur.use': 'neutralise le chlore',
  'product.amorce.label': 'Amorce de bactéries',
  'product.amorce.use': 'fait mûrir le filtre',
  'product.medicament.label': 'Médicament',
  'product.medicament.use': 'points blancs, velours et champignons',
  'product.sel.label': 'Sel',
  'product.sel.use': 'points blancs (5 g/L, 24 °C)',
  'product.charbon.label': 'Charbon actif',
  'product.charbon.use': 'retire les produits de l’eau',
  'product.regulateurPh.label': 'Régulateur de pH',
  'product.regulateurPh.use': 'corrige le pH pas à pas',
  'product.catappa.label': 'Feuilles de catappa',
  'product.catappa.use': 'acidifient l’eau doucement',
  'advice.changeWater': 'changer l’eau (Réglages, Eau et matériel)',
  'advice.starter.active': 'Amorce déjà versée : le filtre mûrit, {changeWater} en attendant.',
  'advice.starter.mature':
    'Filtre déjà mûr, l’amorce n’apporterait rien : {changeWater} et nourrir moins.',
  'advice.starter': 'Amorce de bactéries : le filtre mûrit plus vite ; {changeWater} en attendant.',
  'advice.medication.active':
    'Médicament déjà dans l’eau : redoser tous les deux jours jusqu’à la guérison.',
  'advice.salt.active':
    'Sel déjà dans l’eau : le monter à 5 g/L, eau à 24 °C au moins, jusqu’à la guérison.',
  'advice.medication.orSalt':
    'Médicament, une dose tous les deux jours (ou sel à 5 g/L dans une eau à 24 °C).',
  'advice.medication.only':
    'Médicament, une dose tous les deux jours : le sel et la chaleur n’y font rien.',
  'advice.chlorine': 'Conditionneur : il neutralise le chlore aussitôt.',
  'advice.carbon': 'Retirer le charbon actif : il retire le médicament de l’eau.',
  'advice.noProduct': 'Aucun produit pour cette alerte : {action}.',
} as const;

/** Clé d'un texte de la pharmacie. */
export type PharmacyTextKey = keyof typeof PHARMACY_TEXTS;

/** Conseil d'une alerte sans produit : l'action de l'alerte y est insérée (`action`). */
export const NO_PRODUCT_ADVICE = 'advice.noProduct' satisfies PharmacyTextKey;

/** Texte de la pharmacie décrit par sa clé et ses valeurs. */
export type PharmacyText = DescribedText<PharmacyTextKey>;

/** Texte décrit par `key` et `params`. */
export function pharmacyText(
  key: PharmacyTextKey,
  params?: Readonly<Record<string, DescribedValue<PharmacyTextKey>>>,
): PharmacyText {
  return describedText(key, params);
}

/** Compose `text` avec `translate` (clé et valeurs déjà composées). */
export function composePharmacyText(
  text: PharmacyText,
  translate: DescribedTranslate<PharmacyTextKey>,
): string {
  return composeDescribed(text, translate);
}

const FRENCH = frenchOf(PHARMACY_TEXTS);

/** Texte français de `text`. */
export function frenchPharmacyText(text: PharmacyText): string {
  return composePharmacyText(text, FRENCH);
}
