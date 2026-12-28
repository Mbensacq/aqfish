import { defineConfig, type Plugin } from 'vitest/config';
import { SANS_COUVERTURE } from './scripts/tests-couverture.mjs';

/** Import de valeurs de `vitest`, sur une ou plusieurs lignes (`import type` n'est pas visé). */
const VITEST_IMPORT = /^import \{[^}]*\} from 'vitest';/gm;

/**
 * Retire des specs leur import de `vitest`, pour qu'elles utilisent les fonctions globales.
 * `vitest.mutation.setup.ts` n'allonge les délais que du `it` global : une spec qui importe `it`
 * gardait son délai d'origine et faisait échouer l'exécution à blanc (#1323). Les sauts de ligne
 * sont gardés, les numéros de ligne des erreurs restent justes.
 */
const useVitestGlobals: Plugin = {
  name: 'aqfish:globales-vitest',
  enforce: 'pre',
  transform: (code, id) =>
    id.endsWith('.spec.ts')
      ? { code: code.replace(VITEST_IMPORT, (found) => found.replace(/[^\n]/g, '')), map: null }
      : undefined,
};

/**
 * Configuration Vitest autonome, utilisée seulement par StrykerJS (`npm run test:mutation`).
 *
 * Le code instrumenté par Stryker est plusieurs fois plus lent que le code normal : un délai
 * par défaut de 5 s fait échouer l'exécution à blanc sur les tests qui simulent plusieurs
 * minutes (#66). Le délai est donc relevé ici, et seulement ici : la CI normale (`ng test`)
 * garde ses délais. Les tests qui fixent leur propre délai (`it(nom, fn, 15_000)`) le voient
 * multiplié par `vitest.mutation.setup.ts`, y compris quand le fichier importe `it` de `vitest`
 * (voir `useVitestGlobals`). Stryker applique en plus son propre délai par
 * mutant (`timeoutMS`, `timeoutFactor`) pour classer les boucles infinies en « Timeout ».
 *
 * Les simulations longues de `SANS_COUVERTURE` ne tournent pas ici : relancées pour chaque mutant,
 * elles faisaient dépasser aux lots leur durée maximale (#1323, ADR 0226). La CI normale les lance
 * toujours.
 */
export default defineConfig({
  plugins: [useVitestGlobals],
  test: {
    include: ['src/app/sim/**/*.spec.ts'],
    exclude: SANS_COUVERTURE,
    environment: 'node',
    globals: true,
    testTimeout: 120_000,
    hookTimeout: 120_000,
    setupFiles: ['./vitest.mutation.setup.ts'],
  },
});
