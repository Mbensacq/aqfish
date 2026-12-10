import { expect, test } from '@playwright/test';

import { ouvrirReglages, titreCategorie } from './outils-panneau';

/**
 * Messages des produits de « Soins » en anglais (#1102) : charbon actif, régulateur de pH et
 * conditionneur ne laissent aucun mot français dans le message de traitement. Simulation à
 * l'arrêt, un seul test pour ne pas déplacer les parts de la CI (`docs/PIEGES.md`).
 */
const FRENCH = /charbon|filtre|Dose refusée|ajouté|Chlore|neutralisé|amorce|bactéries|attendre/i;

test.describe('Produits de soins en anglais (#1102)', () => {
  test.use({ locale: 'en-US' });

  test('charbon, pH et conditionneur : messages anglais', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
      localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
    });
    await page.goto('/?vitesse=0');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await ouvrirReglages(page, titreCategorie('soins'));
    const care = page;
    const message = page.locator('[data-treatment-message], [data-starter-message]').first();

    await care.getByRole('button', { name: 'Activated carbon in the filter' }).click();
    await expect(message).toContainText('Activated carbon in the filter');
    await expect(message).not.toContainText(FRENCH);

    await care.getByRole('button', { name: 'Lower the pH by one step' }).click();
    await expect(message).toContainText(/pH: \d+\.\d\./);
    await expect(message).not.toContainText(FRENCH);

    await care.getByRole('button', { name: 'Lower the pH by one step' }).click();
    await expect(message).toContainText('Dose refused');
    await expect(message).not.toContainText(FRENCH);

    await care.getByRole('button', { name: 'Add thiosulfate conditioner (chlorine)' }).click();
    await expect(message).not.toContainText(FRENCH);
    expect(errors).toEqual([]);
  });
});
