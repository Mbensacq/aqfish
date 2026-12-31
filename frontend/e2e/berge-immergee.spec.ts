import { expect, test } from '@playwright/test';

import { PALETTE } from '../src/app/render/palette';
import { decodePng } from './outils-pixels';

/**
 * Berge du paludarium (#1460, ADR 0232) : sous l'eau, les flancs des marches ne sortent plus en
 * gris de roche, qui rayait la pente comme un peigne. Mesure dans la zone immergée de la vue de
 * trois-quarts en 1280 × 720 : avant le correctif, 560 pixels de scène `roche` ; après, 170
 * (les racines). Le vert des plantes reste présent et la pente garde deux tons de sable.
 */

const ZONE = { x: 552, y: 380, width: 188, height: 172 };

test('paludarium : la pente immergée n’est plus rayée de gris', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?seed=42&environnement=paludarium&camera=three-quarter&heure=12&vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

  const { rgba } = decodePng(await page.screenshot({ clip: ZONE, animations: 'disabled' }));
  const count = (color: string): number => {
    const wanted = parseInt(color.slice(1), 16);
    let n = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      if (((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]) === wanted) {
        n++;
      }
    }
    return n;
  };
  const area = ZONE.width * ZONE.height;
  const gris = count(PALETTE.roche) / area;
  const dessus = count(PALETTE.sable) / area;
  const flancs = count(PALETTE.sableSombre) / area;

  // La zone montre bien la pente : sans cela, l'absence de gris ne prouverait rien.
  expect(dessus).toBeGreaterThan(0.15);
  expect(flancs).toBeGreaterThan(0.05);
  expect(gris).toBeLessThan(0.1);
});
