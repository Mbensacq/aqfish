import { expect, test, type Page } from '@playwright/test';

import { NITROGEN_CYCLE_SCENARIO } from '../src/app/sim/classroom-scenario';
import { frenchOnScreen } from './outils-francais';

/**
 * Fiche de l'enseignant (#1146, ADR 0214) : depuis la liste des scénarios du guide, la fiche
 * s'ouvre par-dessus le guide (but, durée, consignes, valeurs attendues, réponse) ; au média
 * `print`, la feuille globale du bilan (`styles.scss`) ne garde qu'elle, sur fond blanc, sans
 * ligne coupée ; « Imprimer » n'envoie rien ; Échap la ferme et rend le guide.
 */

async function openGuide(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
    const counter = window as unknown as { aqfishPrints: number };
    counter.aqfishPrints = 0;
    window.print = () => {
      counter.aqfishPrints += 1;
    };
  });
  await page.goto('/?vitesse=0');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();
}

test('fiche de l’enseignant : ouverte depuis la liste, imprimée seule, rien d’envoyé', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openGuide(page);

  const button = page.locator('[data-guide-scenario-sheet="cycle-azote"]');
  await button.click();
  const sheet = page.locator('[data-teacher-sheet="cycle-azote"]');
  await expect(sheet).toBeVisible();
  await expect(page.locator('[data-beginner-guide]')).toBeHidden();
  await expect(sheet).toContainText('Fiche de l’enseignant : Le cycle de l’azote');
  await expect(sheet.locator('[data-teacher-sheet-goal]')).toHaveText(NITROGEN_CYCLE_SCENARIO.goal);
  await expect(sheet.locator('[data-teacher-sheet-step]')).toHaveCount(
    NITROGEN_CYCLE_SCENARIO.steps.length,
  );
  await expect(sheet.locator('[data-teacher-sheet-step="ammonia"]')).toContainText(
    'Valeur attendue : Ammoniaque : au moins 0,05 mg/L',
  );
  await expect(sheet.locator('[data-teacher-sheet-answer]')).toHaveText(
    NITROGEN_CYCLE_SCENARIO.conclusion,
  );
  await expect(page.locator('[data-teacher-sheet-print]')).toBeFocused();

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await page.screenshot({ path: `${captureDir}/scenario-fiche-enseignant-front.png` });
  }

  // « Imprimer » : la boîte du navigateur, aucun envoi hors lecture d'un fichier du site.
  const origin = new URL(page.url()).origin;
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' || new URL(request.url()).origin !== origin) {
      requests.push(`${request.method()} ${request.url()}`);
    }
  });
  await page.locator('[data-teacher-sheet-print]').click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { aqfishPrints: number }).aqfishPrints))
    .toBe(1);
  await page.waitForTimeout(300);
  expect(requests).toEqual([]);

  // Média print : la fiche seule (ni guide, ni bac), fond blanc, boutons masqués.
  await page.emulateMedia({ media: 'print' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('canvas').first()).toBeHidden();
  await expect(page.locator('[data-teacher-sheet-print]')).toBeHidden();
  const styles = await sheet.evaluate((element) => {
    const item = element.querySelector('li')!;
    return {
      background: getComputedStyle(element).backgroundColor,
      page: getComputedStyle(document.body).backgroundColor,
      item: getComputedStyle(item).breakInside,
      position: getComputedStyle(element.parentElement!).position,
    };
  });
  expect(styles).toEqual({
    background: 'rgb(255, 255, 255)',
    page: 'rgb(255, 255, 255)',
    item: 'avoid',
    position: 'static',
  });
  if (captureDir) {
    await page.screenshot({ path: `${captureDir}/scenario-fiche-enseignant-impression.png` });
  }

  // Retour à l'écran : Échap ferme la fiche seule, le guide revient, focus sur le bouton.
  await page.emulateMedia({ media: 'screen' });
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();
  await expect(button).toBeFocused();
  expect(errors).toEqual([]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('fiche de l’enseignant en anglais, sans reste français', async ({ page }, testInfo) => {
    testInfo.setTimeout(90_000);
    await openGuide(page);
    await page.locator('[data-guide-scenario-sheet="filtre-encrasse"]').click();
    const sheet = page.locator('[data-teacher-sheet="filtre-encrasse"]');
    await expect(sheet).toContainText("Teacher's sheet: ");
    await expect(sheet.locator('[data-teacher-sheet-step="ammonia"]')).toContainText(
      'Expected value: Ammonia: at most',
    );
    await expect(sheet.locator('[data-teacher-sheet-step="rinse"]')).toContainText(
      'Expected value: Filter sponge clogged: at most 10%',
    );
    await expect(sheet).not.toContainText('does not simulate');
    expect(await frenchOnScreen(page, 'fiche de l’enseignant')).toEqual([]);
  });
});
