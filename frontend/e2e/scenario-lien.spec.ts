import { expect, test, type Page } from '@playwright/test';

import { parseSaveWorlds } from '../src/app/sim/room-save';
import { serializeWorld } from '../src/app/sim/save';
import { DEFAULT_SAVE_SETTINGS } from '../src/app/sim/save-settings';
import { createDefaultWorld } from '../src/app/sim/world';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Ouvrir un scénario par un lien (#1119, ADR 0214) : `?scenario=<identifiant>` lance le scénario
 * au chargement, sans accueil par-dessus ; un identifiant inconnu affiche un message et le bac
 * habituel ; la sauvegarde locale existante n'est ni remplacée ni lue comme bac du scénario.
 */

const SAVE_KEY = 'aqfish.sauvegarde';
const GUIDE_KEY = 'aqfish.guide-debutant.v1';
/** Graine du bac enregistré : distincte de celle des bacs de départ des scénarios. */
const SAVED_SEED = 4242;

const host = (page: Page) => page.locator('app-aquarium-host');
const panel = (page: Page) => page.locator('[data-classroom-scenario]');
const unknown = (page: Page) => page.locator('[data-scenario-unknown]');

async function ready(page: Page): Promise<void> {
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
}

/** Graine du bac sélectionné dans la sauvegarde locale, `null` s'il n'y en a pas. */
async function savedSeed(page: Page): Promise<number | null> {
  const text = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
  if (text === null) {
    return null;
  }
  const result = parseSaveWorlds(text);
  return result.ok ? result.world.seed : null;
}

/** Enregistre un bac reconnaissable (graine `SAVED_SEED`) par « Importer ». */
async function saveKnownTank(page: Page): Promise<void> {
  await page.goto('/');
  await ready(page);
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'bac.json',
    mimeType: 'application/json',
    buffer: Buffer.from(serializeWorld(createDefaultWorld(SAVED_SEED), DEFAULT_SAVE_SETTINGS)),
  });
  await fermerReglages(page);
  // La graine affichée n'est publiée qu'au démarrage : on lit celle de la sauvegarde.
  await expect.poll(() => savedSeed(page)).toBe(SAVED_SEED);
}

test('première visite : le lien lance le scénario, sans accueil par-dessus', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=trop-de-poissons');
  await ready(page);
  await expect(panel(page)).toHaveAttribute('data-scenario', 'trop-de-poissons');
  await expect(panel(page)).toContainText('Scénario : Trop de poissons');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(unknown(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('identifiant inconnu : message clair, bac habituel, message refermable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((key) => localStorage.setItem(key, 'vu'), GUIDE_KEY);
  await saveKnownTank(page);

  await page.goto('/?scenario=maree-noire');
  await ready(page);
  await expect(unknown(page)).toContainText(
    'Le scénario « maree-noire » n’existe pas : votre bac habituel est affiché.',
  );
  await expect(panel(page)).toHaveCount(0);
  // Bac habituel : celui de la sauvegarde.
  await expect(host(page)).toHaveAttribute('data-aqfish-seed', String(SAVED_SEED));

  await page.locator('[data-scenario-unknown-close]').click();
  await expect(unknown(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('sauvegarde locale existante conservée : ni remplacée, ni bac du scénario', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((key) => localStorage.setItem(key, 'vu'), GUIDE_KEY);
  await saveKnownTank(page);

  await page.goto('/?scenario=panne-chauffage');
  await ready(page);
  await expect(panel(page)).toHaveAttribute('data-scenario', 'panne-chauffage');
  // Le bac affiché est celui du scénario (première consigne), la sauvegarde garde le bac
  // enregistré.
  await expect(panel(page)).toHaveAttribute('data-done', '0');
  const saved = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
  expect(await savedSeed(page)).toBe(SAVED_SEED);

  // Le scénario tourne sans réécrire la sauvegarde (onglet masqué : sauvegarde déclenchée).
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(500);
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe(saved);

  // « Quitter le scénario » : retour à l'adresse sans paramètre, sur le bac enregistré.
  await page.locator('[data-scenario-quit]').click();
  await ready(page);
  await expect(panel(page)).toHaveCount(0);
  await expect(host(page)).toHaveAttribute('data-aqfish-seed', String(SAVED_SEED));
  expect(new URL(page.url()).search).toBe('');
  expect(errors).toEqual([]);
});
