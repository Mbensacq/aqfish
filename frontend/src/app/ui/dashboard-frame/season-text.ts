import type { DashboardSeason, PondSeason, PondTrend } from '../../sim/pond-season';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Textes de la saison du bassin au tableau de bord dans la langue de l'interface (#858, #1199) :
 * la simulation ne rend que des clés (`dashboardSeason`), le mot et les phrases sont composés
 * ici par le catalogue. Module pur, sans Angular.
 */

/** Clé du nom de chaque saison, en minuscules (« été », « summer »). */
export const SEASON_KEYS: Readonly<Record<PondSeason, MessageKey>> = {
  printemps: 'dashboard.season.printemps',
  ete: 'dashboard.season.ete',
  automne: 'dashboard.season.automne',
  hiver: 'dashboard.season.hiver',
};

/** Clé de la tendance de la température ambiante (« l’eau se réchauffe »). */
export const SEASON_TREND_KEYS: Readonly<Record<PondTrend, MessageKey>> = {
  hausse: 'dashboard.seasonTrend.hausse',
  baisse: 'dashboard.seasonTrend.baisse',
  stable: 'dashboard.seasonTrend.stable',
};

/** Saison affichée : mot, phrase et phrase lue. */
export interface SeasonText {
  /** Mot affiché, capitale initiale : « Été », « Summer ». */
  readonly label: string;
  /** Saison et tendance en toutes lettres : « été, l’eau se réchauffe ». */
  readonly text: string;
  /** Phrase lue et infobulle : « Saison : été, l’eau se réchauffe ». */
  readonly spoken: string;
}

/** Textes de `season` dans la langue de `t`. */
export function seasonTextIn(t: Translate, season: DashboardSeason): SeasonText {
  const word = t(SEASON_KEYS[season.season]);
  const text = t('dashboard.seasonText', {
    season: word,
    trend: t(SEASON_TREND_KEYS[season.trend]),
  });
  return {
    label: word.charAt(0).toUpperCase() + word.slice(1),
    text,
    spoken: t('dashboard.seasonSpoken', { text }),
  };
}
