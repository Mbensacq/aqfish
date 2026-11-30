import { expect, test, type Page } from '@playwright/test';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Suivre un animal avec la caméra (issue #893) : bouton « Suivre » de la tuile Population et de
 * la fiche de l'espèce, au clavier ; « Arrêter de suivre », Échap et un geste sur la vue
 * libèrent la caméra, qui reste où elle est. Simulation à l'arrêt (`vitesse=0`) : l'animal ne
 * bouge pas, la cible de la caméra le rejoint et s'y arrête.
 */

const hostEl = (page: Page) => page.locator('app-aquarium-host');
const section = (page: Page) => page.locator('[data-section="population"]');
const badge = (page: Page) => page.locator('[data-follow-badge]');
const mood = (page: Page) => badge(page).locator('[data-follow-mood]');
const tileFollow = (page: Page) => section(page).locator('[data-follow-species="neon"]');

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  await page.goto('/?seed=42&vitesse=0&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

async function target(page: Page): Promise<number[]> {
  return ((await hostEl(page).getAttribute('data-aqfish-target')) ?? '').split(',').map(Number);
}

/** Distance entre deux points publiés. */
function gap(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Attend que la cible de la caméra ne bouge plus (lissage terminé), puis la renvoie. */
async function settledTarget(page: Page): Promise<number[]> {
  let previous = await target(page);
  await expect
    .poll(async () => {
      const current = await target(page);
      const moved = gap(current, previous);
      previous = current;
      return moved;
    })
    .toBeLessThan(1e-4);
  return previous;
}

test.describe('Suivre un animal avec la caméra (#893)', () => {
  test('tuile Population à la souris, puis Échap : la caméra rejoint le néon et y reste', async ({
    page,
  }) => {
    const errors = await open(page);
    const center = await target(page);
    await expect(badge(page)).toHaveCount(0);

    await ouvrirReglages(page, 'Population');
    await expect(tileFollow(page)).toHaveAccessibleName('Suivre un néon');
    await expect(tileFollow(page)).toHaveAttribute('aria-pressed', 'false');
    await tileFollow(page).click();
    await expect(tileFollow(page)).toHaveAttribute('aria-pressed', 'true');
    await fermerReglages(page);

    await expect(badge(page)).toContainText('Caméra : suit un néon');
    await expect(badge(page)).toHaveAttribute('data-follow-id', /^\d+$/);
    const followed = await settledTarget(page);
    expect(gap(followed, center)).toBeGreaterThan(0.02);

    await page.keyboard.press('Escape');
    await expect(badge(page)).toHaveCount(0);
    // Libérée : la caméra reste sur l'animal, sans retour au centre.
    expect(gap(await target(page), followed)).toBeLessThan(1e-4);
    expect(errors).toEqual([]);
  });

  test('au clavier depuis la fiche, puis un glisser sur la vue libère le suivi', async ({
    page,
  }) => {
    const errors = await open(page);
    await ouvrirReglages(page, 'Population');
    const toggle = section(page).getByRole('button', { name: 'Fiche : Néon' });
    await toggle.focus();
    await page.keyboard.press('Enter');
    const sheetFollow = section(page).locator('[data-sheet-follow]');
    await expect(sheetFollow).toHaveText('Suivre un néon');
    await sheetFollow.focus();
    await page.keyboard.press('Enter');
    await expect(badge(page)).toContainText('Caméra : suit un néon');
    await fermerReglages(page);
    await settledTarget(page);

    const box = (await page.locator('canvas').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(badge(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('« Arrêter de suivre » au clavier libère le suivi', async ({ page }) => {
    const errors = await open(page);
    await ouvrirReglages(page, 'Population');
    await tileFollow(page).focus();
    await page.keyboard.press('Enter');
    await fermerReglages(page);
    const stop = badge(page).getByRole('button', { name: 'Arrêter de suivre' });
    await stop.focus();
    await page.keyboard.press('Enter');
    await expect(badge(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('humeur (#909) : affichée avec son icône, mise à jour après un nourrissage', async ({
    page,
  }) => {
    const errors = await open(page);
    await ouvrirReglages(page, 'Population');
    await tileFollow(page).click();
    await fermerReglages(page);
    // Bac neuf, néon rassasié et en bonne santé, aucune nourriture : paisible.
    await expect(mood(page)).toHaveAttribute('data-mood', 'paisible');
    await expect(mood(page)).toContainText('Humeur : paisible');
    await expect(mood(page).getByRole('img', { name: 'Humeur : paisible' })).toBeVisible();

    // Nourrir (touche G) : des granulés dans l'eau, le néon devient curieux.
    await page.keyboard.press('g');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-food', /^[1-9]/);
    await expect(mood(page)).toHaveAttribute('data-mood', 'curieux');
    await expect(mood(page)).toContainText('Humeur : curieux');
    await expect(mood(page).getByRole('img', { name: 'Humeur : curieux' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
