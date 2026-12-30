import { NEON } from './species';
import { foodSteeringInPlace } from './swim-steering';

type Step = Parameters<typeof foodSteeringInPlace>[0];

/** Pas de nage réduit aux champs lus par `foodSteeringInPlace` : néon au centre, cap nul. */
function stepTowards(food: { x: number; y: number; z: number }): Step {
  const fish = { x: 0, y: 0, z: 0, yaw: 0 };
  return { fish, def: NEON, food, dt: 1 / 60, digging: false } as unknown as Step;
}

describe('foodSteeringInPlace', () => {
  it('nourriture juste au-dessus : aucun virage (direction indéfinie), montée bornée', () => {
    const step = stepTowards({ x: 0, y: 0.1, z: 0 });
    foodSteeringInPlace(step);
    expect(step.foodTurn).toBe(0);
    expect(step.foodDistance).toBeCloseTo(0.1, 12);
    expect(step.foodPitch).toBeGreaterThan(0);
    expect(step.foodPitch).toBeLessThanOrEqual(NEON.maxPitch);
  });

  it('nourriture sur le côté : virage vers elle, sans inclinaison', () => {
    const step = stepTowards({ x: 0, y: 0, z: 0.1 });
    foodSteeringInPlace(step);
    expect(step.foodTurn).toBeGreaterThan(0);
    expect(step.foodPitch).toBeCloseTo(0, 12);
  });
});
