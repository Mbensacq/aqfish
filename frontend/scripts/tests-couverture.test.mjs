// Tests des deux passes des tests unitaires avec couverture (#1313) : `npm run test:outils`.
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { missingSpecs, passArgs, SANS_COUVERTURE } from './tests-couverture.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('passArgs : couverture sans les specs listées, puis ces specs seules sans couverture', () => {
  const [covered, plain] = passArgs(['src/a.spec.ts', 'src/b.spec.ts']);
  assert.deepEqual(covered, [
    'test',
    '--watch=false',
    '--coverage',
    '--exclude=src/a.spec.ts',
    '--exclude=src/b.spec.ts',
  ]);
  assert.deepEqual(plain, [
    'test',
    '--watch=false',
    '--include=src/a.spec.ts',
    '--include=src/b.spec.ts',
  ]);
  assert.ok(!plain.includes('--coverage'));
});

test('passArgs : liste vide ou doublon refusés', () => {
  assert.throws(() => passArgs([]), /vide/);
  assert.throws(() => passArgs(['src/a.spec.ts', 'src/a.spec.ts']), /double/);
});

test('missingSpecs : chemins absents du disque', () => {
  assert.deepEqual(missingSpecs(['scripts/tests-couverture.mjs', 'src/absent.spec.ts'], ROOT), [
    'src/absent.spec.ts',
  ]);
});

test('SANS_COUVERTURE : specs existantes, sans doublon, triées', () => {
  assert.deepEqual(missingSpecs(SANS_COUVERTURE, ROOT), []);
  assert.doesNotThrow(() => passArgs(SANS_COUVERTURE));
  assert.deepEqual([...SANS_COUVERTURE].sort(), SANS_COUVERTURE);
  for (const spec of SANS_COUVERTURE) {
    assert.match(spec, /^src\/app\/.+\.spec\.ts$/);
  }
});
