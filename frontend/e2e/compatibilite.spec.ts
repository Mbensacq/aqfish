import { expect, test, type Page } from '@playwright/test';
import { ouvrirReglages } from './outils-panneau';

/**
 * Compatibilité des espèces (issue #209) : le panneau signale chaque mélange déconseillé de
 * la population réelle par un libellé texte, qui suit les effectifs.
 */

const hostEl = (page: Page) => page.locator('app-aquarium-host');
const warnings = (page: Page) => page.locator('[data-section="population"] [data-mix-warning]');
const slider = (page: Page, ofPlural: string) =>
  page.getByRole('slider', { name: `Curseur du nombre ${ofPlural}` });

async function open(page: Page, search: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/${search}`);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  return errors;
}

test.describe('Compatibilité des espèces (#209)', () => {
  test('bac tropical par défaut : aucun mélange déconseillé', async ({ page }) => {
    const errors = await open(page, '?seed=42');
    await ouvrirReglages(page, 'Population');
    await expect(page.locator('[data-section="population"] [data-species]')).toHaveCount(17);
    await expect(warnings(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('paludarium : axolotl déconseillé avec grenouilles et tritons, libellé qui suit les effectifs', async ({
    page,
  }) => {
    // Paludarium mixte d'avant #271 : ni axolotls (#271) ni tritons (#811) par défaut, on les ajoute.
    const errors = await open(
      page,
      '?seed=42&environnement=paludarium&population=axolotl:2,triton:2',
    );
    await ouvrirReglages(page, 'Population');
    await expect(warnings(page)).toHaveText([
      'Mélange déconseillé : axolotls et sonneurs orientaux (prédateur)',
      'Mélange déconseillé : axolotls et tritons à ventre de feu (prédateur)',
    ]);
    // Alerte du tableau de bord (#271), « attention ».
    const alert = page.locator('[data-dashboard-status] [data-alert="mix"]');
    await expect(alert).toHaveAttribute('data-severity', 'attention');
    await expect(alert).toContainText('Mélange déconseillé');

    // Sans tritons : il ne reste que le couple axolotl et grenouille.
    await slider(page, 'de tritons à ventre de feu').fill('0');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /triton:0/);
    await expect(warnings(page)).toHaveText([
      'Mélange déconseillé : axolotls et sonneurs orientaux (prédateur)',
    ]);

    // Un seul axolotl : le libellé reste. (Le paludarium par défaut est au-delà de sa capacité,
    // ADR 0171 : en mode soins, un axolotl retiré ne revient plus, #809 ; on descend donc.)
    await slider(page, 'd’axolotls').fill('1');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /axolotl:1/);
    await expect(warnings(page)).toHaveText([
      'Mélange déconseillé : axolotls et sonneurs orientaux (prédateur)',
    ]);

    // Sans axolotls : plus aucun mélange déconseillé.
    await slider(page, 'd’axolotls').fill('0');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /axolotl:0/);
    await expect(warnings(page)).toHaveCount(0);
    await expect(alert).toHaveCount(0);
    expect(errors).toEqual([]);
  });
  test('espèces d’eau douce du lot 1 : cohabitation avec néon, guppy et corydoras sans mélange déconseillé', async ({
    page,
  }) => {
    const errors = await open(
      page,
      '?seed=42&population=rasbora:4,tetra:4,kuhli:3,gourami:2,neon:4,guppy:3,corydoras:3',
    );
    await ouvrirReglages(page, 'Population');
    // Les nouvelles espèces cohabitent avec les anciennes : aucun avertissement.
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /gourami:2/);
    await expect(warnings(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('espèces d’eau douce du lot 2 : cohabitation avec le bac tropical sans mélange déconseillé, effectifs réglables', async ({
    page,
  }) => {
    const errors = await open(
      page,
      '?seed=42&population=platy:3,danio:5,ancistrus:1,otocinclus:3,neon:4,guppy:3,corydoras:3',
    );
    await ouvrirReglages(page, 'Population');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /otocinclus:3/);
    await expect(warnings(page)).toHaveCount(0);
    // Les quatre curseurs existent au panneau, sans code d'interface propre à l'espèce.
    for (const ofPlural of [
      'de platys',
      'de danios zébrés',
      'd’ancistrus communs',
      'd’otocinclus',
    ]) {
      await expect(slider(page, ofPlural)).toBeVisible();
    }
    await slider(page, 'de danios zébrés').fill('0');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /danio:0/);
    await expect(warnings(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('espèces d’eau douce du lot 3 : gourami miel déconseillé avec le gourami nain, libellé qui suit les effectifs', async ({
    page,
  }) => {
    const errors = await open(
      page,
      '?seed=42&population=braise:10,molly:3,miel:2,gourami:2,neon:4,guppy:0,corydoras:0',
    );
    await ouvrirReglages(page, 'Population');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /miel:2/);
    // Tétra braise et molly : paisibles ; seuls les deux gouramis territoriaux se disputent.
    await expect(warnings(page)).toHaveCount(1);
    for (const ofPlural of ['de tétras braise', 'de mollys', 'de gouramis miel']) {
      await expect(slider(page, ofPlural)).toBeVisible();
    }
    await slider(page, 'de gouramis miel').fill('0');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /miel:0/);
    await expect(warnings(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('espèces d’eau douce du lot 4 : xipho déconseillé avec la crevette cerise, néritine paisible', async ({
    page,
  }) => {
    const errors = await open(
      page,
      '?seed=42&population=xipho:3,cerise:8,neritine:2,neon:4,guppy:0,corydora:0',
    );
    await ouvrirReglages(page, 'Population');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /cerise:8/);
    // Le xipho mange les crevettes naines (#425) ; la néritine ne gêne personne.
    await expect(warnings(page)).toHaveCount(1);
    await slider(page, 'de xiphos').fill('0');
    await expect(hostEl(page)).toHaveAttribute('data-aqfish-population', /xipho:0/);
    await expect(warnings(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  // Paludarium : population sans mélange par défaut, on ajoute axolotls et tritons comme ci-dessus.
  for (const { environnement, population, libelles } of [
    { environnement: 'tropical', population: '', libelles: [] },
    { environnement: 'bassin', population: '', libelles: [] },
    { environnement: 'recif', population: '', libelles: [] },
    {
      environnement: 'paludarium',
      population: '&population=axolotl:2,triton:2',
      libelles: [
        'Mélange déconseillé : axolotls et sonneurs orientaux (prédateur)',
        'Mélange déconseillé : axolotls et tritons à ventre de feu (prédateur)',
      ],
    },
  ]) {
    test(`${environnement} à minuit : ${libelles.length} mélange(s) déconseillé(s), aucune erreur`, async ({
      page,
    }) => {
      const errors = await open(
        page,
        `?seed=42&environnement=${environnement}&heure=0${population}`,
      );
      // Un identifiant inconnu retombe sur le bac tropical : le cas doublerait un autre (#222).
      await expect(hostEl(page)).toHaveAttribute('data-aqfish-environment', environnement);
      await ouvrirReglages(page, 'Population');
      await expect(warnings(page)).toHaveCount(libelles.length);
      await expect(warnings(page)).toHaveText(libelles);
      expect(errors).toEqual([]);
    });
  }
});
