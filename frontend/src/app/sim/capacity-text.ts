import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';

/**
 * Textes de la capacité du bac (#1054, ADR 0212) : raison du verdict d'ajout d'un animal
 * (`sim/tank-capacity.ts`), ligne d'occupation et alerte d'un bac trop plein
 * (`sim/tank-capacity-limits.ts`). Chaque texte est décrit par une clé de `CAPACITY_TEXTS` et ses
 * valeurs ; la simulation en compose son français, l'interface le même texte dans sa langue (clé
 * `capacityText.<clé>` de son catalogue). Les noms d'espèces, les noms courts des sources, les
 * références et les nombres à virgule sont insérés tels quels (`raw`, #1028).
 */
export const CAPACITY_TEXTS = {
  raw: '{text}',
  liters: '{value} L',
  'one.masculine': 'un {name}',
  'one.feminine': 'une {name}',
  'rule.extra': '{one} adulte demande {first}, puis {extra} par {name} en plus',
  'rule.size': '{one} adulte de {size} cm demande {need} ({perCm} L par cm)',
  'source.approximation': 'approximation de jeu',
  'source.wikipedia': 'Wikipédia',
  'volume.milieu': '{liters} de milieu',
  'verdict.decor': 'Mode décor : aucune contrainte de capacité',
  'verdict.minimum.bac': '{volume} : {one} demande un bac d’au moins {minimum} ({source})',
  'verdict.minimum.milieu': '{volume} : {one} demande un milieu d’au moins {minimum} ({source})',
  'verdict.over': '{volume} : {rule} ({source}) ; il faudrait {need}',
  'verdict.room': '{volume} : place pour {one} de plus ({percent}) ; {rule} ({source})',
  'percent.capacity': '{value} % de la capacité',
  percent: '{value} %',
  'percent.infinite': '∞ %',
  'water.real': '{liters} d’eau réelle',
  'water.gross': '{liters} d’eau réelle ({gross} bruts, décor déduit)',
  'milieu.bank': '{liters} de milieu (berge comprise)',
  'line.decor': 'Mode décor : capacité non contrôlée ; {volume}',
  line: '{percent} de la capacité : {needs}',
  'needs.water': '{need} demandés pour {water}',
  'needs.milieuOnly': '{need} demandés pour {milieu} ; {water}',
  'needs.both': '{need} demandés pour {water} ; et {milieuNeed} pour {milieu}',
  alert:
    'Bac au-delà de sa capacité ({percent}) : {needs}. Aucun animal n’a été retiré ; ajouts refusés tant que le bac reste trop plein.',
} as const;

/** Clé d'un texte de la capacité. */
export type CapacityTextKey = keyof typeof CAPACITY_TEXTS;

/** Texte de la capacité décrit par sa clé et ses valeurs. */
export type CapacityText = DescribedText<CapacityTextKey>;

/** Valeur insérée dans un texte de la capacité. */
export type CapacityValue = DescribedValue<CapacityTextKey>;

/** Texte décrit par `key` et `params`. */
export function capacityText(
  key: CapacityTextKey,
  params?: Readonly<Record<string, CapacityValue>>,
): CapacityText {
  return describedText(key, params);
}

/** Texte `text` inséré tel quel (nom d'espèce, nombre à virgule, référence). */
export function rawCapacityText(text: string): CapacityText {
  return describedText('raw', { text });
}

/** Compose `text` avec `translate` (clé et valeurs déjà composées). */
export function composeCapacityText(
  text: CapacityText,
  translate: DescribedTranslate<CapacityTextKey>,
): string {
  return composeDescribed(text, translate);
}

const FRENCH = frenchOf(CAPACITY_TEXTS);

/** Texte français de `text`. */
export function frenchCapacityText(text: CapacityText): string {
  return composeCapacityText(text, FRENCH);
}
