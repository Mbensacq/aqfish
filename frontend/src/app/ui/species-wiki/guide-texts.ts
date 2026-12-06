import { guideView, type GuidePage, type GuideView } from '../../sim/care-guide';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Guides de soins du wiki dans la langue de l'interface (#1046, ADR 0212). `sim/care-guide.ts`
 * garde ses textes français (sauvegardes, tests, messages de soin) ; l'interface associe à
 * chaque entrée, par son identifiant, les clés `guides.<page>.<entrée>.…` du catalogue. Une clé
 * absente laisse le texte de `sim/` : rien ne disparaît de la page. Module sans Angular.
 */

/** Préfixe des intitulés de ligne (`guides.label.usage`). */
const LABEL_PREFIX = 'guides.label.';

/** Vrai si `key` est une clé du catalogue de référence. */
function isMessageKey(key: string): key is MessageKey {
  return Object.hasOwn(FR, key);
}

/**
 * Suffixe de l'intitulé de ligne `label` (texte français de `sim/`), lu dans le catalogue :
 * `usage` pour l'intitulé de `guides.label.usage`. `null` si l'intitulé n'y est pas.
 */
function labelSuffix(label: string): string | null {
  for (const [key, text] of Object.entries(FR)) {
    if (key.startsWith(LABEL_PREFIX) && text === label) {
      return key.slice(LABEL_PREFIX.length);
    }
  }
  return null;
}

/** Identifiant d'entrée de `sim/` (`conditionneur-ammoniaque`) écrit en camelCase. */
export function entryKeyPart(id: string): string {
  return id.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
}

/** Clé du titre de la page `page` (`guides.title.produits`). */
export function guideTitleKey(page: GuidePage): MessageKey {
  return `guides.title.${page}` as const satisfies MessageKey;
}

/** Clé de l'avertissement en tête des pages du wiki. */
export const GUIDE_DISCLAIMER_KEY = 'guides.disclaimer' satisfies MessageKey;

/** Clés d'une entrée : nom, statut de sourçage, et texte d'une ligne par son intitulé. */
export function guideEntryKey(page: GuidePage, id: string, part: string): string {
  return `guides.${page}.${entryKeyPart(id)}.${part}`;
}

/**
 * Entrées de la page `page` traduites par `t` : nom, intitulés et textes des lignes, statut de
 * sourçage. Les documents cités (cibles des liens) restent ceux de `sim/`, dans le même ordre.
 */
export function guideTexts(page: GuidePage, t: Translate): readonly GuideView[] {
  const text = (key: string, fallback: string): string => (isMessageKey(key) ? t(key) : fallback);
  return guideView(page).map((entry) => ({
    id: entry.id,
    name: text(guideEntryKey(page, entry.id, 'name'), entry.name),
    lines: entry.lines.map((line) => {
      const suffix = labelSuffix(line.label);
      return suffix === null
        ? line
        : {
            label: text(`${LABEL_PREFIX}${suffix}`, line.label),
            text: text(guideEntryKey(page, entry.id, suffix), line.text),
          };
    }),
    status: text(guideEntryKey(page, entry.id, 'source'), entry.status),
    documents: entry.documents,
  }));
}
