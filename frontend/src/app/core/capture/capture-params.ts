/**
 * Contrat de capture : paramètres d'URL lus par l'application pour produire
 * une image reproductible (utilisé par le harnais Playwright `e2e/captures.spec.ts`).
 *
 * Exemple : /?capture=1&seed=42&camera=top&time=30
 *
 * Paramètre facultatif `filtre=pixel|aucun` (issue #33) : force le filtre de rendu ; absent,
 * l'image est en pixel art (séries de captures existantes inchangées).
 *
 * Paramètre facultatif `heure=` (issue #51, ADR 0018) : fige l'heure de la journée simulée,
 * réel dans [0, 24) (`heure=0` : minuit, `heure=18.5` : 18 h 30) ; valeur invalide ignorée.
 * Absent en capture : midi (séries de captures existantes inchangées).
 *
 * Paramètre facultatif `nourrir=` (issue #67) : dépôts de nourriture, en mode capture
 * seulement, séparés par des virgules ; chacun `t` (centre du bac) ou `t:x:z` (temps simulé
 * en secondes, position en mètres dans le repère du bac). Exemple : `nourrir=10,25:0.2:0.05`.
 * Les entrées invalides sont ignorées ; absent, aucun dépôt (séries existantes inchangées).
 * `nourriture=` (issue #892) donne le type de ces dépôts : un type de `FOOD_KINDS`
 * (`paillettes` par défaut, `pastilles`, `proies`, `calcium`…).
 *
 * Paramètre facultatif `population=` (issue #69) : effectifs par espèce, appliqués à t = 0
 * dans l'ordre donné (`sim/population.ts`, bornes comprises), séparés par des virgules ;
 * chacun `espece:n` (n entier, 6 chiffres au plus, borné par l'application, #95). Exemple : `population=neon:12,guppy:2,corydora:0`. Entrées
 * mal formées ignorées ici, espèces inconnues ignorées par l'application ; absent, population
 * par défaut (séries existantes inchangées).
 *
 * Paramètre facultatif `environnement=` (issue #87, ADR 0026) : identifiant de
 * l'environnement (`tropical`, `bassin`) ; inconnu ou absent, le bac tropical (séries
 * existantes inchangées). Sans `camera=`, la vue est celle de l'environnement (de dessus pour
 * le bassin).
 *
 * Paramètre facultatif `granules=points|voxels` (issue #117) : rendu des granulés de
 * nourriture, en mode capture seulement ; absent ou invalide, en points (séries existantes
 * inchangées).
 *
 * Paramètre facultatif `lune=` (issue #856) : en mode capture, phase de la lune, réel dans
 * [0, 1) (`lune=0` : nouvelle lune, `lune=0.5` : pleine lune) ; absent ou invalide, phase du
 * jour de jeu (séries existantes inchangées).
 *
 * Paramètre facultatif `pluie=1` (issue #106) : fait pleuvoir dans le bassin, en capture
 * comme hors capture (sans effet dans un environnement sans pluie) ; toute autre valeur ou
 * absent, pas de pluie (séries existantes inchangées).
 *
 * Paramètre facultatif `forme=ovale|haricot` (issue #190) : en mode capture, forme du bassin
 * (`sim/pond-shape.ts`, vérifiée par l'application) ; ailleurs qu'au bassin, absent ou
 * invalide, rectangle (séries existantes inchangées).
 *
 * Paramètre facultatif `eau=bonne|a-surveiller|mauvaise` (issue #207) : en mode capture, eau
 * d'exemple de ce niveau à t = 0 (`sampleWater`, nitrates élevés), qui trouble l'eau quand
 * elle est mauvaise. Le niveau n'est pas vérifié ici : l'application ignore une valeur
 * inconnue ; absent, eau saine (séries existantes inchangées).
 *
 * Paramètre facultatif `algues=<couverture>` (issue #476) : en mode capture, toutes les
 * plaques d'algues à cette couverture (réel dans ]0, 1]) à t = 0 ; absent ou invalide, aucune
 * algue (séries existantes inchangées).
 *
 * Paramètre facultatif `encrassement=<niveau>` (issue #607) : en mode capture, vitres et sol
 * voilés à ce niveau (réel dans ]0, 1], `sampleFouling`) ; absent ou invalide, bac propre
 * (séries existantes inchangées).
 *
 * Paramètre facultatif `affames=1` (issue #208) : en mode capture, animaux affamés de longue
 * date à t = 0 (faim maximale, santé au plancher : nage ralentie, couleurs ternies). Toute
 * autre valeur ou absent : animaux nourris et en bonne santé (séries existantes inchangées).
 *
 * Paramètre facultatif `tapotement=1` (issue #905) : en mode capture, tapotement sur la vitre
 * avant, en son centre, au temps de capture : onde visible et poissons proches qui sursautent.
 * Toute autre valeur ou absent : aucun tapotement (séries existantes inchangées).
 *
 * Paramètre facultatif `nouveaute=1` (issue #908) : en mode capture, dernier élément du décor
 * posé 5 s simulées avant le temps de capture : les curieux viennent l'inspecter. Toute autre
 * valeur ou absent : aucune pose (séries existantes inchangées).
 *
 * Paramètre facultatif `nid=1` (issue #907) : en mode capture, eau à 26 °C et animaux rassasiés
 * à t = 0 : un gourami mâle adulte y bâtit son nid de bulles. Toute autre valeur ou absent :
 * eau et faim d'origine (séries existantes inchangées).
 *
 * Paramètre facultatif `courant=doux|fort` (issue #460) : en mode capture, courant de cette
 * force à t = 0 (`setWorldCurrentInPlace`). La force n'est pas vérifiée ici : l'application
 * ignore une valeur inconnue ; absent, courant coupé (séries existantes inchangées).
 *
 * Paramètre facultatif `alevins=1` (issue #459) : en mode capture, chaque femelle de guppy
 * met bas sa première portée à t = 0, alevins répartis entre les trois jalons de croissance
 * (`broodWorldInPlace`). `alevins=jeunes` (issue #876) : la même portée, âges étalés des
 * alevins aux jeunes qui grandissent encore (`growWorldInPlace`). Toute autre valeur ou
 * absent : aucun alevin (séries existantes inchangées).
 *
 * Paramètre facultatif `oeufs=1` (issue #478) : en mode capture, les corydoras pondent leur
 * première ponte à t = 0, âges étalés sur l'incubation (`layEggsWorldInPlace`). Toute autre
 * valeur ou absent : aucun œuf (séries existantes inchangées).
 *
 * Paramètre facultatif `points-blancs=1` (issue #366) : poissons atteints des points blancs
 * au stade aggravé à t = 0 (voxels clairs sur le corps et les nageoires, alerte du tableau de
 * bord), en capture comme hors capture quand le monde est créé neuf (URL qui décrit le monde,
 * ou aucune sauvegarde). Toute autre valeur ou absent : aucun malade (séries existantes
 * inchangées).
 *
 * Paramètre facultatif `pourriture=1` (issue #485) : poissons aux nageoires effilochées au
 * stade maximal à t = 0 (voxels perdus au bout de la caudale, alerte du tableau de bord), dans
 * les mêmes conditions que `points-blancs=1`. Toute autre valeur ou absent : aucun malade
 * (séries existantes inchangées).
 *
 * Paramètre facultatif `velours=1` (issue #532) : poissons couverts du voile doré du velours au
 * maximum à t = 0, dans les mêmes conditions que `points-blancs=1`. Toute autre valeur ou
 * absent : aucun malade (séries existantes inchangées).
 *
 * Paramètre facultatif `champignons=1` (issue #548) : poissons couverts du coton blanc des
 * champignons au maximum à t = 0, dans les mêmes conditions que `points-blancs=1`. Toute autre
 * valeur ou absent : aucun malade (séries existantes inchangées).
 *
 * Paramètre facultatif `hydropisie=1` (issue #565) : poissons à l'hydropisie au stade avancé
 * (ventre gonflé, écailles hérissées) à t = 0, dans les mêmes conditions que `points-blancs=1` ;
 * `hydropisie=gonfle` : ventre gonflé seul, juste avant le stade avancé. Toute autre valeur ou
 * absent : aucun malade (séries existantes inchangées).
 *
 * Paramètre facultatif `mort=1` (issue #582) : mortalité activée et premier animal du bac (plus
 * petit identifiant) mort à t = 0 (corps grisé, retourné, qui flotte ou repose au fond), dans
 * les mêmes conditions que `points-blancs=1`. Toute autre valeur ou absent : aucun mort (séries
 * existantes inchangées).
 *
 * Paramètre facultatif `catappa=n` (issue #239) : en mode capture, `n` feuilles de catappa
 * neuves (1 à 5) déposées à t = 0, qui teintent l'eau. Toute autre valeur ou absent : aucune
 * feuille (séries existantes inchangées).
 *
 * Paramètre facultatif `distributeur=h1,h2…` (issue #583) : en mode capture, un distributeur
 * automatique plein, posé sur le bord du bac à t = 0, aux heures données (1 à 4 heures
 * entières de 0 à 23). Toute autre valeur ou absent : aucun distributeur (séries existantes
 * inchangées).
 *
 * Paramètre facultatif `piece=1` (issue #187) : en mode capture, la pièce autour du bac
 * (sol, mur, meuble support) est affichée, dans le bac tropical seulement ; toute autre
 * valeur ou absent, pièce masquée (séries existantes inchangées).
 *
 * Paramètre facultatif `edition=<indice>` (issue #167) : en mode capture, montre le mode
 * édition du décor avec l'élément d'indice donné de `World.decor` sélectionné (entier de 0 à
 * 999) ; absent, invalide ou hors du décor, aucune sélection (séries existantes inchangées).
 *
 * Paramètre facultatif `edition-meuble=<indice>` (issue #188) : en mode capture, avec
 * `piece=1`, montre le mode édition avec l'élément d'indice donné de la pièce (`meubles=`)
 * sélectionné (entier de 0 à 999) ; absent, invalide ou hors de la pièce, aucune sélection.
 *
 * Paramètre facultatif `bois=` (issue #169) : en mode capture, bois flottés ajoutés au décor
 * par défaut de l'environnement, séparés par des virgules ; chacun `x:z:rotation:echelle:graine`
 * (mètres, radians, graine entière). Exemple : `bois=0.05:0.02:0.3:1:7`. Entrée mal formée
 * ignorée ici, bois invalide (hors du bac, échelle hors bornes) ignoré par l'application ;
 * absent, décor par défaut (séries existantes inchangées).
 *
 * Paramètre facultatif `plante=<espèce>` (issue #968) : en mode capture, le décor est remplacé
 * par une seule plante de cette espèce (`sim/plant-species-data.ts`) au milieu du bac, posée
 * sur une roche si c'est une épiphyte ; espèce inconnue ignorée, absent, décor par défaut.
 *
 * Paramètre facultatif `bac=longueur:hauteur:profondeur` (issue #171) : en mode capture,
 * dimensions du bac en mètres (exemple : `bac=0.8:0.45:0.35`), bornées par l'application
 * (`TANK_LIMITS`) ; sans effet hors d'un environnement réglable. Entrée mal formée ou absente,
 * dimensions de l'environnement (séries existantes inchangées).
 *
 * Paramètre facultatif `meubles=` (issue #188) : en mode capture, avec `piece=1`, éléments
 * lâchés dans la pièce dans l'ordre de l'URL, séparés par des virgules ; chacun
 * `type:x:z:quart` (type du catalogue, centre en mètres, quart de tour de 0 à 3). Exemple :
 * `meubles=etagere:-1.2:-0.2:0,plante-pot:-1.2:-0.2:0` (la plante se pose sur l'étagère).
 * Entrée mal formée ignorée ici ; type inconnu ou pose refusée ignorés par l'application ;
 * absent, pièce nue (séries existantes inchangées).
 *
 * Paramètre facultatif `bacs=` (issue #305, lot 2b) : en mode capture, avec `piece=1`,
 * meubles supports et bacs posés ajoutés à la pièce de N bacs dans l'ordre de l'URL, séparés
 * par des virgules, chacun à la première place libre : un type de meuble (`commode`,
 * `etagere-bacs`, `etagere-animalerie`), ou un bac tropical vide `taille@meuble` (taille du catalogue, meuble par
 * son rang parmi ceux de `bacs=`, ou `sol`). Exemple : `bacs=commode,moyen@0`. Entrée mal
 * formée ignorée ici ; type, taille ou pose refusés ignorés par l'application ; absent, pièce
 * d'un seul bac (séries existantes inchangées).
 *
 * Paramètre facultatif `libre=x:y:z:cap:inclinaison` (issue #343) : en mode capture, avec
 * `piece=1`, caméra libre posée en (x, y, z) mètres (repère du bac, ramenée dans la pièce et
 * hors du bac), cap et inclinaison en degrés (cap 0 vers le mur du fond, positif vers la
 * gauche ; inclinaison positive vers le haut). Exemple : `libre=1.5:0.6:1.8:30:-10`. Prime
 * sur `camera=`. Entrée mal formée ou absente, ou pièce masquée : préréglage habituel (séries
 * existantes inchangées).
 *
 * Paramètre facultatif `vitesse=` (issue #232) : hors capture, vitesse de la simulation au
 * démarrage, l'une de `SIM_SPEEDS` (`sim/sim-speed.ts`, vérifiée par l'application) ;
 * `vitesse=0` laisse le monde à l'arrêt dès t = 0, pour des captures d'interface
 * reproductibles à l'octet. Prime sur la vitesse de la sauvegarde. Sans effet en capture (le
 * monde y est déjà figé) ; absente ou invalide, vitesse habituelle.
 *
 * Paramètre facultatif `mode=decor` (issue #278, ADR 0077) : le bac affiché au démarrage
 * est en mode décor (eau, faim et santé en pause, toute espèce admise, `population=`
 * compris), en capture comme hors capture quand l'URL décrit le monde ; toute autre valeur
 * ou absent, mode soins (séries existantes inchangées).
 *
 * Paramètre facultatif `fond=1` (issue #279, ADR 0079) : vue « fond d'écran », sans aucune
 * interface, caméra automatique lente, scène lue dans `aqfish-fond.json` à côté de la page,
 * sinon la sauvegarde locale, sinon la scène par défaut (`core/wallpaper/wallpaper.ts`) ;
 * toute autre valeur ou absent, application habituelle (séries existantes inchangées).
 * Paramètre facultatif `fps=` (issue #279) : images par seconde de la vue fond d'écran,
 * entier borné à [15, 60] ; absent ou mal formé, 30.
 *
 * Ce module est volontairement pur (aucune dépendance à Angular ni à Three.js).
 * Voir docs/ARCHITECTURE.md, section « Contrat de capture ».
 */

import { CAMERA_PRESETS, type CameraPreset } from '../camera-preset/camera-preset';
import { isFoodStyle, type FoodStyle } from '../food-style/food-style';
import { isRenderFilter, type RenderFilter } from '../render-filter/render-filter';
import { parseWallpaperFps } from '../wallpaper/wallpaper';
import { feederHours } from '../../sim/auto-feeder';
import { DEFAULT_FOOD_KIND, isFoodKind, type FoodKind } from '../../sim/food-kind';

// Points de vue : définis dans un module neutre (#97), réexportés pour les appelants du contrat.
export { CAMERA_PRESETS, type CameraPreset } from '../camera-preset/camera-preset';

export interface CaptureParams {
  /** true quand l'URL contient capture=1 : simulation figée, interface masquée. */
  readonly capture: boolean;
  /** Graine du générateur pseudo-aléatoire de la simulation. */
  readonly seed: number;
  /** Angle de caméra prédéfini. */
  readonly camera: CameraPreset;
  /** Vrai si `camera=` est présent et valide (sinon, la vue par défaut de l'environnement). */
  readonly cameraGiven: boolean;
  /**
   * Identifiant d'environnement demandé par `environnement=` (minuscules), `null` si absent
   * ou mal formé. Non vérifié ici : l'application ignore un environnement inconnu.
   */
  readonly environment: string | null;
  /** Temps de simulation (en secondes) à atteindre avant de figer l'image. */
  readonly time: number;
  /** Filtre de rendu forcé par `filtre=` ; `null` si absent ou invalide (choix par défaut). */
  readonly filter: RenderFilter | null;
  /** Heure figée par `heure=`, dans [0, 24) ; `null` si absente ou invalide. */
  readonly hour: number | null;
  /** Phase de la lune de `lune=`, dans [0, 1) ; `null` si absente ou invalide (#856). */
  readonly moonPhase: number | null;
  /** Dépôts de nourriture demandés par `nourrir=` (vide si absent). */
  readonly feedings: readonly CaptureFeeding[];
  /** Effectifs demandés par `population=`, dans l'ordre de l'URL (vide si absent). */
  readonly population: readonly CapturePopulation[];
  /** Rendu des granulés forcé par `granules=` ; `null` si absent ou invalide. */
  readonly foodStyle: FoodStyle | null;
  /** Vrai pour `pluie=1` : il pleut dès le départ (issue #106). */
  readonly rain: boolean;
  /** Vrai pour `piece=1` : pièce autour du bac affichée, en capture (issue #187). */
  readonly room: boolean;
  /** Niveau de l'eau d'exemple de `eau=` (issue #207), non vérifié ; `null` si absent. */
  readonly water: string | null;
  /**
   * Couverture des algues d'exemple de `algues=` (issue #476), dans ]0, 1] ; 0 si absente ou
   * invalide (aucune algue).
   */
  readonly algae: number;
  /** Niveau du voile d'exemple de `encrassement=` (issue #607), dans ]0, 1] ; 0 sinon. */
  readonly fouling: number;
  /** Forme du bassin de `forme=` (issue #190), non vérifiée ; `null` si absente. */
  readonly shape: string | null;
  /** Vrai pour `affames=1` : animaux affamés de longue date à t = 0 (issue #208). */
  readonly starved: boolean;
  /** Vrai pour `tapotement=1` : tapotement sur la vitre avant au temps de capture (#905). */
  readonly glassTap: boolean;
  /** Vrai pour `nouveaute=1` : dernier élément du décor posé 5 s avant la capture (#908). */
  readonly novelty: boolean;
  /** Vrai pour `nid=1` : eau chaude et animaux rassasiés à t = 0, pour un nid de bulles (#907). */
  readonly bubbleNest: boolean;
  /** Vrai pour `points-blancs=1` : poissons atteints des points blancs à t = 0 (issue #366). */
  readonly ich: boolean;
  /**
   * Kit de `test-eau=` (issue #564) : résultat d'un test de ce kit déjà prêt au chargement,
   * hors capture (pharmacie affichée) ; non vérifié ici, `null` si absent.
   */
  readonly waterTest: string | null;
  /** Vrai pour `pourriture=1` : nageoires effilochées à t = 0 (issue #485). */
  readonly finRot: boolean;
  /** Vrai pour `velours=1` : velours au maximum à t = 0 (issue #532). */
  readonly velvet: boolean;
  /** Vrai pour `mort=1` : mortalité activée et premier animal mort à t = 0 (issue #582). */
  readonly dead: boolean;
  /** Vrai pour `champignons=1` : champignons au maximum à t = 0 (issue #548). */
  readonly fungus: boolean;
  /**
   * Stade de l'hydropisie à t = 0 : `herisse` pour `hydropisie=1`, `gonfle` pour
   * `hydropisie=gonfle`, `null` sinon (issue #565).
   */
  readonly dropsy: 'gonfle' | 'herisse' | null;
  /** Vrai pour `alevins=1` : alevins de guppy à t = 0, en capture (issue #459). */
  readonly fry: boolean;
  /** Vrai pour `alevins=jeunes` : alevins et jeunes de tous âges à t = 0 (issue #876). */
  readonly juveniles: boolean;
  /** Vrai pour `oeufs=1` : œufs de corydoras à t = 0, en capture (issue #478). */
  readonly eggs: boolean;
  /** Force du courant de `courant=` (issue #460), non vérifiée ; `null` si absent. */
  readonly current: string | null;
  /**
   * Saison du bassin de `saison=` (`printemps`, `ete`, `automne`, `hiver`, issue #864), non
   * vérifiée ici : l'application ignore une saison inconnue ; `null` si absente.
   */
  readonly season: string | null;
  /** Feuilles de catappa neuves de `catappa=` à t = 0 (issue #239), 0 si absent ou invalide. */
  readonly catappa: number;
  /** Heures du distributeur de `distributeur=` (issue #583) ; `null` si absent ou invalide. */
  readonly feeder: readonly number[] | null;
  /** Élément du décor sélectionné par `edition=` (issue #167) ; `null` si absent ou invalide. */
  readonly editSelection: number | null;
  /** Élément de la pièce sélectionné par `edition-meuble=` (issue #188) ; `null` sinon. */
  readonly editRoomSelection: number | null;
  /** Bois flottés ajoutés au décor par `bois=` (issue #169), vide si absent. */
  readonly woods: readonly CaptureWood[];
  /**
   * Espèce de plante de `plante=` (issue #968), seule dans le décor, vérifiée par
   * l'application ; `null` si absent.
   */
  readonly plant: string | null;
  /** Dimensions du bac de `bac=` (issue #171), en mètres ; `null` si absent ou mal formé. */
  readonly tank: CaptureTank | null;
  /** Éléments lâchés dans la pièce par `meubles=` (issue #188), vide si absent. */
  readonly furniture: readonly CaptureFurniture[];
  /** Meubles supports et bacs posés de `bacs=` (issue #305), vide si absent. */
  readonly roomLayout: readonly CaptureLayoutEntry[];
  /**
   * Vitesse de départ de `vitesse=` (issue #232), hors capture ; `null` si absente ou mal
   * formée. Non vérifiée ici (module sans dépendance à la simulation) : l'application ignore
   * une vitesse qui n'est pas l'une de `SIM_SPEEDS`.
   */
  readonly speed: number | null;
  /** Vrai pour `mode=decor` : bac affiché en mode décor au démarrage (issue #278). */
  readonly decorMode: boolean;
  /** Vrai pour `fond=1` : vue fond d'écran, sans interface (issue #279). */
  readonly wallpaper: boolean;
  /** Images par seconde de `fps=` (issue #279), bornées à [15, 60] ; `null` si absent. */
  readonly fps: number | null;
  /** Pose libre de `libre=` (issue #343), avec `piece=1` ; `null` si absente ou mal formée. */
  readonly freeCamera: CaptureFreeCamera | null;
}

/**
 * Pose de la caméra libre du contrat de capture (#343) : position en mètres (repère du bac),
 * cap et inclinaison en degrés (cap 0 : vers le mur du fond, positif vers la gauche ;
 * inclinaison positive vers le haut). Bornes appliquées par la vue.
 */
export interface CaptureFreeCamera {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yawDeg: number;
  readonly pitchDeg: number;
}

/**
 * Élément de la pièce du contrat de capture : type (non vérifié ici), centre (m) et quart de
 * tour (0 à 3).
 */
export interface CaptureFurniture {
  readonly kind: string;
  readonly x: number;
  readonly z: number;
  readonly quarter: 0 | 1 | 2 | 3;
}

/**
 * Entrée de `bacs=` : un meuble support (`kind`), ou un bac de taille `size` posé sur le
 * meuble de rang `on` parmi ceux de `bacs=` (`null` : au sol). Types non vérifiés ici.
 */
export type CaptureLayoutEntry =
  { readonly kind: string } | { readonly size: string; readonly on: number | null };

/** Nombre maximal d'entrées lues dans `bacs=` (les suivantes sont ignorées). */
export const MAX_CAPTURE_LAYOUT = 8;

/** Nombre maximal d'éléments lus dans `meubles=` (les suivants sont ignorés). */
export const MAX_CAPTURE_FURNITURE = 8;

/** Bois flotté du contrat de capture : position (m), rotation (rad), échelle, graine. */
export interface CaptureWood {
  readonly x: number;
  readonly z: number;
  readonly rotation: number;
  readonly scale: number;
  readonly seed: number;
}

/** Dimensions du bac lues dans `bac=` (mètres, non bornées ici). */
export interface CaptureTank {
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

/** Nombre maximal de bois lus dans `bois=` (les suivants sont ignorés). */
export const MAX_CAPTURE_WOODS = 4;

/**
 * Effectif d'une espèce demandé par `population=`. L'espèce n'est pas vérifiée ici (module
 * sans dépendance à la simulation) : l'application ignore une espèce inconnue.
 */
export interface CapturePopulation {
  readonly species: string;
  readonly count: number;
}

/** Nombre maximal d'entrées lues dans `population=` (les suivantes sont ignorées). */
export const MAX_CAPTURE_POPULATION_ENTRIES = 10;

/** Dépôt de nourriture du contrat de capture : temps simulé (s) et position (m). */
export interface CaptureFeeding {
  readonly time: number;
  readonly x: number;
  readonly z: number;
  /** Type de nourriture de `nourriture=` (issue #892) ; absent : paillettes. */
  readonly kind?: FoodKind;
}

/** Nombre maximal de dépôts lus dans `nourrir=` (les suivants sont ignorés). */
export const MAX_CAPTURE_FEEDINGS = 20;

export const DEFAULT_CAPTURE_PARAMS: CaptureParams = {
  capture: false,
  seed: 42,
  camera: 'three-quarter',
  cameraGiven: false,
  environment: null,
  time: 0,
  filter: null,
  hour: null,
  moonPhase: null,
  feedings: [],
  population: [],
  foodStyle: null,
  rain: false,
  room: false,
  water: null,
  algae: 0,
  fouling: 0,
  shape: null,
  starved: false,
  glassTap: false,
  novelty: false,
  bubbleNest: false,
  ich: false,
  waterTest: null,
  finRot: false,
  velvet: false,
  dead: false,
  fungus: false,
  dropsy: null,
  fry: false,
  juveniles: false,
  eggs: false,
  current: null,
  season: null,
  catappa: 0,
  feeder: null,
  editSelection: null,
  editRoomSelection: null,
  woods: [],
  plant: null,
  furniture: [],
  roomLayout: [],
  tank: null,
  speed: null,
  decorMode: false,
  wallpaper: false,
  fps: null,
  freeCamera: null,
};

/** Temps de simulation maximal accepté (1 h), pour éviter un calcul démesuré. */
export const MAX_CAPTURE_TIME_SECONDS = 3600;

/**
 * Paramètres d'URL qui décrivent le monde : `seed`, `environnement` et `population`. Hors
 * capture, s'il y en a un, l'URL prime sur la sauvegarde automatique (issue #70) : le monde
 * demandé est créé neuf, sans relire le stockage.
 */
export const WORLD_PARAMS = ['seed', 'environnement', 'population'] as const;

/** Vrai si l'URL donne au moins un paramètre de `WORLD_PARAMS` (même invalide). */
export function hasWorldParams(search: string): boolean {
  const params = new URLSearchParams(search);
  return WORLD_PARAMS.some((name) => params.has(name));
}

/**
 * Lit les paramètres de capture depuis une chaîne de requête (`location.search`).
 * Toute valeur absente ou invalide est remplacée par la valeur par défaut.
 */
export function parseCaptureParams(search: string): CaptureParams {
  const params = new URLSearchParams(search);

  return {
    capture: params.get('capture') === '1',
    seed: parseSeed(params.get('seed')),
    camera: parseCamera(params.get('camera')),
    cameraGiven: CAMERA_PRESETS.some((preset) => preset === params.get('camera')),
    environment: parseEnvironment(params.get('environnement')),
    time: parseTime(params.get('time')),
    filter: parseFilter(params.get('filtre')),
    hour: parseHour(params.get('heure')),
    moonPhase: parseMoonPhase(params.get('lune')),
    feedings: parseFeedings(params.get('nourrir'), params.get('nourriture')),
    population: parsePopulation(params.get('population')),
    foodStyle: parseFoodStyle(params.get('granules')),
    rain: params.get('pluie') === '1',
    room: params.get('piece') === '1',
    water: params.get('eau'),
    algae: parseAlgae(params.get('algues')),
    fouling: parseAlgae(params.get('encrassement')),
    shape: params.get('forme'),
    starved: params.get('affames') === '1',
    glassTap: params.get('tapotement') === '1',
    novelty: params.get('nouveaute') === '1',
    bubbleNest: params.get('nid') === '1',
    ich: params.get('points-blancs') === '1',
    waterTest: params.get('test-eau'),
    finRot: params.get('pourriture') === '1',
    velvet: params.get('velours') === '1',
    dead: params.get('mort') === '1',
    fungus: params.get('champignons') === '1',
    dropsy:
      params.get('hydropisie') === '1'
        ? 'herisse'
        : params.get('hydropisie') === 'gonfle'
          ? 'gonfle'
          : null,
    fry: params.get('alevins') === '1',
    juveniles: params.get('alevins') === 'jeunes',
    eggs: params.get('oeufs') === '1',
    current: params.get('courant'),
    season: params.get('saison'),
    catappa: parseCatappa(params.get('catappa')),
    feeder: parseFeeder(params.get('distributeur')),
    editSelection: parseEditSelection(params.get('edition')),
    editRoomSelection: parseEditSelection(params.get('edition-meuble')),
    woods: parseWoods(params.get('bois')),
    plant: params.get('plante'),
    tank: parseTank(params.get('bac')),
    furniture: parseFurniture(params.get('meubles')),
    roomLayout: parseRoomLayout(params.get('bacs')),
    speed: parseSpeed(params.get('vitesse')),
    decorMode: params.get('mode') === 'decor',
    wallpaper: params.get('fond') === '1',
    fps: parseWallpaperFps(params.get('fps')),
    freeCamera: parseFreeCamera(params.get('libre')),
  };
}

/** Réel signé d'au plus trois chiffres avant et après la virgule (`-1.25`, `90`). */
const SIGNED_DECIMAL = /^-?\d{1,3}(\.\d{1,3})?$/;

/** `libre=x:y:z:cap:inclinaison` (#343) : cinq réels signés, sinon `null`. */
function parseFreeCamera(raw: string | null): CaptureFreeCamera | null {
  const parts = raw?.split(':') ?? [];
  if (parts.length !== 5 || !parts.every((p) => SIGNED_DECIMAL.test(p))) {
    return null;
  }
  const [x, y, z, yawDeg, pitchDeg] = parts.map(Number);
  return { x, y, z, yawDeg, pitchDeg };
}

/** Vitesse `vitesse=` : réel positif ou nul à un chiffre avant la virgule (`0`, `0.5`, `4`). */
const SPEED_PATTERN = /^\d(\.\d{1,3})?$/;

function parseSpeed(raw: string | null): number | null {
  return raw !== null && SPEED_PATTERN.test(raw) ? Number(raw) : null;
}

/** Graine décimale : entier de 1 à 10 chiffres (bornes vérifiées par l'application). */
const SEED_PATTERN = /^\d{1,10}$/;

/**
 * Bois `x:z:rotation:echelle:graine` séparés par des virgules : quatre réels décimaux puis
 * une graine entière. Entrée mal formée : ignorée.
 */
function parseWoods(raw: string | null): readonly CaptureWood[] {
  if (raw === null) {
    return [];
  }
  const woods: CaptureWood[] = [];
  for (const entry of raw.split(',')) {
    const parts = entry.split(':');
    if (
      parts.length !== 5 ||
      !parts.slice(0, 4).every((p) => DECIMAL_PATTERN.test(p)) ||
      !SEED_PATTERN.test(parts[4])
    ) {
      continue;
    }
    const [x, z, rotation, scale, seed] = parts.map(Number);
    woods.push({ x, z, rotation, scale, seed });
    if (woods.length === MAX_CAPTURE_WOODS) {
      break;
    }
  }
  return woods;
}

/** Type d'élément de `meubles=` : minuscules et tirets (vérifié par l'application). */
const FURNITURE_KIND_PATTERN = /^[a-z][a-z-]{0,31}$/;

/**
 * Éléments `type:x:z:quart` séparés par des virgules : un type, deux réels décimaux puis un
 * quart de tour de 0 à 3. Entrée mal formée : ignorée.
 */
function parseFurniture(raw: string | null): readonly CaptureFurniture[] {
  if (raw === null) {
    return [];
  }
  const furniture: CaptureFurniture[] = [];
  for (const entry of raw.split(',')) {
    const parts = entry.split(':');
    if (
      parts.length !== 4 ||
      !FURNITURE_KIND_PATTERN.test(parts[0]) ||
      !DECIMAL_PATTERN.test(parts[1]) ||
      !DECIMAL_PATTERN.test(parts[2]) ||
      !/^[0-3]$/.test(parts[3])
    ) {
      continue;
    }
    furniture.push({
      kind: parts[0],
      x: Number(parts[1]),
      z: Number(parts[2]),
      quarter: Number(parts[3]) as CaptureFurniture['quarter'],
    });
    if (furniture.length === MAX_CAPTURE_FURNITURE) {
      break;
    }
  }
  return furniture;
}

/** Entrée de `bacs=` : `type`, ou `taille@sol`, ou `taille@rang` (rang de 0 à 99). */
const LAYOUT_PATTERN = /^([a-z][a-z-]{0,31})(?:@(sol|\d{1,2}))?$/;

/** Entrées de `bacs=` séparées par des virgules ; entrée mal formée : ignorée. */
function parseRoomLayout(raw: string | null): readonly CaptureLayoutEntry[] {
  if (raw === null) {
    return [];
  }
  const entries: CaptureLayoutEntry[] = [];
  for (const entry of raw.split(',')) {
    const match = LAYOUT_PATTERN.exec(entry);
    if (match === null) {
      continue;
    }
    const [, name, on] = match;
    entries.push(
      on === undefined ? { kind: name } : { size: name, on: on === 'sol' ? null : Number(on) },
    );
    if (entries.length === MAX_CAPTURE_LAYOUT) {
      break;
    }
  }
  return entries;
}

/** Dimensions `longueur:hauteur:profondeur` : trois réels décimaux positifs, sinon `null`. */
function parseTank(raw: string | null): CaptureTank | null {
  const parts = raw?.split(':') ?? [];
  if (parts.length !== 3 || !parts.every((p) => /^\d+(\.\d+)?$/.test(p))) {
    return null;
  }
  const [width, height, depth] = parts.map(Number);
  return { width, height, depth };
}

/** Indice de `edition=` ou `edition-meuble=` : entier décimal de 0 à 999, sinon `null`. */
function parseEditSelection(raw: string | null): number | null {
  return raw !== null && /^\d{1,3}$/.test(raw) ? Number(raw) : null;
}

function parseSeed(raw: string | null): number {
  if (raw === null || !/^\d+$/.test(raw)) {
    return DEFAULT_CAPTURE_PARAMS.seed;
  }
  const value = Number(raw);
  // Graine sur 32 bits non signés, compatible avec les PRNG usuels (mulberry32, etc.).
  return Number.isSafeInteger(value) && value <= 0xffffffff ? value : DEFAULT_CAPTURE_PARAMS.seed;
}

function parseCamera(raw: string | null): CameraPreset {
  return CAMERA_PRESETS.find((preset) => preset === raw) ?? DEFAULT_CAPTURE_PARAMS.camera;
}

/** Identifiant d'environnement : lettres minuscules, 1 à 20. */
const ENVIRONMENT_PATTERN = /^[a-z]{1,20}$/;

function parseEnvironment(raw: string | null): string | null {
  return raw !== null && ENVIRONMENT_PATTERN.test(raw) ? raw : null;
}

function parseTime(raw: string | null): number {
  if (raw === null || raw.trim() === '') {
    return DEFAULT_CAPTURE_PARAMS.time;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    return DEFAULT_CAPTURE_PARAMS.time;
  }
  return Math.min(value, MAX_CAPTURE_TIME_SECONDS);
}

function parseFilter(raw: string | null): RenderFilter | null {
  return isRenderFilter(raw) ? raw : null;
}

function parseFoodStyle(raw: string | null): FoodStyle | null {
  return isFoodStyle(raw) ? raw : null;
}

/**
 * Réel décimal positif court (heure `heure=`, phase `lune=`) : un ou deux chiffres, point
 * décimal facultatif (ni signe, ni exposant, ni espace) ; les bornes sont vérifiées après.
 */
const SHORT_UNSIGNED_DECIMAL_PATTERN = /^\d{1,2}(\.\d+)?$/;

function parseHour(raw: string | null): number | null {
  if (raw === null || !SHORT_UNSIGNED_DECIMAL_PATTERN.test(raw)) {
    return null;
  }
  const value = Number(raw);
  return value < 24 ? value : null;
}

/** Phase de `lune=` : réel décimal dans [0, 1), sinon `null`. */
function parseMoonPhase(raw: string | null): number | null {
  if (raw === null || !SHORT_UNSIGNED_DECIMAL_PATTERN.test(raw)) {
    return null;
  }
  const value = Number(raw);
  return value < 1 ? value : null;
}

/** Réel décimal signé, sans exposant ni espace. */
const DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;

/**
 * Dépôts `t` ou `t:x:z` séparés par des virgules. Temps : réel positif ou nul, au plus
 * `MAX_CAPTURE_TIME_SECONDS` ; position : réels (un point hors du bac est ignoré par la
 * simulation). Entrée invalide : ignorée.
 */
function parseFeedings(raw: string | null, kindRaw: string | null): readonly CaptureFeeding[] {
  if (raw === null) {
    return [];
  }
  // Type de nourriture de `nourriture=` (issue #892) : absent ou invalide, paillettes.
  const kind = isFoodKind(kindRaw) ? kindRaw : DEFAULT_FOOD_KIND;
  const feedings: CaptureFeeding[] = [];
  for (const entry of raw.split(',')) {
    const parts = entry.split(':');
    if (
      (parts.length !== 1 && parts.length !== 3) ||
      !parts.every((p) => DECIMAL_PATTERN.test(p))
    ) {
      continue;
    }
    const [time, x, z] = [...parts.map(Number), 0, 0];
    if (time < 0 || time > MAX_CAPTURE_TIME_SECONDS) {
      continue;
    }
    feedings.push(kind === DEFAULT_FOOD_KIND ? { time, x, z } : { time, x, z, kind });
    if (feedings.length === MAX_CAPTURE_FEEDINGS) {
      break;
    }
  }
  return feedings;
}

/**
 * Entrée `espece:n` : identifiant en minuscules, effectif entier de 1 à 6 chiffres ; un
 * effectif trop grand est borné par l'application (`applySpeciesCountsInPlace`), pas ignoré (#95).
 */
const POPULATION_PATTERN = /^([a-z]+):(\d{1,6})$/;

/** Effectifs `espece:n` séparés par des virgules ; entrée mal formée : ignorée. */
function parsePopulation(raw: string | null): readonly CapturePopulation[] {
  if (raw === null) {
    return [];
  }
  const entries: CapturePopulation[] = [];
  for (const entry of raw.split(',')) {
    const match = POPULATION_PATTERN.exec(entry);
    if (match === null) {
      continue;
    }
    entries.push({ species: match[1], count: Number(match[2]) });
    if (entries.length === MAX_CAPTURE_POPULATION_ENTRIES) {
      break;
    }
  }
  return entries;
}

/** Nombre de feuilles de `catappa=` (issue #239) : un chiffre de 1 à 5, sinon 0. */
function parseCatappa(raw: string | null): number {
  return raw !== null && /^[1-5]$/.test(raw) ? Number(raw) : 0;
}

/** Heures de `distributeur=` (issue #583) : 1 à 4 heures entières de 0 à 23, sinon `null`. */
function parseFeeder(raw: string | null): readonly number[] | null {
  if (raw === null || !/^\d{1,2}(,\d{1,2}){0,3}$/.test(raw)) {
    return null;
  }
  return feederHours(raw.split(',').map(Number));
}

/** Couverture de `algues=` (ou niveau d'`encrassement=`) : réel dans ]0, 1], sinon 0. */
function parseAlgae(value: string | null): number {
  if (value === null || value.trim() === '') {
    return 0;
  }
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= 1 ? n : 0;
}
