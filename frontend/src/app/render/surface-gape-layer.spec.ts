import type { InstancedMesh, MeshBasicMaterial } from 'three';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';

import { environmentWater } from '../sim/environment';
import { SPECIES, speciesVariantIndex, type SpeciesId } from '../sim/species';
import { SURFACE_GAPE_NOD } from '../sim/surface-gape';
import { verticalMargin } from '../sim/swim-margins';
import type { SurfaceRipple } from '../sim/surface-ripples';
import type { Fish } from '../sim/swimmer';
import { FishLayer, gapeNod, type BehaviorFrame } from './fish-layer';
import { KOI_FISH } from './fish-model';
import { ROUGE_FISH } from './fish-templates-eau-froide';
import { mouthPlacement, SURFACE_GAPE_CAPACITY, SurfaceGapeLayer } from './surface-gape-layer';

const SURFACE = environmentWater('bassin').maxY;

function fish(species: SpeciesId, id: number, x = 0, y?: number): Fish {
  const top = y ?? SURFACE - verticalMargin(SPECIES[species]);
  return {
    id,
    kind: 'fish',
    species,
    x,
    y: top,
    z: 0,
    yaw: 0,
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
    py: top,
    pz: 0,
    pyaw: 0,
    ppitch: 0,
    pphase: 0,
  };
}

function frame(ripples: readonly SurfaceRipple[] | undefined, time: number, motion = 1) {
  return {
    time,
    landedFood: false,
    motion,
    surfaceRipples: ripples,
    surfaceY: SURFACE,
  } satisfies BehaviorFrame;
}

function mesh(layer: SurfaceGapeLayer): InstancedMesh {
  return layer.object.children[0] as InstancedMesh;
}

describe('render/surface-gape-layer : bouche du koï qui gobe en surface (#1366)', () => {
  const ripple: SurfaceRipple = { x: 0, z: 0, at: 10 };

  it('une bouche par koï ou poisson rouge qui gobe, pendant 0,3 s seulement', () => {
    const layer = new SurfaceGapeLayer(SURFACE);
    const koi = fish('koi', 0);
    const rouge = fish('rouge', 1, 0.5);
    const fishes = [koi, rouge];
    const ripples = [ripple, { x: 0.5, z: 0, at: 10.05 }];
    layer.update(fishes, 1, 42, frame(ripples, 10.15));
    expect(layer.count).toBe(2);
    layer.update(fishes, 1, 42, frame(ripples, 10.32));
    expect(layer.count).toBe(1);
    layer.update(fishes, 1, 42, frame(ripples, 10.4));
    expect(layer.count).toBe(0);
    layer.dispose();
  });

  it('aucune bouche sous la surface, sans ronds, sans contexte, ou mouvements réduits', () => {
    const layer = new SurfaceGapeLayer(SURFACE);
    layer.update([fish('koi', 0, 0, SURFACE - 0.25)], 1, 42, frame([ripple], 10.15));
    expect(layer.count).toBe(0);
    layer.update([fish('koi', 0)], 1, 42, frame(undefined, 10.15));
    expect(layer.count).toBe(0);
    layer.update([fish('koi', 0)], 1, 42, null);
    expect(layer.count).toBe(0);
    layer.update([fish('neon', 0, 0, SURFACE - 0.01)], 1, 42, frame([ripple], 10.15));
    expect(layer.count).toBe(0);
    layer.setEnabled(false);
    layer.update([fish('koi', 0)], 1, 42, frame([ripple], 10.15));
    expect(layer.count).toBe(0);
    layer.dispose();
  });

  it('bouche au bout du museau, museau relevé comme le corps', () => {
    const layer = new SurfaceGapeLayer(SURFACE);
    const koi = fish('koi', 0);
    layer.update([koi], 1, 42, frame([ripple], 10.15));
    const m = new Matrix4();
    mesh(layer).getMatrixAt(0, m);
    const position = new Vector3();
    const rotation = new Quaternion();
    m.decompose(position, rotation, new Vector3());
    const at = mouthPlacement(KOI_FISH, 'koi');
    expect(at.x).toBeGreaterThan(0);
    // Devant le centre du corps et relevé : plus haut que le poisson.
    expect(position.x).toBeGreaterThan(koi.x);
    const pitch = new Euler().setFromQuaternion(rotation).z;
    expect(pitch).toBeCloseTo(SURFACE_GAPE_NOD, 5);
    expect(gapeNod(koi, [koi], frame([ripple], 10.15))).toBeCloseTo(SURFACE_GAPE_NOD, 5);
    expect(gapeNod(koi, [koi], frame([ripple], 10.15, 0))).toBe(0);
    expect(gapeNod(koi, [koi], { time: 10.15, motion: 1 })).toBe(0);
    layer.dispose();
  });

  it('bouche à la pose interpolée du corps (alpha < 1), ondulation et gobée comprises', () => {
    const layer = new SurfaceGapeLayer(SURFACE);
    // Pas précédent en retrait, cap et battement en cours : la pose interpolée diffère du pas.
    const koi = { ...fish('koi', 0), px: -0.2, pyaw: -0.4, yaw: 0.2, pphase: 0.3, phase: 1.4 };
    const behavior = frame([ripple], 10.15);
    const alpha = 0.4;
    layer.update([koi], alpha, 42, behavior);
    expect(layer.count).toBe(1);
    const variant = speciesVariantIndex(SPECIES.koi, koi.id, 42);
    const body = new FishLayer(SPECIES.koi, 1, variant);
    body.update([koi], alpha, 42, behavior);
    const bodyMatrix = new Matrix4();
    (body.object.children[0] as InstancedMesh).getMatrixAt(0, bodyMatrix);
    const at = mouthPlacement(KOI_FISH, 'koi');
    const expected = new Vector3(at.x, at.y, 0).applyMatrix4(bodyMatrix);
    const m = new Matrix4();
    mesh(layer).getMatrixAt(0, m);
    const position = new Vector3().setFromMatrixPosition(m);
    expect(position.distanceTo(expected)).toBeLessThan(1e-6);
    // Rien à voir avec le pas courant brut : décalage d'une fraction de pas.
    const raw = new Vector3(at.x, at.y, 0).applyMatrix4(
      new Matrix4().makeRotationY(-koi.yaw).setPosition(koi.x, koi.y, koi.z),
    );
    expect(position.distanceTo(raw)).toBeGreaterThan(0.01);
    body.dispose();
    layer.dispose();
  });

  it('placement : colonne de tête, rangée pleine la plus basse, épaisseur de la tête', () => {
    const koi = mouthPlacement(KOI_FISH, 'koi');
    expect(koi.depth).toBe(2);
    expect(koi.y).toBeCloseTo(-0.5 * koi.voxel.y, 10);
    const rouge = mouthPlacement(ROUGE_FISH, 'rouge');
    expect(rouge.depth).toBe(2);
    expect(rouge.y).toBeCloseTo(-1.5 * rouge.voxel.y, 10);
  });

  it('capacité bornée ; luminosité de nuit', () => {
    const layer = new SurfaceGapeLayer(SURFACE);
    const fishes = Array.from({ length: SURFACE_GAPE_CAPACITY + 2 }, (_, i) =>
      fish('koi', i, i * 0.2),
    );
    const ripples = fishes.map((f) => ({ x: f.x, z: 0, at: 10 }));
    layer.update(fishes, 1, 42, frame(ripples, 10.15));
    expect(layer.count).toBe(SURFACE_GAPE_CAPACITY);
    layer.setBrightness(0.5);
    const color = (mesh(layer).material as MeshBasicMaterial).color;
    expect(color.r).toBeLessThan(0.1);
    layer.dispose();
  });
});
