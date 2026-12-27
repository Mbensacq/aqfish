import { careModeOf, isDecorMode, type CareMode } from './care-mode';
import { isFeederEmpty } from './auto-feeder';
import { mixWarnings } from './compatibility';
import { frenchOf, type DescribedTranslate } from './described-text';
import { dashboardAlerts, type AlertSeverity, type DashboardAlert } from './dashboard-alerts';
import { environmentById, environmentWater, type EnvironmentId } from './environment';
import { healthSummary } from './health-summary';
import { populationCounts } from './population';
import type { RoomTank } from './room-state';
import { waterLiters } from './water';
import { waterSample } from './water-dashboard';
import { waterReadout } from './water-quality';
import { SPECIES } from './species';
import { hungerCounts } from './wellbeing';
import type { World } from './world-types';

/**
 * Liste des bacs de la pièce (épopée #264, lot 3, ADR 0061 et 0075) : pour chaque bac, son
 * nom, son environnement, son litrage, son nombre d'animaux et la **pire gravité** de ses
 * alertes, celles du tableau de bord (`dashboardAlerts`) calculées sur son propre monde.
 * Fonctions pures ; aucune écriture dans la simulation.
 */

/** Une ligne de la liste des bacs. */
export interface TankListEntry {
  readonly id: number;
  readonly name: string;
  readonly environment: EnvironmentId;
  readonly environmentName: string;
  readonly liters: number;
  readonly animals: number;
  /**
   * Faim moyenne des animaux dont la faim compte (`hungerCounts`), en pour cent arrondi ; `null` s'il n'y en a
   * pas (#316 : montre qu'un bac non affiché vit).
   */
  readonly hunger: number | null;
  /**
   * Animaux dont la faim compte (`hungerCounts`, #492, #1411) : ceux que compte `hunger`. 0 avec des animaux
   * (Paludarium : grenouilles, tritons) : la ligne l'indique au lieu de rester muette.
   */
  readonly pelletFed: number;
  /** Mode du bac (#278) : `soins` ou `decor`. */
  readonly mode: CareMode;
  /** Pire gravité d'alerte du bac, `null` sans alerte (toujours en mode décor). */
  readonly worst: AlertSeverity | null;
  /** Bac sélectionné (celui que décrivent tableau de bord, fiches et wiki). */
  readonly selected: boolean;
  /**
   * Bac sélectionnable : à la position historique (ADR 0074). Un bac posé reste figé et
   * n'est pas encore sélectionnable (lot 3b).
   */
  readonly selectable: boolean;
}

/**
 * Alertes du tableau de bord pour le monde `world`, triées par gravité (sans l'alerte de
 * traitement, qui dépend du relevé de l'hôte) ; aucune en mode décor (#278).
 */
export function worldAlerts(world: World): readonly DashboardAlert[] {
  if (isDecorMode(world)) {
    return [];
  }
  const species = world.entities.map((entity) => entity.species);
  return dashboardAlerts({
    sample: waterSample(world.water, world.environment, world.tick),
    phBands: waterReadout(world.water, world.environment, species).phBands,
    health: healthSummary(world.entities),
    mixes: mixWarnings(environmentById(world.environment).species, populationCounts(world)),
    feederEmpty: isFeederEmpty(world.feeder),
  });
}

/** Pire gravité des alertes du tableau de bord pour le monde `world`, `null` s'il n'y en a pas. */
export function worstAlert(world: World): AlertSeverity | null {
  // `dashboardAlerts` trie par gravité : la première est la pire.
  return worldAlerts(world)[0]?.severity ?? null;
}

/**
 * Ligne de la liste pour le bac `tank`. `worst` peut être fourni (valeur gardée en cache par
 * l'hôte pour un bac figé) ; sinon il est calculé.
 */
export function tankListEntry(
  tank: RoomTank,
  selectedTankId: number,
  worst: AlertSeverity | null = worstAlert(tank.world),
): TankListEntry {
  const { world } = tank;
  return {
    id: tank.id,
    name: tank.name,
    environment: world.environment,
    environmentName: environmentById(world.environment).name,
    liters: Math.round(waterLiters(environmentWater(world))),
    animals: world.entities.length,
    hunger: hungerPercent(world),
    pelletFed: pelletFedCount(world),
    mode: careModeOf(world),
    worst,
    selected: tank.id === selectedTankId,
    selectable: tank.placement === null,
  };
}

/**
 * Textes français d'une ligne de la liste (#1110, ADR 0212) : la simulation en compose son
 * français ; l'interface compose les mêmes textes dans sa langue avec la clé
 * `tankListText.<clé>` de son catalogue (fonctions ci-dessous, `translate` en dernier paramètre).
 */
export const TANK_LIST_TEXTS = {
  empty: 'vide',
  'animals.one': '{count} animal',
  'animals.many': '{count} animaux',
  liters: '{liters} L',
  hunger: 'faim {hunger} %',
  noPellets: 'sans granulés',
  'hint.noPellets': 'Aucun animal de ce bac ne mange de granulés : pas de faim à suivre.',
  'hint.partial': 'Faim moyenne des seuls animaux nourris aux granulés ({fed} sur {animals}).',
} as const;

/** Clé d'un texte de la liste des bacs. */
export type TankListTextKey = keyof typeof TANK_LIST_TEXTS;

/** Composition française des textes de la liste (nombres entiers : aucun séparateur décimal). */
const FRENCH: DescribedTranslate<TankListTextKey> = frenchOf(TANK_LIST_TEXTS);

/** Contenu d'un bac en toutes lettres : « vide », « 1 animal », « 3 animaux ». */
export function animalCountText(
  animals: number,
  translate: DescribedTranslate<TankListTextKey> = FRENCH,
): string {
  if (animals === 0) {
    return translate('empty', {});
  }
  return translate(animals === 1 ? 'animals.one' : 'animals.many', { count: animals });
}

/**
 * Faim moyenne en clair (#318) : « faim 40 % », ou `null` sans animal nourri aux granulés
 * (bac vide, grenouilles seules : aucune moyenne, aucune division par zéro).
 */
export function hungerText(
  hunger: number | null,
  translate: DescribedTranslate<TankListTextKey> = FRENCH,
): string | null {
  return hunger === null || !Number.isFinite(hunger) ? null : translate('hunger', { hunger });
}

/**
 * Libellé court d'une ligne (« 3 animaux · 240 L », « 3 animaux · 240 L · faim 40 % ») : la
 * faim, quand elle est connue, montre qu'un bac non affiché vit (#318).
 */
export function tankListDetail(
  entry: Pick<TankListEntry, 'animals' | 'liters'> &
    Partial<Pick<TankListEntry, 'hunger' | 'pelletFed'>>,
  translate: DescribedTranslate<TankListTextKey> = FRENCH,
): string {
  const hunger = hungerText(entry.hunger ?? null, translate);
  return [
    `${animalCountText(entry.animals, translate)} · ${translate('liters', { liters: entry.liters })}`,
    hunger ?? (withoutPellets(entry) ? translate('noPellets', {}) : null),
  ]
    .filter((part) => part !== null)
    .join(' · ');
}

/** Indicateur d'un bac habité dont aucun animal ne mange de granulés (#492, Paludarium). */
export const NO_PELLETS_TEXT = TANK_LIST_TEXTS.noPellets;

/** Vrai si le bac a des animaux et qu'aucun ne mange de granulés (`pelletFed` connu et nul). */
function withoutPellets(entry: Partial<Pick<TankListEntry, 'animals' | 'pelletFed'>>): boolean {
  return entry.pelletFed === 0 && (entry.animals ?? 0) > 0;
}

/**
 * Infobulle d'une ligne (#492) : explique l'absence de faim (aucun animal nourri aux granulés)
 * ou une faim qui ne compte qu'une partie des animaux (bac mixte) ; `null` sinon.
 */
export function tankListHint(
  entry: Pick<TankListEntry, 'animals' | 'hunger' | 'pelletFed'>,
  translate: DescribedTranslate<TankListTextKey> = FRENCH,
): string | null {
  if (withoutPellets(entry)) {
    return translate('hint.noPellets', {});
  }
  if (entry.hunger !== null && entry.pelletFed < entry.animals) {
    return translate('hint.partial', { fed: entry.pelletFed, animals: entry.animals });
  }
  return null;
}

function pelletFedCount(world: World): number {
  return world.entities.filter((entity) => hungerCounts(SPECIES[entity.species])).length;
}

function hungerPercent(world: World): number | null {
  const hunger = healthSummary(world.entities).averageHunger;
  return hunger === null ? null : Math.round(hunger * 100);
}

/** Lignes de la liste, dans l'ordre des bacs (liste vide : aucune ligne). */
export function tankList(
  tanks: readonly RoomTank[],
  selectedTankId: number,
  worstOf: (tank: RoomTank) => AlertSeverity | null = (tank) => worstAlert(tank.world),
): TankListEntry[] {
  return tanks.map((tank) => tankListEntry(tank, selectedTankId, worstOf(tank)));
}
