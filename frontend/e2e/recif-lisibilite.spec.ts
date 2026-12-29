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
    console.log(species, pixels);
    expect(pixels).toBeGreaterThanOrEqual(atLeast);
  });
}
