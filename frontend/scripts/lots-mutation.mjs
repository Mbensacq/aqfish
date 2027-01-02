// Lots de la mutation hebdomadaire de `src/app/sim` (#1323, ADR 0231, docs/PIEGES.md).
//
// Répartir les fichiers par nombre de lignes donnait des lots de durées très inégales : quelques
// fichiers relancent presque toutes les simulations pour chaque mutant, et leur lot était annulé
// avant d'écrire son rapport. Les lots sont donc équilibrés sur le temps de test mesuré
// (`mutation-couts.json`), et les fichiers coûteux sont coupés en tranches de lignes entre deux
// déclarations. Un mutant à cheval sur deux tranches serait perdu : on ne coupe jamais ailleurs.
//
//   node scripts/lots-mutation.mjs        écrit `matrice=[{lot, mutate}, …]` pour GitHub Actions
//     avec FICHIERS (globs séparés par des virgules) : un seul lot, sans répartition.
//
// Lancé avant `npm ci` par le workflow : modules de Node seulement.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SIM_DIR = 'src/app/sim';

/** Nombre de lots. Au-delà de vingt, les derniers attendent une machine libre. */
export const LOT_COUNT = 40;
/** Temps de test visé par tranche, en secondes : un fichier plus coûteux est coupé. */
export const SLICE_SECONDS = 8_000;

/** Première ligne d'une déclaration de module (code mis en forme par Prettier). */
const DECLARATION =
  /^(?:export |const |let |(?:async )?function |(?:abstract )?class |interface |type |enum )/;

/** Coûts mesurés : secondes de test par fichier, et par ligne pour les fichiers absents. */
export function readCosts() {
  return JSON.parse(readFileSync(join(ROOT, 'scripts', 'mutation-couts.json'), 'utf8'));
}

/** Fichiers mutés, hors specs et hors `testing/` : `{ path, text }`, triés par chemin. */
export function simSources() {
  return readdirSync(join(ROOT, SIM_DIR), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /(?<!\.spec)\.ts$/.test(entry.name))
    .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .filter((path) => !path.startsWith(`${SIM_DIR}/testing/`))
    .sort()
    .map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
}

/**
 * Coupe un fichier en `count` tranches au plus, de longueurs voisines, chacune commençant sur une
 * déclaration. Les tranches couvrent toutes les lignes, sans trou ni recouvrement.
 */
export function sliceLines(text, count) {
  const lines = text.split('\n');
  const starts = lines.flatMap((line, i) => (i > 0 && DECLARATION.test(line) ? [i + 1] : []));
  const slices = [];
  let start = 1;
  for (let k = 1; k < count; k++) {
    const ideal = 1 + (lines.length * k) / count;
    const next = starts
      .filter((line) => line > start)
      .reduce((a, b) => (a !== null && Math.abs(a - ideal) <= Math.abs(b - ideal) ? a : b), null);
    if (next === null) break;
    slices.push({ start, end: next - 1 });
    start = next;
  }
  slices.push({ start, end: lines.length });
  return slices;
}

/** Unités à répartir : `{ mutate, seconds }`, un fichier entier ou une de ses tranches. */
export function mutationUnits(sources, costs) {
  return sources.flatMap(({ path, text }) => {
    const lineCount = text.split('\n').length;
    const measured = costs.fichiers[path.slice(SIM_DIR.length + 1)];
    const seconds = measured ?? lineCount * costs.parLigne;
    const slices = sliceLines(text, Math.ceil(seconds / SLICE_SECONDS));
    if (slices.length === 1) return [{ mutate: path, seconds }];
    return slices.map(({ start, end }) => ({
      mutate: `${path}:${start}-${end}`,
      seconds: (seconds * (end - start + 1)) / lineCount,
    }));
  });
}

/** Unités les plus longues d'abord, chacune dans le lot le moins chargé. Déterministe. */
export function distributeUnits(units, lotCount = LOT_COUNT) {
  const lots = Array.from({ length: lotCount }, () => ({ units: [], seconds: 0 }));
  const sorted = [...units].sort((a, b) => b.seconds - a.seconds || (a.mutate < b.mutate ? -1 : 1));
  for (const unit of sorted) {
    const lot = lots.reduce((min, l) => (l.seconds < min.seconds ? l : min));
    lot.units.push(unit.mutate);
    lot.seconds += unit.seconds;
  }
  return lots.filter((lot) => lot.units.length > 0);
}

/** Matrice du workflow ; `chosen` : globs demandés à la main, sinon tout `src/app/sim`. */
export function mutationMatrix(chosen = '') {
  if (chosen.trim()) return [{ lot: 1, mutate: chosen.trim() }];
  return distributeUnits(mutationUnits(simSources(), readCosts())).map(({ units }, i) => ({
    lot: i + 1,
    mutate: units.sort().join(','),
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`matrice=${JSON.stringify(mutationMatrix(process.env.FICHIERS))}`);
}
