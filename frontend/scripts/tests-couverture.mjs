// Tests unitaires avec couverture en deux passes (#1313, docs/PIEGES.md).
//
// La couverture v8 multiplie par cinq environ la durée des simulations longues (7,7 s au lieu
// de 1,5 s pour `world-feeder-eaufroide.spec.ts` en local) : sur la CI, les specs de `sim/`
// qui simulent des jours de jeu prenaient à elles seules 2 500 des 3 200 s de tests du job
// unitaire, au bord de son délai de 20 min. Ces specs rejouent des milliers de fois les mêmes
// lignes : la couverture de `src/app/sim` ne dépend pas d'elles (mesure dans la PR de #1313).
//
//   node scripts/tests-couverture.mjs        (npm run test:coverage)
//     1. `ng test --coverage` sur toutes les specs sauf `SANS_COUVERTURE` ;
//     2. `ng test` sans couverture sur les specs de `SANS_COUVERTURE`, compilées avec
//        `TSCONFIG_LONGUES` : le programme TypeScript entier (interface comprise) coûtait 31 s de
//        compilation de plus sur la CI (#1350). La passe 1 vérifie déjà les types de toutes les specs.
// Aucun test n'est retiré : les deux passes lancent ensemble toutes les specs, une seule fois.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Specs lancées sans couverture : plus de 20 s chacune sur la CI avec couverture (journal du
 * job unitaire de `2485b3e1`), dont la durée vient de simulations longues. Les specs qui
 * couvrent seules des lignes de `src/app/sim` n'y sont pas (`world`, `water`, `save`,
 * `save-caracterisation`…) : retirer une spec de cette liste est toujours sûr, en ajouter une
 * demande de vérifier que la couverture de `src/app/sim` ne baisse pas.
 *
 * Toute spec `sim/world-feeder*.spec.ts` (ration au pas fin sur plusieurs jours) doit y être :
 * `world-feeder-graine-2` et `-3`, ajoutées après #1313 (#1332), prenaient 218 s chacune avec
 * couverture et ont fait annuler le job unitaire de `main` à 20 min (#1358). Un test le vérifie.
 * Les graines 1 à 3 et leur moyenne sont depuis dans `world-feeder.spec.ts` (#1368).
 *
 * De même toute spec `sim/*-simulation-longue.spec.ts` : les tests longs sortis de la spec d'un
 * module, qui garde ses tests courts et leur couverture (#1350). `aquarium-host.spec.ts` reste
 * couverte malgré sa durée : la sortir gagnait une quinzaine de secondes et ôtait onze points de
 * couverture à `aquarium-host.ts`.
 *
 * Cette liste sort aussi ces specs de la mutation (`vitest.mutation.config.ts`, ADR 0226).
 */
export const SANS_COUVERTURE = [
  'src/app/sim/air-gulp-gourami.spec.ts',
  'src/app/sim/air-gulp.spec.ts',
  'src/app/sim/algae-simulation-longue.spec.ts',
  'src/app/sim/anemone-bond-simulation-longue.spec.ts',
  'src/app/sim/axolotl-gulp-simulation-longue.spec.ts',
  'src/app/sim/axolotl-hunger-simulation-longue.spec.ts',
  'src/app/sim/axolotl-simulation-longue.spec.ts',
  'src/app/sim/band-keeper-simulation-longue.spec.ts',
  'src/app/sim/behaviors-simulation-longue.spec.ts',
  'src/app/sim/chirurgien.spec.ts',
  'src/app/sim/chromis-etage-simulation-longue.spec.ts',
  'src/app/sim/classroom-scenarios-alevins-simulation-longue.spec.ts',
  'src/app/sim/classroom-scenarios-chacun-son-regime.spec.ts',
  'src/app/sim/classroom-scenarios-distributeur-week-end.spec.ts',
  'src/app/sim/classroom-scenarios-nettoyeurs.spec.ts',
  'src/app/sim/classroom-scenarios-nuit.spec.ts',
  'src/app/sim/classroom-scenarios-oeufs.spec.ts',
  'src/app/sim/classroom-scenarios.spec.ts',
  'src/app/sim/corydora.spec.ts',
  'src/app/sim/crevette-nettoyeuse-simulation-longue.spec.ts',
  'src/app/sim/day-rhythm.spec.ts',
  'src/app/sim/decor-simulation-longue.spec.ts',
  'src/app/sim/default-tank-diseases.spec.ts',
  'src/app/sim/diffuser-simulation-longue.spec.ts',
  'src/app/sim/disease-simulation-longue.spec.ts',
  'src/app/sim/dropsy-simulation-longue.spec.ts',
  'src/app/sim/eau-douce-lot2.spec.ts',
  'src/app/sim/eau-douce-lot3.spec.ts',
  'src/app/sim/eau-douce-lot4.spec.ts',
  'src/app/sim/ecosystem-scenarios.spec.ts',
  'src/app/sim/ecosystem-starter-tanks-3b.spec.ts',
  'src/app/sim/ecosystem-starter-tanks.spec.ts',
  'src/app/sim/ecosystem-step-simulation-longue.spec.ts',
  'src/app/sim/eggs-clown-simulation-longue.spec.ts',
  'src/app/sim/eggs-simulation-longue.spec.ts',
  'src/app/sim/feeding-anticipation-simulation-longue.spec.ts',
  'src/app/sim/feeding-simulation-longue.spec.ts',
  'src/app/sim/fin-rot-simulation-longue.spec.ts',
  'src/app/sim/flocking-simulation-longue.spec.ts',
  'src/app/sim/floor-dig-simulation-longue.spec.ts',
  'src/app/sim/food-ammonia.spec.ts',
  'src/app/sim/food-decay-simulation-longue.spec.ts',
  'src/app/sim/food-families-simulation-longue.spec.ts',
  'src/app/sim/frog-simulation-longue.spec.ts',
  'src/app/sim/fry-simulation-longue.spec.ts',
  'src/app/sim/fungus-simulation-longue.spec.ts',
  'src/app/sim/guppy-parade-simulation-longue.spec.ts',
  'src/app/sim/invertebrate-food.spec.ts',
  'src/app/sim/koi-simulation-longue.spec.ts',
  'src/app/sim/mortality-simulation-longue.spec.ts',
  'src/app/sim/newt-breath-simulation-longue.spec.ts',
  'src/app/sim/non-regression.spec.ts',
  'src/app/sim/otocinclus-repas-hors-centre.spec.ts',
  'src/app/sim/plant-growth-simulation-longue.spec.ts',
  'src/app/sim/plant-simulation-longue.spec.ts',
  'src/app/sim/pocket-exit-simulation-longue.spec.ts',
  'src/app/sim/pond-season-simulation-longue.spec.ts',
  'src/app/sim/population-simulation-longue.spec.ts',
  'src/app/sim/purchase-forecast-simulation-longue.spec.ts',
  'src/app/sim/quarantine-simulation-longue.spec.ts',
  'src/app/sim/recif-lot2.spec.ts',
  'src/app/sim/recif-lot3.spec.ts',
  'src/app/sim/save-simulation-longue.spec.ts',
  'src/app/sim/step-caracterisation.spec.ts',
  'src/app/sim/tank-resize-simulation-longue.spec.ts',
  'src/app/sim/trajectory-simulation-longue.spec.ts',
  'src/app/sim/triton.spec.ts',
  'src/app/sim/velvet-simulation-longue.spec.ts',
  'src/app/sim/water-conditioner-simulation-longue.spec.ts',
  'src/app/sim/water-history-simulation-longue.spec.ts',
  'src/app/sim/water-simulation-longue.spec.ts',
  'src/app/sim/wellbeing-simulation-longue.spec.ts',
  'src/app/sim/world-behavior-targets.spec.ts',
  'src/app/sim/world-bubble-nest-simulation-longue.spec.ts',
  'src/app/sim/world-feeder-eaufroide.spec.ts',
  'src/app/sim/world-feeder-graines-4-6.spec.ts',
  'src/app/sim/world-feeder-recif-graine-1.spec.ts',
  'src/app/sim/world-feeder-recif-graine-10.spec.ts',
  'src/app/sim/world-feeder-recif-graine-2.spec.ts',
  'src/app/sim/world-feeder-recif-graine-21.spec.ts',
  'src/app/sim/world-feeder-recif-graine-25.spec.ts',
  'src/app/sim/world-feeder-recif-graine-3.spec.ts',
  'src/app/sim/world-feeder-recif-graine-5.spec.ts',
  'src/app/sim/world-feeder-recif-graine-6.spec.ts',
  'src/app/sim/world-feeder.spec.ts',
  'src/app/sim/world-simulation-longue.spec.ts',
];

/** Programme TypeScript réduit à `sim/` de la passe sans couverture (relatif à `frontend/`). */
export const TSCONFIG_LONGUES = 'tsconfig.spec-longues.json';

/** Configuration Vitest de la passe sans couverture : ordre des specs (relatif à `frontend/`). */
export const CONFIG_LONGUES = 'vitest.longues.config.ts';

/** Specs à lancer en premier, de la plus longue à la moins longue (une à trois minutes en CI). */
export const PLUS_LONGUES = [
  'src/app/sim/world-feeder.spec.ts',
  'src/app/sim/world-feeder-graines-4-6.spec.ts',
  'src/app/sim/non-regression.spec.ts',
];

/** Copie de `files` avec celles de `PLUS_LONGUES` en tête, l'ordre des autres gardé. */
export function lesPlusLonguesDabord(files, pathOf) {
  const rank = (file) => {
    const index = PLUS_LONGUES.findIndex((spec) => pathOf(file).endsWith(`/${spec}`));
    return index === -1 ? PLUS_LONGUES.length : index;
  };
  return [...files].sort((a, b) => rank(a) - rank(b));
}

/**
 * Arguments de `ng` des deux passes pour la liste `specs` (chemins relatifs à `frontend/`) ;
 * lève une erreur si la liste est vide ou contient un doublon.
 */
export function passArgs(specs) {
  if (specs.length === 0) {
    throw new Error('tests-couverture : liste de specs sans couverture vide');
  }
  if (new Set(specs).size !== specs.length) {
    throw new Error('tests-couverture : spec en double dans la liste');
  }
  const base = ['test', '--watch=false'];
  return [
    [...base, '--coverage', ...specs.map((spec) => `--exclude=${spec}`)],
    [
      ...base,
      `--ts-config=${TSCONFIG_LONGUES}`,
      `--runner-config=${CONFIG_LONGUES}`,
      ...specs.map((spec) => `--include=${spec}`),
    ],
  ];
}

/** Specs `sim/world-feeder*.spec.ts` de `files` (chemins relatifs) absentes de `specs`. */
export function feederSpecsMissing(files, specs) {
  return files.filter(
    (file) => /^src\/app\/sim\/world-feeder[^/]*\.spec\.ts$/.test(file) && !specs.includes(file),
  );
}

/** Specs `sim/*-simulation-longue.spec.ts` de `files` (chemins relatifs) absentes de `specs`. */
export function longSpecsMissing(files, specs) {
  return files.filter(
    (file) =>
      /^src\/app\/sim\/[^/]+-simulation-longue\.spec\.ts$/.test(file) && !specs.includes(file),
  );
}

/** Specs de `specs` absentes du disque sous `root` (liste périmée après un renommage). */
export function missingSpecs(specs, root) {
  return specs.filter((spec) => !existsSync(join(root, spec)));
}

function main() {
  const missing = missingSpecs(SANS_COUVERTURE, ROOT);
  if (missing.length > 0) {
    console.error(`tests-couverture : specs introuvables : ${missing.join(', ')}`);
    process.exit(1);
  }
  for (const args of passArgs(SANS_COUVERTURE)) {
    const result = spawnSync('npx', ['ng', ...args], { cwd: ROOT, stdio: 'inherit' });
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
