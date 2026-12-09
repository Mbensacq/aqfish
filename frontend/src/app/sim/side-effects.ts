import { composeDescribed, describedText, frenchOf, type DescribedText } from './described-text';
import type { PharmacyProduct } from './pharmacy';
import type { WaterState } from './water';

/**
 * Effets secondaires des produits de la pharmacie (issue #549, ADR 0126) : chaque produit
 * déclare ce qu'il abîme (plantes, invertébrés, filtre biologique), affiché avant le geste,
 * et la simulation l'applique. Pur et déterministe : aucun hasard, aucune horloge.
 *
 * Effets simulés (`docs/SOINS.md` § 12) :
 * - **sel → plantes** : la pousse des plantes à tige ralentit de `SALT_PLANT_SLOWDOWN` par g/L
 *   (moitié moins vite à 5 g/L). La sensibilité des plantes au sel vient de sources amateurs,
 *   non vérifiée ; le chiffre est une **approximation de jeu** ;
 * - **médicament → filtre** : un filtre encore jeune (en maturation) mûrit
 *   `MEDICATION_FILTER_SLOWDOWN` moins vite tant que le médicament est dans l'eau. Le Merck
 *   juge l'effet du formol à dose de traitement minime : ralentissement modéré, **approximation
 *   de jeu** ; un filtre déjà mûr n'est pas touché ;
 * - **sel et médicament → invertébrés** : refusés quand le bac en compte (`sim/treatment.ts`,
 *   prudence, non vérifié).
 *
 * Sans effet déclaré (conditionneur, amorce, charbon, régulateur de pH, catappa), rien ne
 * change ; sans sel ni médicament dans l'eau, les facteurs valent exactement 1.
 *
 * Les textes sont décrits par une clé de `SIDE_EFFECT_TEXTS` (#1093, ADR 0212) : la simulation
 * en compose son français, l'interface le même texte dans sa langue (clé
 * `sideEffectText.<clé>` de son catalogue).
 */

/** Textes français des effets secondaires, par clé. */
export const SIDE_EFFECT_TEXTS = {
  'target.plantes': 'Plantes',
  'target.invertebres': 'Invertébrés',
  'target.filtre': 'Filtre',
  'effect.filterSlower': 'un filtre jeune mûrit 25 % moins vite',
  'effect.plantSlower': 'pousse ralentie de 10 % par g/L',
  'effect.invertebratesRefused': 'toxique, refusé si le bac en compte',
  'source.prudence': 'prudence, non vérifié',
  'source.approximation': 'approximation de jeu',
  line: '{target} : {effect} ({source})',
  join: '{first} ; {second}',
  warning: 'Effets secondaires : {effects}.',
} as const;

/** Clé d'un texte des effets secondaires. */
export type SideEffectTextKey = keyof typeof SIDE_EFFECT_TEXTS;

/** Texte d'un effet secondaire décrit par sa clé et ses valeurs. */
export type SideEffectText = DescribedText<SideEffectTextKey>;

/** Élément du bac que peut abîmer un produit. */
export type SideEffectTarget = 'plantes' | 'invertebres' | 'filtre';

/** Libellé affiché de chaque élément. */
export const SIDE_EFFECT_TARGET_LABELS: Readonly<Record<SideEffectTarget, string>> = {
  plantes: SIDE_EFFECT_TEXTS['target.plantes'],
  invertebres: SIDE_EFFECT_TEXTS['target.invertebres'],
  filtre: SIDE_EFFECT_TEXTS['target.filtre'],
};

/** Clé de l'effet en clair, court (« pousse ralentie »). */
export type SideEffectEffectKey = Extract<SideEffectTextKey, `effect.${string}`>;

/** Clé d'une source. */
export type SideEffectSourceKey = Extract<SideEffectTextKey, `source.${string}`>;

/** Effet secondaire déclaré d'un produit. */
export interface SideEffect {
  readonly target: SideEffectTarget;
  /** Effet en clair, court (« pousse ralentie »). */
  readonly effect: SideEffectEffectKey;
  /** Source consultable ; `null` : approximation de jeu. */
  readonly source: SideEffectSourceKey | null;
}

/** Ralentissement de la pousse des plantes par g/L de sel. Approximation de jeu. */
export const SALT_PLANT_SLOWDOWN = 0.1;
/** Ralentissement de la maturation du filtre avec du médicament dans l'eau. Approximation de jeu. */
export const MEDICATION_FILTER_SLOWDOWN = 0.25;

const INVERTEBRATES_REFUSED: SideEffect = {
  target: 'invertebres',
  effect: 'effect.invertebratesRefused',
  source: 'source.prudence',
};

/** Effets secondaires déclarés, par produit ; un produit absent n'en a pas. */
export const SIDE_EFFECTS: Readonly<Partial<Record<PharmacyProduct, readonly SideEffect[]>>> = {
  medicament: [
    { target: 'filtre', effect: 'effect.filterSlower', source: null },
    INVERTEBRATES_REFUSED,
  ],
  sel: [{ target: 'plantes', effect: 'effect.plantSlower', source: null }, INVERTEBRATES_REFUSED],
};

/** Effets secondaires de `product` (liste vide s'il n'en déclare pas). */
export function sideEffectsOf(product: PharmacyProduct): readonly SideEffect[] {
  return SIDE_EFFECTS[product] ?? [];
}

const FRENCH = frenchOf(SIDE_EFFECT_TEXTS);

/** Un effet décrit : élément, effet et source (« approximation de jeu » sans source). */
export function describedSideEffect(effect: SideEffect): SideEffectText {
  return describedText<SideEffectTextKey>('line', {
    target: describedText(`target.${effect.target}`),
    effect: describedText(effect.effect),
    source: describedText(effect.source ?? 'source.approximation'),
  });
}

/** Avertissement décrit de `product`, ou `null` s'il n'a pas d'effet secondaire. */
export function describedSideEffectWarning(product: PharmacyProduct): SideEffectText | null {
  const effects = sideEffectsOf(product).map(describedSideEffect);
  if (effects.length === 0) {
    return null;
  }
  const joined = effects.reduce((first, second) =>
    describedText<SideEffectTextKey>('join', { first, second }),
  );
  return describedText('warning', { effects: joined });
}

/** Un effet en une ligne : « Filtre : un filtre jeune mûrit 25 % moins vite (approximation de jeu) ». */
export function sideEffectText(effect: SideEffect): string {
  return composeDescribed(describedSideEffect(effect), FRENCH);
}

/** Avertissement d'un produit en une phrase, ou `null` s'il n'a pas d'effet secondaire. */
export function sideEffectWarning(product: PharmacyProduct): string | null {
  const warning = describedSideEffectWarning(product);
  return warning === null ? null : composeDescribed(warning, FRENCH);
}

/** Facteur de pousse des plantes dans `water` (1 sans sel, jamais négatif). */
export function plantGrowthFactor(water: Pick<WaterState, 'salt'>): number {
  const salt = water.salt ?? 0;
  if (!(salt > 0)) {
    return 1;
  }
  return Math.max(0, 1 - SALT_PLANT_SLOWDOWN * salt);
}

/** Facteur de maturation du filtre dans `water` (1 sans médicament). */
export function filterMaturationFactor(water: Pick<WaterState, 'medication'>): number {
  const medication = water.medication ?? 0;
  return medication > 0 ? 1 - MEDICATION_FILTER_SLOWDOWN : 1;
}
