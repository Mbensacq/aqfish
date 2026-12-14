import { expect, test, type Page } from '@playwright/test';

import { CLASSROOM_SCENARIOS } from '../src/app/sim/classroom-scenarios';
import { recommendedOrder } from '../src/app/sim/scenario-level';

/**
 * Niveau, durée et filtre de la liste des scénarios (#1147, ADR 0214) : dans le guide du
 * débutant, chaque scénario affiche son niveau et sa durée estimée ; le filtre par niveau se
 * manie au clavier (boutons radio : Tab pour y entrer, flèches pour changer) et tient dans un
 * écran de téléphone (390 × 844).
 */

/** Scénarios dans l'ordre du parcours conseillé (#1179), celui de la liste du guide. */
const ORDER = recommendedOrder(CLASSROOM_SCENARIOS);

/** Identifiants des scénarios au niveau `level`, dans l'ordre de la liste. */
function idsAt(level: string): string[] {
  return ORDER.filter((scenario) => scenario.level === level).map((scenario) => scenario.id);
}

/** Identifiants des scénarios affichés par le guide. */
async function shown(page: Page): Promise<string[]> {
  return page
    .locator('[data-guide-scenario]')
    .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('data-guide-scenario')!));
}

async function openGuide(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();
}

test('filtre par niveau au clavier, niveau et durée affichés', async ({ page }, testInfo) => {
  testInfo.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openGuide(page);

  await expect(page.locator('[data-guide-scenario-meta="cycle-azote"]')).toHaveText(
    'Découverte, environ 20 min',
  );
  expect(await shown(page)).toEqual(ORDER.map((scenario) => scenario.id));

  // Clavier seul : focus sur « Tous » (coché), puis flèche droite et flèche gauche.
  const all = page.locator('[data-guide-scenario-level="tous"]');
  await all.focus();
  await expect(all).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-guide-scenario-level="decouverte"]')).toBeChecked();
  await expect.poll(() => shown(page)).toEqual(idsAt('decouverte'));
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.locator('[data-guide-scenario-filter]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${captureDir}/scenario-niveaux-front.png` });
  }
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-guide-scenario-level="intermediaire"]')).toBeChecked();
  await expect.poll(() => shown(page)).toEqual(idsAt('intermediaire'));
  // Les flèches ne sont pas parties aux raccourcis de l'application : le guide est toujours ouvert.
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();

  // Tab quitte le groupe vers le premier scénario affiché.
  await page.keyboard.press('Tab');
  await expect(page.locator(`[data-guide-scenario="${idsAt('intermediaire')[0]}"]`)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(all).toBeChecked();
  await expect.poll(async () => (await shown(page)).length).toBe(CLASSROOM_SCENARIOS.length);
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('niveau, durée et filtre en anglais', async ({ page }, testInfo) => {
    testInfo.setTimeout(90_000);
    await openGuide(page);
    await expect(page.locator('[data-guide-scenario-filter] legend')).toHaveText('Level');
    await expect(page.locator('[data-guide-scenario-filter]')).toContainText('Intermediate');
    await expect(page.locator('[data-guide-scenario-meta="poisson-malade"]')).toHaveText(
      'Intermediate, about 25 min',
    );
  });
});

test.describe('petit écran (390 × 844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('le filtre tient dans l’écran et filtre au toucher', async ({ page }, testInfo) => {
    testInfo.setTimeout(90_000);
    await openGuide(page);
    const filter = page.locator('[data-guide-scenario-filter]');
    await filter.scrollIntoViewIfNeeded();
    const box = await filter.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    // Aucun défilement horizontal dans le guide.
    const overflow = await page
      .locator('[data-beginner-guide]')
      .evaluate((guide) => guide.scrollWidth - guide.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    await page.locator('[data-guide-scenario-level="decouverte"]').click();
    await expect.poll(() => shown(page)).toEqual(idsAt('decouverte'));
    const captureDir = process.env['CAPTURE_DIR'];
    if (captureDir) {
      await page.screenshot({ path: `${captureDir}/scenario-niveaux-telephone.png` });
    }
  });
});
