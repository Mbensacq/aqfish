import { expect, test } from '@playwright/test';

import { decodePng } from './outils-pixels';

/**
 * Vue de dessus (#1470), à l'écran et hors du cadre des captures : les bords parallèles à Z
 * du bassin et du bac d'eau froide tombent sur la même colonne de pixels du haut en bas.
 */

const FOND = 0x141418;

// Avec l'inclinaison d'avant (1e-3), le bac d'eau froide faisait une marche aux deux premières.
/** Lignes ignorées en haut et en bas, en pixels : les coins de la cuve y sont en retrait. */
const CORNER = 12;

const VIEWPORTS = [
  { width: 2560, height: 1440 },
  { width: 1280, height: 720 },
  { width: 844, height: 390 },
] as const;

for (const environnement of ['bassin', 'eaufroide'] as const) {
  for (const viewport of VIEWPORTS) {
    const size = `${viewport.width} × ${viewport.height}`;
    test(`Vue de dessus, ${environnement}, ${size} : bords droits`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(`/?capture=1&seed=42&environnement=${environnement}&camera=top`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

      const { width, height, rgba } = decodePng(await page.screenshot());
      const channels = rgba.length / (width * height);
      const rows: string[] = [];
      for (let y = 0; y < height; y++) {
        let first = -1;
        let last = -1;
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * channels;
          if (((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]) === FOND) continue;
          if (first < 0) first = x;
          last = x;
        }
        // Les lignes courtes ne sont pas le bord : une touffe d'herbe dépasse en haut du sol.
        if (first >= 0 && last - first > width / 4) rows.push(`${first}-${last}`);
      }
      const body = rows.slice(CORNER, -CORNER);
      expect(body.length).toBeGreaterThan(height / 4);
      expect([...new Set(body)]).toHaveLength(1);
    });
  }
}
