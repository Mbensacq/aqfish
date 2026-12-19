import { isFilterMature, type BacteriaStarterOutcome } from './bacteria-starter';
import { isDecorMode } from './care-mode';
import { isSick } from './diseases';
import { countDropsyVisible } from './scenario-dropsy';
import { filterMaturityPercent } from './filter-maturation';
import { findTank, placeOf, type RoomState, type RoomTank, type TankSizeId } from './room-state';
import type { EnvironmentId } from './environment';
import type { SpeciesId } from './species';
import {
  frenchTankCareRefusal,
  quarantineText,
  QUARANTINE_TEXTS,
  type QuarantineKey,
  type TankCareRefusal,
} from './quarantine-text';
import { TREATMENTS, type AcceptedTreatment, type TreatmentKind } from './treatment';
import { cloneWorld, doseWorldBacteriaStarterInPlace, treatWorldInPlace } from './world';
import { transferWater, type TransferWater } from './scenario-transfer';

/**
 * Bac de quarantaine (issue #547, épopée v1.16, ADR 0127) : un petit bac posé dans la pièce où
 * l'on isole un animal malade pour le soigner sans traiter le bac principal.
 *
 * Aucun état nouveau : un bac de quarantaine est un bac posé ordinaire (`addTank`), avec son
 * eau et ses animaux, comme tous les bacs de la pièce (ADR 0061 : mondes **indépendants**).
 * L'isolement vient de là : un traitement ne touche que l'eau du bac soigné (`treatTank`), et
 * la contagion d'un bac ne compte que ses propres malades (`sim/disease.ts`, `sim/velvet.ts`).
 * L'animal va en quarantaine et en revient à l'épuisette (`transferFish`), sa maladie avec lui.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune graine consommée.
 */

/** Nom par défaut du bac de quarantaine. */
export const QUARANTINE_TANK_NAME: string = QUARANTINE_TEXTS.tankName;

/** Taille du catalogue d'un bac de quarantaine : le petit bac (60 cm). */
export const QUARANTINE_TANK_SIZE: TankSizeId = 'petit';

/**
 * Durée conseillée d'une quarantaine, sourcée (`docs/SOINS.md`, § 1, ligne « Bac de quarantaine
 * / hôpital » ; § 5, koïs) : 30 jours en général, 4 à 6 semaines pour les koïs. Le jeu ne
 * l'impose pas : le temps y est compressé, l'animal revient quand on le décide.
 */
export const QUARANTINE_DURATION_TEXT: string = QUARANTINE_TEXTS.duration;

/**
 * Rappel d'acclimatation au retour (page « L'acclimatation » de l'aide, `sim/beginner-help.ts`) :
 * l'eau de la quarantaine et celle du bac principal diffèrent.
 */
export const QUARANTINE_ACCLIMATION_REMINDER: string = QUARANTINE_TEXTS.acclimation;

/**
 * Environnement d'un bac de quarantaine installé depuis un bac d'environnement `selected` :
 * le même (même milieu, même température de départ), ou `null` au jardin (le bassin : pas de
 * bac de la pièce à poser depuis le jardin dans ce lot).
 */
export function quarantineEnvironment(selected: EnvironmentId): EnvironmentId | null {
  return placeOf(selected) === 'piece' ? selected : null;
}

/**
 * Bacs pouvant servir de quarantaine depuis le bac sélectionné `selectedTankId` : les bacs
 * **posés** de la pièce (non sélectionnables, ADR 0075), soignés depuis la liste des bacs ; dans
 * l'ordre de la pièce.
 */
export function quarantineTanks(room: RoomState, selectedTankId: number): RoomTank[] {
  return room.tanks.filter((tank) => tank.placement !== null && tank.id !== selectedTankId);
}

/**
 * Soin refusé à un bac posé : la pièce inchangée, le message en français (`message`) et décrit
 * pour l'interface (`texts`, #1113).
 */
export interface TankCareRefused {
  readonly ok: false;
  readonly room: RoomState;
  readonly message: string;
  readonly texts: TankCareRefusal;
}

/** Refus décrit par `texts`, avec son français. */
function refused(room: RoomState, texts: TankCareRefusal): TankCareRefused {
  return { ok: false, room, message: frenchTankCareRefusal(texts), texts };
}

/** Refus propre à la quarantaine de clé `key` (nom du bac `name` pour le mode décor). */
function refusedTank(room: RoomState, key: 'unknownTank' | 'unknownTreatment'): TankCareRefused;
function refusedTank(room: RoomState, key: 'decor', name: string): TankCareRefused;
function refusedTank(room: RoomState, key: QuarantineKey, name?: string): TankCareRefused {
  return refused(room, {
    quarantine: quarantineText(key, name === undefined ? undefined : { name }),
  });
}

/** Résultat d'un soin donné à un bac de la pièce. */
export type TankTreatmentResult =
  | { readonly ok: true; readonly room: RoomState; readonly outcome: AcceptedTreatment }
  | TankCareRefused;

/**
 * Un geste du traitement `kind` (`TREATMENTS`, dose d'un pas) dans le bac `tankId` **seul** :
 * le monde de ce bac est copié puis traité (`treatWorldInPlace`, mêmes contrôles et refus qu'au
 * bac affiché) ; tous les autres bacs gardent le même objet. Refus sans changement : bac
 * inconnu, bac en mode décor, traitement inconnu, geste refusé par `applyTreatmentInPlace`.
 * Fonction pure : `room` n'est pas modifiée.
 */
export function treatTank(
  room: RoomState,
  tankId: number,
  kind: TreatmentKind,
): TankTreatmentResult {
  const tank = findTank(room, tankId);
  if (tank === undefined) {
    return refusedTank(room, 'unknownTank');
  }
  if (!Object.hasOwn(TREATMENTS, kind)) {
    return refusedTank(room, 'unknownTreatment');
  }
  if (isDecorMode(tank.world)) {
    return refusedTank(room, 'decor', tank.name);
  }
  const world = cloneWorld(tank.world);
  const outcome = treatWorldInPlace(world, kind, TREATMENTS[kind].step);
  if (!outcome.ok) {
    return refused(room, { gesture: outcome.texts });
  }
  const tanks = room.tanks.map((t) => (t.id === tankId ? { ...t, world } : t));
  return { ok: true, room: { ...room, tanks }, outcome };
}

/** Résultat d'une dose d'amorce de bactéries versée dans un bac de la pièce (#553). */
export type TankStarterResult =
  | { readonly ok: true; readonly room: RoomState; readonly outcome: BacteriaStarterOutcome }
  | TankCareRefused;

/**
 * Une dose d'amorce de bactéries (`doseWorldBacteriaStarterInPlace`, issue #529) dans le bac
 * `tankId` **seul** (#553) : le filtre neuf d'un bac posé (#538), qui n'est pas sélectionnable
 * (ADR 0075), devient amorçable depuis la liste des bacs, comme on y soigne la quarantaine. Le
 * monde de ce bac est copié puis dosé ; les autres bacs gardent le même objet. Refus sans
 * changement : bac inconnu, bac en mode décor, dose refusée (filtre déjà mûr, amorce encore
 * active). Fonction pure : `room` n'est pas modifiée.
 */
export function doseTankStarter(room: RoomState, tankId: number): TankStarterResult {
  const tank = findTank(room, tankId);
  if (tank === undefined) {
    return refusedTank(room, 'unknownTank');
  }
  if (isDecorMode(tank.world)) {
    return refusedTank(room, 'decor', tank.name);
  }
  const world = cloneWorld(tank.world);
  const outcome = doseWorldBacteriaStarterInPlace(world);
  if (!outcome.ok) {
    return refused(room, { gesture: outcome.texts });
  }
  const tanks = room.tanks.map((t) => (t.id === tankId ? { ...t, world } : t));
  return { ok: true, room: { ...room, tanks }, outcome };
}

/**
 * Avancement du filtre d'un bac tant qu'il n'est pas mûr (#553), en pour cent entier
 * (`filterMaturityPercent`) ; `null` une fois mûr : rien à amorcer.
 */
export function immatureFilterPercent(tank: Pick<RoomTank, 'world'>): number | null {
  const { water } = tank.world;
  return isFilterMature(water) ? null : filterMaturityPercent(water);
}

/**
 * Nombre d'animaux malades (au moins une maladie de la table `DISEASES` : points blancs,
 * velours, pourriture des nageoires ou champignons) d'un bac.
 */
export function sickCount(tank: Pick<RoomTank, 'world'>): number {
  return tank.world.entities.filter(isSick).length;
}

/** Un bac de quarantaine possible, vu par la liste des bacs (#547). */
export interface QuarantineEntry {
  readonly id: number;
  readonly name: string;
  /** Espèces présentes, sans doublon, dans l'ordre d'arrivée des animaux. */
  readonly species: readonly SpeciesId[];
  /** Animaux malades du bac (`sickCount`). */
  readonly sick: number;
  /** Filtre pas encore mûr : son efficacité en pour cent (#553) ; `null` s'il est mûr. */
  readonly filter: number | null;
  /** Cure des points blancs en cours dans ce bac (`WaterState.ichCure` présente, #1177). */
  readonly treating: boolean;
  /** Animaux au ventre gonflé de l'hydropisie (`countDropsyVisible`, #1243) ; absent : aucun. */
  readonly dropsy?: number;
  /** Température et pH de l'eau du bac (#1277, acclimatation avant un transfert). */
  readonly water?: TransferWater;
}

/** Ce que la liste des bacs montre de la quarantaine (#547). */
export interface QuarantineView {
  readonly tanks: readonly QuarantineEntry[];
  /** Animaux malades du bac sélectionné : l'installation est proposée dès le premier. */
  readonly sickHere: number;
}

/** Vue vide (avant le démarrage, en capture). */
export const EMPTY_QUARANTINE: QuarantineView = { tanks: [], sickHere: 0 };

/**
 * Vue de la quarantaine depuis le bac `selectedTankId` : bacs posés (`quarantineTanks`) avec
 * leurs espèces et leurs malades, et malades du bac sélectionné (`selected` : son monde à jour,
 * celui que l'hôte avance en place).
 */
export function quarantineView(
  room: RoomState,
  selectedTankId: number,
  selected: Pick<RoomTank, 'world'>,
): QuarantineView {
  return {
    tanks: quarantineTanks(room, selectedTankId).map((tank) => ({
      id: tank.id,
      name: tank.name,
      species: [...new Set(tank.world.entities.map((e) => e.species))],
      sick: sickCount(tank),
      filter: immatureFilterPercent(tank),
      treating: tank.world.water.ichCure !== undefined,
      ...dropsyEntry(tank),
      water: transferWater(tank.world.water),
    })),
    sickHere: sickCount(selected),
  };
}

/** Champ `dropsy` d'un bac de la liste : présent seulement s'il compte un ventre gonflé (#1243). */
function dropsyEntry(tank: Pick<RoomTank, 'world'>): { readonly dropsy?: number } {
  const dropsy = countDropsyVisible(tank.world.entities);
  return dropsy > 0 ? { dropsy } : {};
}

/** Deux eaux égales, ou toutes deux absentes. */
function sameWater(a: TransferWater | undefined, b: TransferWater | undefined): boolean {
  return a === b || (a?.temperature === b?.temperature && a?.ph === b?.ph);
}

/** Deux vues égales (signal de l'hôte : pas de nouvelle valeur à chaque relevé). */
export function sameQuarantine(a: QuarantineView, b: QuarantineView): boolean {
  return (
    a.sickHere === b.sickHere &&
    a.tanks.length === b.tanks.length &&
    a.tanks.every((t, i) => {
      const u = b.tanks[i];
      return (
        t.id === u.id &&
        t.name === u.name &&
        t.sick === u.sick &&
        t.filter === u.filter &&
        t.treating === u.treating &&
        (t.dropsy ?? 0) === (u.dropsy ?? 0) &&
        sameWater(t.water, u.water) &&
        t.species.length === u.species.length &&
        t.species.every((s, j) => s === u.species[j])
      );
    })
  );
}

/**
 * Ce qu'un scénario guidé lit de la quarantaine (#1177, ADR 0214) : espèces présentes dans les
 * bacs de quarantaine, sans doublon, cure des points blancs en cours dans l'un d'eux, et animaux
 * au ventre gonflé de l'hydropisie, tous bacs de quarantaine confondus (#1243 ; absent : aucun),
 * et l'eau de chacun, dans l'ordre de la liste (#1277 ; absente : aucun bac).
 */
export interface QuarantineFacts {
  readonly quarantined: readonly SpeciesId[];
  readonly quarantineTreatment: boolean;
  readonly dropsyVisible?: number;
  readonly waters?: readonly TransferWater[];
}

/** Aucune quarantaine : rien d'isolé, rien de soigné. */
export const NO_QUARANTINE_FACTS: QuarantineFacts = { quarantined: [], quarantineTreatment: false };

/** Faits de la quarantaine tirés de la vue de la liste des bacs `view` (#1177). */
export function quarantineFacts(view: QuarantineView): QuarantineFacts {
  if (view.tanks.length === 0) {
    return NO_QUARANTINE_FACTS;
  }
  return {
    quarantined: [...new Set(view.tanks.flatMap((tank) => tank.species))],
    quarantineTreatment: view.tanks.some((tank) => tank.treating),
    dropsyVisible: view.tanks.reduce((sum, tank) => sum + (tank.dropsy ?? 0), 0),
    waters: view.tanks.flatMap((tank) => (tank.water === undefined ? [] : [tank.water])),
  };
}
