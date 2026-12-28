import { describe, expect, it } from 'vitest';

import { sphereObstacle } from './obstacles';
import { awayFromObstacle, obstacleClearance } from './walker-clearance';

const NEAR = sphereObstacle(0, 0, 0, 0, 0.05);
const FAR = sphereObstacle(1, 1, 0, 0, 0.05);

describe('distance d’un marcheur aux obstacles (#422, #1422)', () => {
  it('la plus petite distance à une surface ; infinie sans obstacle', () => {
    expect(obstacleClearance(0.2, 0, 0, [FAR, NEAR])).toBeCloseTo(0.15, 12);
    expect(obstacleClearance(0.2, 0, 0, [])).toBe(Number.POSITIVE_INFINITY);
  });

  it('le cap éloigne à l’horizontale du plus proche, dans tout ordre', () => {
    const animal = { x: 0, y: 0.05, z: 0.1, yaw: 2 };
    expect(awayFromObstacle(animal, [NEAR, FAR])).toBeCloseTo(Math.PI / 2, 12);
    expect(awayFromObstacle(animal, [FAR, NEAR])).toBeCloseTo(Math.PI / 2, 12);
  });

  it('sans obstacle : son propre cap ; pile au-dessus : un cap fini', () => {
    expect(awayFromObstacle({ x: 0, y: 0, z: 0, yaw: 2 }, [])).toBe(2);
    expect(awayFromObstacle({ x: 0, y: 0.1, z: 0, yaw: 2 }, [NEAR])).toBe(0);
  });
});
