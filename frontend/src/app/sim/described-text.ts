import { formatMessage } from '../core/i18n/i18n';

/**
 * Textes décrits (#1051, #1052, ADR 0212) : une clé d'un recueil de textes de `sim/` et ses
 * valeurs. La simulation en compose son français ; l'interface compose le même texte dans sa
 * langue à partir de son catalogue. Une valeur est un nombre, un texte déjà composé (nom
 * d'espèce, nombre à virgule) ou un autre texte décrit, composé à son tour.
 */
export interface DescribedText<K extends string> {
  readonly key: K;
  readonly params?: Readonly<Record<string, DescribedValue<K>>>;
}

/** Valeur insérée dans un texte décrit. */
export type DescribedValue<K extends string> = string | number | DescribedText<K>;

/** Composition d'une clé et de ses valeurs (déjà composées) dans une langue. */
export type DescribedTranslate<K extends string> = (
  key: K,
  params: Readonly<Record<string, string | number>>,
) => string;

/** Texte décrit par `key` et `params`. */
export function describedText<K extends string>(
  key: K,
  params?: Readonly<Record<string, DescribedValue<K>>>,
): DescribedText<K> {
  return params === undefined ? { key } : { key, params };
}

/** Compose `text` (et ses valeurs décrites) avec `translate`. */
export function composeDescribed<K extends string>(
  text: DescribedText<K>,
  translate: DescribedTranslate<K>,
): string {
  const params: Record<string, string | number> = {};
  for (const [name, value] of Object.entries(text.params ?? {})) {
    params[name] = typeof value === 'object' ? composeDescribed(value, translate) : value;
  }
  return translate(text.key, params);
}

/** Composition française d'un recueil `texts` (clé → modèle). */
export function frenchOf<K extends string>(
  texts: Readonly<Record<K, string>>,
): DescribedTranslate<K> {
  return (key, params) => formatMessage(texts[key], params);
}

/**
 * `translate`, chaque nombre inséré étant écrit par `formatNumber` (séparateur décimal de la
 * langue) ; les textes déjà composés passent tels quels.
 */
export function withNumbers<K extends string>(
  translate: DescribedTranslate<K>,
  formatNumber: (value: number) => string,
): DescribedTranslate<K> {
  return (key, params) => {
    const written: Record<string, string> = {};
    for (const [name, value] of Object.entries(params)) {
      written[name] = typeof value === 'number' ? formatNumber(value) : value;
    }
    return translate(key, written);
  };
}
