import { expect, test, type Page } from '@playwright/test';

import { ENVIRONMENT_TONES, PALETTE } from '../src/app/render/palette';

/**
 * Chirurgiens bleus du récif (#151) : leur bleu survit à la passe palette (ni ramené sur
 * l'eau du récif, ni sur le bleu néon), n'apparaît que là où ils nagent, et la population
 * se règle par l'URL.
 */

const BLUE = ENVIRONMENT_TONES.chirurgienBleu;
const WATER = [ENVIRONMENT_TONES.eauRecif, ENVIRONMENT_TONES.eauRecifClaire];

async function capture(page: Page, search: string, seed = 42): Promise<Buffer> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/?capture=1&seed=${seed}&time=30&${search}`);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const png = await page.screenshot({ animations: 'disabled' });
  expect(errors).toEqual([]);
  return png;
}

/** Nombre de pixels de l'image égaux à chacune des couleurs demandées. */
async function countColors(page: Page, png: Buffer, colors: string[]): Promise<number[]> {
  return page.evaluate(
    async ({ png, colors }) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
      if (!context) {
        throw new Error('Contexte 2D indisponible');
      }
      context.drawImage(bitmap, 0, 0);
      const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const wanted = colors.map((c) => parseInt(c.slice(1), 16));
      const counts = wanted.map(() => 0);
      for (let i = 0; i < data.length; i += 4) {
        const index = wanted.indexOf((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
        if (index >= 0) {
          counts[index]++;
        }
      }
      return counts;
    },
    { png: png.toString('base64'), colors },
  );
}

test.describe('Chirurgiens bleus (#151)', () => {
  for (const camera of ['side', 'front', 'three-quarter']) {
    test(`récif, vue ${camera} : bleu du chirurgien distinct de l’eau et du bleu néon`, async ({
      page,
    }) => {
      const png = await capture(page, `environnement=recif&camera=${camera}`);
      const [blue, neon, water, clear] = await countColors(page, png, [
        BLUE,
        PALETTE.neonBleu,
        ...WATER,
      ]);
      // Un pixel de scène = 3 × 3 pixels d'écran ; quatre chirurgiens d'au moins
      // quelques pixels de scène chacun (mesuré : 744 à 1 305 pixels selon la vue).
      expect(blue).toBeGreaterThan(9 * 30);
      // L'eau garde ses deux bleus, et aucun pixel ne retombe sur le bleu néon.
      expect(water + clear).toBeGreaterThan(blue * 10);
      expect(neon).toBe(0);
    });
  }

  test('récif à minuit : robes des chirurgiens et des clowns assombries, plus aucune de jour (#164)', async ({
    page,
  }) => {
    const png = await capture(page, 'environnement=recif&camera=three-quarter&heure=0');
    const [blueNight, yellowNight, orangeNight, ...day] = await countColors(page, png, [
      ENVIRONMENT_TONES.chirurgienBleuNuit,
      ENVIRONMENT_TONES.chirurgienJauneNuit,
      ENVIRONMENT_TONES.clownOrangeNuit,
      BLUE,
      ENVIRONMENT_TONES.clownOrange,
      PALETTE.koiOr,
      PALETTE.poissonJaune,
    ]);
    // Mesuré : 122, 32 et 35 pixels de scène (3 × 3 pixels d'écran chacun).
    expect(blueNight).toBeGreaterThan(9 * 30);
    expect(yellowNight).toBeGreaterThan(9 * 10);
    expect(orangeNight).toBeGreaterThan(9 * 10);
    expect(day).toEqual([0, 0, 0, 0]);
  });

  for (const [label, search] of [
    ['récif à midi', 'environnement=recif&camera=three-quarter&heure=12'],
    ['récif à 19 h', 'environnement=recif&camera=three-quarter&heure=19'],
    ['bac tropical à minuit', 'camera=three-quarter&heure=0'],
  ]) {
    test(`${label} : aucune robe de nuit des poissons du récif (#164)`, async ({ page }) => {
      const png = await capture(page, search);
      const night = await countColors(page, png, [
        ENVIRONMENT_TONES.clownOrangeNuit,
        ENVIRONMENT_TONES.chirurgienBleuNuit,
        ENVIRONMENT_TONES.chirurgienJauneNuit,
      ]);
      expect(night).toEqual([0, 0, 0]);
    });
  }

  // Caudale jaune en trois quarts (#164). Pixels de scène apportés par les chirurgiens (avec
  // moins sans, coraux jaunes déduits). Mesuré : 22, 38 et 43 avec la caudale de 7 rangées,
  // 17, 26 et 34 avec celle de 5 rangées.
  for (const [seed, minimum] of [
    [42, 20],
    [3, 32],
    [9, 38],
  ]) {
    test(`récif en trois quarts, graine ${seed} : la caudale jaune reste visible (#164)`, async ({
      page,
    }) => {
      const search = 'environnement=recif&camera=three-quarter';
      const yellowOf = async (query: string): Promise<number> => {
        const png = await capture(page, query, seed);
        const [yellow] = await countColors(page, png, [PALETTE.poissonJaune]);
        return yellow;
      };
      const withSurgeons = await yellowOf(search);
      const without = await yellowOf(`${search}&population=chirurgien:0`);
      // Un pixel de scène = 3 × 3 pixels d'écran.
      expect(withSurgeons - without).toBeGreaterThanOrEqual(9 * minimum);
    });
  }

  test('témoin : sans chirurgiens, leur bleu est absent du récif', async ({ page }) => {
    const png = await capture(page, 'environnement=recif&camera=side&population=chirurgien:0');
    const [blue] = await countColors(page, png, [BLUE]);
    expect(blue).toBe(0);
  });

  test('bac tropical : aucun pixel de leur bleu (ton propre au récif)', async ({ page }) => {
    const png = await capture(page, 'camera=front');
    const [blue] = await countColors(page, png, [BLUE]);
    expect(blue).toBe(0);
  });
});
