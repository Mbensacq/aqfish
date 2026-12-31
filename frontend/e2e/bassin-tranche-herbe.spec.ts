import { expect, test } from '@playwright/test';

import { decodePng } from './outils-pixels';

/**
 * Tranche d'herbe du bassin vu de côté (#1464) : la touffe du bord droit doit reposer sur du
 * sol. En descendant sous chacun de ses pixels, on atteint la pierre sans jamais traverser la
 * couleur du fond de la scène.
 */

const FOND = 0x141418;
const TOUFFE = new Set([0x4e9a4a, 0x8fd16a]);
const PIERRE = 0x6e6a63;
/** Berge droite du bassin vu de côté, en fraction de la largeur du canevas. */
const BERGE_DROITE = 0.81;

for (const saison of ['ete', 'hiver'] as const) {
  test(`Bassin vu de côté (${saison}) : la touffe du bord repose sur le sol`, async ({ page }) => {
    await page.goto(`/?capture=1&seed=42&environnement=bassin&camera=side&saison=${saison}`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

    const { width, height, rgba } = decodePng(await page.screenshot());
    const channels = rgba.length / (width * height);
    const color = (x: number, y: number) => {
      const i = (y * width + x) * channels;
      return (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
    };
    let tufts = 0;
    const floating: string[] = [];
    for (let x = Math.ceil(width * BERGE_DROITE); x < width; x++) {
      for (let y = 0; y < height; y++) {
        if (!TOUFFE.has(color(x, y))) continue;
        tufts++;
        let below = y + 1;
        while (below < height && color(x, below) !== PIERRE && color(x, below) !== FOND) below++;
        if (below === height || color(x, below) === FOND) floating.push(`${x},${y}`);
      }
    }
    expect(tufts).toBeGreaterThan(0);
    expect(floating).toEqual([]);
  });
}
