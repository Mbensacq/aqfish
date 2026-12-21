import { expect, test, type Page } from '@playwright/test';

import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import { CLASSROOM_SCENARIOS, HEATER_FAILURE_SCENARIO } from '../src/app/sim/classroom-scenarios';
import { ICH_VISIBLE_AT } from '../src/app/sim/disease';
import { initialMaintenance, maintenanceDone } from '../src/app/sim/maintenance';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import type { MutableWaterState } from '../src/app/sim/water';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénarios « Trop de poissons » et « La panne de chauffage » (#1118, ADR 0214) : la liste du
 * guide les propose tous, « La panne de chauffage » se lance, avance quand on importe le bac tel
 * qu'il serait plus tard (piège du cycle 179), s'abandonne puis se relance depuis le début.
 */

const SAVE_KEY = 'aqfish.sauvegarde';
const SAVE_SECTION = 'Sauvegarde et partage';

const LAUNCH_LABELS: Readonly<Record<string, string>> = {
  'cycle-azote': 'Lancer « Le cycle de l’azote »',
  'trop-de-poissons': 'Lancer « Trop de poissons »',
  'panne-chauffage': 'Lancer « La panne de chauffage »',
  'plantes-nitrates': 'Lancer « Les plantes et les nitrates »',
  'ph-derive': 'Lancer « Le pH qui dérive »',
  'poisson-malade': 'Lancer « Le poisson malade »',
  'trop-de-lumiere': 'Lancer « Trop de lumière, trop d’algues »',
  'filtre-encrasse': 'Lancer « Le filtre encrassé »',
  'amorce-bacteries': 'Lancer « Un coup de pouce aux bactéries »',
  'partir-en-vacances': 'Lancer « Partir en vacances »',
  'nouvel-arrivant': 'Lancer « Un nouvel arrivant »',
  'trop-a-manger': 'Lancer « Trop à manger »',
  'roche-calcaire': 'Lancer « Une roche qui change l’eau »',
  'hiver-bassin': 'Lancer « L’hiver au bassin »',
  'courant-riviere': 'Lancer « Le courant de la rivière »',
  'oeufs-triton': 'Lancer « Les œufs du triton »',
  'canicule-bassin': 'Lancer « La canicule au bassin »',
  'nageoires-effilochees': 'Lancer « La nageoire qui s’effiloche »',
  'velours-dore': 'Lancer « Le velours n’est pas des points blancs »',
  'coton-blanc': 'Lancer « Le coton blanc »',
  'mue-des-crevettes': 'Lancer « La mue des crevettes »',
  'nid-de-bulles': 'Lancer « Le nid de bulles »',
  'eau-du-robinet': 'Lancer « L’eau du robinet »',
  hydropisie: 'Lancer « Le ventre gonflé »',
  alevins: 'Lancer « Les alevins cachés »',
  quarantaine: 'Lancer « La quarantaine du nouveau »',
  catappa: 'Lancer « La feuille de catappa »',
  'charbon-medicament': 'Lancer « Le charbon qui avale le médicament »',
  'ph-une-dose': 'Lancer « Le pH, une dose à la fois »',
  'vitre-tapotee': 'Lancer « Ne tapez pas sur la vitre »',
  'colonie-crevettes': 'Lancer « La colonie de crevettes cerises »',
  'bac-bouche': 'Lancer « Le bac qui se bouche, le siphon qui sauve »',
  'nettoyeurs-fond': 'Lancer « Les nettoyeurs du fond »',
  'recif-anemones': 'Lancer « Le récif et ses anémones »',
  'nuit-repos': 'Lancer « La nuit, le bac dort »',
  'bac-transfert': 'Lancer « Un bac de transfert pour l’achat »',
  'brouteur-plante': 'Lancer « Le brouteur et la plante fragile »',
  'filtre-robinet': 'Lancer « Le filtre qu’on ne rince pas au robinet »',
  'lampe-algues': 'Lancer « La lampe et les algues »',
  'distributeur-week-end': 'Lancer « Le distributeur qui part en week-end »',
  'eau-dure': 'Lancer « L’eau dure et les poissons d’eau douce »',
  'plantes-boivent-nitrates': 'Lancer « Les plantes qui boivent les nitrates »',
  'banc-seul': 'Lancer « Le banc qui se sent seul »',
  'qui-mange-qui': 'Lancer « Qui mange qui »',
  'chacun-son-regime': 'Lancer « Chacun son régime »',
  'poissons-rouges-etroit': 'Lancer « Les poissons rouges à l’étroit »',
};

/**
 * Bac de « La panne de chauffage » une demi-heure de jeu plus tard : eau à 17 °C, eau mesurée,
 * points blancs visibles sur trois poissons ; le chauffage est toujours en panne.
 */
function coldSickTank(): string {
  const world = scenarioStartWorld(HEATER_FAILURE_SCENARIO);
  world.tick = 60 * 1800;
  world.time = 1800;
  (world.water as MutableWaterState).temperature = 17;
  world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
  world.entities = world.entities.map((entity, index) =>
    index < 3 ? { ...entity, ich: ICH_VISIBLE_AT + 100 } : entity,
  );
  return serializeWorld(world, { ...DEFAULT_SAVE_SETTINGS, speed: 1 });
}

async function importTank(page: Page, text: string): Promise<void> {
  await ouvrirReglages(page, SAVE_SECTION);
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'scenario.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await fermerReglages(page);
}

async function openGuide(page: Page): Promise<void> {
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
}

test('liste des scénarios, lancement de « La panne de chauffage », abandon et reprise', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

  await openGuide(page);
  const buttons = page.locator('[data-guide-scenario]');
  await expect(buttons).toHaveCount(CLASSROOM_SCENARIOS.length);
  for (const scenario of CLASSROOM_SCENARIOS) {
    await expect(page.locator(`[data-guide-scenario="${scenario.id}"]`)).toHaveText(
      LAUNCH_LABELS[scenario.id],
    );
  }
  await page.locator('[data-guide-scenario="panne-chauffage"]').click();
  const panel = page.locator('[data-classroom-scenario]');
  // Au lancement, le bac en cours est enregistré une dernière fois, puis plus jamais réécrit.
  const saved = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
  expect(saved).not.toBeNull();
  await expect(panel).toContainText('Scénario : La panne de chauffage');
  await expect(panel).toHaveAttribute('data-step', 'cooling');
  await expect(panel).toHaveAttribute('data-done', '0');

  await importTank(page, coldSickTank());
  await expect(panel).toHaveAttribute('data-step', 'heater');
  await expect(panel).toHaveAttribute('data-done', '3');
  await expect(page.locator('[data-scenario-step="spots"]')).toHaveAttribute(
    'data-checked',
    'true',
  );
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    // L'import remet la vue par défaut : vue de côté pour la capture.
    await page.locator('[data-preset="side"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-panne-chauffage-side.png` });
  }

  // Abandon : le bac enregistré revient, sans scénario.
  await page.locator('[data-scenario-quit]').click();
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await expect(panel).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe(saved);

  // Reprise : relancé, le scénario repart de sa première consigne sur son bac de départ.
  await openGuide(page);
  await page.locator('[data-guide-scenario="panne-chauffage"]').click();
  await expect(panel).toHaveAttribute('data-step', 'cooling');
  await expect(panel).toHaveAttribute('data-done', '0');
  expect(errors).toEqual([]);
});
