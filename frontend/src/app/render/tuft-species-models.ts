import { createPrng, type Prng } from '../core/random/prng';
import type { DecorItem } from '../sim/decor';
import { plantModel, type PlantForm, type PlantModel } from '../sim/plant';
import { plantSpeciesOf, type PlantSpeciesId } from '../sim/plant-species';
import { PALETTE } from './palette';
import { DEFAULT_PLANT_COLORS, type PlantColors } from './plant-model';
import { paintLeaf, paintRhizome, PlantVoxelGrid } from './plant-voxel-brush';

/**
 * Modèles voxel propres aux plantes à touffe (issue #968, ADR 0205) : chaque espèce `tuft` du
 * catalogue (`sim/plant-species-data.ts`) a sa silhouette, tirée de sa graine, au lieu de la
 * touffe générique de `sim/plant.ts`. Rendu seulement : la simulation garde le modèle
 * générique (collision au collet, ponte, base), les empreintes ne changent donc pas.
 *
 * - anubias nain : rhizome couché, feuilles larges et coriaces, presque à plat (rigides) ;
 * - fougère de Java : rhizome couché, longues frondes étroites qui s'arquent (souples) ;
 * - mousse de Java : coussin bas et dense, quelques brins libres ;
 * - cryptocoryne de Wendt : rosette de feuilles lancéolées ondulées, étalées ;
 * - plante-épée de l'Amazone : longs pétioles dressés, grandes feuilles en cuillère ;
 * - sagittaire naine : touffes de feuilles étroites et droites, reliées par stolons.
 */

/** Espèces à touffe qui ont un modèle propre. */
export const TUFT_SPECIES_IDS = [
  'anubias-nana',
  'fougere-java',
  'mousse-java',
  'cryptocoryne-wendtii',
  'echinodorus-bleheri',
  'sagittaire',
] as const satisfies readonly PlantSpeciesId[];
export type TuftSpeciesId = (typeof TUFT_SPECIES_IDS)[number];

/** Fiche de rendu d'une espèce : encombrement maximal, souplesse et couleurs. */
export interface TuftSpeciesSheet {
  /** Hauteur maximale à l'échelle 1, en voxels. */
  readonly maxHeight: number;
  /** Rayon horizontal maximal autour du collet à l'échelle 1, en voxels. */
  readonly maxRadius: number;
  /** Facteur de l'ondulation : < 1 feuille rigide, > 1 fronde souple. */
  readonly swayFactor: number;
  readonly colors: PlantColors;
}

const P = PALETTE;

const RHIZOME = {
  base: P.vegetationOmbre,
  stemSide: P.vegetationOmbre,
  stemTop: P.vegetationSombre,
};

/** Fiches des espèces à touffe. */
export const TUFT_SPECIES_SHEETS: Readonly<Record<TuftSpeciesId, TuftSpeciesSheet>> = {
  'anubias-nana': {
    maxHeight: 12,
    maxRadius: 12,
    swayFactor: 0.3,
    colors: {
      ...RHIZOME,
      leaf: P.vegetationSombre,
      leafSpot: P.vegetation,
      leafTop: P.vegetation,
      leafTip: P.vegetationClaire,
      stemTip: P.vegetationSombre,
    },
  },
  'fougere-java': {
    maxHeight: 20,
    maxRadius: 14,
    swayFactor: 1.3,
    colors: {
      ...RHIZOME,
      leaf: P.vegetation,
      leafSpot: P.vegetationSombre,
      leafTop: P.vegetationClaire,
      leafTip: P.vegetationClaire,
      stemTip: P.vegetationSombre,
    },
  },
  'mousse-java': {
    maxHeight: 8,
    maxRadius: 9,
    swayFactor: 0.25,
    colors: {
      ...RHIZOME,
      leaf: P.vegetationSombre,
      leafSpot: P.vegetation,
      leafTop: P.vegetation,
      leafTip: P.vegetationClaire,
      stemTip: P.vegetationSombre,
    },
  },
  'cryptocoryne-wendtii': {
    maxHeight: 12,
    maxRadius: 12,
    swayFactor: 0.6,
    colors: {
      ...DEFAULT_PLANT_COLORS,
      leaf: P.vegetation,
      leafSpot: P.vegetationSombre,
      leafTop: P.vegetationClaire,
      leafTip: P.vegetationClaire,
    },
  },
  'echinodorus-bleheri': {
    maxHeight: 30,
    maxRadius: 16,
    swayFactor: 0.8,
    colors: { ...DEFAULT_PLANT_COLORS, leafTop: P.vegetationLumineuse },
  },
  sagittaire: {
    maxHeight: 14,
    maxRadius: 12,
    swayFactor: 1,
    colors: {
      ...DEFAULT_PLANT_COLORS,
      leafSpot: P.vegetationClaire,
      leafTop: P.vegetationLumineuse,
    },
  },
};

/** Vrai si l'espèce `id` a un modèle à touffe propre. */
export function isTuftSpeciesId(id: string): id is TuftSpeciesId {
  return (TUFT_SPECIES_IDS as readonly string[]).includes(id);
}

const between = (rng: Prng, min: number, max: number): number => min + rng.next() * (max - min);
const count = (rng: Prng, min: number, max: number): number =>
  min + Math.floor(rng.next() * (max - min + 1));

/** Rosette : `leaves` feuilles réparties autour du collet, tracées par `leaf`. */
function rosette(rng: Prng, leaves: number, leaf: (strand: number, azimuth: number) => void): void {
  for (let n = 0; n < leaves; n++) {
    leaf(n, (2 * Math.PI * n) / leaves + between(rng, -0.25, 0.25));
  }
}

function anubias(grid: PlantVoxelGrid, rng: Prng): number {
  paintRhizome(grid, 3);
  const leaves = count(rng, 5, 7);
  for (let n = 0; n < leaves; n++) {
    const side = n % 2 === 0 ? 1 : -1;
    paintLeaf(grid, {
      x: -3 + (6 * n) / (leaves - 1),
      y: 1,
      z: 0,
      azimuth: side * (Math.PI / 2) + between(rng, -0.7, 0.7),
      petiole: between(rng, 1.5, 2.5),
      blade: between(rng, 4.5, 6),
      halfWidth: between(rng, 1.4, 1.9),
      pitch: between(rng, 0.7, 1),
      bend: -0.06,
      strand: n,
      // Limbe ovale, arrondi au bout.
      profile: (u) => Math.sqrt(Math.max(0, Math.sin(Math.PI * (0.15 + 0.8 * u)))),
    });
  }
  return leaves;
}

function fern(grid: PlantVoxelGrid, rng: Prng): number {
  paintRhizome(grid, 2);
  const fronds = count(rng, 6, 8);
  for (let n = 0; n < fronds; n++) {
    paintLeaf(grid, {
      x: -2 + (4 * n) / (fronds - 1),
      y: 1,
      z: 0,
      azimuth: (2 * Math.PI * n) / fronds + between(rng, -0.3, 0.3),
      petiole: 1,
      blade: between(rng, 11, 15),
      halfWidth: between(rng, 0.6, 1),
      pitch: between(rng, 1.25, 1.4),
      bend: -0.075,
      strand: n,
      profile: (u) => Math.sin(Math.PI * Math.min(1, 0.2 + u)),
    });
  }
  return fronds;
}

function moss(grid: PlantVoxelGrid, rng: Prng): number {
  const radius = between(rng, 5, 6.5);
  const top = between(rng, 3.5, 4.5);
  const sectors = 6;
  const r = Math.ceil(radius);
  for (let i = -r; i <= r; i++) {
    for (let k = -r; k <= r; k++) {
      const d = Math.hypot(i, k) / radius;
      if (d > 1) {
        continue;
      }
      const strand = Math.floor(((Math.atan2(k, i) + Math.PI) / (2 * Math.PI)) * sectors) % sectors;
      const h = Math.round(top * Math.sqrt(1 - d * d) + between(rng, -0.8, 0.8));
      for (let j = 0; j <= h; j++) {
        grid.add(i, j, k, { part: 'leaf', strand, tip: j === h && rng.next() < 0.25 });
      }
    }
  }
  // Brins libres qui dépassent du coussin.
  const loose = count(rng, 4, 6);
  for (let n = 0; n < loose; n++) {
    paintLeaf(grid, {
      x: 0,
      y: top * 0.6,
      z: 0,
      azimuth: between(rng, 0, 2 * Math.PI),
      petiole: radius * 0.7,
      blade: between(rng, 2, 3),
      halfWidth: 0,
      pitch: between(rng, 0.2, 0.6),
      bend: 0,
      strand: n % sectors,
    });
  }
  return sectors;
}

function crypt(grid: PlantVoxelGrid, rng: Prng): number {
  const leaves = count(rng, 8, 11);
  rosette(rng, leaves, (strand, azimuth) => {
    // Bord ondulé : la largeur bat le long du limbe.
    const wave = between(rng, 0, Math.PI);
    paintLeaf(grid, {
      x: 0,
      y: 0,
      z: 0,
      azimuth,
      petiole: between(rng, 1.5, 2.5),
      blade: between(rng, 6, 8),
      halfWidth: between(rng, 0.9, 1.2),
      pitch: between(rng, 1, 1.25),
      bend: -0.08,
      strand,
      profile: (u) => Math.sin(Math.PI * u) * (0.8 + 0.25 * Math.sin(9 * u + wave)),
    });
  });
  return leaves;
}

function sword(grid: PlantVoxelGrid, rng: Prng): number {
  const leaves = count(rng, 9, 12);
  rosette(rng, leaves, (strand, azimuth) => {
    paintLeaf(grid, {
      x: 0,
      y: 0,
      z: 0,
      azimuth,
      petiole: between(rng, 5, 8),
      blade: between(rng, 9, 12),
      halfWidth: between(rng, 1.5, 2),
      pitch: between(rng, 1.3, 1.45),
      bend: -0.04,
      strand,
      // Feuille en cuillère : large au premier tiers, pointue au bout.
      profile: (u) => Math.sin(Math.PI * Math.pow(u, 0.7)),
    });
  });
  return leaves;
}

function sagittaria(grid: PlantVoxelGrid, rng: Prng): number {
  const clumps = count(rng, 2, 3);
  let strand = 0;
  for (let c = 0; c < clumps; c++) {
    const angle = between(rng, 0, 2 * Math.PI);
    const d = c === 0 ? 0 : between(rng, 4, 6);
    const cx = Math.cos(angle) * d;
    const cz = Math.sin(angle) * d;
    // Stolon couché vers le pied mère.
    for (let t = 0; t < d; t += 0.5) {
      grid.add(Math.cos(angle) * t, 0, Math.sin(angle) * t, {
        part: 'stem',
        strand: 0,
        tip: false,
      });
    }
    const blades = count(rng, 5, 7);
    for (let n = 0; n < blades; n++) {
      paintLeaf(grid, {
        x: cx,
        y: 0,
        z: cz,
        azimuth: (2 * Math.PI * n) / blades + between(rng, -0.3, 0.3),
        petiole: 0,
        blade: (c === 0 ? 1 : 0.75) * between(rng, 8, 12),
        halfWidth: 0,
        pitch: between(rng, 1.3, 1.45),
        bend: -0.03,
        strand: strand++,
      });
    }
  }
  return strand;
}

const GENERATORS: Readonly<Record<TuftSpeciesId, (grid: PlantVoxelGrid, rng: Prng) => number>> = {
  'anubias-nana': anubias,
  'fougere-java': fern,
  'mousse-java': moss,
  'cryptocoryne-wendtii': crypt,
  'echinodorus-bleheri': sword,
  sagittaire: sagittaria,
};

/**
 * Modèle voxel de l'espèce à touffe `species`, tiré de `seed` à l'échelle `scale` (même
 * graine, même modèle). La phase d'ondulation est celle du modèle générique de la même graine
 * (premier tirage), pour que la plante ne change pas de rythme.
 * @throws RangeError si l'échelle n'est pas un réel > 0.
 */
export function tuftSpeciesModel(species: TuftSpeciesId, seed: number, scale: number): PlantModel {
  if (!(scale > 0) || !Number.isFinite(scale)) {
    throw new RangeError(`scale doit être un réel strictement positif (reçu : ${scale})`);
  }
  const rng = createPrng(seed);
  const phase = rng.next() * 2 * Math.PI;
  const grid = new PlantVoxelGrid();
  const strands = GENERATORS[species](grid, rng);
  return grid.toModel({
    scale,
    strands,
    phase,
    swayFactor: TUFT_SPECIES_SHEETS[species].swayFactor,
  });
}

/** Modèle affiché et couleurs d'une plante du décor. */
export interface DecorPlantLook {
  readonly model: PlantModel;
  readonly colors: PlantColors;
}

/**
 * Modèle affiché d'une plante du décor : celui de son espèce si c'est une touffe (espèce
 * écrite, sinon celle par défaut de sa forme), sinon le modèle générique de sa forme.
 */
export function decorPlantLook(item: DecorItem): DecorPlantLook {
  const form = item.form as PlantForm;
  if (form === 'tuft') {
    const species = plantSpeciesOf({ form, species: item.species }).id;
    if (isTuftSpeciesId(species)) {
      return {
        model: tuftSpeciesModel(species, item.seed, item.scale),
        colors: TUFT_SPECIES_SHEETS[species].colors,
      };
    }
  }
  return { model: plantModel(item.seed, item.scale, form), colors: DEFAULT_PLANT_COLORS };
}
