import { expect, test, type Page } from '@playwright/test';

/**
 * Bilan de la classe (#1212) : depuis la liste des scénarios du guide, « Bilan de la classe »
 * ouvre par-dessus le guide le tableau de tous les scénarios proposés (statut, date de fin,
 * indices), tiré de ce que le navigateur a noté ; au média `print`, la feuille globale du bilan
 * (`styles.scss`) ne garde que lui ; « Imprimer » n'envoie rien ; Échap le ferme et rend le guide.
 */

async function openGuide(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
    localStorage.setItem('aqfish.scenarios-reussis.v1', '["cycle-azote","plantes-nitrates"]');
    localStorage.setItem(
      'aqfish.scenarios-details.v1',
      '{"cycle-azote":{"date":"2026-12-14","hints":2}}',
    );
    const counter = window as unknown as { aqfishPrints: number };
    counter.aqfishPrints = 0;
    window.print = () => {
      counter.aqfishPrints += 1;
    };
  });
  await page.goto('/?vitesse=0&camera=three-quarter');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();
}

test('bilan de la classe : tous les scénarios, réussites notées, imprimé seul, rien d’envoyé', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openGuide(page);

  const button = page.locator('[data-guide-class-summary]');
  await expect(button).toHaveText('Bilan de la classe');
  await button.scrollIntoViewIfNeeded();
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.mouse.move(1, 1);
    await page.screenshot({ path: `${captureDir}/three-quarter-guide-bilan-classe.png` });
  }

  await button.click();
  const sheet = page.locator('[data-class-summary]');
  await expect(sheet).toBeVisible();
  await expect(page.locator('[data-beginner-guide]')).toBeHidden();
  await expect(sheet.locator('[data-class-summary-meta]')).toHaveText(
    /Scénarios terminés : 2 sur \d+/,
  );
  await expect(sheet.locator('[data-class-summary-row="cycle-azote"]')).toContainText(
    /Terminé\s*14 décembre 2026\s*2/,
  );
  await expect(sheet.locator('[data-class-summary-row="plantes-nitrates"]')).toContainText(
    'non noté',
  );
  await expect(
    sheet.locator('[data-class-summary-row][data-status="non-commence"]').first(),
  ).toBeVisible();
  await expect(page.locator('[data-class-summary-print]')).toBeFocused();
  if (captureDir) {
    await page.screenshot({ path: `${captureDir}/three-quarter-bilan-classe.png` });
  }

  // « Imprimer » : la boîte du navigateur, aucun envoi hors lecture d'un fichier du site.
  const origin = new URL(page.url()).origin;
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' || new URL(request.url()).origin !== origin) {
      requests.push(`${request.method()} ${request.url()}`);
    }
  });
  await page.locator('[data-class-summary-print]').click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { aqfishPrints: number }).aqfishPrints))
    .toBe(1);
  await page.waitForTimeout(300);
  expect(requests).toEqual([]);

  // Média print : le bilan seul (ni guide, ni bac), boutons masqués.
  await page.emulateMedia({ media: 'print' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('canvas').first()).toBeHidden();
  await expect(page.locator('[data-class-summary-print]')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });

  // Échap : le bilan seul se ferme, le guide revient, le focus sur le bouton.
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();
  await expect(button).toBeFocused();
  expect(errors).toEqual([]);
});
