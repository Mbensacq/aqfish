import {
  ageSeconds,
  averageLifespanYears,
  DAYS_PER_YEAR,
  lifespanSeconds,
  type Eldest,
} from './aging';
import { formatMessage } from '../core/i18n/i18n';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import {
  composeDescribed,
  describedText,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';
import { SPECIES, type SpeciesId } from './species';
import { frenchNumber, speciesSheet } from './species-sheet';
import { NO_DOCUMENTS, statusView, type StatusView } from './source-reference';
import type { World } from './world-types';

/**
 * Textes de l'âge et de la durée de vie (issue #857, ADR 0187) pour la fiche d'espèce du
 * panneau « Population » et le wiki : âge des animaux du bac, durée de vie moyenne de
 * l'espèce. Fonctions pures, sans hasard.
 *
 * Chaque texte est décrit par une clé de `AGING_TEXTS` et ses valeurs (#1093, ADR 0212) : la
 * simulation en compose son français, l'interface le même texte dans sa langue (clé
 * `agingText.<clé>` de son catalogue). Les accords sont portés par des clés distinctes
 * (`age.day` / `age.days`) ; la durée de vie moyenne en a trois, car « 1,5 an » est singulier
 * en français et « 1.5 years » pluriel en anglais.
 */

/** Textes français de l'âge, par clé. Les nombres insérés s'écrivent à la française. */
export const AGING_TEXTS = {
  'label.age': 'Âge dans le bac',
  'label.averageLifespan': 'Durée de vie moyenne',
  status: 'Simulation : jours de jeu (ADR 0187)',
  'age.underOneDay': 'moins d’un jour',
  'age.day': '{days} jour',
  'age.days': '{days} jours',
  'age.year': '{years} an',
  'age.years': '{years} ans',
  'age.yearsAndDays': '{years} et {days}',
  'age.range': 'de {youngest} à {oldest}',
  'age.late': '{age} (le plus âgé est en fin de vie)',
  'lifespan.one': '{years} an',
  'lifespan.underTwo': '{years} an',
  'lifespan.many': '{years} ans',
  eldest: 'Doyen du bac : {species}, {age}.',
} as const;

/** Clé d'un texte de l'âge. */
export type AgingTextKey = keyof typeof AGING_TEXTS;

/** Texte de l'âge décrit par sa clé et ses valeurs. */
export type AgingText = DescribedText<AgingTextKey>;

/** Composition française : les nombres à virgule prennent la virgule (« 1,5 an »). */
const FRENCH: DescribedTranslate<AgingTextKey> = (key, params) =>
  formatMessage(
    AGING_TEXTS[key],
    Object.fromEntries(
      Object.entries(params).map(([name, value]) => [
        name,
        typeof value === 'number' ? frenchNumber(value) : value,
      ]),
    ),
  );

/** Texte français de `text`. */
export function frenchAgingText(text: AgingText): string {
  return composeDescribed(text, FRENCH);
}

function aging(
  key: AgingTextKey,
  params?: Readonly<Record<string, DescribedValue<AgingTextKey>>>,
): AgingText {
  return describedText(key, params);
}

/** Âges extrêmes des animaux d'une espèce dans un bac, en secondes simulées. */
export interface AgeSpan {
  readonly youngest: number;
  readonly oldest: number;
}

/** Âges extrêmes par espèce présente dans le bac (absente : aucun animal). */
export type AgeReadout = Readonly<Partial<Record<SpeciesId, AgeSpan>>>;

/** Relevé vide (aucun bac, aucun animal). */
export const NO_AGES: AgeReadout = Object.freeze({});

/** Champs des lignes d'âge, dans l'ordre d'affichage. */
export type AgeRowField = 'age' | 'averageLifespan';

/** Ligne d'âge ou de durée de vie : même forme que les lignes de fiche. */
export interface AgeRow extends StatusView {
  readonly field: AgeRowField;
  readonly label: string;
  readonly value: string;
}

/** Statut de l'âge : il vient de la simulation, compté en jours de jeu. */
export const AGE_STATUS = AGING_TEXTS.status;

/** Âges extrêmes de chaque espèce du bac `world`, au temps du monde. */
export function speciesAges(world: Pick<World, 'seed' | 'time' | 'entities'>): AgeReadout {
  const ages: Partial<Record<SpeciesId, AgeSpan>> = {};
  for (const fish of world.entities) {
    const age = ageSeconds(fish, world.seed, world.time);
    const span = ages[fish.species];
    ages[fish.species] =
      span === undefined
        ? { youngest: age, oldest: age }
        : { youngest: Math.min(span.youngest, age), oldest: Math.max(span.oldest, age) };
  }
  return ages;
}

/** Jours de jeu entiers vécus à l'âge `age` (secondes) ; 0 pour un âge négatif ou non fini. */
export function ageDays(age: number): number {
  return age > 0 && Number.isFinite(age) ? Math.floor(age / DEFAULT_DAY_LENGTH_SECONDS) : 0;
}

/** Âge décrit : « moins d'un jour », « 12 jours », « 1 an », « 2 ans et 3 jours ». */
export function describedAge(age: number): AgingText {
  const days = ageDays(age);
  if (days === 0) {
    return aging('age.underOneDay');
  }
  const years = Math.floor(days / DAYS_PER_YEAR);
  const rest = days % DAYS_PER_YEAR;
  const dayText = aging(rest > 1 ? 'age.days' : 'age.day', { days: rest });
  if (years === 0) {
    return dayText;
  }
  const yearText = aging(years > 1 ? 'age.years' : 'age.year', { years });
  return rest === 0 ? yearText : aging('age.yearsAndDays', { years: yearText, days: dayText });
}

/** Âge en français : « moins d'un jour », « 12 jours », « 1 an », « 2 ans et 3 jours ». */
export function ageText(age: number): string {
  return frenchAgingText(describedAge(age));
}

/** Durée de vie moyenne décrite : un an, moins de deux ans (« 1,5 an »), ou plus. */
export function describedLifespan(species: SpeciesId): AgingText {
  const years = averageLifespanYears(species);
  const key = years === 1 ? 'lifespan.one' : years < 2 ? 'lifespan.underTwo' : 'lifespan.many';
  return aging(key, { years });
}

/** Durée de vie moyenne en français : « 4 ans », « 1,5 an ». */
export function lifespanText(species: SpeciesId): string {
  return frenchAgingText(describedLifespan(species));
}

/**
 * Âge des animaux de `species` dans le bac, décrit : un seul âge, ou du plus jeune au plus
 * âgé ; « en fin de vie » quand le plus âgé a dépassé la durée de vie moyenne.
 */
export function describedAgeSpan(species: SpeciesId, span: AgeSpan): AgingText {
  const range =
    ageDays(span.youngest) === ageDays(span.oldest)
      ? describedAge(span.oldest)
      : aging('age.range', {
          youngest: describedAge(span.youngest),
          oldest: describedAge(span.oldest),
        });
  return span.oldest > lifespanSeconds(species) ? aging('age.late', { age: range }) : range;
}

/**
 * Lignes « Âge dans le bac » (si l'espèce y est) et « Durée de vie moyenne » de `species` :
 * un seul âge, ou du plus jeune au plus âgé ; « en fin de vie » quand le plus âgé a dépassé
 * la durée de vie moyenne (sa vitalité baisse).
 */
export function ageRows(species: SpeciesId, span: AgeSpan | undefined): readonly AgeRow[] {
  const average: AgeRow = {
    field: 'averageLifespan',
    label: AGING_TEXTS['label.averageLifespan'],
    value: lifespanText(species),
    ...statusView(speciesSheet(species).lifespan.status),
  };
  if (span === undefined) {
    return [average];
  }
  return [
    {
      field: 'age',
      label: AGING_TEXTS['label.age'],
      value: frenchAgingText(describedAgeSpan(species, span)),
      status: AGE_STATUS,
      documents: NO_DOCUMENTS,
    },
    average,
  ];
}

/** Ligne du doyen (#877) : « Doyen du bac : Néon, 2 ans et 3 jours. » ; `null` : bac vide. */
export function eldestText(oldest: Eldest | null): string | null {
  if (oldest === null) {
    return null;
  }
  return frenchAgingText(
    aging('eldest', { species: SPECIES[oldest.species].name, age: describedAge(oldest.age) }),
  );
}
