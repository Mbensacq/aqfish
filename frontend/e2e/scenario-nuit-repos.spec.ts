import { expect, test } from '@playwright/test';

/**
 * Scénario « La nuit, le bac dort » (#1276, ADR 0214) : ouvert par son lien, il part du bac
 * tropical mûr, huit néons et trois corydoras, en fin d'après-midi (horloge à 17 h) ; le panneau
 * liste les quatre consignes dans l'ordre, sans erreur de console. Dans le guide, il a son bouton
 * de lancement et son aperçu ; le bilan imprimable de la classe a sa ligne. Capture de trois quarts
 * du panneau si `CAPTURE_DIR` est donné.
 */

const ETAPES = ['test', 'feed', 'dusk', 'night'];

test('« La nuit, le bac dort » : panneau, consignes et heure de départ', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=nuit-repos&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  const aquarium = page.locator('app-aquarium-host');
  await expect(panel).toHaveAttribute('data-scenario', 'nuit-repos');
  await expect(panel).toContainText('Scénario : La nuit, le bac dort');
  await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
  await expect(panel).toHaveAttribute('data-done', '0');
  await expect(panel).toContainText('Constater que tout va bien');
  await expect(panel).toContainText('Nourrir avant la nuit');
  await expect(panel).toContainText('Regarder le soir tomber');
  await expect(panel).toContainText('Ouvrir la fiche d’un néon endormi');
  await expect
    .poll(async () => Number(await aquarium.getAttribute('data-aqfish-hour')))
    .toBeGreaterThanOrEqual(17);
  const hour = Number(await aquarium.getAttribute('data-aqfish-hour'));
  expect(hour).toBeLessThan(19);
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-nuit-repos-three-quarter.png` });
  }
  expect(errors).toEqual([]);
});

test('guide : bouton de lancement, aperçu et ligne du bilan de la classe', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/?vitesse=0&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  const guide = page.locator('[data-beginner-guide]');
  await expect(guide).toBeVisible();

  await expect(guide.locator('[data-guide-scenario="nuit-repos"]')).toHaveText(
    'Lancer « La nuit, le bac dort »',
  );
  const preview = guide.locator('[data-scenario-preview="nuit-repos"]');
  await expect(preview).toHaveAttribute('aria-label', 'Aperçu de « La nuit, le bac dort »');
  await expect(preview.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bac tropical',
  );
  await expect(preview.locator('[data-scenario-preview-line="animals"]')).toContainText(
    'Néon (8), Corydora (3)',
  );
  await expect(preview.locator('[data-scenario-preview-line="steps"]')).toContainText('4');

  const summary = page.locator('[data-guide-class-summary]');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-class-summary-row="nuit-repos"]')).toContainText(
    'La nuit, le bac dort',
  );
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('« At night, the tank sleeps » : panneau traduit, sans erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?scenario=nuit-repos');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const panel = page.locator('[data-classroom-scenario]');
    await expect(panel).toContainText('Scenario: At night, the tank sleeps');
    await expect(panel).toHaveAttribute('data-step', ETAPES[0]);
    await expect(panel).toContainText('Check that all is well');
    await expect(panel).toContainText('Feed before nightfall');
    await expect(panel).toContainText('Watch the evening fall');
    await expect(panel).toContainText('Open the card of a sleeping neon');
    expect(errors).toEqual([]);
  });
});
