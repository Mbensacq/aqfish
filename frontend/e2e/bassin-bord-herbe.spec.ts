import { expect, test } from '@playwright/test';

import { decodePng } from './outils-pixels';

/**
 * Bord de l'herbe au bassin vu de dessus (#1465), à l'écran : dans le cadre des captures, la
 * première et la dernière colonne hors fond sont les mêmes sur toute la hauteur du sol.
 */

const FOND = 0x141418;

for (const saison of ['ete', 'hiver'] as const) {
  test(`Bassin vu de dessus (${saison}) : les bords de l'herbe sont droits`, async ({ page }) => {
    await page.goto(`/?capture=1&seed=42&environnement=bassin&camera=top&saison=${saison}`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

    const { width, height, rgba } = decodePng(await page.screenshot());
    const channels = rgba.length / (width * height);
    const edges = new Set<string>();
    let rows = 0;
    for (let y = 0; y < height; y++) {
      let first = -1;
      let last = -1;
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * channels;
        if (((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]) === FOND) continue;
        if (first < 0) first = x;
        last = x;
      }
      if (first < 0) continue;
      rows++;
      edges.add(`${first}-${last}`);
    }
    expect(rows).toBeGreaterThan(height / 2);
    expect([...edges]).toHaveLength(1);
  });
}
