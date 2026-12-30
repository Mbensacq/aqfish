import type { Locale } from '../../core/i18n/i18n';
import type { PopulationCounts } from '../../sim/population';
import { SPECIES } from '../../sim/species';
import type { CatalogEntry, SpeciesLabels } from '../../sim/species-catalog';
import { INVERTEBRATES } from '../../sim/treatment';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Vue de la catégorie « Population » (#723, `docs/INTERFACE.md` section 2) : filtres, tris
 * et résumé des tuiles d'espèce. Fonctions pures, lues par `population-section.ts` ; la
 * simulation n'est que lue (catalogue, effectifs, taille du corps).
 */

/** Filtre des tuiles : toutes, présentes dans le bac, poissons seuls, invertébrés seuls. */
export type PopulationFilter = 'toutes' | 'bac' | 'poissons' | 'invertebres';

/**
 * Tri des tuiles : ordre du milieu (celui du catalogue, par défaut), nom (A → Z), nombre dans
 * le bac (le plus nombreux d'abord), taille adulte (la plus grande d'abord).
 */
export type PopulationSort = 'milieu' | 'nom' | 'nombre' | 'taille';

/** Filtres proposés, dans l'ordre des boutons, avec la clé de leur intitulé (#1038). */
export const POPULATION_FILTERS: readonly {
  readonly id: PopulationFilter;
  readonly label: MessageKey;
}[] = [
  { id: 'toutes', label: 'populationView.filter.toutes' },
  { id: 'bac', label: 'populationView.filter.bac' },
  { id: 'poissons', label: 'populationView.filter.poissons' },
  { id: 'invertebres', label: 'populationView.filter.invertebres' },
];

/** Tris proposés, dans l'ordre de la liste, avec la clé de leur intitulé (#1038). */
export const POPULATION_SORTS: readonly {
  readonly id: PopulationSort;
  readonly label: MessageKey;
}[] = [
  { id: 'milieu', label: 'populationView.sort.milieu' },
  { id: 'nom', label: 'populationView.sort.nom' },
  { id: 'nombre', label: 'populationView.sort.nombre' },
  { id: 'taille', label: 'populationView.sort.taille' },
];

/**
 * Vrai si l'espèce est un poisson : ni invertébré (`sim/treatment.ts`), ni amphibien
 * (marcheur ou amphibie, comme `treatmentGroup`). Les amphibiens n'apparaissent que sous
 * « Toutes » et « Dans le bac ».
 */
function isFish(entry: CatalogEntry): boolean {
  const def = SPECIES[entry.species];
  return (
    !INVERTEBRATES.has(entry.species) && def.walker === undefined && def.amphibian === undefined
  );
}

/** Vrai si `entry` passe le filtre `filter` avec les effectifs `counts`. */
function passes(entry: CatalogEntry, filter: PopulationFilter, counts: PopulationCounts): boolean {
  switch (filter) {
    case 'bac':
      return counts[entry.species] > 0;
    case 'poissons':
      return isFish(entry);
    case 'invertebres':
      return INVERTEBRATES.has(entry.species);
    default:
      return true;
  }
}

/** Comparaison des noms affichés, en français (accents et casse ignorés pour l'ordre). */
const NAME_ORDER = new Intl.Collator('fr', { sensitivity: 'base' });

/** Comparateur du tri `sort` ; 0 laisse l'ordre du milieu (tri stable). */
function comparator(
  sort: PopulationSort,
  counts: PopulationCounts,
): (a: CatalogEntry, b: CatalogEntry) => number {
  switch (sort) {
    case 'nom':
      return (a, b) => NAME_ORDER.compare(a.name, b.name);
    case 'nombre':
      return (a, b) => counts[b.species] - counts[a.species];
    case 'taille':
      return (a, b) => SPECIES[b.species].bodyLength - SPECIES[a.species].bodyLength;
    default:
      return () => 0;
  }
}

/**
 * Tuiles à afficher : les espèces de `catalog` qui passent `filter`, rangées selon `sort`.
 * Les égalités gardent l'ordre du milieu (`Array.prototype.sort` est stable). Le catalogue
 * n'est pas modifié.
 */
export function populationTiles(
  catalog: readonly CatalogEntry[],
  counts: PopulationCounts,
  filter: PopulationFilter,
  sort: PopulationSort,
): readonly CatalogEntry[] {
  return catalog.filter((entry) => passes(entry, filter, counts)).sort(comparator(sort, counts));
}

/**
 * Part permise de l'échelle d'un curseur d'effectif (#204), de 0 (rien n'est permis) à 1
 * exclu, quand la place restante `max` est sous le maximum `maxCount` de l'espèce ; `null` si
 * toute l'échelle est permise, ou sans échelle (`maxCount` nul ou non fini, `max` non fini).
 */
export function allowedSliderShare(max: number, maxCount: number): number | null {
  if (!Number.isFinite(max) || !Number.isFinite(maxCount) || maxCount <= 0 || max >= maxCount) {
    return null;
  }
  return Math.max(0, max) / maxCount;
}

/**
 * Effectif suivi du nom de l'espèce, accordé selon la langue (#1437) : « 0 néon », « 1 néon »,
 * « 2 néons » ; « 0 neon tetras » en anglais, où zéro prend le pluriel.
 */
export function speciesCountText(
  count: number,
  { singular, plural }: SpeciesLabels,
  locale: Locale,
): string {
  const isSingular = new Intl.PluralRules(locale).select(count) === 'one';
  return `${count} ${isSingular ? singular : plural}`;
}

/** Clés d'un compte : zéro, un, plusieurs. */
type CountKeys = readonly [MessageKey, MessageKey, MessageKey];

const ANIMAL_KEYS: CountKeys = [
  'populationView.animals.none',
  'populationView.animals.one',
  'populationView.animals.many',
];
const SPECIES_KEYS: CountKeys = [
  'populationView.species.none',
  'populationView.species.one',
  'populationView.species.many',
];

/** Compte accordé par le choix de la clé (« 0 animal », « 1 animal », « 3 animaux »). */
function countText(count: number, keys: CountKeys, t: Translate): string {
  return t(keys[Math.min(count, 2)], { count });
}

/**
 * Résumé de la population : « 12 animaux, 3 espèces », au singulier pour 0 ou 1 en français
 * (« 1 animal, 1 espèce », « 0 animal, 0 espèce »), dans la langue de `t` (#1038). Seules
 * comptent les espèces de `catalog` (celles du milieu affiché) ; une espèce compte si elle a
 * au moins un animal.
 */
export function populationSummary(
  catalog: readonly CatalogEntry[],
  counts: PopulationCounts,
  t: Translate,
): string {
  const present = catalog.filter((entry) => counts[entry.species] > 0);
  const animals = present.reduce((sum, entry) => sum + counts[entry.species], 0);
  return t('populationView.summary', {
    animals: countText(animals, ANIMAL_KEYS, t),
    species: countText(present.length, SPECIES_KEYS, t),
  });
}
