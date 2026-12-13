import type { EnvironmentId } from './environment';

/**
 * Contexte des tirages d'une maladie pendant un pas : environnement du bac (qui décide des
 * espèces atteintes), graine du monde et numéro du pas (`world.tick`). Un monde
 * (`World`) en est un.
 */
export interface DiseaseDrawContext {
  readonly environment: EnvironmentId;
  readonly seed: number;
  readonly tick: number;
}
