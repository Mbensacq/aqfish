import { afterEach, describe, expect, it } from 'vitest';

import { CORYDORA, GUPPY, KOI, NEON, speciesVariants } from '../sim/species';
import { createFishGeometry, FINE_FACTOR, fineTemplate } from './fish-geometry';
import { SILHOUETTES } from './fish-model';
import { FINE_QUALITY, setRenderQuality, SIMPLE_QUALITY } from './render-quality';

const vertices = (geometry: ReturnType<typeof createFishGeometry>) =>
  geometry.getAttribute('position').count;

describe('createFishGeometry selon la qualité', () => {
  afterEach(() => setRenderQuality(SIMPLE_QUALITY));

  it('rendu simple : gabarits dessinés à la main pour toutes les espèces', () => {
    setRenderQuality(SIMPLE_QUALITY);
    expect(fineTemplate(NEON, NEON.silhouette)).toBeNull();
    expect(fineTemplate(KOI, KOI.silhouette)).toBeNull();
  });

  it('qualité fine : néon, guppy mâle et koï générés à finesse ×3', () => {
    setRenderQuality(FINE_QUALITY);
    const neon = fineTemplate(NEON, NEON.silhouette);
    expect(neon?.template.body[0].length).toBe(
      SILHOUETTES[NEON.silhouette].body[0].length * FINE_FACTOR,
    );
    expect(fineTemplate(GUPPY, 'guppy-male')).not.toBeNull();
    for (const variant of speciesVariants(KOI)) {
      expect(fineTemplate(KOI, variant.silhouette)).not.toBeNull();
    }
    // Rastérisé une fois : même objet au second appel.
    expect(fineTemplate(NEON, NEON.silhouette)).toBe(neon);
  });

  it('qualité fine : les espèces sans forme gardent leur gabarit', () => {
    setRenderQuality(FINE_QUALITY);
    expect(fineTemplate(CORYDORA, CORYDORA.silhouette)).toBeNull();
    expect(fineTemplate(GUPPY, GUPPY.silhouette)).toBeNull();
    const fine = vertices(createFishGeometry(CORYDORA, 'body'));
    setRenderQuality(SIMPLE_QUALITY);
    expect(vertices(createFishGeometry(CORYDORA, 'body'))).toBe(fine);
  });

  it('qualité fine : plus de détail pour le néon, même longueur de corps', () => {
    setRenderQuality(SIMPLE_QUALITY);
    const simple = createFishGeometry(NEON, 'body');
    setRenderQuality(FINE_QUALITY);
    const fine = createFishGeometry(NEON, 'body');
    expect(vertices(fine)).toBeGreaterThan(vertices(simple) * 2);
    simple.computeBoundingBox();
    fine.computeBoundingBox();
    const length = (g: typeof simple) => g.boundingBox!.max.x - g.boundingBox!.min.x;
    expect(length(fine) / length(simple)).toBeGreaterThan(0.9);
    expect(length(fine) / length(simple)).toBeLessThan(1.1);
    expect(vertices(createFishGeometry(NEON, 'tail'))).toBeGreaterThan(0);
  });
});
