import { defineConfig, devices } from '@playwright/test';

/**
 * Deux projets :
 * - e2e      : tests de bout en bout (npm run e2e)
 * - captures : harnais de captures sous 5 angles (npm run captures), hors e2e
 *
 * Le rendu WebGL fonctionne sans GPU (rendu logiciel SwiftShader) : il est lent,
 * donc les délais sont larges, et les mesures de performance n'ont aucun sens ici.
 */
const PORT = Number(process.env['E2E_PORT'] ?? 4300);
const isCI = !!process.env['CI'];
const BASE_URL = `http://localhost:${PORT}`;

/**
 * Build déjà construit à servir (`E2E_DIST`, chemin relatif à `frontend/`) : la CI construit
 * l'application une fois et chaque part la sert avec `scripts/servir-dist.mjs`, au lieu de
 * recompiler avec `ng serve` sur chaque machine (docs/PIEGES.md, « CI e2e »). Sans
 * variable : `ng serve`, comme en local.
 */
const DIST = process.env['E2E_DIST'];
const SERVER_COMMAND = DIST
  ? `node scripts/servir-dist.mjs ${JSON.stringify(DIST)} ${PORT}`
  : `npx ng serve --port ${PORT}`;

/**
 * Stockage de départ de chaque test (#240, ADR 0072) : « Guide du débutant » déjà vu, pour
 * qu'il ne s'ouvre pas à la première visite par-dessus l'interface. `e2e/guide-debutant.spec.ts`
 * repart d'un stockage vide pour tester cette première visite. Clé et valeur :
 * `BEGINNER_GUIDE_STORAGE_KEY` et `BEGINNER_GUIDE_SEEN` (`ui/beginner-guide`).
 */
const STORAGE_STATE = {
  cookies: [],
  origins: [
    { origin: BASE_URL, localStorage: [{ name: 'aqfish.guide-debutant.v1', value: 'vu' }] },
  ],
};

/**
 * Délai global d'une exécution en CI, en minutes (#887, docs/PIEGES.md). Une part e2e
 * bloquée attendait le `timeout-minutes: 45` du job puis était annulée sans rapport ni nom
 * de test. Sous ce délai, Playwright s'arrête lui-même en erreur, le rapport HTML est publié
 * et `e2e/rapporteur-delai-global.ts` nomme le test en cours. 35 min : au-dessus des 30 min
 * qu'une part peut durer d'après `scripts/parts-e2e.test.mjs`, et ~10 min sous le délai du
 * job pour l'installation (npm ci, Chromium) ; `scripts/delai-global-e2e.test.mjs` vérifie
 * cette marge. Sans effet en local (`npm run verify` enchaîne toutes les parts).
 */
const GLOBAL_TIMEOUT_MINUTES = 35;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: isCI,
  globalTimeout: isCI ? GLOBAL_TIMEOUT_MINUTES * 60_000 : 0,
  retries: isCI ? 1 : 0,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 60_000 },
  // `list` en CI : durée de chaque test dans le journal de la part, pour rééquilibrer les
  // parts (#281, docs/PIEGES.md).
  // `e2e/rapporteur-delai-global.ts` : nomme le test en cours si le délai global est atteint.
  reporter: isCI
    ? [['github'], ['list'], ['html', { open: 'never' }], ['./e2e/rapporteur-delai-global.ts']]
    : [['list'], ['./e2e/rapporteur-delai-global.ts']],
  // Navigateur en français (#1010, ADR 0212) : l'interface suit la langue du navigateur, et les
  // tests comme les captures lisent l'interface de référence. Un test de l'anglais le dit :
  // `test.use({ locale: 'en-US' })`.
  // Service workers bloqués (#921, ADR 0213) : le worker du hors-ligne intercepterait les
  // requêtes avant `page.route` (refus du moteur, `blockEngine`) et garderait des fichiers d'un
  // test à l'autre. `e2e/hors-ligne.spec.ts` les autorise : `test.use({ serviceWorkers: 'allow' })`.
  use: {
    serviceWorkers: 'block',
    locale: 'fr-FR',
    baseURL: BASE_URL,
    storageState: STORAGE_STATE,
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'e2e',
      testIgnore: /captures\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'captures',
      testMatch: /captures\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
    },
  ],
  webServer: {
    command: SERVER_COMMAND,
    url: BASE_URL,
    reuseExistingServer: !isCI,
    timeout: 180_000,
  },
});
