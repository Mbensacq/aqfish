import { createWorld } from '../sim/world';
import type { Fish } from '../sim/swimmer';
import {
  FOLLOW_SMOOTHING_SECONDS,
  FOLLOW_ZOOM,
  followGoalDistance,
  firstOfSpecies,
  followBlend,
  followedFish,
  followStepInto,
  shownPositionInto,
  type FollowFrame,
  type FollowStep,
} from './follow-camera';

const DIMS = { width: 1.2, height: 0.6, depth: 0.5 };

function step(overrides: Partial<FollowStep> = {}): FollowStep {
  return {
    target: [0, 0.3, 0],
    distance: 2,
    animal: [0.4, 0.2, -0.1],
    dimensions: DIMS,
    goalDistance: 1,
    dtSeconds: 1 / 60,
    smooth: true,
    ...overrides,
  };
}

function frame(): FollowFrame {
  return { target: [0, 0, 0], distance: 0 };
}

describe('Suivi d’un animal : lissage (#893)', () => {
  it('sans lissage (mouvements réduits) : tout l’écart d’un coup, quel que soit le pas', () => {
    expect(followBlend(1 / 60, false)).toBe(1);
    expect(followBlend(0, false)).toBe(1);
    expect(followBlend(Number.NaN, false)).toBe(1);
  });

  it('avec lissage : 63 % de l’écart en une constante de temps, croissant avec le pas', () => {
    expect(followBlend(FOLLOW_SMOOTHING_SECONDS, true)).toBeCloseTo(1 - Math.exp(-1), 12);
    expect(followBlend(1 / 60, true)).toBeGreaterThan(0);
    expect(followBlend(1 / 60, true)).toBeLessThan(followBlend(1 / 30, true));
    expect(followBlend(1000, true)).toBeLessThanOrEqual(1);
  });

  it('pas nul, négatif ou non fini : aucun déplacement (pas de saut après une pause)', () => {
    for (const dt of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(followBlend(dt, true)).toBe(0);
    }
  });
});

describe('Suivi d’un animal : distance visée (#893)', () => {
  it('rapproche la caméra de sa distance de départ', () => {
    expect(followGoalDistance(2, 0.5)).toBeCloseTo(2 * FOLLOW_ZOOM, 12);
  });

  it('jamais sous la borne de zoom minimale', () => {
    expect(followGoalDistance(0.6, 0.5)).toBe(0.5);
  });

  it('distance de départ nulle, négative ou non finie : la borne minimale', () => {
    for (const current of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(followGoalDistance(current, 0.5)).toBe(0.5);
    }
  });
});

describe('Suivi d’un animal : cible de la caméra (#893)', () => {
  it('mouvements réduits : la cible est sur l’animal et la distance visée atteinte', () => {
    const out = followStepInto(step({ smooth: false }), frame());
    expect(out.target).toEqual([0.4, 0.2, -0.1]);
    expect(out.distance).toBe(1);
  });

  it('avec lissage : la cible s’approche de l’animal sans l’atteindre en une image', () => {
    const out = followStepInto(step(), frame());
    expect(out.target[0]).toBeGreaterThan(0);
    expect(out.target[0]).toBeLessThan(0.4);
    expect(out.distance).toBeLessThan(2);
    expect(out.distance).toBeGreaterThan(1);
  });

  it('avec lissage : converge vers l’animal en trois secondes', () => {
    const out = frame();
    let current = step();
    for (let n = 0; n < 180; n++) {
      followStepInto(current, out);
      current = step({ target: [...out.target], distance: out.distance });
    }
    out.target.forEach((c, i) => expect(c).toBeCloseTo([0.4, 0.2, -0.1][i], 3));
    expect(out.distance).toBeCloseTo(1, 3);
  });

  it('animal hors du bac (saut, bord) : la cible reste dans les parois', () => {
    const out = followStepInto(step({ animal: [5, -1, 9], smooth: false }), frame());
    expect(out.target).toEqual([0.6, 0, 0.25]);
    const above = followStepInto(step({ animal: [-5, 3, -9], smooth: false }), frame());
    expect(above.target).toEqual([-0.6, 0.6, -0.25]);
  });

  it('pas nul : la pose ne bouge pas', () => {
    const out = followStepInto(step({ dtSeconds: 0 }), frame());
    expect(out.target).toEqual([0, 0.3, 0]);
    expect(out.distance).toBe(2);
  });

  it('écrit dans le tampon fourni et le renvoie', () => {
    const out = frame();
    expect(followStepInto(step(), out)).toBe(out);
  });
});

describe('Suivi d’un animal : choix et mort de l’animal (#893)', () => {
  const world = createWorld(7, [
    { species: 'neon', count: 3 },
    { species: 'guppy', count: 2 },
  ]);
  const fish = world.entities as readonly Fish[];

  it('choisit le premier animal vivant de l’espèce, dans l’ordre du monde', () => {
    const first = firstOfSpecies(fish, 'guppy');
    expect(first?.species).toBe('guppy');
    expect(first).toBe(fish.find((f) => f.species === 'guppy'));
  });

  it('aucun animal de l’espèce : rien à suivre', () => {
    expect(firstOfSpecies(fish, 'axolotl')).toBeNull();
    expect(firstOfSpecies([], 'neon')).toBeNull();
  });

  it('retrouve l’animal suivi par son identifiant ; mort ou retiré : null', () => {
    const target = fish[1];
    expect(followedFish(fish, target.id)).toBe(target);
    const survivors = fish.filter((f) => f.id !== target.id);
    expect(followedFish(survivors, target.id)).toBeNull();
  });

  it('position affichée interpolée comme le rendu, alpha borné', () => {
    const f = { ...fish[0], px: 0, py: 0.1, pz: 0, x: 0.2, y: 0.3, z: -0.2 } as Fish;
    const out: [number, number, number] = [0, 0, 0];
    expect(shownPositionInto(f, 0.5, out)).toBe(out);
    out.forEach((c, i) => expect(c).toBeCloseTo([0.1, 0.2, -0.1][i], 12));
    expect(shownPositionInto(f, 3, out)).toEqual([0.2, 0.3, -0.2]);
    expect(shownPositionInto(f, -1, out)).toEqual([0, 0.1, 0]);
    expect(shownPositionInto(f, Number.NaN, out)).toEqual([0.2, 0.3, -0.2]);
  });
});
