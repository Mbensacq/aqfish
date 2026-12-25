import { BoxGeometry, RingGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { bareCube, positionsOnly } from './bare-geometry';

describe('bare-geometry', () => {
  it('cube : 36 sommets sans index, positions seules, côté 1 centré', () => {
    const cube = bareCube();
    expect(cube.index).toBeNull();
    expect(Object.keys(cube.attributes)).toEqual(['position']);
    expect(cube.getAttribute('position').count).toBe(36);
    cube.computeBoundingBox();
    expect(cube.boundingBox?.min.toArray()).toEqual([-0.5, -0.5, -0.5]);
    expect(cube.boundingBox?.max.toArray()).toEqual([0.5, 0.5, 0.5]);
  });

  it('libère la géométrie indexée source', () => {
    const box = new BoxGeometry(1, 1, 1);
    let disposed = false;
    box.addEventListener('dispose', () => {
      disposed = true;
    });
    positionsOnly(box);
    expect(disposed).toBe(true);
  });

  it('garde le nombre de triangles de la source (anneau)', () => {
    const ring = new RingGeometry(0.8, 1, 12);
    const triangles = (ring.index?.count ?? 0) / 3;
    const bare = positionsOnly(ring);
    expect(bare.getAttribute('position').count).toBe(triangles * 3);
    expect(bare.getAttribute('normal')).toBeUndefined();
  });
});
