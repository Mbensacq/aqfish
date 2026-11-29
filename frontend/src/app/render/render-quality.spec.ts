import { describe, expect, it, vi } from 'vitest';

import {
  ADAPTIVE_THRESHOLDS,
  AdaptivePixel,
  displayedPixelSize,
  usesDirectRender,
  FINE_QUALITY,
  observeFrame,
  onLowCapacitySuggestion,
  renderQuality,
  setRenderQuality,
  SIMPLE_QUALITY,
} from './render-quality';

/** Images à `fps` pendant `seconds`, à partir de `start` (ms) ; renvoie le dernier instant. */
function frames(
  monitor: AdaptivePixel,
  size: 1 | 2 | 3,
  fps: number,
  seconds: number,
  start = 0,
): { last: number; steps: ReturnType<AdaptivePixel['observe']>[] } {
  const dt = 1000 / fps;
  const steps = [];
  let t = start;
  for (let i = start === 0 ? 0 : 1; i <= Math.round(seconds * fps); i++) {
    t = start + i * dt;
    steps.push(monitor.observe(t, size));
  }
  return { last: t, steps: steps.filter((s) => s.pixelSize !== null || s.suggestLowCapacity) };
}

describe('AdaptivePixel', () => {
  it('ne change rien tant que l’image est fluide', () => {
    expect(frames(new AdaptivePixel(), 1, 60, 30).steps).toEqual([]);
  });

  it('grossit le pixel d’un cran après quelques secondes sous le seuil', () => {
    const monitor = new AdaptivePixel();
    const slow = ADAPTIVE_THRESHOLDS.slowFps / 2;
    const short = frames(monitor, 1, slow, ADAPTIVE_THRESHOLDS.slowSeconds - 0.5);
    expect(short.steps).toEqual([]);
    const more = frames(monitor, 1, slow, 1, short.last);
    expect(more.steps).toEqual([{ pixelSize: 2, suggestLowCapacity: false }]);
  });

  it('une image fluide remet la mesure à zéro', () => {
    const monitor = new AdaptivePixel();
    const slow = frames(monitor, 1, 10, ADAPTIVE_THRESHOLDS.slowSeconds - 0.5);
    monitor.observe(slow.last + 10, 1);
    expect(frames(monitor, 1, 10, 1, slow.last + 10).steps).toEqual([]);
  });

  it('ignore les longues pauses (onglet masqué)', () => {
    const monitor = new AdaptivePixel();
    let t = 0;
    for (let i = 0; i < 40; i++) {
      t += ADAPTIVE_THRESHOLDS.gapMs + 1;
      expect(monitor.observe(t, 1)).toEqual({ pixelSize: null, suggestLowCapacity: false });
    }
  });

  it('au pixel le plus gros, propose une seule fois le mode faible capacité', () => {
    const monitor = new AdaptivePixel();
    const first = frames(monitor, 3, 10, ADAPTIVE_THRESHOLDS.suggestSeconds + 1);
    expect(first.steps).toEqual([{ pixelSize: null, suggestLowCapacity: true }]);
    expect(frames(monitor, 3, 10, 30, first.last).steps).toEqual([]);
  });
});

describe('qualité de rendu', () => {
  it('vaut le rendu simple par défaut (tests et captures)', () => {
    setRenderQuality(SIMPLE_QUALITY);
    expect(renderQuality()).toEqual({
      fishDetail: 'simple',
      pixelSize: 3,
      adaptive: false,
      paletteAlways: false,
    });
  });

  it('observeFrame n’adapte que si la qualité l’autorise, puis prévient une fois', () => {
    const listener = vi.fn();
    onLowCapacitySuggestion(listener);
    setRenderQuality(SIMPLE_QUALITY);
    for (let t = 0; t < 20_000; t += 100) {
      observeFrame(t);
    }
    expect(renderQuality().pixelSize).toBe(3);
    expect(listener).not.toHaveBeenCalled();

    setRenderQuality(FINE_QUALITY);
    for (let t = 0; t < 30_000; t += 100) {
      observeFrame(t);
    }
    expect(renderQuality().pixelSize).toBe(3);
    expect(renderQuality().fishDetail).toBe('fin');
    expect(listener).toHaveBeenCalledOnce();
    onLowCapacitySuggestion(null);
    setRenderQuality(SIMPLE_QUALITY);
  });

  it('rendu simple : « aucun » rend sans palette, la taille du pixel ne dépend pas du filtre', () => {
    setRenderQuality(SIMPLE_QUALITY);
    expect(usesDirectRender('aucun')).toBe(true);
    expect(usesDirectRender('pixel')).toBe(false);
    expect(displayedPixelSize('pixel')).toBe(3);
    expect(displayedPixelSize('aucun')).toBe(3);
  });

  it('qualité fine : palette toujours, « Pixel art » donne les gros pixels (ADR 0195)', () => {
    setRenderQuality(FINE_QUALITY);
    expect(usesDirectRender('aucun')).toBe(false);
    expect(displayedPixelSize('aucun')).toBe(1);
    expect(displayedPixelSize('pixel')).toBe(3);
    setRenderQuality({ ...FINE_QUALITY, pixelSize: 2 });
    expect(displayedPixelSize('aucun')).toBe(2);
    setRenderQuality(SIMPLE_QUALITY);
  });
});
