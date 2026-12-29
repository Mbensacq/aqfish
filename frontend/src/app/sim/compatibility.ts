import { aboveKeptBand } from './band-keeper';
import { SPECIES, type SpeciesId } from './species';
import type { Fish, SwimBounds } from './swimmer';
import { clampIntoBounds as clampInto } from './pond-shape';

/**
 * Compatibilité des espèces (issue #209, ADR 0055) : tempérament de chaque espèce, verdict
 * par couple, et mélanges déconseillés d'une population.
 *
 * Pur, déterministe, sans hasard. Tempéraments et règles : **approximations de jeu**,
 * inspirées des conseils usuels de maintenance (non sourcés ici), pas des mesures.
 */

/** Tempérament d'une espèce envers les autres espèces. */
export type Temperament = 'paisible' | 'territorial' | 'predateur';

/**
 * Tempérament de chaque espèce ; le type impose une entrée pour toute nouvelle espèce.
 *
 * - `predateur` : mange ou blesse les espèces plus petites qu'elle (koï, axolotl).
 * - `territorial` : défend un territoire contre les autres espèces territoriales
 *   (poisson-clown autour de son anémone, gourami nain).
 * - `paisible` : aucun conflit de son fait.
 */
export const TEMPERAMENTS: Readonly<Record<SpeciesId, Temperament>> = {
  neon: 'paisible',
  guppy: 'paisible',
  corydora: 'paisible',
  koi: 'predateur',
  axolotl: 'predateur',
  grenouille: 'paisible',
  triton: 'paisible',
  clown: 'territorial',
  chirurgien: 'paisible',
  rasbora: 'paisible',
  tetra: 'paisible',
  kuhli: 'paisible',
  // Seriously Fish (Trichogaster lalius) : « timide et territorial », surtout envers les
  // autres poissons à labyrinthe ; règle de jeu inchangée (ADR 0070).
  gourami: 'territorial',
  platy: 'paisible',
  danio: 'paisible',
  // Seriously Fish (Ancistrus sp. « 3 ») : « relativement paisible », territorial seulement
  // envers ses congénères et les poissons de même forme, d'où `paisible` ici (ADR 0090).
  ancistrus: 'paisible',
  otocinclus: 'paisible',
  braise: 'paisible',
  molly: 'paisible',
  // Seriously Fish (Trichogaster chuna) : les dominants chassent leurs rivaux au nourrissage ou
  // autour d'un coin favori, « éviter les espèces territoriales ou agressives » : `territorial`,
  // donc déconseillé avec le gourami nain (ADR 0095).
  miel: 'territorial',
  chromis: 'paisible',
  gobie: 'paisible',
  // Gramma royal : « délimite des territoires dans les roches et les anfractuosités »
  // (Wikipédia, secondaire) : `territorial`, donc déconseillé avec le poisson-clown par la règle
  // de jeu (ADR 0055) ; en réalité le mélange est courant en grand bac (ADR 0097).
  gramma: 'territorial',
  // Récif, lot 3 (#422, ADR 0103). Crevette nettoyeuse : agressive envers ses congénères
  // seulement (Reeflex), plafonnée à deux par bac : `paisible` pour les autres espèces.
  crevette: 'paisible',
  // Blennie bicolore : défend son trou dans la roche (usage amateur, **non sourcé**) :
  // `territorial`, approximation de jeu, donc déconseillée avec le gramma et le clown.
  blennie: 'territorial',
  // Eau douce, lot 4 (#425, ADR 0104). Xipho : « poisson communautaire, sans très petites
  // espèces » ; les mâles se disputent entre eux seulement (FishKeeper) : `paisible`.
  xipho: 'paisible',
  // Crevette cerise et néritine zèbre : invertébrés paisibles (FishKeeper).
  cerise: 'paisible',
  neritine: 'paisible',
  // Poisson rouge (#654) : « sociable » (FishKeeper), sans conflit de son fait.
  rouge: 'paisible',
  // White cloud (#1084) : « très paisible » (Seriously Fish).
  nuage: 'paisible',
};

/**
 * Eau de chaque espèce pour la règle de température (#654) : `froide` (sans chauffage, eau du
 * bassin et du bac d'eau froide, 17–18 °C), `temperee` (paludarium, 20 °C) ou `tropicale` (bac
 * tropical et récif, 24–26 °C). Classement selon l'environnement du jeu où vit l'espèce et ses
 * plages préférées (`docs/ESPECES.md`, matrice de compatibilité : « intersection non vide des
 * plages ») : **approximation de jeu**. Le type impose une entrée pour toute nouvelle espèce.
 */
export type WaterClass = 'froide' | 'temperee' | 'tropicale';

export const WATER_CLASSES: Readonly<Record<SpeciesId, WaterClass>> = {
  neon: 'tropicale',
  guppy: 'tropicale',
  corydora: 'tropicale',
  koi: 'froide',
  axolotl: 'froide',
  grenouille: 'temperee',
  triton: 'temperee',
  clown: 'tropicale',
  chirurgien: 'tropicale',
  rasbora: 'tropicale',
  tetra: 'tropicale',
  kuhli: 'tropicale',
  gourami: 'tropicale',
  platy: 'tropicale',
  danio: 'tropicale',
  ancistrus: 'tropicale',
  otocinclus: 'tropicale',
  braise: 'tropicale',
  molly: 'tropicale',
  miel: 'tropicale',
  chromis: 'tropicale',
  gobie: 'tropicale',
  gramma: 'tropicale',
  crevette: 'tropicale',
  blennie: 'tropicale',
  xipho: 'tropicale',
  cerise: 'tropicale',
  neritine: 'tropicale',
  rouge: 'froide',
  // White cloud (#1084) : 14–22 °C, pas de chaleur permanente (Seriously Fish).
  nuage: 'froide',
};

/** Vrai si les eaux des deux espèces n'ont aucune plage commune (froide et tropicale). */
function thermalMismatch(a: SpeciesId, b: SpeciesId): boolean {
  const ca = WATER_CLASSES[a];
  const cb = WATER_CLASSES[b];
  return (ca === 'froide' && cb === 'tropicale') || (ca === 'tropicale' && cb === 'froide');
}

/**
 * Proies hors de la règle des prédateurs (#425, ADR 0104) : pour chaque espèce, les espèces
 * **non prédatrices** qui la mangent quand même. Crevette cerise : « les compagnons plus grands
 * la prennent pour un en-cas » (FishKeeper) ; y figurent les deux plus grands nageurs du bac :
 * - le xipho, mangeur de crustacés (FishBase) ;
 * - le molly (#429), omnivore qui fouille le zoobenthos (Seriously Fish) ; aucune source lue ne
 *   le cite face à la crevette : **approximation de jeu** par la règle « plus grands ».
 * Les gouramis en sont exclus (#429) : Seriously Fish conseille la crevette cerise avec le
 * gourami nain ; le gourami miel, petit et timide, n'est cité nulle part (approximation de jeu).
 * La liste n'est pas exhaustive (ADR 0104).
 */
export const EXTRA_PREDATORS: Readonly<Partial<Record<SpeciesId, readonly SpeciesId[]>>> = {
  cerise: ['xipho', 'molly'],
  // Axolotl (#654) : « ne se mélange pas aux poissons » (docs/ESPECES.md, FishKeeper) ; le
  // poisson rouge, plus grand que l'axolotl du jeu, en mordille les branchies : **approximation
  // de jeu**, motif courant des conseils de maintenance, non sourcé ici.
  axolotl: ['rouge'],
  // White cloud (#1084) : « pas un compagnon convenable pour le poisson rouge » (Seriously
  // Fish) ; il « devient un en-cas » du poisson rouge adulte (FishKeeper).
  nuage: ['rouge'],
};

/**
 * Proies épargnées (#654) : pour chaque espèce, les prédateurs plus grands qui ne la chassent
 * pas. Koï et poisson rouge partagent couramment les bassins (FishKeeper range le poisson rouge
 * parmi les poissons de bassin) : **approximation de jeu**, la koï adulte ne chasse que les
 * alevins.
 */
export const SPARED_PREY: Readonly<Partial<Record<SpeciesId, readonly SpeciesId[]>>> = {
  rouge: ['koi'],
};

/** Vrai si le prédateur `predator`, plus grand que `prey`, la mange (règle de taille). */
function eatsBySize(predator: SpeciesId, prey: SpeciesId): boolean {
  return (
    TEMPERAMENTS[predator] === 'predateur' &&
    SPECIES[prey].bodyLength < SPECIES[predator].bodyLength &&
    !(SPARED_PREY[prey]?.includes(predator) ?? false)
  );
}

/**
 * Espèce qui mange l'autre dans un couple au verdict `'predateur'` (règle de taille ou
 * `EXTRA_PREDATORS`), ou `null` si aucune des deux ne mange l'autre.
 */
export function eaterOf(a: SpeciesId, b: SpeciesId): SpeciesId | null {
  if (eatsBySize(a, b) || eatsAsExtra(a, b)) {
    return a;
  }
  if (eatsBySize(b, a) || eatsAsExtra(b, a)) {
    return b;
  }
  return null;
}

/** Vrai si `predator` mange `prey` d'après `EXTRA_PREDATORS`. */
function eatsAsExtra(predator: SpeciesId, prey: SpeciesId): boolean {
  return EXTRA_PREDATORS[prey]?.includes(predator) ?? false;
}

/** Verdict pour un couple d'espèces. */
export type Compatibility = 'compatible' | 'predateur' | 'territorial' | 'temperature';

/** Vrai si `id` est une espèce connue (clé propre de `SPECIES`, pas du prototype). */
function known(id: string): id is SpeciesId {
  return Object.hasOwn(SPECIES, id);
}

/**
 * Compatibilité de deux espèces, symétrique (`compatibility(a, b) === compatibility(b, a)`) :
 *
 * - même espèce, ou espèce inconnue (aucune information) : `'compatible'` ;
 * - un prédateur et une espèce **strictement** plus petite (`bodyLength`), sauf proie épargnée
 *   (`SPARED_PREY`) : `'predateur'` ;
 * - une proie et une espèce qui la mange d'après `EXTRA_PREDATORS` : `'predateur'` ;
 * - une espèce d'eau froide et une espèce tropicale (`WATER_CLASSES`, #654) : `'temperature'` ;
 * - deux espèces territoriales différentes : `'territorial'` ;
 * - sinon `'compatible'`.
 *
 * Deux prédateurs de tailles différentes : `'predateur'` (le grand mange le petit).
 */
export function compatibility(a: string, b: string): Compatibility {
  if (a === b || !known(a) || !known(b)) {
    return 'compatible';
  }
  if (eaterOf(a, b) !== null) {
    return 'predateur';
  }
  if (TEMPERAMENTS[a] === 'territorial' && TEMPERAMENTS[b] === 'territorial') {
    return 'territorial';
  }
  if (thermalMismatch(a, b)) {
    return 'temperature';
  }
  return 'compatible';
}

/** Vrai si les deux espèces sont déconseillées ensemble (`compatibility` ≠ `'compatible'`). */
export function incompatible(a: string, b: string): boolean {
  return compatibility(a, b) !== 'compatible';
}

/** Mélange déconseillé d'une population : deux espèces présentes et leur verdict. */
export interface MixWarning {
  readonly first: SpeciesId;
  readonly second: SpeciesId;
  readonly reason: Exclude<Compatibility, 'compatible'>;
}

/**
 * Mélanges déconseillés d'une population : chaque couple d'espèces d'effectif strictement
 * positif (et fini) dont le verdict n'est pas `'compatible'`, dans l'ordre de `order` (couple
 * `(i, j)`, `i < j`). Espèces inconnues et doublons de `order` ignorés.
 */
export function mixWarnings(
  order: readonly string[],
  counts: Readonly<Partial<Record<string, number>>>,
): MixWarning[] {
  const present: SpeciesId[] = [];
  for (const id of order) {
    const count = Object.hasOwn(counts, id) ? counts[id] : undefined;
    if (
      known(id) &&
      !present.includes(id) &&
      count !== undefined &&
      count > 0 &&
      count < Infinity
    ) {
      present.push(id);
    }
  }
  const warnings: MixWarning[] = [];
  for (let i = 0; i < present.length; i++) {
    for (let j = i + 1; j < present.length; j++) {
      const reason = compatibility(present[i], present[j]);
      if (reason !== 'compatible') {
        warnings.push({ first: present[i], second: present[j], reason });
      }
    }
  }
  return warnings;
}

/**
 * Distance minimale, en mètres, entre les centres de deux poissons nageurs d'espèces
 * incompatibles (`enforceRivalDistance`, `sim/flocking.ts`) : approximation de jeu, environ
 * une longueur de koï.
 */
export const RIVAL_MIN_DISTANCE = 0.15;
/** Portée de l'évitement anticipé entre espèces incompatibles (pilotage), en mètres. */
export const RIVAL_AVOID_RADIUS = 0.3;
/** Poids de l'évitement anticipé, ajouté au pilotage de banc. */
export const RIVAL_AVOID_WEIGHT = 2;

/** Espèces déconseillées avec chaque espèce, calculées une fois (`compatibility`). */
const RIVALS: Readonly<Record<SpeciesId, ReadonlySet<SpeciesId>>> = Object.fromEntries(
  (Object.keys(SPECIES) as SpeciesId[]).map((a) => [
    a,
    new Set((Object.keys(SPECIES) as SpeciesId[]).filter((b) => incompatible(a, b))),
  ]),
) as unknown as Record<SpeciesId, ReadonlySet<SpeciesId>>;

/** Vrai pour un poisson nageur (ni marcheur du fond, ni amphibie) : seuls eux s'évitent. */
export function isSwimmer(fish: Fish): boolean {
  const def = SPECIES[fish.species];
  return def.walker === undefined && def.amphibian === undefined;
}

function rivals(a: Fish, b: Fish): boolean {
  return a.id !== b.id && RIVALS[a.species].has(b.species) && isSwimmer(a) && isSwimmer(b);
}

/**
 * Vrai si au moins deux poissons nageurs de la liste sont d'espèces incompatibles. Sans
 * allocation ; O(n²) au pire, O(n) quand tous sont de la même espèce.
 */
export function hasRivals(fishes: readonly Fish[]): boolean {
  for (let i = 0; i < fishes.length; i++) {
    const a = fishes[i];
    if (RIVALS[a.species].size === 0 || !isSwimmer(a)) {
      continue;
    }
    for (let j = i + 1; j < fishes.length; j++) {
      if (rivals(a, fishes[j])) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Évitement anticipé (issue #209) : ajoute au pilotage `out` (même disposition que
 * `computeSchoolSteering`, `3 · i` à `3 · i + 2`) de chaque poisson nageur, pour chaque
 * poisson nageur d'espèce incompatible à moins de `RIVAL_AVOID_RADIUS`, un vecteur qui s'en
 * éloigne, pondéré par `RIVAL_AVOID_WEIGHT · (radius / d − 1)` (comme la séparation du banc).
 * Deux centres confondus : selon X, le plus petit identifiant vers −X. Aucun couple
 * incompatible : `out` n'est pas touché. Lit les positions courantes ; sans allocation.
 */
export function addRivalSteering(fishes: readonly Fish[], out: Float64Array): void {
  const radius = RIVAL_AVOID_RADIUS;
  const r2 = radius * radius;
  for (let i = 0; i < fishes.length; i++) {
    const self = fishes[i];
    if (RIVALS[self.species].size === 0) {
      continue;
    }
    for (const other of fishes) {
      if (!rivals(self, other)) {
        continue;
      }
      const dx = self.x - other.x;
      const dy = self.y - other.y;
      const dz = self.z - other.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (!(d2 < r2)) {
        continue;
      }
      if (d2 === 0) {
        out[3 * i] += (self.id < other.id ? -1 : 1) * RIVAL_AVOID_WEIGHT;
        continue;
      }
      const d = Math.sqrt(d2);
      const k = (RIVAL_AVOID_WEIGHT * (radius / d - 1)) / d;
      out[3 * i] += dx * k;
      out[3 * i + 1] += dy * k;
      out[3 * i + 2] += dz * k;
    }
  }
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/**
 * Distance minimale entre poissons nageurs d'espèces incompatibles (issue #209) : chaque
 * paire à moins de `minDistance` est écartée symétriquement le long de l'axe des centres
 * (centres confondus : selon X, le plus petit identifiant vers −X), puis chaque poisson est
 * ramené dans ses bornes `hard`. `passes` passes au plus, arrêtées dès qu'aucune paire n'a
 * bougé : un poisson écarté d'un rival peut en approcher un autre. Un poisson qui tient son
 * étage (`aboveKeptBand`, #424) et le dépasse n'est pas hissé plus haut par un rival plus bas :
 * celui-ci s'écarte seul, de toute la distance (sauf à la dernière passe : s'il est bloqué, les deux s'écartent).
 * Paires `(i, j)`, `i < j`, dans l'ordre du tableau : déterministe, sans allocation. Modifie les
 * positions en place.
 */
export function enforceRivalDistance(
  fishes: readonly Mutable<Fish>[],
  boundsOf: (fish: Fish) => SwimBounds,
  minDistance: number = RIVAL_MIN_DISTANCE,
  passes = 4,
): void {
  for (let pass = 0; pass < passes; pass++) {
    let moved = false;
    for (let i = 0; i < fishes.length; i++) {
      const a = fishes[i];
      if (RIVALS[a.species].size === 0) {
        continue;
      }
      for (let j = i + 1; j < fishes.length; j++) {
        const b = fishes[j];
        if (rivals(a, b) && spreadPairInPlace(a, b, boundsOf, minDistance, pass < passes - 1)) {
          moved = true;
        }
      }
    }
    if (!moved) {
      return;
    }
  }
}

/**
 * Écarte une paire de rivaux à moins de `minDistance` ; faux si elle est déjà assez loin.
 * `holding` : celui qui tient son étage ne bouge pas (#424), sauf à la dernière passe.
 */
function spreadPairInPlace(
  a: Mutable<Fish>,
  b: Mutable<Fish>,
  boundsOf: (fish: Fish) => SwimBounds,
  minDistance: number,
  holding: boolean,
): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const d2 = dx * dx + dy * dy + dz * dz;
  if (!(d2 < minDistance * minDistance)) {
    return false;
  }
  let ux = 1;
  let uy = 0;
  let uz = 0;
  const d = Math.sqrt(d2);
  if (d > 0) {
    ux = dx / d;
    uy = dy / d;
    uz = dz / d;
  } else if (a.id > b.id) {
    ux = -1;
  }
  // Légèrement au-delà de la moitié : la paire sort franchement de la distance minimale
  // malgré les arrondis.
  const half = (minDistance - d) / 2 + 1e-6;
  // Tenue d'étage (#424) : le rival du dessous s'écarte seul ; bloqué (au sol), les deux
  // s'écartent à la dernière passe.
  const upper = uy < 0 ? a : b;
  const held = holding && uy !== 0 && aboveKeptBand(upper, boundsOf(upper));
  const shareA = held ? heldShare(a === upper, half) : half;
  const shareB = held ? heldShare(b === upper, half) : half;
  a.x -= ux * shareA;
  a.y -= uy * shareA;
  a.z -= uz * shareA;
  b.x += ux * shareB;
  b.y += uy * shareB;
  b.z += uz * shareB;
  clampInto(a, boundsOf(a));
  clampInto(b, boundsOf(b));
  return true;
}

/** Écart d'un poisson d'une paire dont l'un tient son étage : rien pour lui, tout pour l'autre. */
function heldShare(keepsPlace: boolean, half: number): number {
  return keepsPlace ? 0 : 2 * half;
}
