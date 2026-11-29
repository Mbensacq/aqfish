// Cohérence entre le délai global de Playwright et le délai du job e2e de la CI (#887).
//
// Une part e2e bloquée restait jusqu'au `timeout-minutes` du job, puis était annulée sans
// rapport. `globalTimeout` (playwright.config.ts) doit tomber avant, avec une marge pour les
// étapes qui précèdent les tests (npm ci, installation de Chromium, récupération du build),
// et après la durée maximale admise pour une part (`parts-e2e.test.mjs` : 30 min).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG = join(FRONTEND, 'playwright.config.ts');
const CI = join(FRONTEND, '..', '.github', 'workflows', 'ci.yml');

/** Durée maximale estimée d'une part (`parts-e2e.test.mjs`, #600). */
const MAX_PART_MINUTES = 30;
/** Marge minimale laissée aux étapes du job avant les tests. */
const MIN_SETUP_MARGIN_MINUTES = 5;

/** `GLOBAL_TIMEOUT_MINUTES` de playwright.config.ts, et son usage dans `globalTimeout`. */
export function readGlobalTimeoutMinutes(source) {
  const match = /^const GLOBAL_TIMEOUT_MINUTES = (\d+);$/m.exec(source);
  if (!match) throw new Error('GLOBAL_TIMEOUT_MINUTES introuvable dans playwright.config.ts');
  if (!/globalTimeout: isCI \? GLOBAL_TIMEOUT_MINUTES \* 60_000 : 0,/.test(source)) {
    throw new Error('globalTimeout ne reprend pas GLOBAL_TIMEOUT_MINUTES en CI');
  }
  return Number(match[1]);
}

/** `timeout-minutes` du job `e2e` de ci.yml (premier après la ligne `  e2e:`). */
export function readE2eJobTimeoutMinutes(yaml) {
  const job = /^ {2}e2e:\n([\s\S]*?)(?=^ {2}\S)/m.exec(yaml);
  if (!job) throw new Error('job e2e introuvable dans ci.yml');
  const match = /^ {4}timeout-minutes: (\d+)$/m.exec(job[1]);
  if (!match) throw new Error('timeout-minutes du job e2e introuvable');
  return Number(match[1]);
}

test('lecture : délai global et délai du job, erreurs explicites', () => {
  const config =
    'const GLOBAL_TIMEOUT_MINUTES = 12;\n  globalTimeout: isCI ? GLOBAL_TIMEOUT_MINUTES * 60_000 : 0,\n';
  assert.equal(readGlobalTimeoutMinutes(config), 12);
  assert.throws(() => readGlobalTimeoutMinutes('globalTimeout: 0,'), /introuvable/);
  assert.throws(
    () => readGlobalTimeoutMinutes('const GLOBAL_TIMEOUT_MINUTES = 12;\n'),
    /ne reprend pas/,
  );
  const yaml =
    'jobs:\n  build:\n    timeout-minutes: 15\n  e2e:\n    name: x\n    timeout-minutes: 40\n  captures:\n    timeout-minutes: 30\n';
  assert.equal(readE2eJobTimeoutMinutes(yaml), 40);
  assert.throws(
    () => readE2eJobTimeoutMinutes('jobs:\n  build:\n    timeout-minutes: 15\n'),
    /e2e introuvable/,
  );
  assert.throws(
    () => readE2eJobTimeoutMinutes('jobs:\n  e2e:\n    name: x\n  z:\n'),
    /timeout-minutes/,
  );
});

test('globalTimeout : après la plus longue part admise, avant le délai du job e2e (#887)', () => {
  const global = readGlobalTimeoutMinutes(readFileSync(CONFIG, 'utf8'));
  const job = readE2eJobTimeoutMinutes(readFileSync(CI, 'utf8'));
  assert.ok(global > MAX_PART_MINUTES, `globalTimeout ${global} min ≤ ${MAX_PART_MINUTES} min`);
  assert.ok(
    global + MIN_SETUP_MARGIN_MINUTES <= job,
    `globalTimeout ${global} min trop proche du délai du job (${job} min)`,
  );
});
