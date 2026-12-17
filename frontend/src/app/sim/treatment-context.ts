import { isIchAge } from './disease';
import { isDropsyProgress } from './dropsy';
import type { EnvironmentId } from './environment';
import { showsFinRot } from './fin-rot';
import { isFungusProgress } from './fungus';
import type { SpeciesId } from './species';
import type { TreatmentContext } from './treatment';
import { isVelvetProgress } from './velvet';

/** Animal vu par le contexte d'un geste de soin : son espèce et ses maladies. */
export interface TreatmentContextAnimal {
  readonly species: SpeciesId;
  readonly ich?: number;
  readonly velvet?: number;
  readonly fungus?: number;
  readonly dropsy?: number;
  readonly finRot?: number;
}

/**
 * Contexte d'un geste de soin (`applyTreatmentInPlace`) pour les animaux `animals` d'un bac
 * `environment` : espèces, malades soignables (points blancs, velours, champignons, comptés une
 * fois), parmi eux velours et champignons ; à part, hydropisie (issue #565) et nageoires
 * effilochées visibles (`showsFinRot`, issue #1234), qu'aucun produit du panneau ne soigne.
 */
export function treatmentContextOf(
  environment: EnvironmentId,
  animals: readonly TreatmentContextAnimal[],
): TreatmentContext {
  let infected = 0;
  let velvet = 0;
  let fungus = 0;
  let dropsy = 0;
  let finRot = 0;
  for (const animal of animals) {
    const veil = isVelvetProgress(animal.velvet);
    const cotton = isFungusProgress(animal.fungus);
    infected += isIchAge(animal.ich) || veil || cotton ? 1 : 0;
    velvet += veil ? 1 : 0;
    fungus += cotton ? 1 : 0;
    dropsy += isDropsyProgress(animal.dropsy) ? 1 : 0;
    finRot += showsFinRot(animal.finRot) ? 1 : 0;
  }
  return {
    environment,
    species: animals.map((animal) => animal.species),
    infected,
    velvet,
    fungus,
    dropsy,
    finRot,
  };
}
