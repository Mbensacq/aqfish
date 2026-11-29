import { Color } from 'three';

import { tapGlass } from '../sim/glass-tap';
import { waterVolume } from '../sim/tank';
import {
  GlassTapLayer,
  RIPPLE_COLOR,
  RIPPLE_END_RADIUS,
  RIPPLE_SECONDS,
  RIPPLE_START_RADIUS,
  nearestGlass,
  rippleAt,
} from './glass-tap-layer';
import { PALETTE } from './palette';

const WATER = waterVolume({ width: 0.6, height: 0.36, depth: 0.3 });

describe('rippleAt : anneau de l’onde (#905)', () => {
  it('au tapotement : petit anneau opaque', () => {
    expect(rippleAt(0)).toEqual({ radius: RIPPLE_START_RADIUS, opacity: 1 });
  });

  it('s’élargit et s’efface', () => {
    const half = rippleAt(RIPPLE_SECONDS / 2)!;
    expect(half.radius).toBeCloseTo((RIPPLE_START_RADIUS + RIPPLE_END_RADIUS) / 2, 12);
    expect(half.opacity).toBeCloseTo(0.5, 12);
  });

  it('aucun anneau avant le tapotement, après l’onde ou pour un temps non fini', () => {
    expect(rippleAt(-0.01)).toBeNull();
    expect(rippleAt(RIPPLE_SECONDS)).toBeNull();
    expect(rippleAt(Number.NaN)).toBeNull();
  });
});

describe('nearestGlass', () => {
  it('vitre avant, arrière, gauche, droite', () => {
    expect(nearestGlass(0, WATER.maxZ, WATER)).toEqual({ axis: 'z', sign: 1 });
    expect(nearestGlass(0, WATER.minZ, WATER)).toEqual({ axis: 'z', sign: -1 });
    expect(nearestGlass(WATER.minX, 0, WATER)).toEqual({ axis: 'x', sign: -1 });
    expect(nearestGlass(WATER.maxX, 0, WATER)).toEqual({ axis: 'x', sign: 1 });
  });
});

describe('GlassTapLayer', () => {
  const tap = tapGlass(undefined, [], { x: 0, y: 0.1, z: WATER.maxZ }, 5);

  it('couleur de la palette (DA)', () => {
    expect(RIPPLE_COLOR).toBe(PALETTE.eauTresClaire);
  });

  it('masquée sans tapotement', () => {
    const layer = new GlassTapLayer(WATER);
    layer.update(undefined, 5);
    expect(layer.visible).toBe(false);
    layer.dispose();
  });

  it('visible pendant l’onde, contre la vitre, puis masquée', () => {
    const layer = new GlassTapLayer(WATER);
    layer.update(tap, 5.1);
    expect(layer.visible).toBe(true);
    const ring = layer.object.children[0];
    expect(ring.position.z).toBeGreaterThan(WATER.maxZ);
    expect(ring.scale.x).toBeGreaterThan(RIPPLE_START_RADIUS);
    layer.update(tap, 5 + RIPPLE_SECONDS + 0.01);
    expect(layer.visible).toBe(false);
    layer.dispose();
  });

  it('luminosité : couleur assombrie la nuit, d’origine à 1', () => {
    const layer = new GlassTapLayer(WATER);
    const ring = layer.object.children[0] as unknown as { material: { color: Color } };
    layer.setBrightness(0.5);
    expect(ring.material.color.r).toBeCloseTo(new Color(RIPPLE_COLOR).r * 0.5, 6);
    layer.setBrightness(1);
    expect(ring.material.color.equals(new Color(RIPPLE_COLOR))).toBe(true);
    layer.dispose();
  });

  it('dispose libère géométrie et matériau', () => {
    const layer = new GlassTapLayer(WATER);
    const ring = layer.object.children[0] as unknown as {
      geometry: { dispose(): void };
      material: { dispose(): void };
    };
    const disposed: string[] = [];
    ring.geometry.dispose = () => disposed.push('géométrie');
    ring.material.dispose = () => disposed.push('matériau');
    layer.dispose();
    expect(disposed).toEqual(['géométrie', 'matériau']);
  });
});
