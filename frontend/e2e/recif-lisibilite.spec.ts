import { expect, test, type Page } from '@playwright/test';

import { canvasShot, decodePng } from './outils-pixels';

/** QA #424 : les petits animaux du récif couvrent assez de pixels pour se voir sans zoom. */

async function reef(page: Page, seed: number, population: string): Promise<Uint8Array> {
  await page.goto(
    `/?capture=1&seed=${seed}&time=30&environnement=recif&camera=front&population=clown:0,chirurgien:0,${population}`,
  );
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return decodePng(await canvasShot(page)).rgba;
}

/** Pixels qui changent quand les animaux demandés rejoignent le bac vide. */
async function footprint(page: Page, seed: number, population: string): Promise<number> {
  const empty = await reef(page, seed, 'gobie:0');
  const populated = await reef(page, seed, population);
  let changed = 0;
  for (let i = 0; i < empty.length; i += 4) {
    if ([0, 1, 2].some((c) => empty[i + c] !== populated[i + c])) changed++;
  }
  return changed;
}

// Seuils (pixels changés) entre les gabarits d'avant #424 et les nouveaux : un retour en arrière
// échoue. Graine du gobie : avec 42, il est caché derrière le décor.
const CASES = [
  { species: 'gobie', seed: 1, atLeast: 305 },
  { species: 'gramma', seed: 42, atLeast: 450 },
  { species: 'crevette', seed: 42, atLeast: 550 },
  { species: 'blennie', seed: 42, atLeast: 355 },
];

for (const { species, seed, atLeast } of CASES) {
  test(`récif de face : ${species} seul couvre assez de pixels (#424)`, async ({ page }) => {
    const pixels = await footprint(page, seed, `${species}:1`);
    expect(pixels).toBeGreaterThanOrEqual(atLeast);
  });
}

/** Pixels qui changent entre deux images de face : nombre et première ligne touchée. */
function changes(empty: Uint8Array, populated: Uint8Array, width: number) {
  let count = 0;
  let top = Infinity;
  for (let i = 0; i < empty.length; i += 4) {
    if ([0, 1, 2].some((c) => empty[i + c] !== populated[i + c])) {
      count++;
      top = Math.min(top, Math.floor(i / 4 / width));
    }
  }
  return { count, top };
}

test('récif de face après dix minutes : la blennie reste basse et visible (#424)', async ({
  page,
}) => {
  const shot = async (population: string) => {
    await page.goto(
      `/?capture=1&seed=101&time=600&environnement=recif&camera=front&population=clown:0,chirurgien:0,${population}`,
    );
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    return decodePng(await canvasShot(page));
  };
  const empty = await shot('gobie:0');
  const populated = await shot('blennie:1');
  const { count, top } = changes(empty.rgba, populated.rgba, empty.width);
  expect(count).toBeGreaterThan(300);
  expect(top / empty.height).toBeGreaterThan(0.5);
});

// Sur `main` avant la sortie de poche, la blennie seule de graine 101 restait entre les coraux
// de 420 à 540 s : les deux images la montraient à la même place.
test('récif de face : la blennie ne reste pas dans sa poche entre les coraux (#424)', async ({
  page,
}) => {
  const centre = async (time: number) => {
    const shot = async (population: string) => {
      await page.goto(
        `/?capture=1&seed=101&time=${time}&environnement=recif&camera=front&population=clown:0,chirurgien:0,${population}`,
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      return decodePng(await canvasShot(page));
    };
    const empty = await shot('gobie:0');
    const populated = await shot('blennie:1');
    let count = 0;
    let sum = 0;
    for (let i = 0; i < empty.rgba.length; i += 4) {
      if ([0, 1, 2].some((c) => empty.rgba[i + c] !== populated.rgba[i + c])) {
        count++;
        sum += (i / 4) % empty.width;
      }
    }
    expect(count, `blennie visible à ${time} s`).toBeGreaterThan(100);
    return sum / count / empty.width;
  };
  const before = await centre(450);
  const after = await centre(480);
  expect(Math.abs(after - before)).toBeGreaterThan(0.1);
});
