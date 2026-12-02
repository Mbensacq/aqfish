import type { AquariumView } from '../../render/aquarium-view';
import type { Vec3 } from '../../render/camera-presets';
import type { Fish } from '../../sim/swimmer';
import { createWorld } from '../../sim/world';
import type { MutableWorld, World } from '../../sim/world-types';
import { FollowDriver } from './follow-driver';
import { FollowStore } from './follow-store';

/** Double de la caméra de la vue : consigne les pas de suivi. */
class FakeCameras {
  started = 0;
  refuse = false;
  following = false;
  readonly steps: { animal: Vec3 | null; dt: number; smooth: boolean }[] = [];
  startFollow(): boolean {
    this.started++;
    this.following = !this.refuse;
    return this.following;
  }
  stepFollow(animal: Vec3 | null, dt: number, smooth: boolean): boolean {
    this.steps.push({ animal: animal === null ? null : [...animal], dt, smooth });
    if (!this.following || animal === null) {
      this.following = false;
      return false;
    }
    return true;
  }
}

describe('FollowDriver : suivi d’un animal à chaque image (#893)', () => {
  let store: FollowStore;
  let driver: FollowDriver;
  let cameras: FakeCameras;
  let view: AquariumView;
  let world: World;
  /** Contours demandés à la vue (#919), dans l'ordre. */
  let outlines: (number | null)[];

  beforeEach(() => {
    store = new FollowStore();
    driver = new FollowDriver(store);
    cameras = new FakeCameras();
    outlines = [];
    view = {
      cameras,
      setFollowOutline: (id: number | null) => outlines.push(id),
    } as unknown as AquariumView;
    world = createWorld(3, [
      { species: 'neon', count: 2 },
      { species: 'guppy', count: 2 },
    ]);
  });

  const guppies = () => world.entities.filter((f) => f.species === 'guppy');

  it('sans demande : rien, la caméra n’est pas touchée', () => {
    expect(driver.step(view, world, 1, 1 / 60, true)).toBe(false);
    expect(cameras.started).toBe(0);
    expect(cameras.steps).toEqual([]);
  });

  it('« Suivre » : le premier guppy est choisi, fixé, et suivi à sa position', () => {
    store.follow('guppy');
    expect(driver.step(view, world, 1, 1 / 60, true)).toBe(true);
    const first = guppies()[0];
    expect(store.request()).toEqual({ species: 'guppy', id: first.id });
    expect(cameras.steps[0].animal).toEqual([first.x, first.y, first.z]);
    expect(cameras.steps[0].smooth).toBe(true);
    // Image suivante : même animal, sans nouveau début de suivi.
    driver.step(view, world, 1, 1 / 60, true);
    expect(cameras.started).toBe(1);
  });

  it('humeur (#909) : publiée à chaque image, relue du monde, effacée à l’arrêt', () => {
    expect(store.mood()).toBeNull();
    store.follow('guppy');
    driver.step(view, world, 1, 1 / 60, true);
    expect(store.mood()).toBe('paisible');
    // Un granulé dans l'eau (seul leur nombre compte) : curieux à l'image suivante.
    (world as MutableWorld).food = [{} as World['food'][number]];
    driver.step(view, world, 1, 1 / 60, true);
    expect(store.mood()).toBe('curieux');
    store.stop();
    expect(store.mood()).toBeNull();
    driver.step(view, world, 1, 1 / 60, true);
    expect(store.mood()).toBeNull();
  });

  it('mouvements réduits : le pas de suivi est demandé sans lissage', () => {
    store.follow('neon');
    driver.step(view, world, 1, 1 / 60, false);
    expect(cameras.steps[0].smooth).toBe(false);
  });

  it('espèce absente du bac : le suivi est abandonné', () => {
    store.follow('axolotl');
    expect(driver.step(view, world, 1, 1 / 60, true)).toBe(false);
    expect(store.request()).toBeNull();
  });

  it('vue qui refuse le suivi (capture, fond d’écran) : demande effacée', () => {
    cameras.refuse = true;
    store.follow('neon');
    expect(driver.step(view, world, 1, 1 / 60, true)).toBe(false);
    expect(store.request()).toBeNull();
  });

  it('mort de l’animal suivi : le suivi s’arrête', () => {
    store.follow('guppy');
    driver.step(view, world, 1, 1 / 60, true);
    const id = guppies()[0].id;
    const after = { ...world, entities: world.entities.filter((f: Fish) => f.id !== id) };
    expect(driver.step(view, after, 1, 1 / 60, true)).toBe(false);
    expect(store.request()).toBeNull();
    expect(cameras.steps.at(-1)?.animal).toBeNull();
  });

  it('geste sur la vue (la caméra ne suit plus) : la demande est effacée', () => {
    store.follow('guppy');
    driver.step(view, world, 1, 1 / 60, true);
    cameras.following = false;
    expect(driver.step(view, world, 1, 1 / 60, true)).toBe(false);
    expect(store.request()).toBeNull();
  });

  it('« Arrêter de suivre » : la caméra est libérée une seule fois', () => {
    store.follow('guppy');
    driver.step(view, world, 1, 1 / 60, true);
    store.stop();
    driver.step(view, world, 1, 1 / 60, true);
    driver.step(view, world, 1, 1 / 60, true);
    expect(cameras.steps.filter((s) => s.animal === null)).toHaveLength(1);
    expect(cameras.following).toBe(false);
  });

  it('sans monde (avant le démarrage) : rien, la demande reste', () => {
    store.follow('guppy');
    expect(driver.step(view, null, 1, 1 / 60, true)).toBe(false);
    expect(store.request()).toEqual({ species: 'guppy', id: null });
  });

  it('contour (#919) : posé sur l’animal suivi à chaque image, retiré à l’arrêt', () => {
    store.follow('guppy');
    driver.step(view, world, 1, 1 / 60, true);
    driver.step(view, world, 1, 1 / 60, true);
    const id = guppies()[0].id;
    expect(outlines).toEqual([id, id]);
    store.stop();
    driver.step(view, world, 1, 1 / 60, true);
    expect(outlines).toEqual([id, id, null]);
  });

  it('contour (#919) : retiré quand l’animal disparaît du bac', () => {
    store.follow('guppy');
    driver.step(view, world, 1, 1 / 60, true);
    const id = guppies()[0].id;
    (world as MutableWorld).entities = world.entities.filter((f) => f.id !== id);
    expect(driver.step(view, world, 1, 1 / 60, true)).toBe(false);
    expect(outlines).toEqual([id, null]);
    expect(store.request()).toBeNull();
  });

  it('aucun contour sans demande ni avant le choix de l’animal', () => {
    driver.step(view, world, 1, 1 / 60, true);
    store.follow('koi');
    driver.step(view, world, 1, 1 / 60, true);
    expect(outlines).toEqual([]);
  });
});

describe('FollowStore (#893)', () => {
  it('fixe l’animal seulement pour la demande en cours', () => {
    const store = new FollowStore();
    store.lock('neon', 4);
    expect(store.request()).toBeNull();
    store.follow('neon');
    store.lock('guppy', 4);
    expect(store.request()).toEqual({ species: 'neon', id: null });
    store.lock('neon', 4);
    store.lock('neon', 9);
    expect(store.request()).toEqual({ species: 'neon', id: 4 });
  });
});
