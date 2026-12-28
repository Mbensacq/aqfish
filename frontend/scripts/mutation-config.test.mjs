// Configuration de StrykerJS : ce qui permet à la mutation hebdomadaire de finir (#1323).
//
// Un mutant statique (constante calculée au chargement du module) relance toute la suite liée.
// Ils prenaient à eux seuls 99 à 100 % du temps estimé d'un lot, annulé avant son rapport.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import vitestConfig from '../vitest.mutation.config.ts';
import { SANS_COUVERTURE } from './tests-couverture.mjs';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(FRONTEND, 'stryker.config.json'), 'utf8'));

test('la mutation ignore les mutants statiques (ADR 0225)', () => {
  assert.equal(config.ignoreStatic, true);
});

test('la couverture est relevée par test, sans quoi Stryker refuse ignoreStatic', () => {
  assert.equal(config.coverageAnalysis, 'perTest');
});

test('la mutation lit la configuration Vitest contrôlée ici', () => {
  assert.equal(config.vitest.configFile, 'vitest.mutation.config.ts');
});

test('la mutation écarte les simulations longues, liste de tests-couverture.mjs (ADR 0226)', () => {
  assert.ok(SANS_COUVERTURE.length > 0);
  assert.deepEqual(vitestConfig.test.exclude, SANS_COUVERTURE);
});
