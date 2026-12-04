import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  generatePrecache,
  initialEntries,
  injectPrecache,
  MAX_PRECACHE_BYTES,
  PRECACHE_LINE,
  precacheList,
  VERSION_LINE,
} from './generer-precache.mjs';

const WORKER = readFileSync(join(import.meta.dirname, '..', 'public', 'sw.js'), 'utf8');

/** Build factice : page, worker du dépôt, scripts, polices, carte des sources. */
function fakeBuild(html) {
  const root = mkdtempSync(join(tmpdir(), 'precache-'));
  mkdirSync(join(root, 'media'));
  writeFileSync(join(root, 'index.html'), html);
  writeFileSync(join(root, 'sw.js'), WORKER);
  writeFileSync(join(root, 'main-ABCD1234.js'), 'import "./chunk-EFGH5678.js";');
  writeFileSync(join(root, 'chunk-EFGH5678.js'), 'export const a = 1;');
  writeFileSync(join(root, 'main-ABCD1234.js.map'), '{}');
  writeFileSync(join(root, 'styles-IJKL9012.css'), 'body{}');
  writeFileSync(join(root, 'media', 'police.woff2'), 'police');
  writeFileSync(join(root, '3rdpartylicenses.txt'), 'licences');
  return root;
}

const HTML =
  '<link rel="stylesheet" href="styles-IJKL9012.css"><script src="main-ABCD1234.js" type="module"></script>';

describe('generer-precache', () => {
  it('le worker du dépôt contient les deux lignes à remplacer', () => {
    assert.ok(WORKER.includes(PRECACHE_LINE));
    assert.ok(WORKER.includes(VERSION_LINE));
  });

  it('garde scripts, styles et médias ; écarte page, worker, cartes et textes', () => {
    assert.deepEqual(
      precacheList(
        [
          '3rdpartylicenses.txt',
          'chunk-A.js',
          'icone-192.png',
          'index.html',
          'main.js.map',
          'manifest.webmanifest',
          'media/police.woff2',
          'partage.png',
          'sw.js',
        ],
        () => 1000,
      ),
      ['chunk-A.js', 'icone-192.png', 'manifest.webmanifest', 'media/police.woff2'],
    );
  });

  it('écarte les fichiers trop lourds (gardés à leur premier usage)', () => {
    const sizes = {
      'chunk-moteur.js': MAX_PRECACHE_BYTES + 1,
      'chunk-scene.js': MAX_PRECACHE_BYTES,
    };
    assert.deepEqual(
      precacheList(Object.keys(sizes), (file) => sizes[file]),
      ['chunk-scene.js'],
    );
  });

  it('lit les fichiers du démarrage dans index.html', () => {
    assert.deepEqual(initialEntries(HTML), ['styles-IJKL9012.css', 'main-ABCD1234.js']);
    assert.deepEqual(initialEntries('<script src="./main.js"></script>'), ['main.js']);
    assert.deepEqual(initialEntries('<script src="https://ailleurs.fr/x.js"></script>'), []);
  });

  it('écrit la liste et une version dans le worker du build', () => {
    const root = fakeBuild(HTML);
    const list = generatePrecache(root);
    assert.deepEqual(list, [
      'chunk-EFGH5678.js',
      'main-ABCD1234.js',
      'media/police.woff2',
      'styles-IJKL9012.css',
    ]);
    const worker = readFileSync(join(root, 'sw.js'), 'utf8');
    assert.ok(worker.includes(`const PRECACHE = ${JSON.stringify(list)};`));
    assert.match(worker, /const VERSION = '[0-9a-f]{16}';/);
    assert.ok(!worker.includes(PRECACHE_LINE));
  });

  it('la version change avec le contenu d’un fichier, pas d’un build à l’autre', () => {
    const version = (root) =>
      /const VERSION = '([0-9a-f]+)'/.exec(readFileSync(join(root, 'sw.js'), 'utf8'))[1];
    const a = fakeBuild(HTML);
    const b = fakeBuild(HTML);
    const c = fakeBuild(HTML);
    writeFileSync(join(c, 'chunk-EFGH5678.js'), 'export const a = 2;');
    for (const root of [a, b, c]) generatePrecache(root);
    assert.equal(version(a), version(b));
    assert.notEqual(version(a), version(c));
  });

  it('échoue si un fichier du démarrage manque au build', () => {
    const root = fakeBuild(HTML.replace('main-ABCD1234.js', 'main-ZZZZ0000.js'));
    assert.throws(() => generatePrecache(root), /main-ZZZZ0000\.js/);
  });

  it('échoue sans worker ou sans ligne à remplacer', () => {
    assert.throws(() => injectPrecache('// vide', [], 'v'), /introuvable/);
    const root = fakeBuild(HTML);
    writeFileSync(join(root, 'sw.js'), '// sans liste');
    assert.throws(() => generatePrecache(root), /introuvable/);
  });
});
