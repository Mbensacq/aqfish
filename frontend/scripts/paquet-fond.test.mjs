import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import vm from 'node:vm';

import { assemble, wallpaperScript } from './paquet-fond.mjs';

const INDEX = '<!doctype html>\n<html>\n<head>\n</head>\n<body></body>\n</html>\n';

/** Globale posée par le texte d'`aqfish-fond.js`, exécuté comme dans la page. */
function runWallpaperScript(text) {
  const window = {};
  vm.runInNewContext(text, { window });
  return { ...window.aqfishFond };
}

describe('paquet-fond : script aqfish-fond.js', () => {
  it('active la vue fond d’écran sans configuration embarquée (#349)', () => {
    assert.deepEqual(runWallpaperScript(wallpaperScript(30)), { fps: 30, config: null });
  });
});

describe('paquet-fond : assemblage', () => {
  let root;
  let browser;
  let out;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'paquet-fond-'));
    browser = join(root, 'browser');
    out = join(root, 'fond-ecran');
    mkdirSync(browser);
    writeFileSync(join(browser, 'index.html'), INDEX);
    writeFileSync(join(browser, 'main.js'), '// application\n');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('copie le build et charge aqfish-fond.js en tête de la page', () => {
    assemble(browser, out);
    assert.equal(readFileSync(join(out, 'main.js'), 'utf8'), '// application\n');
    assert.match(
      readFileSync(join(out, 'index.html'), 'utf8'),
      /<head>\s*<script src="aqfish-fond\.js"><\/script>/,
    );
    assert.deepEqual(runWallpaperScript(readFileSync(join(out, 'aqfish-fond.js'), 'utf8')), {
      fps: 30,
      config: null,
    });
  });

  it('ne contient pas aqfish-fond.json, même laissé par un paquet précédent (#349)', () => {
    mkdirSync(out);
    writeFileSync(join(out, 'aqfish-fond.json'), '{}');
    assemble(browser, out);
    assert.equal(existsSync(join(out, 'aqfish-fond.json')), false);
  });

  it('refuse un build introuvable sans toucher au paquet précédent', () => {
    mkdirSync(out);
    writeFileSync(join(out, 'index.html'), INDEX);
    assert.throws(() => assemble(join(root, 'absent'), out), /build introuvable/);
    assert.equal(existsSync(join(out, 'index.html')), true);
  });

  it('refuse une page dont la balise <head> porte un attribut', () => {
    writeFileSync(join(browser, 'index.html'), INDEX.replace('<head>', '<head lang="fr">'));
    assert.throws(() => assemble(browser, out), /<head>/);
  });
});
