import { Color, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import {
  NEST_BUBBLES,
  NEST_DISSOLVE_SECONDS,
  NEST_RADIUS,
  type BubbleNest,
} from '../sim/bubble-nest';
import type { Box3 } from '../sim/tank';
import {
  BubbleNestLayer,
  NEST_COLOR,
  NEST_FADED_COLOR,
  nestBubbleOffset,
  nestBubbleSize,
} from './bubble-nest-layer';

const WATER: Box3 = { minX: -0.5, maxX: 0.5, minY: 0, maxY: 0.45, minZ: -0.25, maxZ: 0.25 };

const nest = (overrides: Partial<BubbleNest> = {}): BubbleNest => ({
  builder: 4,
  x: 0.1,
  z: -0.05,
  phase: 'acheve',
  buildSeconds: 100,
  built: 100,
  since: 0,
  ...overrides,
});

describe('couche du nid de bulles (#907)', () => {
  it('masquée et vide sans nid ; une bulle par étape de construction ; masquée de nouveau', () => {
    const layer = new BubbleNestLayer(WATER);
    expect(layer.object.visible).toBe(false);
    layer.update(undefined, 0);
    expect(layer.count).toBe(0);
    expect(layer.object.visible).toBe(false);

    layer.update(nest({ phase: 'construction', built: 0 }), 0);
    expect(layer.count).toBe(1);
    expect(layer.object.visible).toBe(true);
    layer.update(nest(), 0);
    expect(layer.count).toBe(NEST_BUBBLES);

    layer.update(nest({ phase: 'abandonne', since: 0 }), NEST_DISSOLVE_SECONDS);
    expect(layer.count).toBe(0);
    expect(layer.object.visible).toBe(false);
    layer.dispose();
  });

  it('bulles à la surface, dans le disque du nid, les plus grosses au centre', () => {
    const layer = new BubbleNestLayer(WATER);
    layer.update(nest(), 0);
    const m = new Matrix4();
    const p = new Vector3();
    for (let i = 0; i < NEST_BUBBLES; i++) {
      layer.mesh.getMatrixAt(i, m);
      p.setFromMatrixPosition(m);
      expect(p.y).toBeCloseTo(WATER.maxY, 6);
      expect(Math.hypot(p.x - 0.1, p.z + 0.05)).toBeLessThanOrEqual(NEST_RADIUS + 1e-6);
      const { dx, dz } = nestBubbleOffset(i);
      expect(p.x).toBeCloseTo(0.1 + dx, 6);
      expect(p.z).toBeCloseTo(-0.05 + dz, 6);
    }
    expect(nestBubbleSize(0)).toBeGreaterThan(nestBubbleSize(NEST_BUBBLES - 1));
    layer.dispose();
  });

  it('écume claire, plus pâle quand le nid se défait ; luminosité de nuit appliquée', () => {
    const layer = new BubbleNestLayer(WATER);
    layer.update(nest(), 0);
    expect(layer.mesh.material).toBeDefined();
    const core = () => (layer.mesh.material as unknown as { color: Color }).color.getHexString();
    expect(`#${core()}`).toBe(`#${new Color(NEST_COLOR).getHexString()}`);
    layer.update(nest({ phase: 'abandonne', since: 0 }), 1);
    expect(`#${core()}`).toBe(`#${new Color(NEST_FADED_COLOR).getHexString()}`);
    layer.setBrightness(0.5);
    expect(layer.brightness).toBe(0.5);
    expect(`#${core()}`).toBe(`#${new Color(NEST_FADED_COLOR).multiplyScalar(0.5).getHexString()}`);
    layer.setBrightness(Number.NaN);
    expect(layer.brightness).toBe(0.5);
    layer.dispose();
  });

  it('ne repose matrices et couleurs que si le nid change (#958)', () => {
    const layer = new BubbleNestLayer(WATER);
    layer.update(nest(), 0);
    const version = () => layer.mesh.instanceMatrix.version;
    const placed = version();
    const color = layer.mesh.material as unknown as { color: Color };
    let copies = 0;
    const copy = color.color.copy.bind(color.color);
    color.color.copy = (c: Color) => {
      copies++;
      return copy(c);
    };
    layer.update(nest(), 5);
    expect(version()).toBe(placed);
    expect(copies).toBe(0);
    layer.update(nest({ x: 0.2 }), 6);
    expect(version()).toBeGreaterThan(placed);
    const moved = version();
    layer.update(nest({ x: 0.2, phase: 'abandonne', since: 6 }), 6);
    expect(version()).toBe(moved);
    expect(copies).toBe(1);
    // Moins de bulles en se défaisant : reposées ; masquée puis réaffichée : reposées aussi.
    layer.update(nest({ x: 0.2, phase: 'abandonne', since: 6 }), 6 + NEST_DISSOLVE_SECONDS / 2);
    expect(layer.count).toBeLessThan(NEST_BUBBLES);
    expect(version()).toBeGreaterThan(moved);
    layer.update(undefined, 0);
    expect(layer.count).toBe(0);
    layer.update(nest({ x: 0.2 }), 0);
    expect(layer.count).toBe(NEST_BUBBLES);
    expect(layer.object.visible).toBe(true);
    layer.dispose();
  });
});
