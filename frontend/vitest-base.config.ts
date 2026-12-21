import { defineConfig } from 'vitest/config';

/**
 * Réglages Vitest ajoutés à ceux du constructeur `@angular/build:unit-test` (`ng test`,
 * option `runnerConfig` de `angular.json`). Le constructeur garde la main sur la découverte des
 * fichiers, l'environnement (jsdom), les fichiers de préparation et la couverture.
 *
 * `maxWorkers` : Vitest garde par défaut un cœur libre (nombre de cœurs moins un). Le processus
 * principal ne fait presque rien pendant les tests (il collecte les résultats) : sur le runner
 * de la CI (4 cœurs), trois processus seulement se partageaient les quelque 2 000 s de tests
 * et le job unitaire frôlait son délai de 20 min (#1313). Un processus par cœur.
 */
export default defineConfig({
  test: {
    maxWorkers: '100%',
  },
});
