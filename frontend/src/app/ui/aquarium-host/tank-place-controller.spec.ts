import { signal } from '@angular/core';

import type { AquariumView } from '../../render/aquarium-view';
import { placeDimensions, type EnvironmentId } from '../../sim/environment';
import type { StashedWorlds } from '../../sim/environment-worlds';
import { syncRoom, type RoomState } from '../../sim/room-state';
import { DEFAULT_TANK, type TankDimensions } from '../../sim/tank';
import { createWorld } from '../../sim/world';
import type { MutableWorld, World } from '../../sim/world-types';
import { CAMERA_ATTRIBUTE } from './aquarium-attributes';
import { AquariumProbe } from './aquarium-probe';
import { TankPlaceController } from './tank-place-controller';

describe('TankPlaceController (#696)', () => {
  let world: MutableWorld | null;
  let capture: boolean;
  let stash: StashedWorlds;
  let room: RoomState | null;
  let dims: ReturnType<typeof signal<TankDimensions | null>>;
  let selected: number | null;
  let calls: string[];
  let decorSelections: number[];
  let place: TankPlaceController;
  let element: HTMLElement;

  beforeEach(() => {
    world = createWorld(5, [{ species: 'neon', count: 2 }], [], [], 'tropical') as MutableWorld;
    capture = false;
    stash = new Map<EnvironmentId, World>();
    room = null;
    dims = signal<TankDimensions | null>(DEFAULT_TANK);
    selected = null;
    calls = [];
    decorSelections = [];
    const view = {
      setDecorSelection: (index: number) => decorSelections.push(index),
      cameraPosition: () => [0, 1, 2],
      cameraTarget: () => [0, 0, 0],
    };
    element = document.createElement('div');
    place = new TankPlaceController({
      probe: new AquariumProbe(element),
      world: () => world,
      setWorld: (next) => {
        world = next;
        calls.push(`monde:${next.environment}`);
      },
      view: () => view as unknown as AquariumView,
      isCapture: () => capture,
      tanks: {
        advanceBackground: () => calls.push('rattrapage'),
        sync: (shown: World) => {
          room = syncRoom(room, shown, []).room;
          return room;
        },
        get stash() {
          return stash;
        },
        setStash: (next: StashedWorlds) => {
          stash = next;
        },
        selectedTankId: 0,
      },
      refuse: (reason) => calls.push(`refus:${reason}`),
      roomEdit: { tankResized: () => calls.push('meubles') },
      finishDrop: () => calls.push('chute'),
      renderTime: () => 0,
      resetLoopClock: () => calls.push('boucle'),
      carryClock: () => calls.push('heure'),
      relight: () => calls.push('éclairage'),
      readouts: {
        refreshEnvironment: () => calls.push('environnement'),
        refreshPopulation: () => calls.push('effectifs'),
        refreshTankDimensions: () => calls.push('dimensions'),
        tankDimensions: dims,
      },
      refreshWater: () => calls.push('eau'),
      createView: (preset) => calls.push(`vue:${preset}`),
      activePreset: () => null,
      decorSelection: () => selected,
      saveNow: () => calls.push('sauvegarde'),
      scheduleFrame: () => calls.push('image'),
    });
  });

  it('environnement : monde rangé, repris, puis vue recréée et enregistré', () => {
    place.setEnvironment('bassin');
    expect(world!.environment).toBe('bassin');
    expect(stash.has('tropical')).toBe(true);
    expect(calls).toEqual([
      'chute',
      'rattrapage',
      'monde:bassin',
      'boucle',
      'heure',
      'éclairage',
      'environnement',
      'effectifs',
      'eau',
      'vue:top',
      'sauvegarde',
      'image',
    ]);
    expect(element.getAttribute(CAMERA_ATTRIBUTE)).not.toBeNull();
  });

  it('environnement inconnu, déjà affiché ou en capture : rien', () => {
    place.setEnvironment('lune');
    place.setEnvironment('tropical');
    capture = true;
    place.setEnvironment('bassin');
    expect(calls).toEqual([]);
  });

  it('dimensions : appliquées, vue recadrée, sélection hors du décor oubliée', () => {
    selected = 0;
    place.setTankDimensions({ ...DEFAULT_TANK, width: 1.4 });
    // La population suit le nouveau volume (capacité, effectifs maximaux, #1319).
    // Les meubles de la pièce sont remis en place avant la vue neuve (#200).
    expect(calls).toEqual([
      'chute',
      'meubles',
      'dimensions',
      'effectifs',
      'vue:three-quarter',
      'sauvegarde',
      'image',
    ]);
    // Monde sans décor : la sélection, hors du décor, n'est pas reposée sur la vue.
    expect(decorSelections).toEqual([]);
  });

  it('bac réglable d’un autre environnement : la pièce du bac tropical n’est pas touchée (#200)', () => {
    world = createWorld(5, [], [], [], 'eaufroide') as MutableWorld;
    dims.set(placeDimensions(world));
    place.setTankDimensions({ ...placeDimensions(world), width: 1.5 });
    expect(world.dimensions?.width).toBe(1.5);
    expect(calls).toContain('dimensions');
    expect(calls).not.toContain('meubles');
  });

  it('dimensions inchangées : la chute se termine, rien d’autre (ni relevé de population)', () => {
    place.setTankDimensions(DEFAULT_TANK);
    expect(calls).toEqual(['chute']);
  });

  it('dimensions hors d’un bac réglable : rien', () => {
    dims.set(null);
    place.setTankDimensions(DEFAULT_TANK);
    expect(calls).toEqual([]);
  });

  it('forme du bassin : inchangée ignorée, nouvelle appliquée', () => {
    world = createWorld(5, [], [], [], 'bassin') as MutableWorld;
    place.setPondShape('rectangle');
    expect(calls).toEqual([]);
    place.setPondShape('haricot');
    expect(world.shape).toBe('haricot');
    expect(calls).toEqual(['chute', 'dimensions', 'effectifs', 'vue:top', 'sauvegarde', 'image']);
  });

  it('dimensions ou forme en capture : rien, pas même le relevé de population (#1319)', () => {
    capture = true;
    place.setTankDimensions({ ...DEFAULT_TANK, width: 1.4 });
    world = createWorld(5, [], [], [], 'bassin') as MutableWorld;
    place.setPondShape('haricot');
    expect(world.shape ?? 'rectangle').toBe('rectangle');
    expect(calls).toEqual([]);
  });
});
