import type { Camera, Scene, WebGLRenderTarget } from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { AquariumView, type AquariumRenderer } from './aquarium-view';
import { orbitDistanceLimits, panTargetRadius, tankCenter, type Vec3 } from './camera-presets';
import { FOLLOW_ZOOM } from './follow-camera';

/** Renderer qui compte ses appels (jsdom n'a pas WebGL). */
class CountingRenderer implements AquariumRenderer {
  calls = 0;
  setPixelRatio(): void {
    this.calls++;
  }
  setSize(): void {
    this.calls++;
  }
  setRenderTarget(target: WebGLRenderTarget | null): void {
    this.calls += target === null ? 1 : 2;
  }
  render(scene: Scene, camera: Camera): void {
    this.calls += scene === null || camera === null ? 0 : 1;
  }
  dispose(): void {
    this.calls++;
  }
}

function create(interactive: boolean): AquariumView {
  const view = new AquariumView({
    canvas: document.createElement('canvas'),
    rendererFactory: () => new CountingRenderer(),
    pixelRatio: 1,
    preset: 'three-quarter',
    interactive,
  });
  view.resize(640, 360);
  return view;
}

function controlsOf(view: AquariumView): OrbitControls {
  return (view as unknown as { controls: OrbitControls }).controls;
}

function distance(view: AquariumView): number {
  const p = view.cameraPosition();
  const t = view.cameraTarget();
  return Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]);
}

function direction(view: AquariumView): Vec3 {
  const p = view.cameraPosition();
  const t = view.cameraTarget();
  const d = distance(view);
  return [(p[0] - t[0]) / d, (p[1] - t[1]) / d, (p[2] - t[2]) / d];
}

/** Poisson près d'un coin du bac par défaut, hors de la borne du déplacement au clic droit. */
const CORNER: Vec3 = [0.5, 0.15, 0.2];

describe('Caméra qui suit un animal (#893)', () => {
  let view: AquariumView;
  afterEach(() => view.dispose());

  it('vue non interactive (capture, fond d’écran) : le suivi est refusé', () => {
    view = create(false);
    expect(view.cameras.startFollow()).toBe(false);
    expect(view.cameras.stepFollow(CORNER, 1 / 60, true)).toBe(false);
  });

  it('sans début de suivi : aucun pas, la caméra ne bouge pas', () => {
    view = create(true);
    const before = view.cameraPosition();
    expect(view.cameras.stepFollow(CORNER, 1 / 60, true)).toBe(false);
    expect(view.cameraPosition()).toEqual(before);
  });

  it('mouvements réduits : cadre centré sur l’animal dès la première image, même angle', () => {
    view = create(true);
    const angle = direction(view);
    const before = distance(view);
    expect(view.cameras.startFollow()).toBe(true);
    expect(view.cameras.stepFollow(CORNER, 1 / 60, false)).toBe(true);
    view.cameraTarget().forEach((c, i) => expect(c).toBeCloseTo(CORNER[i], 9));
    // Rapprochée, mais au-delà de la borne de zoom minimale.
    expect(distance(view)).toBeCloseTo(before * FOLLOW_ZOOM, 6);
    expect(distance(view)).toBeGreaterThan(orbitDistanceLimits(view.dimensions).min);
    direction(view).forEach((c, i) => expect(c).toBeCloseTo(angle[i], 6));
  });

  it('avec lissage : la cible rejoint l’animal en quelques images, sans saut', () => {
    view = create(true);
    view.cameras.startFollow();
    const start = view.cameraTarget();
    view.cameras.stepFollow(CORNER, 1 / 60, true);
    const first = view.cameraTarget();
    const jump = Math.hypot(first[0] - start[0], first[1] - start[1], first[2] - start[2]);
    expect(jump).toBeGreaterThan(0);
    expect(jump).toBeLessThan(0.1);
    for (let n = 0; n < 180; n++) {
      view.cameras.stepFollow(CORNER, 1 / 60, true);
    }
    view.cameraTarget().forEach((c, i) => expect(c).toBeCloseTo(CORNER[i], 3));
  });

  it('animal disparu (mort, retiré) : le suivi s’arrête, la caméra reste où elle est', () => {
    view = create(true);
    view.cameras.startFollow();
    view.cameras.stepFollow(CORNER, 1 / 60, false);
    const pose = view.cameraPosition();
    expect(view.cameras.stepFollow(null, 1 / 60, false)).toBe(false);
    expect(view.cameraPosition()).toEqual(pose);
    // Arrêté pour de bon : un animal revenu ne relance rien.
    expect(view.cameras.stepFollow(CORNER, 1 / 60, false)).toBe(false);
  });

  it('un geste à la souris (début de geste des contrôles) libère le suivi', () => {
    view = create(true);
    view.cameras.startFollow();
    view.cameras.stepFollow(CORNER, 1 / 60, false);
    controlsOf(view).dispatchEvent({ type: 'start' });
    expect(view.cameras.stepFollow(CORNER, 1 / 60, false)).toBe(false);
  });

  it('un préréglage libère le suivi et rend la borne du déplacement au clic droit', () => {
    view = create(true);
    view.cameras.startFollow();
    view.cameras.stepFollow(CORNER, 1 / 60, false);
    view.applyPreset('front');
    expect(view.cameras.stepFollow(CORNER, 1 / 60, false)).toBe(false);
    expect(controlsOf(view).maxTargetRadius).toBeCloseTo(panTargetRadius(view.dimensions), 9);
    view.cameraTarget().forEach((c, i) => expect(c).toBeCloseTo(tankCenter(view.dimensions)[i], 9));
  });

  it('arrêt du suivi : la cible garde sa place au prochain geste (pas de rappel au centre)', () => {
    view = create(true);
    view.cameras.startFollow();
    view.cameras.stepFollow(CORNER, 1 / 60, false);
    view.cameras.stepFollow(null, 0, false);
    const controls = controlsOf(view);
    const [cx, cy, cz] = tankCenter(view.dimensions);
    const offset = Math.hypot(CORNER[0] - cx, CORNER[1] - cy, CORNER[2] - cz);
    expect(controls.maxTargetRadius).toBeGreaterThanOrEqual(offset - 1e-9);
    controls.update();
    view.cameraTarget().forEach((c, i) => expect(c).toBeCloseTo(CORNER[i], 6));
  });
});
