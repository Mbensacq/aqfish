// Liste de précache du fonctionnement hors ligne (#921, ADR 0213), lancé après `npm run build`
// (`postbuild`, donc aussi par la publication sur Pages).
//
// Écrit dans `dist/aqfish/browser/sw.js` la liste des fichiers du build à garder pour le hors
// ligne et une version tirée de leur contenu : un nouveau build change le worker, que le
// navigateur installe alors à la visite suivante. Échoue si un fichier chargé au démarrage
// (scripts et feuilles de style de `index.html`) manque à la liste.
//
//   node scripts/generer-precache.mjs [dossier du build]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(import.meta.dirname, '..', 'dist', 'aqfish', 'browser');

/** Fichiers du build jamais précachés : le worker lui-même, la page (gardée à part), le reste inutile hors ligne. */
const EXCLUDED = new Set(['sw.js', 'index.html', '3rdpartylicenses.txt', 'partage.png']);
/** Extensions sans usage hors ligne (cartes des sources, textes de licence). */
const EXCLUDED_EXTENSIONS = ['.map', '.txt', '.md'];
/**
 * Taille au-delà de laquelle un fichier n'est pas précaché mais gardé à son premier usage : le
 * moteur physique de l'éditeur (4,3 Mo, ADR 0046), facultatif hors ligne.
 */
export const MAX_PRECACHE_BYTES = 2_000_000;

/** Lignes du worker remplacées par la liste et la version. */
export const PRECACHE_LINE = 'const PRECACHE = []; // liste-precache';
export const VERSION_LINE = "const VERSION = 'dev'; // version-precache";

/** Chemins des fichiers de `root` (relatifs, séparateur `/`), triés. */
export function listFiles(root) {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else files.push(relative(root, path).split(sep).join('/'));
    }
  };
  walk(root);
  return files.sort();
}

/** Fichiers à précacher parmi `files` ; `sizeOf` donne la taille d'un fichier en octets. */
export function precacheList(files, sizeOf) {
  return files.filter(
    (file) =>
      !EXCLUDED.has(file) &&
      !EXCLUDED_EXTENSIONS.some((extension) => file.endsWith(extension)) &&
      sizeOf(file) <= MAX_PRECACHE_BYTES,
  );
}

/** Scripts et feuilles de style chargés par `index.html` (adresses relatives). */
export function initialEntries(html) {
  return [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^":?#]+\.(?:js|css))"/g)].map(
    (match) => match[1].replace(/^\.?\//, ''),
  );
}

/** Version du précache : empreinte des noms et contenus des fichiers listés. */
export function precacheVersion(root, list) {
  const hash = createHash('sha256');
  for (const file of list) {
    hash
      .update(file)
      .update('\0')
      .update(readFileSync(join(root, file)));
  }
  return hash.digest('hex').slice(0, 16);
}

/** Texte du worker avec la liste et la version ; lève une erreur si une ligne manque. */
export function injectPrecache(worker, list, version) {
  for (const line of [PRECACHE_LINE, VERSION_LINE]) {
    if (!worker.includes(line)) {
      throw new Error(`ligne « ${line} » introuvable dans sw.js`);
    }
  }
  return worker
    .replace(PRECACHE_LINE, `const PRECACHE = ${JSON.stringify(list)};`)
    .replace(VERSION_LINE, `const VERSION = '${version}';`);
}

/** Écrit le précache dans le build `root` ; renvoie la liste. Lève une erreur si incomplet. */
export function generatePrecache(root) {
  for (const file of ['index.html', 'sw.js']) {
    if (!existsSync(join(root, file))) {
      throw new Error(`build incomplet : ${file} introuvable dans ${root}`);
    }
  }
  const list = precacheList(listFiles(root), (file) => statSync(join(root, file)).size);
  const missing = initialEntries(readFileSync(join(root, 'index.html'), 'utf8')).filter(
    (entry) => !list.includes(entry),
  );
  if (missing.length > 0) {
    throw new Error(`fichiers du démarrage absents du précache : ${missing.join(', ')}`);
  }
  const worker = readFileSync(join(root, 'sw.js'), 'utf8');
  writeFileSync(join(root, 'sw.js'), injectPrecache(worker, list, precacheVersion(root, list)));
  return list;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ?? DIST;
  try {
    const list = generatePrecache(root);
    const bytes = list.reduce((sum, file) => sum + statSync(join(root, file)).size, 0);
    console.log(
      `generer-precache : ${list.length} fichiers, ${(bytes / 1e6).toFixed(2)} Mo gardés hors ligne`,
    );
  } catch (error) {
    console.error(`generer-precache : ${error.message}`);
    process.exitCode = 1;
  }
}
