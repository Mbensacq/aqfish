import { expect, test, type Page } from '@playwright/test';

import { PALETTE } from '../src/app/render/palette';
import { clickTank, host, openScene, ROCK_2, startEditing } from './outils-decor';
import { countColors } from './outils-pixels';

/** Ombre au pied des rochers (#1455) : elle disparaît avec le rocher retiré dans l'éditeur. */

/** Nombre de pixels `sableSombre` de la page. */
async function shadePixels(page: Page): Promise<number> {
  const png = (await page.screenshot({ animations: 'disabled' })).toString('base64');
  return page.evaluate(
    async ({ png, color }) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const d = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      let count = 0;
      for (let i = 0; i < d.length; i += 4) {
        const hex = [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0'));
        if (`#${hex.join('')}` === color) {
          count++;
        }
      }
      return count;
    },
    { png, color: PALETTE.sableSombre },
  );
}

/** Compte la transition de caméra finie : deux relevés de suite proches (la scène reste animée). */
async function settledShadePixels(page: Page): Promise<number> {
  let previous = -1;
  await expect
    .poll(async () => {
      const last = previous;
      previous = await shadePixels(page);
      return Math.abs(previous - last) < 150;
    })
    .toBe(true);
  return previous;
}

test.describe('Ombre au pied des rochers (#1455)', () => {
  test.use({ viewport: { width: 800, height: 500 } });

  test('un rocher retiré dans l’éditeur emporte son ombre', async ({ page }) => {
    test.setTimeout(300_000);
    const errors = await openScene(page, '?seed=42&heure=12');
    // La vue de dessus montre le sable au pied des rochers : c'est là que l'ombre se compte.
    await page.keyboard.press('1');
    const before = await settledShadePixels(page);
    await page.keyboard.press('5');
    await settledShadePixels(page);
    await startEditing(page);
    await page.getByRole('radio', { name: 'Sélection' }).click();
    await clickTank(page, ROCK_2);
    await expect(host(page)).toHaveAttribute('data-aqfish-decor-selected', '2');
    await page.keyboard.press('Delete');
    await expect(host(page)).toHaveAttribute('data-aqfish-decor-selected', 'aucun');
    await page.getByRole('button', { name: 'Terminer' }).click();
    await expect(host(page)).toHaveAttribute('data-aqfish-editing', 'false');
    await page.keyboard.press('1');
    expect(await settledShadePixels(page)).toBeLessThan(before - 600);
    expect(errors).toEqual([]);
  });
});

test.describe('Ombre des plantes flottantes près des rochers (#1457)', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('elle reste entière dans l’ombre des rochers, vue de dessus', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/?capture=1&seed=42&camera=top&time=30');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    // Zone du sable où l'ombre croise celles des rochers : environ 600 pixels `eauMoyenne`
    // quand elle y est effacée, 1000 quand elle reste entière.
    const png = await page.screenshot({
      animations: 'disabled',
      clip: { x: 489, y: 285, width: 317, height: 127 },
    });
    const [shade] = countColors(png, [PALETTE.eauMoyenne]);
    expect(shade).toBeGreaterThan(900);
  });
});
