#!/usr/bin/env node
/**
 * Paquet « fond d'écran » (issue #279, ADR 0079) : `npm run paquet-fond`.
 *
 * Produit `dist/fond-ecran/`, un dossier autonome à importer dans Wallpaper Engine :
 * 1. build de production avec chemins relatifs (`--base-href ./`) ;
 * 2. `aqfish-fond.js` : active la vue fond d'écran sans paramètre d'URL
 *    (`window.aqfishFond`), sans configuration embarquée (#349) ;
 * 3. `index.html` : charge `aqfish-fond.js` avant l'application ;
 * 4. vérification : la page ouverte en `file://` dans Chromium démarre la vue fond d'écran
 *    sans erreur ; `preview.jpg` (image d'aperçu) en est la capture. Un `aqfish-fond.json`
 *    ajouté le temps du contrôle doit être lu.
 *
 * L'utilisateur ajoute son propre export, `aqfish-fond.json` (`docs/FOND-ECRAN.md`).
 *
 * Sort en erreur (code 1) si une étape échoue. Options : `--sans-build` (réutilise le build
 * de `dist/fond-ecran-build/`), `--sans-verification`.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD_DIR = join(ROOT, 'dist', 'fond-ecran-build');
const OUT_DIR = join(ROOT, 'dist', 'fond-ecran');
/** Export d'exemple : sert à la vérification et aux tests, jamais embarqué (#349). */
const EXAMPLE = join(ROOT, 'fond-ecran', 'aqfish-fond.json');
const FPS = 30;
const SCRIPT_TAG = '<script src="aqfish-fond.js"></script>';

function fail(message) {
  console.error(`paquet-fond : ${message}`);
  process.exit(1);
}

/** Texte de `aqfish-fond.js` : globale `aqfishFond`, sans configuration embarquée (#349). */
export function wallpaperScript(fps) {
  return (
    "// Vue fond d'écran d'aqfish (#279) : activée par cette globale, sans paramètre d'URL.\n" +
    '// `config` : votre sauvegarde exportée depuis aqfish, si aqfish-fond.json ne peut être lu.\n' +
    `window.aqfishFond = { fps: ${fps}, config: null };\n`
  );
}

/** `index.html` avec `aqfish-fond.js` chargé en tête, avant les scripts de l'application. */
function injectScript(html) {
  if (html.includes(SCRIPT_TAG)) {
    return html;
  }
  // La balise remplacée est vérifiée telle quelle : `<head>` nue, unique, avant `</head>`
  // (une `<head lang="…">` ne serait pas remplacée et le script manquerait sans erreur).
  const openings = html.match(/<head(?:\s[^>]*)?>/gi) ?? [];
  if (openings.length !== 1 || openings[0] !== '<head>') {
    throw new Error('index.html sans balise <head> unique et sans attribut');
  }
  const opening = html.indexOf('<head>');
  const closing = html.indexOf('</head>');
  if (closing < opening) {
    throw new Error('index.html sans </head> après <head>');
  }
  return html.replace('<head>', `<head>\n  ${SCRIPT_TAG}`);
}

function build() {
  const result = spawnSync(
    'npx',
    ['ng', 'build', '--base-href', './', '--output-path', BUILD_DIR],
    { cwd: ROOT, stdio: 'inherit' },
  );
  if (result.status !== 0) {
    fail('build en échec');
  }
}

/**
 * Assemble le paquet dans `outDir` (vidé d'abord) depuis le build `browserDir`.
 * @throws {Error} si le build est introuvable ou son `index.html` inattendu.
 */
export function assemble(browserDir, outDir) {
  if (!existsSync(join(browserDir, 'index.html'))) {
    throw new Error(`build introuvable (${browserDir})`);
  }
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  cpSync(browserDir, outDir, { recursive: true });
  writeFileSync(join(outDir, 'aqfish-fond.js'), wallpaperScript(FPS));
  const indexPath = join(outDir, 'index.html');
  writeFileSync(indexPath, injectScript(readFileSync(indexPath, 'utf8')));
}

/**
 * Ouvre le paquet dans `browser` et attend la vue fond d'écran, sans interface.
 * @returns la page, la source de la scène et les erreurs de la page (liste tenue à jour).
 */
async function openPackage(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  await page.goto(pathToFileURL(join(OUT_DIR, 'index.html')).href);
  await page.waitForSelector('body[data-aqfish-ready="true"]', { timeout: 120_000 });
  const source = await page.locator('app-aquarium-host').getAttribute('data-aqfish-fond');
  if ((await page.locator('button, app-control-panel').count()) > 0) {
    throw new Error('interface visible dans la vue fond d’écran');
  }
  return { page, source, errors };
}

function rejectErrors(errors) {
  if (errors.length > 0) {
    throw new Error(`erreurs dans la page : ${errors.join(' | ')}`);
  }
}

/** Paquet tel quel : sauvegarde locale ou scène par défaut, sans erreur ; capture l'aperçu. */
async function verifyBare(browser) {
  const { page, source, errors } = await openPackage(browser);
  if (source !== 'sauvegarde' && source !== 'defaut') {
    throw new Error(`source de la scène inattendue : ${source}`);
  }
  await page.waitForTimeout(3000);
  await page.screenshot({ path: join(OUT_DIR, 'preview.jpg'), type: 'jpeg', quality: 85 });
  rejectErrors(errors);
  await page.close();
  console.log(`paquet-fond : vérifié en file:// (source « ${source} »), aperçu écrit.`);
}

/** Export posé par l'utilisateur à côté de la page : il est lu ; retiré ensuite du paquet. */
async function verifyUserFile(browser) {
  const userFile = join(OUT_DIR, 'aqfish-fond.json');
  cpSync(EXAMPLE, userFile);
  try {
    const { page, source, errors } = await openPackage(browser);
    if (source !== 'fichier') {
      throw new Error(`aqfish-fond.json ajouté mais non lu (source : ${source})`);
    }
    rejectErrors(errors);
    await page.close();
  } finally {
    rmSync(userFile, { force: true });
  }
  console.log('paquet-fond : aqfish-fond.json ajouté lu en file://, puis retiré du paquet.');
}

/** Ouvre le paquet en `file://` (Chromium de Playwright), sans puis avec un export ajouté. */
async function verify() {
  const { chromium } = await import('@playwright/test');
  // Chromium refuse par défaut `fetch` et les modules ES entre fichiers `file://` : le
  // drapeau reproduit un hôte qui les autorise (à vérifier dans Wallpaper Engine).
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  try {
    await verifyBare(browser);
    await verifyUserFile(browser);
  } finally {
    await browser.close();
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (!args.has('--sans-build')) {
    build();
  }
  try {
    assemble(join(BUILD_DIR, 'browser'), OUT_DIR);
  } catch (error) {
    fail(error.message);
  }
  if (!args.has('--sans-verification')) {
    try {
      await verify();
    } catch (error) {
      fail(`vérification en file:// en échec : ${error.message}`);
    }
  }
  console.log(`paquet-fond : ${OUT_DIR}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
