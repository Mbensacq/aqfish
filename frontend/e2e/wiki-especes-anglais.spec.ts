import { expect, test } from '@playwright/test';

/**
 * Wiki des espèces en anglais (tranches 9 et 10 de #1028) : noms, cartel, statut légal et soins
 * traduits, recherche par le nom traduit, retour au français au choix. Simulation à l'arrêt (`vitesse=0`).
 */
test.describe('Wiki des espèces en anglais (#1069)', () => {
  test.use({ locale: 'en-US' });

  test('noms, cartel et recherche en anglais, sans erreur console', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(message.text());
      }
    });
    await page.addInitScript(() => {
      localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
      localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
    });
    await page.goto('/?seed=42&vitesse=0&environnement=bassin');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByRole('button', { name: 'Species wiki' }).click();
    const wiki = page.locator('#wiki-especes');

    // Recherche par le nom traduit : la liste n'affiche que des noms anglais.
    await wiki.getByRole('searchbox').fill('goldfish');
    const rouge = wiki.locator('[data-wiki-species="rouge"]');
    await expect(rouge).toBeVisible();
    await expect(rouge).toContainText('Goldfish');
    await expect(rouge).not.toContainText('Poisson rouge');

    // Fiche : nom et cartel anglais, aucun libellé français du cartel.
    await rouge.click();
    const sheet = wiki.locator('[data-wiki-sheet="rouge"]');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('h3')).toContainText('Goldfish');
    await expect(sheet.locator('[data-wiki-cartel]')).toContainText(/^Adult: .*recommended\.$/);
    await expect(sheet.locator('[data-wiki-cartel]')).not.toContainText(
      /Adulte|conseillés|recommandés/,
    );

    // Statut légal, comparaison avec le bac, alimentation et cohabitation (#1070).
    await expect(sheet.locator('[data-wiki-field="legal"] dd')).toContainText(
      'never release into the wild (OATA); to be checked with the DDPP',
    );
    await expect(sheet.locator('[data-wiki-compare="temperature"] dt')).toHaveText('Temperature');
    await expect(sheet.locator('[data-wiki-compare="temperature"] dd')).toContainText(
      /Tank: .* °C/,
    );
    await expect(sheet.locator('[data-wiki-feeding="foods"] dt')).toHaveText('Food');
    await expect(sheet.locator('[data-wiki-feeding="quantity"] dd')).toContainText(
      'what is eaten in about two minutes',
    );
    await expect(sheet.locator('[data-wiki-cohabitation]')).not.toContainText(
      /mangent|aucun conflit|eau froide/,
    );
    await expect(sheet).not.toContainText(/DDPP ;|Nourriture|Quantité prudente|Préférée/);
    expect(errors).toEqual([]);
  });

  test('néon : la nuance élevage et sauvages est en anglais, avec sa source (#1426)', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
      localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
    });
    await page.goto('/?seed=42&vitesse=0');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.getByRole('button', { name: 'Species wiki' }).click();
    const wiki = page.locator('#wiki-especes');
    await wiki.locator('[data-wiki-species="neon"]').click();
    const sheet = wiki.locator('[data-wiki-sheet="neon"]');
    await expect(sheet).toContainText('Farmed neons are more adaptable than wild ones');
    await expect(sheet).toContainText('Source: project documentation');
    await expect(sheet).not.toContainText('néons d’élevage');
  });
});
