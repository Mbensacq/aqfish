import { expect, test, type Page } from '@playwright/test';

import { PALETTE } from '../src/app/render/palette';
import { KEY_COMMAND_KEYS } from '../src/app/ui/commands-help/command-texts';
import { FR } from '../src/app/ui/i18n/catalog-fr';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Pluie dans le bassin (issue #106) : touche `R` et case « Pluie » du panneau, sans effet
 * sur le bac tropical ; `pluie=1` en capture, image déterministe ; aide-mémoire à jour.
 */

async function open(page: Page, search: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/${search}`);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

const host = (page: Page) => page.locator('app-aquarium-host');
const rainBox = (page: Page) =>
  page.locator('.control-panel__check[data-rain]').getByRole('checkbox');

/** Nombre de pixels de la capture d'écran exactement de la couleur `hex`. */
async function countColor(page: Page, png: Buffer, hex: string): Promise<number> {
  return page.evaluate(
    async ({ png, hex }) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
      if (!context) {
        throw new Error('Contexte 2D indisponible');
      }
      context.drawImage(bitmap, 0, 0);
      const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const wanted = parseInt(hex.slice(1), 16);
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) === wanted) {
          count++;
        }
      }
      return count;
    },
    { png: png.toString('base64'), hex },
  );
}

/**
 * Compare deux captures d'écran de même taille : pixels changés sur le fond (zone de la première
 * reliée à son coin haut gauche : la couleur seule ne suffit pas, les contours la partagent) et
 * pixels de la couleur `drop` posés sur l'herbe (couleur la plus fréquente après le fond).
 */
async function rainPixels(
  page: Page,
  dry: Buffer,
  wet: Buffer,
  drop: string,
): Promise<{ background: number; onLawn: number }> {
  return page.evaluate(
    async ({ images, drop }) => {
      const [before, after] = await Promise.all(
        images.map(async (png) => {
          const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
          const bitmap = await createImageBitmap(blob);
          const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
          if (!context) {
            throw new Error('Contexte 2D indisponible');
          }
          context.drawImage(bitmap, 0, 0);
          return context.getImageData(0, 0, bitmap.width, bitmap.height);
        }),
      );
      const { width } = before;
      const dryPixels = new Uint32Array(before.data.buffer);
      const wetPixels = new Uint32Array(after.data.buffer);
      const sky = dryPixels[0];
      const seen = new Uint8Array(dryPixels.length);
      const stack = [0];
      let background = 0;
      while (stack.length > 0) {
        const i = stack.pop()!;
        if (i < 0 || i >= dryPixels.length || seen[i] || dryPixels[i] !== sky) {
          continue;
        }
        seen[i] = 1;
        background += wetPixels[i] !== sky ? 1 : 0;
        stack.push(i - width, i + width);
        if (i % width > 0) {
          stack.push(i - 1);
        }
        if (i % width < width - 1) {
          stack.push(i + 1);
        }
      }
      const counts = new Map<number, number>();
      for (const pixel of dryPixels) {
        counts.set(pixel, (counts.get(pixel) ?? 0) + 1);
      }
      counts.delete(sky);
      const [lawn] = [...counts].sort((a, b) => b[1] - a[1])[0];
      const wanted = parseInt(drop.slice(1), 16);
      let onLawn = 0;
      for (let i = 0; i < dryPixels.length; i++) {
        const [r, g, b] = after.data.subarray(4 * i, 4 * i + 3);
        onLawn += dryPixels[i] === lawn && ((r << 16) | (g << 8) | b) === wanted ? 1 : 0;
      }
      return { background, onLawn };
    },
    { images: [dry.toString('base64'), wet.toString('base64')], drop },
  );
}

test.describe('Pluie (#106)', () => {
  test('bassin : touche R et case « Pluie » ; aide-mémoire avec la touche R', async ({ page }) => {
    // `seed=` : monde neuf, sans relire une sauvegarde d'un test précédent (docs/PIEGES.md).
    const errors = await open(page, '?seed=42&environnement=bassin');
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'false');
    await page.keyboard.press('r');
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'true');
    await ouvrirReglages(page, 'Affichage');
    await expect(rainBox(page)).toBeChecked();
    await rainBox(page).uncheck();
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'false');
    await rainBox(page).check();
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'true');
    // Majuscule aussi, focus hors du panneau (dans une case, la touche est laissée au navigateur).
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Shift+R');
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'false');
    await expect(rainBox(page)).not.toBeChecked();

    // Fenêtre refermée : « Commandes », replié le temps de la fenêtre (#722), est rendu.
    await fermerReglages(page);
    const row = page.locator('#aide-commandes [data-command="pluie"]');
    await expect(row.locator('kbd')).toHaveText('R');
    await expect(row.locator('dd')).toHaveText(FR[KEY_COMMAND_KEYS.pluie]);
    expect(errors).toEqual([]);
  });

  test('bac tropical : ni case « Pluie », ni effet de la touche R ; pluie=1 identique à l’octet', async ({
    page,
  }) => {
    const errors = await open(page, '?seed=42');
    await page.keyboard.press('r');
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'false');
    await ouvrirReglages(page, 'Affichage');
    await expect(page.locator('.control-panel')).toBeVisible();
    await expect(rainBox(page)).toHaveCount(0);

    await open(page, '?capture=1&seed=42&time=30');
    const dry = await page.screenshot({ animations: 'disabled' });
    await open(page, '?capture=1&seed=42&time=30&pluie=1');
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'false');
    const wet = await page.screenshot({ animations: 'disabled' });
    expect(wet.equals(dry), 'pluie=1 change le bac tropical').toBe(true);
    expect(errors).toEqual([]);
  });

  test('capture pluie=1 : ronds lisibles de dessus, même temps même image, autre temps autre image', async ({
    page,
  }) => {
    const errors = await open(page, '?capture=1&seed=42&time=30&environnement=bassin');
    const dry = await page.screenshot({ animations: 'disabled' });
    const base = '?capture=1&seed=42&environnement=bassin&pluie=1';
    await open(page, `${base}&time=30`);
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'true');
    const wet = await page.screenshot({ animations: 'disabled' });
    // Les ronds sont tracés en eau très claire, rare sur le bassin par beau temps.
    const before = await countColor(page, dry, PALETTE.eauTresClaire);
    const after = await countColor(page, wet, PALETTE.eauTresClaire);
    expect(after, `eau très claire : ${before} → ${after}`).toBeGreaterThan(before + 300);

    await open(page, `${base}&time=30`);
    expect((await page.screenshot({ animations: 'disabled' })).equals(wet)).toBe(true);
    await open(page, `${base}&time=30.5`);
    expect((await page.screenshot({ animations: 'disabled' })).equals(wet)).toBe(false);
    expect(errors).toEqual([]);
  });

  test('trois-quarts : ronds identifiables sur l’eau (eau très claire en hausse), image stable', async ({
    page,
  }) => {
    const base = '?capture=1&seed=42&time=30&environnement=bassin&camera=three-quarter';
    const errors = await open(page, base);
    const dry = await page.screenshot({ animations: 'disabled' });
    await open(page, `${base}&pluie=1`);
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'true');
    const wet = await page.screenshot({ animations: 'disabled' });
    const before = await countColor(page, dry, PALETTE.eauTresClaire);
    const after = await countColor(page, wet, PALETTE.eauTresClaire);
    expect(after, `eau très claire en trois-quarts : ${before} → ${after}`).toBeGreaterThan(
      before + 100,
    );
    await open(page, `${base}&pluie=1`);
    expect((await page.screenshot({ animations: 'disabled' })).equals(wet)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('trois-quarts : gouttes visibles sur l’herbe, aucune sur le fond (#128)', async ({
    page,
  }) => {
    const errors: string[] = [];
    for (const [seed, time] of [
      [42, 30],
      [7, 30],
      [42, 95.3],
    ]) {
      const base = `?capture=1&seed=${seed}&time=${time}&environnement=bassin&camera=three-quarter`;
      errors.push(...(await open(page, base)));
      const dry = await page.screenshot({ animations: 'disabled' });
      await open(page, `${base}&pluie=1`);
      const wet = await page.screenshot({ animations: 'disabled' });
      const rain = await rainPixels(page, dry, wet, PALETTE.eauTresClaire);
      const where = `graine ${seed}, ${time} s`;
      expect(rain.background, `pixels de fond changés (${where})`).toBe(0);
      // Aucun rond sur l'herbe : ces pixels sont des traits de gouttes.
      expect(rain.onLawn, `pixels de goutte sur l’herbe (${where})`).toBeGreaterThan(200);
    }
    expect(errors).toEqual([]);
  });

  test('rideau en fondu (#1417) : tourner la caméra sous la pluie puis revenir rend la même image', async ({
    page,
  }) => {
    const errors = await open(page, '?seed=42&environnement=bassin&vitesse=0');
    await page.keyboard.press('r');
    await expect(host(page)).toHaveAttribute('data-aqfish-rain', 'true');
    // Simulation à l'arrêt (vitesse=0) : seule la caméra change.
    const canvas = page.locator('app-aquarium-host canvas').first();
    const camera = () => host(page).getAttribute('data-aqfish-camera');
    // Panneaux posés sur le canevas cachés le temps de la capture : seul le rendu est comparé.
    const style =
      'body * { visibility: hidden !important } app-aquarium-host canvas { visibility: visible !important }';
    const shot = () => canvas.screenshot({ style });
    /** Attend deux captures identiques de suite : la caméra et le rendu sont posés. */
    const settled = async (): Promise<Buffer> => {
      let previous = await shot();
      await expect
        .poll(async () => {
          const next = await shot();
          const same = next.equals(previous);
          previous = next;
          return same;
        })
        .toBe(true);
      return previous;
    };

    await page.keyboard.press('5');
    const start = await settled();
    const home = await camera();
    await page.keyboard.press('1');
    await expect.poll(camera).not.toBe(home);
    await settled();

    // Du dessus vers l'horizontale, par petits pas : le seuil haut est franchi en route.
    const box = (await canvas.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    for (let step = 0; step < 6; step++) {
      const before = await camera();
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y - 20, { steps: 4 });
      await page.mouse.up();
      await expect.poll(camera).not.toBe(before);
    }

    await page.keyboard.press('5');
    await expect.poll(camera).toBe(home);
    await expect.poll(async () => (await shot()).equals(start)).toBe(true);
    expect(errors).toEqual([]);
  });
});
