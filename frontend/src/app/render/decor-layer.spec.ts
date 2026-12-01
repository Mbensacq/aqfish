import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';

import { anemoneBaseY, anemoneLayout, anemoneModel } from '../sim/anemones';
import { coralBaseY, coralLayout, coralModel } from '../sim/corals';
import { DEFAULT_DECOR, decorBaseY, type DecorItem } from '../sim/decor';
import { REEF } from '../sim/environment';
import { plantModel } from '../sim/plant';
import { TROPICAL_DECOR } from '../sim/tropical-decor';
import {
  DECOR_RENDER_ORDER,
  DecorLayer,
  OUTLINE_COLOR,
  createOutlineMaterial,
  SELECTION_COLOR,
  SELECTION_WIDTH_PX,
} from './decor-layer';
import { FISH_RENDER_ORDER } from './fish-layer';
import {
  cachedPlantMesh,
  PLANT_GROWTH_HEADROOM,
  PLANT_MESH_CACHE_LIMIT,
  plantMeshBuildCount,
} from './plant-model';
import { PALETTE_COLORS } from './palette';

describe('DecorLayer', () => {
  it('un groupe par élément, placé et tourné selon ses données', () => {
    const layer = new DecorLayer();
    layer.setDecor(DEFAULT_DECOR);
    expect(layer.count).toBe(DEFAULT_DECOR.length);
    layer.object.children.forEach((group, i) => {
      const item = DEFAULT_DECOR[i];
      expect(group.position.x).toBe(item.x);
      expect(group.position.z).toBe(item.z);
      expect(group.position.y).toBe(decorBaseY(item));
      expect(group.rotation.y).toBe(item.rotation);
      const name = item.kind === 'plant' ? `plante-${i}` : `rocher-${i}`;
      expect(group.name).toBe(name);
      expect(group.children.map((c) => c.name)).toEqual([`${name}-contour`, `${name}-voxels`]);
    });
    expect(layer.plantCount).toBe(DEFAULT_DECOR.filter((d) => d.kind === 'plant').length);
    layer.dispose();
  });

  it('radeaux flottants (#963) : ombres non comptées, compte remis à zéro à la libération', () => {
    const layer = new DecorLayer();
    layer.setDecor(TROPICAL_DECOR);
    expect(layer.count).toBe(TROPICAL_DECOR.length);
    layer.dispose();
    expect(layer.count).toBe(0);
    expect(layer.object.children).toHaveLength(0);
  });

  it('un bois flotté : groupe « bois-n » sur le sable, voxels et coque, sans ondulation', () => {
    const wood: DecorItem = { kind: 'wood', x: 0.1, z: -0.1, rotation: 1.2, scale: 1, seed: 7 };
    const layer = new DecorLayer();
    layer.setDecor([...DEFAULT_DECOR, wood]);
    const n = DEFAULT_DECOR.length;
    const group = layer.object.children[n];
    expect(group.name).toBe(`bois-${n}`);
    expect(group.children.map((c) => c.name)).toEqual([`bois-${n}-contour`, `bois-${n}-voxels`]);
    expect(group.position.y).toBe(decorBaseY(wood));
    expect(group.rotation.y).toBe(wood.rotation);
    const voxels = group.children[1] as Mesh;
    expect(voxels.frustumCulled).toBe(true);
    expect(voxels.renderOrder).toBe(DECOR_RENDER_ORDER);
    expect(layer.plantCount).toBe(DEFAULT_DECOR.filter((d) => d.kind === 'plant').length);
    layer.dispose();
  });

  describe('plantes qui ondulent', () => {
    const PLANT: DecorItem = {
      kind: 'plant',
      form: 'tall',
      x: 0,
      z: 0,
      rotation: 0.9,
      scale: 1,
      seed: 7,
    };

    function positions(layer: DecorLayer, name: string): Float32Array {
      const mesh = layer.object.getObjectByName(name) as Mesh;
      return (mesh.geometry as BufferGeometry).getAttribute('position').array as Float32Array;
    }

    it('update réécrit les positions en place, partagées par le maillage et sa coque', () => {
      const layer = new DecorLayer();
      layer.setDecor([PLANT]);
      const voxels = layer.object.getObjectByName('plante-0-voxels') as Mesh;
      const hull = layer.object.getObjectByName('plante-0-contour') as Mesh;
      const attribute = (voxels.geometry as BufferGeometry).getAttribute(
        'position',
      ) as BufferAttribute;
      expect((hull.geometry as BufferGeometry).getAttribute('position')).toBe(attribute);
      const array = attribute.array;
      const before = attribute.version;
      layer.update(1.3);
      const a = Float32Array.from(positions(layer, 'plante-0-voxels'));
      layer.update(2.1);
      expect(positions(layer, 'plante-0-voxels')).toBe(array); // aucune réallocation
      expect(attribute.version).toBeGreaterThan(before);
      expect(positions(layer, 'plante-0-voxels')).not.toEqual(a);
      layer.update(1.3);
      expect(positions(layer, 'plante-0-voxels')).toEqual(a); // même temps, même pose
      expect(voxels.frustumCulled).toBe(false);
      layer.dispose();
    });

    it('le déplacement reste dans la borne de l’ondulation, nul à la racine', () => {
      const layer = new DecorLayer();
      layer.setDecor([PLANT]);
      const model = plantModel(PLANT.seed, PLANT.scale, 'tall');
      const rest = Float32Array.from(positions(layer, 'plante-0-voxels'));
      layer.update(0);
      const top = model.height * model.voxelSize;
      for (const time of [0.4, 3.7, 12.25]) {
        layer.update(time);
        const now = positions(layer, 'plante-0-voxels');
        for (let n = 0; n < now.length; n += 3) {
          const h = Math.min(1, now[n + 1] / top);
          const moved = Math.hypot(now[n] - rest[n], now[n + 2] - rest[n + 2]);
          expect(now[n + 1]).toBe(rest[n + 1]);
          expect(moved).toBeLessThanOrEqual(model.amplitude * h * h + 1e-6);
        }
      }
      layer.dispose();
    });

    it('mouvements réduits (#406) : amplitude multipliée par swayScale, au repos à 0', () => {
      const layer = new DecorLayer();
      layer.setDecor([PLANT]);
      const rest = Float32Array.from(positions(layer, 'plante-0-voxels'));
      const maxMove = (scale: number): number => {
        let max = 0;
        for (const time of [0.4, 3.7, 12.25]) {
          layer.update(time, scale);
          const now = positions(layer, 'plante-0-voxels');
          for (let n = 0; n < now.length; n += 3) {
            max = Math.max(max, Math.hypot(now[n] - rest[n], now[n + 2] - rest[n + 2]));
          }
        }
        return max;
      };
      const full = maxMove(1);
      expect(full).toBeGreaterThan(0);
      // Facteur 1 par défaut : même pose qu'un appel sans facteur.
      layer.update(3.7);
      const byDefault = Float32Array.from(positions(layer, 'plante-0-voxels'));
      layer.update(3.7, 1);
      expect(positions(layer, 'plante-0-voxels')).toEqual(byDefault);
      expect(maxMove(0.3)).toBeLessThanOrEqual(0.3 * full + 1e-6);
      expect(maxMove(0.3)).toBeGreaterThan(0);
      expect(maxMove(0)).toBeLessThanOrEqual(1e-6);
      layer.dispose();
    });

    it('les rochers ne bougent pas, un décor sans plante ne fait rien à update', () => {
      const layer = new DecorLayer();
      const rock = DEFAULT_DECOR.find((d) => d.kind === 'rock') as DecorItem;
      layer.setDecor([rock]);
      const before = Float32Array.from(positions(layer, 'rocher-0-voxels'));
      layer.update(5);
      expect(positions(layer, 'rocher-0-voxels')).toEqual(before);
      expect(layer.plantCount).toBe(0);
      layer.dispose();
    });
  });

  it('coraux (#149) : un groupe par colonie après le décor, posé et tourné d’un quart de tour', () => {
    const layer = new DecorLayer();
    const colonies = coralLayout(42, REEF.dimensions, REEF.corals, REEF.decor);
    layer.setDecor(REEF.decor, colonies);
    expect(layer.coralCount).toBe(colonies.length);
    expect(layer.count).toBe(REEF.decor.length + colonies.length);
    colonies.forEach((colony, n) => {
      const group = layer.object.children[REEF.decor.length + n];
      const v = coralModel(colony.form, colony.seed, colony.scale).voxelSize;
      expect(group.name).toBe(`corail-${n}`);
      expect(group.position.toArray()).toEqual([colony.x, coralBaseY(v), colony.z]);
      expect(group.rotation.y).toBe((colony.quarterTurns * Math.PI) / 2);
      expect(group.children.map((c) => c.name)).toEqual([
        `corail-${n}-contour`,
        `corail-${n}-voxels`,
      ]);
      for (const mesh of group.children as Mesh[]) {
        expect(mesh.renderOrder).toBe(DECOR_RENDER_ORDER);
      }
    });
    // Sans corail (par défaut) : aucun.
    layer.setDecor(REEF.decor);
    expect(layer.coralCount).toBe(0);
    expect(layer.count).toBe(REEF.decor.length);
    layer.dispose();
    expect(layer.coralCount).toBe(0);
  });

  it('anémones (#150) : après les coraux, posées sur le sable, tentacules qui ondulent, pied fixe', () => {
    const layer = new DecorLayer();
    const anemones = anemoneLayout(42, REEF.dimensions, REEF.anemones, REEF.decor);
    expect(anemones.length).toBeGreaterThanOrEqual(2);
    layer.setDecor(REEF.decor, [], anemones);
    expect(layer.anemoneCount).toBe(anemones.length);
    expect(layer.count).toBe(REEF.decor.length + anemones.length);
    // Ondulent comme des plantes : réécrites par `update`.
    expect(layer.plantCount).toBe(anemones.length);
    const group = layer.object.children[REEF.decor.length];
    const model = anemoneModel(anemones[0].seed, anemones[0].scale);
    expect(group.name).toBe('anemone-0');
    expect(group.position.toArray()).toEqual([
      anemones[0].x,
      anemoneBaseY(model.voxelSize),
      anemones[0].z,
    ]);
    const mesh = group.children[1] as Mesh;
    const hull = group.children[0] as Mesh;
    expect(mesh.geometry.getAttribute('position')).toBe(hull.geometry.getAttribute('position'));
    const read = () => Array.from(mesh.geometry.getAttribute('position').array as Float32Array);
    layer.update(0);
    const t0 = read();
    layer.update(1.7);
    const t1 = read();
    const columnTop = 3 * model.voxelSize + 1e-6;
    let moved = 0;
    for (let n = 0; n < t0.length; n += 3) {
      expect(t1[n + 1]).toBe(t0[n + 1]);
      if (t0[n + 1] <= columnTop - 2e-6 || (t0[n + 1] < 1e-9 && t1[n + 1] < 1e-9)) {
        // Sous le haut du pied : immobile.
        expect([t1[n], t1[n + 2]]).toEqual([t0[n], t0[n + 2]]);
      } else if (t1[n] !== t0[n] || t1[n + 2] !== t0[n + 2]) {
        moved += 1;
      }
    }
    expect(moved).toBeGreaterThan(100);
    layer.setDecor(REEF.decor);
    expect(layer.anemoneCount).toBe(0);
    layer.dispose();
  });

  it('remplacer le décor retire l’ancien', () => {
    const layer = new DecorLayer();
    layer.setDecor(DEFAULT_DECOR);
    layer.setDecor(DEFAULT_DECOR.slice(0, 1));
    expect(layer.count).toBe(1);
    layer.setDecor([]);
    expect(layer.count).toBe(0);
    layer.dispose();
  });

  it('dessiné après l’eau et le verre, avant les poissons', () => {
    const layer = new DecorLayer();
    layer.setDecor(DEFAULT_DECOR.slice(0, 1));
    layer.object.traverse((o) => {
      if (o instanceof Mesh) {
        expect(o.renderOrder).toBe(DECOR_RENDER_ORDER);
      }
    });
    expect(DECOR_RENDER_ORDER).toBeLessThan(FISH_RENDER_ORDER);
    expect(DECOR_RENDER_ORDER).toBeGreaterThan(2); // verre
    layer.dispose();
  });

  it('contour : couleur sombre de la palette, résolution tenue à jour', () => {
    expect(PALETTE_COLORS).toContain(OUTLINE_COLOR);
    const layer = new DecorLayer();
    layer.setDecor(DEFAULT_DECOR.slice(0, 1));
    layer.setResolution(320, 0);
    const hull = layer.object.getObjectByName('rocher-0-contour') as Mesh;
    const material = hull.material as ShaderMaterial;
    expect(material.uniforms['uResolution'].value as Vector2).toEqual(new Vector2(320, 1));
    layer.dispose();
  });

  it('matériau du contour : faces arrière seulement', () => {
    const material = createOutlineMaterial();
    expect(material.side).toBe(1); // BackSide
    material.dispose();
  });

  describe('sélection et choix au rayon (#167)', () => {
    const contour = (layer: DecorLayer, n: number) =>
      (layer.object.children[n].children.find((c) => c.name.endsWith('-contour')) as Mesh)
        .material as ShaderMaterial;

    it('un rayon d’aplomb, de face ou de côté touche l’élément visé', () => {
      const layer = new DecorLayer();
      layer.setDecor(DEFAULT_DECOR);
      const ray = new Raycaster();
      DEFAULT_DECOR.forEach((item, n) => {
        if (item.kind !== 'rock') {
          return;
        }
        const target = new Vector3(item.x, decorBaseY(item) + 0.02, item.z);
        ray.set(new Vector3(item.x, 1, item.z), new Vector3(0, -1, 0));
        expect(layer.pickItem(ray)).toBe(n);
        // Vu du côté droit, au ras du rocher : l'élément touché est le plus proche.
        ray.set(new Vector3(item.x, target.y, item.z + 2), new Vector3(0, 0, -1));
        expect(layer.pickItem(ray)).not.toBeNull();
      });
      ray.set(new Vector3(0, 1, 0.2), new Vector3(0, -1, 0));
      expect(layer.pickItem(ray)).toBeNull();
      layer.object.visible = false;
      ray.set(new Vector3(DEFAULT_DECOR[0].x, 1, DEFAULT_DECOR[0].z), new Vector3(0, -1, 0));
      expect(layer.pickItem(ray)).toBeNull();
      layer.dispose();
    });

    it('coraux et anémones ne sont jamais choisis', () => {
      const layer = new DecorLayer();
      const corals = coralLayout(5, REEF.dimensions, REEF.corals, []);
      layer.setDecor([], corals);
      const ray = new Raycaster();
      ray.set(new Vector3(corals[0].x, 1, corals[0].z), new Vector3(0, -1, 0));
      expect(layer.pickItem(ray)).toBeNull();
      layer.dispose();
    });

    it('contour clair et épais pour l’élément sélectionné, un seul à la fois', () => {
      const layer = new DecorLayer();
      layer.setDecor(DEFAULT_DECOR);
      const normal = contour(layer, 0);
      layer.setSelected(1);
      expect(layer.selectedIndex).toBe(1);
      const selected = contour(layer, 1);
      expect(selected).not.toBe(normal);
      expect(
        '#' + (selected.uniforms['uColor'].value as { getHexString(): string }).getHexString(),
      ).toBe(SELECTION_COLOR);
      expect(selected.uniforms['uWidth'].value).toBe(SELECTION_WIDTH_PX);
      layer.setSelected(3);
      expect(contour(layer, 1)).toBe(normal);
      expect(contour(layer, 3)).toBe(selected);
      layer.setSelected(99);
      expect(layer.selectedIndex).toBeNull();
      expect(contour(layer, 3)).toBe(normal);
      layer.setSelected(2);
      layer.setDecor(DEFAULT_DECOR);
      expect(layer.selectedIndex).toBeNull();
      layer.setResolution(320, 180);
      expect((selected.uniforms['uResolution'].value as Vector2).toArray()).toEqual([320, 180]);
      layer.dispose();
    });
  });

  describe('aperçu du glissement (#168)', () => {
    it('déplace le seul élément visé, et le rayon le trouve à sa nouvelle place', () => {
      const layer = new DecorLayer();
      layer.setDecor(DEFAULT_DECOR);
      const rock = DEFAULT_DECOR[2];
      const y = layer.object.children[2].position.y;
      layer.moveItem(2, 0.05, 0.18);
      expect(layer.itemPosition(2)).toEqual({ x: 0.05, z: 0.18 });
      expect(layer.object.children[2].position.y).toBe(y);
      expect(layer.itemPosition(1)).toEqual({ x: DEFAULT_DECOR[1].x, z: DEFAULT_DECOR[1].z });
      const ray = new Raycaster();
      ray.set(new Vector3(0.05, 1, 0.18), new Vector3(0, -1, 0));
      expect(layer.pickItem(ray)).toBe(2);
      ray.set(new Vector3(rock.x, 1, rock.z), new Vector3(0, -1, 0));
      expect(layer.pickItem(ray)).not.toBe(2);
      layer.dispose();
    });

    it('sans effet pour un indice inexistant', () => {
      const layer = new DecorLayer();
      layer.setDecor(DEFAULT_DECOR);
      layer.moveItem(99, 0, 0);
      layer.moveItem(-1, 0, 0);
      expect(layer.itemPosition(99)).toBeNull();
      expect(layer.itemPosition(0)).toEqual({ x: DEFAULT_DECOR[0].x, z: DEFAULT_DECOR[0].z });
      layer.dispose();
    });
  });

  describe('pousse des plantes (#477)', () => {
    const tallIndex = DEFAULT_DECOR.findIndex((d) => d.kind === 'plant' && d.form === 'tall');
    const rockIndex = DEFAULT_DECOR.findIndex((d) => d.kind === 'rock');

    function voxels(layer: DecorLayer, index: number): Mesh {
      return layer.object.children[index].children[1] as Mesh;
    }

    it('une plante à tige suit la pousse : maillage plus haut, mêmes positions pour la coque', () => {
      const layer = new DecorLayer();
      layer.setDecor(DEFAULT_DECOR);
      layer.update(3);
      const item = DEFAULT_DECOR[tallIndex];
      const before = voxels(layer, tallIndex).geometry;
      expect(layer.plantGrowth(tallIndex)).toBe(0);
      expect(layer.setPlantGrowth(tallIndex, 6)).toBe(true);
      const mesh = voxels(layer, tallIndex);
      const hull = layer.object.children[tallIndex].children[0] as Mesh;
      // Mêmes tampons, réécrits en place (aucun objet WebGL créé), dessinés sur plus de sommets.
      expect(mesh.geometry).toBe(before);
      expect(mesh.geometry.getAttribute('position')).toBe(hull.geometry.getAttribute('position'));
      const count = cachedPlantMesh(item.seed, item.scale, 'tall', 6).mesh.heights.length;
      expect(mesh.geometry.drawRange.count).toBe(count);
      expect(hull.geometry.drawRange.count).toBe(count);
      const model = plantModel(item.seed, item.scale, 'tall', 6);
      const top = Math.max(
        ...(mesh.geometry.getAttribute('position').array as Float32Array).filter(
          (_, n) => n % 3 === 1,
        ),
      );
      expect(top).toBeCloseTo(model.height * model.voxelSize, 6);
      expect(layer.plantGrowth(tallIndex)).toBe(6);
    });

    it('même pousse : rien n’est reconstruit ni alloué ; rocher ou pousse invalide sans effet', () => {
      const layer = new DecorLayer();
      layer.setDecor(DEFAULT_DECOR);
      layer.setPlantGrowth(tallIndex, 3);
      const geometry = voxels(layer, tallIndex).geometry;
      const builds = plantMeshBuildCount();
      for (let n = 0; n < 20; n++) {
        expect(layer.setPlantGrowth(tallIndex, 3)).toBe(false);
      }
      expect(voxels(layer, tallIndex).geometry).toBe(geometry);
      expect(plantMeshBuildCount()).toBe(builds);
      expect(layer.setPlantGrowth(rockIndex, 3)).toBe(false);
      expect(layer.plantGrowth(rockIndex)).toBeNull();
      expect(layer.setPlantGrowth(tallIndex, -1)).toBe(false);
      expect(layer.setPlantGrowth(tallIndex, 1.5)).toBe(false);
      expect(layer.setPlantGrowth(99, 1)).toBe(false);
    });

    it('cache par palier : un maillage par pousse, positions propres à chaque appelant', () => {
      const builds = plantMeshBuildCount();
      const a = cachedPlantMesh(9001, 1, 'tall', 4);
      const b = cachedPlantMesh(9001, 1, 'tall', 4);
      expect(plantMeshBuildCount()).toBe(builds + 1);
      expect(b.model).toBe(a.model);
      expect(b.mesh.colors).toBe(a.mesh.colors);
      expect(b.mesh.positions).not.toBe(a.mesh.positions);
      expect(Array.from(b.mesh.positions)).toEqual(Array.from(a.mesh.rest));
      cachedPlantMesh(9001, 1, 'tall', 5);
      expect(plantMeshBuildCount()).toBe(builds + 2);
    });

    it('au-delà de la pousse prévue, nouveaux tampons ; l’ancienne géométrie est libérée', () => {
      const layer = new DecorLayer();
      layer.setDecor(DEFAULT_DECOR);
      const before = voxels(layer, tallIndex).geometry;
      let disposed = 0;
      before.addEventListener('dispose', () => disposed++);
      expect(layer.setPlantGrowth(tallIndex, PLANT_GROWTH_HEADROOM + 3)).toBe(true);
      expect(voxels(layer, tallIndex).geometry).not.toBe(before);
      expect(disposed).toBe(1);
      const hull = layer.object.children[tallIndex].children[0] as Mesh;
      expect(hull.geometry.getAttribute('position')).toBe(
        voxels(layer, tallIndex).geometry.getAttribute('position'),
      );
      expect(layer.setPlantGrowth(tallIndex, 2)).toBe(true);
      expect(layer.plantGrowth(tallIndex)).toBe(2);
    });

    it('cache borné : au plus PLANT_MESH_CACHE_LIMIT maillages gardés', () => {
      for (let g = 0; g < PLANT_MESH_CACHE_LIMIT + 2; g++) {
        cachedPlantMesh(9002, 0.5, 'tall', g);
      }
      const builds = plantMeshBuildCount();
      cachedPlantMesh(9002, 0.5, 'tall', 0);
      expect(plantMeshBuildCount()).toBe(builds + 1);
    });

    it('revenir à la pousse nulle redonne le maillage d’origine ; l’ondulation continue', () => {
      const fresh = new DecorLayer();
      fresh.setDecor(DEFAULT_DECOR);
      fresh.update(2);
      const layer = new DecorLayer();
      layer.setDecor(DEFAULT_DECOR);
      layer.setPlantGrowth(tallIndex, 8);
      layer.update(2);
      layer.setPlantGrowth(tallIndex, 0);
      const array = (m: Mesh): number[] =>
        Array.from(
          (m.geometry.getAttribute('position').array as Float32Array).subarray(
            0,
            3 * m.geometry.drawRange.count,
          ),
        );
      expect(voxels(layer, tallIndex).geometry.drawRange.count).toBe(
        voxels(fresh, tallIndex).geometry.drawRange.count,
      );
      expect(array(voxels(layer, tallIndex))).toEqual(array(voxels(fresh, tallIndex)));
      const geometry = voxels(layer, tallIndex).geometry;
      layer.update(4);
      expect(voxels(layer, tallIndex).geometry).toBe(geometry);
      expect(array(voxels(layer, tallIndex))).not.toEqual(array(voxels(fresh, tallIndex)));
    });

    it('ombre des plantes hautes : facteur sur la teinte, 1 sans effet', () => {
      const layer = new DecorLayer();
      layer.setTint([0.5, 0.6, 0.7]);
      expect(layer.tint).toEqual([0.5, 0.6, 0.7]);
      layer.setTint([0.5, 0.6, 0.7], 0.9);
      expect(layer.tint[0]).toBeCloseTo(0.45, 6);
      expect(layer.tint[2]).toBeCloseTo(0.63, 6);
    });

    it('ombre des plantes hautes (#494) : tout le décor posé au fond, plantes, rochers et bois', () => {
      const wood: DecorItem = { kind: 'wood', x: 0.1, z: -0.1, rotation: 1.2, scale: 1, seed: 7 };
      const layer = new DecorLayer();
      layer.setDecor([...DEFAULT_DECOR, wood]);
      layer.setTint([1, 1, 1], 0.88);
      const voxels: Mesh[] = [];
      layer.object.traverse((child) => {
        if (child.name.endsWith('-voxels')) {
          voxels.push(child as Mesh);
        }
      });
      const kinds = new Set(voxels.map((mesh) => mesh.name.split('-')[0]));
      expect(kinds).toEqual(new Set(['plante', 'rocher', 'bois']));
      // Décision #494 : une seule matière pour tout le décor, donc une seule teinte.
      for (const mesh of voxels) {
        const color = (mesh.material as MeshBasicMaterial).color;
        expect([color.r, color.g, color.b]).toEqual(layer.tint);
      }
      expect(layer.tint[0]).toBeCloseTo(0.88, 6);
      layer.dispose();
    });
  });
});
