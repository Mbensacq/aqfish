import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { ENVIRONMENT_IDS } from '../../sim/environment';
import { NO_FISH } from '../../sim/population';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { speciesCatalog } from '../../sim/species-catalog';
import { wikiCare, wikiLists, wikiSheet } from '../../sim/species-wiki';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { SPECIES_EN } from '../i18n/catalog-species-en';
import { SPECIES_FR } from '../i18n/catalog-species-fr';
import type { Translate } from '../i18n/i18n';
import {
  cartelLineIn,
  catalogIn,
  cohabitationIn,
  speciesNameIn,
  wikiListsIn,
} from './species-texts';

const fr: Translate = (key, params) => formatMessage(FR[key], params);
const en: Translate = (key, params) => formatMessage(EN[key], params);

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

/** Textes français du catalogue de la tranche qui changent en anglais, sans valeur insérée. */
const FRENCH_NAMES: readonly string[] = Object.entries(SPECIES_FR)
  .filter(
    ([key, text]) => !text.includes('{') && text !== SPECIES_EN[key as keyof typeof SPECIES_EN],
  )
  .map(([, text]) => text);

/** Traduction française qui note chaque clé lue. */
function recording(): { readonly t: Translate; readonly keys: Set<MessageKey> } {
  const keys = new Set<MessageKey>();
  const t = (key: MessageKey, params?: MessageParams): string => {
    keys.add(key);
    return fr(key, params);
  };
  return { t, keys };
}

/** Une population où chaque espèce de `ids` a un individu. */
function oneOfEach(ids: readonly SpeciesId[]): Record<string, number> {
  return { ...NO_FISH, ...Object.fromEntries(ids.map((id) => [id, 1])) };
}

describe('Noms des espèces et cartel du wiki traduits (#1069)', () => {
  it.each(SPECIES_IDS)('%s : en français, nom et cartel identiques mot pour mot à sim/', (id) => {
    expect(speciesNameIn(fr, id)).toBe(SPECIES[id].name);
    expect(cartelLineIn(fr, id)).toBe(wikiSheet(id).cartel);
  });

  it('chaque clé du catalogue de la tranche est lue par une espèce du jeu', () => {
    const { t, keys } = recording();
    for (const id of SPECIES_IDS) {
      speciesNameIn(t, id);
      cartelLineIn(t, id);
    }
    const unread = Object.keys(SPECIES_FR).filter((key) => !keys.has(key as MessageKey));
    expect(unread).toEqual([]);
  });

  it('mêmes clés en anglais : catalogIssues vide', () => {
    expect(catalogIssues(SPECIES_FR, SPECIES_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
    expect(catalogIssues(FR, EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
  });

  it.each(ENVIRONMENT_IDS)('%s : en français, catalogue et listes du wiki égaux à sim/', (env) => {
    const catalog = speciesCatalog(env);
    expect(catalogIn(fr, catalog)).toEqual(catalog);
    const counts = oneOfEach(catalog.slice(0, 2).map((entry) => entry.species));
    for (const query of ['', 'rouge', 'TETRA', 'carassius', 'poissons rouges', 'zzz', '  ']) {
      expect(wikiListsIn(fr, env, counts, query)).toEqual(wikiLists(env, counts, query));
    }
  });

  it.each(SPECIES_IDS)('%s : en français, cohabitation égale à sim/', (id) => {
    const { cohabitation } = wikiCare(id);
    expect(cohabitationIn(fr, cohabitation)).toEqual(cohabitation);
  });

  it('en anglais : noms, cartel et cohabitation sans texte français du catalogue', () => {
    for (const id of SPECIES_IDS) {
      const { cohabitation } = wikiCare(id);
      const shown = cohabitationIn(en, cohabitation);
      const texts = [
        speciesNameIn(en, id),
        cartelLineIn(en, id),
        ...shown.avoid.map((item) => item.name),
        ...shown.together.map((item) => item.name),
        ...shown.elsewhere,
      ];
      for (const text of texts) {
        expect(FRENCH_NAMES.filter((name) => text === name)).toEqual([]);
      }
      expect(cartelLineIn(en, id)).not.toMatch(/conseillés|Adulte|Eau à|vivre seul|En groupe/);
    }
    for (const env of ENVIRONMENT_IDS) {
      const names = catalogIn(en, speciesCatalog(env)).map((entry) => entry.name);
      expect(names.filter((name) => FRENCH_NAMES.includes(name))).toEqual([]);
    }
  });

  it('en anglais : cartel d’une espèce en groupe et d’une espèce solitaire', () => {
    expect(cartelLineIn(en, 'neon')).toMatch(
      /^Adult: \d+(\.\d+)? cm\. Water at .+ °C, pH .+\. In groups of at least \d+ individuals, .+ L recommended\.$/,
    );
    expect(cartelLineIn(en, 'rouge')).toMatch(/Can live alone, .+ L recommended\.$/);
    expect(cartelLineIn(en, 'triton')).toContain('pH ');
  });

  it('en anglais : la recherche trouve par le nom traduit et par les noms de sim/', () => {
    const byName = wikiListsIn(en, 'eaufroide', NO_FISH, 'goldfish');
    expect(byName.addable.map((entry) => entry.species)).toEqual(['rouge']);
    expect(byName.addable[0]?.name).toBe('Goldfish');
    const byFrench = wikiListsIn(en, 'eaufroide', NO_FISH, 'poisson rouge');
    expect(byFrench.addable.map((entry) => entry.name)).toEqual(['Goldfish']);
    const byScience = wikiListsIn(en, 'tropical', NO_FISH, 'paracheirodon');
    expect(byScience.addable.map((entry) => entry.name)).toEqual(['Neon tetra']);
    expect(wikiListsIn(en, 'tropical', NO_FISH, 'zzz')).toEqual({ present: [], addable: [] });
  });

  it('en anglais : une espèce présente garde son effectif, son nom est traduit', () => {
    const lists = wikiListsIn(en, 'tropical', { ...NO_FISH, neon: 7 });
    expect(lists.present).toEqual([
      { species: 'neon', name: 'Neon tetra', scientificName: 'Paracheirodon innesi', count: 7 },
    ]);
  });

  it('un nom d’espèce inconnu des autres milieux reste tel quel', () => {
    const cohabitation = {
      avoid: [],
      together: [],
      elsewhere: ['Inconnu', 'Poisson rouge'],
      status: 's',
    };
    expect(cohabitationIn(en, cohabitation).elsewhere).toEqual(['Inconnu', 'Goldfish']);
  });
});
