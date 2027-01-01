import { PerspectiveCamera, Quaternion, Vector3 } from 'three';

import type { CameraPreset } from '../core/capture/capture-params';
import {
  COLD_TANK_DIMENSIONS,
  PALUDARIUM_DIMENSIONS,
  POND_DIMENSIONS,
  REEF_DIMENSIONS,
} from '../sim/environment';
import { MAX_TANK } from '../sim/tank';
import { createOrbitControls } from './camera-controller';
import {
  CAMERA_FOV_DEG,
  cameraPresetPose,
  interpolatePose,
  type CameraPose,
  type TankDimensions,
} from './camera-presets';
import { lowResolutionSize } from './pixel-art';

/** Vue de dessus sans inclinaison visible (#1470) : bords droits, transitions sans saut. */

const TANKS: readonly (readonly [string, TankDimensions])[] = [
  ['tropical', { width: 1.2, height: 0.6, depth: 0.5 }],
  ['plus grand bac', MAX_TANK],
  ['bassin', POND_DIMENSIONS],
  ['paludarium', PALUDARIUM_DIMENSIONS],
  ['récif', REEF_DIMENSIONS],
  ['eau froide', COLD_TANK_DIMENSIONS],
];

/** Fenêtres en pixels d'écran : téléphone (deux sens), tablette, captures, bureau, 4K. */
const WINDOWS: readonly (readonly [number, number])[] = [
  [360, 740],
  [740, 360],
  [820, 1180],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
  [2560, 1080],
  [3840, 2160],
];

/** Écart toléré entre les deux bouts d'un bord, en pixels de scène (critère de #1470). */
const MAX_SLANT = 0.01;

/** Caméra placée comme dans l'application : pose, puis mise à jour d'`OrbitControls`. */
function cameraAt(pose: CameraPose, dims: TankDimensions, aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(CAMERA_FOV_DEG, aspect, 0.01, 1000);
  const controls = createOrbitControls(camera, document.createElement('canvas'), dims, false);
  camera.position.set(...pose.position);
  controls.target.set(...pose.target);
  controls.update();
  camera.updateMatrixWorld();
  controls.dispose();
  return camera;
}

describe('vue de dessus : bords parallèles à Z (#1470)', () => {
  const cases = TANKS.flatMap(([name, dims]) =>
    WINDOWS.map(([w, h]) => [name, w, h, dims] as const),
  );

  it.each(cases)('%s, fenêtre %i × %i : une seule colonne de pixels', (_name, w, h, dims) => {
    const { width, height } = lowResolutionSize(w, h);
    const aspect = width / height;
    const camera = cameraAt(cameraPresetPose('top', dims, aspect), dims, aspect);
    const column = (x: number, y: number, z: number): number =>
      ((new Vector3(x, y, z).project(camera).x + 1) / 2) * width;
    // Du fond au bord du bac, de l'axe jusqu'au sol qui entoure le bassin (45 cm au-delà).
    for (const x of [-dims.width / 2 - 0.55, -dims.width / 2, 0, dims.width / 2 + 0.55]) {
      for (const y of [0, dims.height / 2, dims.height]) {
        const end = dims.depth / 2 + 0.55;
        expect(Math.abs(column(x, y, end) - column(x, y, -end))).toBeLessThan(MAX_SLANT);
      }
    }
  });

  it('garde l’avant du bac en bas de l’image et la droite à droite', () => {
    const [, dims] = TANKS[0];
    const camera = cameraAt(cameraPresetPose('top', dims, 16 / 9), dims, 16 / 9);
    expect(new Vector3(0, dims.height, dims.depth / 2).project(camera).y).toBeLessThan(0);
    expect(new Vector3(dims.width / 2, dims.height, 0).project(camera).x).toBeGreaterThan(0);
  });
});

describe('transitions entre la vue de dessus et les autres vues (#1470)', () => {
  const [, dims] = TANKS[0];
  const ASPECT = 16 / 9;
  const STEPS = 240;
  const OTHERS: readonly CameraPreset[] = ['front', 'side', 'three-quarter', 'bottom'];

  /** Orientations de la caméra le long de la transition, extrémités comprises. */
  function orientations(from: CameraPreset, to: CameraPreset): Quaternion[] {
    const start = cameraPresetPose(from, dims, ASPECT);
    const end = cameraPresetPose(to, dims, ASPECT);
    return Array.from({ length: STEPS + 1 }, (_, i) =>
      cameraAt(interpolatePose(start, end, i / STEPS), dims, ASPECT).quaternion.clone(),
    );
  }

  it.each(OTHERS.flatMap((other) => [[other, 'top'] as const, ['top', other] as const]))(
    '%s → %s : l’orientation ne saute jamais, roulis compris',
    (from, to) => {
      const path = orientations(from, to);
      const jumps = path.slice(1).map((q, i) => q.angleTo(path[i]));
      // Pas le plus rapide de `smoothstep` : 1,5 / STEPS d'un trajet d'au plus un demi-tour
      // de polaire et un quart de tour d'azimut.
      expect(Math.max(...jumps)).toBeLessThan((1.5 / STEPS) * 1.5 * Math.PI);
      // Aux deux bouts, le lissage ralentit : ni départ ni arrivée brusques.
      expect(jumps[0]).toBeLessThan(1e-3);
      expect(jumps[STEPS - 1]).toBeLessThan(1e-3);
    },
  );
});
