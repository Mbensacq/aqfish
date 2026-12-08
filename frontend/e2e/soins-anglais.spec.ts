import { expect, test, type Page } from '@playwright/test';

import { createDayClock } from '../src/app/sim/daylight';
import { serializeWorld } from '../src/app/sim/save';
import { createWorld, infectWorldInPlace } from '../src/app/sim/world';
import type { MutableWorld } from '../src/app/sim/world-types';
import { ouvrirReglages, titreCategorie } from './outils-panneau';

/**
 * Gestes de soin refusés en anglais (tranche 13 de #1028) : avec un amphibien, le sel, le
 * médicament et la chaleur sont refusés par un message sans mot français, noms d'espèces
 * compris, et le lien du wiki reste cliquable. Simulation à l'arrêt, un seul test pour ne pas
 * déplacer les parts de la CI (`docs/PIEGES.md`).
 */
const FRENCH = /refusé|toxique|amphibiens|Chaleur|Sel |Médicament|Produits et traitements/;

async function importWorld(page: Page, world: MutableWorld): Promise<void> {
  const text = serializeWorld(world, { speed: 0, clock: createDayClock(12, 1200, true) });
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'soins.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
}

test.describe('Soins des points blancs en anglais (#1082)', () => {
  test.use({ locale: 'en-US' });

  test('traitement dangereux : messages anglais, lien du wiki conservé', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
      localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
    });
    await page.goto('/?vitesse=0');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await ouvrirReglages(page, titreCategorie('sauvegarde'));
    const world: MutableWorld = createWorld(42, [
      { species: 'neon', count: 4 },
      { species: 'axolotl', count: 1 },
    ]);
    world.careMode = 'soins';
    infectWorldInPlace(world);
    await importWorld(page, world);
    await ouvrirReglages(page, titreCategorie('soins'));
    const care = page.locator('[data-section="soins"]');
    await expect(care).toBeVisible();
    const message = care.locator('[data-treatment-message]');

    await care.getByRole('button', { name: 'Add 1 g/L of salt' }).click();
    await expect(message).toContainText('Salt refused: toxic to amphibians');
    await expect(message).not.toContainText(FRENCH);
    await expect(message).toHaveClass(/control-panel__message--error/);
    await expect(message.locator('[data-products-link]')).toHaveText('Products and treatments');

    await care.getByRole('button', { name: 'Add 1 dose of medication' }).click();
    await expect(message).toContainText('Medication refused: toxic to amphibians');
    await expect(message).not.toContainText(FRENCH);

    await care.getByRole('button', { name: 'Raise the heater by 1 °C' }).click();
    await expect(message).toContainText('Heat refused');
    await expect(message).not.toContainText(FRENCH);
    expect(errors).toEqual([]);
  });
});
