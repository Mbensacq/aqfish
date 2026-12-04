/**
 * Internationalisation de l'interface (#1009, ADR 0212) : langues connues, choix de la langue
 * au démarrage, mise en forme d'un message et contrôle d'un catalogue. Module pur, sans
 * Angular : les catalogues de textes vivent dans `ui/i18n/` (ce sont des textes d'interface),
 * le service qui les sert à l'application aussi.
 *
 * Un catalogue associe une clé stable (`path.toggle`) à un texte ; un texte peut contenir des
 * valeurs insérées, écrites `{nom}`. Le catalogue de référence est le français, langue source
 * de l'interface : toute autre langue en partage les clés, et une clé absente y est signalée
 * (`missingKeys`) puis remplacée par le texte de référence à l'affichage.
 */

/** Langues prévues pour l'interface (`docs/EDITION-GRAND-PUBLIC.md` § 3). */
export const LOCALES = ['fr', 'en'] as const;

/** Une langue de l'interface. */
export type Locale = (typeof LOCALES)[number];

/** Langue de référence et langue par défaut : celle dans laquelle l'interface est écrite. */
export const REFERENCE_LOCALE: Locale = 'fr';

/**
 * Langues proposées aujourd'hui : le français et, depuis la partie B (#1010), l'anglais. Une
 * langue prévue mais retirée d'ici serait ignorée au démarrage et dans les réglages.
 */
export const ACTIVE_LOCALES: readonly Locale[] = ['fr', 'en'];

/** Nom de chaque langue dans cette langue même (autonyme) : il ne se traduit pas. */
export const LOCALE_NAMES: Readonly<Record<Locale, string>> = {
  fr: 'Français',
  en: 'English',
};

/** Clé du choix de langue mémorisé, à part de la sauvegarde du bac. */
export const LOCALE_STORAGE_KEY = 'aqfish.langue';

/** Valeurs insérées dans un message : `{nom}` est remplacé par `params.nom`. */
export type MessageParams = Readonly<Record<string, string | number>>;

/** Vrai si `value` désigne une langue connue (proposée ou non). */
export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Vrai si `value` désigne une langue proposée aujourd'hui. */
export function isActiveLocale(value: unknown): value is Locale {
  return isLocale(value) && ACTIVE_LOCALES.includes(value);
}

/** Langue d'une étiquette du navigateur (`fr-CA` → `fr`), `null` si elle n'est pas proposée. */
function activeLocaleOf(tag: string): Locale | null {
  const primary = tag.trim().toLowerCase().split(/[-_]/)[0];
  return isActiveLocale(primary) ? primary : null;
}

/**
 * Langue de l'interface au démarrage : le choix mémorisé s'il est proposé, sinon la première
 * langue proposée parmi les préférences du navigateur (`navigator.languages`, dans l'ordre),
 * sinon la langue de référence. Une valeur mémorisée inconnue ou retirée est ignorée.
 */
export function startupLocale(stored: string | null, browserLanguages: readonly string[]): Locale {
  if (isActiveLocale(stored)) {
    return stored;
  }
  for (const tag of browserLanguages) {
    const locale = activeLocaleOf(tag);
    if (locale !== null) {
      return locale;
    }
  }
  return REFERENCE_LOCALE;
}

/** Valeurs insérées attendues par un message (`{nom}`), sans doublon, dans l'ordre. */
export function messagePlaceholders(message: string): readonly string[] {
  const names = [...message.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
  return [...new Set(names)];
}

/**
 * Message mis en forme : chaque `{nom}` est remplacé par `params.nom` (un nombre est écrit tel
 * quel). @throws RangeError si une valeur attendue manque : c'est une erreur de programmation
 * (l'appelant et le catalogue ne s'accordent pas), elle ne doit pas s'afficher en silence.
 */
export function formatMessage(message: string, params: MessageParams = {}): string {
  return message.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined) {
      throw new RangeError(`Valeur « ${name} » manquante pour le message « ${message} »`);
    }
    return String(value);
  });
}

/** Défaut d'un catalogue par rapport au catalogue de référence. */
export interface CatalogIssues {
  /** Clés de la référence absentes ou vides dans le catalogue. */
  readonly missing: readonly string[];
  /** Clés du catalogue inconnues de la référence. */
  readonly unknown: readonly string[];
  /** Clés dont les valeurs insérées diffèrent de celles de la référence. */
  readonly placeholders: readonly string[];
}

/** Clés de `reference` absentes, ou vides, dans `catalog`. */
export function missingKeys(
  reference: Readonly<Record<string, string>>,
  catalog: Readonly<Partial<Record<string, string>>>,
): readonly string[] {
  return Object.keys(reference).filter((key) => (catalog[key] ?? '').trim() === '');
}

/**
 * Contrôle complet d'un catalogue : clés manquantes, clés inconnues, valeurs insérées qui ne
 * correspondent pas (un `{count}` oublié dans une traduction ferait lever `formatMessage`).
 */
export function catalogIssues(
  reference: Readonly<Record<string, string>>,
  catalog: Readonly<Partial<Record<string, string>>>,
): CatalogIssues {
  const missing = missingKeys(reference, catalog);
  const unknown = Object.keys(catalog).filter((key) => !Object.hasOwn(reference, key));
  const placeholders = Object.keys(reference).filter((key) => {
    const text = catalog[key];
    if (text === undefined || missing.includes(key)) {
      return false;
    }
    const expected = [...messagePlaceholders(reference[key])].sort();
    const actual = [...messagePlaceholders(text)].sort();
    return expected.join(',') !== actual.join(',');
  });
  return { missing, unknown, placeholders };
}
