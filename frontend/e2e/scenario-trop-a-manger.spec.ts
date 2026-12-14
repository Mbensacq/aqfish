import { expect, test, type Page } from '@playwright/test';

import { scenarioStartWorld } from '../src/app/sim/classroom-scenario';
import {
  OVERFEEDING_LEFTOVERS,
  OVERFEEDING_SCENARIO,
} from '../src/app/sim/classroom-scenario-overfeeding';
import { createDayClock } from '../src/app/sim/daylight';
import { serializeWorld } from '../src/app/sim/save';
import { fermerReglages, ouvrirReglages } from './outils-panneau';
import { card, foodCount, hostEl, openSession } from './outils-seance';

/**
 * Scénario « Trop à manger » (#1178, ADR 0214) : ouvert par son lien, il part d'un bac tropical
 * au sol couvert de restes. Les restes pourrissent en une demi-minute de jeu : pour les garder
 * le temps des gestes, on importe le bac de départ simulation en pause, midi figé, un peu après
 * le lancement (piège du cycle 179 : importer plutôt qu'attendre). Le siphon de la séance
 * d'entretien coche « Siphonner », un clic sur « Nourrir » coche la ration. La baisse de
 * l'ammoniaque est testée à gros pas (`sim/classroom-scenarios-restes.spec.ts`).
 */

/** Bac de départ du scénario, dix minutes de jeu après le lancement, en pause. */
function pausedStartTank(): string {
  const world = scenarioStartWorld(OVERFEEDING_SCENARIO);
  world.time = 600;
  world.tick = 60 * world.time;
  return serializeWorld(world, { speed: 0, clock: createDayClock(12, 1200, true) });
}

async function importPausedTank(page: Page): Promise<void> {
  await ouvrirReglages(page, 'Sauvegarde et partage');
  await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
    name: 'trop-a-manger.json',
    mimeType: 'application/json',
    buffer: Buffer.from(pausedStartTank()),
  });
  await expect(hostEl(page)).toHaveAttribute('data-aqfish-speed', '0');
  await fermerReglages(page);
}

/**
 * Passage du siphon en vue de dessus sur les deux rangées de restes (vers 45 % et 55 % de la
 * hauteur), entre le panneau du scénario à gauche et l'aide-mémoire à droite : un glissé qui
 * commence sur un panneau ne touche pas le bac (`sweepMouse` part de 20 % de la largeur).
 */
async function sweepFloor(page: Page): Promise<void> {
  const box = (await page.locator('app-aquarium-host canvas').boundingBox())!;
  for (const row of [0.44, 0.5, 0.56]) {
    const y = box.y + box.height * row;
    await page.mouse.move(box.x + box.width * 0.3, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.72, y, { steps: 8 });
    await page.mouse.up();
  }
}

test('« Trop à manger » : restes au sol, siphon de la séance puis petite ration', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(420_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=trop-a-manger');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Trop à manger');
  await expect(panel).toHaveAttribute('data-step', 'siphon');
  await expect(panel).toHaveAttribute('data-done', '0');

  await importPausedTank(page);
  expect(await foodCount(page)).toBe(OVERFEEDING_LEFTOVERS);
  await expect(panel).toHaveAttribute('data-step', 'siphon');

  await page.locator('[data-preset="top"]').click();
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    // Rapproché : les granulés sont petits, le cadre montre les restes autour des rochers.
    await page.mouse.move(640, 360);
    for (let notch = 0; notch < 4; notch++) {
      await page.mouse.wheel(0, -400);
      await page.waitForTimeout(100);
    }
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${captureDir}/scenario-trop-a-manger-top.png` });
    await page.locator('[data-preset="top"]').click();
    await page.waitForTimeout(1000);
  }

  await openSession(page);
  if ((await card(page).getAttribute('data-step')) === 'vitres') {
    await card(page).locator('[data-care-skip]').click();
  }
  await expect(card(page)).toHaveAttribute('data-step', 'siphon');
  await sweepFloor(page);
  await expect.poll(() => foodCount(page)).toBeLessThan(OVERFEEDING_LEFTOVERS);
  await card(page).locator('[data-care-done]').click();
  await expect(card(page)).not.toHaveAttribute('data-step', 'siphon');
  await expect(panel).toHaveAttribute('data-step', 'ration');
  await expect(panel).toHaveAttribute('data-done', '1');

  // Séance remise à plus tard : la touche G nourrit hors de ses boutons.
  await card(page).locator('[data-care-close]').click();
  await expect(card(page)).toHaveCount(0);
  const left = await foodCount(page);
  await page.keyboard.press('g');
  await expect.poll(() => foodCount(page)).toBeGreaterThan(left);
  // En pause, le scénario relit le bac à chaque relevé de l'eau : on relance le temps. Les
  // granulés de la ration sont mangés ou pourrissent, le sol se vide : « Vérifier qu'il ne reste
  // rien » se coche à son tour.
  await ouvrirReglages(page, 'Temps');
  await page.getByRole('slider', { name: 'Vitesse de la simulation' }).fill('4');
  await fermerReglages(page);
  const done = async () => Number(await panel.getAttribute('data-done'));
  await expect.poll(done, { timeout: 120_000 }).toBeGreaterThanOrEqual(3);
  await expect(page.locator('[data-scenario-step="eaten"]')).toHaveAttribute(
    'data-checked',
    'true',
  );
  expect(await foodCount(page)).toBe(0);
  expect(errors).toEqual([]);
});
