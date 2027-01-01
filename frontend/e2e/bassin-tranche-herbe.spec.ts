import { expect, test } from '@playwright/test';

import { decodePng } from './outils-pixels';

/**
 * Tranche d'herbe du bassin vu de côté (#1464) : une touffe de la berge doit reposer sur du sol.
 * En descendant sous chacun de ses pixels, on atteint la terre sans jamais traverser la couleur du
 * fond de la scène. Depuis #1476, la coupe passe au ras de l'eau : la touffe visible est à gauche.
 */

const FOND = 0x141418;
/** `koiNoir` : presque le fond de la scène, teinte des pierres à l'ombre. */
const NOIR_VOISIN = 0x1c1c22;
const TOUFFE = new Set([0x4e9a4a, 0x8fd16a]);
const TERRE = 0x86765b;
/** Fin de la berge gauche du bassin vu de côté, en fraction de la largeur du canevas. */
const BERGE_GAUCHE = 0.25;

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
    for (let x = 0; x < width * BERGE_GAUCHE; x++) {
      for (let y = 0; y < height; y++) {
        if (!TOUFFE.has(color(x, y))) continue;
        tufts++;
        let below = y + 1;
        while (below < height && color(x, below) !== TERRE && color(x, below) !== FOND) below++;
        if (below === height || color(x, below) === FOND) floating.push(`${x},${y}`);
      }
    }
    expect(tufts).toBeGreaterThan(0);
    expect(floating).toEqual([]);
  });
}

test('Bassin vu de côté : berge, pierres et eau d’un seul tenant, terre continue dessous (#1476)', async ({
  page,
}) => {
  await page.goto('/?capture=1&seed=42&environnement=bassin&camera=side');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

  const { width, height, rgba } = decodePng(await page.screenshot());
  const channels = rgba.length / (width * height);
  const color = (x: number, y: number) => {
    const i = (y * width + x) * channels;
    return (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
  };
  const rows = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => color(x, y)),
  );
  // Bas de la tranche : une seule bande de terre, d'un bord à l'autre de la berge.
  const bottom = rows.findLastIndex((row) => row.includes(TERRE));
  const first = rows[bottom].indexOf(TERRE);
  const last = rows[bottom].lastIndexOf(TERRE);
  expect(last - first).toBeGreaterThan(width / 2);
  expect(new Set(rows[bottom].slice(first, last + 1))).toEqual(new Set([TERRE]));
  // À hauteur de l'eau libre, aucun pixel du fond de la scène (ni du noir voisin) entre les bords.
  const middle = rows[Math.round(height / 2) - 20].slice(first, last + 1);
  expect(middle.filter((c) => c === FOND || c === NOIR_VOISIN)).toEqual([]);
});

const AUTRES_COUPES = [
  { nom: 'de face', requete: 'camera=front' },
  { nom: 'ovale de côté', requete: 'camera=side&forme=ovale' },
  { nom: 'haricot de côté', requete: 'camera=side&forme=haricot' },
] as const;

for (const { nom, requete } of AUTRES_COUPES) {
  test(`Bassin ${nom} : terre continue sous l’eau, sans bande du fond (#1476)`, async ({
    page,
  }) => {
    await page.goto(`/?capture=1&seed=42&environnement=bassin&${requete}`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

    const { width, height, rgba } = decodePng(await page.screenshot());
    const channels = rgba.length / (width * height);
    const rows = Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => {
        const i = (y * width + x) * channels;
        return (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
      }),
    );
    const bottom = rows.findLastIndex((row) => row.includes(TERRE));
    expect(bottom).toBeGreaterThan(0);
    const first = rows[bottom].indexOf(TERRE);
    const last = rows[bottom].lastIndexOf(TERRE);
    expect(last - first).toBeGreaterThan(width / 2);
    expect(new Set(rows[bottom].slice(first, last + 1))).toEqual(new Set([TERRE]));
    const middle = rows[Math.round(height / 2) - 20].slice(first, last + 1);
    expect(middle.filter((c) => c === FOND || c === NOIR_VOISIN)).toEqual([]);
  });
}
