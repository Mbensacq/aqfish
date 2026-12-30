// Tests des deux passes des tests unitaires avec couverture (#1313) : `npm run test:outils`.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CONFIG_LONGUES,
  feederSpecsMissing,
  lesPlusLonguesDabord,
  longSpecsMissing,
  missingSpecs,
  passArgs,
  PLUS_LONGUES,
  SANS_COUVERTURE,
  TSCONFIG_LONGUES,
} from './tests-couverture.mjs';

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
    `--ts-config=${TSCONFIG_LONGUES}`,
    `--runner-config=${CONFIG_LONGUES}`,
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

test('SANS_COUVERTURE : specs existantes, sans doublon, triées, dans sim/ (TSCONFIG_LONGUES)', () => {
  assert.deepEqual(missingSpecs(SANS_COUVERTURE, ROOT), []);
  assert.doesNotThrow(() => passArgs(SANS_COUVERTURE));
  assert.deepEqual([...SANS_COUVERTURE].sort(), SANS_COUVERTURE);
  for (const spec of SANS_COUVERTURE) {
    assert.match(spec, /^src\/app\/sim\/.+\.spec\.ts$/);
  }
});

test('feederSpecsMissing : seules les specs world-feeder* absentes de la liste', () => {
  const files = [
    'src/app/sim/world-feeder.spec.ts',
    'src/app/sim/world-feeder-graine-9.spec.ts',
    'src/app/sim/world-feeder.ts',
    'src/app/sim/world.spec.ts',
    'src/app/ui/world-feeder-x.spec.ts',
  ];
  assert.deepEqual(feederSpecsMissing(files, ['src/app/sim/world-feeder.spec.ts']), [
    'src/app/sim/world-feeder-graine-9.spec.ts',
  ]);
  assert.deepEqual(feederSpecsMissing([], []), []);
});

test('SANS_COUVERTURE : toutes les specs sim/world-feeder* y sont (#1358)', () => {
  const files = readdirSync(join(ROOT, 'src/app/sim')).map((name) => `src/app/sim/${name}`);
  assert.deepEqual(feederSpecsMissing(files, SANS_COUVERTURE), []);
});

test('longSpecsMissing : seules les specs *-simulation-longue absentes de la liste', () => {
  const files = [
    'src/app/sim/velvet-simulation-longue.spec.ts',
    'src/app/sim/fungus-simulation-longue.spec.ts',
    'src/app/sim/velvet.spec.ts',
    'src/app/ui/velvet-simulation-longue.spec.ts',
  ];
  assert.deepEqual(longSpecsMissing(files, ['src/app/sim/velvet-simulation-longue.spec.ts']), [
    'src/app/sim/fungus-simulation-longue.spec.ts',
  ]);
  assert.deepEqual(longSpecsMissing([], []), []);
});

test('SANS_COUVERTURE : toutes les specs sim/*-simulation-longue y sont (#1350)', () => {
  const files = readdirSync(join(ROOT, 'src/app/sim')).map((name) => `src/app/sim/${name}`);
  assert.deepEqual(longSpecsMissing(files, SANS_COUVERTURE), []);
});

test('lesPlusLonguesDabord : specs les plus longues en tête, ordre des autres gardé', () => {
  const files = ['b', PLUS_LONGUES[1], 'a', PLUS_LONGUES[0]].map((file) => `/depot/${file}`);
  const before = [...files];
  assert.deepEqual(
    lesPlusLonguesDabord(files, (file) => file),
    [`/depot/${PLUS_LONGUES[0]}`, `/depot/${PLUS_LONGUES[1]}`, '/depot/b', '/depot/a'],
  );
  assert.deepEqual(files, before);
  assert.deepEqual(
    lesPlusLonguesDabord([], (file) => file),
    [],
  );
});

test('PLUS_LONGUES : toutes dans SANS_COUVERTURE', () => {
  for (const spec of PLUS_LONGUES) {
    assert.ok(SANS_COUVERTURE.includes(spec), spec);
  }
});
