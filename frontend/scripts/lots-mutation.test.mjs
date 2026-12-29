// Lots de la mutation hebdomadaire (#1323) : aucun mutant perdu ni compté deux fois, et aucun lot
// dont le temps de test prévu approche la durée maximale du job.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

import {
  distributeUnits,
  LOT_COUNT,
  mutationMatrix,
  mutationUnits,
  readCosts,
  SIM_DIR,
  simSources,
  SLICE_SECONDS,
  sliceLines,
} from './lots-mutation.mjs';

const WORKFLOW = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../.github/workflows/mutation.yml',
);
const SAMPLE = ['// tête', 'const a = 1;', '', 'function f() {', '  return a;', '}', 'f();'].join(
  '\n',
);

test('une tranche commence sur une déclaration et les tranches couvrent tout le fichier', () => {
  assert.deepEqual(sliceLines(SAMPLE, 1), [{ start: 1, end: 7 }]);
  assert.deepEqual(sliceLines(SAMPLE, 2), [
    { start: 1, end: 3 },
    { start: 4, end: 7 },
  ]);
});

test('pas plus de tranches que de déclarations, aucune sans déclaration', () => {
  assert.equal(sliceLines(SAMPLE, 9).length, 3);
  assert.deepEqual(sliceLines('a();\nb();', 5), [{ start: 1, end: 2 }]);
});

test('un fichier coûteux est coupé, un fichier sans mesure est estimé à ses lignes', () => {
  const sources = [
    { path: `${SIM_DIR}/cher.ts`, text: SAMPLE },
    { path: `${SIM_DIR}/inconnu.ts`, text: 'a\nb' },
  ];
  const units = mutationUnits(sources, {
    parLigne: 10,
    fichiers: { 'cher.ts': 2 * SLICE_SECONDS },
  });
  assert.deepEqual(
    units.map((unit) => unit.mutate),
    [`${SIM_DIR}/cher.ts:1-3`, `${SIM_DIR}/cher.ts:4-7`, `${SIM_DIR}/inconnu.ts`],
  );
  assert.equal(units[2].seconds, 20);
});

test('la répartition équilibre les durées et ne dépend pas de l’ordre des unités', () => {
  const units = [5, 3, 3, 2, 1].map((seconds, i) => ({ mutate: `u${i}`, seconds }));
  const lots = distributeUnits(units, 2);
  assert.deepEqual(
    lots.map((lot) => lot.seconds),
    [7, 7],
  );
  assert.deepEqual(distributeUnits([...units].reverse(), 2), lots);
});

test('les lots réels couvrent chaque ligne de chaque fichier de sim une seule fois', () => {
  const seen = new Map();
  for (const { mutate } of mutationMatrix()) {
    for (const part of mutate.split(',')) {
      const [, path, start, end] = /^(.*?)(?::(\d+)-(\d+))?$/.exec(part);
      seen.set(path, [...(seen.get(path) ?? []), start ? [Number(start), Number(end)] : null]);
    }
  }
  const sources = simSources();
  assert.deepEqual([...seen.keys()].sort(), sources.map(({ path }) => path).sort());
  for (const { path, text } of sources) {
    const slices = seen.get(path);
    if (slices.length === 1 && slices[0] === null) continue;
    let next = 1;
    for (const [start, end] of slices.sort((a, b) => a[0] - b[0])) {
      assert.equal(start, next, path);
      next = end + 1;
    }
    assert.equal(next, text.split('\n').length + 1, path);
  }
});

test('aucune instruction de module n’est à cheval sur deux tranches (mutant perdu)', () => {
  const sources = simSources();
  const cuts = mutationUnits(sources, readCosts()).flatMap(({ mutate }) => {
    const match = /^(.*):(\d+)-\d+$/.exec(mutate);
    return match && match[2] !== '1' ? [{ path: match[1], line: Number(match[2]) }] : [];
  });
  assert.ok(cuts.length > 0);
  for (const { path, line } of cuts) {
    const { text } = sources.find((source) => source.path === path);
    const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    const lineOf = (position) => file.getLineAndCharacterOfPosition(position).line + 1;
    for (const statement of file.statements) {
      const crossed = lineOf(statement.getStart()) < line && lineOf(statement.getEnd()) >= line;
      assert.ok(!crossed, `${path}:${line}`);
    }
  }
});

test('les coûts mesurés portent sur des fichiers qui existent', () => {
  const paths = new Set(simSources().map(({ path }) => path));
  for (const name of Object.keys(readCosts().fichiers)) {
    assert.ok(paths.has(`${SIM_DIR}/${name}`), name);
  }
});

test('même si chaque mutant va au bout de ses tests, un lot tient dans le job', () => {
  const workflow = readFileSync(WORKFLOW, 'utf8');
  const minutes = Math.max(...[...workflow.matchAll(/timeout-minutes: (\d+)/g)].map((m) => +m[1]));
  const processes = 4; // machine de la CI : quatre cœurs, un processus de Stryker par cœur
  const lots = distributeUnits(mutationUnits(simSources(), readCosts()));
  assert.equal(lots.length, LOT_COUNT);
  for (const { seconds, units } of lots) {
    assert.ok(seconds / processes / 60 < minutes, `${Math.round(seconds)} s : ${units.join(', ')}`);
  }
});

test('des fichiers demandés à la main forment un seul lot', () => {
  assert.deepEqual(mutationMatrix(' a.ts,b.ts '), [{ lot: 1, mutate: 'a.ts,b.ts' }]);
});

test('le workflow lance ce script et compte les lots attendus', () => {
  const workflow = readFileSync(WORKFLOW, 'utf8');
  assert.match(workflow, /run: node scripts\/lots-mutation\.mjs >> "\$GITHUB_OUTPUT"/);
  assert.match(workflow, /MATRICE: \$\{\{ needs\.lots\.outputs\.matrice \}\}/);
});
