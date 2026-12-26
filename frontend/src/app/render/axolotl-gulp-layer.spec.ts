import type { InstancedMesh, MeshBasicMaterial } from 'three';

import {
  GULP_MOUTH_SECONDS,
  GULP_RISE_SECONDS,
  NEWT_GULP_TIMING,
  scheduledGulpAt,
  type GulpMoment,
} from '../sim/axolotl-gulp';
import { environmentWater } from '../sim/environment';
import { SPECIES, type SpeciesId } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import type { BehaviorFrame } from './fish-layer';
import { AxolotlGulpLayer } from './axolotl-gulp-layer';

const SURFACE = environmentWater('eaufroide').maxY;
const HALF = SPECIES.axolotl.bodyLength / 2;
const SEED = 42;

/** Animal tête en haut, museau au contact de la surface. */
function animal(species: SpeciesId, id: number, y = SURFACE - HALF * Math.sin(1.1)): Fish {
  return {
    id,
    kind: 'fish',
    species,
    x: 0,
    y,
    z: 0,
    yaw: 0,
    pitch: 1.1,
    speed: SPECIES[species].minSpeed,
    turn: 0,
    pitchTarget: 1.1,
    phase: 0,
    ascent: 0,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: 0,
    py: y,
    pz: 0,
    pyaw: 0,
    ppitch: 1.1,
    pphase: 0,
  };
}

function frame(time: number): BehaviorFrame {
  return { time, landedFood: false, motion: 1, surfaceRipples: undefined, surfaceY: SURFACE };
}

/** Premier début de bouffée de l'individu `id` (pas de 0,5 s). */
function firstStart(id: number): number {
  const moment: GulpMoment = { stage: 'aucune', elapsed: 0 };
  for (let t = 0; ; t += 0.5) {
    if (scheduledGulpAt(SEED, id, t, moment).stage === 'montee') {
      return t - moment.elapsed;
    }
  }
}

describe('render/axolotl-gulp-layer : bouffée d’air de l’axolotl (#1378)', () => {
  const start = firstStart(1);
  const mouthTime = start + GULP_RISE_SECONDS + GULP_MOUTH_SECONDS / 2;
  const bubbleTime = start + GULP_RISE_SECONDS + GULP_MOUTH_SECONDS + 1;

  it('bouche ouverte à la gobée, bulle au début de la descente, rien ailleurs', () => {
    const layer = new AxolotlGulpLayer(SURFACE);
    layer.update([animal('axolotl', 1)], 1, SEED, frame(mouthTime));
    expect(layer.counts).toEqual({ mouths: 1, bubbles: 0 });
    layer.update([animal('axolotl', 1, SURFACE - HALF)], 1, SEED, frame(bubbleTime));
    expect(layer.counts).toEqual({ mouths: 0, bubbles: 1 });
    layer.update([animal('axolotl', 1)], 1, SEED, frame(start - 1));
    expect(layer.counts).toEqual({ mouths: 0, bubbles: 0 });
    layer.dispose();
  });

  it('aucune bouche loin de la surface, pour une autre espèce, sans temps des gestes', () => {
    const layer = new AxolotlGulpLayer(SURFACE);
    layer.update([animal('axolotl', 1, SURFACE - 0.1)], 1, SEED, frame(mouthTime));
    expect(layer.counts.mouths).toBe(0);
    layer.update([animal('crevette', 1)], 1, SEED, frame(mouthTime));
    expect(layer.counts.mouths).toBe(0);
    layer.update([animal('axolotl', 1)], 1, SEED, null);
    expect(layer.counts.mouths).toBe(0);
    layer.dispose();
  });

  it('triton qui respire (#1393) : bouche ouverte à sa propre gobée, jamais de bulle', () => {
    const layer = new AxolotlGulpLayer(SURFACE);
    const { rise, mouth } = NEWT_GULP_TIMING;
    layer.update([animal('triton', 1, SURFACE)], 1, SEED, frame(start + rise + mouth / 2));
    expect(layer.counts).toEqual({ mouths: 1, bubbles: 0 });
    layer.update([animal('triton', 1, SURFACE)], 1, SEED, frame(start + rise + mouth + 0.5));
    expect(layer.counts).toEqual({ mouths: 0, bubbles: 0 });
    layer.dispose();
  });

  it('« Réduire les mouvements » coupe le geste ; la bulle reste sous la surface', () => {
    const layer = new AxolotlGulpLayer(SURFACE);
    layer.update([animal('axolotl', 1, SURFACE - HALF)], 1, SEED, frame(bubbleTime));
    const bubbles = layer.object.children[1] as InstancedMesh;
    const matrix = bubbles.instanceMatrix.array;
    expect(matrix[13]).toBeLessThan(SURFACE);
    layer.setEnabled(false);
    expect(layer.counts).toEqual({ mouths: 0, bubbles: 0 });
    layer.update([animal('axolotl', 1)], 1, SEED, frame(mouthTime));
    expect(layer.counts.mouths).toBe(0);
    layer.dispose();
  });

  it('luminosité : couleurs assombries puis rétablies', () => {
    const layer = new AxolotlGulpLayer(SURFACE);
    const mouth = (layer.object.children[0] as InstancedMesh).material as MeshBasicMaterial;
    const before = mouth.color.clone();
    layer.setBrightness(0.5);
    expect(mouth.color.r).toBeCloseTo(before.r * 0.5, 12);
    layer.setBrightness(1);
    expect(mouth.color.equals(before)).toBe(true);
    layer.dispose();
  });
});
