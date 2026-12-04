import { expect, test, type Page, type Request } from '@playwright/test';

/**
 * Module « avant d'acheter » intégrable (issue #918, ADR 0211) : la page `#integrer` affichée
 * dans l'`iframe` d'une page d'association simulée, servie par Playwright sous une autre origine
 * (`127.0.0.1` au lieu de `localhost` : autre site pour le navigateur), à 360, 768 et 1280 px. Le module fonctionne, prévient le parent de sa
 * hauteur, ne pose ni cookie ni valeur de stockage, et ne demande rien hors des fichiers du site.
 */
/** Origine de la page de l'association : même serveur, autre nom d'hôte, donc autre site. */
function associationOrigin(siteOrigin: string): string {
  const url = new URL(siteOrigin);
  url.hostname = '127.0.0.1';
  return url.origin;
}

/** Page de l'association : l'`iframe` du module et l'écouteur de hauteur documenté. */
function associationPage(moduleUrl: string): string {
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Association</title>
<style>body{margin:0;font-family:sans-serif}iframe{display:block;width:100%;border:0}</style>
</head><body>
<h1>Bien choisir son aquarium</h1>
<iframe id="aqfish" title="Avant d'acheter un aquarium" src="${moduleUrl}" height="600"></iframe>
<script>
  window.hauteurs = [];
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (data && data.type === 'aqfish:hauteur' && Number.isFinite(data.hauteur)) {
      window.hauteurs.push(data.hauteur);
      document.getElementById('aqfish').style.height = data.hauteur + 'px';
    }
  });
</script>
</body></html>`;
}

/** Adresses demandées hors du site aqfish et de la page de l'association. */
function trackForeignRequests(page: Page, siteOrigin: string, association: string): string[] {
  const foreign: string[] = [];
  page.on('request', (request: Request) => {
    const url = request.url();
    if (!url.startsWith(siteOrigin) && !url.startsWith(association)) {
      foreign.push(url);
    }
  });
  return foreign;
}

for (const width of [360, 768, 1280]) {
  test(`module intégré dans une iframe à ${width} px : verdict, hauteur, aucun stockage ni requête externe`, async ({
    page,
    context,
    baseURL,
  }, testInfo) => {
    test.setTimeout(180_000);
    // Page servie par `page.route` : Chromium la croit publique et refuse qu'elle charge une
    // adresse locale (« Local Network Access », docs/PIEGES.md) sans cette permission.
    await context.grantPermissions(['local-network-access']);
    const siteOrigin = new URL(baseURL ?? 'http://localhost:4300').origin;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const association = associationOrigin(siteOrigin);
    const foreign = trackForeignRequests(page, siteOrigin, association);
    await page.route(`${association}/association/**`, (route) =>
      route.fulfill({ contentType: 'text/html', body: associationPage(`${siteOrigin}/#integrer`) }),
    );
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${association}/association/aquariums.html`);

    const frame = page.frameLocator('#aqfish');
    const panel = frame.getByRole('region', { name: 'Avant d’acheter' });
    await expect(panel).toBeVisible({ timeout: 90_000 });
    await expect(frame.locator('canvas')).toHaveCount(0);
    await expect(frame.locator('[data-purchase-close]')).toHaveCount(0);
    const storedAtStart = await frame.locator('html').evaluate(() => Object.keys(localStorage));

    // Six néons dans 60 L de bac tropical, puis les trois mois en accéléré.
    const neons = frame.locator('[data-purchase-count="neon"]');
    await neons.fill('6');
    await neons.press('Tab');
    await expect(panel.getByRole('list', { name: 'Lignes du verdict' })).toBeVisible();
    await expect(frame.locator('[data-purchase-summary]')).toContainText('Verdict :');
    await frame.locator('[data-purchase-forecast-run]').click();
    await expect(frame.locator('[data-purchase-forecast-summary]')).toContainText(
      'Après trois mois',
    );
    await expect(frame.locator('[data-purchase-view]')).toHaveCount(0);

    // Aucun débordement horizontal ; le parent reçoit la hauteur et l'iframe montre tout.
    const overflow = await frame
      .locator('html')
      .evaluate((html) => html.scrollWidth - html.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect
      .poll(
        async () =>
          (await page.evaluate(() => (window as unknown as { hauteurs: number[] }).hauteurs))
            .length,
      )
      .toBeGreaterThan(0);
    await expect
      .poll(async () => {
        const iframeHeight = await page.locator('#aqfish').evaluate((el) => el.clientHeight);
        const content = await frame.locator('app-embed').evaluate((el) => el.scrollHeight);
        return iframeHeight - content;
      })
      .toBeGreaterThanOrEqual(0);

    // Lien vers le bac complet, dans un nouvel onglet.
    const open = frame.getByRole('link', { name: /Ouvrir dans aqfish/ });
    await expect(open).toHaveAttribute('href', `${siteOrigin}/`);
    await expect(open).toHaveAttribute('target', '_blank');
    await expect(open).toHaveAttribute('rel', 'noopener');

    // Ni cookie, ni stockage, ni requête hors des fichiers du site.
    expect(await context.cookies()).toEqual([]);
    expect(await frame.locator('html').evaluate(() => Object.keys(localStorage))).toEqual(
      storedAtStart,
    );
    expect(await frame.locator('html').evaluate(() => sessionStorage.length)).toBe(0);
    expect(foreign).toEqual([]);
    expect(errors).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`integrer-${width}.png`), fullPage: true });
  });
}

test('#integrer ouvert seul : le module, sans scène 3D, et le bac complet sans fragment', async ({
  page,
}) => {
  await page.goto('/#integrer');
  await expect(page.getByRole('region', { name: 'Avant d’acheter' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page).toHaveTitle('Avant d’acheter un aquarium — aqfish');
  await expect(page.getByRole('heading', { name: 'Avant d’acheter' })).not.toBeFocused();

  await page.goto('/?seed=42');
  await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
  await expect(page.locator('app-embed')).toHaveCount(0);
});
