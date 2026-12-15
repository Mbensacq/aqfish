import { expect, test } from '@playwright/test';

/**
 * Aperçu d'un scénario avant lancement (#1213) : dans la liste du guide, à 390 px de large,
 * chaque scénario montre son milieu, ses animaux de départ, son nombre de consignes et, pour
 * « L'hiver au bassin », son jour de départ ; rien ne déborde du dialogue ni de la page. Le
 * lancement passe toujours par le bouton du scénario.
 */

test.use({ viewport: { width: 390, height: 844 } });

test('aperçu des scénarios dans le guide, sans débordement à 390 px', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-preset="three-quarter"]').click();
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  const guide = page.locator('[data-beginner-guide]');
  await expect(guide).toBeVisible();

  const previews = guide.locator('[data-scenario-preview]');
  expect(await previews.count()).toBeGreaterThan(10);
  const winter = guide.locator('[data-scenario-preview="hiver-bassin"]');
  await expect(winter).toHaveAttribute('aria-label', 'Aperçu de « L’hiver au bassin »');
  await expect(winter.locator('[data-scenario-preview-line="environment"]')).toContainText(
    'Bassin',
  );
  await expect(winter.locator('[data-scenario-preview-line="animals"]')).toContainText('Koï (3)');
  await expect(winter.locator('[data-scenario-preview-line="start-day"]')).toContainText(
    'le 27 novembre (automne)',
  );
  await winter.scrollIntoViewIfNeeded();

  const overflow = await guide.evaluate((dialog) => {
    const box = dialog.getBoundingClientRect();
    const outside = Array.from(dialog.querySelectorAll('[data-scenario-preview] *'))
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.right > box.right + 0.5 || rect.left < box.left - 0.5).length;
    return {
      outside,
      dialog: dialog.scrollWidth - dialog.clientWidth,
      page: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  expect(overflow).toEqual({ outside: 0, dialog: 0, page: 0 });

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-apercu-three-quarter-390.png` });
  }

  await guide.locator('[data-guide-scenario="hiver-bassin"]').click();
  await expect(page.locator('[data-classroom-scenario]')).toHaveAttribute(
    'data-scenario',
    'hiver-bassin',
  );
  expect(errors).toEqual([]);
});
