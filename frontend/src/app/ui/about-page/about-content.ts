import { PROJECT_DOCUMENTATION_URL } from '../source-text/source-segments';

/**
 * Textes de la page « À propos » (#922, `docs/EDITION-GRAND-PUBLIC.md` § 9) : ce qu'est
 * aqfish et à qui il sert, comment il est fait, d'où viennent ses informations, licence,
 * confidentialité, accessibilité. Données seules, au ton de `docs/INTERFACE.md` (dire ce qui
 * est, sans superlatif). Les mentions légales nominatives viendront de Mathis (hors périmètre).
 */

/** Lien d'une section, ouvert dans un nouvel onglet. */
export interface AboutLink {
  readonly label: string;
  readonly href: string;
}

/** Une section de la page. */
export interface AboutSection {
  /** Identifiant stable (attribut `data-about-section`, tests). */
  readonly id: 'quoi' | 'fabrication' | 'sources' | 'licence' | 'confidentialite' | 'accessibilite';
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly links: readonly AboutLink[];
}

/** Dépôt public du projet. */
export const REPOSITORY_URL = 'https://github.com/Mbensacq/aqfish';

export const ABOUT_SECTIONS: readonly AboutSection[] = [
  {
    id: 'quoi',
    title: 'Ce qu’est aqfish',
    paragraphs: [
      'Un aquarium à observer et à entretenir dans le navigateur : poissons, invertébrés, amphibiens et plantes de cinq milieux (bac tropical, bassin à koïs, paludarium, récif, eau froide), qui vivent, mangent, grandissent et salissent l’eau.',
      'Il sert à découvrir l’aquariophilie sans risquer la vie d’un animal : préparer un futur bac avant d’acheter, en parler en classe ou dans une association, ou simplement regarder.',
    ],
    links: [],
  },
  {
    id: 'fabrication',
    title: 'Comment il est fait',
    paragraphs: [
      'aqfish est construit en continu par une équipe d’agents logiciels qui planifient, codent, testent et relisent chaque changement, sous la direction de Mathis. Le code, les décisions et les tests sont publics.',
      'C’est un jeu : il simplifie. Il ne remplace ni un aquariophile expérimenté, ni un vétérinaire pour un animal réellement malade.',
    ],
    links: [{ label: 'Code source et historique du projet', href: REPOSITORY_URL }],
  },
  {
    id: 'sources',
    title: 'D’où viennent les informations',
    paragraphs: [
      'Chaque valeur biologique (température, pH, taille, volume, nourriture) indique sous elle sa source, avec un lien quand elle est consultable en ligne. Une valeur choisie pour le jeu, faute de source, porte la mention « Approximation de jeu ». Quand deux sources ne sont pas d’accord, la fiche le dit.',
    ],
    links: [{ label: 'Références de la documentation du projet', href: PROJECT_DOCUMENTATION_URL }],
  },
  {
    id: 'licence',
    title: 'Licence',
    paragraphs: [
      'Le code est sous licence GNU AGPL-3.0 (ou toute version ultérieure) : on peut l’utiliser, le modifier et le redistribuer ; une version modifiée mise en ligne doit publier son code sous la même licence.',
      'Les textes (fiches des espèces, documentation, textes de l’interface) sont sous licence CC BY-SA 4.0 : on peut les reprendre en citant aqfish et en les partageant sous la même licence.',
    ],
    links: [
      { label: 'Licence du code (GNU AGPL-3.0)', href: `${REPOSITORY_URL}/blob/main/LICENSE` },
      {
        label: 'Licence des textes (CC BY-SA 4.0)',
        href: 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr',
      },
    ],
  },
  {
    id: 'confidentialite',
    title: 'Confidentialité',
    paragraphs: [
      'aqfish ne collecte aucune donnée : pas de compte, pas de mesure d’audience, pas de publicité.',
      'Le bac est enregistré dans ce navigateur seulement (stockage local). Il n’en sort que si vous l’exportez dans un fichier ou partagez son lien ; le bac voyage alors dans le lien lui-même, sans passer par un serveur du projet.',
      'Les pages sont servies par GitHub Pages, qui, comme tout hébergeur, peut garder une trace technique des visites.',
    ],
    links: [],
  },
  {
    id: 'accessibilite',
    title: 'Accessibilité',
    paragraphs: [
      'aqfish n’a pas fait l’objet d’un audit d’accessibilité : il n’est déclaré conforme à aucun référentiel (RGAA, WCAG).',
      'Ce qui existe : panneaux et fenêtres utilisables au clavier (Tab, Échap, flèches), boutons et fenêtres nommés pour les lecteurs d’écran, contrastes des textes vérifiés par des tests automatiques, réglage « Réduire les mouvements » qui suit aussi la préférence du système, mode faible capacité pour les ordinateurs modestes.',
      'Limites connues : le bac en 3D lui-même ne se lit pas au lecteur d’écran, seuls les panneaux le décrivent ; tourner la caméra librement demande la souris ou le toucher (des vues prédéfinies existent au clavier).',
    ],
    links: [],
  },
];
