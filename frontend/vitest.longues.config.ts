import { defineConfig } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import { lesPlusLonguesDabord } from './scripts/tests-couverture.mjs';

/**
 * Ordre des specs de la passe sans couverture (`scripts/tests-couverture.mjs`, #1350). Sans
 * cache de durées (cas de la CI), Vitest lance les fichiers du plus gros au plus petit :
 * `world-feeder-graines-4-6.spec.ts` (106 octets, près de deux minutes) partait en dernier et
 * finissait seule, les autres processus déjà libres.
 */
class LongestFirst extends BaseSequencer {
  override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    return lesPlusLonguesDabord(await super.sort(files), (file) => file.moduleId);
  }
}

export default defineConfig({ test: { sequence: { sequencer: LongestFirst } } });
