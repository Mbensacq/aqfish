import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

/**
 * Les specs de `src/app/sim` tournent sous l'environnement `node` de Vitest, pas jsdom (#1313) :
 * la simulation est pure, sans DOM. Le constructeur `@angular/build:unit-test` impose un seul
 * environnement à tous les fichiers ; seule la ligne `// @vitest-environment node` en tête du
 * fichier, lue par Vitest dans la source, en change pour un fichier. Une spec qui l'oublie
 * passerait quand même, sous jsdom, plus lentement : ce test la signale.
 */
const SIM_DIR = fileURLToPath(new URL('../src/app/sim', import.meta.url));
const HEADER = '// @vitest-environment node';

function simSpecs(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return simSpecs(path);
    }
    return entry.name.endsWith('.spec.ts') ? [path] : [];
  });
}

describe('environnement des specs de sim (#1313)', () => {
  it('chaque spec de src/app/sim commence par « // @vitest-environment node »', () => {
    const specs = simSpecs(SIM_DIR);
    assert.ok(specs.length > 0, 'aucune spec trouvée dans src/app/sim');
    const missing = specs.filter((path) => readFileSync(path, 'utf8').split('\n', 1)[0] !== HEADER);
    assert.deepEqual(missing, []);
  });
});
