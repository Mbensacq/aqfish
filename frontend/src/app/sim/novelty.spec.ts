// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { SIM_DT } from './constants';
import { decorSpheres } from './decor';
import { setDecorInPlace } from './decor-edit';
import {
  NOVELTY_RADIUS,
  NOVELTY_SECONDS,
  WARINESS_SECONDS,
  WARY_GAP,
  noticeNovelty,
  noveltyActive,
  noveltyDistance,
  noveltyInterest,
  noveltyRing,
  noveltyWariness,
  steerNoveltyInPlace,
  type NoveltyState,
} from './novelty';
import { parseWorld, serializeWorld } from './save';
import { advance, createDefaultWorld } from './world';
import { noticeDecorInPlace } from './world-novelty';
import type { MutableWorld } from './world-types';

const ROCK = { x: 0, y: 0.1, z: 0, radius: 0.05 };
const STATE: NoveltyState = { spheres: [ROCK], at: 0 };

/** Nageur au point (x, ROCK.y, z), de cap `yaw`. */
function swimmer(species: 'koi' | 'gourami' | 'neon' | 'guppy', x: number, z: number, yaw = 0) {
  return { species, x, y: ROCK.y, z, yaw };
}

describe('noveltyInterest : intérêt des curieux (#908)', () => {
  it('décroît de 1 à la pose à 0 en NOVELTY_SECONDS', () => {
    expect(noveltyInterest('gourami', 0)).toBe(1);
    expect(noveltyInterest('koi', NOVELTY_SECONDS / 2)).toBeCloseTo(0.5, 12);
    expect(noveltyInterest('koi', NOVELTY_SECONDS - 6)).toBeCloseTo(0.1, 12);
    expect(noveltyInterest('koi', NOVELTY_SECONDS)).toBe(0);
    expect(noveltyInterest('koi', NOVELTY_SECONDS * 10)).toBe(0);
  });

  it('est monotone décroissante', () => {
    let previous = Infinity;
    for (let age = 0; age <= NOVELTY_SECONDS; age += 5) {
      const interest = noveltyInterest('gourami', age);
      expect(interest).toBeLessThan(previous);
      expect(interest).toBeGreaterThanOrEqual(0);
      previous = interest;
    }
  });

  it('âge négatif ou non fini : aucun intérêt', () => {
    expect(noveltyInterest('koi', -0.01)).toBe(0);
    expect(noveltyInterest('koi', Number.NaN)).toBe(0);
    expect(noveltyInterest('koi', Infinity)).toBe(0);
    expect(noveltyInterest('koi', -Infinity)).toBe(0);
  });

  it('les espèces non curieuses ne s’y intéressent pas', () => {
    expect(noveltyInterest('neon', 0)).toBe(0);
    expect(noveltyInterest('guppy', 0)).toBe(0);
    expect(noveltyInterest('axolotl', 0)).toBe(0);
  });
});

describe('noveltyWariness : méfiance des craintifs (#908)', () => {
  it('dure plus longtemps que l’intérêt', () => {
    expect(noveltyWariness('neon', 0)).toBe(1);
    expect(noveltyWariness('rasbora', NOVELTY_SECONDS)).toBeGreaterThan(0);
    expect(noveltyWariness('neon', WARINESS_SECONDS)).toBe(0);
    expect(WARINESS_SECONDS).toBeGreaterThan(NOVELTY_SECONDS);
  });

  it('nulle pour les autres espèces et pour un âge invalide', () => {
    expect(noveltyWariness('koi', 0)).toBe(0);
    expect(noveltyWariness('neon', Number.NaN)).toBe(0);
    expect(noveltyWariness('neon', -1)).toBe(0);
  });
});

describe('noticeNovelty et noveltyActive', () => {
  it('copie les sphères et garde le temps de pose', () => {
    const spheres = [{ ...ROCK }];
    const state = noticeNovelty(spheres, 12);
    expect(state).toEqual({ spheres: [ROCK], at: 12 });
    expect(state!.spheres[0]).not.toBe(spheres[0]);
  });

  it('sans sphère, temps ou sphère non finis : aucun état', () => {
    expect(noticeNovelty([], 0)).toBeUndefined();
    expect(noticeNovelty([ROCK], Number.NaN)).toBeUndefined();
    expect(noticeNovelty([{ ...ROCK, x: Infinity }], 0)).toBeUndefined();
  });

  it('agit jusqu’à la fin de la méfiance', () => {
    expect(noveltyActive(STATE, WARINESS_SECONDS - 0.01)).toBe(true);
    expect(noveltyActive(STATE, WARINESS_SECONDS)).toBe(false);
  });

  it('distance à la surface de la sphère la plus proche', () => {
    expect(noveltyDistance(STATE, 0.15, ROCK.y, 0)).toBeCloseTo(0.1, 12);
    expect(noveltyDistance(STATE, 0, ROCK.y, 0)).toBeCloseTo(-ROCK.radius, 12);
  });
});

describe('steerNoveltyInPlace : pilotage du cap', () => {
  it('un curieux qui s’éloigne vire vers l’élément', () => {
    const koi = swimmer('koi', 0.3, 0, 0); // cap +x : il s'éloigne
    expect(steerNoveltyInPlace(koi, STATE, 0, SIM_DT)).toBe(true);
    expect(koi.yaw).toBeGreaterThan(0);
    expect(koi.yaw).toBeLessThanOrEqual(1.2 * SIM_DT + 1e-12);
  });

  it('sur son anneau d’évitement, il tourne autour au lieu d’y foncer', () => {
    const x = ROCK.radius + noveltyRing('koi') - 0.005;
    const toward = swimmer('koi', x, 0, Math.PI); // cap droit sur l'élément
    steerNoveltyInPlace(toward, STATE, 0, SIM_DT);
    // Le cap s'écarte de la direction de l'élément (π), vers la tangente.
    expect(Math.abs(Math.abs(toward.yaw) - Math.PI)).toBeGreaterThan(0);
    const tangent = swimmer('koi', x, 0, Math.PI / 2);
    steerNoveltyInPlace(tangent, STATE, 0, SIM_DT);
    expect(tangent.yaw).toBeCloseTo(Math.PI / 2, 12);
  });

  it('au-delà de NOVELTY_RADIUS, rien', () => {
    const koi = swimmer('koi', ROCK.radius + NOVELTY_RADIUS + 0.01, 0, 0);
    expect(steerNoveltyInPlace(koi, STATE, 0, SIM_DT)).toBe(false);
    expect(koi.yaw).toBe(0);
  });

  it('un craintif proche vire à l’opposé, plus loin il nage en paix', () => {
    const near = swimmer('neon', 0.1, 0, Math.PI / 2);
    expect(steerNoveltyInPlace(near, STATE, 0, SIM_DT)).toBe(true);
    expect(near.yaw).toBeLessThan(Math.PI / 2); // vers 0 : à l'opposé de l'élément
    const far = swimmer('neon', ROCK.radius + noveltyRing('neon') + WARY_GAP + 0.01, 0, 1);
    expect(steerNoveltyInPlace(far, STATE, 0, SIM_DT)).toBe(false);
  });

  it('sans état, espèce indifférente ou intérêt éteint : aucun effet', () => {
    const koi = swimmer('koi', 0.3, 0, 0);
    expect(steerNoveltyInPlace(koi, undefined, 0, SIM_DT)).toBe(false);
    expect(steerNoveltyInPlace(swimmer('guppy', 0.1, 0), STATE, 0, SIM_DT)).toBe(false);
    expect(steerNoveltyInPlace(koi, STATE, NOVELTY_SECONDS, SIM_DT)).toBe(false);
    expect(koi.yaw).toBe(0);
  });

  it('à la verticale de l’élément : pas de cap défini, aucun effet', () => {
    const above = { species: 'koi' as const, x: 0, y: 0.3, z: 0, yaw: 1 };
    expect(steerNoveltyInPlace(above, STATE, 0, SIM_DT)).toBe(false);
  });
});

describe('curiosité dans le monde (bassin à koïs)', () => {
  const ROCK_INDEX = 2;

  /** Bassin par défaut, un koï placé à 0,3 m du rocher `ROCK_INDEX`, cap opposé. */
  function pondWithKoi(): { world: MutableWorld; id: number } {
    const world = createDefaultWorld(7, 'bassin') as MutableWorld;
    const rock = decorSpheres(world.decor[ROCK_INDEX])[0];
    const koi = world.entities[0];
    Object.assign(koi, { x: rock.x - 0.3, y: rock.y + 0.02, z: rock.z, yaw: Math.PI });
    return { world, id: koi.id };
  }

  /** Distance minimale du koï à la surface du rocher pendant `seconds`, pas à pas. */
  function closest(world: MutableWorld, id: number, seconds: number): number {
    const state = noticeNovelty(decorSpheres(world.decor[ROCK_INDEX]), 0)!;
    let current = world;
    let best = Infinity;
    for (let s = 0; s < Math.round(seconds / SIM_DT); s++) {
      current = advance(current, 1) as MutableWorld;
      const koi = current.entities.find((e) => e.id === id)!;
      best = Math.min(best, noveltyDistance(state, koi.x, koi.y, koi.z));
    }
    return best;
  }

  it('le koï vient jusqu’à sa distance d’évitement, sans traverser le rocher', () => {
    const posed = pondWithKoi();
    const calm = structuredClone(posed);
    expect(noticeDecorInPlace(posed.world, ROCK_INDEX)).toBe(true);
    const curious = closest(posed.world, posed.id, 8);
    const indifferent = closest(calm.world, calm.id, 8);
    expect(curious).toBeLessThan(indifferent);
    expect(curious).toBeLessThan(noveltyRing('koi') + 0.05);
    expect(curious).toBeGreaterThanOrEqual(0);
  });

  it('sans pose, rien ne change : même monde au bit près', () => {
    const a = pondWithKoi().world;
    const b = structuredClone(a);
    expect(advance(a, 300)).toEqual(advance(b, 300));
    expect(advance(a, 300).novelty).toBeUndefined();
  });

  it('indice hors du décor : aucun état', () => {
    const { world } = pondWithKoi();
    expect(noticeDecorInPlace(world, world.decor.length)).toBe(false);
    expect(noticeDecorInPlace(world, -1)).toBe(false);
    expect(noticeDecorInPlace(world, 0.5)).toBe(false);
    expect(world.novelty).toBeUndefined();
  });

  it('l’état disparaît quand la méfiance est passée', () => {
    const { world } = pondWithKoi();
    noticeDecorInPlace(world, ROCK_INDEX);
    expect(advance(world, Math.round(10 / SIM_DT)).novelty).toBeDefined();
    expect(advance(world, Math.round(WARINESS_SECONDS / SIM_DT) + 1).novelty).toBeUndefined();
  });

  it('un autre décor efface la curiosité', () => {
    const { world } = pondWithKoi();
    noticeDecorInPlace(world, ROCK_INDEX);
    setDecorInPlace(world, world.decor.slice(0, ROCK_INDEX));
    expect(world.novelty).toBeUndefined();
  });

  it('éphémère : ni sauvegardée, ni restituée au chargement', () => {
    const world = createDefaultWorld(7, 'bassin') as MutableWorld;
    noticeDecorInPlace(world, ROCK_INDEX);
    const text = serializeWorld(world);
    expect(text).not.toContain('novelty');
    const loaded = parseWorld(text);
    expect(loaded.ok ? '' : loaded.error).toBe('');
    if (loaded.ok) {
      expect(loaded.world.novelty).toBeUndefined();
    }
  });
});
