import { expect, test, type Page } from '@playwright/test';

import { canvasShot, decodePng, type DecodedPng } from './outils-pixels';

/**
 * Sonneurs lisibles sur le décor (#144) : un liseré `koiNoir` entoure chaque sonneur. Les pixels
 * qu'ils ajoutent à l'image se repèrent en comparant le même instant avec et sans eux ; leur bord
 * extérieur doit être en grande majorité de la couleur du contour (mesuré : 0,79 avec, 0,13 sans).
 */

const OUTLINE = [0x1c, 0x1c, 0x22];

async function shoot(page: Page, frogs: number): Promise<DecodedPng> {
  await page.goto(
    `/?capture=1&environnement=paludarium&seed=42&time=30&population=grenouille:${frogs}`,
  );
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return decodePng(await canvasShot(page));
}

function edgeShare(without: DecodedPng, withFrogs: DecodedPng): { edge: number; dark: number } {
  const { width, height, rgba } = withFrogs;
  const changed = (x: number, y: number): boolean => {
    const i = (y * width + x) * 4;
    return [0, 1, 2].some((c) => rgba[i + c] !== without.rgba[i + c]);
  };
  let edge = 0;
  let dark = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (!changed(x, y)) continue;
      if (changed(x - 1, y) && changed(x + 1, y) && changed(x, y - 1) && changed(x, y + 1)) {
        continue;
      }
      const i = (y * width + x) * 4;
      edge++;
      if (OUTLINE.every((value, c) => rgba[i + c] === value)) dark++;
    }
  }
  return { edge, dark };
}

test('paludarium de trois quarts : le bord de chaque sonneur est cerné de sombre', async ({
  page,
}) => {
  const without = await shoot(page, 0);
  const { edge, dark } = edgeShare(without, await shoot(page, 2));
  expect(edge).toBeGreaterThan(100);
  expect(dark / edge).toBeGreaterThan(0.6);
});
