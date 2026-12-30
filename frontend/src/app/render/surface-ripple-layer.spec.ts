import { Color, type Mesh, type MeshBasicMaterial } from 'three';

import {
  SURFACE_RIPPLE_CAPACITY,
  SURFACE_RIPPLE_SECONDS,
  type SurfaceRipple,
} from '../sim/surface-ripples';
import { waterVolume } from '../sim/tank';
import { RIPPLE_COLOR } from './glass-tap-layer';
import { PALETTE } from './palette';
import {
  SURFACE_RIPPLE_END_RADIUS,
  SURFACE_RIPPLE_START_RADIUS,
  SurfaceRippleLayer,
  surfaceRippleAt,
} from './surface-ripple-layer';

const WATER = waterVolume({ width: 0.6, height: 0.36, depth: 0.3 });

const PRIMER = 'ronds-surface-amorce';

function rings(layer: SurfaceRippleLayer): Mesh[] {
  return (layer.object.children as Mesh[]).filter((child) => child.name !== PRIMER);
}

function shownRings(layer: SurfaceRippleLayer): Mesh[] {
  return rings(layer).filter((ring) => ring.visible);
}

describe('surfaceRippleAt : anneau d’un rond à la surface (#1326)', () => {
  it('au contact : petit anneau opaque', () => {
    expect(surfaceRippleAt(0)).toEqual({ radius: SURFACE_RIPPLE_START_RADIUS, opacity: 1 });
  });

  it('s’élargit, vite puis plus lentement ; reste opaque, puis s’efface', () => {
    const quarter = surfaceRippleAt(SURFACE_RIPPLE_SECONDS / 4)!;
    const half = surfaceRippleAt(SURFACE_RIPPLE_SECONDS / 2)!;
    const late = surfaceRippleAt(0.99 * SURFACE_RIPPLE_SECONDS)!;
    expect(quarter.radius).toBeGreaterThan(SURFACE_RIPPLE_START_RADIUS);
    expect(half.radius - quarter.radius).toBeLessThan(quarter.radius - SURFACE_RIPPLE_START_RADIUS);
    expect(late.radius).toBeLessThan(SURFACE_RIPPLE_END_RADIUS);
    expect(late.radius).toBeGreaterThan(0.99 * SURFACE_RIPPLE_END_RADIUS);
    expect(half.opacity).toBe(1);
    expect(surfaceRippleAt(0.8 * SURFACE_RIPPLE_SECONDS)!.opacity).toBeCloseTo(0.5, 12);
    expect(late.opacity).toBeLessThan(0.05);
  });

  it('aucun anneau avant le contact, après sa durée ou pour un âge non fini', () => {
    expect(surfaceRippleAt(-0.01)).toBeNull();
    expect(surfaceRippleAt(SURFACE_RIPPLE_SECONDS)).toBeNull();
    expect(surfaceRippleAt(Number.NaN)).toBeNull();
  });
});

describe('SurfaceRippleLayer : ronds à la surface (#1326)', () => {
  it('aucun anneau sans rond, ou quand tous les ronds sont effacés', () => {
    const layer = new SurfaceRippleLayer(WATER);
    expect(shownRings(layer)).toEqual([]);
    layer.update(undefined, 10);
    expect(shownRings(layer)).toEqual([]);
    layer.update([{ x: 0, z: 0, at: 1 }], 1 + SURFACE_RIPPLE_SECONDS + 1e-9);
    expect(layer.count).toBe(0);
    expect(shownRings(layer)).toEqual([]);
    layer.dispose();
  });

  it('amorce : même géométrie, matériau jamais dessiné, toujours projetée (tampons dès la première image)', () => {
    const layer = new SurfaceRippleLayer(WATER);
    const primer = layer.object.getObjectByName(PRIMER) as Mesh;
    expect(layer.object.visible).toBe(true);
    expect(primer.visible).toBe(true);
    expect(primer.frustumCulled).toBe(false);
    expect((primer.material as MeshBasicMaterial).visible).toBe(false);
    expect(primer.geometry).toBe(rings(layer)[0].geometry);
    // Un seul tampon : positions, sans index (envoyé seulement au premier tracé).
    expect(primer.geometry.index).toBeNull();
    expect(Object.keys(primer.geometry.attributes)).toEqual(['position']);
    layer.dispose();
  });

  it('un rond à plat sur la surface, au point touché, à sa taille de l’instant', () => {
    const layer = new SurfaceRippleLayer(WATER);
    const age = SURFACE_RIPPLE_SECONDS / 2;
    layer.update([{ x: 0.1, z: -0.05, at: 3 }], 3 + age);
    expect(layer.count).toBe(1);
    const [ring] = shownRings(layer);
    const shape = surfaceRippleAt(age)!;
    expect(ring.position.x).toBe(0.1);
    expect(ring.position.z).toBe(-0.05);
    expect(ring.position.y).toBeGreaterThan(WATER.maxY);
    expect(ring.position.y).toBeLessThan(WATER.maxY + 0.01);
    expect(ring.rotation.x).toBeCloseTo(-Math.PI / 2, 12);
    expect(ring.scale.x).toBeCloseTo(shape.radius, 12);
    expect((ring.material as MeshBasicMaterial).opacity).toBeCloseTo(shape.opacity, 12);
    layer.dispose();
  });

  it('couleur de la palette existante : l’eau très claire de l’onde du tapotement', () => {
    const layer = new SurfaceRippleLayer(WATER);
    expect(RIPPLE_COLOR).toBe(PALETTE.eauTresClaire);
    for (const ring of rings(layer)) {
      const material = ring.material as MeshBasicMaterial;
      expect(material.color.getHex()).toBe(new Color(PALETTE.eauTresClaire).getHex());
    }
    layer.setBrightness(0.5);
    const dimmed = (rings(layer)[0].material as MeshBasicMaterial).color;
    expect(dimmed.r).toBeCloseTo(new Color(PALETTE.eauTresClaire).r * 0.5, 12);
    layer.setBrightness(Number.NaN);
    expect((rings(layer)[0].material as MeshBasicMaterial).color.r).toBeCloseTo(dimmed.r, 12);
    layer.dispose();
  });

  it('nombre de ronds borné : jamais plus d’anneaux que la capacité', () => {
    const layer = new SurfaceRippleLayer(WATER);
    expect(rings(layer)).toHaveLength(SURFACE_RIPPLE_CAPACITY);
    const many: SurfaceRipple[] = Array.from({ length: 3 * SURFACE_RIPPLE_CAPACITY }, (_, i) => ({
      x: i * 0.01,
      z: 0,
      at: 5,
    }));
    layer.update(many, 5.1);
    expect(layer.count).toBe(SURFACE_RIPPLE_CAPACITY);
    expect(shownRings(layer)).toHaveLength(SURFACE_RIPPLE_CAPACITY);
    layer.dispose();
  });

  it('les ronds effacés de la liste ne prennent pas d’anneau', () => {
    const layer = new SurfaceRippleLayer(WATER);
    layer.update(
      [
        { x: 0, z: 0, at: 0 },
        { x: 0.2, z: 0, at: 9.8 },
      ],
      10,
    );
    expect(layer.count).toBe(1);
    expect(shownRings(layer)[0].position.x).toBe(0.2);
    layer.dispose();
  });

  it('aucune allocation par image : mêmes anneaux, matériaux et géométrie d’une image à l’autre', () => {
    const layer = new SurfaceRippleLayer(WATER);
    const before = rings(layer).map((ring) => [ring, ring.material, ring.geometry] as const);
    const ripples: SurfaceRipple[] = [
      { x: 0, z: 0, at: 0 },
      { x: 0.1, z: 0.1, at: 0.2 },
    ];
    for (let frame = 0; frame < 30; frame++) {
      layer.update(ripples, frame / 60);
    }
    const after = rings(layer).map((ring) => [ring, ring.material, ring.geometry] as const);
    expect(after).toHaveLength(before.length);
    after.forEach(([ring, material, geometry], i) => {
      expect(ring).toBe(before[i][0]);
      expect(material).toBe(before[i][1]);
      expect(geometry).toBe(before[0][2]);
    });
    layer.dispose();
  });

  it('« Réduire les mouvements » : aucun rond, puis ils reviennent à la réactivation', () => {
    const layer = new SurfaceRippleLayer(WATER);
    const ripples: SurfaceRipple[] = [{ x: 0, z: 0, at: 1 }];
    layer.update(ripples, 1.1);
    expect(layer.count).toBe(1);
    layer.setEnabled(false);
    expect(shownRings(layer)).toEqual([]);
    layer.update(ripples, 1.2);
    expect(layer.count).toBe(0);
    expect(shownRings(layer)).toEqual([]);
    layer.setEnabled(true);
    layer.update(ripples, 1.3);
    expect(layer.count).toBe(1);
    layer.dispose();
  });
});
