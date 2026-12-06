import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import {
  CARE_DISCLAIMER,
  GUIDE_PAGE_TITLES,
  GUIDE_PAGES,
  guideEntries,
  guideView,
} from '../../sim/care-guide';
import { PROJECT_DOCUMENTATION } from '../../sim/species-sheet';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { GUIDES_EN } from '../i18n/catalog-guides-en';
import { GUIDES_FR } from '../i18n/catalog-guides-fr';
import { sourceSegments } from '../source-text/source-segments';
import {
  entryKeyPart,
  GUIDE_DISCLAIMER_KEY,
  guideEntryKey,
  guideTexts,
  guideTitleKey,
} from './guide-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/** Textes français du catalogue des guides qui changent en anglais. */
const FRENCH = new Set<string>(
  Object.entries(GUIDES_FR)
    .filter(([key, text]) => text !== GUIDES_EN[key as keyof typeof GUIDES_EN])
    .map(([, text]) => text),
);

describe('guideTexts (#1046)', () => {
  it('identifiant d’entrée en camelCase', () => {
    expect(entryKeyPart('conditionneur-ammoniaque')).toBe('conditionneurAmmoniaque');
    expect(entryKeyPart('maladie-du-neon')).toBe('maladieDuNeon');
    expect(entryKeyPart('khv')).toBe('khv');
  });

  it('titres, avertissement et mention de la documentation : mot pour mot ceux de sim/', () => {
    for (const page of GUIDE_PAGES) {
      expect(FR[guideTitleKey(page)]).toBe(GUIDE_PAGE_TITLES[page]);
    }
    expect(FR[GUIDE_DISCLAIMER_KEY]).toBe(CARE_DISCLAIMER);
    expect(FR['sourceText.projectDocumentation']).toBe(PROJECT_DOCUMENTATION);
  });

  it.each(GUIDE_PAGES)('page « %s » : chaque texte de sim/ a sa clé, au mot près', (page) => {
    for (const entry of guideEntries(page)) {
      const keys = [
        'name',
        'source',
        ...entry.lines.map((line) => {
          const label = Object.entries(GUIDES_FR).find(
            ([key, text]) => key.startsWith('guides.label.') && text === line.label,
          );
          expect(label, `${entry.id} : ${line.label}`).toBeDefined();
          return label![0].slice('guides.label.'.length);
        }),
      ].map((part) => guideEntryKey(page, entry.id, part));
      for (const key of keys) {
        expect(Object.hasOwn(GUIDES_FR, key), key).toBe(true);
      }
    }
    expect(guideTexts(page, fr)).toEqual(guideView(page));
  });

  it('aucune clé de trop : chaque clé d’entrée correspond à une entrée de sim/', () => {
    const used = new Set<string>();
    for (const page of GUIDE_PAGES) {
      for (const entry of guideView(page)) {
        const prefix = `guides.${page}.${entryKeyPart(entry.id)}.`;
        Object.keys(GUIDES_FR)
          .filter((key) => key.startsWith(prefix))
          .forEach((key) => used.add(key));
      }
    }
    const entryKeys = Object.keys(GUIDES_FR).filter((key) =>
      GUIDE_PAGES.some((page) => key.startsWith(`guides.${page}.`)),
    );
    expect(entryKeys.filter((key) => !used.has(key))).toEqual([]);
  });

  it.each(GUIDE_PAGES)('page « %s » en anglais : aucun texte français du catalogue', (page) => {
    const entries = guideTexts(page, en);
    const shown = entries.flatMap((entry) => [
      entry.name,
      entry.status,
      ...entry.lines.flatMap((line) => [line.label, line.text]),
    ]);
    expect(shown.filter((text) => FRENCH.has(text))).toEqual([]);
    expect(shown.filter((text) => /documentation du projet|non vérifié/.test(text))).toEqual([]);
    expect(FRENCH.has(en(guideTitleKey(page)))).toBe(false);
  });

  it.each(GUIDE_PAGES)(
    'page « %s » en anglais : chaque document cité reste un lien vers ce document',
    (page) => {
      for (const entry of guideTexts(page, en)) {
        expect(entry.status.startsWith('Source: '), entry.id).toBe(true);
        const links = sourceSegments(entry.status, entry.documents).filter(
          (segment) => segment.href !== null,
        );
        expect(links.map((link) => link.text)).toEqual(
          entry.documents.map(() => EN['sourceText.projectDocumentation']),
        );
        expect(links.map((link) => link.href)).toEqual(
          entry.documents.map((path) => `https://github.com/Mbensacq/aqfish/blob/main/${path}`),
        );
      }
    },
  );
});
