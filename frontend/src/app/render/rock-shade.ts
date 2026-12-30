import { DataTexture, NearestFilter, RedFormat, UnsignedByteType } from 'three';
import { rockSpheres, type DecorItem } from '../sim/decor';
import { DEFAULT_TANK, type TankDimensions } from '../sim/tank';

/**
 * Ombre au pied des rochers (issue #1455, ADR 0017) : masque des cases du sable où les
 * caustiques sont éteintes. La zone d'un rocher est l'emprise vue de dessus de ses sphères
 * de collision (`rockSpheres`), élargie de `SHADE_MARGIN_CELLS` cases ; un rocher posé en
 * hauteur ombre le sable à sa verticale.
 *
 * Le masque a un texel par case de la grille des caustiques, lu sans filtrage par le shader :
 * une case est ombrée en bloc ou pas du tout. Il n'est réécrit, sur place, que quand le décor
 * change (jamais à chaque image).
 */

/** Largeur de la zone d'ombre autour de l'emprise d'un rocher, en cases. */
export const SHADE_MARGIN_CELLS = 2;

/** Disque d'ombre d'une sphère de rocher, relatif à la position du rocher, en mètres. */
interface ShadeDisc {
  readonly dx: number;
  readonly dz: number;
  readonly radius: number;
}

/** Rocher du décor : indice dans `World.decor`, position affichée et disques d'ombre. */
interface ShadedRock {
  readonly index: number;
  x: number;
  z: number;
  readonly discs: readonly ShadeDisc[];
}

export class RockShade {
  /** Masque : 255 dans une case ombrée, 0 ailleurs. Colonnes selon X, lignes selon Z. */
  readonly texture: DataTexture;
  /** Indices (selon X et Z) de la case du premier texel dans la grille du bac. */
  readonly originX: number;
  readonly originZ: number;

  private readonly columns: number;
  private readonly rows: number;
  private readonly mask: Uint8Array<ArrayBuffer>;
  private rocks: readonly ShadedRock[] = [];
  private visible = true;

  /** `cell` : côté d'une case, en mètres ; `dims` : dimensions du bac. */
  constructor(
    private readonly cell: number,
    dims: TankDimensions = DEFAULT_TANK,
  ) {
    this.originX = Math.floor(-dims.width / 2 / cell);
    this.originZ = Math.floor(-dims.depth / 2 / cell);
    this.columns = Math.floor(dims.width / 2 / cell) - this.originX + 1;
    this.rows = Math.floor(dims.depth / 2 / cell) - this.originZ + 1;
    this.mask = new Uint8Array(this.columns * this.rows);
    this.texture = new DataTexture(this.mask, this.columns, this.rows, RedFormat, UnsignedByteType);
    this.texture.magFilter = NearestFilter;
    this.texture.minFilter = NearestFilter;
    this.texture.needsUpdate = true;
  }

  /** Ombre les rochers de `items` (`World.decor`) ; les autres éléments n'ombrent rien. */
  setDecor(items: readonly DecorItem[]): void {
    this.rocks = items.flatMap((item, index) =>
      item.kind === 'rock' ? [{ index, x: item.x, z: item.z, discs: discsOf(item) }] : [],
    );
    this.redraw();
  }

  /**
   * Déplace en (`x`, `z`) l'ombre du rocher d'indice `index` de `World.decor` (aperçu du
   * glissement et de la chute) ; sans effet pour un autre élément ou un indice inexistant.
   */
  moveItem(index: number, x: number, z: number): void {
    const rock = this.rocks.find((candidate) => candidate.index === index);
    if (rock) {
      rock.x = x;
      rock.z = z;
      this.redraw();
    }
  }

  /** Décor masqué : plus aucune ombre, jusqu'à ce qu'il soit réaffiché. */
  setVisible(visible: boolean): void {
    if (visible !== this.visible) {
      this.visible = visible;
      this.redraw();
    }
  }

  /** Vrai si la case qui contient (`x`, `z`) est ombrée ; faux hors du bac. */
  covers(x: number, z: number): boolean {
    const column = Math.floor(x / this.cell) - this.originX;
    const row = Math.floor(z / this.cell) - this.originZ;
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows) {
      return false;
    }
    return this.mask[row * this.columns + column] > 0;
  }

  dispose(): void {
    this.texture.dispose();
  }

  private redraw(): void {
    this.mask.fill(0);
    if (this.visible) {
      const margin = SHADE_MARGIN_CELLS * this.cell;
      for (const rock of this.rocks) {
        for (const disc of rock.discs) {
          this.fillDisc(rock.x + disc.dx, rock.z + disc.dz, disc.radius + margin);
        }
      }
    }
    this.texture.needsUpdate = true;
  }

  /** Ombre les cases du bac dont le centre est à `radius` ou moins de (`x`, `z`). */
  private fillDisc(x: number, z: number, radius: number): void {
    const { cell, columns, rows, originX, originZ } = this;
    const firstColumn = Math.max(0, Math.floor((x - radius) / cell) - originX);
    const lastColumn = Math.min(columns - 1, Math.floor((x + radius) / cell) - originX);
    const firstRow = Math.max(0, Math.floor((z - radius) / cell) - originZ);
    const lastRow = Math.min(rows - 1, Math.floor((z + radius) / cell) - originZ);
    for (let row = firstRow; row <= lastRow; row++) {
      const dz = (row + originZ + 0.5) * cell - z;
      for (let column = firstColumn; column <= lastColumn; column++) {
        const dx = (column + originX + 0.5) * cell - x;
        if (dx * dx + dz * dz <= radius * radius) {
          this.mask[row * columns + column] = 255;
        }
      }
    }
  }
}

/** Disques d'ombre d'un rocher, sans la marge (ajoutée au dessin du masque). */
function discsOf(rock: DecorItem): ShadeDisc[] {
  return rockSpheres(rock).map((s) => ({ dx: s.x - rock.x, dz: s.z - rock.z, radius: s.radius }));
}
