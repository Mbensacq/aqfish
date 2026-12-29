import { expect, test, type Locator, type Page } from '@playwright/test';
import { fermerReglages, ouvrirReglages, passerEnModeDecor } from './outils-panneau';

/**
 * Wiki des espèces, lot 1/2 (issue #287) : ouvrir, chercher, ouvrir une fiche, ajouter une
 * espèce, fermer, à la souris puis au clavier, sans erreur console ; bouton « Wiki » libre et
 * sans chevauchement aux largeurs usuelles, police de la CI comprise (docs/PIEGES.md).
 * Paludarium : l'axolotl y est ajoutable (absent du bac par défaut, ADR 0065). Simulation à
 * l'arrêt dès t = 0 (`vitesse=0`).
 */

const toggle = (page: Page) => page.getByRole('button', { name: 'Wiki des espèces' });
const wiki = (page: Page) => page.locator('#wiki-especes');
const search = (page: Page) => wiki(page).getByRole('searchbox');
const list = (page: Page, part: 'present' | 'addable') =>
  wiki(page).locator(`[data-wiki-list="${part}"] [data-wiki-species]`);
const sheet = (page: Page) => wiki(page).locator('[data-wiki-sheet]');

async function open(
  page: Page,
  search = '?seed=42&vitesse=0&environnement=paludarium&population=triton:2',
) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  await page.goto(`/${search}`);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

async function ids(locator: Locator): Promise<(string | null)[]> {
  return locator.evaluateAll((els) => els.map((el) => el.getAttribute('data-wiki-species')));
}

test.describe('Wiki des espèces (#287)', () => {
  test('à la souris : ouvrir, chercher, fiche, ajouter, fermer', async ({ page }) => {
    const errors = await open(page);
    // Paludarium par défaut au-delà de sa capacité, et sous le volume minimal d'un axolotl
    // (ADR 0171) : en mode soins, l'ajout est refusé (#809) ; il se teste en mode décor.
    await passerEnModeDecor(page);
    await fermerReglages(page);
    await expect(wiki(page)).toHaveCount(0);
    await toggle(page).click();
    await expect(wiki(page)).toBeVisible();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    // « Commandes », ouvert par défaut sur bureau, est replié.
    await expect(page.locator('#aide-commandes')).toHaveCount(0);
    expect(await ids(list(page, 'present'))).toEqual(['grenouille', 'triton']);
    expect(await ids(list(page, 'addable'))).toEqual(['axolotl']);

    await search(page).fill('AMBYSTOMA');
    expect(await ids(list(page, 'present'))).toEqual([]);
    expect(await ids(list(page, 'addable'))).toEqual(['axolotl']);
    await search(page).fill('requin');
    await expect(wiki(page).getByText('Aucune espèce')).toHaveCount(2);
    await search(page).fill('');

    await list(page, 'addable').first().click();
    await expect(sheet(page)).toHaveAttribute('data-wiki-sheet', 'axolotl');
    await expect(sheet(page).locator('[data-wiki-field]')).toHaveCount(11);
    await expect(sheet(page).locator('[data-wiki-status]')).toHaveCount(11);
    await sheet(page).getByRole('button', { name: 'Ajouter au bac' }).click();
    await expect(page.locator('app-aquarium-host')).toHaveAttribute(
      'data-aqfish-population',
      /(^|,)axolotl:1(,|$)/,
    );
    // Avertissements d'ajout (#237) : axolotl déconseillé avec les sonneurs et les tritons.
    await expect(
      sheet(page).locator('[data-wiki-add-warning]', { hasText: 'déconseillés avec' }),
    ).toHaveCount(2);

    await sheet(page).getByRole('button', { name: 'Retour à la liste' }).click();
    expect(await ids(list(page, 'present'))).toEqual(['axolotl', 'grenouille', 'triton']);
    expect(await ids(list(page, 'addable'))).toEqual([]);
    await wiki(page).getByRole('button', { name: 'Fermer', exact: true }).click();
    await expect(wiki(page)).toHaveCount(0);
    await expect(toggle(page)).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('au clavier : Entrée ouvre, Tab cherche et choisit, Échap remonte puis ferme, focus hors du wiki compris', async ({
    page,
  }) => {
    const errors = await open(page);
    // Ajout de l'axolotl en mode décor, comme à la souris (capacité du paludarium, #809).
    await passerEnModeDecor(page);
    await fermerReglages(page);
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(wiki(page)).toBeVisible();
    // Bouton « Fermer », puis le champ de recherche.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(search(page)).toBeFocused();
    await page.keyboard.type('axolotl');
    await page.keyboard.press('Tab');
    await expect(list(page, 'addable').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(sheet(page)).toHaveAttribute('data-wiki-sheet', 'axolotl');
    const add = sheet(page).getByRole('button', { name: 'Ajouter au bac' });
    await add.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute(
      'data-aqfish-population',
      /(^|,)axolotl:1(,|$)/,
    );
    // Échap dans la fiche : retour à la liste, focus sur l'espèce quittée.
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
    await expect(wiki(page).locator('[data-wiki-species="axolotl"]')).toBeFocused();
    // Échap dans la liste : wiki fermé, focus rendu au bouton.
    await page.keyboard.press('Escape');
    await expect(wiki(page)).toHaveCount(0);
    await expect(toggle(page)).toBeFocused();

    // #289 : après un clic sur la scène (focus hors du wiki), Échap ferme encore la fiche,
    // puis le wiki. Clic à gauche du bac, sur le fond de la pièce.
    await page.keyboard.press('Enter');
    await list(page, 'present').first().click();
    await expect(sheet(page)).toHaveCount(1);
    await page.mouse.click(120, 400);
    await expect(wiki(page)).toBeVisible();
    expect(await page.evaluate(() => document.activeElement?.closest('#wiki-especes'))).toBeNull();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
    await page.mouse.click(120, 400);
    await page.keyboard.press('Escape');
    await expect(wiki(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  // Lot 2/2 (#291) : pages transversales au clavier, retour, Échap, bureau et téléphone ;
  // fiche avec comparaison, alimentation et cohabitation.
  // Un seul test, une étape par largeur : les parts de la CI restent stables (docs/PIEGES.md).
  test('pages « Produits » et « Maladies » au clavier, à 1280 et 390 px (#291)', async ({
    page,
  }) => {
    // Deux chargements de la scène : le double du délai par défaut.
    test.setTimeout(240_000);
    for (const viewport of [
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
    ]) {
      await test.step(`${viewport.width} px`, async () => {
        await page.setViewportSize(viewport);
        const errors = await open(page, '?seed=42&vitesse=0');
        await toggle(page).focus();
        await page.keyboard.press('Enter');
        const products = wiki(page).locator('[data-wiki-page="produits"]');
        const diseases = wiki(page).locator('[data-wiki-page="maladies"]');
        const view = wiki(page).locator('[data-wiki-page-view]');
        const back = wiki(page).getByRole('button', { name: 'Retour à la liste' });

        await products.focus();
        await page.keyboard.press('Enter');
        await expect(view).toHaveAttribute('data-wiki-page-view', 'produits');
        await expect(back).toBeFocused();
        await expect(view.getByText('pas un avis vétérinaire')).toBeVisible();
        // Échap : retour à la liste, focus sur la page quittée.
        await page.keyboard.press('Escape');
        await expect(view).toHaveCount(0);
        await expect(products).toBeFocused();

        await page.keyboard.press('Tab');
        await expect(diseases).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(view).toHaveAttribute('data-wiki-page-view', 'maladies');
        await expect(view.locator('[data-wiki-entry]').first()).toBeVisible();
        // Le panneau tient dans la fenêtre et défile jusqu'au bouton « Retour ».
        const box = await wiki(page).boundingBox();
        expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
        await back.scrollIntoViewIfNeeded();
        await expect(back).toBeInViewport();
        await back.focus();
        await page.keyboard.press('Enter');
        await expect(view).toHaveCount(0);
        await expect(diseases).toBeFocused();

        // Fiche du néon dans le bac tropical à 24 °C : dans la plage.
        await wiki(page).locator('[data-wiki-species="neon"]').focus();
        await page.keyboard.press('Enter');
        await expect(sheet(page).locator('[data-wiki-compare="temperature"]')).toHaveAttribute(
          'data-fit',
          'dans-la-plage',
        );
        // Dureté de l'eau du robinet du jeu (GH 10) : dans la plage du néon (#484).
        const hardness = sheet(page).locator('[data-wiki-compare="hardness"]');
        await expect(hardness).toHaveAttribute('data-fit', 'dans-la-plage');
        await expect(hardness).toContainText('Bac : 10,0 °dGH');
        // Une seule plage de dureté (#505) : « Plage », pas « Préférée ».
        await expect(hardness).toContainText('Plage : 1 – 12 °dGH');
        await expect(hardness).not.toContainText('Préférée');
        await expect(sheet(page).locator('[data-wiki-detail]')).toHaveCount(5);
        await expect(sheet(page).locator('[data-wiki-detail-status]')).toHaveCount(5);
        await expect(sheet(page).locator('[data-wiki-detail="lifespan"]')).toContainText('ans');
        await expect(sheet(page).locator('[data-wiki-feeding]')).toHaveCount(4);
        // Koï, axolotl, poisson rouge (#654) et white cloud (#1084).
        await expect(sheet(page).locator('[data-wiki-mate="avoid"]')).toHaveCount(4);
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await expect(wiki(page)).toHaveCount(0);
        await expect(toggle(page)).toBeFocused();
        expect(errors).toEqual([]);
      });
    }
  });

  test('ouvrir « Réglages » ferme le wiki, et inversement', async ({ page }) => {
    const errors = await open(page, '?seed=42&vitesse=0');
    await toggle(page).click();
    await expect(wiki(page)).toBeVisible();
    await ouvrirReglages(page, 'Bac et milieu');
    await expect(page.locator('.control-panel')).toBeVisible();
    await expect(wiki(page)).toHaveCount(0);
    // Fenêtre des réglages (#722) : modale, son fond couvre le bouton « Wiki » ; refermée, le
    // wiki se rouvre et « Réglages » reste fermé.
    await fermerReglages(page);
    await toggle(page).click();
    await expect(page.locator('.control-panel')).toHaveCount(0);
    await expect(wiki(page)).toBeVisible();
    expect(errors).toEqual([]);
  });

  // Le bouton « Wiki » change de place selon la largeur : il ne doit chevaucher aucun bouton
  // d'interface, ni la barre des vues, ni sortir de l'écran, avec la police de la CI aussi.
  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 900, height: 700 },
    { width: 768, height: 1024 },
    { width: 640, height: 800 },
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    test(`bouton « Wiki » libre à ${viewport.width} × ${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const errors = await open(page, '?seed=42&vitesse=0');
      for (const font of [null, 'DejaVu Sans']) {
        if (font !== null) {
          await page.addStyleTag({ content: `* { font-family: '${font}' !important; }` });
        }
        const problems = await toggle(page).evaluate((button) => {
          const r = button.getBoundingClientRect();
          const out: string[] = [];
          if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) {
            out.push('hors de l’écran');
          }
          const others = document.querySelectorAll<HTMLElement>(
            '.control-panel__toggle, .commands-help__toggle, .view-presets-bar, app-day-indicator > *',
          );
          for (const other of others) {
            const o = other.getBoundingClientRect();
            if (r.left < o.right && o.left < r.right && r.top < o.bottom && o.top < r.bottom) {
              out.push(`chevauche ${other.className || other.tagName}`);
            }
          }
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (!hit || !button.contains(hit)) {
            out.push('recouvert');
          }
          return out;
        });
        expect(problems, `police ${font ?? 'par défaut'}`).toEqual([]);
      }
      expect(errors).toEqual([]);
    });
  }
});

test.describe('Wiki des espèces : ligne « Comportement » (#427)', () => {
  test('gourami : la fiche porte la ligne, marquée approximation de jeu ; néon : aucune', async ({
    page,
  }) => {
    const errors = await open(page, '?seed=42&vitesse=0');
    await toggle(page).click();
    await expect(wiki(page)).toBeVisible();

    await search(page).fill('gourami');
    await wiki(page).locator('[data-wiki-species="gourami"]').first().click();
    await expect(sheet(page)).toHaveAttribute('data-wiki-sheet', 'gourami');
    const row = sheet(page).locator('[data-wiki-field="behavior"]');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Comportement');
    await expect(row).toContainText('territoire');
    await expect(row).toContainText(/approximation de jeu/i);

    await sheet(page).getByRole('button', { name: 'Retour à la liste' }).click();
    await search(page).fill('néon');
    await wiki(page).locator('[data-wiki-species="neon"]').first().click();
    await expect(sheet(page)).toHaveAttribute('data-wiki-sheet', 'neon');
    await expect(sheet(page).locator('[data-wiki-field="behavior"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('téléphone : le bouton « Pharmacie » passe sous la fiche ouverte (#772)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await open(page, '?seed=42&vitesse=0');
    const pharmacy = page.locator('[data-pharmacy-toggle]');
    await toggle(page).click();
    await wiki(page).locator('[data-wiki-species="neon"]').click();
    await expect(sheet(page)).toBeVisible();
    const button = (await pharmacy.boundingBox())!;
    const panel = (await wiki(page).boundingBox())!;
    // Les boîtes se recouvrent (le bouton est sous la zone du panneau) : c'est le panneau
    // qui est au premier plan, aux quatre coins et au centre du bouton.
    expect(button.y).toBeGreaterThan(panel.y);
    expect(button.y + button.height).toBeLessThan(panel.y + panel.height);
    const points = [
      [button.x + 2, button.y + 2],
      [button.x + button.width - 2, button.y + 2],
      [button.x + 2, button.y + button.height - 2],
      [button.x + button.width - 2, button.y + button.height - 2],
      [button.x + button.width / 2, button.y + button.height / 2],
    ];
    const onTop = await page.evaluate(
      (list) =>
        list.map(([x, y]) => document.elementFromPoint(x!, y!)?.closest('#wiki-especes') !== null),
      points,
    );
    expect(onTop).toEqual([true, true, true, true, true]);
    // Wiki refermé : le bouton revient au premier plan et s'ouvre au doigt comme à la souris.
    await wiki(page).getByRole('button', { name: 'Fermer' }).click();
    await expect(wiki(page)).toHaveCount(0);
    await pharmacy.click();
    await expect(pharmacy).toHaveAttribute('aria-expanded', 'true');
    expect(errors).toEqual([]);
  });
});

test.describe('Wiki des espèces : nature des notes (#1440)', () => {
  test('chirurgien : la mise en garde s’annonce et se distingue de l’encre ; néon : information', async ({
    page,
  }) => {
    const errors = await open(page, '?seed=42&vitesse=0&environnement=recif');
    await toggle(page).click();
    await wiki(page).locator('[data-wiki-species="chirurgien"]').first().click();
    const caution = sheet(page).locator('[data-wiki-note="caution"]');
    await expect(caution.locator('strong')).toHaveText('Mise en garde');
    const ink = await sheet(page).evaluate((element) => getComputedStyle(element).color);
    await expect(caution).not.toHaveCSS('color', ink);

    await page.goto('/?seed=42&vitesse=0');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await toggle(page).click();
    await wiki(page).locator('[data-wiki-species="neon"]').first().click();
    const information = sheet(page).locator('[data-wiki-note="information"]');
    await expect(information).toHaveCSS('color', ink);
    await expect(information.locator('strong')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
