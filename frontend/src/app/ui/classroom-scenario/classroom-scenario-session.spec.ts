import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { NITROGEN_CYCLE_SCENARIO, NITROGEN_OBSERVATION } from '../../sim/classroom-scenario';
import { parseWorld, serializeWorld } from '../../sim/save';
import { applySpeciesCountsInPlace } from '../../sim/species-counts';
import { cloneWorld, createDefaultWorld } from '../../sim/world';
import type { MutableWorld, World } from '../../sim/world-types';
import type { MutableWaterState } from '../../sim/water';
import { ClassroomScenarioSession, type ScenarioHost } from './classroom-scenario-session';

/** Hôte factice : garde le monde importé, compte les coupures de la sauvegarde. */
class FakeHost implements ScenarioHost {
  world: World | null = null;
  suspended = 0;
  accept = true;
  readonly tick = signal(0);
  readonly saves = { suspendAutosave: () => (this.suspended += 1) };
  importSave(text: string): boolean {
    const result = parseWorld(text);
    if (!this.accept || !result.ok) {
      return false;
    }
    this.world = result.world;
    this.tick.update((n) => n + 1);
    return true;
  }
  water(): unknown {
    return this.tick();
  }
  population(): unknown {
    return null;
  }
  maintenance(): unknown {
    return null;
  }
  /** Remplace le bac affiché par `change(copie)`, comme un pas de simulation ou un geste. */
  update(change: (world: MutableWorld) => void): void {
    const next = cloneWorld(this.world!);
    change(next);
    this.world = next;
    this.tick.update((n) => n + 1);
  }
}

@Component({ template: '' })
class Root {
  readonly host = new FakeHost();
  readonly session = TestBed.inject(ClassroomScenarioSession);
  constructor() {
    this.session.follow(() => this.host);
  }
}

function setup() {
  TestBed.configureTestingModule({});
  const fixture = TestBed.createComponent(Root);
  const { host, session } = fixture.componentInstance;
  const settle = () => TestBed.tick();
  return { host, session, settle };
}

describe('ClassroomScenarioSession (#1117)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('lance le scénario : sauvegarde coupée avant l’import, bac de départ installé, première consigne', () => {
    const { host, session } = setup();
    expect(session.view()).toBeNull();

    expect(session.launch('cycle-azote')).toBe(true);

    expect(host.suspended).toBe(1);
    expect(host.world?.entities).toEqual([]);
    expect(host.world?.water.cycling).toBe(true);
    expect(session.view()?.scenario).toBe(NITROGEN_CYCLE_SCENARIO);
    expect(session.view()?.current?.id).toBe('add-fish');
    expect(session.view()?.done).toBe(0);
    expect(session.measure()).toBeNull();
    expect(session.launched()).toBe(1);
  });

  it('scénario inconnu ou bac refusé par l’hôte : rien ne démarre', () => {
    const { host, session } = setup();
    expect(session.launch('inconnu')).toBe(false);
    expect(host.suspended).toBe(0);
    host.accept = false;
    expect(session.launch('cycle-azote')).toBe(false);
    expect(session.view()).toBeNull();
    expect(session.launched()).toBe(0);
  });

  it('suit les relevés du bac jusqu’à la dernière consigne, mesure comprise', () => {
    const { host, session, settle } = setup();
    session.launch('cycle-azote');

    host.update((world) => {
      applySpeciesCountsInPlace(world, [{ species: 'guppy', count: 3 }]);
      world.nextFoodId += 1;
      world.time += 60;
    });
    settle();
    expect(session.view()?.current?.id).toBe('ammonia');
    expect(session.measure()).toEqual({
      compound: 'ammonia',
      value: 0,
      target: NITROGEN_OBSERVATION.ammonia,
    });

    host.update((world) => {
      const water = world.water as MutableWaterState;
      water.ammonia = 0.2;
      water.nitrite = 0.05;
      world.time += 60;
      world.maintenance = {
        lastDone: { waterChange: 0, filter: 0, waterTest: 0, prune: 0 },
        log: [
          { task: 'waterChange', time: world.time },
          { task: 'waterTest', time: world.time },
        ],
      };
    });
    settle();
    expect(session.view()?.current).toBeNull();
    expect(session.view()?.done).toBe(NITROGEN_CYCLE_SCENARIO.steps.length);
    expect(session.measure()).toBeNull();
  });

  it('sans scénario, les relevés du bac ne démarrent rien', () => {
    const { host, session, settle } = setup();
    host.importSave(serializeWorld(createDefaultWorld(2)));
    settle();
    expect(session.view()).toBeNull();
    expect(session.measure()).toBeNull();
  });
});
