import type { ScenarioStartTank } from './classroom-scenario';
import { catchesIch } from './disease';
import { cottonAtStartInPlace } from './scenario-fungus';
import { deficiencyAtStartInPlace } from './scenario-deficiency';
import { rotFinsAtStartInPlace } from './scenario-fin-rot';
import { swellAtStartInPlace } from './scenario-dropsy';
import { broodAtStartInPlace } from './scenario-fry';
import { veilAtStartInPlace } from './scenario-velvet';
import type { Entity, Mutable, MutableWorld } from './world-types';

/**
 * État des animaux du bac de départ d'un scénario guidé (ADR 0214) : porteurs des points blancs
 * (#1133), nageoires effilochées (#1225), voile du velours (#1226), coton des champignons (#1227),
 * ventre gonflé (#1243), alevins nouveau-nés (#1244) et carence des herbivores (#1304). Sorti de
 * `sim/classroom-scenario.ts` (#1304), qui atteint la limite de taille des fichiers ; l'ordre des
 * étapes est celui d'avant, les empreintes de non-régression ne changent pas.
 *
 * Aucun tirage : chaque étape prend les animaux dans l'ordre.
 */

/**
 * Les `count` premiers poissons de `world` qui peuvent attraper les points blancs les portent,
 * en incubation (#1133). Aucun tirage.
 */
function infectAtStartInPlace(world: MutableWorld, count: number): void {
  let left = count;
  for (const animal of world.entities as Mutable<Entity>[]) {
    if (left > 0 && catchesIch(animal.species, world.environment)) {
      animal.ich = 0;
      left--;
    }
  }
}

/**
 * Applique à `world`, **en place**, l'état de départ des animaux demandé par `start` : malades,
 * alevins et carence des herbivores. Les animaux doivent déjà être placés.
 */
export function applyStartAnimalsInPlace(world: MutableWorld, start: ScenarioStartTank): void {
  const animals = world.entities as Mutable<Entity>[];
  infectAtStartInPlace(world, start.ichInfected ?? 0);
  rotFinsAtStartInPlace(animals, world.environment, start.finRotVisible ?? 0);
  veilAtStartInPlace(animals, world.environment, start.velvetVisible ?? 0);
  cottonAtStartInPlace(animals, world.environment, start.fungusVisible ?? 0);
  swellAtStartInPlace(animals, world.environment, start.dropsyVisible ?? 0);
  broodAtStartInPlace(world, start.fry ?? 0);
  deficiencyAtStartInPlace(world.entities as Mutable<Entity>[], start.herbivoreDeficiency);
}
