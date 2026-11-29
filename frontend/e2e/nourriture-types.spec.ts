import { expect, test } from '@playwright/test';

/**
 * Types de nourriture selon le régime (#892) : le panneau de nourrissage, à côté de
 * « Nourrir », propose paillettes, pastilles végétales et proies congelées ; tout se fait au
 * clavier, et le type choisi est celui des dépôts suivants (bouton et touche `G`).
 */
test.describe('Types de nourriture (#892)', () => {
  test('le panneau expose les trois types au clavier et le choix vaut pour les dépôts', async ({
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
    await expect(choices).toHaveCount(3);
    await expect(choices.nth(0)).toHaveAccessibleName(/Paillettes, pour les omnivores/);
    await expect(choices.nth(1)).toHaveAccessibleName(/Pastilles végétales, pour les herbivores/);
    await expect(choices.nth(2)).toHaveAccessibleName(/Proies congelées, pour les carnivores/);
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
    await expect(choices.nth(1)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(panel).toHaveCount(0);
    await expect(toggle).toHaveAccessibleName(/Type de nourriture : Pastilles végétales/);

    // Touche G : le dépôt est fait de pastilles.
    await page.keyboard.press('g');
    await expect(host).toHaveAttribute('data-aqfish-food-kinds', /paillettes:0;pastilles:[1-9]/);

    // Proies, puis le bouton « Nourrir » : les deux types coexistent.
    await toggle.click();
    await panel.getByRole('button', { name: /Proies congelées/ }).click();
    await page.getByRole('button', { name: /Nourrir.*touche G/ }).click();
    await expect(host).toHaveAttribute(
      'data-aqfish-food-kinds',
      /paillettes:0;pastilles:[1-9]\d*;proies:[1-9]/,
    );
    expect(errors).toEqual([]);
  });
});
