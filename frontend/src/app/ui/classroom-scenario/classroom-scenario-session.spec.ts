import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { NITROGEN_CYCLE_SCENARIO, NITROGEN_OBSERVATION } from '../../sim/classroom-scenario';
import {
  PLANTS_NITRATE_SCENARIO,
  PLANTS_START_NITRATE,
  PLANTS_TARGET_NITRATE,
  PLANTS_TO_ADD,
} from '../../sim/classroom-scenarios';
import { setDecorInPlace } from '../../sim/decor-edit';
import { EMPTY_QUARANTINE, type QuarantineView } from '../../sim/quarantine';
import { AUTO_HINT_DELAY_SECONDS } from '../../sim/scenario-hint';
import { parseWorld, serializeWorld } from '../../sim/save';
import { applySpeciesCountsInPlace } from '../../sim/species-counts';
import { cloneWorld, createDefaultWorld } from '../../sim/world';
import type { MutableWorld, World } from '../../sim/world-types';
import type { MutableWaterState } from '../../sim/water';
import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import { ClassroomScenarioSession, type ScenarioHost } from './classroom-scenario-session';
import {
  SCENARIO_COMPLETIONS_CLOCK,
  SCENARIO_COMPLETIONS_STORE,
  SCENARIO_DETAILS_STORAGE_KEY,
  ScenarioCompletions,
} from './scenario-completions';
import { DEFAULT_SAVE_SETTINGS } from '../../sim/save-settings';

/** Hôte factice : garde le monde importé, compte les coupures de la sauvegarde. */
class FakeHost implements ScenarioHost {
  world: World | null = null;
  suspended = 0;
  resumed = 0;
  accept = true;
  readonly tick = signal(0);
  /** Bacs de quarantaine de la pièce (#1177), comme la liste des bacs de l'hôte. */
  readonly quarantine = signal<QuarantineView>(EMPTY_QUARANTINE);
  readonly saves = {
    suspendAutosave: () => (this.suspended += 1),
    resumeAutosave: () => (this.resumed += 1),
  };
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

function setup(store: KeyValueStore = createFallbackStore(null)) {
  TestBed.configureTestingModule({
    providers: [{ provide: SCENARIO_COMPLETIONS_STORE, useValue: store }],
  });
  const fixture = TestBed.createComponent(Root);
  const { host, session } = fixture.componentInstance;
  const settle = () => TestBed.tick();
  const completions = TestBed.inject(ScenarioCompletions);
  return { host, session, settle, completions };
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

  it('import refusé au lancement : la sauvegarde automatique reprend (#1126)', () => {
    const { host, session } = setup();
    host.accept = false;
    expect(session.launch('cycle-azote')).toBe(false);
    expect(host.suspended).toBe(1);
    expect(host.resumed).toBe(1);
  });

  it('import refusé pendant un scénario : la sauvegarde reste coupée, le scénario continue', () => {
    const { host, session } = setup();
    expect(session.launch('cycle-azote')).toBe(true);
    const shown = host.world;
    host.accept = false;
    expect(session.launch('cycle-azote')).toBe(false);
    expect(host.resumed).toBe(0);
    expect(host.world).toBe(shown);
    expect(session.view()?.scenario).toBe(NITROGEN_CYCLE_SCENARIO);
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

  it('bilan (#1134) : absent pendant le scénario, puis consignes, durée et pics relevés', () => {
    const { host, session, settle } = setup();
    expect(session.report()).toBeNull();
    session.launch('cycle-azote');
    expect(session.report()).toBeNull();
    const startedAt = host.world!.time;

    host.update((world) => {
      applySpeciesCountsInPlace(world, [{ species: 'guppy', count: 3 }]);
      world.nextFoodId += 1;
      (world.water as MutableWaterState).ammonia = 0.3;
      world.time += 60;
    });
    settle();
    expect(session.report()).toBeNull();

    host.update((world) => {
      const water = world.water as MutableWaterState;
      water.ammonia = 0.05;
      water.nitrite = 0.04;
      world.time += 1140;
      world.maintenance = {
        lastDone: { waterChange: 0, filter: 0, waterTest: 0, prune: 0 },
        log: [
          { task: 'waterTest', time: world.time },
          { task: 'waterChange', time: world.time },
        ],
      };
    });
    settle();
    const report = session.report();
    expect(report?.steps).toEqual(NITROGEN_CYCLE_SCENARIO.steps.map((step) => step.id));
    expect(report?.gameHours).toBeCloseTo(((host.world!.time - startedAt) * 24) / 1200, 9);
    expect(report?.peaks.compounds.ammonia).toBe(0.3);
    expect(report?.peaks.compounds.nitrite).toBe(0.04);
  });

  it('« Les plantes et les nitrates » (#1131) : mesure des nitrates contre un objectif « au plus »', () => {
    const { host, session, settle } = setup();
    session.launch('plantes-nitrates');
    const plant = createDefaultWorld(1, 'tropical').decor.find((item) => item.kind === 'plant')!;

    host.update((world) => {
      world.time += 60;
      world.nextFoodId += 1;
      world.maintenance = {
        lastDone: { waterChange: 0, filter: 0, waterTest: 0, prune: 0 },
        log: [{ task: 'waterTest', time: world.time }],
      };
      setDecorInPlace(world, [
        ...world.decor,
        ...Array.from({ length: PLANTS_TO_ADD }, (_, i) => ({
          ...plant,
          x: -0.45 + i * 0.1,
          seed: 900 + i,
        })),
      ]);
    });
    settle();
    expect(session.view()?.current?.id).toBe('nitrate');
    expect(session.measure()).toEqual({
      compound: 'nitrate',
      value: PLANTS_START_NITRATE,
      target: PLANTS_TARGET_NITRATE,
    });

    host.update((world) => {
      (world.water as MutableWaterState).nitrate = PLANTS_TARGET_NITRATE;
      world.time += 60;
    });
    settle();
    expect(session.view()?.done).toBe(PLANTS_NITRATE_SCENARIO.steps.length);
    expect(session.measure()).toBeNull();
  });

  it('scénario réussi (#1135) : noté une fois toutes les consignes faites, pas avant', () => {
    const store = createFallbackStore(null);
    const { host, session, settle, completions } = setup(store);
    session.launch('plantes-nitrates');
    const plant = createDefaultWorld(1, 'tropical').decor.find((item) => item.kind === 'plant')!;
    host.update((world) => {
      world.time += 60;
      world.nextFoodId += 1;
      world.maintenance = {
        lastDone: { waterChange: 0, filter: 0, waterTest: 0, prune: 0 },
        log: [{ task: 'waterTest', time: world.time }],
      };
      setDecorInPlace(world, [
        ...world.decor,
        ...Array.from({ length: PLANTS_TO_ADD }, (_, i) => ({ ...plant, seed: 900 + i })),
      ]);
    });
    settle();
    // Une consigne reste à faire : rien n'est noté.
    expect(completions.done()).toEqual([]);

    host.update((world) => {
      (world.water as MutableWaterState).nitrate = PLANTS_TARGET_NITRATE;
      world.time += 60;
    });
    settle();
    expect(completions.done()).toEqual(['plantes-nitrates']);
    expect(store.read('aqfish.scenarios-reussis.v1')).toBe('["plantes-nitrates"]');

    // Relevés suivants : la liste ne change pas, sans doublon.
    host.update((world) => (world.time += 60));
    settle();
    expect(completions.done()).toEqual(['plantes-nitrates']);
  });

  it('« Un nouvel arrivant » : la quarantaine de la pièce coche l’isolement puis le soin (#1177)', () => {
    const { host, session, settle } = setup();
    expect(session.launch('nouvel-arrivant')).toBe(true);
    settle();
    expect(session.view()?.current?.id).toBe('isolate');
    const tank = { id: 1, name: 'Quarantaine', species: [], sick: 0, filter: 5, treating: false };
    host.quarantine.set({ tanks: [tank], sickHere: 1 });
    settle();
    expect(session.view()?.current?.id).toBe('isolate');
    const guppy = { ...tank, species: ['guppy' as const], sick: 1 };
    host.quarantine.set({ tanks: [guppy], sickHere: 0 });
    settle();
    expect(session.view()?.current?.id).toBe('treat');
    host.quarantine.set({ tanks: [{ ...guppy, treating: true }], sickHere: 0 });
    settle();
    expect(session.view()?.current?.id).toBe('observe');
  });

  it('sans scénario, les relevés du bac ne démarrent rien', () => {
    const { host, session, settle } = setup();
    host.importSave(serializeWorld(createDefaultWorld(2)));
    settle();
    expect(session.view()).toBeNull();
    expect(session.measure()).toBeNull();
  });
});

describe('ClassroomScenarioSession, lien de la page (#1119)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('scénario connu : lancé dès que l’hôte a son bac, une seule fois', () => {
    const { host, session, settle } = setup();
    expect(session.openFromLink('?scenario=cycle-azote').kind).toBe('ok');
    settle();
    // Pas encore de bac : rien n'est lancé, la demande attend.
    expect(session.view()).toBeNull();
    expect(host.suspended).toBe(0);

    host.world = createDefaultWorld(5);
    host.tick.update((n) => n + 1);
    settle();
    expect(session.view()?.scenario).toBe(NITROGEN_CYCLE_SCENARIO);
    expect(host.suspended).toBe(1);
    expect(session.launched()).toBe(1);
    expect(session.unknownLinkId()).toBeNull();
    // Le relevé qui a lancé le scénario portait sur le bac d'avant (avec ses poissons) : il ne
    // doit pas cocher « Ajouter trois poissons » sur le bac de départ, vide (#1134).
    expect(createDefaultWorld(5).entities.length).toBeGreaterThanOrEqual(3);
    expect(session.view()?.done).toBe(0);

    // Les relevés suivants ne relancent pas le scénario.
    host.tick.update((n) => n + 1);
    settle();
    expect(session.launched()).toBe(1);
    expect(host.suspended).toBe(1);
  });

  it('identifiant inconnu : message, rien de lancé, bac inchangé ; fermeture du message', () => {
    const { host, session, settle } = setup();
    host.world = createDefaultWorld(5);
    const shown = host.world;
    expect(session.openFromLink('?scenario=maree-noire')).toEqual({
      kind: 'unknown',
      id: 'maree-noire',
    });
    host.tick.update((n) => n + 1);
    settle();
    expect(session.unknownLinkId()).toBe('maree-noire');
    expect(session.view()).toBeNull();
    expect(host.suspended).toBe(0);
    expect(host.world).toBe(shown);

    session.dismissUnknownLink();
    expect(session.unknownLinkId()).toBeNull();
  });

  it('sans paramètre : ni message ni lancement', () => {
    const { host, session, settle } = setup();
    expect(session.openFromLink('?seed=3').kind).toBe('none');
    host.world = createDefaultWorld(5);
    host.tick.update((n) => n + 1);
    settle();
    expect(session.unknownLinkId()).toBeNull();
    expect(session.view()).toBeNull();
    expect(host.suspended).toBe(0);
  });

  it('bac refusé par l’hôte : la demande n’est pas retentée', () => {
    const { host, session, settle } = setup();
    host.accept = false;
    session.openFromLink('?scenario=cycle-azote');
    host.world = createDefaultWorld(5);
    host.tick.update((n) => n + 1);
    settle();
    expect(session.view()).toBeNull();
    host.accept = true;
    host.tick.update((n) => n + 1);
    settle();
    expect(session.view()).toBeNull();
    expect(session.launched()).toBe(0);
  });
});

describe('ClassroomScenarioSession, indices des consignes (#1180)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('sans scénario : pas d’indice, et le demander ne fait rien', () => {
    const { session } = setup();
    session.showHint();
    expect(session.hintShown()).toBe(false);
  });

  it('« Un indice » l’affiche tout de suite ; la consigne cochée le cache', () => {
    const { host, session, settle } = setup();
    session.launch('cycle-azote');
    settle();
    expect(session.hintShown()).toBe(false);
    session.showHint();
    expect(session.hintShown()).toBe(true);

    host.update((world) => {
      applySpeciesCountsInPlace(world, [{ species: 'guppy', count: 3 }]);
      world.time += 1;
    });
    settle();
    expect(session.view()?.current?.id).toBe('feed');
    expect(session.hintShown()).toBe(false);
  });

  it('indice automatique : rien juste avant le délai sans progrès, affiché pile au délai', () => {
    const { host, session, settle } = setup();
    session.launch('cycle-azote');
    settle();
    const start = host.world!.time;
    host.update((world) => (world.time = start + AUTO_HINT_DELAY_SECONDS - 1));
    settle();
    expect(session.hintShown()).toBe(false);
    host.update((world) => (world.time = start + AUTO_HINT_DELAY_SECONDS));
    settle();
    expect(session.view()?.current?.id).toBe('add-fish');
    expect(session.hintShown()).toBe(true);
  });

  it('le délai repart de la dernière consigne cochée, pas du lancement', () => {
    const { host, session, settle } = setup();
    session.launch('cycle-azote');
    settle();
    const start = host.world!.time;
    const checked = start + AUTO_HINT_DELAY_SECONDS - 10;
    host.update((world) => {
      applySpeciesCountsInPlace(world, [{ species: 'guppy', count: 3 }]);
      world.time = checked;
    });
    settle();
    expect(session.view()?.current?.id).toBe('feed');
    host.update((world) => (world.time = start + AUTO_HINT_DELAY_SECONDS));
    settle();
    expect(session.hintShown()).toBe(false);
    host.update((world) => (world.time = checked + AUTO_HINT_DELAY_SECONDS));
    settle();
    expect(session.hintShown()).toBe(true);
  });

  it('scénario terminé : plus d’indice', () => {
    const { host, session, settle } = setup();
    session.launch('cycle-azote');
    settle();
    session.showHint();
    host.update((world) => {
      applySpeciesCountsInPlace(world, [{ species: 'guppy', count: 3 }]);
      world.nextFoodId += 1;
      (world.water as MutableWaterState).ammonia = 0.3;
      (world.water as MutableWaterState).nitrite = 0.3;
      world.time += 3 * AUTO_HINT_DELAY_SECONDS;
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
    expect(session.hintShown()).toBe(false);
  });
});

describe('ClassroomScenarioSession, indices comptés pour le bilan de la classe (#1212)', () => {
  afterEach(() => TestBed.resetTestingModule());

  /** Bac où toutes les consignes de « Le cycle de l'azote » sont faites d'un coup. */
  function finishNitrogen(world: MutableWorld): void {
    applySpeciesCountsInPlace(world, [{ species: 'guppy', count: 3 }]);
    world.nextFoodId += 1;
    (world.water as MutableWaterState).ammonia = 0.3;
    (world.water as MutableWaterState).nitrite = 0.3;
    world.time += 3 * AUTO_HINT_DELAY_SECONDS;
    world.maintenance = {
      lastDone: { waterChange: 0, filter: 0, waterTest: 0, prune: 0 },
      log: [
        { task: 'waterChange', time: world.time },
        { task: 'waterTest', time: world.time },
      ],
    };
  }

  it('sans indice : zéro, noté avec la date du jour à la réussite', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: SCENARIO_COMPLETIONS_CLOCK, useValue: () => new Date(2026, 11, 16, 23, 59) },
      ],
    });
    const store = createFallbackStore(null);
    const { host, session, settle, completions } = setup(store);
    session.launch('cycle-azote');
    settle();
    expect(session.hintsUsed()).toBe(0);
    host.update(finishNitrogen);
    settle();
    expect(completions.details()).toEqual({ 'cycle-azote': { date: '2026-12-16', hints: 0 } });
    expect(store.read(SCENARIO_DETAILS_STORAGE_KEY)).toBe(
      '{"cycle-azote":{"date":"2026-12-16","hints":0}}',
    );
  });

  it('indice demandé puis consigne cochée : compté une fois, même si plusieurs consignes passent', () => {
    const { host, session, settle, completions } = setup();
    session.launch('cycle-azote');
    settle();
    session.showHint();
    expect(session.hintsUsed()).toBe(1);
    host.update(finishNitrogen);
    settle();
    expect(session.view()?.current).toBeNull();
    expect(session.hintsUsed()).toBe(1);
    expect(completions.details()['cycle-azote'].hints).toBe(1);
  });

  it('indice automatique affiché : compté ; un nouveau lancement repart de zéro', () => {
    const { host, session, settle } = setup();
    session.launch('cycle-azote');
    settle();
    const start = host.world!.time;
    host.update((world) => (world.time = start + AUTO_HINT_DELAY_SECONDS));
    settle();
    expect(session.hintsUsed()).toBe(1);
    host.update((world) => applySpeciesCountsInPlace(world, [{ species: 'guppy', count: 3 }]));
    settle();
    expect(session.view()?.current?.id).toBe('feed');
    expect(session.hintsUsed()).toBe(1);

    session.launch('cycle-azote');
    settle();
    expect(session.hintsUsed()).toBe(0);
  });

  it('format de la sauvegarde du bac inchangé : aucun champ du bilan de la classe', () => {
    const { host, session, settle, completions } = setup();
    session.launch('cycle-azote');
    settle();
    session.showHint();
    host.update(finishNitrogen);
    const before = serializeWorld(host.world!, DEFAULT_SAVE_SETTINGS);
    settle();
    expect(completions.details()['cycle-azote']).toBeDefined();
    const after = serializeWorld(host.world!, DEFAULT_SAVE_SETTINGS);
    expect(after).toBe(before);
    expect(after).not.toMatch(/"hints"|scenarios-details|scenarios-reussis/);
  });
});
