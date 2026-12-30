import { Color, type Mesh, type ShaderMaterial, type Vector2 } from 'three';

import { DEFAULT_DECOR } from '../sim/decor';
import { ENVIRONMENTS, environmentById } from '../sim/environment';
import { DEFAULT_TANK, MAX_TANK } from '../sim/tank';
import { DecorLayer, OUTLINE_COLOR } from './decor-layer';
import { PALETTE_COLORS } from './palette';
import { LARGE_TANK_PLANT_OUTLINE_COLOR, plantOutlineColor } from './plant-outline';

describe('plantOutlineColor (#185)', () => {
  it('dimensions de départ de chaque environnement : contour ordinaire', () => {
    for (const environment of Object.values(ENVIRONMENTS)) {
      expect(plantOutlineColor(environment)).toBe(OUTLINE_COLOR);
    }
  });

  it('bac au plus grand : vert de la palette ; plus petit ou à peine plus grand : ordinaire', () => {
    const tropical = environmentById('tropical');
    const color = (dimensions: typeof DEFAULT_TANK) =>
      plantOutlineColor({ id: tropical.id, dimensions });
    expect(color(MAX_TANK)).toBe(LARGE_TANK_PLANT_OUTLINE_COLOR);
    expect(PALETTE_COLORS).toContain(LARGE_TANK_PLANT_OUTLINE_COLOR);
    expect(color({ width: 0.6, height: 0.5, depth: 0.3 })).toBe(OUTLINE_COLOR);
    expect(color({ ...DEFAULT_TANK, width: 1.4 })).toBe(OUTLINE_COLOR);
  });
});

describe('DecorLayer.setPlantOutline (#185)', () => {
  const plant = DEFAULT_DECOR.findIndex((item) => item.kind === 'plant');
  const rock = DEFAULT_DECOR.findIndex((item) => item.kind === 'rock');
  const outline = (layer: DecorLayer, n: number) =>
    (layer.object.children[n].children[0] as Mesh).material as ShaderMaterial;
  const colorOf = (material: ShaderMaterial) => material.uniforms['uColor'].value as Color;

  function greenLayer(): DecorLayer {
    const layer = new DecorLayer();
    layer.setPlantOutline(LARGE_TANK_PLANT_OUTLINE_COLOR);
    layer.setDecor(DEFAULT_DECOR);
    return layer;
  }

  it('seules les plantes prennent la couleur, à la résolution de la scène', () => {
    const layer = greenLayer();
    layer.setResolution(320, 180);
    const green = outline(layer, plant);
    expect(colorOf(green)).toEqual(new Color(LARGE_TANK_PLANT_OUTLINE_COLOR));
    expect((green.uniforms['uResolution'].value as Vector2).toArray()).toEqual([320, 180]);
    expect(colorOf(outline(layer, rock))).toEqual(new Color(OUTLINE_COLOR));
    layer.dispose();
  });

  it('couleur ordinaire : la matière du reste du décor', () => {
    const layer = greenLayer();
    layer.setPlantOutline(OUTLINE_COLOR);
    layer.setDecor(DEFAULT_DECOR);
    expect(outline(layer, plant)).toBe(outline(layer, rock));
    layer.dispose();
  });

  it('une plante désélectionnée retrouve son contour vert', () => {
    const layer = greenLayer();
    const green = outline(layer, plant);
    layer.setSelected(plant);
    expect(outline(layer, plant)).not.toBe(green);
    layer.setSelected(rock);
    expect(outline(layer, plant)).toBe(green);
    layer.dispose();
  });

  it('s’assombrit la nuit avec les plantes, le contour ordinaire non', () => {
    const layer = greenLayer();
    layer.setTint([0.5, 0.25, 1], 0.5);
    const base = new Color(LARGE_TANK_PLANT_OUTLINE_COLOR);
    const night = colorOf(outline(layer, plant));
    expect(night.r).toBeCloseTo(base.r * 0.25, 9);
    expect(night.g).toBeCloseTo(base.g * 0.125, 9);
    expect(night.b).toBeCloseTo(base.b * 0.5, 9);
    expect(colorOf(outline(layer, rock))).toEqual(new Color(OUTLINE_COLOR));
    layer.dispose();
  });

  it('libère sa matière', () => {
    const layer = greenLayer();
    let disposed = 0;
    outline(layer, plant).addEventListener('dispose', () => (disposed += 1));
    layer.dispose();
    expect(disposed).toBe(1);
  });
});
