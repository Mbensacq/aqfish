import { expect, test, type Page } from '@playwright/test';
import { ouvrirReglages } from './outils-panneau';
import { canvasShot, decodePng } from './outils-pixels';
import {
  ANIMALERIE_FACE,
  ANIMALERIE_TROIS_QUARTS,
  ANIMALERIE_TROIS_QUARTS_POSITION,
} from './requetes-animalerie';

/**
 * Pièce de N bacs, lot 2b (#305) : catalogue « Bacs et meubles » des réglages. Ajouter une
 * commode et un bac posé dessus, recharger, les retrouver ; retirer un bac peuplé demande une
 * confirmation.
 *
 * Pages ouvertes sans `seed=` : la sauvegarde automatique doit être restaurée (l'URL prime).
 */

const hostEl = (page: Page) => page.locator('app-aquarium-host');
const catalog = (page: Page) => page.locator('[data-section="bacs-meubles"]');

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

async function openPanel(page: Page): Promise<void> {
  await ouvrirReglages(page, 'Bac et milieu');
  await expect(page.locator('section.control-panel')).toBeVisible();
}

async function showRoom(page: Page): Promise<void> {
  await page.getByRole('checkbox', { name: 'Afficher la pièce' }).check();
  await expect(hostEl(page)).toHaveAttribute('data-aqfish-room', 'true');
  await expect(catalog(page)).toBeVisible();
}

test.describe('Pièce de N bacs : bacs et meubles (#305)', () => {
  // Pièce dessinée : chaque image est lente sous le rendu logiciel des tests (cf. piece.spec).
  test.setTimeout(300_000);

  test('ajouter une commode et un bac posé dessus, recharger, les retrouver', async ({ page }) => {
    const errors = await open(page);
    await openPanel(page);
    // Vitesse 0 : seuls la commode et le bac changent l'image.
    await ouvrirReglages(page, 'Temps');
    await page.getByRole('slider', { name: 'Vitesse de la simulation' }).fill('0');
    await ouvrirReglages(page, 'Bac et milieu');
    await showRoom(page);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '1');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-supports', '0');

    await catalog(page).getByRole('button', { name: 'Commode' }).click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-supports', '1');
    await catalog(page).locator('[data-new-tank-support]').selectOption({ label: 'Commode 1' });
    await catalog(page).locator('[data-new-tank-size]').selectOption('petit');
    await catalog(page).getByRole('button', { name: 'Ajouter le bac' }).click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '2');
    await expect(catalog(page).locator('[data-room-tank="1"]')).toContainText(
      'posé sur Commode 1, vide',
    );
    // Un meuble qui porte un bac ne se retire pas.
    await expect(catalog(page).locator('[data-room-support="0"] button')).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '2');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-supports', '1');
    await openPanel(page);
    await expect(catalog(page).locator('[data-room-tank="1"]')).toContainText(
      'posé sur Commode 1, vide',
    );
    await expect(catalog(page).locator('[data-room-support="0"]')).toContainText('Commode 1');

    // Bac vide retiré aussitôt, puis la commode libérée aussi.
    await catalog(page).getByRole('button', { name: 'Retirer Bac tropical' }).click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '1');
    await catalog(page).getByRole('button', { name: 'Retirer Commode 1' }).click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-supports', '0');
    expect(errors).toEqual([]);
  });

  test('étagère d’animalerie : deux bacs sur deux niveaux, listés puis retirés (#419)', async ({
    page,
  }) => {
    const errors = await open(page);
    await openPanel(page);
    await ouvrirReglages(page, 'Temps');
    await page.getByRole('slider', { name: 'Vitesse de la simulation' }).fill('0');
    await ouvrirReglages(page, 'Bac et milieu');
    await showRoom(page);
    await catalog(page).getByRole('button', { name: 'Étagère d’animalerie' }).click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-supports', '1');
    const support = catalog(page).locator('[data-new-tank-support]');
    await support.selectOption({ label: 'Étagère d’animalerie 1' });
    await catalog(page).locator('[data-new-tank-size]').selectOption('moyen');
    // Un bac moyen par niveau : le premier en bas, le second au niveau suivant.
    for (const tanks of ['2', '3']) {
      await catalog(page).getByRole('button', { name: 'Ajouter le bac' }).click();
      await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', tanks);
    }
    await expect(catalog(page).locator('[data-room-tank="1"]')).toContainText(
      'posé sur Étagère d’animalerie 1, niveau 1',
    );
    await expect(catalog(page).locator('[data-room-tank="2"]')).toContainText(
      'posé sur Étagère d’animalerie 1, niveau 2',
    );
    await expect(catalog(page).locator('[data-room-support="0"] button')).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    // Liste des bacs : les deux bacs de l'étagère y figurent ; un bac posé n'est pas encore
    // sélectionnable (ADR 0075), le bac de départ reste affiché.
    const list = page.locator('[data-section="bacs"]');
    for (const id of ['1', '2']) {
      const button = list.locator(`[data-tank="${id}"] button`);
      await expect(button).toHaveAttribute('aria-disabled', 'true');
      await expect(button).toHaveAttribute('aria-label', /posé, pas encore sélectionnable/);
    }
    await expect(list.locator('[data-tank="0"] button')).toHaveAttribute('aria-pressed', 'true');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-selected-tank', '0');

    // Retirer les deux bacs, puis l'étagère libérée.
    for (const tanks of ['2', '1']) {
      await catalog(page).getByRole('button', { name: 'Retirer Bac tropical' }).first().click();
      await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', tanks);
    }
    await catalog(page).getByRole('button', { name: 'Retirer Étagère d’animalerie 1' }).click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-supports', '0');
    expect(errors).toEqual([]);
  });

  test('retirer un bac peuplé demande une confirmation', async ({ page }) => {
    const errors = await open(page);
    await openPanel(page);
    // Un bac récif peuplé, rangé quand on revient au bac tropical.
    const environment = page.getByRole('combobox', { name: 'Environnement', exact: true });
    await environment.selectOption('recif');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'recif');
    await environment.selectOption('tropical');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'tropical');
    await showRoom(page);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '2');

    const reef = catalog(page).locator('[data-room-tank]').filter({ hasText: 'rangé' });
    await expect(reef).toContainText('animaux');
    await reef.getByRole('button', { name: /^Retirer / }).click();
    // Rien n'est retiré avant la confirmation ; « Garder » l'annule.
    await expect(reef.getByRole('button', { name: /^Retirer avec \d+ animaux$/ })).toBeVisible();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '2');
    await reef.getByRole('button', { name: 'Garder' }).click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '2');

    await reef.getByRole('button', { name: /^Retirer / }).click();
    await reef.getByRole('button', { name: /^Retirer avec \d+ animaux$/ }).click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '1');
    expect(errors).toEqual([]);
  });
});

test.describe('Captures de l’étagère d’animalerie (#421)', () => {
  test.setTimeout(300_000);

  for (const [vue, query] of [
    ['trois quarts', ANIMALERIE_TROIS_QUARTS],
    ['face', ANIMALERIE_FACE],
  ] as const) {
    test(`vue de ${vue} : l’étagère et ses trois bacs sont chargés`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?capture=1&seed=42&camera=three-quarter&time=0&${query}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-supports', '1');
      // Le bac de départ et un bac par niveau : une entrée de `bacs=` sans place serait ignorée.
      await expect(hostEl(page)).toHaveAttribute('data-aqfish-room-tanks', '4');
      expect(errors).toEqual([]);
    });
  }

  test('vue de trois quarts : la caméra prend la pose demandée', async ({ page }) => {
    const { x, y, z } = ANIMALERIE_TROIS_QUARTS_POSITION;
    await page.goto(`/?capture=1&seed=42&camera=three-quarter&time=0&${ANIMALERIE_TROIS_QUARTS}`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    // Pose mal formée, repliée sur le préréglage ou ramenée dans la pièce : position différente.
    await expect(hostEl(page)).toHaveAttribute(
      'data-aqfish-camera',
      [x, y, z].map((value) => value.toFixed(3)).join(','),
    );
  });

  test('vue de trois quarts : les trois bacs sont entiers dans l’image', async ({ page }) => {
    await page.goto(`/?capture=1&seed=42&camera=three-quarter&time=0&${ANIMALERIE_TROIS_QUARTS}`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const { width, height, rgba } = decodePng(await canvasShot(page));
    // Teintes de l'eau des bacs : part de l'image (x0, y0, x1, y1, de 0 à 1) qui en contient.
    const eau = (x0: number, y0: number, x1: number, y1: number): number => {
      let count = 0;
      for (let y = Math.floor(y0 * height); y < Math.floor(y1 * height); y++) {
        for (let x = Math.floor(x0 * width); x < Math.floor(x1 * width); x++) {
          const i = 4 * (y * width + x);
          const color = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
          if (color === 0x1b5e5a || color === 0x2e8b7a) count++;
        }
      }
      return count;
    };
    // Aucun bac contre le bord droit, le haut ou le bas : rien n'est coupé.
    expect(eau(0.9, 0, 1, 1)).toBe(0);
    expect(eau(0, 0, 1, 0.05)).toBe(0);
    expect(eau(0, 0.95, 1, 1)).toBe(0);
    // Un bac par niveau, l'un au-dessus de l'autre, à droite du bac de départ.
    for (const [haut, bas] of [
      [0.1, 0.32],
      [0.38, 0.58],
      [0.62, 0.82],
    ]) {
      expect(eau(0.42, haut, 0.58, bas)).toBeGreaterThan(1000);
    }
  });
});
