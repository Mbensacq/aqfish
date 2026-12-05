import { expect, test, type Page } from '@playwright/test';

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
