import type { Locale } from '../../core/i18n/i18n';
import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { scenarioPreview } from '../../sim/scenario-preview';
import { environmentName } from '../control-panel/panel-views';
import { SEASON_KEYS } from '../dashboard-frame/season-text';
import type { Translate } from '../i18n/i18n';
import { speciesNameIn } from '../species-texts/species-texts';
import { SCENARIO_KEYS } from './scenario-texts';

/**
 * Textes de l'aperçu d'un scénario avant lancement (#1213) dans la langue de l'interface :
 * milieu, animaux de départ, nombre de consignes, jour de départ s'il est fixé. Le niveau et la
 * durée sont déjà sur la ligne qui suit le scénario dans le guide (`guide.scenarioMeta`). Module
 * pur, sans Angular.
 */

/** Une ligne de l'aperçu : libellé et valeur. */
export interface ScenarioPreviewLine {
  readonly id: 'environment' | 'animals' | 'steps' | 'start-day';
  readonly label: string;
  readonly value: string;
}

/** Aperçu affiché d'un scénario. */
export interface ScenarioPreviewText {
  /** Nom de l'aperçu lu par les lecteurs d'écran : « Aperçu de « titre » ». */
  readonly label: string;
  readonly lines: readonly ScenarioPreviewLine[];
}

/** Année de référence non bissextile : le jour 0 est le 1er janvier (`sim/pond-season.ts`). */
const REFERENCE_YEAR = 2025;

/** Date du jour `day` de l'année (0 = 1er janvier), sans l'année : « 27 novembre ». */
export function dayOfYearDate(day: number, locale: Locale): string {
  const date = new Date(Date.UTC(REFERENCE_YEAR, 0, 1 + Math.floor(day)));
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(date);
}

/** Options de `scenarioPreviewText`. */
export interface ScenarioPreviewTextOptions {
  /** Scénario importé d'un fichier (#1194) : son titre vient du fichier, non fiable. */
  readonly imported: boolean;
  readonly t: Translate;
  readonly locale: Locale;
}

/**
 * Aperçu de `scenario` (`scenarioPreview`) écrit dans la langue de `t`. Le titre d'un scénario
 * proposé vient du catalogue, celui d'un scénario importé du fichier : c'est le seul texte non
 * fiable de l'aperçu (milieu et espèces sont validés à l'import), et le gabarit l'insère par
 * liaison d'attribut, donc en texte, jamais en HTML.
 */
export function scenarioPreviewText(
  scenario: ClassroomScenario,
  options: ScenarioPreviewTextOptions,
): ScenarioPreviewText {
  const { t, locale } = options;
  const preview = scenarioPreview(scenario);
  const keys = options.imported ? undefined : SCENARIO_KEYS[scenario.id];
  const title = keys ? t(keys.title) : scenario.title;
  const animals = preview.animals.map((animal) =>
    t('scenario.preview.animal', { name: speciesNameIn(t, animal.species), count: animal.count }),
  );
  const lines: ScenarioPreviewLine[] = [
    {
      id: 'environment',
      label: t('scenario.preview.environment'),
      value: environmentName(t, preview.environment),
    },
    {
      id: 'animals',
      label: t('scenario.preview.animals'),
      value: animals.length > 0 ? animals.join(', ') : t('scenario.preview.noAnimals'),
    },
    { id: 'steps', label: t('scenario.preview.steps'), value: String(preview.stepCount) },
  ];
  if (preview.startDay) {
    lines.push({
      id: 'start-day',
      label: t('scenario.preview.startDay'),
      value: t('scenario.preview.startDayValue', {
        date: dayOfYearDate(preview.startDay.dayOfYear, locale),
        season: t(SEASON_KEYS[preview.startDay.season]),
      }),
    });
  }
  return { label: t('scenario.preview.label', { title }), lines };
}
