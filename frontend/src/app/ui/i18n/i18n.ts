import { DOCUMENT, effect, Injectable, InjectionToken, inject, signal } from '@angular/core';

import {
  formatMessage,
  isActiveLocale,
  LOCALE_STORAGE_KEY,
  REFERENCE_LOCALE,
  startupLocale,
  type Locale,
  type MessageParams,
} from '../../core/i18n/i18n';
import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import { EN } from './catalog-en';
import { FR, type Catalog, type MessageKey } from './catalog-fr';

/** Traduction d'une clé du catalogue (`I18n.t`), valeurs insérées comprises. */
export type Translate = (key: MessageKey, params?: MessageParams) => string;

/**
 * Catalogue de chaque langue. Une langue sans catalogue complet affiche le texte de référence
 * pour chaque clé qui lui manque (`missingKeys` le signale dans les tests).
 */
export const CATALOGS: Readonly<Record<Locale, Partial<Catalog>>> = {
  fr: FR,
  en: EN,
};

/** `localStorage` de la fenêtre, `null` s'il est inaccessible (l'accès lui-même peut lever). */
function windowStorage(): Storage | null {
  try {
    return inject(DOCUMENT).defaultView?.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Magasin du choix de langue (remplaçable dans les tests), repli en mémoire. */
export const LOCALE_STORE = new InjectionToken<KeyValueStore>('LOCALE_STORE', {
  providedIn: 'root',
  factory: () => createFallbackStore(windowStorage()),
});

/** Langues préférées du navigateur, dans l'ordre (remplaçable dans les tests). */
export const BROWSER_LANGUAGES = new InjectionToken<readonly string[]>('BROWSER_LANGUAGES', {
  providedIn: 'root',
  factory: () => {
    const nav = inject(DOCUMENT).defaultView?.navigator;
    return nav?.languages?.length ? nav.languages : [nav?.language ?? ''];
  },
});

/**
 * Service de traduction de l'interface (#1009, ADR 0212) : langue courante en signal, choisie
 * au démarrage (choix mémorisé, sinon navigateur, sinon français), réglable dans « Réglages »
 * et mémorisée à part de la sauvegarde du bac. `t` lit la langue courante : un gabarit qui
 * l'appelle se met à jour quand elle change. L'attribut `lang` du document suit la langue.
 */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly store = inject(LOCALE_STORE);
  private readonly document = inject(DOCUMENT);

  /** Langue de l'interface. */
  readonly locale = signal<Locale>(
    startupLocale(this.store.read(LOCALE_STORAGE_KEY), inject(BROWSER_LANGUAGES)),
  );

  constructor() {
    effect(() => {
      this.document.documentElement.lang = this.locale();
    });
  }

  /**
   * Texte de `key` dans la langue courante, valeurs insérées comprises ; texte de référence si
   * la langue n'a pas cette clé. @throws RangeError si une valeur attendue manque.
   */
  readonly t = (key: MessageKey, params?: MessageParams): string => {
    const text = CATALOGS[this.locale()][key] ?? CATALOGS[REFERENCE_LOCALE][key] ?? key;
    return formatMessage(text, params);
  };

  /** Change de langue et mémorise le choix ; une langue non proposée est ignorée. */
  setLocale(locale: Locale): void {
    if (!isActiveLocale(locale)) {
      return;
    }
    this.locale.set(locale);
    this.store.write(LOCALE_STORAGE_KEY, locale);
  }
}
