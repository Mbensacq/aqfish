import { expect, test, type Page } from '@playwright/test';

import { hostEl, ouvrirReglages } from './outils-panneau';

/**
 * Fonctionnement hors ligne (#921, ADR 0213) : après une première visite, le service worker a
 * gardé les fichiers de l'application ; la page se recharge sans réseau, le bac s'anime et le
 * mode faible capacité choisi (stockage local) reste actif. Les autres tests bloquent les
 * service workers (`playwright.config.ts`) : celui-ci les autorise.
 */
test.use({ serviceWorkers: 'allow' });

const ready = (page: Page) =>
  expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

/** Première visite : page prête, fichiers gardés par le worker. */
async function firstVisit(page: Page): Promise<void> {
  await page.goto('/?seed=42');
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-aqfish-hors-ligne', 'pret');
}

/** Le bac s'anime : le compteur de pas de la simulation avance. */
async function expectAnimated(page: Page): Promise<void> {
  const tick = Number(await hostEl(page).getAttribute('data-aqfish-tick'));
  await expect
    .poll(async () => Number(await hostEl(page).getAttribute('data-aqfish-tick')))
    .toBeGreaterThan(tick);
}

test.describe('Hors ligne (ADR 0213)', () => {
  test('après une première visite, l’application se recharge sans réseau et s’anime', async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await firstVisit(page);
    await context.setOffline(true);
    await page.reload();
    await ready(page);
    expect(await page.evaluate(() => navigator.onLine)).toBe(false);
    await expect(page.locator('canvas').first()).toBeVisible();
    await expectAnimated(page);
    // Une autre adresse de l'application s'ouvre aussi hors ligne (page d'accueil en cache).
    await page.goto('/?seed=7');
    await ready(page);
    await expectAnimated(page);
    expect(errors).toEqual([]);
    await context.setOffline(false);
  });

  test('le mode faible capacité choisi reste actif après un rechargement hors ligne', async ({
    page,
    context,
  }) => {
    await firstVisit(page);
    await page.evaluate(() => localStorage.setItem('aqfish.faible-capacite', 'active'));
    await context.setOffline(true);
    await page.reload();
    await ready(page);
    await ouvrirReglages(page, 'Affichage');
    await expect(page.getByRole('checkbox', { name: 'Mode faible capacité' })).toBeChecked();
    await context.setOffline(false);
  });
});
