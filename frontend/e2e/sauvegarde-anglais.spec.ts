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
});
