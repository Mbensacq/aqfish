import { expect, test, type Page } from '@playwright/test';

import type { ClassroomScenario } from '../src/app/sim/classroom-scenario';
import { exportScenario } from '../src/app/sim/scenario-import';

/**
 * Import d'un scénario depuis un fichier JSON (#1194, ADR 0214) : depuis la liste des scénarios
 * du guide, un fichier refusé affiche sa raison sans rien lancer ; un fichier valide lance le
 * scénario avec ses propres textes, affichés en texte (aucune balise interprétée), et le bac
 * enregistré n'est pas touché (« Quitter » le retrouve).
 */

/** Scénario d'enseignant : deux consignes, un titre qui contient du HTML. */
const TEACHER_SCENARIO: ClassroomScenario = {
  id: 'ma-seance',
  title: 'Ma séance <b>du mardi</b>',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Observer les néons manger, puis mesurer l’eau.',
  start: { environment: 'tropical', newFilter: false, population: [{ species: 'neon', count: 6 }] },
  steps: [
    {
      id: 'nourrir',
      title: 'Nourrir les néons',
      action: 'Cliquez sur « Nourrir » ou appuyez sur G.',
      why: 'Les néons mangent ce qui tombe près de la surface.',
      hint: 'Le bouton « Nourrir » est en bas de l’écran.',
      condition: { kind: 'fed' },
    },
    {
      id: 'mesurer',
      title: 'Mesurer l’eau',
      action: 'Entretien, en bas : « Fait » sur « Test de l’eau ».',
      why: 'Un test montre un problème avant que les poissons en souffrent.',
      hint: 'Dans le panneau Entretien, cherchez la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
  ],
  conclusion: 'Séance terminée : les néons ont mangé et l’eau est mesurée.',
};

async function openGuide(page: Page): Promise<void> {
  await page.locator('[data-wiki-toggle]').click();
  await page.locator('[data-wiki-beginner-guide]').click();
  await expect(page.locator('[data-beginner-guide]')).toBeVisible();
}

async function chooseFile(page: Page, text: string): Promise<void> {
  await page.locator('[data-scenario-import-file]').setInputFiles({
    name: 'seance.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
}

test('importer un scénario : refus expliqué, puis lancement avec ses textes', async ({
  page,
}, testInfo) => {
  testInfo.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('aqfish.guide-debutant.v1', 'vu'));
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await openGuide(page);
  await expect(page.locator('[data-scenario-import-open]')).toBeVisible();

  // Condition inconnue : refusée, message clair, rien de lancé, le guide reste ouvert.
  await chooseFile(page, exportScenario(TEACHER_SCENARIO).replace('"fed"', '"oxygen-at-least"'));
  const error = page.locator('[data-scenario-import-error]');
  await expect(error).toHaveAttribute('data-code', 'unknown-condition');
  await expect(error).toContainText('steps[0].condition.kind');
  await expect(page.locator('[data-classroom-scenario]')).toHaveCount(0);
  const captureDir = process.env['CAPTURE_DIR'];
  if (captureDir) {
    await error.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${captureDir}/scenario-import-refus.png` });
  }

  await chooseFile(page, exportScenario(TEACHER_SCENARIO));
  await expect(page.locator('[data-beginner-guide]')).toBeHidden();
  const panel = page.locator('[data-classroom-scenario]');
  await expect(panel).toHaveAttribute('data-scenario', 'ma-seance');
  await expect(panel).toHaveAttribute('data-step', 'nourrir');
  await expect(panel.locator('.scenario__title')).toContainText('Ma séance <b>du mardi</b>');
  await expect(panel.locator('.scenario__title b')).toHaveCount(0);
  await expect(panel.locator('[data-scenario-imported]')).toBeVisible();

  await page.keyboard.press('g');
  await expect(panel).toHaveAttribute('data-step', 'mesurer');

  if (captureDir) {
    await page.locator('[data-preset="three-quarter"]').click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${captureDir}/scenario-import-three-quarter.png` });
  }
  expect(errors).toEqual([]);
});
