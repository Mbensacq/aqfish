import { expect, test, type Page } from '@playwright/test';

/**
 * Valeurs alignées sur les références (#995, ADR 0224) telles que le wiki les montre : valeur et
 * statut « Source : … », en français comme en anglais. Simulation à l'arrêt (`vitesse=0`).
 */

const wiki = (page: Page) => page.locator('#wiki-especes');
const row = (page: Page, field: string) => wiki(page).locator(`[data-wiki-field="${field}"]`);

async function openSheet(
  page: Page,
  { environment, species, button }: { environment: string; species: string; button: string },
): Promise<void> {
  await page.goto(`/?seed=42&vitesse=0&environnement=${environment}`);
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await page.getByRole('button', { name: button }).click();
  await wiki(page).locator(`[data-wiki-species="${species}"]`).click();
  await expect(wiki(page).locator(`[data-wiki-sheet="${species}"]`)).toBeVisible();
}

const CASES = [
  {
    environment: 'tropical',
    species: 'neon',
    field: 'temperaturePreferred',
    value: '21 – 25 °C',
    fr: '(Seriously Fish)',
    en: '(Seriously Fish)',
  },
  {
    environment: 'tropical',
    species: 'corydora',
    field: 'adultSize',
    value: '7 cm',
    fr: 'longueur standard',
    en: 'standard length',
  },
  {
    environment: 'recif',
    species: 'clown',
    field: 'adultSize',
    value: '11 cm',
    fr: 'longueur totale',
    en: 'total length',
  },
] as const;

test.describe('valeurs sourcées dans le wiki (#995)', () => {
  for (const { environment, species, field, value, fr } of CASES) {
    test(`${species} : ${value}, avec sa source`, async ({ page }) => {
      await openSheet(page, { environment, species, button: 'Wiki des espèces' });
      await expect(row(page, field)).toContainText(value);
      await expect(row(page, field).locator('[data-wiki-status]')).toContainText('Source :');
      await expect(row(page, field).locator('[data-wiki-status]')).toContainText(fr);
    });
  }

  test.describe('en anglais', () => {
    test.use({ locale: 'en-US' });

    for (const { environment, species, field, value, en } of CASES) {
      test(`${species} : source traduite`, async ({ page }) => {
        await openSheet(page, { environment, species, button: 'Species wiki' });
        await expect(row(page, field)).toContainText(value);
        await expect(row(page, field).locator('[data-wiki-status]')).toContainText('Source:');
        await expect(row(page, field).locator('[data-wiki-status]')).toContainText(en);
      });
    }
  });

  test('le néon garde sa taille en approximation de jeu', async ({ page }) => {
    await openSheet(page, { environment: 'tropical', species: 'neon', button: 'Wiki des espèces' });
    await expect(row(page, 'adultSize')).toContainText('4 cm');
    await expect(row(page, 'adultSize').locator('[data-wiki-status]')).toHaveText(
      'Approximation de jeu',
    );
  });
});
