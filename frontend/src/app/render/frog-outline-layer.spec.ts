import { InstancedMesh, Matrix4, ShaderMaterial, Vector2 } from 'three';

import { SPECIES, type SpeciesId } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { DECOR_RENDER_ORDER, OUTLINE_COLOR, OUTLINE_WIDTH_PX } from './decor-layer';
import { FISH_RENDER_ORDER, FishLayer } from './fish-layer';
import { FrogOutlineLayer, createFishHullGeometry } from './frog-outline-layer';

function animal(id: number, x = 0, species: SpeciesId = 'grenouille'): Fish {
  return {
    id,
    kind: 'fish',
    species,
    x,
    y: 0.1,
    z: 0,
    yaw: 0.4,
    pitch: 0,
    speed: SPECIES[species].minSpeed,
    turn: 0,
    pitchTarget: 0,
    phase: 0,
    ascent: 0,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: x,
    py: 0.1,
    pz: 0,
    pyaw: 0.4,
    ppitch: 0,
    pphase: 0,
  };
}

describe('render/frog-outline-layer : contour sombre des sonneurs (#144)', () => {
  let frogs: FishLayer;
  let outline: FrogOutlineLayer;
  const hulls = (): InstancedMesh[] => outline.object.children as InstancedMesh[];
  const material = (): ShaderMaterial => hulls()[0].material as ShaderMaterial;

  beforeEach(() => {
    frogs = new FishLayer(SPECIES.grenouille, 4);
    outline = new FrogOutlineLayer(frogs);
  });

  afterEach(() => {
    outline.dispose();
    frogs.dispose();
  });

  it('masqué sans sonneur, y compris quand le bac contient une autre espèce', () => {
    expect(outline.object.visible).toBe(false);
    frogs.update([animal(1, 0, 'triton')], 1);
    outline.update();
    expect(outline.object.visible).toBe(false);
  });

  it('une coque de corps et une de queue par sonneur, corps mort compris, puis masqué', () => {
    frogs.update([animal(1), animal(2, 0.1)], 1, 0, null, [animal(3, 0.2)]);
    outline.update();
    expect(outline.object.visible).toBe(true);
    expect(hulls().map((hull) => hull.count)).toEqual([3, 3]);
    frogs.update([], 1);
    outline.update();
    expect(outline.object.visible).toBe(false);
  });

  it('chaque coque suit exactement la pose de son sonneur, sans l’agrandir', () => {
    frogs.update([animal(1), animal(2, 0.1)], 1);
    outline.update();
    const [body, tail] = hulls();
    const actual = new Matrix4();
    for (const index of [0, 1]) {
      body.getMatrixAt(index, actual);
      expect(actual.elements).toEqual(frogs.bodyMatrixAt(index, new Matrix4()).elements);
      tail.getMatrixAt(index, actual);
      expect(actual.elements).toEqual(frogs.tailMatrixAt(index, new Matrix4()).elements);
    }
  });

  it('couleur et épaisseur du contour du décor', () => {
    expect(material().uniforms['uColor'].value.getHexString()).toBe(OUTLINE_COLOR.slice(1));
    expect(material().uniforms['uWidth'].value).toBe(OUTLINE_WIDTH_PX);
  });

  it('dessiné entre le décor et le sonneur, sans profondeur : il ne mord pas sur les taches', () => {
    expect(material().depthWrite).toBe(false);
    for (const hull of hulls()) {
      expect(hull.renderOrder).toBeGreaterThan(DECOR_RENDER_ORDER);
      expect(hull.renderOrder).toBeLessThan(FISH_RENDER_ORDER);
    }
  });

  it('le shader applique la pose de chaque instance', () => {
    expect(material().vertexShader).toContain('instanceMatrix * local');
    expect(material().vertexShader).toContain('mat3(instanceMatrix) * localNormal');
  });

  it('résolution tenue à jour, jamais nulle', () => {
    outline.setResolution(320, 180);
    expect(material().uniforms['uResolution'].value).toEqual(new Vector2(320, 180));
    outline.setResolution(0, 0);
    expect(material().uniforms['uResolution'].value).toEqual(new Vector2(1, 1));
  });

  it('coque : mêmes positions, une seule normale unitaire par position (aucun trou aux arêtes)', () => {
    const source = frogs.meshes[0].geometry;
    const hull = createFishHullGeometry(source);
    const position = hull.getAttribute('position');
    const normal = hull.getAttribute('normal');
    expect(position.array).toBe(source.getAttribute('position').array);
    const normals = new Map<string, Set<string>>();
    for (let i = 0; i < position.count; i++) {
      const at = [position.getX(i), position.getY(i), position.getZ(i)]
        .map((v) => v.toFixed(6))
        .join();
      const n = [normal.getX(i), normal.getY(i), normal.getZ(i)];
      expect(Math.hypot(...n)).toBeCloseTo(1, 5);
      normals.set(at, (normals.get(at) ?? new Set()).add(n.map((v) => v.toFixed(5)).join()));
    }
    const several = [...normals.values()].filter((set) => set.size > 1);
    expect(several).toEqual([]);
    hull.dispose();
  });

  it('libère ses géométries et son matériau, pas ceux des sonneurs', () => {
    const freed: string[] = [];
    hulls().forEach((hull) => hull.geometry.addEventListener('dispose', () => freed.push('coque')));
    material().addEventListener('dispose', () => freed.push('matériau'));
    frogs.meshes[0].geometry.addEventListener('dispose', () => freed.push('sonneur'));
    outline.dispose();
    expect(freed).toEqual(['coque', 'coque', 'matériau']);
  });
});
