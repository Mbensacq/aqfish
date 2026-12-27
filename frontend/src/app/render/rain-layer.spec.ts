import { Color, LineSegments, type LineBasicMaterial } from 'three';

import { CAMERA_PRESETS } from '../core/camera-preset/camera-preset';
import { environmentWater, POND_DIMENSIONS } from '../sim/environment';
import {
  createRainBuffer,
  fillRain,
  RAIN_START_HEIGHT,
  RAIN_STREAK_LENGTH,
  RIPPLE_DURATION,
  RIPPLE_RING_GAP,
  rippleRadius,
} from '../sim/rain';
import { BUBBLE_RENDER_ORDER } from './bubble-layer';
import { cameraPresetPose, type Vec3 } from './camera-presets';
import { DECOR_RENDER_ORDER } from './decor-layer';
import { PALETTE_COLORS } from './palette';
import { rainGround, rainGroundAlpha } from './rain-ground';
import {
  isObliqueView,
  obliqueWeight,
  RAIN_DROP_COLOR,
  RAIN_DROP_RENDER_ORDER,
  RAIN_FADE_BOTTOM,
  RAIN_FADE_TOP,
  RAIN_OBLIQUE_FADE_SIN,
  rainDropAlpha,
  RainLayer,
  RIPPLE_LIFT,
  RIPPLE_OBLIQUE_MAX_SIN,
  RIPPLE_OBLIQUE_MIN_SIN,
  RIPPLE_OLD_COLOR,
  RIPPLE_RENDER_ORDER,
  RIPPLE_SEGMENTS,
  RIPPLE_YOUNG_COLOR,
} from './rain-layer';
import { SURFACE_RENDER_ORDER } from './water-light';

const WATER = environmentWater('bassin');

function lines(layer: RainLayer): { drops: LineSegments; ripples: LineSegments } {
  const all = layer.object.children.filter((c): c is LineSegments => c instanceof LineSegments);
  return {
    drops: all.find((c) => c.name === 'pluie-gouttes')!,
    ripples: all.find((c) => c.name === 'pluie-ronds')!,
  };
}

describe('RainLayer (#106)', () => {
  it('couleurs de la palette, ordres de rendu : ronds avant les nénuphars, gouttes en dernier', () => {
    for (const color of [RAIN_DROP_COLOR, RIPPLE_YOUNG_COLOR, RIPPLE_OLD_COLOR]) {
      expect(PALETTE_COLORS).toContain(color);
    }
    const layer = new RainLayer(WATER);
    const { drops, ripples } = lines(layer);
    expect(ripples.renderOrder).toBe(RIPPLE_RENDER_ORDER);
    expect(drops.renderOrder).toBe(RAIN_DROP_RENDER_ORDER);
    expect(RIPPLE_RENDER_ORDER).toBeGreaterThan(SURFACE_RENDER_ORDER);
    expect(RIPPLE_RENDER_ORDER).toBeLessThan(DECOR_RENDER_ORDER);
    expect(RAIN_DROP_RENDER_ORDER).toBeGreaterThan(BUBBLE_RENDER_ORDER);
    expect('#' + (drops.material as LineBasicMaterial).color.getHexString()).toBe(RAIN_DROP_COLOR);
    layer.dispose();
  });

  it('désactivée par défaut : invisible, rien de posé', () => {
    const layer = new RainLayer(WATER);
    layer.setSeed(42);
    layer.update(10);
    expect(layer.isEnabled).toBe(false);
    expect(layer.object.visible).toBe(false);
    expect(layer.dropCount).toBe(0);
    expect(layer.rippleCount).toBe(0);
    layer.dispose();
  });

  it('reprend exactement les gouttes et les ronds de la simulation', () => {
    const layer = new RainLayer(WATER);
    layer.setSeed(42);
    layer.setEnabled(true);
    layer.update(12.34);
    const expected = createRainBuffer();
    fillRain(42, 12.34, WATER, expected);
    expect(layer.object.visible).toBe(true);
    expect(layer.dropCount).toBe(expected.dropCount);
    expect(layer.rippleCount).toBe(expected.rippleCount);
    const { drops, ripples } = lines(layer);
    expect(drops.geometry.drawRange.count).toBe(2 * expected.dropCount);
    // Premier trait : de la goutte vers le haut, à la verticale.
    const d = drops.geometry.getAttribute('position').array;
    expect(d[0]).toBe(Math.fround(expected.drops[0]));
    expect(d[1]).toBe(Math.fround(expected.drops[1]));
    expect(d[3]).toBe(d[0]);
    expect(d[4]).toBeCloseTo(expected.drops[1] + RAIN_STREAK_LENGTH, 5);
    // Ronds : un ou deux cercles par impact, selon le rayon.
    let rings = 0;
    for (let i = 0; i < expected.rippleCount; i++) {
      const outer = rippleRadius(expected.ripples[3 * i + 2]);
      rings += outer > 0 ? 1 : 0;
      rings += outer - RIPPLE_RING_GAP > 0 ? 1 : 0;
    }
    expect(layer.ringCount).toBe(rings);
    expect(ripples.geometry.drawRange.count).toBe(rings * 2 * RIPPLE_SEGMENTS);
    layer.dispose();
  });

  it('premier cercle : centré sur l’impact, au rayon du rond, juste au-dessus de la surface', () => {
    const layer = new RainLayer(WATER);
    layer.setSeed(3);
    layer.setEnabled(true);
    layer.update(20);
    const expected = createRainBuffer();
    fillRain(3, 20, WATER, expected);
    const [x, z, age] = expected.ripples.subarray(0, 3);
    const radius = rippleRadius(age);
    const p = lines(layer).ripples.geometry.getAttribute('position').array;
    // Sommet 0 du cercle : angle 0, donc (x + r, y, z).
    expect(p[0]).toBeCloseTo(x + radius, 5);
    expect(p[1]).toBeCloseTo(WATER.maxY + RIPPLE_LIFT, 5);
    expect(p[2]).toBeCloseTo(z, 5);
    // Tous les sommets du premier cercle à la distance r du centre.
    for (let v = 0; v < 2 * RIPPLE_SEGMENTS; v++) {
      expect(Math.hypot(p[3 * v] - x, p[3 * v + 2] - z)).toBeCloseTo(radius, 5);
    }
    // Couleur : claire dans la première moitié de la vie, puis plus sombre.
    const c = lines(layer).ripples.geometry.getAttribute('color').array;
    const hex = age < RIPPLE_DURATION / 2 ? RIPPLE_YOUNG_COLOR : RIPPLE_OLD_COLOR;
    expect(c[0]).toBeCloseTo(new Color(hex).r, 5);
    layer.dispose();
  });

  it('sans allocation : mêmes tableaux d’une image à l’autre ; coupée, plus rien', () => {
    const layer = new RainLayer(WATER);
    layer.setSeed(7);
    layer.setEnabled(true);
    const { drops, ripples } = lines(layer);
    const arrays = [drops, ripples].map((l) => l.geometry.getAttribute('position').array);
    for (const t of [0, 1, 5.5, 300]) {
      layer.update(t);
    }
    expect([drops, ripples].map((l) => l.geometry.getAttribute('position').array)).toEqual(arrays);
    expect(layer.rippleCount).toBeGreaterThan(0);
    layer.setEnabled(false);
    expect(layer.object.visible).toBe(false);
    expect(layer.dropCount).toBe(0);
    expect(drops.geometry.drawRange.count).toBe(0);
    expect(ripples.geometry.drawRange.count).toBe(0);
    layer.dispose();
  });

  it('luminosité : couleurs exactes à 1, assombries la nuit, valeur invalide ignorée', () => {
    const layer = new RainLayer(WATER);
    const { drops, ripples } = lines(layer);
    layer.setBrightness(1);
    expect('#' + (drops.material as LineBasicMaterial).color.getHexString()).toBe(RAIN_DROP_COLOR);
    expect((ripples.material as LineBasicMaterial).color.r).toBe(1);
    layer.setBrightness(0.6);
    expect(layer.brightness).toBe(0.6);
    expect((ripples.material as LineBasicMaterial).color.g).toBeCloseTo(0.6, 12);
    layer.setBrightness(Number.NaN);
    layer.setBrightness(-1);
    expect(layer.brightness).toBe(0.6);
    layer.dispose();
  });
});

describe('RainLayer : lisibilité en trois-quarts (#125)', () => {
  it('fondu des gouttes : nul en haut, plein en bas, linéaire entre les deux', () => {
    expect(rainDropAlpha(RAIN_FADE_TOP)).toBe(0);
    expect(rainDropAlpha(RAIN_START_HEIGHT)).toBe(0);
    expect(rainDropAlpha(RAIN_START_HEIGHT + RAIN_STREAK_LENGTH)).toBe(0);
    expect(rainDropAlpha(RAIN_FADE_BOTTOM)).toBe(1);
    expect(rainDropAlpha(0)).toBe(1);
    expect(rainDropAlpha(-1)).toBe(1);
    expect(rainDropAlpha((RAIN_FADE_TOP + RAIN_FADE_BOTTOM) / 2)).toBeCloseTo(0.5, 12);
    expect(rainDropAlpha(Number.NaN)).toBe(0);
    expect(rainDropAlpha(Number.POSITIVE_INFINITY)).toBe(0);
    expect(rainDropAlpha(Number.NEGATIVE_INFINITY)).toBe(1);
    // Le fondu commence sous la naissance des gouttes et finit au-dessus de la surface.
    expect(RAIN_FADE_TOP).toBeLessThan(RAIN_START_HEIGHT);
    expect(RAIN_FADE_BOTTOM).toBeGreaterThan(0);
    expect(RAIN_FADE_BOTTOM).toBeLessThan(RAIN_FADE_TOP);
  });

  it('opacité par sommet : le haut du trait jamais plus opaque que le bas', () => {
    const layer = new RainLayer(WATER);
    layer.setSeed(42);
    layer.setEnabled(true);
    layer.update(12.34);
    const expected = createRainBuffer();
    fillRain(42, 12.34, WATER, expected);
    const { drops } = lines(layer);
    const colors = drops.geometry.getAttribute('color');
    expect(colors.itemSize).toBe(4);
    expect((drops.material as LineBasicMaterial).vertexColors).toBe(true);
    expect((drops.material as LineBasicMaterial).depthWrite).toBe(false);
    for (let i = 0; i < expected.dropCount; i++) {
      const height = expected.drops[3 * i + 1] - WATER.maxY;
      const bottom = colors.getW(2 * i);
      const top = colors.getW(2 * i + 1);
      expect(bottom).toBeCloseTo(rainDropAlpha(height), 6);
      expect(top).toBeCloseTo(rainDropAlpha(height + RAIN_STREAK_LENGTH), 6);
      expect(top).toBeLessThanOrEqual(bottom);
      // Teinte blanche : la couleur vient du matériau (palette, luminosité).
      expect([colors.getX(2 * i), colors.getY(2 * i), colors.getZ(2 * i)]).toEqual([1, 1, 1]);
    }
    layer.dispose();
  });

  it('vue de biais : seulement entre les deux sinus d’élévation', () => {
    const target: [number, number, number] = [0, 0, 0];
    const at = (sin: number): [number, number, number] => [Math.sqrt(1 - sin * sin), sin, 0];
    expect(isObliqueView(at(0.4), target)).toBe(true);
    expect(isObliqueView([0.75, 0.55, 1], target)).toBe(true); // trois-quarts
    expect(isObliqueView([0, 1, 1e-3], target)).toBe(false); // dessus
    expect(isObliqueView([0, 0, 1], target)).toBe(false); // face, à hauteur du bac
    expect(isObliqueView([0, -1, 0.3], target)).toBe(false); // dessous
    expect(isObliqueView(at(RIPPLE_OBLIQUE_MIN_SIN), target)).toBe(false);
    expect(isObliqueView(at(RIPPLE_OBLIQUE_MAX_SIN), target)).toBe(false);
    expect(isObliqueView([1, 2, 3], [1, 2, 3])).toBe(false);
    expect(isObliqueView([Number.NaN, 1, 1], target)).toBe(false);
    expect(isObliqueView([Number.POSITIVE_INFINITY, 1, 1], target)).toBe(false);
  });

  it('ronds de biais : rond extérieur seul, couleur la plus claire, tracé habituel masqué', () => {
    const layer = new RainLayer(WATER);
    layer.setSeed(3);
    layer.setEnabled(true);
    const all = layer.object.children.filter((c): c is LineSegments => c instanceof LineSegments);
    const oblique = all.find((c) => c.name === 'pluie-ronds-biais')!;
    const { ripples } = lines(layer);
    expect(oblique.renderOrder).toBe(RIPPLE_RENDER_ORDER);
    expect(oblique.visible).toBe(false);
    expect(ripples.visible).toBe(true);
    layer.update(20);
    const expected = createRainBuffer();
    fillRain(3, 20, WATER, expected);
    let outer = 0;
    for (let i = 0; i < expected.rippleCount; i++) {
      outer += rippleRadius(expected.ripples[3 * i + 2]) > 0 ? 1 : 0;
    }
    expect(oblique.geometry.drawRange.count).toBe(outer * 2 * RIPPLE_SEGMENTS);
    // Même premier cercle que le tracé habituel (rond extérieur du premier impact).
    const a = oblique.geometry.getAttribute('position').array;
    const b = ripples.geometry.getAttribute('position').array;
    expect(Array.from(a.slice(0, 6 * RIPPLE_SEGMENTS))).toEqual(
      Array.from(b.slice(0, 6 * RIPPLE_SEGMENTS)),
    );
    const material = oblique.material as LineBasicMaterial;
    expect('#' + material.color.getHexString()).toBe(RIPPLE_YOUNG_COLOR);
    layer.setView([0.75, 0.55, 1], [0, 0, 0]);
    expect(layer.obliqueView).toBe(true);
    expect(oblique.visible).toBe(true);
    expect(ripples.visible).toBe(false);
    layer.setBrightness(0.5);
    expect(material.color.r).toBeCloseTo(new Color(RIPPLE_YOUNG_COLOR).r * 0.5, 12);
    layer.setView([0, 1, 1e-3], [0, 0, 0]);
    expect(oblique.visible).toBe(false);
    expect(ripples.visible).toBe(true);
    layer.setEnabled(false);
    expect(oblique.geometry.drawRange.count).toBe(0);
    layer.dispose();
  });
});

describe('RainLayer : gouttes en trois-quarts (#128)', () => {
  const POSE = cameraPresetPose('three-quarter', POND_DIMENSIONS, 16 / 9);

  function rainAt(time: number): RainLayer {
    const layer = new RainLayer(WATER);
    layer.setSeed(42);
    layer.setEnabled(true);
    layer.update(time);
    return layer;
  }

  it('scène des captures : au moins 12 gouttes pleines, tout le trait à la même opacité', () => {
    const layer = rainAt(30);
    layer.setView(POSE.position, POSE.target);
    const { geometry } = lines(layer).drops;
    const colors = geometry.getAttribute('color');
    const total = layer.dropCount + layer.curtainDropCount;
    expect(geometry.drawRange.count).toBe(2 * total);
    let opaque = 0;
    for (let i = 0; i < total; i++) {
      expect(colors.getW(2 * i)).toBe(colors.getW(2 * i + 1));
      opaque += colors.getW(2 * i) === 1 ? 1 : 0;
    }
    expect(opaque).toBeGreaterThanOrEqual(12);
    layer.dispose();
  });

  it('retour de dessus sans avancer le temps : ni rideau, ni opacité de biais', () => {
    const layer = rainAt(30);
    const { geometry } = lines(layer).drops;
    const alphas = () =>
      Array.from({ length: geometry.drawRange.count }, (_, v) =>
        geometry.getAttribute('color').getW(v),
      );
    const before = alphas();
    layer.setView(POSE.position, POSE.target);
    expect(alphas()).not.toEqual(before);
    layer.setView([0, 3, 1e-3], [0, 0.2, 0]);
    expect(alphas()).toEqual(before);
    expect(before).toHaveLength(2 * layer.dropCount);
    layer.dispose();
  });

  it('pluie coupée : un changement de vue ne trace rien', () => {
    const layer = rainAt(30);
    layer.setEnabled(false);
    layer.setView(POSE.position, POSE.target);
    expect(layer.curtainDropCount).toBe(0);
    expect(lines(layer).drops.geometry.drawRange.count).toBe(0);
    layer.dispose();
  });
});

describe('RainLayer : fondu aux seuils de la vue de biais (#1417)', () => {
  const TARGET: Vec3 = [0, WATER.maxY, 0];
  const THRESHOLDS = [RIPPLE_OBLIQUE_MIN_SIN, RIPPLE_OBLIQUE_MAX_SIN];
  /** Caméra à 2 m de la cible, au sinus d'élévation `sin`. */
  const at = (sin: number): Vec3 => [0, WATER.maxY + 2 * sin, 2 * Math.sqrt(1 - sin * sin)];

  function rainAt(time: number): RainLayer {
    const layer = new RainLayer(WATER);
    layer.setSeed(42);
    layer.setEnabled(true);
    layer.update(time);
    return layer;
  }

  /** Opacité de chaque sommet de goutte, 0 pour ceux qui ne sont pas tracés. */
  function alphasFrom(layer: RainLayer, sin: number): number[] {
    layer.setView(at(sin), TARGET);
    const { geometry } = lines(layer).drops;
    const colors = geometry.getAttribute('color');
    return Array.from({ length: 2 * (layer.dropCount + layer.curtainDropCount) }, (_, v) =>
      v < geometry.drawRange.count ? colors.getW(v) : 0,
    );
  }

  const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

  it('poids : nul aux seuils et dehors, moitié au milieu du fondu, plein au cœur', () => {
    const half = RAIN_OBLIQUE_FADE_SIN / 2;
    for (const sin of [-1, 0, 0.1, 0.95, 1]) {
      expect(obliqueWeight(at(sin), TARGET)).toBe(0);
    }
    expect(obliqueWeight(at(RIPPLE_OBLIQUE_MIN_SIN + half), TARGET)).toBeCloseTo(0.5, 9);
    expect(obliqueWeight(at(RIPPLE_OBLIQUE_MAX_SIN - half), TARGET)).toBeCloseTo(0.5, 9);
    expect(obliqueWeight(at(0.55), TARGET)).toBe(1);
    expect(obliqueWeight(TARGET, TARGET)).toBe(0);
    expect(obliqueWeight([Number.NaN, 1, 1], TARGET)).toBe(0);
  });

  it('caméras préréglées : jamais dans une bande de fondu', () => {
    for (const preset of CAMERA_PRESETS) {
      for (const aspect of [0.5, 1, 16 / 9]) {
        const pose = cameraPresetPose(preset, POND_DIMENSIONS, aspect);
        expect([0, 1]).toContain(obliqueWeight(pose.position, pose.target));
      }
    }
  });

  it.each(THRESHOLDS)('seuil %f franchi : aucune goutte ne saute, rideau compris', (threshold) => {
    const layer = rainAt(30);
    const below = alphasFrom(layer, threshold - 1e-4);
    const above = alphasFrom(layer, threshold + 1e-4);
    expect(layer.curtainDropCount).toBeGreaterThan(0);
    const jumps = below.map((alpha, v) => Math.abs(alpha - above[v]));
    expect(Math.max(...jumps)).toBeLessThan(0.01);
    expect(Math.abs(sum(below) - sum(above))).toBeLessThan(0.1);
    layer.dispose();
  });

  it('au milieu du fondu : gouttes de l’eau à mi-chemin des deux tracés, rideau à moitié', () => {
    const layer = rainAt(30);
    const sin = RIPPLE_OBLIQUE_MAX_SIN - RAIN_OBLIQUE_FADE_SIN / 2;
    const alphas = alphasFrom(layer, sin);
    const positions = lines(layer).drops.geometry.getAttribute('position');
    const ground = rainGround(WATER);
    for (let i = 0; i < alphas.length / 2; i++) {
      const [x, bottom, z] = [positions.getX(2 * i), positions.getY(2 * i), positions.getZ(2 * i)];
      const top = positions.getY(2 * i + 1);
      const oblique = rainGroundAlpha(x, top, z, at(sin), ground);
      const usual = i < layer.dropCount ? rainDropAlpha(bottom - WATER.maxY) : 0;
      expect(alphas[2 * i]).toBeCloseTo((oblique + usual) / 2, 6);
    }
    layer.dispose();
  });
});
