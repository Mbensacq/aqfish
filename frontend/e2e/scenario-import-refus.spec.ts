import { expect, test, type Page } from '@playwright/test';

/**
 * Import d'un scénario (#1194), QA : fichiers refusés sans rien lancer (JSON invalide, fichier
 * trop gros), sur un écran de téléphone, sans erreur dans la console.
 */

async function openGuide(page: Page): Promise<void> {
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();
}

async function chooseFile(page: Page, name: string, buffer: Buffer): Promise<void> {
  await page
    .locator('[data-scenario-import-file]')
    .setInputFiles({ name, mimeType: 'application/json', buffer });
}

test('importer un scénario : JSON invalide et fichier trop gros refusés (téléphone)', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await openGuide(page);

  const error = page.locator('[data-scenario-import-error]');

  await chooseFile(page, 'casse.json', Buffer.from('{ "id": '));
  await expect(error).toHaveAttribute('data-code', 'invalid-json');
  await expect(page.locator('[data-classroom-scenario]')).toHaveCount(0);

  await chooseFile(page, 'enorme.json', Buffer.alloc(4 * 64_000 + 1, 0x20));
  await expect(error).toHaveAttribute('data-code', 'too-large');
  await expect(page.locator('[data-classroom-scenario]')).toHaveCount(0);
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();

  expect(errors).toEqual([]);
});
