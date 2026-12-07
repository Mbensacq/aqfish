import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';
import type { JournalEntry, JournalKind } from './journal';
import type { PondSeason } from './pond-season';
import { SPECIES, type SpeciesId } from './species';

/**
 * Textes du journal du bac (#1054, ADR 0212) : boutons de filtre et de présentation, journal
 * vide, en-têtes de la vue « Par jour » et texte de chaque entrée. Une entrée est décrite par une
 * clé de `JOURNAL_TEXTS` et ses valeurs (maladie, alerte, traitement, saison, effectif : textes
 * décrits à leur tour) ; la simulation en compose son français, l'interface le même texte dans sa
 * langue (clé `journalText.<clé>` de son catalogue). Un accord est une clé entière. Les noms
 * d'espèces sont insérés tels quels (`raw`, #1028).
 */
export const JOURNAL_TEXTS = {
  raw: '{text}',
  'filter.tout': 'Tout',
  'filter.sante': 'Santé',
  'filter.reproduction': 'Reproduction',
  'filter.entretien': 'Entretien',
  'filter.alertes': 'Alertes',
  'view.liste': 'Liste',
  'view.jours': 'Par jour',
  empty: 'Rien à signaler.',
  'day.heading': 'Jour {day} · {season} · {events}',
  'day.events.one': '1 événement',
  'day.events.many': '{count} événements',
  'season.printemps': 'printemps',
  'season.ete': 'été',
  'season.automne': 'automne',
  'season.hiver': 'hiver',
  'disease.ich': 'points blancs',
  'disease.finRot': 'pourriture des nageoires',
  'disease.velvet': 'velours',
  'disease.fungus': 'champignons',
  'disease.dropsy': 'hydropisie',
  'disease.unknown': 'maladie',
  'alert.chlorine': 'chlore dans l’eau',
  'alert.ammonia': 'ammoniaque',
  'alert.nitrite': 'nitrites',
  'alert.nitrate': 'nitrates',
  'alert.temperature': 'température',
  'alert.ph': 'pH',
  'alert.carbon': 'charbon actif pendant un traitement',
  'alert.hunger': 'faim',
  'alert.feeder': 'distributeur vide',
  'alert.mix': 'mélange déconseillé',
  'alert.algae': 'algues',
  'alert.unknown': 'alerte',
  'treatment.chaleur': 'chaleur',
  'treatment.sel': 'sel',
  'treatment.medicament': 'médicament (formol et vert de malachite)',
  'treatment.unknown': 'soin',
  'species.unknown': 'espèce inconnue',
  'animals.one': '{count} animal',
  'animals.many': '{count} animaux',
  'entry.seance': 'Séance d’entretien terminée',
  'entry.eauNeuve': 'Eau neuve versée',
  'entry.changementEau': 'Changement d’eau',
  'entry.vieillesse': 'Mort de vieillesse : {species} ({animals})',
  'entry.mue': 'Mue : {species} ({animals})',
  'entry.nid': 'Nid de bulles construit : {species}',
  'entry.anniversaire.one': 'Anniversaire : {species}, {years} an ({animals})',
  'entry.anniversaire.many': 'Anniversaire : {species}, {years} ans ({animals})',
  'entry.maladie': 'Maladie déclarée : {disease} ({animals})',
  'entry.guerison': 'Guérison : {disease} ({animals})',
  'entry.traitement': 'Traitement : {treatment}',
  'entry.ponte.one': 'Ponte : {count} œuf ({species})',
  'entry.ponte.many': 'Ponte : {count} œufs ({species})',
  'entry.eclosion.one': 'Éclosion : {count} alevin ({species})',
  'entry.eclosion.many': 'Éclosion : {count} alevins ({species})',
  'entry.naissance.one': 'Naissance : {count} alevin ({species})',
  'entry.naissance.many': 'Naissance : {count} alevins ({species})',
  'entry.taille.one': 'Taille des plantes ({count} coupe)',
  'entry.taille.many': 'Taille des plantes ({count} coupes)',
  'entry.alerte.critique': 'Alerte critique : {alert}',
  'entry.alerte.attention': 'Alerte attention : {alert}',
} as const;

/** Clé d'un texte du journal. */
export type JournalTextKey = keyof typeof JOURNAL_TEXTS;

/** Texte du journal décrit par sa clé et ses valeurs. */
export type JournalText = DescribedText<JournalTextKey>;

type Value = DescribedValue<JournalTextKey>;

const text = (key: JournalTextKey, params?: Readonly<Record<string, Value>>): JournalText =>
  describedText(key, params);

/** Clé « .one » jusqu'à 1, « .many » au-delà (accord), l'effectif en valeur. */
function counted(
  base: 'animals' | 'entry.ponte' | 'entry.eclosion' | 'entry.naissance' | 'entry.taille',
  count: number,
  params: Readonly<Record<string, Value>> = {},
): JournalText {
  return text(count > 1 ? `${base}.many` : `${base}.one`, { ...params, count });
}

/** Clé de `detail` parmi les clés `<prefix>.<detail>`, sinon `<prefix>.unknown`. */
function labelOf(prefix: 'disease' | 'alert' | 'treatment', detail: string | undefined): Value {
  const key = `${prefix}.${detail ?? ''}`;
  return Object.hasOwn(JOURNAL_TEXTS, key)
    ? text(key as JournalTextKey)
    : text(`${prefix}.unknown`);
}

/** Nom (français) de l'espèce `detail`, ou « espèce inconnue » décrite. */
function speciesOf(detail: string | undefined): Value {
  const species = SPECIES[detail as SpeciesId];
  return species === undefined ? text('species.unknown') : text('raw', { text: species.name });
}

/** Texte `value` inséré tel quel (lignes de journal construites à la main, tests). */
export function rawJournalText(value: string): JournalText {
  return text('raw', { text: value });
}

/** Sortes sans précision ni effectif. */
const FIXED_KINDS = new Set<JournalKind>(['seance', 'eauNeuve', 'changementEau']);

/** Sortes « espèce (effectif) » et anniversaire (#857, #859, #877, #907). */
function describedSpeciesEntry(entry: JournalEntry): JournalText | null {
  const species = speciesOf(entry.detail);
  const animals = counted('animals', entry.count ?? 1);
  switch (entry.kind) {
    case 'vieillesse':
    case 'mue':
      return text(`entry.${entry.kind}`, { species, animals });
    case 'nid':
      return text('entry.nid', { species });
    case 'anniversaire': {
      const years = entry.years ?? 1;
      const key = years > 1 ? 'entry.anniversaire.many' : 'entry.anniversaire.one';
      return text(key, { species, years, animals });
    }
    default:
      return null;
  }
}

/** Texte décrit d'une entrée du journal (#1054). */
export function describedJournalEntry(entry: JournalEntry): JournalText {
  if (FIXED_KINDS.has(entry.kind)) {
    return text(`entry.${entry.kind as 'seance' | 'eauNeuve' | 'changementEau'}`);
  }
  const count = entry.count ?? 1;
  const animals = counted('animals', count);
  switch (entry.kind) {
    case 'maladie':
    case 'guerison':
      return text(`entry.${entry.kind}`, { disease: labelOf('disease', entry.detail), animals });
    case 'traitement':
      return text('entry.traitement', { treatment: labelOf('treatment', entry.detail) });
    case 'ponte':
    case 'eclosion':
    case 'naissance':
      return counted(`entry.${entry.kind}`, count, { species: speciesOf(entry.detail) });
    case 'taille':
      return counted('entry.taille', count);
    case 'alerte':
      return text(
        entry.severity === 'critique' ? 'entry.alerte.critique' : 'entry.alerte.attention',
        { alert: labelOf('alert', entry.detail) },
      );
    default:
      return describedSpeciesEntry(entry)!;
  }
}

/** En-tête décrit d'un jour de la vue « Par jour » (#894, #1054). */
export function describedJournalDayHeading(
  day: number,
  season: PondSeason,
  count: number,
): JournalText {
  const events = count === 1 ? text('day.events.one') : text('day.events.many', { count });
  return text('day.heading', { day, season: text(`season.${season}`), events });
}

/** Compose `value` avec `translate` (clé et valeurs déjà composées). */
export function composeJournalText(
  value: JournalText,
  translate: DescribedTranslate<JournalTextKey>,
): string {
  return composeDescribed(value, translate);
}

const FRENCH = frenchOf(JOURNAL_TEXTS);

/** Texte français de `value`. */
export function frenchJournalText(value: JournalText): string {
  return composeJournalText(value, FRENCH);
}
