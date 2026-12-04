// Manifeste de l'application installable (#921, ADR 0213) : champs exigés par les navigateurs
// pour l'installation, icônes présentes à la bonne taille, référence dans `index.html`.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const FRONTEND = join(import.meta.dirname, '..');
const PUBLIC = join(FRONTEND, 'public');
const manifest = JSON.parse(readFileSync(join(PUBLIC, 'manifest.webmanifest'), 'utf8'));

/** Largeur et hauteur d'un PNG (en-tête IHDR). */
function pngSize(file) {
  const bytes = readFileSync(file);
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
}

describe('manifeste de l’application', () => {
  it('nomme l’application et s’ouvre en fenêtre autonome', () => {
    assert.equal(typeof manifest.name, 'string');
    assert.ok(manifest.name.includes('aqfish'));
    assert.equal(manifest.short_name, 'aqfish');
    assert.equal(manifest.display, 'standalone');
  });

  it('démarre et reste dans le dossier de l’application (relatif, compatible Pages)', () => {
    assert.equal(manifest.start_url, './');
    assert.equal(manifest.scope, './');
  });

  it('a des couleurs de la charte', () => {
    assert.match(manifest.background_color, /^#[0-9a-f]{6}$/);
    assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/);
  });

  it('déclare des icônes 192 et 512 px présentes, à la taille annoncée', () => {
    const sizes = manifest.icons.map((icon) => icon.sizes);
    assert.ok(sizes.includes('192x192'));
    assert.ok(sizes.includes('512x512'));
    for (const icon of manifest.icons) {
      assert.ok(!icon.src.startsWith('/'), `${icon.src} : chemin relatif attendu`);
      const file = join(PUBLIC, icon.src);
      assert.ok(existsSync(file), `${icon.src} introuvable`);
      assert.equal(icon.type, 'image/png');
      assert.equal(pngSize(file), icon.sizes);
    }
  });

  it('est référencé par index.html', () => {
    const html = readFileSync(join(FRONTEND, 'src', 'index.html'), 'utf8');
    assert.match(html, /<link rel="manifest" href="manifest\.webmanifest" \/>/);
  });
});
