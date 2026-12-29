import { Color } from 'three';

import { BLENNIE, CREVETTE, GOBIE, GRAMMA, type SpeciesDefinition } from '../sim/species';
import { type FishTemplate, SILHOUETTES, voxelSize } from './fish-model';
import { BLENNIE_FISH, CREVETTE_FISH, GOBIE_FISH, GRAMMA_FISH } from './fish-templates-recif';
import { PALETTE } from './palette';

/** Distance sRGB (composantes de 0 à 255) entre deux couleurs. */
function distance(a: string, b: string): number {
  const [x, y] = [new Color(a).getHex(), new Color(b).getHex()];
  return Math.hypot(...[16, 8, 0].map((s) => ((x >> s) & 0xff) - ((y >> s) & 0xff)));
}

/** Première rangée non vide de chaque colonne du corps (`rows.length` si la colonne est vide). */
function columnTops(rows: readonly string[]): number[] {
  return [...rows[0]].map((_, col) => {
    const top = rows.findIndex((row) => row[col] !== '.');
    return top < 0 ? rows.length : top;
  });
}

const filledRows = (rows: readonly string[]): number =>
  rows.filter((row) => /[^.]/.test(row)).length;

describe('crevette nettoyeuse lisible sans zoom (#424)', () => {
  const rows = CREVETTE_FISH.body;
  const flank = CREVETTE_FISH.paired![0];
  const legRow = rows.findIndex((row) => row.includes('f'));

  it('corps d’au moins deux voxels de haut au-dessus des pattes, sur toute sa longueur', () => {
    // Colonnes 1 à 9 : corps sans le bout de la queue ni les antennes.
    for (let col = 1; col <= 9; col++) {
      const height = rows.slice(0, legRow).filter((row) => row[col] !== '.').length;
      expect(height).toBeGreaterThanOrEqual(2);
    }
  });

  it('corps arqué : le dos est le plus haut au milieu, l’abdomen redescend vers la queue', () => {
    const tops = columnTops(rows).slice(0, 10);
    const summit = Math.min(...tops);
    const middle = tops.indexOf(summit);
    expect(middle).toBeGreaterThan(2);
    expect(middle).toBeLessThan(8);
    expect(tops[0] - summit).toBeGreaterThanOrEqual(2);
    expect(tops[9]).toBeGreaterThan(summit);
  });

  it('vue de dessus : bande blanche entre deux bandes rouges sur la bosse du dos', () => {
    for (let col = 4; col <= 7; col++) {
      expect(rows[0][col]).toBe('k');
      expect(flank[0][col]).toBe('s');
    }
    expect(CREVETTE.colors.back).toBe(PALETTE.koiBlanc);
    expect(CREVETTE.colors.stripe).toBe(PALETTE.koiRouge);
  });

  it('pattes et base des antennes rouges, contrastées sur le sable blanc du récif', () => {
    expect(rows[legRow]).toMatch(/f\.f\.f\.f/);
    // Colonnes 10 et 11 : antennes, dont la base est rouge et le bout blanc.
    const antennae = rows.slice(0, legRow).map((row) => row.slice(10));
    expect(antennae.join('')).toContain('s');
    for (const color of [CREVETTE.colors.stripe, CREVETTE.colors.fin]) {
      expect(distance(color, PALETTE.texteInterface)).toBeGreaterThan(150);
    }
  });

  it('pattes posées au sol : à moins d’un voxel du sable, malgré un corps plus haut', () => {
    const size = voxelSize(CREVETTE, CREVETTE_FISH);
    const emptyBelow = [...rows].reverse().findIndex((row) => /[^.]/.test(row));
    const feet = (emptyBelow - rows.length / 2) * size.y + CREVETTE.walker!.clearance;
    expect(Math.abs(feet)).toBeLessThan(size.y);
  });

  it('l’éventail de queue touche le bout de l’abdomen', () => {
    expect(CREVETTE_FISH.tail).toHaveLength(rows.length);
    const joined = rows.filter((row, i) => row[0] !== '.' && CREVETTE_FISH.tail[i][1] !== '.');
    expect(joined.length).toBeGreaterThan(0);
  });
});

describe('gobie, gramma et blennie distincts (#424)', () => {
  it('gobie : deux larges bandes noires sur toute la hauteur du flanc jaune', () => {
    for (const row of GOBIE_FISH.body.slice(2, 5)) {
      expect(row.match(/f+/g)).toEqual(['ff', 'ff']);
    }
    expect(GOBIE.colors.fin).toBe(PALETTE.koiNoir);
    expect(GOBIE.colors.stripe).toBe(PALETTE.poissonJaune);
  });

  it('gramma : tache noire à l’avant de la dorsale, or derrière, violet devant', () => {
    expect(GRAMMA_FISH.body[0]).toMatch(/a+k+e/);
    expect(GRAMMA_FISH.body[3]).toMatch(/^a+s+e$/);
  });

  it('blennie : œil clair entouré du brun-noir de la tête, arrière orange', () => {
    const eyeRow = BLENNIE_FISH.body.findIndex((row) => row.includes('e'));
    const eye = BLENNIE_FISH.body[eyeRow].indexOf('e');
    const around = [
      BLENNIE_FISH.body[eyeRow - 1][eye],
      BLENNIE_FISH.body[eyeRow + 1][eye],
      BLENNIE_FISH.body[eyeRow][eye - 1],
      BLENNIE_FISH.body[eyeRow][eye + 1],
    ];
    expect(around).toEqual(['k', 'k', 'k', 'k']);
    expect(distance(BLENNIE.colors.eye, BLENNIE.colors.back)).toBeGreaterThan(300);
    expect(BLENNIE_FISH.body[eyeRow][0]).toBe('a');
  });

  it('silhouettes : gramma nettement plus haut, pour sa longueur, que gobie et blennie', () => {
    const slenderness = ({ body }: FishTemplate): number => filledRows(body) / body[0].length;
    expect(slenderness(GRAMMA_FISH)).toBeGreaterThan(1.4 * slenderness(GOBIE_FISH));
    expect(slenderness(GRAMMA_FISH)).toBeGreaterThan(1.4 * slenderness(BLENNIE_FISH));
  });

  it.each([
    [GOBIE, GOBIE_FISH],
    [GRAMMA, GRAMMA_FISH],
    [CREVETTE, CREVETTE_FISH],
    [BLENNIE, BLENNIE_FISH],
  ] satisfies [SpeciesDefinition, FishTemplate][])(
    '$name : gabarit du catalogue, sans changer la taille simulée',
    (def, template) => {
      expect(SILHOUETTES[def.silhouette]).toBe(template);
      expect(voxelSize(def, template).x * template.body[0].length).toBeCloseTo(def.bodyLength, 9);
    },
  );
});
