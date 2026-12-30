import { capacityText, frenchCapacityText, type CapacityText } from './capacity-text';
import { careModeOf } from './care-mode';
import { loadPercent } from './load-percent';
import type { PopulationCounts } from './population';
import type { SpeciesId } from './species';
import { frenchNumber } from './species-sheet';
import {
  canAdd,
  capacityStatus,
  populationOf,
  type CapacityStatus,
  type CapacityTank,
} from './tank-capacity';
import { waterVolumeBreakdown } from './tank-water-volume';
import type { PopulationEntry, World } from './world-types';

/**
 * Capacité du bac branchée sur l'interface (issue #809, tranche 2 de #729, ADR 0172) :
 * effectifs maximaux que la capacité permet en mode soins, raison du refus pour chaque espèce
 * bloquée, et textes de l'occupation. Fonctions pures, sans hasard ni horloge ; le calcul du
 * volume réel construit les voxels du décor, il n'est appelé qu'à la demande (réglage d'un
 * effectif, relevé des effectifs, import), jamais dans la boucle d'affichage.
 */

/** Capacité lue sur un bac : volumes, état et mode. */
export interface TankCapacityReadout {
  /** Litres bruts de la boîte d'eau (ceux de la liste des bacs). */
  readonly grossLiters: number;
  /** Volume d'eau réel, décor déduit (`sim/tank-water-volume.ts`). */
  readonly liters: number;
  readonly status: CapacityStatus;
  /** Vrai en mode décor : la capacité n'y est pas contrôlée. */
  readonly decor: boolean;
}

/** Effectifs permis par la capacité, et pourquoi le suivant est refusé. */
export interface CapacityLimits {
  /** Effectif maximal de chaque espèce, jamais sous l'effectif actuel ni au-dessus de la borne. */
  readonly limits: PopulationCounts;
  /** Raison chiffrée et sourcée du refus, pour les espèces que la capacité bloque. */
  readonly reasons: Readonly<Partial<Record<SpeciesId, string>>>;
  /** Mêmes raisons, décrites (#1054) : l'interface les compose dans sa langue. */
  readonly reasonTexts: Readonly<Partial<Record<SpeciesId, CapacityText>>>;
}

/** Capacité du bac `world` : volume brut et réel, besoin et occupation, mode. */
export function tankCapacity(world: World): TankCapacityReadout {
  const volume = waterVolumeBreakdown(world);
  return {
    grossLiters: volume.grossLiters,
    liters: volume.liters,
    status: capacityStatus({
      liters: volume.liters,
      milieuLiters: volume.grossLiters,
      population: populationOf(world),
    }),
    decor: careModeOf(world) === 'decor',
  };
}

/** `population` avec `count` animaux de `species` (entrée ajoutée si absente). */
function withCount(
  population: readonly PopulationEntry[],
  species: SpeciesId,
  count: number,
): PopulationEntry[] {
  const others = population.filter((entry) => entry.species !== species);
  return [...others, { species, count }];
}

/** Effectif actuel de `species` dans `population`. */
function countIn(population: readonly PopulationEntry[], species: SpeciesId): number {
  return population.find((entry) => entry.species === species)?.count ?? 0;
}

/**
 * Effectifs maximaux de `species` dans `tank` sous sa capacité (au plafond), chacun ramené
 * dans [effectif actuel, `bounds`] : la capacité ne retire jamais un animal déjà là (bac trop
 * plein d'une ancienne sauvegarde), et la borne (plafonds techniques, ceux de la pièce) reste à
 * part. En mode décor, aucune contrainte : les bornes sont rendues telles quelles. Les espèces
 * absentes de `species` gardent leur borne.
 */
export function capacityLimits(
  tank: CapacityTank,
  species: readonly SpeciesId[],
  bounds: PopulationCounts,
): CapacityLimits {
  const limits: Record<SpeciesId, number> = { ...bounds };
  const reasons: Partial<Record<SpeciesId, string>> = {};
  const reasonTexts: Partial<Record<SpeciesId, CapacityText>> = {};
  if (tank.mode === 'decor') {
    return { limits, reasons, reasonTexts };
  }
  for (const id of species) {
    const current = countIn(tank.population, id);
    let count = current;
    while (count < bounds[id]) {
      const verdict = canAdd({ ...tank, population: withCount(tank.population, id, count) }, id);
      if (!verdict.ok) {
        reasons[id] = verdict.reason;
        reasonTexts[id] = verdict.texts;
        break;
      }
      count += 1;
    }
    limits[id] = Math.max(current, Math.min(count, bounds[id]));
  }
  return { limits, reasons, reasonTexts };
}

/** Litres au dixième, écrits à la française. */
function litersText(liters: number): CapacityText {
  return capacityText('liters', { value: frenchNumber(Math.round(liters * 10) / 10) });
}

/**
 * Occupation en pourcentage entier ; « ∞ % » pour un besoin dans un bac sans eau. Au-delà de la
 * capacité (`over`, occupation > 1), jamais moins de 101 % : 100,04 % arrondi au plus proche
 * afficherait « 100 % » pour un bac compté trop plein (#1320, règle partagée `loadPercent`, #1341).
 */
function percentText(occupation: number): CapacityText {
  if (!Number.isFinite(occupation)) {
    return capacityText('percent.infinite');
  }
  return capacityText('percent', { value: loadPercent(occupation) });
}

/**
 * Ligne de capacité du bilan et de la section « Population » (format « cartel ») :
 * « 63 % de la capacité : 179,3 L demandés pour 283,8 L d’eau réelle (288 L bruts, décor
 * déduit) ». Besoins lus dans les fiches (sources ou approximation de jeu, `species-ecology`).
 */
export function capacityLine(readout: TankCapacityReadout): string {
  return frenchCapacityText(describedCapacityLine(readout));
}

/** Ligne de capacité (`capacityLine`), décrite (#1054). */
export function describedCapacityLine(readout: TankCapacityReadout): CapacityText {
  const volume = capacityText('water.gross', {
    liters: litersText(readout.liters),
    gross: litersText(readout.grossLiters),
  });
  if (readout.decor) {
    return capacityText('line.decor', { volume });
  }
  return capacityText('line', {
    percent: percentText(readout.status.occupation),
    needs: needsText(readout, volume),
  });
}

/**
 * Besoins du bac face à ses volumes, `water` décrivant l'eau réelle : « 179,3 L demandés pour
 * 283,8 L d’eau réelle », suivi de la part des amphibiens semi-terrestres comptés sur le milieu
 * (ADR 0177) : « ; et 37,8 L pour 105 L de milieu (berge comprise) ». Quand rien n'est compté
 * sur l'eau mais que le milieu porte un besoin (paludarium par défaut, #846), la part de l'eau,
 * nulle, n'est pas écrite : « 37,8 L demandés pour 105 L de milieu (berge comprise) ;
 * 45,7 L d’eau réelle ».
 */
function needsText(readout: TankCapacityReadout, water: CapacityText): CapacityText {
  const { needLiters, milieuNeedLiters } = readout.status;
  const milieu = capacityText('milieu.bank', { liters: litersText(readout.grossLiters) });
  if (milieuNeedLiters <= 0) {
    return capacityText('needs.water', { need: litersText(needLiters), water });
  }
  if (needLiters <= 0) {
    return capacityText('needs.milieuOnly', { need: litersText(milieuNeedLiters), milieu, water });
  }
  return capacityText('needs.both', {
    need: litersText(needLiters),
    water,
    milieuNeed: litersText(milieuNeedLiters),
    milieu,
  });
}

/**
 * Alerte d'un bac au-delà de sa capacité (sauvegarde chargée, bac par défaut), ou `null` s'il
 * est dans sa capacité ou en mode décor. Rien n'est retiré : l'alerte le dit.
 */
export function capacityAlert(readout: TankCapacityReadout): string | null {
  const alert = describedCapacityAlert(readout);
  return alert === null ? null : frenchCapacityText(alert);
}

/** Alerte d'un bac trop plein (`capacityAlert`), décrite (#1054). */
export function describedCapacityAlert(readout: TankCapacityReadout): CapacityText | null {
  if (readout.decor || !readout.status.over) {
    return null;
  }
  const water = capacityText('water.real', { liters: litersText(readout.liters) });
  return capacityText('alert', {
    percent: percentText(readout.status.occupation),
    needs: needsText(readout, water),
  });
}
