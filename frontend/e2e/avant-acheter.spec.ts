import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Verdict « avant d'acheter » (issue #981, ADR 0206) : ouvert depuis le parcours « Mon premier
 * aquarium », rempli et refermé au seul clavier ; le verdict se lit au lecteur d'écran (titre,
 * liste nommée, une ligne par constat avec sa source).
 */
test('bocal de 10 L et un poisson rouge, au clavier : verdict défavorable lisible, focus rendu', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
  });
  await page.goto('/?seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

  const open = page.locator('[data-first-tank-buy]');
  await open.focus();
  await page.keyboard.press('Enter');
  const panel = page.getByRole('region', { name: 'Avant d’acheter' });
  await expect(panel).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Avant d’acheter' })).toBeFocused();

  // Fermer, volume, milieu, puis les compteurs d'animaux du milieu choisi.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(panel.getByLabel('Volume d’eau (L)')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('10');
  await page.keyboard.press('Tab');
  await expect(panel.getByLabel('Milieu')).toBeFocused();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('ArrowDown');
  }
  await expect(panel.getByLabel('Milieu')).toHaveValue('eaufroide');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-purchase-count="rouge"]')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('1');
  await page.keyboard.press('Tab');

  await expect(panel.getByRole('heading', { name: 'Verdict : Défavorable' })).toBeVisible();
  const lines = panel.getByRole('list', { name: 'Lignes du verdict' }).getByRole('listitem');
  await expect(lines.first()).toContainText('un poisson rouge demande un bac d’au moins 100 L');
  await expect(lines.first()).toContainText('Source : OATA');
  expect(await lines.count()).toBeGreaterThanOrEqual(4);
  for (const line of await lines.all()) {
    await expect(line.locator('.buy__source')).toHaveText(/^(Source : .+|Approximation de jeu)$/);
  }
  await panel.screenshot({ path: testInfo.outputPath('avant-acheter.png') });

  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(errors).toEqual([]);
});

/**
 * Téléphone, 390 × 844 (#986) : une seule colonne (saisie puis verdict), le panneau défile
 * seul dans la fenêtre et « Fermer » reste visible sans défiler, même tout en bas du verdict.
 */
test('390 × 844 : une colonne, défilement interne, « Fermer » toujours visible, Échap ferme', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
  });
  await page.goto('/?seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

  const open = page.locator('[data-first-tank-buy]');
  await open.click();
  const host = page.locator('app-purchase-verdict');
  const panel = page.getByRole('region', { name: 'Avant d’acheter' });
  await expect(panel).toBeVisible();
  const close = panel.getByRole('button', { name: 'Fermer' });

  // Panneau dans la fenêtre, sans débordement horizontal ; il défile seul.
  const frame = await host.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      wide: el.scrollWidth > el.clientWidth + 1,
      tall: el.scrollHeight > el.clientHeight + 1,
    };
  });
  expect(frame.left).toBeGreaterThanOrEqual(0);
  expect(frame.right).toBeLessThanOrEqual(390);
  expect(frame.top).toBeGreaterThanOrEqual(0);
  expect(frame.bottom).toBeLessThanOrEqual(844);
  expect(frame.wide, 'débordement horizontal').toBe(false);
  expect(frame.tall, 'défilement interne').toBe(true);

  // Une colonne : le verdict vient sous la saisie, sur la même largeur.
  const form = await panel.locator('.buy__form').boundingBox();
  const result = await panel.locator('.buy__result').boundingBox();
  expect(form && result).toBeTruthy();
  expect(result!.y).toBeGreaterThanOrEqual(form!.y + form!.height - 1);
  expect(Math.abs(result!.x - form!.x)).toBeLessThan(1);

  await panel.getByLabel('Volume d’eau (L)').fill('10');
  await panel.getByLabel('Volume d’eau (L)').press('Tab');
  await panel.getByLabel('Milieu').selectOption('eaufroide');
  const rouge = page.locator('[data-purchase-count="rouge"]');
  await rouge.fill('1');
  await rouge.press('Tab');

  const summary = panel.getByRole('heading', { name: 'Verdict : Défavorable' });
  await summary.scrollIntoViewIfNeeded();
  await expect(summary).toBeInViewport();
  const lines = panel.getByRole('list', { name: 'Lignes du verdict' }).getByRole('listitem');
  await expect(lines.first()).toContainText('un poisson rouge demande un bac d’au moins 100 L');

  // Tout en bas du verdict : « Fermer » reste en vue, au-dessus du contenu défilé.
  await host.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(lines.last()).toBeInViewport();
  await expect(close).toBeInViewport({ ratio: 1 });
  const closeBox = await close.boundingBox();
  const hit = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-purchase-close]') !== null,
    { x: closeBox!.x + closeBox!.width / 2, y: closeBox!.y + closeBox!.height / 2 },
  );
  expect(hit, '« Fermer » recouvert par le contenu défilé').toBe(true);
  await page.screenshot({ path: testInfo.outputPath('avant-acheter-390-bas.png') });
  await host.evaluate((el) => el.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('avant-acheter-390-haut.png') });

  await close.focus();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  expect(errors).toEqual([]);
});

/**
 * Parcours complet au clavier (#996, ADR 0209) : six néons dans 60 L, verdict complet
 * (difficulté, entretien, matériel), trois mois en accéléré, puis « Voir ce bac » qui propose
 * le bac au simulateur ; « Importer cet aquarium » l'ouvre.
 */
test('six néons dans 60 L, au clavier : verdict complet, trois mois, « Voir ce bac »', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
  });
  await page.goto('/?seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

  await page.locator('[data-first-tank-buy]').focus();
  await page.keyboard.press('Enter');
  const panel = page.getByRole('region', { name: 'Avant d’acheter' });
  await expect(page.getByRole('heading', { name: 'Avant d’acheter' })).toBeFocused();

  // Fermer, volume (60 L par défaut), milieu (tropical par défaut), puis les néons.
  const neon = page.locator('[data-purchase-count="neon"]');
  await tabUntilFocused(page, neon);
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('6');
  await page.keyboard.press('Tab');

  const lines = panel.getByRole('list', { name: 'Lignes du verdict' });
  await expect(lines.locator('[data-topic="difficulte"]')).toContainText('difficulté facile');
  await expect(lines.locator('[data-topic="entretien"]')).toContainText('min par semaine');
  await expect(lines.locator('[data-topic="materiel"]')).toContainText('chauffage à thermostat');
  await expect(lines.locator('[data-topic="taille"]')).toContainText('taille adulte');

  const run = panel.getByRole('button', { name: 'Lancer les trois mois' });
  await tabUntilFocused(page, run);
  await page.keyboard.press('Enter');
  await expect(panel.locator('[data-purchase-forecast-summary]')).toContainText('Après trois mois');
  const summary = panel.getByRole('list', { name: 'Résumé des trois mois' }).getByRole('listitem');
  await expect(summary.first()).toContainText('arrivée des animaux');
  for (const line of await summary.all()) {
    await expect(line.locator('.buy__source')).toHaveText(/^(Source : .+|Approximation de jeu)$/);
  }
  await panel.screenshot({ path: testInfo.outputPath('avant-acheter-trois-mois.png') });

  await page.keyboard.press('Tab');
  await expect(panel.getByRole('button', { name: 'Voir ce bac' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel).toHaveCount(0);
  const accept = page.getByRole('button', { name: 'Importer cet aquarium' });
  await accept.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-share-offer]')).toHaveCount(0);
  await expect(page.locator('app-aquarium-host')).toHaveAttribute(
    'data-aqfish-population',
    /^neon:6(,[a-z]+:0)*$/,
  );
  expect(errors).toEqual([]);
});

/** Tabule jusqu'à `target` (au plus 200 fois), puis vérifie qu'il a le focus. */
async function tabUntilFocused(page: Page, target: Locator): Promise<void> {
  for (let i = 0; i < 200 && !(await target.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}
