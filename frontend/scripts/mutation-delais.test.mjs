// Délais allongés sous StrykerJS (`vitest.mutation.setup.ts`, #66 et #1323) : un seul test qui garde
// son délai d'origine arrête tout un lot de la mutation hebdomadaire dès l'exécution à blanc.
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { before, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SETUP = join(dirname(fileURLToPath(import.meta.url)), '..', 'vitest.mutation.setup.ts');
const noop = () => {};

/** Imite `it` ou `describe` : renvoie les arguments reçus, y compris sous sa forme tabulée. */
function recorder() {
  const declare = (...args) => args;
  declare.each =
    () =>
    (...args) =>
      args;
  return declare;
}

let setup;
before(async () => {
  // Le module enveloppe les fonctions globales de Vitest dès son chargement.
  for (const name of ['it', 'test', 'describe']) globalThis[name] = recorder();
  setup = await import(pathToFileURL(SETUP).href);
});

test('le délai donné en troisième argument est multiplié', () => {
  const it = setup.scaleExplicitTimeouts(recorder(), 10);
  assert.deepEqual(it('nom', noop, 15), ['nom', noop, 150]);
  assert.deepEqual(it.each([1])('nom', noop, 15), ['nom', noop, 150]);
});

test('le délai donné en option est multiplié, sans toucher aux autres options', () => {
  const it = setup.scaleExplicitTimeouts(recorder(), 10);
  const options = { timeout: 60, retry: 2 };
  assert.deepEqual(it('nom', options, noop), ['nom', { timeout: 600, retry: 2 }, noop]);
  assert.deepEqual(it.each([1])('nom', options, noop), ['nom', { timeout: 600, retry: 2 }, noop]);
  assert.equal(options.timeout, 60);
});

test('sans délai explicite, les arguments restent les mêmes', () => {
  const it = setup.scaleExplicitTimeouts(recorder(), 10);
  assert.deepEqual(it('nom', noop), ['nom', noop]);
  assert.deepEqual(it('nom', { retry: 2 }, noop), ['nom', { retry: 2 }, noop]);
  assert.deepEqual(it('à écrire'), ['à écrire']);
});

test('les fonctions globales it, test et describe sont enveloppées', () => {
  for (const name of ['it', 'test', 'describe']) {
    const [, options] = globalThis[name]('nom', { timeout: 60 }, noop);
    assert.equal(options.timeout, 60 * setup.MUTATION_TIMEOUT_FACTOR, name);
  }
});
