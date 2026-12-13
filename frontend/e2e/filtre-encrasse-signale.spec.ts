import { expect, test, type Page } from '@playwright/test';

import { createDayClock } from '../src/app/sim/daylight';
import { serializeWorld } from '../src/app/sim/save';
import { createDefaultWorld } from '../src/app/sim/world';
import type { MutableWorld } from '../src/app/sim/world-types';
import { frenchOnScreen } from './outils-francais';
import { fermerReglages, ouvrirReglages } from './outils-panneau';
import { card, hostEl } from './outils-seance';

/**
 * Filtre encrassé signalé (issue #1164, lot 3 de l'épopée v1.52) : un bac dont l'éponge a
 * dépassé le seuil d'alerte (`SPONGE_CLOGGED_ALERT`) l'annonce au tableau de bord (alerte
 * « Filtre encrassé ») et dans le calendrier d'entretien, avec le geste à faire ; la séance
 * « Entretenir le bac », étape « Le filtre », montre l'état de l'éponge avant et après ; une fois
 * l'éponge rincée, l'alerte disparaît. Bac importé simulation à l'arrêt (piège du cycle 179).
 */

const sponge = (page: Page) => page.locator('[data-dashboard-status] [data-alert="sponge"]');

/** Bac tropical par défaut, éponge encrassée à 62 %, simulation en pause, midi figé. */
function cloggedTank(): string {
  const world: MutableWorld = createDefaultWorld(42);
  world.water = { ...world.water, spongeDirt: 0.62 };
  return serializeWorld(world, { speed: 0, clock: createDayClock(12, 1200, true) });
}

async function importCloggedTank(page: Page): Promise<void> {
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'eponge.json',
    mimeType: 'application/json',
    buffer: Buffer.from(cloggedTank()),
  });
  await expect(hostEl(page)).toHaveAttribute('data-aqfish-speed', '0');
  await fermerReglages(page);
}

/** Ouvre l'application (graine 42, guide déjà vu) et renvoie les erreurs de la page. */
async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
    localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
  });
  await page.goto('/?seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

test.describe('filtre encrassé signalé (#1164)', () => {
  test('alerte, calendrier, séance avant / après, alerte levée au rinçage', async ({
    page,
  }, testInfo) => {
    testInfo.setTimeout(180_000);
    const errors = await open(page);
    await expect(sponge(page)).toHaveCount(0);
    await importCloggedTank(page);

    await expect(sponge(page)).toContainText('Filtre encrassé');
    await expect(sponge(page)).toHaveAttribute('data-severity', 'attention');
    const captureDir = process.env['CAPTURE_DIR'];
    if (captureDir) {
      // Vue `front` du critère de lisibilité : l'alerte ne recouvre aucun animal.
      await page.locator('[data-preset="front"]').click();
      // Animation réelle de la caméra jusqu'à la vue de face.
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${captureDir}/filtre-encrasse-alerte-front.png` });
    }
    await sponge(page).locator('button').click();
    await expect(page.locator('[data-dashboard-status]')).toContainText('encrassée à 62 %');
    await expect(page.locator('[data-dashboard-status]')).toContainText(
      'Rincer l’éponge dans l’eau du bac',
    );

    await page.locator('[data-maintenance]').click();
    await expect(
      page.locator('[data-maintenance-task="filter"] [data-maintenance-sponge]'),
    ).toHaveText('Éponge encrassée à 62 % : la rincer dans l’eau du bac.');
    if (captureDir) {
      await page.screenshot({ path: `${captureDir}/filtre-encrasse-calendrier.png` });
    }
    await page.locator('[data-care-session-open]').click();
    await expect(card(page)).toBeVisible();
    await card(page).locator('[data-care-skip]').click();
    await card(page).locator('[data-care-skip]').click();
    await expect(card(page)).toHaveAttribute('data-step', 'filtre');
    await expect(card(page).locator('[data-care-sponge-before]')).toHaveText(
      'Avant : éponge encrassée à 62 %.',
    );
    await expect(card(page).locator('[data-care-sponge-after]')).toHaveCount(0);
    await card(page).locator('[data-care-rinse="bac"]').click();
    await expect(card(page).locator('[data-care-sponge-after]')).toHaveText(
      'Après le rinçage : éponge propre (0 %).',
    );
    if (captureDir) {
      await page.screenshot({ path: `${captureDir}/filtre-encrasse-seance.png` });
    }

    await card(page).locator('[data-care-done]').click();
    await expect(card(page)).toHaveAttribute('data-step', 'eau');
    await expect(sponge(page)).toHaveCount(0);
    await card(page).locator('[data-care-close]').click();
    await page.locator('[data-maintenance]').click();
    await expect(page.locator('[data-maintenance-sponge]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test.describe('en anglais', () => {
    test.use({ locale: 'en-US' });

    test('alerte, calendrier et étape « filtre » sans français', async ({ page }, testInfo) => {
      testInfo.setTimeout(180_000);
      const errors = await open(page);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await importCloggedTank(page);
      await expect(sponge(page)).toContainText('Clogged filter');
      await sponge(page).locator('button').click();
      const found = await frenchOnScreen(page, 'alerte');

      await page.locator('[data-maintenance]').click();
      await expect(page.locator('[data-maintenance-sponge]')).toHaveText(
        'Sponge 62% clogged: rinse it in tank water.',
      );
      found.push(...(await frenchOnScreen(page, 'calendrier')));

      await openSessionFromOpenCalendar(page);
      await card(page).locator('[data-care-skip]').click();
      await card(page).locator('[data-care-skip]').click();
      await expect(card(page)).toHaveAttribute('data-step', 'filtre');
      await expect(card(page).locator('[data-care-sponge-before]')).toHaveText(
        'Before: sponge 62 % clogged.',
      );
      await card(page).locator('[data-care-rinse="bac"]').click();
      await expect(card(page).locator('[data-care-sponge-after]')).toHaveText(
        'After rinsing: clean sponge (0 %).',
      );
      found.push(...(await frenchOnScreen(page, 'séance, filtre')));
      expect(found).toEqual([]);
      expect(errors).toEqual([]);
    });
  });
});

/** Ouvre la séance depuis le calendrier déjà déplié (`openSession` le déplie d'abord). */
async function openSessionFromOpenCalendar(page: Page): Promise<void> {
  await page.locator('[data-care-session-open]').click();
  await expect(card(page)).toBeVisible();
}
