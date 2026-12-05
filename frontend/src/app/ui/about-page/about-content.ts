import type { MessageKey } from '../i18n/catalog-fr';
import { PROJECT_DOCUMENTATION_URL } from '../source-text/source-segments';

/**
 * Textes de la page « À propos » (#922, `docs/EDITION-GRAND-PUBLIC.md` § 9) : ce qu'est
 * aqfish et à qui il sert, comment il est fait, d'où viennent ses informations, licence,
 * confidentialité, accessibilité. Données seules, au ton de `docs/INTERFACE.md` (dire ce qui
 * est, sans superlatif). Les mentions légales nominatives viendront de Mathis (hors périmètre).
 * Les textes sont au catalogue (`about.*`, #1018, ADR 0212) : ce fichier en donne l'ordre.
 */

/** Lien d'une section, ouvert dans un nouvel onglet. */
export interface AboutLink {
  readonly label: MessageKey;
  /** Adresse ; `{locale}` y est remplacé par la langue de l'interface (`aboutHref`). */
  readonly href: string;
}

/** Identifiant stable d'une section (attribut `data-about-section`, tests). */
export type AboutSectionId =
  'quoi' | 'fabrication' | 'sources' | 'licence' | 'confidentialite' | 'accessibilite';

/** Une section de la page : titre et paragraphes au catalogue. */
export interface AboutSection {
  readonly id: AboutSectionId;
  readonly title: MessageKey;
  readonly paragraphs: readonly MessageKey[];
  readonly links: readonly AboutLink[];
}

/** Dépôt public du projet. */
export const REPOSITORY_URL = 'https://github.com/Mbensacq/aqfish';

/** Adresse de `link` pour la langue `locale` (`deed.fr`, `deed.en` de Creative Commons). */
export function aboutHref(link: AboutLink, locale: string): string {
  return link.href.replace('{locale}', locale);
}

export const ABOUT_SECTIONS: readonly AboutSection[] = [
  {
    id: 'quoi',
    title: 'about.quoi.title',
    paragraphs: ['about.quoi.p1', 'about.quoi.p2'],
    links: [],
  },
  {
    id: 'fabrication',
    title: 'about.fabrication.title',
    paragraphs: ['about.fabrication.p1', 'about.fabrication.p2'],
    links: [{ label: 'about.link.source', href: REPOSITORY_URL }],
  },
  {
    id: 'sources',
    title: 'about.sources.title',
    paragraphs: ['about.sources.p1'],
    links: [{ label: 'about.link.docs', href: PROJECT_DOCUMENTATION_URL }],
  },
  {
    id: 'licence',
    title: 'about.licence.title',
    paragraphs: ['about.licence.p1', 'about.licence.p2'],
    links: [
      { label: 'about.link.codeLicense', href: `${REPOSITORY_URL}/blob/main/LICENSE` },
      {
        label: 'about.link.textLicense',
        href: 'https://creativecommons.org/licenses/by-sa/4.0/deed.{locale}',
      },
    ],
  },
  {
    id: 'confidentialite',
    title: 'about.confidentialite.title',
    paragraphs: [
      'about.confidentialite.p1',
      'about.confidentialite.p2',
      'about.confidentialite.p3',
    ],
    links: [],
  },
  {
    id: 'accessibilite',
    title: 'about.accessibilite.title',
    paragraphs: ['about.accessibilite.p1', 'about.accessibilite.p2', 'about.accessibilite.p3'],
    links: [],
  },
];
