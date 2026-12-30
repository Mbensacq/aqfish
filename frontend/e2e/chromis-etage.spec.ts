import { expect, test } from '@playwright/test';

import { ENVIRONMENT_TONES } from '../src/app/render/palette';
import { decodePng } from './outils-pixels';

/**
 * Chromis au-dessus des chirurgiens (#424) : sur la vue de face du lot 3, le banc vert se tient
 * plus haut à l'écran que les chirurgiens bleus. Le test unitaire mesure la simulation ; celui-ci
 * vérifie que la séparation se voit dans l'image servie.
 */

const CHROMIS_GREEN = '#7bc950';
const POPULATION =
  'population=clown:3,chirurgien:4,chromis:7,gobie:2,gramma:2,crevette:2,blennie:1';

/** Ordonnée moyenne, en pixels d'écran, des pixels d'une couleur exacte, et leur nombre. */
function meanRow(png: Buffer, color: string): { row: number; count: number } {
  const { width, height, rgba } = decodePng(png);
  const wanted = parseInt(color.slice(1), 16);
  let sum = 0;
  let count = 0;
  for (let i = 0; i < width * height; i++) {
    const at = i * 4;
    if (((rgba[at] << 16) | (rgba[at + 1] << 8) | rgba[at + 2]) === wanted) {
      sum += Math.floor(i / width);
      count++;
    }
  }
  return { row: sum / count, count };
}

test('récif, vue de face : les chromis se tiennent au-dessus des chirurgiens (#424)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/?capture=1&seed=42&time=30&environnement=recif&camera=front&${POPULATION}`);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const png = await page.screenshot({ animations: 'disabled' });

  const chromis = meanRow(png, CHROMIS_GREEN);
  const tangs = meanRow(png, ENVIRONMENT_TONES.chirurgienBleu);
  expect(chromis.count).toBeGreaterThan(9 * 20);
  expect(tangs.count).toBeGreaterThan(9 * 30);
  // Écart relevé à cette graine : 32 pixels ; 20 avec l'ancien étage des chromis (45–75 %).
  expect(tangs.row - chromis.row).toBeGreaterThan(26);
});
