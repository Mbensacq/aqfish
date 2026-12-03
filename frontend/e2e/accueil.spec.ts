import { expect, test, type Page } from '@playwright/test';

import { fenetreReglages, hostEl, toggle } from './outils-panneau';

/**
 * Accueil à deux portes et prise en main en trois bulles (#917, ADR 0210) : à la toute
 * première visite (stockage vide), l'accueil s'ouvre à la place du guide du débutant ; le
 * quitter lance les bulles, une seule fois ; au rechargement, on retrouve le bac laissé.
 * « Réglages » rouvre l'accueil, « Commandes » les bulles.
 *
 * Les autres fichiers démarrent avec le guide du débutant déjà vu (`playwright.config.ts`) :
 * ni accueil ni bulles n'y apparaissent.
 *
 * `ACCUEIL_SHOTS=<dossier>` : copie des captures dans ce dossier (pour les regarder).
 */

const welcome = (page: Page) => page.getByRole('dialog', { name: 'Bienvenue dans aqfish' });
const tour = (page: Page) => page.locator('[data-guided-tour]');
const guide = (page: Page) => page.getByRole('dialog', { name: 'Guide du débutant' });

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

async function reload(page: Page): Promise<void> {
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await expect(page.getByRole('button', { name: 'Wiki des espèces' })).toBeVisible();
}

async function shot(page: Page, name: string): Promise<void> {
  const path = test.info().outputPath(`${name}.png`);
  await page.screenshot({ path });
  await test.info().attach(name, { path, contentType: 'image/png' });
  const dir = process.env['ACCUEIL_SHOTS'];
  if (dir) {
    await page.screenshot({ path: `${dir}/${name}.png` });
  }
}

/** Passe les trois bulles une à une, au bouton. */
async function walkTour(page: Page): Promise<void> {
  for (const [index, id] of ['camera', 'animal', 'reglages'].entries()) {
    await expect(tour(page)).toHaveAttribute('data-tour-tip', id);
    await expect(tour(page)).toContainText(`${index + 1}/3`);
    await tour(page).locator('[data-tour-next]').click();
  }
  await expect(tour(page)).toHaveCount(0);
}

test.describe('première visite (#917)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('accueil, « Explorer un bac » sur le bassin, bulles, puis bac repris au rechargement', async ({
    page,
  }) => {
    const errors = await open(page);
    await expect(welcome(page)).toBeVisible();
    await expect(welcome(page)).toHaveAttribute('aria-modal', 'true');
    // L'accueil remplace le guide du débutant à la toute première visite.
    await expect(guide(page)).toHaveCount(0);
    await expect(welcome(page)).toBeFocused();
    await expect(welcome(page).locator('[data-welcome-door]')).toHaveCount(2);

    await welcome(page)
      .getByRole('button', { name: /Explorer un bac/ })
      .click();
    await expect(welcome(page).locator('[data-welcome-milieu]')).toHaveCount(5);
    await welcome(page).locator('[data-welcome-milieu="bassin"]').click();
    await expect(welcome(page)).toHaveCount(0);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'bassin');

    // Bulles non modales : le focus y va, le bac reste là.
    await expect(tour(page)).toBeFocused();
    await walkTour(page);

    await reload(page);
    await expect(welcome(page)).toHaveCount(0);
    await expect(tour(page)).toHaveCount(0);
    await expect(guide(page)).toHaveCount(0);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'bassin');
    expect(errors).toEqual([]);
  });

  test('bulles passées au clavier : elles ne reviennent pas, « Revoir la prise en main » les rouvre', async ({
    page,
  }) => {
    const errors = await open(page);
    await expect(welcome(page)).toBeVisible();
    // Échap : on explore le bac affiché.
    await page.keyboard.press('Escape');
    await expect(welcome(page)).toHaveCount(0);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'tropical');
    await expect(tour(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(tour(page)).toHaveCount(0);

    await reload(page);
    await expect(welcome(page)).toHaveCount(0);
    await expect(tour(page)).toHaveCount(0);

    await page.locator('[data-help-tour]').click();
    await expect(tour(page)).toHaveAttribute('data-tour-tip', 'camera');
    await tour(page).locator('[data-tour-skip]').click();
    await expect(tour(page)).toHaveCount(0);

    // L'accueil reste accessible depuis « Réglages », comme « À propos ».
    await toggle(page).click();
    await fenetreReglages(page).locator('[data-settings-welcome]').click();
    await expect(welcome(page)).toBeVisible();
    await expect(welcome(page).locator('[data-welcome-door]')).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test('bulles interrompues par un rechargement : elles reprennent', async ({ page }) => {
    const errors = await open(page);
    await welcome(page)
      .getByRole('button', { name: /Explorer un bac/ })
      .click();
    await welcome(page).locator('[data-welcome-milieu="tropical"]').click();
    await expect(tour(page)).toHaveAttribute('data-tour-tip', 'camera');
    await reload(page);
    await expect(welcome(page)).toHaveCount(0);
    await expect(tour(page)).toHaveAttribute('data-tour-tip', 'camera');
    expect(errors).toEqual([]);
  });

  test('« Préparer mon futur bac » ouvre le verdict « avant d’acheter », le fermer mène au bac', async ({
    page,
  }) => {
    const errors = await open(page);
    await welcome(page)
      .getByRole('button', { name: /Préparer mon futur bac/ })
      .click();
    const verdict = page.locator('[data-purchase-verdict]');
    await expect(verdict).toBeVisible();
    await expect(welcome(page)).toHaveCount(0);
    await verdict.locator('[data-purchase-close]').click();
    await expect(verdict).toHaveCount(0);
    await expect(tour(page)).toHaveAttribute('data-tour-tip', 'camera');
    expect(errors).toEqual([]);
  });
});

test.describe('captures de l’accueil (#917)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const viewport of [
    { name: 'pc', width: 1280, height: 720 },
    { name: 'tablette', width: 820, height: 1180 },
  ]) {
    test(`${viewport.name} ${viewport.width} × ${viewport.height} : accueil, milieux et première bulle`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const errors = await open(page);
      const box = await welcome(page).boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
      }
      await shot(page, `accueil-${viewport.name}`);
      await welcome(page)
        .getByRole('button', { name: /Explorer un bac/ })
        .click();
      await shot(page, `accueil-milieux-${viewport.name}`);
      await welcome(page).locator('[data-welcome-milieu="tropical"]').click();
      await expect(tour(page)).toBeVisible();
      // La bulle ne recouvre pas l'aide-mémoire « Commandes », déplié par défaut (#1004).
      const bubble = await tour(page).boundingBox();
      const help = await page.locator('app-commands-help .commands-help').boundingBox();
      expect(bubble).not.toBeNull();
      if (bubble && help) {
        const apart =
          bubble.x + bubble.width <= help.x ||
          help.x + help.width <= bubble.x ||
          bubble.y + bubble.height <= help.y ||
          help.y + help.height <= bubble.y;
        expect(apart).toBe(true);
      }
      await shot(page, `prise-en-main-${viewport.name}`);
      expect(errors).toEqual([]);
    });
  }
});
