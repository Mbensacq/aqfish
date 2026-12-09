import { expect, test, type Page } from '@playwright/test';

import { ENVIRONMENT_TONES, PALETTE } from '../src/app/render/palette';
import { FOOD_PER_DROP } from '../src/app/sim/food';
import { SETTINGS_CATEGORIES } from '../src/app/ui/settings-window/settings-categories';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Environnements (issue #87) : choix entre le bac tropical, le bassin, le paludarium (#129),
 * le récif (#148) et le bac d'eau froide (#271) dans le panneau de contrôle, au clavier comme à la souris, lisible à 390 px ;
 * `environnement=` en capture.
 */

const hostEl = (page: Page) => page.locator('app-aquarium-host');
const toggle = (page: Page) => page.getByRole('button', { name: 'Réglages' });
const selector = (page: Page) => page.getByRole('combobox', { name: 'Environnement' });

async function open(page: Page, search: string): Promise<string[]> {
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

/** Nombre de pixels de chaque couleur `colors` dans une capture de la page. */
async function countColors(page: Page, colors: readonly string[]): Promise<number[]> {
  const png = (await page.screenshot({ animations: 'disabled' })).toString('base64');
  return page.evaluate(
    async ({ png, colors }) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
      if (!context) {
        throw new Error('Contexte 2D indisponible');
      }
      context.drawImage(bitmap, 0, 0);
      const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const counts = new Map(colors.map((c) => [c, 0]));
      for (let i = 0; i < data.length; i += 4) {
        const hex =
          '#' +
          [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
        const n = counts.get(hex);
        if (n !== undefined) {
          counts.set(hex, n + 1);
        }
      }
      return colors.map((c) => counts.get(c) ?? 0);
    },
    { png, colors },
  );
}

/** Altitude (Y) de la caméra exposée par l'hôte. */
async function cameraY(page: Page): Promise<number> {
  const raw = await hostEl(page).getAttribute('data-aqfish-camera');
  return Number(raw!.split(',')[1]);
}

test.describe('Environnement', () => {
  test('au clavier : Tab jusqu’à la liste, choix du bassin vu de dessus, puis retour', async ({
    page,
  }) => {
    const errors = await open(page, '?seed=42');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'tropical');
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(selector(page)).toHaveValue('tropical');
    // Fenêtre des réglages (#722) : le focus entre sur la catégorie « Bac et milieu » ; le
    // sélecteur est le premier contrôle de son contenu, après les autres catégories.
    await expect(page.locator('[data-settings-category="bac"]')).toBeFocused();
    for (let k = 1; k <= SETTINGS_CATEGORIES.length; k++) await page.keyboard.press('Tab');
    await expect(selector(page)).toBeFocused();
    // Flèche bas sur la liste fermée : option suivante (Chromium), sans souris.
    await page.keyboard.press('ArrowDown');
    await expect(selector(page)).toHaveValue('bassin');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'bassin');
    // Le bassin a ses koïs (#88), et seulement eux.
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', 'koi:3,rouge:0');
    // Vue par défaut du bassin : de dessus (bouton actif de la barre des vues).
    await expect(page.getByRole('button', { name: /^Vue de dessus/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect.poll(() => cameraY(page)).toBeGreaterThan(1);
    // Le monde tourne toujours, et le retour au bac rend ses poissons.
    const tick = Number(await hostEl(page).getAttribute('data-aqfish-tick'));
    await expect
      .poll(async () => Number(await hostEl(page).getAttribute('data-aqfish-tick')))
      .toBeGreaterThan(tick);
    await selector(page).selectOption('tropical');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'tropical');
    await expect(hostEl(page)).toHaveAttribute(
      'data-aqfish-population',
      'neon:12,guppy:6,corydora:6,rasbora:0,tetra:0,kuhli:0,gourami:0,platy:0,danio:0,ancistrus:0,otocinclus:0,braise:0,molly:0,miel:0,xipho:0,cerise:0,neritine:0',
    );
    expect(errors).toEqual([]);
  });

  test('à 390 px : liste entière dans le panneau, libellés lisibles', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await open(page, '?seed=42');
    await ouvrirReglages(page, 'Bac et milieu');
    const panel = (await page.locator('section.control-panel').boundingBox())!;
    const list = (await selector(page).boundingBox())!;
    expect(list.x).toBeGreaterThanOrEqual(panel.x);
    expect(list.x + list.width).toBeLessThanOrEqual(panel.x + panel.width);
    expect(list.x + list.width).toBeLessThanOrEqual(390);
    expect(list.height).toBeGreaterThanOrEqual(28);
    // Le texte de l'option choisie tient dans la liste (pas de libellé tronqué).
    await selector(page).selectOption('bassin');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'bassin');
    await selector(page).selectOption('tropical');
    const fits = await selector(page).evaluate(
      (el) => (el as HTMLSelectElement).scrollWidth <= (el as HTMLSelectElement).clientWidth,
    );
    expect(fits).toBe(true);
    expect(errors).toEqual([]);
  });

  test('capture environnement=bassin : vue de dessus par défaut, sans erreur', async ({ page }) => {
    const errors = await open(page, '?capture=1&seed=42&environnement=bassin');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'bassin');
    expect(await cameraY(page)).toBeGreaterThan(1);
    expect(errors).toEqual([]);
  });

  test('paludarium (#129) : choisi au panneau, sans axolotl (#271), deux grenouilles et aucun triton (#811), nourri sur l’eau seulement, gardé au rechargement', async ({
    page,
  }) => {
    // Sans `seed=` : la sauvegarde automatique restaure le monde au rechargement.
    const errors = await open(page, '');
    await ouvrirReglages(page, 'Bac et milieu');
    await selector(page).selectOption('paludarium');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'paludarium');
    await expect(hostEl(page)).toHaveAttribute(
      'data-aqfish-population',
      'axolotl:0,grenouille:2,triton:0',
    );
    // L'axolotl vit dans le bac d'eau froide depuis #271 : proposé ici, à zéro par défaut.
    await ouvrirReglages(page, 'Population');
    await expect(page.getByRole('spinbutton', { name: 'Nombre d’axolotls' })).toHaveValue('0');
    await expect(
      page.getByRole('spinbutton', { name: 'Nombre de sonneurs orientaux' }),
    ).toHaveValue('2');
    // Tritons proposés, plus peuplés d'office (capacité du paludarium, ADR 0173).
    await expect(
      page.getByRole('spinbutton', { name: 'Nombre de tritons à ventre de feu' }),
    ).toHaveValue('0');
    await expect(page.locator('[data-population-empty]')).toHaveCount(0);
    await fermerReglages(page);

    // Vue de dessus : la berge à gauche (−X), l'eau à droite (+X).
    await page.keyboard.press('1');
    await expect.poll(() => cameraY(page)).toBeGreaterThan(1);
    await page.waitForTimeout(800); // fin de la transition de caméra (0,5 s)
    const box = (await page.locator('canvas').first().boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.click(box.x + box.width * 0.38, y);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-food', '0');
    await page.mouse.click(box.x + box.width * 0.62, y);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-food', String(FOOD_PER_DROP));

    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'paludarium');
    expect(errors).toEqual([]);
  });

  test('capture environnement=paludarium : vue trois-quarts par défaut, sans erreur', async ({
    page,
  }) => {
    const errors = await open(page, '?capture=1&seed=42&environnement=paludarium');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'paludarium');
    // Trois-quarts : devant (+Z), à droite (+X), au-dessus du bac.
    const [x, y, z] = (await hostEl(page).getAttribute('data-aqfish-camera'))!
      .split(',')
      .map(Number);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0.6);
    expect(z).toBeGreaterThan(x);
    expect(errors).toEqual([]);
  });

  test('récif (#148) : choisi au panneau, poissons-clowns (#150), nourri, gardé au rechargement', async ({
    page,
  }) => {
    // Sans `seed=` : la sauvegarde automatique restaure le monde au rechargement.
    const errors = await open(page, '');
    await ouvrirReglages(page, 'Bac et milieu');
    await expect(selector(page).locator('option[value="recif"]')).toHaveText('Récif');
    await selector(page).selectOption('recif');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'recif');
    // Poissons-clowns (#150) et chirurgiens bleus (#151), espèces du récif.
    await expect(hostEl(page)).toHaveAttribute(
      'data-aqfish-population',
      'clown:3,chirurgien:4,chromis:0,gobie:0,gramma:0,crevette:0,blennie:0',
    );
    await expect(page.locator('[data-population-empty]')).toHaveCount(0);
    await fermerReglages(page);

    // Vue de dessus : un clic au centre dépose des granulés sur l'eau.
    await page.keyboard.press('1');
    await expect.poll(() => cameraY(page)).toBeGreaterThan(1);
    await page.waitForTimeout(800); // fin de la transition de caméra (0,5 s)
    const box = (await page.locator('canvas').first().boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-food', String(FOOD_PER_DROP));

    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'recif');
    expect(errors).toEqual([]);
  });

  test('bac d’eau froide (#271) : atteint en parcourant la liste, axolotls seuls, aucune erreur console', async ({
    page,
  }) => {
    // Sans `seed=` : la sauvegarde automatique restaure le monde au rechargement.
    const errors = await open(page, '');
    await ouvrirReglages(page, 'Bac et milieu');
    await expect(selector(page).locator('option')).toHaveText([
      'Bac tropical',
      'Bassin',
      'Paludarium',
      'Récif',
      'Bac d’eau froide',
    ]);
    // Chaque environnement, dans l'ordre de la liste, jusqu'au nouveau bac.
    for (const id of ['bassin', 'paludarium', 'recif', 'eaufroide']) {
      await selector(page).selectOption(id);
      await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', id);
    }
    // Poisson rouge (#862) et white cloud (#1084) proposés, absents de la population de départ.
    await expect(hostEl(page)).toHaveAttribute(
      'data-aqfish-population',
      'axolotl:2,rouge:0,nuage:0',
    );
    await ouvrirReglages(page, 'Population');
    await expect(page.getByRole('spinbutton', { name: 'Nombre d’axolotls' })).toHaveValue('2');
    await expect(page.locator('[data-mix-warning]')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'eaufroide');
    expect(errors).toEqual([]);
  });

  test('capture environnement=recif : vue trois-quarts, eau bleue des seuls tons du récif', async ({
    page,
  }) => {
    const tones = [ENVIRONMENT_TONES.eauRecif, ENVIRONMENT_TONES.eauRecifClaire];
    const errors = await open(page, '?capture=1&seed=42&environnement=recif');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'recif');
    await expect(hostEl(page)).toHaveAttribute(
      'data-aqfish-population',
      'clown:3,chirurgien:4,chromis:0,gobie:0,gramma:0,crevette:0,blennie:0',
    );
    // Trois-quarts : devant (+Z), à droite (+X), au-dessus du bac.
    const [x, y, z] = (await hostEl(page).getAttribute('data-aqfish-camera'))!
      .split(',')
      .map(Number);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0.6);
    expect(z).toBeGreaterThan(x);
    // Eau bleue (volume et surface) et sable blanc cassé, sans l'eau verte du bac tropical.
    const [body, surface, sand, tropicalWater] = await countColors(page, [
      ...tones,
      PALETTE.texteInterface,
      PALETTE.eauMoyenne,
    ]);
    expect(body).toBeGreaterThan(10_000);
    expect(surface).toBeGreaterThan(10_000);
    expect(sand).toBeGreaterThan(10_000);
    expect(tropicalWater).toBe(0);

    // Le bac tropical n'emploie jamais les tons du récif.
    await page.goto('/?capture=1&seed=42');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    expect(await countColors(page, tones)).toEqual([0, 0]);
    expect(errors).toEqual([]);
  });

  test('récif : coraux des quatre teintes, de profil et de dessus, sans filtre aussi (#149)', async ({
    page,
  }) => {
    // Couleurs de flanc (vues de profil) et claires (dessus, bouts des branches) des teintes.
    const hues = [
      [PALETTE.nenupharRose, PALETTE.axolotlRose],
      [PALETTE.tritonOrange, PALETTE.koiOrange],
      [ENVIRONMENT_TONES.corailViolet, ENVIRONMENT_TONES.corailVioletClair],
      [PALETTE.koiOr, PALETTE.poissonJaune],
    ];
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const query of ['', '&camera=top', '&camera=front', '&filtre=aucun']) {
      await page.goto(`/?capture=1&seed=42&environnement=recif${query}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      const counts = await countColors(page, hues.flat());
      for (let h = 0; h < hues.length; h++) {
        expect(counts[2 * h] + counts[2 * h + 1], `${query} : teinte ${h}`).toBeGreaterThan(150);
      }
    }
    // Les autres environnements n'emploient jamais le violet des coraux.
    const violets = [ENVIRONMENT_TONES.corailViolet, ENVIRONMENT_TONES.corailVioletClair];
    for (const env of ['tropical', 'bassin', 'paludarium']) {
      await page.goto(`/?capture=1&seed=42&environnement=${env}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      expect(await countColors(page, violets)).toEqual([0, 0]);
    }
    expect(errors).toEqual([]);
  });

  test('bassin : rotation, zoom, préréglages et allers-retours sans erreur (QA)', async ({
    page,
  }) => {
    const errors = await open(page, '?seed=7');
    await ouvrirReglages(page, 'Bac et milieu');
    await selector(page).selectOption('bassin');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'bassin');
    await fermerReglages(page);
    const canvas = (await page.locator('canvas').first().boundingBox())!;
    const cx = canvas.x + canvas.width / 2;
    const cy = canvas.y + canvas.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 120, cy + 40, { steps: 6 });
    await page.mouse.up();
    await page.mouse.wheel(0, -400);
    await page.mouse.wheel(0, 800);
    for (const key of ['1', '2', '3', '4', '5']) await page.keyboard.press(key);
    await ouvrirReglages(page, 'Bac et milieu');
    await selector(page).selectOption('tropical');
    await selector(page).selectOption('bassin');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', 'bassin');
    expect(errors).toEqual([]);
  });
});
