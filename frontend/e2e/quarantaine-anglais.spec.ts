import { expect, test, type Page } from '@playwright/test';

/**
 * Quarantaine en anglais (#1113) : installation, transfert, soin à part et retour ne laissent
 * aucun mot français dans les messages de la liste des bacs ; le nom par défaut du bac
 * (« Quarantaine ») suit la langue (#1123). Simulation à l'arrêt, un seul test
 * (docs/PIEGES.md, parts de la CI).
 */
const FRENCH =
  /Quarantaine|Néon|ramené|transféré|installé|Acclimatation|introuvable|mode décor|soins|malade|trop petit|conseillé|déconseillé/;

const list = (page: Page) => page.locator('[data-section="bacs"]');
const notice = (page: Page) => list(page).locator('[data-transfer-notice]');

async function press(page: Page, selector: string): Promise<void> {
  await page.locator(selector).focus();
  await page.keyboard.press('Enter');
}

async function choose(page: Page, selector: string, value: string): Promise<void> {
  const select = page.locator(selector);
  await select.focus();
  await select.selectOption(value);
  await expect(select).toHaveValue(value);
}

test.describe('Quarantaine en anglais (#1113)', () => {
  test.use({ locale: 'en-US' });
  test.setTimeout(300_000);

  test('transfert, soin et retour : messages anglais', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?seed=42&camera=front&heure=12&vitesse=0&points-blancs=1');
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('button', { name: 'Settings' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('section.control-panel')).toBeVisible();

    await press(page, '[data-quarantine-install]');
    await expect(notice(page)).toContainText('“Quarantine” tank set up');
    await expect(notice(page)).not.toContainText(FRENCH);
    await expect(list(page).locator('[data-tank="1"]')).toContainText('Quarantine');
    await expect(list(page).locator('[data-tank="1"]')).not.toContainText('Quarantaine');

    await choose(page, '[data-transfer-species]', 'neon');
    await choose(page, '[data-transfer-target]', '1');
    await press(page, '[data-transfer]');
    await expect(notice(page)).toContainText(/transferred|moved/i);
    await expect(notice(page)).toContainText('“Quarantine”');
    await expect(notice(page)).not.toContainText(FRENCH);

    await press(page, '[data-quarantine-treatment="medicament"]');
    await expect(notice(page)).toContainText('“');
    await expect(notice(page)).not.toContainText(FRENCH);

    await choose(page, '[data-quarantine-species]', 'neon');
    await press(page, '[data-quarantine-return]');
    await expect(notice(page)).toContainText('Acclimatisation');
    await expect(notice(page)).not.toContainText(/Acclimatation|ramené/);
    expect(errors).toEqual([]);
  });
});
