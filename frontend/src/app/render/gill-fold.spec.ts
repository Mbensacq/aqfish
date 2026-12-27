import { ShaderLib, type InstancedMesh, type MeshBasicMaterial, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { SUCTION_SECONDS } from '../sim/axolotl-suction';
import { SPECIES, type SpeciesId } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { createDefaultWorld } from '../sim/world';
import { AxolotlGulpLayer } from './axolotl-gulp-layer';
import { attributeSlots, FishLayer, type BehaviorFrame } from './fish-layer';
import { GILL_ATTRIBUTE, GILL_FOLD_ATTRIBUTE, withGillFold } from './gill-fold';

const TIME = 20;

function frame(time: number, motion = 1): BehaviorFrame {
  return { time, landedFood: false, motion };
}

function axolotl(suctionAt?: number): Fish {
  const fish = createDefaultWorld(42, 'eaufroide').entities[0];
  return suctionAt === undefined ? fish : { ...fish, suctionAt };
}

/** Shader de sommets compilé d'une couche de `species`. */
function compiledShader(species: SpeciesId): string {
  const layer = new FishLayer(SPECIES[species], 1);
  const material = (layer.object.children[0] as InstancedMesh).material as MeshBasicMaterial;
  const shader = {
    uniforms: {},
    vertexShader: ShaderLib.basic.vertexShader,
    fragmentShader: '',
  } as unknown as Parameters<MeshBasicMaterial['onBeforeCompile']>[0];
  material.onBeforeCompile(shader, null as unknown as WebGLRenderer);
  layer.dispose();
  return shader.vertexShader;
}

describe('branchies plaquées et bouche ouverte de l’axolotl qui aspire (#1395)', () => {
  it('plaquées pendant l’aspiration, déployées ailleurs et avec « Réduire les mouvements »', () => {
    const layer = new FishLayer(SPECIES.axolotl, 2);
    const foldAt = (fish: Fish, behavior: BehaviorFrame | null): number => {
      layer.update([fish], 1, 42, behavior);
      return layer.gills!.at(0);
    };
    expect(foldAt(axolotl(TIME), frame(TIME))).toBe(1);
    expect(foldAt(axolotl(TIME), frame(TIME + SUCTION_SECONDS + 0.01))).toBe(0);
    expect(foldAt(axolotl(), frame(TIME))).toBe(0);
    expect(foldAt(axolotl(TIME), frame(TIME, 0))).toBe(0);
    expect(foldAt(axolotl(TIME), null)).toBe(0);
    layer.dispose();
  });

  it('seuls les voxels des branchies sont marqués, jamais la queue', () => {
    const layer = new FishLayer(SPECIES.axolotl, 1);
    const [body, tail] = layer.object.children as InstancedMesh[];
    const marks = body.geometry.getAttribute(GILL_ATTRIBUTE);
    const positions = body.geometry.getAttribute('position');
    let gills = 0;
    for (let i = 0; i < marks.count; i++) {
      if (marks.getX(i) === 1) {
        gills++;
        // Contre le flanc ou au-delà, dans la moitié avant du corps.
        expect(Math.abs(positions.getZ(i))).toBeGreaterThan(0);
        expect(positions.getX(i)).toBeGreaterThan(0);
      }
    }
    expect(gills).toBeGreaterThan(0);
    expect(gills).toBeLessThan(marks.count / 2);
    const tailMarks = tail.geometry.getAttribute(GILL_ATTRIBUTE);
    expect(Array.from(tailMarks.array).every((mark) => mark === 0)).toBe(true);
    layer.dispose();
  });

  it('shader : axolotl seulement, sous la limite d’attributs de WebGL', () => {
    const shader = compiledShader('axolotl');
    expect(shader).toContain(`attribute float ${GILL_FOLD_ATTRIBUTE};`);
    // Position, couleur, normale et matrice d'instance (4) en plus des attributs déclarés.
    expect(attributeSlots(shader) + 7).toBeLessThanOrEqual(16);
    expect(compiledShader('neon')).not.toContain(GILL_ATTRIBUTE);
    expect(() => withGillFold('void main() {}', { x: 1, z: 1 })).toThrow(/begin_vertex/);
  });

  it('bouche ouverte au fond pendant l’aspiration, fermée après', () => {
    const layer = new AxolotlGulpLayer(0.45);
    layer.update([axolotl(TIME)], 1, 42, frame(TIME));
    expect(layer.counts).toEqual({ mouths: 1, bubbles: 0 });
    layer.update([axolotl(TIME)], 1, 42, frame(TIME + SUCTION_SECONDS + 0.01));
    expect(layer.counts.mouths).toBe(0);
    layer.dispose();
  });
});
