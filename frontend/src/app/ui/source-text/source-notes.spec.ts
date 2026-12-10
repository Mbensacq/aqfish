import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage } from '../../core/i18n/i18n';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { feedingRowsIn, wikiCareIn } from '../care-texts/care-texts';
import { EN } from '../i18n/catalog-en';
import { FR } from '../i18n/catalog-fr';
import { SOURCES_EN } from '../i18n/catalog-sources-en';
import { SOURCES_FR } from '../i18n/catalog-sources-fr';
import type { Translate } from '../i18n/i18n';
import { detailRowsIn, sheetNotesIn, sheetRowsIn } from '../sheet-texts/sheet-texts';
import { sourceNoteKeys, sourceNotesIn } from './source-notes';

const fr: Translate = (key, params) => formatMessage(FR[key], params);
const en: Translate = (key, params) => formatMessage(EN[key], params);

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

/** Statuts de sourçage affichés par le wiki pour `id`, dans la langue de `t`. */
function statusesIn(t: Translate, id: SpeciesId): string[] {
  const rows = [
    ...sheetRowsIn(t, id),
    ...detailRowsIn(t, id),
    ...sheetNotesIn(t, id),
    ...feedingRowsIn(t, id),
  ].map((row) => row.status);
  const care = JSON.stringify(wikiCareIn(t, id));
  const cared = [...care.matchAll(/"status":"((?:[^"\\]|\\.)*)"/g)].map(
    (match) => JSON.parse(`"${match[1]}"`) as string,
  );
  return [...rows, ...cared];
}

/** Tous les statuts du wiki, sans doublon, dans la langue de `t`. */
function allStatusesIn(t: Translate): string[] {
  return [...new Set(SPECIES_IDS.flatMap((id) => statusesIn(t, id)))];
}

/**
 * Restes admis en anglais : titre officiel du texte réglementaire français et catégories qu'il
 * cite (décision de #1094).
 */
const OFFICIAL_TITLES = [
  'arrêté du 8 octobre 2018 modifié le 5 septembre 2025',
  /« Autres \p{L}+ »/gu,
];

/** Lettres accentuées et mots outils ou fréquents du français, absents de l'anglais attendu. */
const FRENCH_LETTERS = /[éèêàùçôîï]/iu;
const FRENCH_WORDS = new Set(
  (
    'le la les des du de un une et ou en au aux pour par avec selon environ soit plus moins ' +
    'seul couple sujet milieu entier longueur totale secondaire secondaires autres ' +
    'désaccord vers proies algues flocons granulés'
  ).split(' '),
);

/** Mots français restants de `status` (adresses et titres officiels retirés). */
function frenchRest(status: string): string[] {
  let rest = status.replace(/https?:\/\/\S+/g, ' ');
  for (const title of OFFICIAL_TITLES) {
    rest = rest.replace(title, ' ');
  }
  const words = rest.match(/\p{L}+/gu) ?? [];
  return words.filter((word) => FRENCH_LETTERS.test(word) || FRENCH_WORDS.has(word.toLowerCase()));
}

describe('précisions des références de sources (#1094)', () => {
  it('mêmes clés en anglais : catalogIssues vide', () => {
    expect(catalogIssues(SOURCES_FR, SOURCES_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('en anglais, aucun mot français hors titres officiels dans les statuts du wiki', () => {
    const french = allStatusesIn(en)
      .map((status) => [status, frenchRest(status)] as const)
      .filter(([, words]) => words.length > 0);
    expect(french).toEqual([]);
  });

  it('en français, statuts du wiki inchangés : la traduction est l’identité', () => {
    for (const status of allStatusesIn(fr)) {
      expect(sourceNotesIn(fr, status)).toBe(status);
    }
  });

  it('chaque précision du catalogue figure mot pour mot dans une référence française', () => {
    const statuses = allStatusesIn(fr).join('\n');
    const unused = sourceNoteKeys().filter((key) => !statuses.includes(FR[key]));
    expect(unused).toEqual([]);
  });

  it('adresses web intactes, plages, décimales et ponctuation selon la langue', () => {
    const reference =
      'https://www.seriouslyfish.com/species/tanichthys-albonubes (5 à 20 °dGH) ; désaccord : FishBase, 5 à 19,5 °dH';
    expect(sourceNotesIn(en, reference)).toBe(
      'https://www.seriouslyfish.com/species/tanichthys-albonubes (5 to 20 °dGH); disagreement: FishBase, 5 to 19.5 °dH',
    );
    expect(sourceNotesIn(fr, reference)).toBe(reference);
    expect(sourceNotesIn(en, 'https://a.org/b,c ; https://d.org/e')).toBe(
      'https://a.org/b,c; https://d.org/e',
    );
  });

  it('la plus longue précision l’emporte, rien n’est traduit deux fois', () => {
    expect(sourceNotesIn(en, 'un couple ou un petit groupe ; un couple')).toBe(
      'a pair or a small group; a pair',
    );
    expect(sourceNotesIn(en, '')).toBe('');
  });

  it('une précision n’est jamais prise dans un mot plus long (#1106)', () => {
    expect(sourceNotesIn(en, 'environnement calme')).toBe('environnement calme');
    expect(sourceNotesIn(en, 'sélection ; environ 5 cm')).toBe('sélection; about 5 cm');
    expect(sourceNotesIn(en, 'environ, selon')).toBe('about, according to');
    expect(sourceNotesIn(en, '(environ)')).toBe('(about)');
    expect(sourceNotesIn(en, 'environ\u00a05 cm')).toBe('about\u00a05 cm');
    expect(sourceNotesIn(en, 'environ2')).toBe('environ2');
  });

  it('texte réglementaire : titre officiel gardé, le reste traduit', () => {
    const legal = allStatusesIn(en).find((status) => status.includes('arrêté'));
    expect(legal).toContain('arrêté du 8 octobre 2018 modifié le 5 septembre 2025, annex 2');
    expect(legal).toContain('(via the project documentation)');
  });
});
