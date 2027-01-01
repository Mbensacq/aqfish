import { expect, test, type Page } from '@playwright/test';

import { box, fenetreReglages, toggle } from './outils-panneau';

/**
 * Page « À propos » (issue #922) : ouverte depuis l'accueil (parcours « Mon premier
 * aquarium ») et depuis les réglages, lue comme un dialogue nommé, refermée au clavier avec le
 * focus rendu au bouton. Dans le wiki, la source d'une fiche est un lien.
 */

async function start(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
    localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
  });
  await page.goto('/?seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

async function expectAboutPage(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'À propos d’aqfish' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  for (const heading of [
    'Ce qu’est aqfish',
    'Comment il est fait',
    'D’où viennent les informations',
    'Licence',
    'Confidentialité',
    'Accessibilité',
  ]) {
    await expect(dialog.getByRole('heading', { name: heading })).toBeVisible();
  }
  await expect(dialog).toContainText('AGPL-3.0');
  await expect(dialog).toContainText('CC BY-SA 4.0');
  await expect(dialog).toContainText('aucune donnée');
  await expect(
    dialog.getByRole('link', { name: 'Licence des textes (CC BY-SA 4.0)' }),
  ).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr');
}

test('À propos depuis l’accueil : dialogue lisible, Échap rend le focus', async ({ page }) => {
  const errors = await start(page);
  const open = page.locator('[data-first-tank-about]');
  await open.focus();
  await page.keyboard.press('Enter');
  await expectAboutPage(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-about-page]')).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(errors).toEqual([]);
});

test('À propos depuis les réglages : au-dessus de la fenêtre, qui reste ouverte', async ({
  page,
}, testInfo) => {
  const errors = await start(page);
  await page.locator('.control-panel__toggle').click();
  const settings = page.locator('[data-settings-window]');
  await expect(settings).toBeVisible();
  const open = settings.getByRole('button', { name: 'À propos d’aqfish' });
  await open.click();
  await expectAboutPage(page);
  await page.screenshot({ path: testInfo.outputPath('a-propos.png') });
  // Échap ne ferme que la page « À propos » : les réglages restent ouverts.
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-about-page]')).toHaveCount(0);
  await expect(settings).toBeVisible();
  await expect(open).toBeFocused();
  expect(errors).toEqual([]);
});

/**
 * En-tête des réglages (#1484) : titre, liens et « × » sur une ligne, séparés d'au moins 4 px.
 * 667 × 375 : plus petite largeur de la disposition de bureau, 320 px : plus petit téléphone.
 */
for (const { width, height } of [
  { width: 1280, height: 720 },
  { width: 667, height: 375 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
]) {
  for (const lang of ['fr', 'en']) {
    test(`${width} × ${height} (${lang}) : en-tête des réglages sur une ligne`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(`/?seed=42&vitesse=0&lang=${lang}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await toggle(page).click();
      const settings = fenetreReglages(page);
      const side = settings.locator('.settings-window__side');
      const items = ['#fenetre-reglages-titre', '[data-settings-about]', '[data-settings-welcome]'];
      for (const selector of items) {
        // Une boîte de texte par ligne : deux lignes donneraient deux ordonnées.
        const lines = await settings.locator(selector).evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
        });
        expect(lines, selector).toBe(1);
      }
      const boxes = [];
      for (const selector of [...items, '[data-settings-close]']) {
        boxes.push(await box(settings.locator(selector)));
      }
      const gaps = boxes.slice(1).map((b, i) => b.x - (boxes[i].x + boxes[i].width));
      expect(Math.min(...gaps), `écarts ${gaps.join(', ')}`).toBeGreaterThanOrEqual(4);
      const overflow = await side.evaluate((element) => element.scrollWidth - element.clientWidth);
      expect(overflow).toBe(0);
    });
  }
}

test('640 × 480 : la colonne de contenu, réduite de 40 px, ne déborde dans aucune catégorie', async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 480 });
  await page.goto('/?seed=42&vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await toggle(page).click();
  const settings = fenetreReglages(page);
  const content = settings.locator('.settings-window__content');
  await expect(content).toBeVisible();
  const categories = await settings.locator('[data-settings-category]').all();
  expect(categories.length).toBeGreaterThan(0);
  for (const category of categories) {
    const id = (await category.getAttribute('data-settings-category')) ?? '';
    await category.click();
    await expect(content).toHaveAttribute('data-settings-content', id);
    const overflow = await content.evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(overflow, id).toBeLessThanOrEqual(0);
  }
});

test('wiki : la source d’une fiche est un lien, sinon « Approximation de jeu »', async ({
  page,
}) => {
  const errors = await start(page);
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-species="neon"]').click();
  const statuses = page.locator('[data-wiki-status]');
  expect(await statuses.count()).toBeGreaterThan(0);
  for (const status of await statuses.all()) {
    await expect(status).toHaveText(/^(Source : .+|Approximation de jeu)$/);
  }
  const temperature = page.locator('[data-wiki-field="temperatureTolerated"] [data-wiki-status]');
  await expect(temperature.getByRole('link', { name: 'documentation du projet' })).toHaveAttribute(
    'href',
    'https://github.com/Mbensacq/aqfish/blob/main/docs/SOINS.md',
  );
  expect(errors).toEqual([]);
});

test.describe('navigateur en anglais', () => {
  test.use({ locale: 'en-US' });

  test('À propos en anglais : titres, licences, aucun libellé français', async ({ page }) => {
    await start(page);
    await page.locator('button[aria-controls="fenetre-reglages"]').click();
    await page.locator('[data-settings-about]').click();
    const dialog = page.getByRole('dialog', { name: 'About aqfish' });
    await expect(dialog).toBeVisible();
    for (const heading of [
      'What aqfish is',
      'How it is made',
      'Licence',
      'Privacy',
      'Accessibility',
    ]) {
      await expect(dialog.getByRole('heading', { name: heading })).toBeVisible();
    }
    await expect(dialog).toContainText('AGPL-3.0');
    await expect(dialog).toContainText('collects no data');
    for (const french of ['À propos', 'Ce qu’est', 'Confidentialité', 'aucune donnée']) {
      await expect(dialog).not.toContainText(french);
    }
  });

  test('Wiki des espèces en anglais : titre, recherche, comparaison, aucun libellé français', async ({
    page,
  }) => {
    const errors = await start(page);
    await page.locator('[data-wiki-toggle]').click();
    const panel = page.locator('#wiki-especes');
    await expect(panel.getByRole('heading', { name: 'Species wiki' })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Close' })).toBeVisible();
    await panel.locator('[data-wiki-species="neon"]').click();
    await expect(panel).toContainText('Compared with the tank');
    for (const french of ['Wiki des espèces', 'Fermer', 'Comparaison avec le bac']) {
      await expect(panel).not.toContainText(french);
    }
    expect(errors).toEqual([]);
  });
});
