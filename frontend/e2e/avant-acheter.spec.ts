import { expect, test } from '@playwright/test';

/**
 * Verdict « avant d'acheter » (issue #981, ADR 0206) : ouvert depuis le parcours « Mon premier
 * aquarium », rempli et refermé au seul clavier ; le verdict se lit au lecteur d'écran (titre,
 * liste nommée, une ligne par constat avec sa source).
 */
test('bocal de 10 L et un poisson rouge, au clavier : verdict défavorable lisible, focus rendu', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
  });
  await page.goto('/?seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

  const open = page.locator('[data-first-tank-buy]');
  await open.focus();
  await page.keyboard.press('Enter');
  const panel = page.getByRole('region', { name: 'Avant d’acheter' });
  await expect(panel).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Avant d’acheter' })).toBeFocused();

  // Fermer, volume, milieu, puis les compteurs d'animaux du milieu choisi.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(panel.getByLabel('Volume d’eau (L)')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('10');
  await page.keyboard.press('Tab');
  await expect(panel.getByLabel('Milieu')).toBeFocused();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('ArrowDown');
  }
  await expect(panel.getByLabel('Milieu')).toHaveValue('eaufroide');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-purchase-count="rouge"]')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('1');
  await page.keyboard.press('Tab');

  await expect(panel.getByRole('heading', { name: 'Verdict : Défavorable' })).toBeVisible();
  const lines = panel.getByRole('list', { name: 'Lignes du verdict' }).getByRole('listitem');
  await expect(lines.first()).toContainText('un poisson rouge demande un bac d’au moins 100 L');
  await expect(lines.first()).toContainText('Source : OATA');
  expect(await lines.count()).toBeGreaterThanOrEqual(4);
  for (const line of await lines.all()) {
    await expect(line.locator('.buy__source')).toHaveText(/^(Source : .+|Approximation de jeu)$/);
  }
  await panel.screenshot({ path: testInfo.outputPath('avant-acheter.png') });

  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(errors).toEqual([]);
});
