import { describe, expect, it } from 'vitest';

import type { DecorItem } from '../sim/decor';
import { plantModel, PLANT_SWAY_RATIO } from '../sim/plant';
import { PLANT_SPECIES } from '../sim/plant-species';
import { PALETTE_COLORS } from './palette';
import { buildPlantMesh, DEFAULT_PLANT_COLORS, plantFaceColor } from './plant-model';
import { paintLeaf, PlantVoxelGrid } from './plant-voxel-brush';
import {
  decorPlantLook,
  isTuftSpeciesId,
  TUFT_SPECIES_IDS,
  TUFT_SPECIES_SHEETS,
  tuftSpeciesModel,
} from './tuft-species-models';

/** Vrai si les voxels forment un seul bloc (voisins par face, arête ou coin). */
function connected(cells: readonly { i: number; j: number; k: number }[]): boolean {
  const keys = cellKeys(cells);
  const seen = new Set<string>([`${cells[0].i},${cells[0].j},${cells[0].k}`]);
  const stack = [cells[0]];
  while (stack.length > 0) {
    const c = stack.pop()!;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        for (let dk = -1; dk <= 1; dk++) {
          const key = `${c.i + di},${c.j + dj},${c.k + dk}`;
          if (keys.has(key) && !seen.has(key)) {
            seen.add(key);
            stack.push({ i: c.i + di, j: c.j + dj, k: c.k + dk });
          }
        }
      }
    }
  }
  return seen.size === keys.size;
}

const SEEDS = [0, 1, 7, 404, 505, 606, 0xffffffff];

const cellKeys = (cells: readonly { i: number; j: number; k: number }[]): Set<string> =>
  new Set(cells.map((c) => `${c.i},${c.j},${c.k}`));

describe('tuftSpeciesModel (#968)', () => {
  it('couvre exactement les espèces à touffe du catalogue', () => {
    const tufts = PLANT_SPECIES.filter((s) => s.form === 'tuft').map((s) => s.id);
    expect([...TUFT_SPECIES_IDS].sort()).toEqual([...tufts].sort());
    expect(isTuftSpeciesId('vallisnerie')).toBe(false);
  });

  for (const species of TUFT_SPECIES_IDS) {
    const sheet = TUFT_SPECIES_SHEETS[species];

    it(`${species} : modèle non vide, sans doublon, au sol, dans les dimensions de sa fiche`, () => {
      for (const seed of SEEDS) {
        const model = tuftSpeciesModel(species, seed, 1);
        expect(model.form).toBe('tuft');
        expect(model.cells.length).toBeGreaterThan(30);
        expect(cellKeys(model.cells).size).toBe(model.cells.length);
        expect(Math.min(...model.cells.map((c) => c.j))).toBe(0);
        expect(connected(model.cells)).toBe(true);
        expect(model.height).toBeLessThanOrEqual(sheet.maxHeight);
        for (const c of model.cells) {
          expect(Math.hypot(c.i, c.k)).toBeLessThanOrEqual(sheet.maxRadius);
        }
        expect(model.amplitude).toBeCloseTo(
          PLANT_SWAY_RATIO * model.height * model.voxelSize * sheet.swayFactor,
          12,
        );
        expect(model.phase).toBeGreaterThanOrEqual(0);
        expect(model.phase).toBeLessThan(2 * Math.PI);
      }
    });

    it(`${species} : même graine, même modèle ; graines différentes, modèles différents`, () => {
      expect(tuftSpeciesModel(species, 42, 1)).toEqual(tuftSpeciesModel(species, 42, 1));
      expect(tuftSpeciesModel(species, 42, 1).cells).not.toEqual(
        tuftSpeciesModel(species, 43, 1).cells,
      );
    });

    it(`${species} : l'échelle grossit les voxels, pas leur nombre`, () => {
      const small = tuftSpeciesModel(species, 9, 0.5);
      const big = tuftSpeciesModel(species, 9, 3);
      expect(big.cells).toEqual(small.cells);
      expect(big.voxelSize).toBeCloseTo(6 * small.voxelSize, 12);
    });
  }

  it('chaque espèce a un modèle distinct des autres et de la touffe générique', () => {
    for (const seed of SEEDS) {
      const sets = TUFT_SPECIES_IDS.map((s) => cellKeys(tuftSpeciesModel(s, seed, 1).cells));
      sets.push(cellKeys(plantModel(seed, 1, 'tuft').cells));
      for (let a = 0; a < sets.length; a++) {
        for (let b = a + 1; b < sets.length; b++) {
          const shared = [...sets[a]].filter((key) => sets[b].has(key)).length;
          // Moins de 70 % de voxels communs, rapporté à la plus petite des deux.
          expect(shared / Math.min(sets[a].size, sets[b].size)).toBeLessThan(0.7);
        }
      }
    }
  });

  it('silhouettes : mousse basse et large, plante-épée la plus haute, sagittaire étroite', () => {
    const mean = (species: (typeof TUFT_SPECIES_IDS)[number], f: (seed: number) => number) =>
      SEEDS.reduce((sum, seed) => sum + f(seed), 0) / SEEDS.length;
    const height = (s: (typeof TUFT_SPECIES_IDS)[number]) =>
      mean(s, (seed) => tuftSpeciesModel(s, seed, 1).height);
    expect(height('mousse-java')).toBeLessThan(height('anubias-nana'));
    for (const other of TUFT_SPECIES_IDS.filter((s) => s !== 'echinodorus-bleheri')) {
      expect(height('echinodorus-bleheri')).toBeGreaterThan(height(other));
    }
    // Feuilles de la sagittaire : un voxel de large, donc peu de voxels par rangée et par brin.
    const perStrand = (s: (typeof TUFT_SPECIES_IDS)[number]) =>
      mean(s, (seed) => {
        const m = tuftSpeciesModel(s, seed, 1);
        return m.cells.length / m.strands;
      });
    expect(perStrand('sagittaire')).toBeLessThan(perStrand('cryptocoryne-wendtii'));
    expect(perStrand('anubias-nana')).toBeGreaterThan(perStrand('fougere-java'));
  });

  it('épiphytes : rhizome couché au ras de la base ; plantes de sol : sans rhizome', () => {
    for (const seed of SEEDS) {
      for (const species of ['anubias-nana', 'fougere-java'] as const) {
        const rhizome = tuftSpeciesModel(species, seed, 1).cells.filter((c) => c.part === 'stem');
        expect(rhizome.length).toBeGreaterThanOrEqual(5);
        expect(rhizome.every((c) => c.j === 0 && c.k === 0)).toBe(true);
      }
      for (const species of ['cryptocoryne-wendtii', 'echinodorus-bleheri'] as const) {
        const cells = tuftSpeciesModel(species, seed, 1).cells;
        expect(cells.some((c) => c.part === 'stem')).toBe(false);
      }
    }
  });

  it('ondulation selon la forme : feuille rigide < fronde souple', () => {
    const sway = (s: (typeof TUFT_SPECIES_IDS)[number]) => TUFT_SPECIES_SHEETS[s].swayFactor;
    expect(sway('anubias-nana')).toBeLessThan(sway('cryptocoryne-wendtii'));
    expect(sway('mousse-java')).toBeLessThan(sway('cryptocoryne-wendtii'));
    expect(sway('fougere-java')).toBeGreaterThan(1);
  });

  it('phase de la graine : la même que le modèle générique de la même graine', () => {
    for (const seed of SEEDS) {
      expect(tuftSpeciesModel('sagittaire', seed, 1).phase).toBe(plantModel(seed, 1, 'tuft').phase);
    }
  });

  it('refuse une échelle nulle, négative ou non finie', () => {
    for (const scale of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => tuftSpeciesModel('anubias-nana', 1, scale)).toThrow(RangeError);
    }
  });

  it('couleurs des fiches : toutes dans la palette', () => {
    for (const species of TUFT_SPECIES_IDS) {
      for (const color of Object.values(TUFT_SPECIES_SHEETS[species].colors)) {
        expect(PALETTE_COLORS).toContain(color);
      }
      const model = tuftSpeciesModel(species, 3, 1);
      const mesh = buildPlantMesh(model, 3, TUFT_SPECIES_SHEETS[species].colors);
      expect(mesh.quads).toBeGreaterThan(0);
    }
  });
});

describe('decorPlantLook (#968)', () => {
  const tuft: DecorItem = {
    kind: 'plant',
    form: 'tuft',
    x: 0,
    z: 0,
    rotation: 0,
    scale: 1,
    seed: 5,
  };

  it("une touffe sans espèce prend le modèle de l'espèce par défaut (cryptocoryne)", () => {
    expect(decorPlantLook(tuft).model).toEqual(tuftSpeciesModel('cryptocoryne-wendtii', 5, 1));
    expect(decorPlantLook(tuft).colors).toBe(TUFT_SPECIES_SHEETS['cryptocoryne-wendtii'].colors);
  });

  it("une touffe d'espèce écrite prend le modèle de son espèce", () => {
    const look = decorPlantLook({ ...tuft, species: 'mousse-java' });
    expect(look.model).toEqual(tuftSpeciesModel('mousse-java', 5, 1));
  });

  it('les plantes à tige et flottantes gardent le modèle générique et ses couleurs', () => {
    for (const form of ['tall', 'floating'] as const) {
      const look = decorPlantLook({ ...tuft, form });
      expect(look.model).toEqual(plantModel(5, 1, form));
      expect(look.colors).toBe(DEFAULT_PLANT_COLORS);
    }
  });
});

describe('plantFaceColor avec couleurs (#968)', () => {
  it('sans couleurs : celles d’avant (couleurs par défaut)', () => {
    const cell = { i: 0, j: 5, k: 0, part: 'leaf', strand: 0, tip: true } as const;
    expect(plantFaceColor(1, cell, false)).toBe(DEFAULT_PLANT_COLORS.leafTip);
    const colors = TUFT_SPECIES_SHEETS['anubias-nana'].colors;
    expect(plantFaceColor(1, cell, false, colors)).toBe(colors.leafTip);
    expect(plantFaceColor(1, { ...cell, j: 0 }, true, colors)).toBe(colors.base);
    expect(plantFaceColor(1, { ...cell, tip: false, part: 'stem' }, true, colors)).toBe(
      colors.stemTop,
    );
  });
});

describe('PlantVoxelGrid et paintLeaf (#968)', () => {
  it('ignore les voxels sous le sol, garde le premier posé à une place et marque les bouts', () => {
    const grid = new PlantVoxelGrid();
    grid.add(0, -1, 0, { part: 'leaf', strand: 0, tip: false });
    grid.add(0, 0.2, 0, { part: 'stem', strand: 1, tip: false });
    grid.add(0, 0, 0, { part: 'leaf', strand: 2, tip: true });
    expect(grid.size).toBe(1);
    const model = grid.toModel({ scale: 1, strands: 1, phase: 0, swayFactor: 1 });
    expect(model.cells).toEqual([{ i: 0, j: 0, k: 0, part: 'stem', strand: 1, tip: true }]);
  });

  it('feuille continue (aucun trou entre deux voxels voisins) et bout marqué', () => {
    const grid = new PlantVoxelGrid();
    paintLeaf(grid, {
      x: 0,
      y: 0,
      z: 0,
      azimuth: 0.4,
      petiole: 3,
      blade: 8,
      halfWidth: 0,
      pitch: 0.9,
      bend: -0.1,
      strand: 0,
    });
    const model = grid.toModel({ scale: 1, strands: 1, phase: 0, swayFactor: 1 });
    expect(connected(model.cells)).toBe(true);
    expect(model.cells.some((c) => c.tip)).toBe(true);
  });
});
