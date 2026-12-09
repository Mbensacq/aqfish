import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { SAVE_FORMAT } from '../src/app/sim/save';
import { ouvrirReglages, titreCategorie } from './outils-panneau';

/**
 * Sauvegardes refusées en anglais (tranche 12 de #1028) : un fichier retouché à la main est refusé
 * avec une raison sans mot français, le bac reste inchangé. Simulation à l'arrêt (`vitesse=0`).
 */
test.describe('Import refusé en anglais (#1081)', () => {
  test.use({ locale: 'en-US' });

  test('version inconnue et champ invalide : raison anglaise, bac inchangé', async ({ page }) => {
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
    const input = page.locator('[data-section="sauvegarde"] input[type="file"]');
    const host = page.locator('app-aquarium-host');
    const before = await host.getAttribute('data-aqfish-population');
    const file = (name: string, doc: unknown) => ({
      name,
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(doc), 'utf8'),
    });

    await input.setInputFiles(file('version.json', { format: SAVE_FORMAT, schema: 99 }));
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('Import refused: unknown save version (99');
    await expect(alert).not.toContainText(/version de sauvegarde|inconnue|refusé/);

    await input.setInputFiles(
      file('dimensions.json', {
        format: SAVE_FORMAT,
        schema: 1,
        dimensions: { width: 'large', height: 1, depth: 1 },
      }),
    );
    await expect(alert).toContainText('Import refused:');
    await expect(alert).not.toContainText(/doit|être|inconnue|refusé|hors/);

    await expect(host).toHaveAttribute('data-aqfish-population', before ?? '');
    expect(errors).toEqual([]);
  });

  test('poisson corrompu dans une sauvegarde exportée : raison anglaise, bac inchangé (#1088)', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
      localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
    });
    await page.goto('/?vitesse=0');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, titreCategorie('sauvegarde'));
    const section = page.locator('[data-section="sauvegarde"]');
    const host = page.locator('app-aquarium-host');
    const before = await host.getAttribute('data-aqfish-population');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      section.getByRole('button', { name: 'Export' }).click(),
    ]);
    const doc = JSON.parse(readFileSync((await download.path())!, 'utf8')) as {
      selectedTankId: number;
      tanks: { id: number; world: { fish: Record<string, unknown>[] } }[];
    };
    const tank = doc.tanks.find((t) => t.id === doc.selectedTankId)!;
    expect(tank.world.fish.length).toBeGreaterThan(0);
    // Un poisson qui n'est plus un objet, puis un poisson dont l'espèce est inconnue.
    const corrupt = (fish: unknown): Buffer => {
      tank.world.fish[0] = fish as Record<string, unknown>;
      return Buffer.from(JSON.stringify(doc), 'utf8');
    };
    const input = section.locator('input[type="file"]');
    const alert = page.getByRole('alert');

    await input.setInputFiles({
      name: 'poisson-objet.json',
      mimeType: 'application/json',
      buffer: corrupt(7),
    });
    await expect(alert).toContainText('Import refused:');
    await expect(alert).toContainText('fish 0');
    await expect(alert).not.toContainText(/poisson|doit|être|objet|refusé/);

    await input.setInputFiles({
      name: 'poisson-espece.json',
      mimeType: 'application/json',
      buffer: corrupt({ id: 1, species: 'licorne' }),
    });
    await expect(alert).toContainText('Import refused:');
    await expect(alert).not.toContainText(/poisson|doit|être|inconnue|refusé|espèce/);

    await expect(host).toHaveAttribute('data-aqfish-population', before ?? '');
    expect(errors).toEqual([]);
  });
});
