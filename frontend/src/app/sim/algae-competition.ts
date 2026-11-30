import type { DecorItem } from './decor';
import type { PlantGrowth } from './plant-growth';
import { plantSpeciesOf } from './plant-species';
import { PLANT_UPTAKE_MG_N_PER_M2_DAY, plantMass } from './plant-uptake';

/**
 * Concurrence des plantes et des algues (issue #948, lot 1b de #912, ADR 0197,
 * `docs/ECOSYSTEME.md` § 2 « Plantes », méthode Walstad) : les plantes à absorption forte
 * (rapides et flottantes) disputent l'azote aux algues **au moment où il arrive**, avant qu'il
 * ne s'accumule en nitrates. Au-delà de l'effet déjà simulé des nitrates qu'elles retirent
 * (#821), leur masse freine donc la pousse des algues, toutes choses égales. Fonctions pures,
 * sans allocation.
 *
 * Modèle (**approximation de jeu** pour la forme et la constante ; l'ordre des types vient de
 * Reddy et De Busk 1985) : capacité d'absorption des plantes fortes, en mg d'azote par litre et
 * par jour de jeu, notée C ; pousse des algues multipliée par 1 / (1 + C / C½). Les plantes
 * lentes ne comptent pas. Sans plante forte, facteur exactement 1 (bac nu inchangé).
 */

/**
 * Capacité des plantes fortes qui divise par deux la pousse des algues, en mg d'azote par litre
 * et par jour de jeu (**approximation de jeu**) : un bac de 60 L planté de seize tiges (S5,
 * `docs/ECOSYSTEME.md` § 4) en a environ 0,7, un bac par défaut quelques dixièmes.
 */
export const ALGAE_COMPETITION_HALF_MG_N_PER_L_DAY = 0.5;

/**
 * Capacité d'absorption des plantes rapides et flottantes de `decor`, en mg d'azote par litre et
 * par jour de jeu, dans `liters` litres (surface de l'eau à `surface`) : 0 sans plante forte ou
 * pour un volume non positif.
 */
export function strongPlantCapacity(
  decor: readonly DecorItem[],
  growth: PlantGrowth | undefined,
  surface: number,
  liters: number,
): number {
  if (!(liters > 0)) {
    return 0;
  }
  let perDay = 0;
  for (const item of decor) {
    if (item.kind !== 'plant' || item.form === undefined) {
      continue;
    }
    const { kind } = plantSpeciesOf({ form: item.form, species: item.species });
    if (kind !== 'lente') {
      perDay += plantMass(item, growth, surface) * PLANT_UPTAKE_MG_N_PER_M2_DAY[kind];
    }
  }
  return perDay / liters;
}

/**
 * Facteur de pousse des algues laissé par une capacité `capacity` de plantes fortes
 * (`strongPlantCapacity`), dans ]0, 1] : exactement 1 à capacité nulle (ou non finie), la moitié
 * à `ALGAE_COMPETITION_HALF_MG_N_PER_L_DAY`, décroissant ensuite.
 */
export function algaeCompetitionFactor(capacity: number): number {
  if (!(capacity > 0) || !Number.isFinite(capacity)) {
    return 1;
  }
  return 1 / (1 + capacity / ALGAE_COMPETITION_HALF_MG_N_PER_L_DAY);
}
