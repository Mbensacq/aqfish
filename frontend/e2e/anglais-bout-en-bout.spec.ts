import { expect, test, type Page } from '@playwright/test';

import { ENVIRONMENT_IDS } from '../src/app/sim/environment';
import { SAVE_FORMAT } from '../src/app/sim/save';
import { WATER_KITS } from '../src/app/sim/water-test';
import { SETTINGS_CATEGORIES } from '../src/app/ui/settings-window/settings-categories';
import {
  ENGLISH_EXCEPTIONS,
  frenchLines,
  frenchOnScreen,
  looksFrench,
  MAX_EXCEPTIONS,
} from './outils-francais';
import { fermerReglages, fenetreReglages, toggle } from './outils-panneau';
import { openSession } from './outils-seance';

/**
 * Interface anglaise de bout en bout (#1083, critère 1 de #1010) : un navigateur en anglais
 * parcourt les écrans de l'application, et tout texte visible où reste du français (lettre
 * accentuée, mot outil) fait échouer le test, écran et ligne nommés. Simulation à l'arrêt
 * (`vitesse=0`). Repérage et exceptions : `e2e/outils-francais.ts`.
 */
test.use({ locale: 'en-US' });

/** Erreurs de la page, relevées jusqu'à la fin du test (rechargements compris). */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Ouvre l'application en anglais (graine 42), simulation à l'arrêt. */
async function openEnglish(page: Page, search: string): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
    localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
  });
  await page.goto(`/?seed=42&vitesse=0${search}`);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
}

/** Ouvre « Settings » si besoin, puis la catégorie `id` (téléphone : « Back » d'abord). */
async function openCategory(page: Page, id: string): Promise<void> {
  if ((await toggle(page).getAttribute('aria-expanded')) !== 'true') {
    await toggle(page).click();
  }
  const back = fenetreReglages(page).locator('[data-settings-back]');
  if (await back.isVisible()) {
    await back.click();
  }
  await fenetreReglages(page).locator(`[data-settings-category="${id}"]`).click();
  await expect(page.locator('[data-settings-content]')).toHaveAttribute(
    'data-settings-content',
    id,
  );
}

test.describe('Interface anglaise de bout en bout (#1083)', () => {
  test('contre-exemple : un texte français injecté est repéré', async ({ page }) => {
    // Règles seules : accents, mots outils entiers, casse ignorée, exceptions retirées.
    expect(looksFrench('Water change done')).toBe(false);
    expect(looksFrench('Table of the tank, a tale')).toBe(false);
    expect(looksFrench('Eau changée')).toBe(true);
    expect(looksFrench('Nettoyer LES vitres')).toBe(true);
    expect(looksFrench('Language: Français')).toBe(false);
    // Libellés courts du tableau de bord (#1105) : mots seuls, ou ligne entière ambiguë.
    expect(looksFrench('Faim')).toBe(true);
    expect(looksFrench('Malades')).toBe(true);
    expect(looksFrench('Bonne')).toBe(true);
    expect(looksFrench('Bon')).toBe(true);
    expect(looksFrench('Critique')).toBe(true);
    expect(looksFrench('A bon voyage critique of the tank')).toBe(false);
    expect(looksFrench('Good')).toBe(false);
    expect(ENGLISH_EXCEPTIONS.length).toBeLessThanOrEqual(MAX_EXCEPTIONS);
    expect(frenchLines('x', 'Fine\nPour le bac\nFine')).toEqual(['x : Pour le bac']);

    // Page réelle : le contrôle ne voit rien, puis repère un texte français ajouté au document.
    const errors = watchErrors(page);
    await openEnglish(page, '');
    expect(await frenchOnScreen(page, 'accueil')).toEqual([]);
    await page.evaluate(() => {
      const p = document.createElement('p');
      p.textContent = 'Nettoyer les vitres avec la raclette';
      document.body.append(p);
    });
    expect(await frenchOnScreen(page, 'injecté')).toEqual([
      'injecté : Nettoyer les vitres avec la raclette',
    ]);
    // Aide-mémoire déplié (ouvert par défaut sur bureau), contrôlé plus haut sans lacune tolérée :
    // traduit (#1092).
    await expect(page.locator('#aide-commandes [data-command="vue-cote"] dd')).toHaveText(
      'Side view',
    );
    expect(errors).toEqual([]);
  });

  test('réglages, sauvegarde refusée, séance, pharmacie, journal, tableau de bord', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    await openEnglish(page, '');
    const found: string[] = [];

    // Tableau de bord : bandeau d'état, calendrier d'entretien et bilan dépliés.
    found.push(...(await frenchOnScreen(page, 'tableau de bord')));
    await page.locator('[data-maintenance]').click();
    found.push(...(await frenchOnScreen(page, 'entretien')));
    await page.locator('[data-review]').click();
    found.push(...(await frenchOnScreen(page, 'bilan')));
    // Journal, ouvert depuis le bilan.
    await page.locator('[data-journal]').click();
    found.push(...(await frenchOnScreen(page, 'journal')));

    // Réglages : chaque catégorie de la fenêtre.
    for (const category of SETTINGS_CATEGORIES) {
      await openCategory(page, category.id);
      found.push(...(await frenchOnScreen(page, `réglages ${category.id}`)));
    }

    // Sauvegarde refusée : version inconnue.
    await openCategory(page, 'sauvegarde');
    await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
      name: 'version.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ format: SAVE_FORMAT, schema: 99 })),
    });
    await expect(page.getByRole('alert')).toContainText('Import refused');
    found.push(...(await frenchOnScreen(page, 'sauvegarde refusée')));
    await fermerReglages(page);

    // Séance d'entretien : première étape.
    await openSession(page);
    found.push(...(await frenchOnScreen(page, 'séance')));
    await page.locator('[data-care-session] [data-care-close]').click();

    // Pharmacie.
    await page.locator('[data-pharmacy-toggle]').click();
    await expect(page.locator('#pharmacie-bac')).toBeVisible();
    found.push(...(await frenchOnScreen(page, 'pharmacie')));

    expect(found).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('résultat de chaque kit de test de l’eau, conseil compris (#1110)', async ({ page }) => {
    test.setTimeout(120_000);
    const found: string[] = [];
    const errors = watchErrors(page);
    // Résultat prêt au chargement (`test-eau=`), pharmacie ouverte.
    for (const kit of WATER_KITS) {
      await openEnglish(page, `&test-eau=${kit}`);
      await page.locator('[data-pharmacy-toggle]').click();
      await expect(page.locator('[data-water-test]')).toHaveAttribute('data-state', 'termine');
      await expect(page.locator('[data-water-test-advice]')).not.toBeEmpty();
      found.push(...(await frenchOnScreen(page, `test de l’eau ${kit}`)));
    }
    expect(found).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('wiki de chaque milieu, guide du débutant, avant d’acheter, album', async ({ page }) => {
    test.setTimeout(240_000);
    const found: string[] = [];
    const errors = watchErrors(page);

    // Wiki : une fiche d'une espèce présente dans chaque milieu.
    for (const environment of ENVIRONMENT_IDS) {
      await openEnglish(page, `&environnement=${environment}`);
      await page.locator('[data-wiki-toggle]').click();
      const wiki = page.locator('#wiki-especes');
      found.push(...(await frenchOnScreen(page, `wiki ${environment}`)));
      await wiki.locator('[data-wiki-list="present"] [data-wiki-species]').first().click();
      await expect(wiki.locator('[data-wiki-sheet]')).toBeVisible();
      found.push(...(await frenchOnScreen(page, `fiche ${environment}`)));
    }

    // Guide du débutant, ouvert depuis le wiki.
    await page.locator('#wiki-especes [data-wiki-back]').click();
    await page.locator('#wiki-especes [data-wiki-beginner-guide]').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    found.push(...(await frenchOnScreen(page, 'guide du débutant')));

    // « Avant d'acheter », depuis le parcours du premier bac.
    await openEnglish(page, '');
    await page.locator('[data-first-tank-buy]').click();
    await expect(page.locator('app-purchase-verdict')).toBeVisible();
    found.push(...(await frenchOnScreen(page, 'avant d’acheter')));

    // Album photo, une photo prise.
    await openEnglish(page, '');
    await page.locator('[data-album-toggle]').click();
    await page.locator('[data-album-add]').click();
    await expect(page.locator('[data-album-photo]')).toHaveCount(1);
    found.push(...(await frenchOnScreen(page, 'album')));

    expect(found).toEqual([]);
    expect(errors).toEqual([]);
  });
});
