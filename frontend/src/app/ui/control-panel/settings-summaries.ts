import type { SaveStatus } from '../../core/save-storage/save-storage';
import { formatHour } from '../../sim/daylight';
import { environmentById, type EnvironmentId } from '../../sim/environment';
import { speedLabel } from '../../sim/sim-speed';
import type { CurrentLevel } from '../../sim/water-current';
import { currentLevelKey } from '../equipment-texts/equipment-texts';
import type { SettingsCategoryId } from '../settings-window/settings-categories';
import type { Translate } from '../i18n/i18n';
import { environmentName } from './panel-views';

/**
 * État lu pour résumer chaque catégorie des réglages sur téléphone (#722, tranche 3) : la
 * liste des catégories y montre, sous chaque titre, sa valeur du moment.
 */
export interface SettingsSummaryState {
  readonly environment: EnvironmentId;
  /** Bacs de la pièce (0 ou 1 : un seul bac, la liste n'est pas résumée). */
  readonly tankCount: number;
  /** Animaux du bac affiché, toutes espèces. */
  readonly animals: number;
  /** Température de l'eau, en °C. */
  readonly temperature: number;
  readonly current: CurrentLevel;
  /** Animaux aux points blancs visibles. */
  readonly ichCount: number;
  /** Vrai si un traitement des points blancs est en cours. */
  readonly treating: boolean;
  readonly decorVisible: boolean;
  /** Vrai s'il pleut sur le bassin (#106) ; sans effet là où il ne pleut pas. */
  readonly rain: boolean;
  readonly speed: number;
  readonly hour: number;
  readonly clockRunning: boolean;
  readonly soundOn: boolean;
  /** Volume des sons d'ambiance, de 0 à 1. */
  readonly volume: number;
  readonly reducedMotion: boolean;
  readonly saveStatus: SaveStatus | null;
}

/** Valeur résumée de chaque catégorie, une courte ligne sous son titre. */
export type SettingsSummaries = Readonly<Record<SettingsCategoryId, string>>;

/** « 1 animal », « 3 animaux » ; « Aucun animal » pour zéro. */
function animalCount(count: number, t: Translate): string {
  if (count <= 0) {
    return t('summary.animals.none');
  }
  return count === 1 ? t('summary.animals.one') : t('summary.animals.many', { count });
}

/** Nombre entier lisible, borné à zéro (valeur non finie : zéro). */
function whole(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

function tankSummary(state: SettingsSummaryState, t: Translate): string {
  const name = environmentName(t, state.environment);
  return state.tankCount > 1 ? t('summary.tanks', { name, count: state.tankCount }) : name;
}

function waterSummary(state: SettingsSummaryState, t: Translate): string {
  const temperature = Number.isFinite(state.temperature) ? Math.round(state.temperature) : '?';
  const water = t('summary.water', { temperature });
  return state.current === 'coupe'
    ? water
    : t('summary.water.current', { water, level: t(currentLevelKey(state.current)) });
}

function careSummary(state: SettingsSummaryState, t: Translate): string {
  if (state.treating) {
    return t('summary.care.treating');
  }
  const sick = whole(state.ichCount);
  return sick === 0
    ? t('summary.care.none')
    : t('summary.care.sick', { animals: animalCount(sick, t) });
}

function displaySummary(state: SettingsSummaryState, t: Translate): string {
  if (!environmentById(state.environment).rain) {
    return t('summary.rain.none');
  }
  return state.rain ? t('summary.rain.on') : t('summary.rain.off');
}

function timeSummary(state: SettingsSummaryState, t: Translate): string {
  const time = `${speedLabel(state.speed)}, ${formatHour(state.hour)}`;
  return state.clockRunning ? time : t('summary.time.frozen', { time });
}

function soundSummary(state: SettingsSummaryState, t: Translate): string {
  const volume = Math.min(100, whole(state.volume * 100));
  return state.soundOn ? t('summary.sound.on', { volume }) : t('summary.sound.off');
}

function saveSummary(status: SaveStatus | null, t: Translate): string {
  switch (status) {
    case 'active':
      return t('summary.save.active');
    case 'plein':
      return t('summary.save.full');
    case 'indisponible':
      return t('summary.save.unavailable');
    default:
      return t('summary.save.off');
  }
}

/** Valeurs résumées des dix catégories, pour la liste du téléphone, dans la langue de `t`. */
export function settingsSummaries(state: SettingsSummaryState, t: Translate): SettingsSummaries {
  return {
    bac: tankSummary(state, t),
    population: animalCount(whole(state.animals), t),
    eau: waterSummary(state, t),
    soins: careSummary(state, t),
    decor: state.decorVisible ? t('summary.decor.shown') : t('summary.decor.hidden'),
    temps: timeSummary(state, t),
    affichage: displaySummary(state, t),
    son: soundSummary(state, t),
    accessibilite: state.reducedMotion ? t('summary.motion.reduced') : t('summary.motion.normal'),
    sauvegarde: saveSummary(state.saveStatus, t),
  };
}
