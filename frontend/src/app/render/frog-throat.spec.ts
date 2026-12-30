import { Matrix4, Quaternion, Vector3 } from 'three';

import { environmentWater } from '../sim/environment';
import { SPECIES, type SpeciesId } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import type { BehaviorFrame } from './fish-pose';
import {
  THROAT_AFTER_HOP,
  THROAT_BOOST,
  THROAT_DIVE_DEPTH,
  THROAT_RATE,
  throatBeats,
  throatRate,
  throatSwell,
} from './frog-throat';
import { FROG_THROAT_CAPACITY, FrogThroatLayer } from './frog-throat-layer';

const SURFACE = environmentWater('paludarium').maxY;
const SEED = 42;

function animal(
  id: number,
  y = SURFACE + 0.02,
  ascent = 0,
  species: SpeciesId = 'grenouille',
): Fish {
  return {
    id,
    kind: 'fish',
    species,
    x: 0,
    y,
    z: 0,
    yaw: 0,
    pitch: 0,
    speed: SPECIES[species].minSpeed,
    turn: 0,
    pitchTarget: 0,
    phase: 0,
    ascent,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: 0,
    py: y,
    pz: 0,
    pyaw: 0,
    ppitch: 0,
    pphase: 0,
  };
}

function frame(time: number): BehaviorFrame {
  return { time, landedFood: false, motion: 1, surfaceRipples: undefined, surfaceY: SURFACE };
}

/** Hauteur de la gorge `slot` (échelle Y de sa matrice). */
function throatHeight(layer: FrogThroatLayer, slot = 0): number {
  const scale = new Vector3();
  layer.matrixAt(slot, new Matrix4()).decompose(new Vector3(), new Quaternion(), scale);
  return scale.y;
}

describe('render/frog-throat : battement de la gorge de la grenouille (#1379)', () => {
  it('au repos, environ un battement par seconde ; plus rapide après un saut, puis de retour', () => {
    expect(throatRate(Infinity)).toBe(THROAT_RATE);
    expect(THROAT_RATE).toBeGreaterThanOrEqual(0.7);
    expect(THROAT_RATE).toBeLessThanOrEqual(1.5);
    expect(throatRate(0)).toBeCloseTo(THROAT_RATE * (1 + THROAT_BOOST), 12);
    for (const s of [0, 1, 2.5, 4.9]) {
      expect(throatRate(s)).toBeGreaterThan(THROAT_RATE);
    }
    expect(throatRate(1)).toBeGreaterThan(throatRate(3));
    expect(throatRate(THROAT_AFTER_HOP)).toBe(THROAT_RATE);
    expect(throatRate(60)).toBe(THROAT_RATE);
    // Durée négative (temps revenu en arrière) : pas d'accélération.
    expect(throatRate(-1)).toBe(THROAT_RATE);
  });

  it('gonflement borné dans [0, 1] et périodique au rythme de repos', () => {
    const period = 1 / THROAT_RATE;
    for (let t = 0; t < 20; t += 0.137) {
      for (const s of [Infinity, 0, 2, 7]) {
        const swell = throatSwell(t, s, SEED, 3);
        expect(swell).toBeGreaterThanOrEqual(0);
        expect(swell).toBeLessThanOrEqual(1);
      }
      expect(throatSwell(t + period, Infinity, SEED, 3)).toBeCloseTo(
        throatSwell(t, Infinity, SEED, 3),
        9,
      );
      // Passé l'accélération, de nouveau périodique (phase décalée d'une avance constante).
      expect(throatSwell(t + period, 9, SEED, 3)).toBeCloseTo(throatSwell(t, 9, SEED, 3), 9);
    }
    // Il bat vraiment : gonflée et à plat au cours d'une période.
    const samples = Array.from({ length: 50 }, (_, i) => throatSwell(i / 50, Infinity, SEED, 3));
    expect(Math.max(...samples)).toBeGreaterThan(0.95);
    expect(Math.min(...samples)).toBeLessThan(0.05);
  });

  it('plus de battements dans les 5 s qui suivent un saut, sans saut de phase', () => {
    // Nombre de cycles pendant les 5 s : 5 × (1 + BOOST / 2) au lieu de 5.
    const cycles = (s: number): number => THROAT_RATE * (s + THROAT_BOOST * (s - (s * s) / 10));
    expect(cycles(THROAT_AFTER_HOP)).toBeGreaterThan(THROAT_AFTER_HOP * THROAT_RATE + 1);
    // Continuité : sur un pas d'image, le gonflement varie peu, accélération ou non.
    const dt = 1 / 60;
    for (let s = 0; s < 8; s += dt) {
      const a = throatSwell(100 + s, s, SEED, 1);
      const b = throatSwell(100 + s + dt, s + dt, SEED, 1);
      expect(Math.abs(b - a)).toBeLessThan(0.2);
    }
  });

  it('décalé d’une grenouille à l’autre, déterministe', () => {
    expect(throatSwell(1.3, Infinity, SEED, 1)).not.toBeCloseTo(
      throatSwell(1.3, Infinity, SEED, 2),
      3,
    );
    expect(throatSwell(1.3, Infinity, SEED, 1)).toBe(throatSwell(1.3, Infinity, SEED, 1));
  });

  it('bat à terre et en flottant ; ni en saut, ni en plongée, ni pour une autre espèce', () => {
    expect(throatBeats(animal(1), SURFACE)).toBe(true);
    expect(
      throatBeats(animal(1, SURFACE - SPECIES.grenouille.amphibian!.floatDepth), SURFACE),
    ).toBe(true);
    expect(throatBeats(animal(1, SURFACE + 0.05, 0.3), SURFACE)).toBe(false);
    expect(throatBeats(animal(1, SURFACE - THROAT_DIVE_DEPTH - 0.01), SURFACE)).toBe(false);
    expect(throatBeats(animal(1, SURFACE + 0.02, 0, 'triton'), SURFACE)).toBe(false);
  });
});

describe('render/frog-throat-layer : gorge sous la tête (#1379)', () => {
  it('une gorge par grenouille au repos, dont la taille change avec le temps', () => {
    const layer = new FrogThroatLayer(SURFACE);
    const heights: number[] = [];
    for (let i = 0; i < 10; i++) {
      layer.update([animal(1)], 1, SEED, frame(10 + i / 10));
      expect(layer.count).toBe(1);
      heights.push(throatHeight(layer));
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.5 * Math.max(...heights));
    layer.dispose();
  });

  it('aucune gorge pour un corps, en plongée, en saut, sans temps des gestes, mouvements réduits', () => {
    const layer = new FrogThroatLayer(SURFACE);
    // Les corps (`World.dead`) ne sont pas passés à la couche : liste des vivants vide.
    layer.update([], 1, SEED, frame(10));
    expect(layer.count).toBe(0);
    layer.update([animal(1, SURFACE - 0.05)], 1, SEED, frame(10));
    expect(layer.count).toBe(0);
    layer.update([animal(1, SURFACE + 0.05, 0.2)], 1, SEED, frame(10));
    expect(layer.count).toBe(0);
    layer.update([animal(1)], 1, SEED, null);
    expect(layer.count).toBe(0);
    layer.setEnabled(false);
    layer.update([animal(1)], 1, SEED, frame(10));
    expect(layer.count).toBe(0);
    layer.setEnabled(true);
    layer.update([animal(1)], 1, SEED, frame(10));
    expect(layer.count).toBe(1);
    layer.dispose();
  });

  it('après un saut vu par la couche, le battement s’accélère', () => {
    const layer = new FrogThroatLayer(SURFACE);
    const calm = new FrogThroatLayer(SURFACE);
    layer.update([animal(1, SURFACE + 0.05, 0.1)], 1, SEED, frame(50));
    // Une image après l'atterrissage : même gonflement qu'au repos (phase continue)…
    const t = 50.5;
    layer.update([animal(1)], 1, SEED, frame(t));
    calm.update([animal(1)], 1, SEED, frame(t));
    expect(layer.count).toBe(1);
    const expected = throatSwell(t, t - 50, SEED, 1);
    expect(expected).not.toBeCloseTo(throatSwell(t, Infinity, SEED, 1), 3);
    expect(throatHeight(layer)).not.toBeCloseTo(throatHeight(calm), 6);
    // Temps revenu avant le saut (capture rejouée) : rythme de repos.
    layer.update([animal(1)], 1, SEED, frame(20));
    calm.update([animal(1)], 1, SEED, frame(20));
    expect(throatHeight(layer)).toBeCloseTo(throatHeight(calm), 9);
    layer.dispose();
    calm.dispose();
  });

  it('oublie le saut d’une grenouille absente de la liste (morte ou retirée, #1387)', () => {
    const layer = new FrogThroatLayer(SURFACE);
    layer.update(
      [animal(1, SURFACE + 0.05, 0.1), animal(2, SURFACE + 0.05, 0.1)],
      1,
      SEED,
      frame(5),
    );
    expect(layer.rememberedHops).toBe(2);
    layer.update([animal(2)], 1, SEED, frame(5.5));
    expect(layer.rememberedHops).toBe(1);
    // Sans temps des gestes, la liste passée est vide (`NO_FISH`) : plus rien n'est retenu.
    layer.update([], 1, SEED, null);
    expect(layer.rememberedHops).toBe(0);
    layer.dispose();
  });

  it(`au plus ${FROG_THROAT_CAPACITY} gorges`, () => {
    const layer = new FrogThroatLayer(SURFACE);
    const frogs = Array.from({ length: FROG_THROAT_CAPACITY + 2 }, (_, i) => animal(i + 1));
    layer.update(frogs, 1, SEED, frame(3));
    expect(layer.count).toBe(FROG_THROAT_CAPACITY);
    layer.update([], 1, SEED, frame(3));
    expect(layer.count).toBe(0);
    layer.setBrightness(0.5);
    layer.setBrightness(Number.NaN);
    layer.dispose();
  });
});
