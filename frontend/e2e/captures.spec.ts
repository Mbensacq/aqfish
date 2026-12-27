import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { expect, test, type Page } from '@playwright/test';

import { SIM_DT } from '../src/app/sim/constants';
import { createDayClock } from '../src/app/sim/daylight';
import type { DecorItem } from '../src/app/sim/decor';
import { addDecorItem, setDecorInPlace } from '../src/app/sim/decor-edit';
import { environmentById } from '../src/app/sim/environment';
import { DEFAULT_SAVE_SETTINGS, serializeWorld } from '../src/app/sim/save';
import { createShare } from '../src/app/sim/share-link';
import { SPECIES } from '../src/app/sim/species';
import { swimBounds } from '../src/app/sim/swimmer';
import { waterVolume } from '../src/app/sim/tank';
import { freshWater } from '../src/app/sim/water';
import { glassStats, recordTrajectories } from '../src/app/sim/trajectory';
import { SPAWN_TICKS } from '../src/app/sim/eggs';
import {
  advance,
  cloneWorld,
  createDefaultWorld,
  createWorld,
  feed,
  spawnEggsInPlace,
  starveWorldInPlace,
} from '../src/app/sim/world';
import type { MutableWorld, World } from '../src/app/sim/world-types';
import { frenchOnScreen } from './outils-francais';
import { fermerReglages, ouvrirReglages } from './outils-panneau';

/**
 * Harnais de captures (projet Playwright « captures »).
 *
 * Photographie l'application sous les 5 angles du contrat de capture (plus une vue
 * trois-quarts sans filtre pixel art, `filtre=aucun`), avec une
 * graine et un temps de simulation fixes, pour suivre l'évolution visuelle nuit
 * après nuit. Lancer : `npm run captures` (sortie : CAPTURE_DIR, par défaut
 * ../docs/captures/latest).
 *
 * En plus, `trajectoires-top.png` : tracé des trajectoires vues de dessus sur
 * `TRACE_SECONDS` secondes simulées (issue #43), pour prouver un comportement de nage
 * qu'une image figée ne montre pas. Calculé hors de l'application, avec la simulation pure
 * (même graine que les captures), puis dessiné en SVG. Et `trajectoires-nourriture-top.png`
 * (issue #68) : même tracé, granulés déposés à t = 0 en `TRACE_FEEDINGS` (croix), pour voir
 * les poissons converger vers la nourriture.
 *
 * Les angles et paramètres doivent rester alignés avec
 * src/app/core/capture/capture-params.ts et docs/ARCHITECTURE.md.
 */
const CAMERA_PRESETS = ['top', 'bottom', 'front', 'side', 'three-quarter'] as const;
const SEED = Number(process.env['CAPTURE_SEED'] ?? 42);
const TIME_SECONDS = Number(process.env['CAPTURE_TIME'] ?? 30);
/**
 * Granulés posés (#117) : bac sans poissons (rien n'est mangé), quatre dépôts à t = 0, au
 * centre, sur un rocher, au pied d'une plante et sur le sable ; posés au temps de capture.
 */
const RESTING_FOOD =
  'population=neon:0,guppy:0,corydora:0&nourrir=0,0:0.3:0.03,0:-0.15:0.1,0:-0.4:0.15';
/** Granulés pour la fouille des corydoras (#427) : posés et pas encore mangés à 30 s. */
const FORAGE_FOOD = 'nourrir=8:-0.4:0.15,8:0.4:0.1,8:0:0.15,8:-0.15:-0.1';
/** Bois flotté ajouté au décor par défaut (#169) : `x:z:rotation:echelle:graine`. */
const WOOD = 'bois=-0.02:0:-0.2:1.5:7';
/** Espèces de plantes à touffe, chacune capturée seule (#968). */
const TUFT_SPECIES = [
  'anubias-nana',
  'fougere-java',
  'mousse-java',
  'cryptocoryne-wendtii',
  'echinodorus-bleheri',
  'sagittaire',
] as const;
const NO_FISH = 'population=neon:0,guppy:0,corydora:0';
const FRESHWATER_LOT1 = 'population=neon:0,guppy:0,corydora:0,rasbora:8,tetra:8,kuhli:6,gourami:2';
const FRESHWATER_LOT2 =
  'population=neon:0,guppy:0,corydora:0,platy:4,danio:8,ancistrus:2,otocinclus:6';
const FRESHWATER_LOT3 = 'population=neon:0,guppy:0,corydora:0,braise:12,molly:3,miel:2';
/** Deux guppys mâles et deux femelles seuls (#1327), pour la parade. */
const GUPPY_COURTSHIP = 'population=neon:0,guppy:4,corydora:0';
/** Deux gouramis nains seuls (#1325), pour la montée à l'air. */
const LABYRINTH_AIR = 'population=neon:0,guppy:0,corydora:0,gourami:2';
/** Brouteurs d'algues tendres (#833) seuls dans le bac tropical : otocinclus et crevettes. */
const GRAZERS = 'population=neon:0,guppy:0,corydora:0,otocinclus:6,cerise:8';
const FRESHWATER_LOT4 = 'population=neon:0,guppy:0,corydora:0,xipho:3,cerise:8,neritine:3';
/** Colonie de crevettes cerises (#836) : douze crevettes, sans poisson. */
const SHRIMP_COLONY = 'population=neon:0,guppy:0,corydora:0,cerise:12';
/** Alevins du platy (#674) : quatre platys parmi les néons et deux corydoras. */
const PLATY_FRY = 'population=neon:6,guppy:0,corydora:2,platy:4';
/** Courant fort au bac tropical (#460) : poissons de rivière et néons. */
const RIVER = 'courant=fort&population=neon:8,guppy:0,corydora:0,danio:8,xipho:3';
const REEF_LOT2 = 'population=clown:3,chirurgien:4,chromis:7,gobie:2,gramma:2';
const REEF_LOT3 = 'population=clown:3,chirurgien:4,chromis:7,gobie:2,gramma:2,crevette:2,blennie:1';
const OUTPUT_DIR = resolve(
  process.env['CAPTURE_DIR'] ?? join(__dirname, '..', '..', 'docs', 'captures', 'latest'),
);

/**
 * Souris posée au coin haut gauche (hors des panneaux et des boutons) juste avant une photo
 * d'interface prise après un clic (#709). Sinon la souris reste sur le bouton cliqué, et
 * Chromium ne recalcule le survol qu'au prochain mouvement simulé, à un moment qui varie après
 * une ouverture ou un défilement : la photo gardait ou non le survol d'une série à l'autre.
 */
async function poserSourisAuRepos(page: Page): Promise<void> {
  await page.mouse.move(0, 0);
}

/**
 * Cadre du tableau de bord en haut de l'écran (#1250) : sa largeur suit ses textes, donc ses
 * bords tombent sur des pixels fractionnaires (186,23 et 924,77 px en 1280 × 720). Après
 * l'import d'une sauvegarde et la fermeture des réglages, Chromium gardait parfois des coins
 * arrondis peints autrement (7 pixels, une valeur de couleur d'écart) : `repeindre` le fige.
 */
const TABLEAU_DE_BORD = 'section.dashboard';

/**
 * Panneau `selector` caché puis réaffiché, deux images chacun, juste avant une photo (#1241) :
 * ses tuiles sont alors toutes repeintes à leur position finale. Le verdict « avant d'acheter »
 * est centré par `translate(-50%, -50%)` sur une hauteur fractionnaire ; quand le verdict
 * l'agrandit, Chromium gardait parfois une tuile peinte à l'ancienne position (coins arrondis
 * des champs de saisie, 48 pixels, environ une photo sur six).
 */
async function repeindre(page: Page, selector: string): Promise<void> {
  await page.locator(selector).evaluate(async (panel: HTMLElement) => {
    const image = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => done()));
    panel.style.visibility = 'hidden';
    await image();
    await image();
    panel.style.visibility = '';
    await image();
    await image();
  });
}

test.describe('Captures', () => {
  test.beforeAll(() => {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  });

  for (const camera of CAMERA_PRESETS) {
    test(`angle ${camera}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await page.goto(`/?capture=1&seed=${SEED}&camera=${camera}&time=${TIME_SECONDS}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

      await page.screenshot({ path: join(OUTPUT_DIR, `${camera}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Filtre désactivé (issue #33) : capture supplémentaire, les 5 angles ci-dessus restent en
  // pixel art et inchangés.
  test('angle three-quarter sans filtre', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(
      `/?capture=1&seed=${SEED}&camera=three-quarter&time=${TIME_SECONDS}&filtre=aucun`,
    );
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');

    await page.screenshot({
      path: join(OUTPUT_DIR, 'three-quarter-sans-filtre.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Éléments de la pièce (#188), à gauche du bac : visibles en vue trois-quarts.
  const SHELF = 'etagere:-1.25:-0.17:0';
  const PLANT_ON_SHELF = 'plante-pot:-1.4:-0.17:0';
  const TABLE = 'table-basse:-1.45:0.55:0';
  const SOFA = 'canape:-1.7:0.6:1';
  const PLANT = 'plante-pot:-1:0.3:0';
  const PLANT_ON_TABLE = 'plante-pot:-1.25:0.55:0';
  // Cycle jour/nuit (issue #51) : captures supplémentaires à heure figée (`heure=`). Les
  // captures ci-dessus, sans `heure=`, sont à midi et restent inchangées.
  const DAY_CAPTURES = [
    { name: 'three-quarter-crepuscule', query: 'heure=18' },
    // Fin du crépuscule (#73) : teintes chaudes avant la nuit.
    { name: 'three-quarter-crepuscule-19h', query: 'heure=19' },
    { name: 'three-quarter-minuit', query: 'heure=0' },
    { name: 'three-quarter-sans-filtre-minuit', query: 'heure=0&filtre=aucun' },
    // Rythme du jour (#209) : la nuit, néons et guppys descendent vers le fond ; vue de côté.
    { name: 'side-minuit', query: 'camera=side&heure=0' },
    // Nourrissage (#67) : à 0 s au centre (posés sur le sable) et sur un rocher (posés
    // dessus), à 24 s (en train de couler). Les noms sans suffixe gardent le rendu en points
    // (`granules=points`) ; les voxels, rendu par défaut depuis #226, portent `-voxels`.
    {
      name: 'three-quarter-nourriture',
      query: 'nourrir=0,0:0.3:0.03,24:-0.15:0.1&granules=points',
    },
    {
      name: 'three-quarter-nourriture-minuit',
      query: 'nourrir=0,0:0.3:0.03,24:-0.15:0.1&heure=0&granules=points',
    },
    // Granulés en voxels (#117, #226), mêmes dépôts ; puis granulés posés (bac sans poissons,
    // rien n'est mangé) sur le sable, au pied d'une plante et sur un rocher, de jour et de nuit.
    {
      name: 'three-quarter-nourriture-voxels',
      query: 'nourrir=0,0:0.3:0.03,24:-0.15:0.1&granules=voxels',
    },
    { name: 'three-quarter-nourriture-posee', query: `${RESTING_FOOD}&granules=points` },
    {
      name: 'three-quarter-nourriture-posee-minuit',
      query: `${RESTING_FOOD}&granules=points&heure=0`,
    },
    { name: 'three-quarter-nourriture-posee-voxels', query: `${RESTING_FOOD}&granules=voxels` },
    {
      name: 'three-quarter-nourriture-posee-voxels-minuit',
      query: `${RESTING_FOOD}&granules=voxels&heure=0`,
    },
    {
      name: 'front-nourriture',
      query: 'nourrir=0,0:0.3:0.03,24:-0.15:0.1&camera=front&granules=points',
    },
    {
      name: 'front-nourriture-voxels',
      query: 'nourrir=0,0:0.3:0.03,24:-0.15:0.1&camera=front&granules=voxels',
    },
    // Types de nourriture (#892, ADR 0192) : pastilles végétales (vertes, plaquettes) et proies
    // congelées (rouges, blocs), posées dans un bac sans poissons.
    {
      name: 'front-nourriture-pastilles',
      query: `${RESTING_FOOD}&nourriture=pastilles&camera=front`,
    },
    { name: 'front-nourriture-proies', query: `${RESTING_FOOD}&nourriture=proies&camera=front` },
    // Familles de nourriture (#943) : granulés coulants (bruns), posés au fond.
    {
      name: 'three-quarter-nourriture-coulants',
      query: `${RESTING_FOOD}&nourriture=granules-coulants`,
    },
    // Spéciale invertébrés (#959) : complément calcium (blanc cassé, plaquettes), posé au fond.
    {
      name: 'three-quarter-nourriture-calcium',
      query: `${RESTING_FOOD}&nourriture=calcium`,
    },
    // Fouille des corydoras (#427, ADR 0106) : quatre dépôts à 8 s, encore posés au temps de
    // capture ; les corydoras en épisode ont le nez au sable (vue de face : la vue de côté
    // les cache derrière les plantes).
    { name: 'front-fouille', query: `${FORAGE_FOOD}&camera=front` },
    // Nuage de sable de la fouille (#1364) : mêmes dépôts, vue trois-quarts ; quelques grains
    // du sable se soulèvent devant le museau des corydoras en épisode.
    { name: 'three-quarter-fouille', query: `${FORAGE_FOOD}&camera=three-quarter` },
    // Parade du guppy mâle (#1327) : quatre guppys seuls ; au temps de capture (graine 42), le
    // mâle d'identifiant 2 est en plein épisode, au flanc d'une femelle.
    { name: 'front-parade', query: `${GUPPY_COURTSHIP}&camera=front` },
    // Population réglée (#69) : 12 néons, 2 guppys, aucun corydora.
    { name: 'three-quarter-population', query: 'population=neon:12,guppy:2,corydora:0' },
    // Catalogue d'espèces (#189) : plus de corydoras, moins de néons.
    { name: 'three-quarter-catalogue', query: 'population=neon:4,guppy:6,corydora:14' },
    // Eau douce, lot 1 (#238) : rasboras, tétras citrons, loches kuhli et gouramis nains seuls.
    { name: 'three-quarter-eau-douce-lot1', query: FRESHWATER_LOT1 },
    { name: 'front-eau-douce-lot1', query: `${FRESHWATER_LOT1}&camera=front` },
    // Eau douce, lot 2 (#362) : platys, danios zébrés, ancistrus et otocinclus seuls.
    { name: 'three-quarter-eau-douce-lot2', query: FRESHWATER_LOT2 },
    { name: 'front-eau-douce-lot2', query: `${FRESHWATER_LOT2}&camera=front` },
    // Eau douce, lot 3 (#391) : tétras braise, mollys noirs et gouramis miel seuls.
    { name: 'three-quarter-eau-douce-lot3', query: FRESHWATER_LOT3 },
    { name: 'front-eau-douce-lot3', query: `${FRESHWATER_LOT3}&camera=front` },
    // Eau douce, lot 4 (#425) : xiphos, crevettes cerises et néritines zèbres seuls.
    { name: 'three-quarter-eau-douce-lot4', query: FRESHWATER_LOT4 },
    { name: 'front-eau-douce-lot4', query: `${FRESHWATER_LOT4}&camera=front` },
    // Lot 2 de près (#370) : caméra libre au ras du fond, ancistrus (tête large, barbillons
    // clairs, dos piqueté) et otocinclus (bande noire) identifiables.
    {
      name: 'libre-eau-douce-lot2-fond',
      query: `piece=1&${FRESHWATER_LOT2}&libre=-0.05:0.3:0.4:30:-30`,
    },
    // Plantes à touffe (#968) : chaque espèce seule, de face, sans poissons ; épiphytes sur roche.
    ...TUFT_SPECIES.map((species) => ({
      name: `front-plante-${species}`,
      query: `plante=${species}&${NO_FISH}&camera=front`,
    })),
    // Éditeur de décor (#167) : rocher d'indice 2 sélectionné, contour clair.
    { name: 'three-quarter-edition', query: 'edition=2' },
    // Bois flotté à branches (#169) : un bois ajouté au décor par défaut, devant les rochers.
    { name: 'three-quarter-bois', query: WOOD },
    { name: 'side-bois', query: `${WOOD}&camera=side` },
    // Dimensions du bac (#171) : le plus petit et le plus grand bac réglables, décor ramené.
    { name: 'three-quarter-petit-bac', query: 'bac=0.6:0.5:0.3' },
    { name: 'three-quarter-grand-bac', query: 'bac=2:0.9:0.9' },
    // Pièce autour du bac (#187) : sol, mur et meuble support ; sous le bac, la pièce s'efface.
    { name: 'three-quarter-piece', query: 'piece=1' },
    { name: 'front-piece', query: 'piece=1&camera=front' },
    { name: 'top-piece', query: 'piece=1&camera=top' },
    { name: 'side-piece', query: 'piece=1&camera=side' },
    { name: 'bottom-piece', query: 'piece=1&camera=bottom' },
    { name: 'three-quarter-piece-minuit', query: 'piece=1&heure=0' },
    { name: 'three-quarter-piece-grand-bac', query: 'piece=1&bac=2:0.9:0.9' },
    // Pièce fermée (#324) : de l'intérieur, vers le plafond et ses poutres (grand bac, caméra
    // plus loin, plus de plafond dans le cadre).
    { name: 'side-piece-grand-bac', query: 'piece=1&camera=side&bac=2:0.9:0.9' },
    // Caméra libre (#343) : dans la pièce, vers le bac depuis l'avant droit ; vers la fenêtre
    // du mur du fond ; vers le plafond et ses poutres.
    { name: 'libre-interieur', query: 'piece=1&libre=2.5:1:2.6:44:-12' },
    { name: 'libre-fenetre', query: 'piece=1&libre=-0.6:0.9:2.2:21:3' },
    { name: 'libre-plafond', query: 'piece=1&libre=1.8:0.7:2.8:30:30' },
    // Détails de la pièce (#363) : porte et applique du mur de droite, de jour et de nuit
    // (applique allumée, halo sur le mur).
    { name: 'libre-porte', query: 'piece=1&libre=1.2:0.85:3:-55:-8' },
    { name: 'libre-porte-minuit', query: 'piece=1&heure=0&libre=1.2:0.85:3:-55:-8' },
    // Points blancs (#366) de près : caméra libre contre la vitre, néons et corydoras.
    { name: 'libre-points-blancs', query: 'piece=1&points-blancs=1&libre=0:0.3:0.6:0:0' },
    // Pourriture des nageoires (#485) de près, même cadrage : caudales effilochées.
    { name: 'libre-pourriture', query: 'piece=1&pourriture=1&libre=0:0.3:0.6:0:0' },
    // Pièce à deux bacs (#305, lot 2b) : une commode à droite du bac, un bac moyen posé dessus.
    { name: 'three-quarter-piece-deux-bacs', query: 'piece=1&bacs=commode,moyen@0' },
    { name: 'top-piece-deux-bacs', query: 'piece=1&bacs=commode,moyen@0&camera=top' },
    // Bac de quarantaine (#547) : bac principal malade, petit bac (60 cm) posé sur une commode ;
    // caméra libre de trois quarts pour montrer les deux bacs entiers (#560).
    {
      name: 'three-quarter-piece-quarantaine',
      query: 'piece=1&points-blancs=1&bacs=commode,petit@0&libre=2.1:1.1:2.4:28:-22',
    },
    // Animalerie (#419, ADR 0102) : étagère à trois niveaux, un bac moyen sur chacun.
    {
      name: 'three-quarter-piece-animalerie',
      query: 'piece=1&bacs=etagere-animalerie,moyen@0,moyen@0,moyen@0',
    },
    // La même, de face et de plus près (caméra libre) : les trois niveaux lisibles.
    {
      name: 'libre-piece-animalerie',
      query: 'piece=1&bacs=etagere-animalerie,moyen@0,moyen@0,moyen@0&libre=0.3:0.45:3:-22:-6',
    },
    // Meubles et plantes de la pièce (#188) : chaque élément du catalogue seul, puis une
    // plante posée par gravité sur l'étagère et une autre sur la table basse.
    { name: 'three-quarter-meuble-etagere', query: `piece=1&meubles=${SHELF}` },
    { name: 'three-quarter-meuble-table', query: `piece=1&meubles=${TABLE}` },
    { name: 'three-quarter-meuble-canape', query: `piece=1&meubles=${SOFA}` },
    { name: 'three-quarter-meuble-plante', query: `piece=1&meubles=${PLANT}` },
    {
      name: 'three-quarter-meubles',
      query: `piece=1&meubles=${SHELF},${PLANT_ON_SHELF},${TABLE},${PLANT_ON_TABLE}`,
    },
    // Éditeur de la pièce (#188) : table basse sélectionnée, même contour clair que le décor.
    {
      name: 'three-quarter-meubles-edition',
      query: `piece=1&meubles=${SHELF},${PLANT_ON_SHELF},${TABLE},${PLANT_ON_TABLE}&edition-meuble=2`,
    },
    // Eau mauvaise (#207) : nitrates élevés, eau plus trouble et verdâtre (teinte seulement).
    { name: 'three-quarter-eau-mauvaise', query: 'eau=mauvaise' },
    { name: 'top-eau-mauvaise', query: 'eau=mauvaise&camera=top' },
    // Animaux affamés de longue date (#208) : santé au plancher, couleurs ternies.
    { name: 'side-affames', query: 'affames=1&camera=side' },
    { name: 'three-quarter-affames', query: 'affames=1' },
    // Tapotement sur la vitre (#905) : onde claire au centre de la vitre avant.
    { name: 'front-tapotement', query: 'tapotement=1&camera=front' },
    // Décor nouvellement posé (#908) : 5 s après la pose du dernier élément, les koïs du bassin
    // viennent l'inspecter ; dans le bac tropical, les néons s'en tiennent écartés.
    { name: 'three-quarter-nouveaute', query: 'nouveaute=1' },
    {
      name: 'bassin-three-quarter-nouveaute',
      query: 'environnement=bassin&camera=three-quarter&nouveaute=1',
    },
    // Points blancs (#366) : voxels clairs sur le corps et les nageoires des poissons malades.
    { name: 'front-points-blancs', query: 'points-blancs=1&camera=front' },
    { name: 'three-quarter-points-blancs', query: 'points-blancs=1' },
    // Pourriture des nageoires (#485) : caudales effilochées, liseré gris de tissu abîmé.
    { name: 'side-pourriture', query: 'pourriture=1&camera=side' },
    { name: 'front-pourriture', query: 'pourriture=1&camera=front' },
    // Velours (#532) : voile et poussière dorés sur le corps et les nageoires.
    { name: 'side-velours', query: 'velours=1&camera=side' },
    { name: 'front-velours', query: 'velours=1&camera=front' },
    // Champignons (#548) : touffes de coton blanc grisâtre sur la caudale et les nageoires.
    { name: 'side-champignons', query: 'champignons=1&camera=side' },
    { name: 'front-champignons', query: 'champignons=1&camera=front' },
    // Hydropisie (#565) : ventre gonflé, puis écailles hérissées au stade avancé.
    { name: 'side-hydropisie', query: 'hydropisie=1&camera=side' },
    { name: 'front-hydropisie', query: 'hydropisie=1&camera=front' },
    { name: 'side-hydropisie-gonfle', query: 'hydropisie=gonfle&camera=side' },
    // Alevins de guppy (#459) : chaque femelle met bas, alevins aux trois jalons de croissance
    // (#566 : nouveau-né pâle, juvénile, subadulte presque coloré).
    { name: 'three-quarter-alevins', query: 'alevins=1' },
    { name: 'front-alevins', query: 'alevins=1&camera=front' },
    { name: 'top-alevins', query: 'alevins=1&camera=top' },
    // Alevins du platy (#674) : platys rouges et leurs alevins pâles aux trois jalons, près des
    // plantes ; guppys retirés pour ne voir que les platys.
    { name: 'three-quarter-alevins-platy', query: `alevins=1&${PLATY_FRY}` },
    // Croissance des jeunes (#876) : alevins de platy aux trois jalons puis jeunes de plus en
    // plus grands, encore plus petits que leurs parents.
    { name: 'three-quarter-jeunes-platy', query: `alevins=jeunes&${PLATY_FRY}` },
    // Jeunes crevettes cerises (#836) : chaque femelle fait éclore ses jeunes, petits et pâles,
    // posés au fond près d'elle ; seules les crevettes restent dans le bac.
    { name: 'front-alevins-crevettes', query: `alevins=1&camera=front&${SHRIMP_COLONY}` },
    // Œufs de corydoras (#478) : une ponte collée sur la vitre et dans les plantes.
    { name: 'front-oeufs', query: 'oeufs=1&camera=front' },
    { name: 'three-quarter-oeufs', query: 'oeufs=1' },
    // Capsules de la néritine (#678) : lot 4 (trois néritines), première ponte sur les rochers.
    { name: 'three-quarter-oeufs-neritine', query: `${FRESHWATER_LOT4}&oeufs=1` },
    // Courant fort (#460) : danios zébrés et xiphos face au courant, néons emportés, bulles
    // déviées vers l'aval, chevrons sombres sur le sable le long de la vitre avant.
    { name: 'three-quarter-courant', query: RIVER },
    { name: 'top-courant', query: `${RIVER}&camera=top` },
    // Feuilles de catappa (#239) : feuilles brunes au sol, eau teintée brun-thé.
    { name: 'three-quarter-catappa', query: 'catappa=3' },
    { name: 'top-catappa', query: 'catappa=5&camera=top' },
    // Algues (#476) : plaques vertes sur les vitres (fond, côtés, bas de la vitre avant).
    { name: 'front-algues', query: 'algues=0.8&camera=front' },
    { name: 'three-quarter-algues', query: 'algues=0.8' },
    // Brouteurs (#833) : mêmes algues après 10 minutes d'otocinclus et de crevettes ; les deux
    // plaques d'algues dures (fond, côté droit, brun-gris depuis #835), qu'ils ne mangent pas,
    // restent seules.
    { name: 'front-algues-brouteurs', query: `algues=0.8&camera=front&${GRAZERS}&time=600` },
    // Crevettes cerises qui broutent (#1365) : colonie de douze crevettes, vue de face ; au temps
    // commun, celles en pause de broutage, presque arrêtées, ont leurs pattes avant sous la tête.
    { name: 'front-broutage-crevettes', query: `${SHRIMP_COLONY}&camera=front` },
    // Même colonie de près (caméra libre au ras du fond) : une crevette en pause de broutage,
    // derrière la touffe du centre, a ses pattes avant tendues jusqu'au sable sous la tête.
    {
      name: 'libre-broutage-crevettes',
      query: `piece=1&${SHRIMP_COLONY}&libre=-0.05:0.3:0.4:30:-30`,
    },
    // Encrassement (#607) : voile de dépôts au pied des vitres, dans les coins et sur le sable,
    // de jour et de nuit ; bac nettoyé = captures sans paramètre, inchangées.
    { name: 'three-quarter-encrassement', query: 'encrassement=0.8' },
    { name: 'front-encrassement', query: 'encrassement=0.8&camera=front' },
    { name: 'three-quarter-encrassement-minuit', query: 'encrassement=0.8&heure=0' },
    { name: 'front-encrassement-minuit', query: 'encrassement=0.8&camera=front&heure=0' },
    // Distributeur automatique (#583) : petit boîtier gris sur le bord arrière gauche du bac.
    { name: 'three-quarter-distributeur', query: 'distributeur=9,18' },
    { name: 'side-distributeur', query: 'distributeur=9,18&camera=side' },
    // Anticipation du repas (#906) : heure figée 5 s avant la ration de midi, néons et guppys
    // groupés sous la surface, en retrait du coin du distributeur ; corydoras au fond.
    { name: 'three-quarter-distributeur-attente', query: 'distributeur=12&heure=11.9' },
    // Animal mort (#582) : corps grisé, ventre en l'air, remonté flotter sous la surface.
    { name: 'side-mort', query: 'mort=1&camera=side' },
    { name: 'front-mort', query: 'mort=1&camera=front' },
  ] as const;
  for (const { name, query } of DAY_CAPTURES) {
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      // `camera=` de la requête, s'il y en a un, remplace la vue trois-quarts (le dernier
      // paramètre répété ne compte pas : `URLSearchParams.get` lit le premier).
      const camera = query.includes('camera=') ? '' : 'camera=three-quarter&';
      await page.goto(`/?capture=1&seed=${SEED}&${camera}time=${TIME_SECONDS}&${query}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({ path: join(OUTPUT_DIR, `${name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Montée à l'air des gouramis (#1325, #1347) : graine 42, à 33,7 s (temps propre : le `time=`
  // commun passerait devant), le gourami nain d'identifiant 25 touche la surface et y fait naître
  // une ride (sonde au pas de 0,1 s : il part à 30 s, touche à 33,7 s, redescend ensuite).
  test('angle side-gouramis-air', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?capture=1&seed=${SEED}&camera=side&time=33.7&${LABYRINTH_AIR}`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'side-gouramis-air.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Broutage contre la vitre (#1374) : même colonie à 53 s (temps propre : le `time=` commun
  // passerait devant), une crevette dressée contre la vitre gauche, une autre contre la vitre
  // avant, pattes avant à la bouche, au-dessus du sable.
  test('angle front-broutage-vitre', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?capture=1&seed=${SEED}&camera=front&time=53&${SHRIMP_COLONY}`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'front-broutage-vitre.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Mues des crevettes cerises (#859) : colonie de douze crevettes à 1 200 s (temps propre :
  // le `time=` commun passerait devant), six exuvies claires au sable, là où elles ont mué.
  for (const camera of ['top', 'front'] as const) {
    test(`angle ${camera}-mues`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?capture=1&seed=${SEED}&camera=${camera}&time=1200&${SHRIMP_COLONY}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${camera}-mues.png`),
        animations: 'disabled',
      });
      expect(errors).toEqual([]);
    });
  }

  // Nid de bulles du gourami nain (#907) : eau à 26 °C et poissons rassasiés à t = 0 (`nid=1`),
  // nid achevé à 120 s (temps propre : le `time=` commun passerait devant), dessus et côté.
  for (const camera of ['top', 'side'] as const) {
    test(`angle ${camera}-nid`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(
        `/?capture=1&seed=${SEED}&camera=${camera}&time=120&${FRESHWATER_LOT1}&nid=1`,
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${camera}-nid.png`),
        animations: 'disabled',
      });
      expect(errors).toEqual([]);
    });
  }

  // Rond à la surface (#1326) : bac par défaut, graine 42 ; à 50,8 s un corydora touche la
  // surface en montant respirer, vers l'avant du bac ; à 51,4 s son rond s'élargit (temps propre :
  // le `time=` commun passerait devant, et à 30 s aucun animal ne touche la surface).
  for (const camera of ['top', 'three-quarter'] as const) {
    test(`angle ${camera}-rond-surface`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?capture=1&seed=${SEED}&camera=${camera}&time=51.4`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${camera}-rond-surface.png`),
        animations: 'disabled',
      });
      expect(errors).toEqual([]);
    });
  }

  // Koï qui gobe en surface (#1366) : bassin, graine 42, granulés flottants lâchés au centre à
  // t = 0 ; à 7,367 s le premier koï aspire un granulé, bouche grande ouverte au milieu de son
  // geste de 0,3 s, son rond naissant autour (temps propre : à 30 s, plus rien ne flotte).
  for (const camera of ['side', 'top'] as const) {
    test(`angle bassin-${camera}-gobee-surface`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(
        `/?capture=1&seed=${SEED}&environnement=bassin&camera=${camera}&time=7.367` +
          '&nourrir=0:0:0&nourriture=granules-flottants',
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `bassin-${camera}-gobee-surface.png`),
        animations: 'disabled',
      });
      expect(errors).toEqual([]);
    });
  }

  // Même gobée de près (#1376) : vue en 3840 × 2160 (pixel d'art de même taille à l'écran,
  // donc quatre fois plus de détail sur le même champ), recadrée sur le koï du centre. De côté,
  // museau relevé et bouche sombre ouverte ; de dessus, bouche au bout du museau et rond autour.
  // La caméra libre (`libre=`) n'existe qu'avec la pièce, absente au bassin.
  for (const camera of ['side', 'top'] as const) {
    test(`angle bassin-${camera}-gobee-surface-pres`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: 3840, height: 2160 });
      await page.goto(
        `/?capture=1&seed=${SEED}&environnement=bassin&camera=${camera}&time=7.367` +
          '&nourrir=0:0:0&nourriture=granules-flottants',
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `bassin-${camera}-gobee-surface-pres.png`),
        animations: 'disabled',
        clip: { x: 1600, y: 860, width: 640, height: 360 },
      });
      expect(errors).toEqual([]);
    });
  }

  // Bouffée d'air de l'axolotl (#1378) : bac d'eau froide, graine 42 ; à 322,617 s l'axolotl 1
  // touche la surface, tête en haut, bouche grande ouverte au milieu de sa gobée de 1,2 s (temps
  // propre : à 30 s, aucun ne monte). De côté, puis de près (3840 × 2160, recadré, #1376).
  for (const near of [false, true]) {
    const name = `eaufroide-side-bouffee-air${near ? '-pres' : ''}`;
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      if (near) {
        await page.setViewportSize({ width: 3840, height: 2160 });
      }
      await page.goto(`/?capture=1&seed=${SEED}&environnement=eaufroide&camera=side&time=322.617`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${name}.png`),
        animations: 'disabled',
        ...(near ? { clip: { x: 1390, y: 690, width: 640, height: 360 } } : {}),
      });
      expect(errors).toEqual([]);
    });
  }

  // Axolotl qui aspire une pastille au fond (#1395) : bac d'eau froide, graine 42, granulés
  // coulants lâchés à 10 s devant le bois ; à 20,65 s l'axolotl 0 vient d'aspirer le sien, bouche
  // ouverte et branchies plaquées ; à 21,1 s, bouche fermée et branchies déployées (témoin).
  // De face, puis de près (3840 × 2160, recadré, #1376).
  for (const { time, near } of [
    { time: '20.65', near: false },
    { time: '20.65', near: true },
    { time: '21.1', near: true },
  ]) {
    const name = `eaufroide-front-pastille-${time.replace('.', '-')}${near ? '-pres' : ''}`;
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      if (near) {
        await page.setViewportSize({ width: 3840, height: 2160 });
      }
      await page.goto(
        `/?capture=1&seed=${SEED}&environnement=eaufroide&camera=front&time=${time}` +
          '&nourrir=10:0.06:0.12&nourriture=granules-coulants&granules=voxels',
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${name}.png`),
        animations: 'disabled',
        ...(near ? { clip: { x: 1760, y: 1200, width: 640, height: 360 } } : {}),
      });
      expect(errors).toEqual([]);
    });
  }

  // Gorge de la grenouille qui bat au repos (#1379) : paludarium, graine 42 ; à 12 s une
  // grenouille est posée sur la terre, tournée vers la vitre. De trois-quarts et de près
  // (3840 × 2160, recadré, #1376), à deux instants à une demi-période d'écart : gorge rouge
  // gonflée sous le museau à 12 s, presque à plat à 12,5 s.
  for (const time of ['12', '12.5']) {
    const name = `paludarium-three-quarter-gorge-${time.replace('.', '-')}`;
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: 3840, height: 2160 });
      await page.goto(
        `/?capture=1&seed=${SEED}&environnement=paludarium&camera=three-quarter&time=${time}`,
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${name}.png`),
        animations: 'disabled',
        clip: { x: 1200, y: 775, width: 640, height: 360 },
      });
      expect(errors).toEqual([]);
    });
  }

  // Gobie qui guette à l'entrée de son terrier (#1380) : récif, graine 46 (son terrier le plus
  // proche est au bout du bac, côté caméra de profil, sans corail devant) ; à 30 s il s'y
  // tient, dressé, le corps dans le sable, la tête dehors. De profil et de près (3840 × 2160,
  // recadré, #1376), comme la gorge de la grenouille.
  test('angle recif-side-guet', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 3840, height: 2160 });
    await page.goto(
      '/?capture=1&seed=46&environnement=recif&camera=side&time=30&population=clown:3,chirurgien:4,gobie:1',
    );
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'recif-side-guet.png'),
      animations: 'disabled',
      clip: { x: 1630, y: 1190, width: 640, height: 360 },
    });
    expect(errors).toEqual([]);
  });

  // Le chirurgien bleu picore la roche (#1394) : récif, graine 42, vitres à 50 % d'algues ; à 16 s
  // le chirurgien 6 est posé contre la roche de droite, penché, museau sur la pierre. De côté,
  // puis de près (3840 × 2160, recadré, #1376) de côté et de trois-quarts.
  for (const { name, camera, clip } of [
    { name: 'recif-side-picorage', camera: 'side', clip: undefined },
    { name: 'recif-side-picorage-pres', camera: 'side', clip: { x: 1690, y: 1120 } },
    {
      name: 'recif-three-quarter-picorage-pres',
      camera: 'three-quarter',
      clip: { x: 2000, y: 1160 },
    },
  ]) {
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      if (clip) {
        await page.setViewportSize({ width: 3840, height: 2160 });
      }
      await page.goto(
        `/?capture=1&seed=${SEED}&environnement=recif&camera=${camera}&time=16&algues=0.5`,
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${name}.png`),
        animations: 'disabled',
        ...(clip ? { clip: { ...clip, width: 640, height: 360 } } : {}),
      });
      expect(errors).toEqual([]);
    });
  }

  // Koïs et poissons rouges fouillent le fond tête en bas (#1396) : bassin, graine 42, quatre
  // dépôts à 8 s ; à 42,4 s quatre poissons basculent, queue relevée, dans un nuage de vase (temps
  // propre : à 30 s, ils sont cachés ou de dos). De côté, puis de près (3840 × 2160, recadré, #1376).
  for (const near of [false, true]) {
    const name = `bassin-side-fouille${near ? '-pres' : ''}`;
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      if (near) {
        await page.setViewportSize({ width: 3840, height: 2160 });
      }
      await page.goto(
        `/?capture=1&seed=${SEED}&environnement=bassin&population=koi:3,rouge:4&nourrir=8:0:0,8:0.4:0.2,8:-0.4:0.2,8:0:0.4&camera=side&time=42.4`,
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${name}.png`),
        animations: 'disabled',
        ...(near ? { clip: { x: 1680, y: 940, width: 640, height: 360 } } : {}),
      });
      expect(errors).toEqual([]);
    });
  }

  // Le triton monte respirer (#1393) : paludarium à trois tritons, graine 42 ; à 252,35 s le
  // triton 4, côté eau, a le bout du museau hors de l'eau (temps propre : à 30 s, aucun ne
  // monte). De côté, puis de près (3840 × 2160, recadré, #1376).
  for (const near of [false, true]) {
    const name = `paludarium-side-triton-respire${near ? '-pres' : ''}`;
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      if (near) {
        await page.setViewportSize({ width: 3840, height: 2160 });
      }
      await page.goto(
        `/?capture=1&seed=${SEED}&environnement=paludarium&population=triton:3&camera=side&time=252.35`,
      );
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({
        path: join(OUTPUT_DIR, `${name}.png`),
        animations: 'disabled',
        ...(near ? { clip: { x: 1400, y: 980, width: 640, height: 360 } } : {}),
      });
      expect(errors).toEqual([]);
    });
  }

  // Nourriture non mangée (#638) : bac sans poissons, à 62 s. La ration du centre (t = 0) s'est
  // décomposée (disparue, son ammoniaque dans l'eau) ; celle du rocher (t = 25) est posée et se
  // décompose à son tour une demi-minute après. Temps propre : à 30 s, rien n'a encore expiré.
  test('angle three-quarter-nourriture-decomposition', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(
      `/?capture=1&seed=${SEED}&camera=three-quarter&time=62&population=neon:0,guppy:0,corydora:0&nourrir=0,25:0.3:0.03,25:-0.4:0.15&granules=voxels`,
    );
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'three-quarter-nourriture-decomposition.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Bassin (#87) : second environnement, de dessus (sa vue par défaut, sans `camera=`),
  // en trois-quarts et à minuit. Les captures du bac tropical ci-dessus restent inchangées.
  // Fleurs des nénuphars (#104) : ouvertes à midi, fermées à minuit, vues de dessus.
  const POND_CAPTURES = [
    { name: 'bassin-top', query: 'environnement=bassin' },
    { name: 'bassin-top-minuit', query: 'environnement=bassin&heure=0' },
    { name: 'bassin-top-sans-filtre', query: 'environnement=bassin&filtre=aucun' },
    { name: 'bassin-three-quarter', query: 'environnement=bassin&camera=three-quarter' },
    {
      name: 'bassin-three-quarter-minuit',
      query: 'environnement=bassin&camera=three-quarter&heure=0',
    },
    // Bassin enterré (#105) : vues basses en coupe, sol et margelle retirés côté caméra.
    { name: 'bassin-side', query: 'environnement=bassin&camera=side' },
    // Poisson rouge (#654) : koïs et poissons rouges ensemble, vus de côté.
    {
      name: 'bassin-side-poissons-rouges',
      query: 'environnement=bassin&camera=side&population=koi:5,rouge:6',
    },
    // Saisons du bassin (#864) : eau à 4 °C en hiver, 24 °C en été. À t = 0, les poissons sont
    // à leur position de naissance : le repos dû au froid ne les mène au fond qu'en nageant
    // (`coldRest`, `sim/pond-season.ts`), la capture ne le montre donc pas (#883). Vues de
    // côté, comme `bassin-side`. Les nénuphars montrent la saison (#883) : sans fleurs et
    // réduits en automne et en hiver, d'origine au printemps et en été.
    { name: 'bassin-side-hiver', query: 'environnement=bassin&camera=side&saison=hiver' },
    { name: 'bassin-side-ete', query: 'environnement=bassin&camera=side&saison=ete' },
    { name: 'bassin-top-hiver', query: 'environnement=bassin&saison=hiver' },
    { name: 'bassin-top-automne', query: 'environnement=bassin&saison=automne' },
    { name: 'bassin-front', query: 'environnement=bassin&camera=front' },
    { name: 'bassin-bottom', query: 'environnement=bassin&camera=bottom' },
    // Pluie (#106) : gouttes et ronds à la surface, de dessus et en trois-quarts.
    { name: 'bassin-top-pluie', query: 'environnement=bassin&pluie=1' },
    {
      name: 'bassin-three-quarter-pluie',
      query: 'environnement=bassin&camera=three-quarter&pluie=1',
    },
    // Forme du bassin (#190) : ovale et haricot, de dessus et en trois-quarts.
    { name: 'bassin-top-ovale', query: 'environnement=bassin&forme=ovale' },
    {
      name: 'bassin-three-quarter-ovale',
      query: 'environnement=bassin&camera=three-quarter&forme=ovale',
    },
    { name: 'bassin-top-haricot', query: 'environnement=bassin&forme=haricot' },
    {
      name: 'bassin-three-quarter-haricot',
      query: 'environnement=bassin&camera=three-quarter&forme=haricot',
    },
  ] as const;
  for (const { name, query } of POND_CAPTURES) {
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?capture=1&seed=${SEED}&time=${TIME_SECONDS}&${query}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({ path: join(OUTPUT_DIR, `${name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Paludarium (#129) : berge émergée et eau, vue trois-quarts par défaut (sans `camera=`),
  // coupe de côté et de face, dessus, dessous, minuit et sans filtre. Bac et bassin ci-dessus
  // inchangés.
  const PALUDARIUM_CAPTURES = [
    { name: 'paludarium-three-quarter', query: 'environnement=paludarium' },
    { name: 'paludarium-side', query: 'environnement=paludarium&camera=side' },
    { name: 'paludarium-front', query: 'environnement=paludarium&camera=front' },
    { name: 'paludarium-top', query: 'environnement=paludarium&camera=top' },
    { name: 'paludarium-bottom', query: 'environnement=paludarium&camera=bottom' },
    { name: 'paludarium-three-quarter-minuit', query: 'environnement=paludarium&heure=0' },
    // Mousses et racines (#132) : mêmes teintes sans le filtre pixel art (cf. #40).
    {
      name: 'paludarium-three-quarter-sans-filtre',
      query: 'environnement=paludarium&filtre=aucun',
    },
  ] as const;
  for (const { name, query } of PALUDARIUM_CAPTURES) {
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?capture=1&seed=${SEED}&time=${TIME_SECONDS}&${query}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({ path: join(OUTPUT_DIR, `${name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Récif (#148) : eau bleue, sable corallien et coraux (#149), sans habitants ; vue
  // trois-quarts par défaut (sans `camera=`), face, dessus, côté, dessous, minuit et sans filtre.
  const REEF_CAPTURES = [
    { name: 'recif-three-quarter', query: 'environnement=recif' },
    { name: 'recif-front', query: 'environnement=recif&camera=front' },
    { name: 'recif-top', query: 'environnement=recif&camera=top' },
    { name: 'recif-side', query: 'environnement=recif&camera=side' },
    { name: 'recif-bottom', query: 'environnement=recif&camera=bottom' },
    { name: 'recif-three-quarter-minuit', query: 'environnement=recif&heure=0' },
    // Cycle lunaire (#856) : la même nuit sous la pleine lune et sans lune.
    { name: 'recif-three-quarter-pleine-lune', query: 'environnement=recif&heure=0&lune=0.5' },
    { name: 'recif-three-quarter-nouvelle-lune', query: 'environnement=recif&heure=0&lune=0' },
    // Coraux (#149) : mêmes teintes sans le filtre pixel art (cf. #40).
    { name: 'recif-three-quarter-sans-filtre', query: 'environnement=recif&filtre=aucun' },
    // Récif, lot 2 (#403) : chromis verts, gobie à crevette jaune et grammas royaux mêlés aux
    // poissons-clowns et aux chirurgiens.
    { name: 'recif-three-quarter-lot2', query: `environnement=recif&${REEF_LOT2}` },
    { name: 'recif-front-lot2', query: `environnement=recif&${REEF_LOT2}&camera=front` },
    // Récif, lot 3 (#422) : crevettes nettoyeuses et blennie bicolore en plus du lot 2, gobie et
    // gramma plus lisibles (#405).
    { name: 'recif-three-quarter-lot3', query: `environnement=recif&${REEF_LOT3}` },
    { name: 'recif-front-lot3', query: `environnement=recif&${REEF_LOT3}&camera=front` },
  ] as const;
  for (const { name, query } of REEF_CAPTURES) {
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?capture=1&seed=${SEED}&time=${TIME_SECONDS}&${query}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({ path: join(OUTPUT_DIR, `${name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Ponte du poisson-clown (#653) : œufs orange collés sur le rocher voisin d'une anémone. Graine
  // fixe 7 : avec celle des captures (42), la ponte est sur la face cachée d'un rocher.
  test('angle recif-three-quarter-oeufs', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?capture=1&seed=7&time=${TIME_SECONDS}&environnement=recif&oeufs=1`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'recif-three-quarter-oeufs.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Frai du poisson rouge (#675) : œufs le long des tiges des nénuphars du bassin, vus de trois-quarts.
  // Graine fixe 9 : ponte pleine (8 œufs, plafond de l’espèce), tiges bien visibles.
  test('angle bassin-three-quarter-oeufs', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(
      `/?capture=1&seed=9&time=${TIME_SECONDS}&environnement=bassin&camera=three-quarter&population=koi:3,rouge:2&oeufs=1`,
    );
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'bassin-three-quarter-oeufs.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Ponte du triton (#676) : paludarium planté par défaut (#847), deux tritons
  // nourris ; six périodes de ponte calculées hors de l'application (un œuf par période, chacun
  // sur sa feuille), importées par une sauvegarde, vues de trois-quarts.
  test('angle paludarium-three-quarter-oeufs', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(
      `/?seed=${SEED}&environnement=paludarium&camera=three-quarter&heure=12&vitesse=0`,
    );
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const host = page.locator('app-aquarium-host');
    const pose = await host.getAttribute('data-aqfish-camera');
    expect(pose).toBeTruthy();
    // Décor par défaut du paludarium (#847, ADR 0185) : plantes côté eau, dont une sur la pente.
    const decor = environmentById('paludarium').decor;
    const world: MutableWorld = cloneWorld(
      createWorld(SEED, [{ species: 'triton', count: 2 }], [], decor, 'paludarium'),
    );
    for (const fish of world.entities as { hunger: number; health: number }[]) {
      fish.hunger = 0.1;
      fish.health = 1;
    }
    for (let k = 1; k <= 6; k++) {
      world.tick = k * SPAWN_TICKS;
      spawnEggsInPlace(world);
    }
    world.tick = 0;
    expect(world.eggs?.length).toBe(6);
    await ouvrirReglages(page, 'Sauvegarde et partage');
    await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
      name: 'triton.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        serializeWorld(world, { speed: 0, clock: createDayClock(12, 1200, true) }),
      ),
    });
    await expect(host).toHaveAttribute('data-aqfish-decor-count', String(decor.length));
    await fermerReglages(page);
    await expect(page.locator('.control-panel')).toHaveCount(0);
    await page.keyboard.press('5');
    await expect(host).toHaveAttribute('data-aqfish-camera', pose!);
    await poserSourisAuRepos(page);
    await repeindre(page, TABLEAU_DE_BORD);
    await page.screenshot({
      path: join(OUTPUT_DIR, 'paludarium-three-quarter-oeufs.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Bac d'eau froide (#271) : axolotls seuls ; vue trois-quarts par défaut, côté et dessus.
  const COLD_CAPTURES = [
    { name: 'eaufroide-three-quarter', query: 'environnement=eaufroide' },
    { name: 'eaufroide-side', query: 'environnement=eaufroide&camera=side' },
    { name: 'eaufroide-top', query: 'environnement=eaufroide&camera=top' },
    // White cloud (#1084) : un banc de dix, sans axolotl (qui le mangerait), de côté et de dessus.
    {
      name: 'eaufroide-side-white-cloud',
      query: 'environnement=eaufroide&camera=side&population=axolotl:0,nuage:10',
    },
    {
      name: 'eaufroide-top-white-cloud',
      query: 'environnement=eaufroide&camera=top&population=axolotl:0,nuage:10',
    },
  ] as const;
  for (const { name, query } of COLD_CAPTURES) {
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?capture=1&seed=${SEED}&time=${TIME_SECONDS}&${query}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({ path: join(OUTPUT_DIR, `${name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Téléphone en portrait (390 × 844, #117) : vue trois-quarts cadrée sur un écran étroit,
  // donc dézoomée, sans nourriture puis avec granulés posés en points et en voxels.
  const PHONE_CAPTURES = [
    { name: 'telephone-three-quarter', query: '' },
    { name: 'telephone-three-quarter-nourriture', query: `&${RESTING_FOOD}&granules=points` },
    {
      name: 'telephone-three-quarter-nourriture-voxels',
      query: `&${RESTING_FOOD}&granules=voxels`,
    },
  ] as const;
  for (const { name, query } of PHONE_CAPTURES) {
    test(`angle ${name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/?capture=1&seed=${SEED}&camera=three-quarter&time=${TIME_SECONDS}${query}`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.screenshot({ path: join(OUTPUT_DIR, `${name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Panneau de contrôle ouvert (#52) : hors mode capture (le contrat de capture n'affiche
  // aucune interface), heure figée à midi, simulation à l'arrêt dès t = 0 par `vitesse=0`
  // (#232) : reproductible à l'octet comme les captures ci-dessus. Arrêtée au curseur après
  // le chargement, elle dépendait de l'instant de l'arrêt.
  test('angle front avec le panneau de contrôle ouvert', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?seed=${SEED}&camera=front&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    // Fenêtre des réglages (#722) sur sa première catégorie, « Bac et milieu ».
    await ouvrirReglages(page, 'Bac et milieu');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.screenshot({ path: join(OUTPUT_DIR, 'front-panneau.png'), animations: 'disabled' });
    expect(errors).toEqual([]);
  });

  // Suivi d'un animal (#893) : angle side, néon suivi depuis la tuile Population, simulation à
  // l'arrêt dès t = 0 ; la cible de la caméra a rejoint l'animal (cadre centré sur lui).
  // Mouvements réduits (#945) : sans eux, la caméra rejoint l'animal par un lissage
  // exponentiel au temps réel, qui ne l'atteint jamais tout à fait ; la photo saisissait un
  // reste d'écart différent à chaque exécution (cible stable au millième, distance non). Avec
  // eux, cible et distance sont posées d'un coup sur leur valeur finale : image reproductible.
  test('angle side sur un animal suivi', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/?seed=${SEED}&camera=side&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Population');
    await page.locator('[data-section="population"] [data-follow-species="neon"]').click();
    await fermerReglages(page);
    await expect(page.locator('[data-follow-badge]')).toContainText('suit un néon');
    const host = page.locator('app-aquarium-host');
    let previous = '';
    await expect
      .poll(async () => {
        const current = (await host.getAttribute('data-aqfish-target')) ?? '';
        const settled = current === previous;
        previous = current;
        return settled;
      })
      .toBe(true);
    await page.screenshot({ path: join(OUTPUT_DIR, 'side-suivi.png'), animations: 'disabled' });
    expect(errors).toEqual([]);
  });

  // Humeur de l'animal suivi (#909) à 390 px : néon suivi, simulation à l'arrêt dès t = 0,
  // mouvements réduits (#945, cadre posé d'un coup). Photo de l'indicateur seul : « Caméra :
  // suit un néon », icône et mot de l'humeur (paisible), « Arrêter de suivre ».
  test('téléphone, humeur de l’animal suivi', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Population');
    await page.locator('[data-section="population"] [data-follow-species="neon"]').click();
    await fermerReglages(page);
    const badge = page.locator('[data-follow-badge]');
    await expect(badge.locator('[data-follow-mood]')).toHaveAttribute('data-mood', 'paisible');
    await poserSourisAuRepos(page);
    await page.screenshot({
      path: join(OUTPUT_DIR, 'telephone-suivi-humeur.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Tuiles Population (#901) : néon suivi (« Suivre » en laiton) et guppy sans animal
  // (« Suivre » estompé), 1280 × 720, simulation à l'arrêt dès t = 0. Photo des deux tuiles.
  test('tuiles Population avec une espèce suivie et une espèce sans animal', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(
      `/?seed=${SEED}&camera=front&heure=12&vitesse=0&population=neon:8,guppy:0,corydora:2`,
    );
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Population');
    const section = page.locator('[data-section="population"]');
    const neon = section.locator('[data-follow-species="neon"]');
    const guppy = section.locator('[data-follow-species="guppy"]');
    await neon.click();
    await expect(neon).toHaveAttribute('aria-pressed', 'true');
    await expect(guppy).toHaveAttribute('aria-disabled', 'true');
    const tiles = [
      section.locator('.population__tile[data-species="neon"]'),
      section.locator('.population__tile[data-species="guppy"]'),
    ];
    await tiles[0].scrollIntoViewIfNeeded();
    await poserSourisAuRepos(page);
    const boxes = await Promise.all(tiles.map((tile) => tile.boundingBox()));
    const [a, b] = boxes.map((box) => box!);
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    await page.screenshot({
      path: join(OUTPUT_DIR, 'bureau-population-suivi.png'),
      animations: 'disabled',
      clip: {
        x,
        y,
        width: Math.max(a.x + a.width, b.x + b.width) - x,
        height: Math.max(a.y + a.height, b.y + b.height) - y,
      },
    });
    expect(errors).toEqual([]);
  });

  // Réglages sur téléphone (#722, tranche 3) : panneau qui monte du bas, liste des catégories
  // avec leur valeur résumée, puis une catégorie ouverte (« Eau et matériel ») avec « Retour ».
  test('téléphone : réglages, liste des catégories puis une catégorie', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?seed=${SEED}&camera=front&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.getByRole('button', { name: 'Réglages' }).click();
    await expect(page.locator('[data-settings-list]')).toBeVisible();
    await page.screenshot({
      path: join(OUTPUT_DIR, 'telephone-reglages-liste.png'),
      animations: 'disabled',
    });
    await ouvrirReglages(page, 'Eau et matériel');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'telephone-reglages-categorie.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Soins des points blancs (#361) : bac malade (`points-blancs=1`), réglages ouverts, une
  // dose de médicament donnée : section « Soins » avec le traitement en cours et alerte
  // « Traitement en cours ». Simulation à l'arrêt dès t = 0, comme `front-panneau`.
  test('angle front avec le panneau de soins', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?seed=${SEED}&camera=front&heure=12&vitesse=0&points-blancs=1`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Soins et produits');
    await page.getByRole('button', { name: 'Ajouter 1 dose de médicament' }).click();
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-treatment', /^5;/);
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.screenshot({ path: join(OUTPUT_DIR, 'front-soins.png'), animations: 'disabled' });
    expect(errors).toEqual([]);
  });

  // Lampe du bac (#584, #595) : allumée à 20 h pour 8 h, vue de face à minuit (heure figée,
  // `heure=0`) : la lampe éclaire le bac en pleine nuit. Pas de paramètre d'adresse pour la
  // lampe : réglée au curseur « Lampe » de la section « Eau », puis « Réglages » refermé.
  // Simulation à l'arrêt dès t = 0, comme `front-panneau`.
  test('angle front à minuit, lampe allumée à 20 h', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?seed=${SEED}&camera=front&heure=0&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const host = page.locator('app-aquarium-host');
    await expect(host).toHaveAttribute('data-aqfish-lamp', '0.00');
    await ouvrirReglages(page, 'Eau et matériel');
    const lampOn = page.locator('[data-section="eau"] [data-lamp-on]');
    await lampOn.fill('20');
    await expect(lampOn).toHaveAttribute('aria-valuetext', 'allumée à 20:00');
    await fermerReglages(page);
    await expect(page.locator('.control-panel')).toHaveCount(0);
    await expect(host).toHaveAttribute('data-aqfish-lamp', '1.00');
    await expect(host).toHaveAttribute('data-aqfish-tick', '0');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'front-minuit-lampe-20h.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Pharmacie du bac (#533) : bac malade (`points-blancs=1`), pharmacie ouverte, conseil du
  // médicament ; simulation à l'arrêt dès t = 0, comme `front-panneau`.
  test('angle front avec la pharmacie du bac ouverte', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?seed=${SEED}&camera=front&heure=12&vitesse=0&points-blancs=1`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.locator('[data-pharmacy-toggle]').click();
    await expect(page.locator('[data-pharmacy-advice]')).toHaveAttribute(
      'data-product',
      'medicament',
    );
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'front-pharmacie.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Kit de test de l'eau (#564) : bac par défaut, résultat du kit pH prêt au chargement
  // (`test-eau=ph`), pharmacie ouverte ; simulation à l'arrêt dès t = 0.
  test('angle three-quarter avec le kit de test de l’eau', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0&test-eau=ph`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.locator('[data-pharmacy-toggle]').click();
    await expect(page.locator('[data-water-test]')).toHaveAttribute('data-state', 'termine');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'three-quarter-kit-eau.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Mode décor (#278) : bac tropical avec des poissons d'autres milieux (clowns du récif, un
  // koï), contrat de capture (`mode=decor`), puis la même scène avec l'interface : badge à la
  // place du tableau de bord, simulation à l'arrêt dès t = 0.
  test('mode décor : capture du bac et badge', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const scene = `seed=${SEED}&camera=front&mode=decor&population=neon:8,clown:3,koi:1`;
    await page.goto(`/?capture=1&${scene}&time=${TIME_SECONDS}`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.screenshot({ path: join(OUTPUT_DIR, 'front-decor.png'), animations: 'disabled' });
    await page.goto(`/?${scene}&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await expect(page.locator('[data-decor-badge]')).toBeVisible();
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'front-decor-badge.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Liste des bacs (#306) à trois bacs (tropical, récif, paludarium), bureau et téléphone :
  // les deux autres environnements visités puis le bac tropical repris (vue trois-quarts par
  // défaut), simulation à l'arrêt dès t = 0, section « Bacs » amenée en vue. Captures
  // d'interface, comme ci-dessus.
  for (const shot of [
    { name: 'interface-liste-bacs', width: 1280, height: 720 },
    { name: 'telephone-liste-bacs', width: 390, height: 844 },
  ]) {
    test(`liste des bacs : ${shot.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: shot.width, height: shot.height });
      await page.goto(`/?seed=${SEED}&camera=front&heure=12&vitesse=0`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await ouvrirReglages(page, 'Bac et milieu');
      const environment = page.getByRole('combobox', { name: 'Environnement', exact: true });
      for (const id of ['recif', 'paludarium', 'tropical']) {
        await environment.selectOption(id);
        await expect(page.locator('app-aquarium-host')).toHaveAttribute(
          'data-aqfish-environment',
          id,
        );
      }
      await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
      const section = page.locator('[data-section="bacs"]');
      await expect(section.locator('[data-tank]')).toHaveCount(3);
      await section.scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(OUTPUT_DIR, `${shot.name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Catalogue d'espèces (#189) à 390 px : panneau ouvert, section « Population » amenée en
  // vue (défilement interne), simulation à l'arrêt dès t = 0. Capture d'interface, comme
  // ci-dessus.
  test('téléphone avec le catalogue d’espèces ouvert', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Population');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.locator('[data-section="population"]').scrollIntoViewIfNeeded();
    await poserSourisAuRepos(page);
    await page.screenshot({
      path: join(OUTPUT_DIR, 'telephone-catalogue.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Fiche d'espèce (#237) à 390 px : panneau ouvert, fiche du néon ouverte et amenée en vue,
  // simulation à l'arrêt dès t = 0. Capture d'interface, comme ci-dessus.
  test('téléphone avec une fiche d’espèce ouverte', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Population');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.getByRole('button', { name: 'Fiche : Néon' }).click();
    const sheet = page.locator('[data-species-sheet="neon"]');
    await expect(sheet).toBeVisible();
    await sheet.scrollIntoViewIfNeeded();
    await poserSourisAuRepos(page);
    await page.screenshot({
      path: join(OUTPUT_DIR, 'telephone-fiche-espece.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Fiche du chirurgien bleu (#269) sur bureau, angle trois-quarts : mise en garde « pas pour
  // débutant » et statut légal. Simulation à l'arrêt dès t = 0, comme ci-dessus.
  test('bureau avec la fiche du chirurgien bleu ouverte', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?environnement=recif&seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Population');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.getByRole('button', { name: 'Fiche : Chirurgien bleu' }).click();
    const sheet = page.locator('[data-species-sheet="chirurgien"]');
    await expect(sheet.locator('[data-sheet-note]')).toHaveCount(1);
    await sheet.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: join(OUTPUT_DIR, 'three-quarter-fiche-chirurgien.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Wiki des espèces (#287), fiche du néon ouverte, trois-quarts, bureau et téléphone :
  // simulation à l'arrêt dès t = 0. Captures d'interface, comme ci-dessus.
  for (const shot of [
    { name: 'three-quarter-wiki-fiche', width: 1280, height: 720 },
    { name: 'telephone-wiki-fiche', width: 390, height: 844 },
  ]) {
    test(`wiki des espèces : ${shot.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: shot.width, height: shot.height });
      await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.getByRole('button', { name: 'Wiki des espèces' }).click();
      await page.locator('#wiki-especes [data-wiki-species="neon"]').click();
      await expect(page.locator('[data-wiki-sheet="neon"]')).toBeVisible();
      await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
      // Souris hors des panneaux : opacité de repos des boutons.
      await page.mouse.move(shot.width / 2, shot.height / 2);
      await page.screenshot({ path: join(OUTPUT_DIR, `${shot.name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Page « À propos » (#922, #993), ouverte depuis l'accueil (parcours du premier bac),
  // trois-quarts, bureau et téléphone : suivie au fil des cycles. Capture d'interface,
  // simulation à l'arrêt dès t = 0.
  for (const shot of [
    { name: 'three-quarter-a-propos', width: 1280, height: 720 },
    { name: 'telephone-a-propos', width: 390, height: 844 },
  ]) {
    test(`à propos : ${shot.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript(() => {
        localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
        localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
      });
      await page.setViewportSize({ width: shot.width, height: shot.height });
      await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.locator('[data-first-tank-about]').click();
      await expect(page.getByRole('dialog', { name: 'À propos d’aqfish' })).toBeVisible();
      await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
      await page.mouse.move(shot.width / 2, shot.height / 2);
      await page.screenshot({ path: join(OUTPUT_DIR, `${shot.name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Accueil à deux portes en anglais (#1010, ADR 0212), trois-quarts, bureau : première visite
  // (stockage vide) d'un navigateur réglé en anglais. Capture d'interface, simulation à l'arrêt.
  test.describe('accueil en anglais', () => {
    test.use({ locale: 'en-US', storageState: { cookies: [], origins: [] } });

    test('three-quarter-accueil-en', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await expect(page.getByRole('dialog', { name: 'Welcome to aqfish' })).toBeVisible();
      await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
      await page.screenshot({
        path: join(OUTPUT_DIR, 'three-quarter-accueil-en.png'),
        animations: 'disabled',
      });
      expect(errors).toEqual([]);
    });
  });

  // Interface en anglais sous les 5 angles (#1083) : bac par défaut, interface affichée
  // (bandeau, barre des vues, réglages fermés), simulation à l'arrêt à midi. L'aide-mémoire est
  // replié : ses descriptions sont encore françaises (#1092, lacune connue de
  // `e2e/outils-francais.ts`). Chaque photo est contrôlée : aucun texte français à l'écran.
  test.describe('interface en anglais', () => {
    test.use({ locale: 'en-US' });

    for (const camera of CAMERA_PRESETS) {
      test(`${camera}-en`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.addInitScript(() => {
          localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
          localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
          localStorage.setItem('aqfish.aide-commandes', 'replie');
        });
        await page.goto(`/?seed=${SEED}&camera=${camera}&heure=12&vitesse=0`);
        await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
        expect(await frenchOnScreen(page, camera)).toEqual([]);
        await poserSourisAuRepos(page);
        await page.screenshot({
          path: join(OUTPUT_DIR, `${camera}-en.png`),
          animations: 'disabled',
        });
        expect(errors).toEqual([]);
      });
    }
  });

  // Verdict « avant d'acheter » complet (#996, ADR 0209), vue de face, bureau : six néons dans
  // 60 L, trois mois en accéléré lancés, colonne du verdict défilée jusqu'à leur résumé.
  // Capture d'interface, simulation à l'arrêt dès t = 0.
  test('angle front avec le verdict « avant d’acheter » complet', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem('aqfish.guide-debutant.v1', 'vu');
      localStorage.setItem('aqfish.parcours-premier-bac.v1', 'ouvert');
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`/?seed=${SEED}&camera=front&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await page.locator('[data-first-tank-buy]').click();
    await page.locator('[data-purchase-count="neon"]').fill('6');
    await page.locator('[data-purchase-count="neon"]').press('Tab');
    await page.locator('[data-purchase-forecast-run]').click();
    await expect(page.locator('[data-purchase-forecast-summary]')).toBeVisible();
    await page.locator('.buy__result').evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.mouse.move(1270, 710);
    await repeindre(page, 'app-purchase-verdict');
    await page.screenshot({
      path: join(OUTPUT_DIR, 'front-avant-acheter.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Guide du débutant et parcours du premier bac (#724, charte) : guide ouvert depuis le wiki,
  // une explication dépliée (chevron dessiné) ; puis le parcours déplié, guide refermé. De jour
  // (midi) et de nuit (minuit), bureau et téléphone ; simulation à l'arrêt dès t = 0.
  for (const shot of [
    { name: 'three-quarter', width: 1280, height: 720, heure: 12 },
    { name: 'three-quarter-minuit', width: 1280, height: 720, heure: 0 },
    { name: 'telephone', width: 390, height: 844, heure: 12 },
  ]) {
    test(`guide et parcours : ${shot.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: shot.width, height: shot.height });
      await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=${shot.heure}&vitesse=0`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      await page.getByRole('button', { name: 'Wiki des espèces' }).click();
      await page.getByRole('button', { name: 'Guide du débutant' }).click();
      const guide = page.getByRole('dialog', { name: 'Guide du débutant' });
      await guide.locator('[data-why-toggle="nourriture"]').click();
      await expect(guide.locator('[data-why-text]')).toBeVisible();
      await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
      await poserSourisAuRepos(page);
      await page.screenshot({
        path: join(OUTPUT_DIR, `${shot.name}-guide.png`),
        animations: 'disabled',
      });
      await page.keyboard.press('Escape');
      await expect(guide).toHaveCount(0);
      await page.keyboard.press('Escape');
      const toggle = page.locator('[data-first-tank-toggle]');
      if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
        await toggle.click();
      }
      await expect(page.locator('[data-first-tank-body]')).toBeVisible();
      await page.mouse.move(shot.width / 2, shot.height / 2);
      await page.screenshot({
        path: join(OUTPUT_DIR, `${shot.name}-parcours.png`),
        animations: 'disabled',
      });
      expect(errors).toEqual([]);
    });
  }

  // Offre de partage (#426, charte #724) : lien d'un bassin collé dans l'onglet, offre
  // affichée ; bureau et téléphone, simulation à l'arrêt dès t = 0.
  for (const shot of [
    { name: 'three-quarter-partage', width: 1280, height: 720 },
    { name: 'telephone-partage', width: 390, height: 844 },
  ]) {
    test(`offre de partage : ${shot.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: shot.width, height: shot.height });
      await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      const outcome = await createShare(
        'http://x/',
        createDefaultWorld(5, 'bassin'),
        DEFAULT_SAVE_SETTINGS,
      );
      expect(outcome.kind).toBe('lien');
      const fragment = outcome.kind === 'lien' ? outcome.url.split('#')[1]! : '';
      await page.evaluate((hash) => (window.location.hash = hash), fragment);
      await expect(page.locator('[data-share-offer]')).toContainText('Bassin');
      await page.mouse.move(shot.width / 2, shot.height / 2);
      await page.screenshot({ path: join(OUTPUT_DIR, `${shot.name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Section « Eau » (#207) à 390 px : panneau ouvert, section amenée en vue, simulation à
  // l'arrêt dès t = 0. Capture d'interface, comme ci-dessus.
  test('téléphone avec la section « Eau » ouverte', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Eau et matériel');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.locator('[data-section="eau"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(OUTPUT_DIR, 'telephone-eau.png'), animations: 'disabled' });
    expect(errors).toEqual([]);
  });

  // Section « Eau » avec la jauge pH (#236), trois-quarts, 1280 × 720 : panneau ouvert,
  // section amenée en vue, simulation à l'arrêt dès t = 0. Capture d'interface, comme
  // ci-dessus.
  test('angle three-quarter avec la section « Eau » ouverte', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Eau et matériel');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.locator('[data-section="eau"]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-gauge="ph"]')).toBeVisible();
    await page.screenshot({
      path: join(OUTPUT_DIR, 'three-quarter-panneau-eau.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Catégorie « Soins et produits » sans points blancs (#762) : la phrase « rien à soigner »,
  // puis la section « Produits » sortie de « Eau ». Trois-quarts, 1280 × 720, simulation à
  // l'arrêt dès t = 0. Capture d'interface, comme ci-dessus.
  test('angle three-quarter avec la catégorie « Soins et produits » ouverte', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Soins et produits');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await expect(page.locator('[data-section="produits"] [data-catappa]')).toBeVisible();
    await page.screenshot({
      path: join(OUTPUT_DIR, 'three-quarter-panneau-produits.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Section « Son » (#411), trois-quarts, 1280 × 720 : panneau ouvert, section amenée en vue,
  // simulation à l'arrêt dès t = 0. Son désactivé (défaut) : rien ne démarre.
  test('angle three-quarter avec la section « Son » ouverte', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    await ouvrirReglages(page, 'Son');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
    await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
    await page.locator('[data-section="son"]').scrollIntoViewIfNeeded();
    await expect(page.getByRole('checkbox', { name: "Sons d'ambiance" })).not.toBeChecked();
    await page.screenshot({
      path: join(OUTPUT_DIR, 'three-quarter-panneau-son.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });

  // Tableau de bord (#256, #260) en bordure, trois-quarts, bureau, tablette et téléphone :
  // panneaux fermés (« Commandes » à son état par défaut), simulation à l'arrêt dès t = 0.
  // Avec `alerte`, bac importé à l'eau mauvaise (en mg/L : ammoniaque 3, nitrites 0,3125, nitrates 50) et
  // animaux affamés de longue date : cinq alertes, trois affichées. Captures d'interface.
  for (const shot of [
    { name: 'three-quarter-tableau-de-bord', width: 1280, height: 720, alert: false },
    { name: 'tablette-tableau-de-bord', width: 768, height: 1024, alert: false },
    { name: 'telephone-tableau-de-bord', width: 390, height: 844, alert: false },
    { name: 'three-quarter-tableau-de-bord-alerte', width: 1280, height: 720, alert: true },
    { name: 'tablette-tableau-de-bord-alerte', width: 768, height: 1024, alert: true },
    { name: 'telephone-tableau-de-bord-alerte', width: 390, height: 844, alert: true },
  ]) {
    test(`tableau de bord : ${shot.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: shot.width, height: shot.height });
      await page.goto(`/?seed=${SEED}&camera=three-quarter&heure=12&vitesse=0`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      if (shot.alert) {
        const world: MutableWorld = createDefaultWorld(SEED);
        world.water = { ...freshWater('tropical'), ammonia: 3, nitrite: 0.3125, nitrate: 50 };
        starveWorldInPlace(world);
        const text = serializeWorld(world, { speed: 0, clock: createDayClock(12, 1200, true) });
        await ouvrirReglages(page, 'Sauvegarde et partage');
        await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
          name: 'eau.json',
          mimeType: 'application/json',
          buffer: Buffer.from(text),
        });
        await expect(page.locator('[data-dashboard] [data-gauge="nitrate"]')).toHaveAttribute(
          'data-level',
          'rouge',
        );
        await expect(page.locator('[data-dashboard-status] [data-alert]')).toHaveCount(3);
        await fermerReglages(page);
        await expect(page.locator('.control-panel')).toHaveCount(0);
      }
      await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-speed', '0');
      await expect(page.locator('app-aquarium-host')).toHaveAttribute('data-aqfish-tick', '0');
      await expect(page.locator('[data-dashboard]').getByRole('meter')).toHaveCount(5);
      // Souris hors du cadre : opacité de repos.
      await page.mouse.move(shot.width / 2, shot.height / 2);
      await page.screenshot({ path: join(OUTPUT_DIR, `${shot.name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Alerte chlore (#530) : eau non traitée versée sans conditionneur, vue de face.
  test('tableau de bord : front-tableau-de-bord-chlore', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`/?seed=${SEED}&camera=front&heure=12&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    // Pose de la vue de face au chargement : la photo attend que la caméra y soit revenue.
    const host = page.locator('app-aquarium-host');
    const frontPose = await host.getAttribute('data-aqfish-camera');
    expect(frontPose).toBeTruthy();
    const world: MutableWorld = createDefaultWorld(SEED);
    world.water = { ...freshWater('tropical'), chlorine: 0.15, untreatedTap: true };
    await ouvrirReglages(page, 'Sauvegarde et partage');
    await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
      name: 'chlore.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        serializeWorld(world, { speed: 0, clock: createDayClock(12, 1200, true) }),
      ),
    });
    await expect(page.locator('[data-dashboard-status] [data-alert]').first()).toContainText(
      'Chlore',
    );
    await fermerReglages(page);
    await expect(page.locator('.control-panel')).toHaveCount(0);
    // L'import remet la caméra du bac : revenir à la vue de face. Hors capture, le bouton
    // lance une transition en temps réel : photographier avant sa fin donnait un cadrage qui
    // variait d'une série à l'autre (#709). Attendre la pose finale, publiée à la fin.
    await page.getByRole('button', { name: 'Face' }).click();
    await expect(host).toHaveAttribute('data-aqfish-camera', frontPose!);
    await page.mouse.move(640, 360);
    await page.screenshot({
      path: join(OUTPUT_DIR, 'front-tableau-de-bord-chlore.png'),
      animations: 'disabled',
    });
  });

  // Plantes flottantes (#824) : trois radeaux de salvinia posés par l'éditeur à la surface du
  // bac par défaut, importés par une sauvegarde ; ombre sur le fond, vus de dessus et de 3/4.
  // À minuit (#832), l'ombre passe au bleu nuit comme celle des nénuphars.
  for (const shot of [
    { name: 'top-salvinia', camera: 'top', key: '1', heure: 12 },
    { name: 'three-quarter-salvinia', camera: 'three-quarter', key: '5', heure: 12 },
    { name: 'top-salvinia-minuit', camera: 'top', key: '1', heure: 0 },
  ]) {
    test(`plantes flottantes : ${shot.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/?seed=${SEED}&camera=${shot.camera}&heure=${shot.heure}&vitesse=0`);
      await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
      const host = page.locator('app-aquarium-host');
      const pose = await host.getAttribute('data-aqfish-camera');
      expect(pose).toBeTruthy();
      const world: MutableWorld = createDefaultWorld(SEED);
      let decor: readonly DecorItem[] = world.decor;
      for (const [x, z] of [
        [-0.3, 0.06],
        [0.12, -0.04],
        [0.4, 0.12],
      ]) {
        decor = addDecorItem(decor, 'floating', { x, z }, SEED, world) ?? decor;
      }
      setDecorInPlace(world, decor);
      await ouvrirReglages(page, 'Sauvegarde et partage');
      await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
        name: 'salvinia.json',
        mimeType: 'application/json',
        buffer: Buffer.from(
          serializeWorld(world, { speed: 0, clock: createDayClock(shot.heure, 1200, true) }),
        ),
      });
      await expect(host).toHaveAttribute('data-aqfish-decor-count', String(decor.length));
      await fermerReglages(page);
      await expect(page.locator('.control-panel')).toHaveCount(0);
      // L'import remet la caméra du bac : revenir à la vue demandée (pose finale, #709).
      await page.keyboard.press(shot.key);
      await expect(host).toHaveAttribute('data-aqfish-camera', pose!);
      await poserSourisAuRepos(page);
      await repeindre(page, TABLEAU_DE_BORD);
      await page.screenshot({ path: join(OUTPUT_DIR, `${shot.name}.png`), animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }

  // Animaux concernés par une alerte (#483, ADR 0115) : alerte « faim » dépliée, néons mis
  // en évidence par « Montrer les animaux ». En rendu logiciel, une image peut prendre
  // plusieurs secondes : les 6 s de la mise en évidence sont allongées pour qu'elle soit
  // encore là sur la photo (docs/PIEGES.md). Faisait partie de `e2e/alerte-animaux.spec.ts`,
  // hors de la série (#652).
  test('tableau de bord : alerte-animaux', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const original = window.setTimeout;
      window.setTimeout = ((handler: TimerHandler, delay?: number, ...rest: unknown[]) =>
        original(handler, delay === 6000 ? 600_000 : delay, ...rest)) as typeof window.setTimeout;
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`/?seed=${SEED}&vitesse=0`);
    await expect(page.locator('body')).toHaveAttribute('data-aqfish-ready', 'true');
    const world: MutableWorld = createDefaultWorld(SEED);
    world.water = { ...freshWater('tropical'), ammonia: 3, nitrite: 0.3125, nitrate: 50 };
    starveWorldInPlace(world);
    await ouvrirReglages(page, 'Sauvegarde et partage');
    await page.locator('[data-section="sauvegarde"] input[type="file"]').setInputFiles({
      name: 'alertes.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        serializeWorld(world, { speed: 0, clock: createDayClock(12, 1200, true) }),
      ),
    });
    const status = page.locator('[data-dashboard-status]');
    await expect(status.locator('[data-alert]')).toHaveCount(3);
    await fermerReglages(page);
    await expect(page.locator('.control-panel')).toHaveCount(0);
    await status.locator('[data-alert="hunger"] .status__chip').click();
    await status.locator('[data-alert-show="hunger"]').click();
    const host = page.locator('app-aquarium-host');
    await expect(host).toHaveAttribute('data-aqfish-animaux-signales', /^[1-9]\d*$/);
    // Quelques images rendues avec le repère avant la photo.
    await page.waitForTimeout(4000);
    await expect(host).toHaveAttribute('data-aqfish-animaux-signales', /^[1-9]\d*$/);
    await page.screenshot({ path: join(OUTPUT_DIR, 'alerte-animaux.png'), animations: 'disabled' });
    expect(errors).toEqual([]);
  });

  test('tracé des trajectoires, vue de dessus', async ({ page }) => {
    const svg = trajectorySvg(SEED, TRACE_SECONDS);
    await page.setViewportSize({ width: svg.width, height: svg.height });
    await page.setContent(
      `<!doctype html><html><body style="margin:0;background:#1c1c22">${svg.markup}</body></html>`,
    );
    await page.screenshot({ path: join(OUTPUT_DIR, 'trajectoires-top.png') });
  });

  test('tracé des trajectoires avec nourriture, vue de dessus', async ({ page }) => {
    const svg = trajectorySvg(SEED, TRACE_FOOD_SECONDS, TRACE_FEEDINGS);
    await page.setViewportSize({ width: svg.width, height: svg.height });
    await page.setContent(
      `<!doctype html><html><body style="margin:0;background:#1c1c22">${svg.markup}</body></html>`,
    );
    await page.screenshot({ path: join(OUTPUT_DIR, 'trajectoires-nourriture-top.png') });
  });
});

/** Dépôts du tracé avec nourriture (issue #68) : à t = 0, en eau libre (x, z en mètres). */
const TRACE_FEEDINGS: readonly { x: number; z: number }[] = [
  { x: -0.25, z: 0.1 },
  { x: 0.1, z: 0 },
  { x: 0.4, z: 0.15 },
];
const TRACE_FOOD_SECONDS = 30;

const TRACE_SECONDS = Number(process.env['CAPTURE_TRACE_TIME'] ?? 60);
/** Pixels par mètre du tracé. */
const TRACE_SCALE = 1000;
const TRACE_PADDING = 40;
/** Hauteur d'une ligne de légende, en pixels. */
const TRACE_LINE_HEIGHT = 22;
const TRACE_COLORS: Record<string, string> = {
  neon: '#3fa9f5',
  guppy: '#e8a33d',
  corydora: '#f2ead8',
};

/**
 * Tracé SVG vu de dessus (X vers la droite, Z vers le bas, comme la vue `top`) : vitres
 * (trait plein), limite de nage `wallMargin` (tirets), obstacles (disques), une polyligne
 * par poisson, et une légende sur plusieurs lignes avec la médiane des distances minimales
 * aux vitres (nombres au format français).
 */
function trajectorySvg(
  seed: number,
  seconds: number,
  feedings: readonly { x: number; z: number }[] = [],
): { markup: string; width: number; height: number } {
  const water = waterVolume();
  const steps = Math.round(seconds / SIM_DT);
  let start: World = createDefaultWorld(seed);
  for (const { x, z } of feedings) {
    start = feed(start, x, z);
  }
  const traces = recordTrajectories(start, steps, 3);
  // Statistiques de #43 sur les néons et les guppys, comparables d'un cycle à l'autre.
  const stats = glassStats(
    traces.filter((t) => t.species !== 'corydora'),
    water,
    0.1,
  );
  // Légende : une ligne de texte par entrée, pour ne jamais déborder du tracé (#85).
  const textLines = [
    `graine ${seed}, ${seconds} s simulées — néons (bleu), guppys (orange), corydoras (blanc)` +
      ` — rochers (gris) et plantes (vert) vus de dessus, survolables`,
    `néons et guppys : médiane des distances minimales aux vitres : ${frNumber(stats.medianMinimum * 100)} cm,` +
      ` positions à moins de 10 cm : ${frNumber(stats.nearFraction * 100)} %`,
  ];
  if (feedings.length > 0) {
    textLines.push(
      `${start.food.length - advance(start, steps).food.length} granulés mangés sur ` +
        `${start.food.length} en ${seconds} s (croix rouges : dépôts à t = 0)`,
    );
  }
  const width = Math.round((water.maxX - water.minX) * TRACE_SCALE) + 2 * TRACE_PADDING;
  const tankBottom = Math.round((water.maxZ - water.minZ) * TRACE_SCALE) + 2 * TRACE_PADDING;
  const height = tankBottom + TRACE_LINE_HEIGHT * textLines.length + 8;
  const px = (x: number) => (TRACE_PADDING + (x - water.minX) * TRACE_SCALE).toFixed(1);
  const pz = (z: number) => (TRACE_PADDING + (z - water.minZ) * TRACE_SCALE).toFixed(1);
  const hard = swimBounds(SPECIES.neon, water).hard;
  const rect = (b: { minX: number; maxX: number; minZ: number; maxZ: number }, style: string) =>
    `<rect x="${px(b.minX)}" y="${pz(b.minZ)}" width="${((b.maxX - b.minX) * TRACE_SCALE).toFixed(1)}" height="${((b.maxZ - b.minZ) * TRACE_SCALE).toFixed(1)}" fill="none" ${style}/>`;
  // Obstacles vus de dessus (#55) : un disque par sphère de collision, rochers en gris,
  // plantes en vert. Les formes du décor suivent les obstacles explicites, dans l'ordre.
  const decorStart = start.obstacles.length - start.decor.length;
  const obstacles = start.obstacles
    .map((o, i) => {
      const plant = i >= decorStart && start.decor[i - decorStart]?.kind === 'plant';
      const style = plant
        ? 'fill="#4caf50" fill-opacity="0.18" stroke="#4caf50" stroke-width="1"'
        : 'fill="#8d8a99" fill-opacity="0.35" stroke="#b7b4c4" stroke-width="1"';
      const spheres = o.shape === 'sphere' ? [o] : o.spheres;
      return spheres
        .map(
          (sp) =>
            `<circle cx="${px(sp.x)}" cy="${pz(sp.z)}" r="${(sp.radius * TRACE_SCALE).toFixed(1)}" ${style}/>`,
        )
        .join('');
    })
    .join('');
  const lines = traces
    .map(
      (t) =>
        `<polyline fill="none" stroke="${TRACE_COLORS[t.species] ?? '#f2ead8'}" stroke-width="1.5" stroke-opacity="0.8" points="${t.points.map((p) => `${px(p.x)},${pz(p.z)}`).join(' ')}"/>`,
    )
    .join('');
  // Granulés : croix rouges aux points de dépôt.
  const crosses = feedings
    .map(
      ({ x, z }) =>
        `<path d="M${(+px(x) - 9).toFixed(1)},${(+pz(z) - 9).toFixed(1)} l18,18 m0,-18 l-18,18" stroke="#e63946" stroke-width="3"/>`,
    )
    .join('');
  const texts = textLines
    .map(
      (line, i) =>
        `<text x="${TRACE_PADDING}" y="${tankBottom + TRACE_LINE_HEIGHT * (i + 1) - 6}" fill="#f2ead8" font-size="15">${line}</text>`,
    )
    .join('');
  const markup =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="sans-serif">` +
    rect(water, 'stroke="#a8e6cf" stroke-width="2"') +
    rect(hard, 'stroke="#6a6779" stroke-width="1" stroke-dasharray="6 4"') +
    obstacles +
    lines +
    crosses +
    texts +
    `</svg>`;
  return { markup, width, height };
}

/** Nombre à une décimale, virgule décimale (format français) : 8.8 → « 8,8 ». */
function frNumber(value: number): string {
  return value.toFixed(1).replace('.', ',');
}
