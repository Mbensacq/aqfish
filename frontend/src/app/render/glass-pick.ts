import type { GlassTapPoint } from '../sim/glass-tap';
import type { Box3 } from '../sim/tank';
import type { Vec3 } from './camera-presets';

/** En deçà, une composante du rayon est tenue pour nulle (rayon parallèle à la face). */
const PARALLEL_EPSILON = 1e-12;

/**
 * Point où le rayon (`origin`, `direction`) entre dans le volume d'eau `water` par une vitre
 * (face verticale de normale X ou Z), sous la surface de l'eau (issue #905). `null` si
 * l'origine est dans l'eau, si le rayon manque le volume, ou s'il y entre par la surface ou
 * par le fond. Entrées non finies : `null`.
 */
export function glassEntryPoint(origin: Vec3, direction: Vec3, water: Box3): GlassTapPoint | null {
  const mins = [water.minX, water.minY, water.minZ];
  const maxs = [water.maxX, water.maxY, water.maxZ];
  let near = -Infinity;
  let far = Infinity;
  let entryAxis = -1;
  for (let axis = 0; axis < 3; axis++) {
    const o = origin[axis];
    const d = direction[axis];
    if (Math.abs(d) < PARALLEL_EPSILON) {
      if (!(o >= mins[axis] && o <= maxs[axis])) {
        return null;
      }
      continue;
    }
    const t1 = (mins[axis] - o) / d;
    const t2 = (maxs[axis] - o) / d;
    const enter = Math.min(t1, t2);
    if (enter > near) {
      near = enter;
      entryAxis = axis;
    }
    far = Math.min(far, Math.max(t1, t2));
  }
  if (!(near > 0) || !(near <= far) || entryAxis === 1 || !Number.isFinite(near)) {
    return null;
  }
  return {
    x: origin[0] + near * direction[0],
    y: origin[1] + near * direction[1],
    z: origin[2] + near * direction[2],
  };
}
