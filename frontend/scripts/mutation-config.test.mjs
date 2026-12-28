// Configuration de StrykerJS : ce qui permet à la mutation hebdomadaire de finir (#1323).
//
// Un mutant statique (constante calculée au chargement du module) relance toute la suite liée.
// Ils prenaient à eux seuls 99 à 100 % du temps estimé d'un lot, annulé avant son rapport.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(FRONTEND, 'stryker.config.json'), 'utf8'));

test('la mutation ignore les mutants statiques (ADR 0225)', () => {
  assert.equal(config.ignoreStatic, true);
});

test('la couverture est relevée par test, sans quoi Stryker refuse ignoreStatic', () => {
  assert.equal(config.coverageAnalysis, 'perTest');
});
