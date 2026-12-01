import { expect, test } from '@playwright/test';

/**
 * Types de nourriture selon le régime (#892) et par famille (#943, #959) : le panneau de
 * nourrissage, à côté de « Nourrir », propose onze types en quatre familles (flottante ou
 * coulante, végétale, congelée ou vivante, spéciale invertébrés), chacun avec son cartel ; tout se fait au clavier,
 * et le type choisi est celui des dépôts suivants (bouton et touche `G`).
 */
test.describe('Types de nourriture (#892)', () => {
  test('le panneau expose les types par famille au clavier et le choix vaut pour les dépôts', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?vitesse=0');
    const host = page.locator('app-aquarium-host');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

    const toggle = page.locator('[data-food-kind-toggle]');
    await expect(toggle).toHaveAccessibleName(/Type de nourriture : Paillettes/);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    const panel = page.getByRole('group', { name: 'Type de nourriture' });
    const choices = panel.getByRole('button');
    await expect(choices).toHaveCount(11);
    await expect(choices.nth(0)).toHaveAccessibleName(/Paillettes, pour les omnivores/);
    await expect(choices.nth(2)).toHaveAccessibleName(/Pastilles végétales, pour les herbivores/);
    await expect(choices.nth(3)).toHaveAccessibleName(
      /Granulés coulants, pour les poissons de fond/,
    );
    await expect(choices.nth(8)).toHaveAccessibleName(/Proies congelées.*, pour les carnivores/);
    await expect(panel.getByRole('group', { name: 'Congelée ou vivante' })).toBeVisible();
    // Spéciale invertébrés (#959) : nourriture pour crevettes et complément calcium, groupés.
    const invertebrates = panel.getByRole('group', { name: 'Spéciale invertébrés' });
    await expect(invertebrates).toBeVisible();
    await expect(invertebrates.getByRole('button')).toHaveCount(2);
    await expect(choices.nth(9)).toHaveAccessibleName(
      /Nourriture pour crevettes, pour les crevettes/,
    );
    await expect(choices.nth(10)).toHaveAccessibleName(/Complément calcium, pour les escargots/);
    await expect(choices.nth(10)).toContainText('tient au fond');
    await expect(choices.nth(3)).toContainText('Coulent aussitôt');
    await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true');

    // Échap ferme et rend le focus au bouton.
    await choices.nth(1).focus();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(toggle).toBeFocused();

    // Au clavier : ouvrir, aller aux pastilles (Tab) et choisir (Espace).
    await page.keyboard.press('Enter');
    await expect(panel).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(choices.nth(2)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(panel).toHaveCount(0);
    await expect(toggle).toHaveAccessibleName(/Type de nourriture : Pastilles végétales/);

    // Touche G : le dépôt est fait de pastilles.
    await page.keyboard.press('g');
    await expect(host).toHaveAttribute(
      'data-aqfish-food-kinds',
      /paillettes:0;granules-flottants:0;pastilles:[1-9]/,
    );

    // Proies, puis le bouton « Nourrir » : les deux types coexistent.
    await toggle.click();
    await panel.getByRole('button', { name: /Proies congelées/ }).click();
    await page.getByRole('button', { name: /Nourrir.*touche G/ }).click();
    await expect(host).toHaveAttribute(
      'data-aqfish-food-kinds',
      /paillettes:0;granules-flottants:0;pastilles:[1-9]\d*;.*;proies:[1-9]/,
    );
    expect(errors).toEqual([]);
  });
  test('invertébrés (#959, QA) : calcium et nourriture pour crevettes se déposent (touche G), sans erreur', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?vitesse=0');
    const host = page.locator('app-aquarium-host');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const toggle = page.locator('[data-food-kind-toggle]');
    const panel = page.getByRole('group', { name: 'Type de nourriture' });

    await toggle.click();
    await panel.getByRole('button', { name: /Complément calcium/ }).click();
    await expect(toggle).toHaveAccessibleName(/Type de nourriture : Complément calcium/);
    await page.keyboard.press('g');
    await expect(host).toHaveAttribute('data-aqfish-food-kinds', /calcium:[1-9]/);

    await toggle.click();
    await panel.getByRole('button', { name: /Nourriture pour crevettes/ }).click();
    await page.keyboard.press('g');
    await expect(host).toHaveAttribute(
      'data-aqfish-food-kinds',
      /crevettes:[1-9]\d*;calcium:[1-9]/,
    );
    expect(errors).toEqual([]);
  });
});
