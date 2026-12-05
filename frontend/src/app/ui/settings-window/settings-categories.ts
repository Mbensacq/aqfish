/**
 * Catégories de la fenêtre « Réglages » (#722, `docs/INTERFACE.md` section 2) : la seule
 * déclaration de ce que contient chaque catégorie. La fenêtre, son inventaire et l'index de
 * la recherche (`settings-index.ts`, #723) la lisent toutes ici.
 *
 * Chaque catégorie réutilise des sections existantes du panneau (`ui/control-panel/*-section.ts`,
 * ADR 0161), désignées par leur attribut `data-section`, et liste les réglages qu'elle porte,
 * par leur identifiant (`SettingId`). Leurs textes (titres, explications, mots voisins de la
 * recherche) sont au catalogue (`ui/i18n/catalog-settings-fr.ts`, #1018, ADR 0212) : les clés
 * se déduisent de l'identifiant (`settingKey`, `categoryKey`, `groupKey`).
 */
import type { MessageKey } from '../i18n/catalog-fr';
import type { SettingId } from '../i18n/catalog-settings-fr';

export type { SettingId } from '../i18n/catalog-settings-fr';

/** Section du panneau, par la valeur de son attribut `data-section`. */
export type SettingsSectionKey =
  | 'environnement'
  | 'bacs-meubles'
  | 'bacs'
  | 'population'
  | 'eau'
  | 'soins'
  | 'produits'
  | 'decor'
  | 'simulation'
  | 'journee'
  | 'affichage'
  | 'son'
  | 'accessibilite'
  | 'sauvegarde';

/** Groupe de catégories, dans l'ordre de la liste de gauche (nom : `groupKey`). */
export type SettingsGroup = 'tank' | 'simulation' | 'preferences' | 'data';

/** Identifiant d'une catégorie (stable : il sert de préférence locale, tranche 2). */
export type SettingsCategoryId =
  | 'bac'
  | 'population'
  | 'eau'
  | 'soins'
  | 'decor'
  | 'temps'
  | 'affichage'
  | 'son'
  | 'accessibilite'
  | 'sauvegarde';

/**
 * Un réglage de la fenêtre (#723) : son identifiant (nom à l'écran, phrase d'explication et
 * mots voisins de la recherche au catalogue, `settingKey`) et la section qui le porte (montrée
 * dans les résultats, pour le régler sur place).
 */
export interface SettingDeclaration {
  readonly id: SettingId;
  readonly section: SettingsSectionKey;
}

/** Une catégorie de la fenêtre (titre et explication : `categoryKey`). */
export interface SettingsCategory {
  readonly id: SettingsCategoryId;
  readonly group: SettingsGroup;
  /** Sections affichées, dans cet ordre (une section n'appartient qu'à une catégorie). */
  readonly sections: readonly SettingsSectionKey[];
  /** Réglages portés par la catégorie (inventaire et index de la recherche, #723). */
  readonly controls: readonly SettingDeclaration[];
}

/** Ordre des groupes dans la liste de gauche. */
export const SETTINGS_GROUPS: readonly SettingsGroup[] = [
  'tank',
  'simulation',
  'preferences',
  'data',
];

/** Clé du nom d'un groupe. */
export function groupKey(group: SettingsGroup): MessageKey {
  return `settingsGroup.${group}` as const satisfies MessageKey;
}

/** Clé du titre (`title`) ou de l'explication (`text`) d'une catégorie. */
export function categoryKey(id: SettingsCategoryId, part: 'title' | 'text'): MessageKey {
  return `settingsCategory.${id}.${part}` as const satisfies MessageKey;
}

/**
 * Clé du nom (`name`), de l'explication (`text`) ou des mots voisins (`words`, séparés par des
 * virgules) d'un réglage.
 */
export function settingKey(id: SettingId, part: 'name' | 'text' | 'words'): MessageKey {
  return `setting.${id}.${part}` as const satisfies MessageKey;
}

/** Raccourci de déclaration de réglages d'une même section. */
function settings(section: SettingsSectionKey, ids: readonly SettingId[]): SettingDeclaration[] {
  return ids.map((id) => ({ id, section }));
}

/**
 * Catégories, dans l'ordre de la liste (tableau de `docs/INTERFACE.md`, section 2). Les
 * produits ont leur section, dans « Soins et produits », et « Pluie » est dans « Affichage »
 * (#762) ; le filtre pixel art et « Masquer l'interface » y viendront avec le lot 5 (#725).
 */
export const SETTINGS_CATEGORIES: readonly SettingsCategory[] = [
  {
    id: 'bac',
    group: 'tank',
    sections: ['environnement', 'bacs-meubles', 'bacs'],
    controls: [
      ...settings('environnement', ['environment', 'pondShape', 'pondSeasons', 'showRoom']),
      ...settings('bacs-meubles', ['tanksFurniture']),
      ...settings('bacs', ['tankList', 'rename', 'careMode', 'transfer', 'quarantine']),
    ],
  },
  {
    id: 'population',
    group: 'tank',
    sections: ['population'],
    controls: settings('population', ['speciesCount', 'speciesSheet']),
  },
  {
    id: 'eau',
    group: 'tank',
    sections: ['eau'],
    controls: settings('eau', ['current', 'waterChange', 'heater', 'lighting', 'lamp']),
  },
  {
    id: 'soins',
    group: 'tank',
    sections: ['soins', 'produits'],
    controls: [
      ...settings('soins', ['ichTreatments']),
      ...settings('produits', [
        'bacteria',
        'tap',
        'dechlorinate',
        'binder',
        'carbon',
        'phDown',
        'phUp',
        'catappa',
      ]),
    ],
  },
  {
    id: 'decor',
    group: 'tank',
    sections: ['decor'],
    controls: settings('decor', ['editDecor', 'showDecor', 'pellets']),
  },
  {
    id: 'temps',
    group: 'simulation',
    sections: ['simulation', 'journee'],
    controls: [...settings('simulation', ['speed']), ...settings('journee', ['hour', 'autoHour'])],
  },
  {
    id: 'affichage',
    group: 'preferences',
    sections: ['affichage'],
    controls: settings('affichage', ['rain', 'moon', 'hideInterface', 'lowCapacity', 'language']),
  },
  {
    id: 'son',
    group: 'preferences',
    sections: ['son'],
    controls: settings('son', ['ambientSound', 'volume']),
  },
  {
    id: 'accessibilite',
    group: 'preferences',
    sections: ['accessibilite'],
    controls: settings('accessibilite', ['reduceMotion']),
  },
  {
    id: 'sauvegarde',
    group: 'data',
    sections: ['sauvegarde'],
    controls: settings('sauvegarde', ['share', 'export', 'import', 'reset']),
  },
];

/** Catégorie ouverte à la première ouverture de la fenêtre. */
export const DEFAULT_SETTINGS_CATEGORY: SettingsCategoryId = 'bac';

/**
 * Catégorie d'identifiant `id` (toujours déclarée : le type le garantit).
 * @throws RangeError (identifiant cité) pour une catégorie inconnue.
 */
export function settingsCategory(id: SettingsCategoryId): SettingsCategory {
  const category = SETTINGS_CATEGORIES.find((entry) => entry.id === id);
  if (category === undefined) {
    throw new RangeError(`settingsCategory(${String(id)})`);
  }
  return category;
}

/** Catégories d'un groupe, dans l'ordre de la liste. */
export function categoriesOf(group: SettingsGroup): readonly SettingsCategory[] {
  return SETTINGS_CATEGORIES.filter((category) => category.group === group);
}

/**
 * Catégorie voisine dans la liste (flèches haut et bas) : `delta` = −1 ou +1, en boucle d'un
 * bout à l'autre, groupes enchaînés.
 */
export function neighbourCategory(id: SettingsCategoryId, delta: -1 | 1): SettingsCategoryId {
  const index = SETTINGS_CATEGORIES.findIndex((category) => category.id === id);
  const count = SETTINGS_CATEGORIES.length;
  return SETTINGS_CATEGORIES[(index + delta + count) % count].id;
}
