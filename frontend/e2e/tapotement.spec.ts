import { expect, test, type Page } from '@playwright/test';

import { environmentWater } from '../src/app/sim/environment';
import { host, openScene, screenProjector, vec3Attribute } from './outils-decor';

/**
 * Tapotement sur la vitre (issue #905) : un clic ou un toucher sur la vitre avant, sous la
 * hauteur de la caméra (le rayon ne vise pas la surface, qui nourrirait), envoie une onde ; les
 * poissons proches sursautent. Aucune erreur, souris comme doigt. Le dernier tapotement est
 * lu sur `data-aqfish-tapotement` (`tapotements récents;animaux qui sursautent`).
 */

const WATER = environmentWater('tropical');
const ATTRIBUTE = 'data-aqfish-tapotement';

function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  return errors;
}

/**
 * Points de la vitre avant, de gauche à droite, un peu sous la hauteur de la caméra : l'un
 * d'eux au moins ne vise aucun élément du décor (rochers, plantes).
 */
async function frontGlassPoints(page: Page): Promise<[number, number][]> {
  const eye = await vec3Attribute(page, 'data-aqfish-camera');
  const project = await screenProjector(page);
  const y = Math.max(WATER.minY + 0.02, Math.min(eye[1], WATER.maxY) - 0.03);
  const width = WATER.maxX - WATER.minX;
  return [0.5, 0.1, 0.9, 0.3, 0.7, 0.2, 0.8].map((f) =>
    project([WATER.minX + f * width, y, WATER.maxZ]),
  );
}

/** Tape les points un à un jusqu'au premier tapotement publié ; renvoie vrai s'il y en a un. */
async function tapUntilPublished(
  page: Page,
  tap: (x: number, y: number) => Promise<void>,
): Promise<boolean> {
  for (const [x, y] of await frontGlassPoints(page)) {
    await tap(x, y);
    if ((await host(page).getAttribute(ATTRIBUTE)) !== null) {
      return true;
    }
  }
  return false;
}

test.describe('Tapotement sur la vitre (#905)', () => {
  test('à la souris, vue de face : tapotement publié, aucune erreur', async ({ page }) => {
    const console = consoleErrors(page);
    const errors = await openScene(page, '?camera=front');
    expect(await tapUntilPublished(page, (x, y) => page.mouse.click(x, y))).toBe(true);
    await expect(host(page)).toHaveAttribute(ATTRIBUTE, /^1;\d+$/);
    // La simulation continue après le tapotement.
    const tick = Number(await host(page).getAttribute('data-aqfish-tick'));
    await expect
      .poll(async () => Number(await host(page).getAttribute('data-aqfish-tick')))
      .toBeGreaterThan(tick);
    expect(errors).toEqual([]);
    expect(console).toEqual([]);
  });

  test('vue de dessus : un clic sur l’eau nourrit, sans tapotement', async ({ page }) => {
    const errors = await openScene(page, '?camera=top');
    const box = (await page.locator('app-aquarium-host canvas').boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(host(page)).toHaveAttribute('data-aqfish-food', /^[1-9]/);
    expect(await host(page).getAttribute(ATTRIBUTE)).toBeNull();
    expect(errors).toEqual([]);
  });

  test.describe('au doigt', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('vue de face : tapotement publié, aucune erreur', async ({ page }) => {
      const console = consoleErrors(page);
      const errors = await openScene(page, '?camera=front');
      expect(await tapUntilPublished(page, (x, y) => page.touchscreen.tap(x, y))).toBe(true);
      await expect(host(page)).toHaveAttribute(ATTRIBUTE, /^1;\d+$/);
      expect(errors).toEqual([]);
      expect(console).toEqual([]);
    });
  });
});
