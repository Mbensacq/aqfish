import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { EnvironmentId } from './environment';
import { DAYS_PER_YEAR, START_DAY_OF_YEAR, pondTemperature } from './pond-season';
import { countOutOf } from './scenario-bounds';
import type { MutableWaterState } from './water';
import type { MutableWorld } from './world-types';

/**
 * Jour de l'année du bac de départ d'un scénario guidé (#1191, ADR 0214) : le bassin commence à
 * une saison choisie. Le calendrier du bassin se lit sur le temps du monde (`dayOfYear`, à partir
 * de `START_DAY_OF_YEAR`) : le bac de départ commence donc au temps où ce calendrier tombe sur le
 * jour voulu, `tick` et `time` posés ensemble (`docs/PIEGES.md`, bassin en hiver). Rien de neuf
 * n'est enregistré : `tick` l'est déjà, un bac exporté puis réimporté garde sa saison. Le jour
 * d'origine du calendrier (`World.seasonStartDay`, jamais enregistré) n'est pas utilisé.
 */

/** Pas écoulés depuis le temps 0 quand le calendrier du bassin tombe au début du jour `day`. */
export function ticksToDayOfYear(day: number): number {
  const days = (((day - START_DAY_OF_YEAR) % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR;
  return Math.round((days * DEFAULT_DAY_LENGTH_SECONDS) / SIM_DT);
}

/**
 * Place `world` au début du jour `day` de l'année, **en le modifiant** : `tick` et `time`, puis
 * température ambiante du bassin de ce jour et eau à cette température. Rien si `day` est absent.
 * À appeler avant de peupler le bac : les animaux ajoutés naissent alors à leur âge habituel
 * (`adultBornAt`), pas plus vieux de plusieurs mois.
 */
export function placeStartDayInPlace(world: MutableWorld, day: number | undefined): void {
  if (day === undefined) {
    return;
  }
  world.tick = ticksToDayOfYear(day);
  world.time = world.tick * SIM_DT;
  const water = world.water as MutableWaterState;
  water.ambient = pondTemperature(world.time);
  water.temperature = water.ambient;
}

/**
 * Raison pour laquelle le jour de départ `day` est invalide, `null` sinon : entier dans
 * [0, `DAYS_PER_YEAR` − 1], et seulement au bassin, seul bac qui suit les saisons.
 */
export function invalidStartDay(
  day: number | undefined,
  environment: EnvironmentId,
): string | null {
  if (day === undefined) {
    return null;
  }
  if (environment !== 'bassin') {
    return `jour de l’année dans un bac sans saisons (${environment})`;
  }
  return countOutOf(day, 0, DAYS_PER_YEAR - 1, 'jour de l’année');
}
