import type { EnvironmentId } from '../../sim/environment';
import { SPECIES, type SpeciesId } from '../../sim/species';
import type { CatalogEntry } from '../../sim/species-catalog';
import { speciesSheet, type SheetRow } from '../../sim/species-sheet';
import {
  matchesWikiSearch,
  searchKey,
  wikiLists,
  type WikiCohabitation,
  type WikiEntry,
  type WikiLists,
} from '../../sim/species-wiki';
import { speciesLabelsIn } from '../catalog-texts/catalog-texts';
import type { Translate } from '../i18n/i18n';
import { sheetRowsIn } from '../sheet-texts/sheet-texts';

/**
 * Noms des espèces et cartel du wiki dans la langue de l'interface (#1069, ADR 0212) : le nom
 * affiché de `sim/species.ts` et la ligne du cartel de `sim/species-wiki.ts` sont recomposés
 * avec les clés `speciesText.*` du catalogue. La simulation garde ses textes français,
 * identiques à ceux composés ici en français (un test le vérifie). Les noms scientifiques
 * restent tels quels. Module sans Angular.
 */

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

/** Nom affiché de l'espèce `id` dans la langue de `t` (« Poisson rouge », « Goldfish »). */
export function speciesNameIn(t: Translate, id: SpeciesId): string {
  return t(`speciesText.name.${id}`);
}

/**
 * Entrées de catalogue dont le nom et les libellés (#1071) sont écrits dans la langue de `t` ;
 * le reste est inchangé.
 */
export function catalogIn(t: Translate, catalog: readonly CatalogEntry[]): readonly CatalogEntry[] {
  return catalog.map((entry) => ({
    ...entry,
    name: speciesNameIn(t, entry.species),
    labels: speciesLabelsIn(t, entry.species),
  }));
}

function entryIn(t: Translate, entry: WikiEntry): WikiEntry {
  return { ...entry, name: speciesNameIn(t, entry.species) };
}

/**
 * Listes du wiki (`wikiLists`) dont les noms sont écrits dans la langue de `t`. La recherche
 * trouve une espèce par ses noms de `sim/` (français, scientifique, singulier et pluriel) ou
 * par son nom traduit : en français, le résultat est celui de `wikiLists`.
 * @throws RangeError si l'environnement est inconnu.
 */
export function wikiListsIn(
  t: Translate,
  environment: EnvironmentId,
  counts: Readonly<Partial<Record<string, number>>>,
  query = '',
): WikiLists {
  const key = searchKey(query);
  const found = (entry: WikiEntry): boolean =>
    matchesWikiSearch(entry.species, query) || searchKey(entry.name).includes(key);
  const lists = wikiLists(environment, counts);
  const keep = (entries: readonly WikiEntry[]): readonly WikiEntry[] =>
    entries.map((entry) => entryIn(t, entry)).filter(found);
  return { present: keep(lists.present), addable: keep(lists.addable) };
}

/** Nom traduit de l'espèce dont le nom de `sim/` est `name` ; un nom inconnu reste tel quel. */
function nameIn(t: Translate, name: string): string {
  const id = SPECIES_IDS.find((candidate) => SPECIES[candidate].name === name);
  return id === undefined ? name : speciesNameIn(t, id);
}

/**
 * Cohabitation du wiki (`wikiCare`) dont les noms d'espèces sont dans la langue de `t`. Les
 * espèces d'autres milieux n'y sont gardées que par leur nom : elles sont retrouvées parmi les
 * espèces du jeu. Les raisons restent celles de `sim/species-care.ts` (#1028).
 */
export function cohabitationIn(t: Translate, care: WikiCohabitation): WikiCohabitation {
  return {
    ...care,
    avoid: care.avoid.map((item) => ({ ...item, name: speciesNameIn(t, item.species) })),
    together: care.together.map((item) => ({ ...item, name: speciesNameIn(t, item.species) })),
    elsewhere: care.elsewhere.map((name) => nameIn(t, name)),
  };
}

/** Valeur de la ligne `field` des lignes `rows`. @throws RangeError si elle manque. */
function rowValue(rows: readonly SheetRow[], field: SheetRow['field']): string {
  const row = rows.find((candidate) => candidate.field === field);
  if (row === undefined) {
    throw new RangeError(`Fiche sans ligne « ${field} »`);
  }
  return row.value;
}

/**
 * Ligne du cartel de la fiche de `id` (`cartelLine`) dans la langue de `t`, avec les valeurs
 * des lignes de la fiche traduites (`sheetRowsIn`). Une espèce dont le groupe minimal est d'un
 * individu « peut vivre seule », comme la valeur de la fiche.
 */
export function cartelLineIn(t: Translate, id: SpeciesId): string {
  const rows = sheetRowsIn(t, id);
  const params = {
    size: rowValue(rows, 'adultSize'),
    temperature: rowValue(rows, 'temperaturePreferred'),
    ph: rowValue(rows, 'phPreferred'),
    liters: rowValue(rows, 'minLiters'),
  };
  return speciesSheet(id).minGroup.value <= 1
    ? t('speciesText.cartel.alone', params)
    : t('speciesText.cartel.group', { ...params, group: rowValue(rows, 'minGroup') });
}
