import { expect, test } from '@playwright/test';

/**
 * Scénario « Qui mange qui » (#1303, ADR 0214) : ouvert par son lien, il
 * part du bac tropical mûr, six néons et six crevettes cerises ; le panneau liste les quatre consignes dans
 * l'ordre, sans erreur de console. Dans le guide, il a son bouton de lancement et son aperçu ; le
 * bilan imprimable de la classe a sa ligne. Capture de trois quarts du panneau si `CAPTURE_DIR`
 * est donné.
 */

const ETAPES = ['observe', 'choose', 'wait', 'check'];

test('« Qui mange qui » : panneau et consignes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=qui-mange-qui&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'qui-mange-qui');
  await expect(panel).toContainText('Scénario : Qui mange qui');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Observer qui vit où');
  await expect(panel).toContainText('Lire l’avertissement et choisir les voisins');
  await expect(panel).toContainText('Laisser les nouveaux venus s’installer');
  await expect(panel).toContainText('Vérifier qu’aucun voisin n’en mange un autre');
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${captureDir}/scenario-qui-mange-qui-three-quarter.png`,
    });
  }
  expect(errors).toEqual([]);
});

test('guide : bouton de lancement, aperçu et ligne du bilan de la classe', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/?vitesse=0&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  const guide = page.locator('[data-beginner-guide]');
  await expect(guide).toBeVisible();

  await expect(guide.locator('[data-guide-scenario="qui-mange-qui"]')).toHaveText(
    'Lancer « Qui mange qui »',
  );
  const preview = guide.locator('[data-scenario-preview="qui-mange-qui"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « Qui mange qui »');
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText(
    'Néon (6), Crevette cerise (6)',
  );
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="qui-mange-qui"]')).toContainText(
    'Qui mange qui',
  );
  expect(errors).toEqual([]);
});

test('parcours : le xipho ne coche pas la consigne, des platys la cochent', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=qui-mange-qui&camera=three-quarter&vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await page.getByRole('button', { name: /Nourrir.*touche G/ }).click();
  await expect(panel).toHaveAttribute('data-step', ETAPES[1]);

  await page.locator('[data-wiki-toggle]').click();
  const add = page.getByRole('button', { name: 'Ajouter au bac' });
  const back = page.getByRole('button', { name: 'Retour à la liste' });
  await page.locator('[data-wiki-entry="xipho"], [data-wiki-species="xipho"]').first().click();
  await add.click();
  await expect(
    page
      .locator('[data-wiki-add-warning]')
      .filter({ hasText: 'déconseillés avec les crevettes cerises (prédateur)' }),
  ).toBeVisible();
  await expect(panel).toHaveAttribute('data-step', ETAPES[1]);
  await expect(panel).toHaveAttribute('data-done', '1');

  // Le mauvais voisin reste dans le bac : des platys seuls ne suffisent pas.
  await back.click();
  await page.locator('[data-wiki-entry="platy"], [data-wiki-species="platy"]').first().click();
  await add.click();
  await expect(panel).toHaveAttribute('data-step', ETAPES[1]);
  await expect(panel).toHaveAttribute('data-done', '1');
  expect(errors).toEqual([]);
});

test('parcours : des platys, voisins compatibles, cochent la consigne', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=qui-mange-qui&camera=three-quarter&vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await page.getByRole('button', { name: /Nourrir.*touche G/ }).click();
  await expect(panel).toHaveAttribute('data-step', ETAPES[1]);
  // La consigne ne promet aucun effectif : la condition compte les espèces (#1312).
  await expect(panel).toContainText('La consigne se coche dès le premier animal compatible');
  await expect(panel).not.toContainText(/3 poissons/);

  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-entry="platy"], [data-wiki-species="platy"]').first().click();
  await page.getByRole('button', { name: 'Ajouter au bac' }).click();
  await expect(panel).toHaveAttribute('data-step', ETAPES[2]);
  await expect(panel).toHaveAttribute('data-done', '2');
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« Who eats whom » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=qui-mange-qui');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: Who eats whom');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Watch who lives where');
    await expect(panel).toContainText('Read the warning and choose the neighbours');
    await expect(panel).toContainText('Let the newcomers settle in');
    await expect(panel).toContainText('Check that no neighbour eats another');
    expect(errors).toEqual([]);
  });
});
