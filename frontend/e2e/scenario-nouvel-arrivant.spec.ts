import { expect, test, type Page } from '@playwright/test';

import { NEWCOMER_SPECIES } from '../src/app/sim/classroom-scenario-newcomer';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Scénario « Un nouvel arrivant » (#1177, ADR 0214) : ouvert par son lien, il part d'un bac
 * tropical où vient d'arriver un guppy porteur des points blancs. « Isoler en quarantaine » puis
 * le transfert à l'épuisette valident l'isolement, la dose de médicament dans la quarantaine seule
 * valide le soin, par les gestes réels. L'observation et le bac principal resté sain sont testés à
 * gros pas (`sim/classroom-scenarios-arrivant.spec.ts`) : un import de sauvegarde remplacerait la
 * pièce, quarantaine comprise.
 */

const TANK_CATEGORY = 'Bac et milieu';

const list = (page: Page) => page.locator('[data-section="bacs"]');

/** Choisit `value` dans la liste `selector` de la section des bacs. */
async function choose(page: Page, selector: string, value: string): Promise<void> {
  const select = list(page).locator(selector);
  await select.selectOption(value);
  await expect(select).toHaveValue(value);
}

test('« Un nouvel arrivant » : quarantaine installée, guppy isolé puis soigné à part', async ({
  page,
}, testInfo) => {
  // La pièce et ses bacs sont lents sous le rendu logiciel des tests (cf. quarantaine.spec).
  testInfo.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scenario=nouvel-arrivant');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toContainText('Scénario : Un nouvel arrivant');
  await expect(panel).toHaveAttribute('data-step', 'isolate');
  await expect(panel).toHaveAttribute('data-done', '0');

  // « Réglages » replie le panneau du scénario (panneaux exclusifs) : on relit l'avancement une
  // fois refermés (docs/PIEGES.md, cycle 445).
  await ouvrirReglages(page, TANK_CATEGORY);
  await list(page).locator('[data-quarantine-install]').click();
  const quarantineTank = list(page).locator('[data-tank]', { hasText: 'Quarantaine' });
  await expect(quarantineTank).toHaveCount(1);
  const quarantineId = (await quarantineTank.getAttribute('data-tank')) ?? '';
  await choose(page, '[data-transfer-species]', NEWCOMER_SPECIES);
  await choose(page, '[data-transfer-target]', quarantineId);
  await list(page).locator('[data-transfer]').click();
  await expect(list(page).locator('[data-transfer-notice]')).toContainText(
    'Guppy transféré dans « Quarantaine »',
  );
  await fermerReglages(page);
  await expect(panel).toHaveAttribute('data-step', 'treat');

  await ouvrirReglages(page, TANK_CATEGORY);
  await list(page).locator('[data-quarantine-treatment="medicament"]').click();
  await expect(list(page).locator('[data-transfer-notice]')).toContainText('« Quarantaine » :');
  await fermerReglages(page);
  await expect(panel).toHaveAttribute('data-step', 'observe');
  await expect(panel).toHaveAttribute('data-done', '2');

  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    // Le bac de quarantaine est posé dans la pièce : on l'affiche pour le voir à côté du bac.
    await ouvrirReglages(page, TANK_CATEGORY);
    await page.getByRole('checkbox', { name: 'Afficher la pièce' }).check();
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-room', 'true');
    await fermerReglages(page);
    await page.locator('[data-preset="three-quarter"]').click();
    await page.waitForTimeout(1500);
    // Recul de la caméra : la quarantaine, posée au sol, entre dans le cadre.
    await page.mouse.move(640, 400);
    for (let notch = 0; notch < 8; notch++) {
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(100);
    }
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${captureDir}/scenario-nouvel-arrivant-three-quarter.png` });
  }
  expect(errors).toEqual([]);
});
