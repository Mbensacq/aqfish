import { expect, test, type Page } from '@playwright/test';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Repérer les animaux (issue #919) : cartel au survol et au toucher (nom courant, nom
 * scientifique, « Fiche »), légende des espèces présentes avec effectif, et mise en évidence
 * des individus d'une espèce. Simulation à l'arrêt (`vitesse=0`) : on suit un néon, puis on
 * libère la caméra, qui reste sur lui ; il est donc au centre de la vue.
 */

const hostEl = (page: Page) => page.locator('app-aquarium-host');
const canvas = (page: Page) => page.locator('app-aquarium-host canvas');
const cartel = (page: Page) => page.locator('[data-animal-cartel]');
const legend = (page: Page) => page.locator('[data-species-legend]');

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  await page.goto('/?seed=42&vitesse=0&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

/** Centre du canvas, en pixels de la page. */
async function center(page: Page): Promise<{ x: number; y: number }> {
  const box = (await canvas(page).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Suit un néon jusqu'à ce que la caméra soit posée sur lui, puis la libère (Échap). */
async function centerOnNeon(page: Page): Promise<string> {
  await ouvrirReglages(page, 'Population');
  await page.locator('[data-section="population"] [data-follow-species="neon"]').click();
  await fermerReglages(page);
  const badge = page.locator('[data-follow-badge]');
  await expect(badge).toHaveAttribute('data-follow-id', /^\d+$/);
  const id = (await badge.getAttribute('data-follow-id'))!;
  let previous = '';
  await expect
    .poll(async () => {
      const current = (await hostEl(page).getAttribute('data-aqfish-target')) ?? '';
      const still = current === previous;
      previous = current;
      return still;
    })
    .toBe(true);
  await page.keyboard.press('Escape');
  await expect(badge).toHaveCount(0);
  return id;
}

test.describe('Repérer les animaux (#919)', () => {
  test('survol à la souris : cartel du néon visé, « Fiche » ouvre sa fiche', async ({ page }) => {
    const errors = await open(page);
    const id = await centerOnNeon(page);
    await expect(cartel(page)).toHaveCount(0);
    const { x, y } = await center(page);
    await page.mouse.move(x - 30, y - 30);
    await page.mouse.move(x, y, { steps: 4 });
    await expect(cartel(page)).toHaveAttribute('data-species', 'neon');
    await expect(cartel(page)).toHaveAttribute('data-animal-id', id);
    await expect(cartel(page)).toContainText('Néon');
    await expect(cartel(page)).toContainText('Paracheirodon innesi');
    // Le cartel reste le temps d'aller cliquer « Fiche ».
    await cartel(page).getByRole('button', { name: 'Fiche : Néon' }).click();
    await expect(page.locator('[data-wiki-sheet="neon"]')).toBeVisible();
    await expect(cartel(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('légende dépliée sur bureau : au-dessus du bandeau santé et alertes (#991)', async ({
    page,
  }) => {
    await open(page);
    await legend(page).getByRole('button', { name: 'Légende' }).click();
    const panel = (await legend(page).locator('#legende-especes').boundingBox())!;
    const status = (await page.locator('[data-dashboard-status]').boundingBox())!;
    // « Santé » et « Faim » restent visibles : le panneau finit au-dessus du bandeau.
    expect(panel.y + panel.height).toBeLessThanOrEqual(status.y);
    expect(panel.y).toBeGreaterThanOrEqual(0);
  });

  test('légende : effectifs du bac, suivis après un retrait ; un clic montre les individus', async ({
    page,
  }) => {
    const errors = await open(page);
    const toggle = legend(page).getByRole('button', { name: 'Légende' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const neon = legend(page).locator('[data-legend-species="neon"]');
    const count = Number(await neon.locator('[data-legend-count]').textContent());
    expect(count).toBeGreaterThan(1);
    await expect(neon).toHaveAccessibleName(`Montrer les ${count} néons`);

    await neon.click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-animaux-signales', String(count));
    // La mise en évidence s'efface d'elle-même (6 s).
    await expect(hostEl(page)).not.toHaveAttribute('data-aqfish-animaux-signales', /./, {
      timeout: 15_000,
    });

    // Retrait d'un néon dans « Population » : la légende suit.
    await ouvrirReglages(page, 'Population');
    await page.getByRole('button', { name: 'Retirer un néon' }).first().click();
    await fermerReglages(page);
    await expect(neon.locator('[data-legend-count]')).toHaveText(String(count - 1));
    expect(errors).toEqual([]);
  });
});

/**
 * « Réduire les mouvements » (#991, #999) : la caméra suiveuse se pose d'un coup sur le néon au
 * lieu de le rejoindre par un lissage qui n'arrive jamais tout à fait (docs/PIEGES.md) ; le néon
 * est donc exactement au centre du canvas quand on libère la caméra, et l'on peut le survoler
 * sans dépendre du temps qu'a pris le lissage.
 */
test.describe('Repérer les animaux, « Réduire les mouvements » (#991, #999)', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('pointeur hors de tout animal : le cartel s’efface', async ({ page }) => {
    await open(page);
    const id = await centerOnNeon(page);
    const { x, y } = await center(page);
    // Le néon visé est vérifié avant de quitter : le cartel vient bien de lui.
    await page.mouse.move(x - 30, y - 30);
    await page.mouse.move(x, y, { steps: 4 });
    await expect(cartel(page)).toHaveAttribute('data-animal-id', id);
    await page.mouse.move(5, y, { steps: 4 });
    await expect(cartel(page)).toHaveCount(0);
  });

  test('légende : la mise en évidence d’une espèce, repère fixe, ne bouge rien', async ({
    page,
  }) => {
    const errors = await open(page);
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-mouvements-reduits', 'true');
    const target = await hostEl(page).getAttribute('data-aqfish-target');
    await legend(page).getByRole('button', { name: 'Légende' }).click();
    const panel = legend(page).locator('#legende-especes');
    await expect(panel).toBeVisible();
    const neon = legend(page).locator('[data-legend-species="neon"]');
    const count = Number(await neon.locator('[data-legend-count]').textContent());
    await neon.click();
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-animaux-signales', String(count));
    // Ni la caméra ni la légende ne s'animent : le repère est posé, rien ne glisse.
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-target', target!);
    const motion = await neon.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.transitionDuration, style.animationName];
    });
    expect(motion).toEqual(['0s', 'none']);
    await expect(hostEl(page)).not.toHaveAttribute('data-aqfish-animaux-signales', /./, {
      timeout: 15_000,
    });
    expect(errors).toEqual([]);
  });
});

test.describe('Repérer les animaux au toucher (#919)', () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: 'reduce' } });

  test('toucher bref : cartel du néon touché, sans mouvement', async ({ page }) => {
    const errors = await open(page);
    const id = await centerOnNeon(page);
    const { x, y } = await center(page);
    await page.touchscreen.tap(x, y);
    await expect(cartel(page)).toHaveAttribute('data-animal-id', id);
    const motion = await cartel(page).evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.transitionDuration, style.animationName];
    });
    expect(motion).toEqual(['0s', 'none']);
    expect(errors).toEqual([]);
  });
});
