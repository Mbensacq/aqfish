import { approx, gh, range, source, sourced, type FieldStatus } from './sheet-field';
import type { SpeciesId } from './species';
import type { SheetData, SheetNote } from './species-sheet';

/**
 * Données des fiches des poissons d'eau froide (`sim/species-sheet.ts`, même règle de sourçage) :
 * poisson rouge (#654) et white cloud (#1084). Séparées de `sim/species-sheet.ts` pour tenir sa
 * limite de taille (`docs/CONVENTIONS.md`) ; `SHEET_DATA` les reprend.
 */

/** Fiches Seriously Fish et FishBase, suivies du nom de page ou du numéro. */
const SF = 'https://www.seriouslyfish.com/species/';
const FB = 'https://www.fishbase.se/summary/';
/** Fiches du poisson rouge consultées le 2026-11-16 (#654) : OATA et FishKeeper. */
const OATA_ROUGE =
  'https://ornamentalfish.org/what-we-do/advice-information/care-sheets/caresheets-coldwater-fish/how-to-look-after-goldfish-in-an-aquarium-fishtank/';
const FK_ROUGE = 'https://www.fishkeeper.co.uk/fish/freshwater/pond-fish/goldfish-';
/** Fiches du white cloud consultées le 2026-12-09 (#1084) : Seriously Fish, FishBase, FishKeeper. */
const SF_NUAGE = `${SF}tanichthys-albonubes`;
const FB_NUAGE = `${FB}4758`;
const FK_NUAGE =
  'https://www.fishkeeper.co.uk/fish/freshwater/cyprinids/white-cloud-mountain-minnow-';

function note(text: string, status: FieldStatus): SheetNote {
  return Object.freeze({ text, status });
}

/** Durée de vie, approximation de jeu : ordre de grandeur, en années (issue #484). */
const years = (min: number, max: number) => approx(range(min, max));

/** Fiches du poisson rouge et du white cloud, reprises par `SHEET_DATA`. */
export const COLD_WATER_SHEET_DATA: Readonly<
  Record<Extract<SpeciesId, 'rouge' | 'nuage'>, SheetData>
> = {
  // Poisson rouge (#654) : OATA (aquarium) et FishKeeper (bassin), consultés le 2026-11-16.
  rouge: {
    adultSize: sourced(25, `${OATA_ROUGE} (jusqu’à 25 cm environ en aquarium)`),
    // Plage préférée choisie pour le jeu dans la tolérée : eau fraîche, sous l’eau tropicale.
    temperaturePreferred: approx(range(15, 22)),
    temperatureTolerated: sourced(range(4, 25), `${OATA_ROUGE} (4–25 °C)`),
    diet: sourced('omnivore', `${FK_ROUGE} (granulés, flocons, aliments congelés ou vivants)`),
    // Règle de groupe (#889) : sociable sans effectif exigé (FishKeeper), peut vivre seul en
    // aquarium (OATA, 100 L pour un adulte) : pas de banc imposé, cohérent avec le scénario S3.
    minGroup: sourced(1, `${OATA_ROUGE} (peut vivre seul : 100 L pour un adulte)`),
    minLiters: sourced(100, `${OATA_ROUGE} (100 L pour un adulte, 50 L par adulte en plus)`),
    hardness: sourced(gh(5, 19), `${OATA_ROUGE} (5 à 19 °dH)`),
    // 6 à 8 ans courants, 20 ans et plus possibles (OATA) : ordre de grandeur, comme ailleurs.
    lifespan: years(6, 20),
    notes: [
      note(
        'Poisson d’eau froide : sans chauffage, pas avec les poissons tropicaux ; bassin d’au moins 60 cm de profondeur par endroits',
        source(FK_ROUGE),
      ),
      note(
        'Grand adulte : 100 L pour le premier, 50 L de plus par adulte ; ne jamais relâcher dans la nature',
        source(OATA_ROUGE),
      ),
      // Frai (#675) : seuil de 15 °C et ponte dans la végétation sourcés (FishKeeper) ; rythme,
      // nombre d'œufs, incubation, haut de plage (22 °C) et nénuphars : approximations de jeu.
      note(
        'Reproduction : fraie dès 15 °C, quand l’eau se réchauffe ; œufs déposés dans la végétation aquatique, éclosion en 48 à 72 h ; dans le jeu, le groupe nourri pond sous les nénuphars ou au pied des plantes, et les adultes mangent les œufs qu’ils croisent',
        source(`${FK_ROUGE} (rythme et nombre d’œufs : approximation de jeu)`),
      ),
    ],
  },
  // White cloud (#1084) : Seriously Fish, FishBase et FishKeeper, consultés le 2026-12-09 ;
  // désaccords écrits dans la référence. Durée de vie : aucune des trois ne la donne.
  nuage: {
    adultSize: sourced(4, `${FB_NUAGE} (4,0 cm LT ; 40 mm LS pour Seriously Fish)`),
    temperaturePreferred: sourced(
      range(14, 22),
      `${SF_NUAGE} (14–22 °C) ; désaccord : FishBase, 18–22 °C`,
    ),
    temperatureTolerated: sourced(range(10, 24), `${FK_NUAGE} (10–24 °C)`),
    diet: sourced('omnivore', `${FB_NUAGE} (zooplancton et détritus)`),
    minGroup: sourced(10, `${SF_NUAGE} (10 et plus) ; FishKeeper : 6 et plus`),
    minLiters: sourced(54, `${SF_NUAGE} (base 60 × 30 cm, environ 54 L)`),
    // Même plage que l'écologie (`hardnessTolerated`, #1097) : Seriously Fish, source principale.
    hardness: sourced(
      gh(5, 20),
      `${SF_NUAGE} (5 à 20 °dGH) ; désaccord : FishBase, 5 à 19 °dH ; FishKeeper, jusqu'à 20 °dH`,
    ),
    lifespan: years(3, 5),
    notes: [
      note(
        'Poisson d’eau fraîche : sans chauffage ; une chaleur permanente raccourcit sa vie',
        source(SF_NUAGE),
      ),
      note(
        'Pas avec le poisson rouge, qui finit par le manger',
        source(`${SF_NUAGE} ; ${FK_NUAGE}`),
      ),
      note(
        'Rare à l’état sauvage (Chine, Viêt Nam) ; les sujets du commerce sont tous issus d’élevages : ne jamais relâcher dans la nature',
        source(`${SF_NUAGE} ; UICN « données insuffisantes » (${FB_NUAGE})`),
      ),
    ],
  },
};
