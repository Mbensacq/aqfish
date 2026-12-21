// @vitest-environment node
import { setCareModeInPlace } from './care-mode';
import { ICH_AGGRAVATED_AT, ICH_VISIBLE_AT, ichStress, stepIchInPlace } from './disease';
import { setPopulation } from './population';
import { BACTERIA_STARTER_SECONDS } from './bacteria-starter';
import { SIM_DT } from './constants';
import { NEW_TANK_FILTER } from './filter-maturation';
import {
  doseTankStarter,
  EMPTY_QUARANTINE,
  immatureFilterPercent,
  QUARANTINE_DURATION_TEXT,
  QUARANTINE_TANK_SIZE,
  quarantineEnvironment,
  quarantineTanks,
  quarantineFacts,
  quarantineView,
  sameQuarantine,
  sickCount,
  treatTank,
} from './quarantine';
import { addTank, createRoom, findTank, type RoomState, type RoomTank } from './room-state';
import { serializeWorld } from './save';
import { transferFish } from './tank-transfer';
import { advance, cloneWorld } from './world';
import type { Entity, World } from './world-types';

function worldOf(room: RoomState, id: number): World {
  return (findTank(room, id) as { world: World }).world;
}

function withWorld(room: RoomState, id: number, world: World): RoomState {
  return { ...room, tanks: room.tanks.map((t) => (t.id === id ? { ...t, world } : t)) };
}

/** Les `n` premiers néons du bac `id` reçoivent les points blancs à l'âge `age`. */
function infectNeons(room: RoomState, id: number, n: number, age: number): RoomState {
  const world = cloneWorld(worldOf(room, id));
  let left = n;
  world.entities = world.entities.map((e): Entity => {
    if (left > 0 && e.species === 'neon') {
      left -= 1;
      return { ...e, ich: age };
    }
    return e;
  });
  return withWorld(room, id, world);
}

/**
 * Pièce de test : bac 0 tropical peuplé (bac principal), bac 1 petit bac tropical posé au sol,
 * vide (la quarantaine).
 */
function roomWithQuarantine(): RoomState {
  const room = createRoom(42, ['tropical']);
  const added = addTank(room, {
    environment: 'tropical',
    size: QUARANTINE_TANK_SIZE,
    placement: { supportId: null, x: 2.5, z: 2, quarter: 0 },
    name: 'Quarantaine',
  });
  if (!added.ok) {
    throw new Error(`pose refusée : ${added.reason}`);
  }
  return added.room;
}

/** Néons malades du bac `id`, dans l'ordre. */
function sickNeons(room: RoomState, id: number): Entity[] {
  return worldOf(room, id).entities.filter((e) => e.species === 'neon' && e.ich !== undefined);
}

/** Contagion seule du bac `world` sur `dt` secondes : nouveaux infectés (copie, aucun effet). */
function newInfections(world: World, dt: number): number {
  const animals = world.entities.map((e) => ({ id: e.id, species: e.species, ich: e.ich }));
  const before = animals.filter((a) => a.ich !== undefined).length;
  stepIchInPlace(
    animals,
    dt,
    ichStress(world.water, world.environment),
    world.environment,
    world.seed,
    world.tick,
  );
  return animals.filter((a) => a.ich !== undefined).length - before;
}

describe('quarantaine : isolement des traitements (#547)', () => {
  it('un traitement dans le bac B ne modifie ni l’eau ni les animaux du bac A', () => {
    let room = roomWithQuarantine();
    room = infectNeons(room, 0, 1, ICH_VISIBLE_AT);
    const sick = sickNeons(room, 0)[0];
    const moved = transferFish(room, 0, 1, sick.id);
    if (!moved.ok) throw new Error(moved.message);
    room = moved.room;
    const mainText = serializeWorld(worldOf(room, 0));
    const mainWorld = worldOf(room, 0);

    for (const kind of ['medicament', 'sel', 'chaleur'] as const) {
      const result = treatTank(room, 1, kind);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      room = result.room;
    }
    // Bac principal : même objet, même texte de sauvegarde ; eau sans produit.
    expect(worldOf(room, 0)).toBe(mainWorld);
    expect(serializeWorld(worldOf(room, 0))).toBe(mainText);
    expect(worldOf(room, 0).water.medication).toBeUndefined();
    expect(worldOf(room, 0).water.salt).toBeUndefined();
    // Quarantaine : médicament et sel dans l'eau.
    expect(worldOf(room, 1).water.medication ?? 0).toBeGreaterThan(0);
    expect(worldOf(room, 1).water.salt ?? 0).toBeGreaterThan(0);
  });

  it('le bac traité avance seul : le bac principal évolue comme sans quarantaine traitée', () => {
    let room = roomWithQuarantine();
    room = infectNeons(room, 0, 1, ICH_VISIBLE_AT);
    const moved = transferFish(room, 0, 1, sickNeons(room, 0)[0].id);
    if (!moved.ok) throw new Error(moved.message);
    const untreated = moved.room;
    const treated = treatTank(untreated, 1, 'medicament');
    if (!treated.ok) throw new Error(treated.message);
    const a = advance(worldOf(untreated, 0), 120);
    const b = advance(worldOf(treated.room, 0), 120);
    expect(serializeWorld(b)).toBe(serializeWorld(a));
  });

  it('pure : la pièce d’origine n’est pas modifiée', () => {
    let room = infectNeons(roomWithQuarantine(), 1, 0, 0);
    room = infectNeons(room, 0, 2, ICH_VISIBLE_AT);
    const texts = room.tanks.map((t) => serializeWorld(t.world));
    const result = treatTank(room, 0, 'medicament');
    expect(result.ok).toBe(true);
    expect(room.tanks.map((t) => serializeWorld(t.world))).toEqual(texts);
  });

  it('refus sans changement : bac inconnu, aucun malade, mode décor, traitement inconnu', () => {
    const room = roomWithQuarantine();
    const unknown = treatTank(room, 99, 'sel');
    expect(unknown).toEqual({
      ok: false,
      room,
      message: 'Bac introuvable',
      texts: { quarantine: { key: 'unknownTank' } },
    });
    // La quarantaine est vide : aucun malade à soigner.
    const empty = treatTank(room, 1, 'medicament');
    expect(empty.ok).toBe(false);
    expect(empty.room).toBe(room);
    const decor = cloneWorld(worldOf(room, 1));
    setCareModeInPlace(decor, 'decor');
    const inDecor = treatTank(withWorld(room, 1, decor), 1, 'sel');
    expect(inDecor.ok).toBe(false);
    if (!inDecor.ok) expect(inDecor.message).toContain('mode décor');
    const bogus = treatTank(room, 1, 'vinaigre' as never);
    expect(bogus.ok).toBe(false);
  });
});

describe('quarantaine : la maladie suit l’animal (#547)', () => {
  it('un animal transféré malade garde sa maladie et son avancement', () => {
    let room = roomWithQuarantine();
    const world = cloneWorld(worldOf(room, 0));
    const neon = world.entities.find((e) => e.species === 'neon') as Entity;
    world.entities = world.entities.map((e) =>
      e.id === neon.id ? { ...e, ich: 400, velvet: 250, finRot: 300, health: 0.6 } : e,
    );
    room = withWorld(room, 0, world);
    const moved = transferFish(room, 0, 1, neon.id);
    if (!moved.ok) throw new Error(moved.message);
    const arrived = worldOf(moved.room, 1).entities.find((e) => e.id === moved.id) as Entity;
    expect(arrived.ich).toBe(400);
    expect(arrived.velvet).toBe(250);
    expect(arrived.finRot).toBe(300);
    expect(arrived.health).toBe(0.6);
    expect(sickCount(findTank(moved.room, 1) as never)).toBe(1);
    expect(sickCount(findTank(moved.room, 0) as never)).toBe(0);
  });

  it('un animal sain arrive sain : aucun champ de maladie ajouté', () => {
    const room = roomWithQuarantine();
    const neon = worldOf(room, 0).entities.find((e) => e.species === 'neon') as Entity;
    const moved = transferFish(room, 0, 1, neon.id);
    if (!moved.ok) throw new Error(moved.message);
    const arrived = worldOf(moved.room, 1).entities.find((e) => e.id === moved.id) as Entity;
    expect('ich' in arrived).toBe(false);
    expect('velvet' in arrived).toBe(false);
    expect('finRot' in arrived).toBe(false);
  });

  it('la contagion du bac d’origine cesse après le départ des malades', () => {
    let room = roomWithQuarantine();
    room = infectNeons(room, 0, 3, ICH_AGGRAVATED_AT);
    // Avant : trois contagieux, sur 10 minutes, d'autres poissons sont infectés.
    expect(ichStress(worldOf(room, 0).water, 'tropical')).toBe(0);
    expect(newInfections(worldOf(room, 0), 600)).toBeGreaterThan(0);
    for (const sick of sickNeons(room, 0)) {
      const moved = transferFish(room, 0, 1, sick.id);
      if (!moved.ok) throw new Error(moved.message);
      room = moved.room;
    }
    expect(sickNeons(room, 0)).toEqual([]);
    // Après : plus aucun contagieux, aucune nouvelle infection, même sur une heure.
    expect(newInfections(worldOf(room, 0), 3600)).toBe(0);
    // Le bac principal, avancé pas à pas, reste sain ; les malades le restent en quarantaine.
    const main = advance(worldOf(room, 0), 600);
    expect(main.entities.some((e) => e.ich !== undefined)).toBe(false);
    const quarantine = advance(worldOf(room, 1), 600);
    expect(quarantine.entities.filter((e) => e.ich !== undefined)).toHaveLength(3);
  }, 30_000);

  it('retour : l’animal soigné revient au bac principal par le même transfert', () => {
    let room = roomWithQuarantine();
    room = infectNeons(room, 0, 1, ICH_VISIBLE_AT);
    const out = transferFish(room, 0, 1, sickNeons(room, 0)[0].id);
    if (!out.ok) throw new Error(out.message);
    const back = transferFish(out.room, 1, 0, out.id);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(worldOf(back.room, 1).entities).toEqual([]);
    expect(sickNeons(back.room, 0)).toHaveLength(1);
  });

  it('graines différentes : l’isolement ne dépend pas de la graine', () => {
    for (const seed of [1, 7, 123456]) {
      let room = createRoom(seed, ['tropical']);
      const added = addTank(room, {
        environment: 'tropical',
        size: 'petit',
        placement: { supportId: null, x: -2.5, z: 2, quarter: 0 },
      });
      if (!added.ok) throw new Error(added.reason);
      room = infectNeons(added.room, 0, 1, ICH_VISIBLE_AT);
      const out = transferFish(room, 0, 1, sickNeons(room, 0)[0].id);
      if (!out.ok) throw new Error(out.message);
      const main = worldOf(out.room, 0);
      const treated = treatTank(out.room, 1, 'medicament');
      expect(treated.ok).toBe(true);
      if (treated.ok) expect(worldOf(treated.room, 0)).toBe(main);
    }
  });
});

describe('quarantaine : bacs et textes (#547)', () => {
  it('environnement : celui du bac de la pièce, aucun au jardin', () => {
    expect(quarantineEnvironment('tropical')).toBe('tropical');
    expect(quarantineEnvironment('eaufroide')).toBe('eaufroide');
    expect(quarantineEnvironment('recif')).toBe('recif');
    expect(quarantineEnvironment('bassin')).toBeNull();
  });

  it('bacs de quarantaine possibles : les bacs posés, hors bac sélectionné', () => {
    const room = roomWithQuarantine();
    expect(quarantineTanks(room, 0).map((t) => t.id)).toEqual([1]);
    expect(quarantineTanks(createRoom(3, ['tropical', 'recif']), 0)).toEqual([]);
  });

  it('la durée affichée est sourcée et marquée approximation de jeu', () => {
    expect(QUARANTINE_DURATION_TEXT).toContain('UC Davis');
    expect(QUARANTINE_DURATION_TEXT).toContain('approximation de jeu');
  });

  it('bac vide : aucun malade', () => {
    const room = setPopulation(worldOf(roomWithQuarantine(), 0), 'neon', 0);
    expect(sickCount({ world: room })).toBe(0);
  });
});

describe('quarantaine : vue de la liste des bacs (#547)', () => {
  it('liste les bacs posés, leurs espèces et leurs malades', () => {
    let room = roomWithQuarantine();
    room = infectNeons(room, 0, 2, ICH_VISIBLE_AT);
    const moved = transferFish(room, 0, 1, sickNeons(room, 0)[0].id);
    if (!moved.ok) throw new Error(moved.message);
    const main = findTank(moved.room, 0) as RoomTank;
    const view = quarantineView(moved.room, 0, main);
    const { temperature, ph } = worldOf(moved.room, 1).water;
    expect(view).toEqual({
      tanks: [
        {
          id: 1,
          name: 'Quarantaine',
          species: ['neon'],
          sick: 1,
          filter: 5,
          treating: false,
          water: { temperature, ph },
        },
      ],
      sickHere: 1,
    });
    expect(sameQuarantine(view, quarantineView(moved.room, 0, main))).toBe(true);
    expect(sameQuarantine(view, { ...view, tanks: [{ ...view.tanks[0], sick: 0 }] })).toBe(false);
    expect(sameQuarantine(view, EMPTY_QUARANTINE)).toBe(false);
    expect(sameQuarantine(view, { ...view, sickHere: 0 })).toBe(false);
    expect(sameQuarantine(view, { ...view, tanks: [{ ...view.tanks[0], species: [] }] })).toBe(
      false,
    );
    expect(
      sameQuarantine(view, { ...view, tanks: [{ ...view.tanks[0], species: ['guppy'] }] }),
    ).toBe(false);
    expect(sameQuarantine(view, { ...view, tanks: [{ ...view.tanks[0], name: 'X' }] })).toBe(false);
    expect(sameQuarantine(view, { ...view, tanks: [{ ...view.tanks[0], filter: null }] })).toBe(
      false,
    );
    expect(sameQuarantine(view, { ...view, tanks: [{ ...view.tanks[0], treating: true }] })).toBe(
      false,
    );
    // Eau du bac posé (#1277) : température et pH comparés, une eau absente n'égale qu'une absente.
    const water = view.tanks[0].water!;
    const withWater = (w: typeof water | undefined) => ({
      ...view,
      tanks: [{ ...view.tanks[0], water: w }],
    });
    expect(sameQuarantine(view, withWater({ ...water }))).toBe(true);
    expect(sameQuarantine(view, withWater({ ...water, temperature: water.temperature + 1 }))).toBe(
      false,
    );
    expect(sameQuarantine(view, withWater({ ...water, ph: water.ph + 0.1 }))).toBe(false);
    expect(sameQuarantine(view, withWater(undefined))).toBe(false);
    expect(sameQuarantine(withWater(undefined), withWater(undefined))).toBe(true);
  });

  it('faits des scénarios : l’eau de chaque bac posé, dans l’ordre de la liste (#1277)', () => {
    const room = roomWithQuarantine();
    const view = quarantineView(room, 0, findTank(room, 0) as RoomTank);
    const { temperature, ph } = worldOf(room, 1).water;
    expect(quarantineFacts(view).waters).toEqual([{ temperature, ph }]);
    expect(quarantineFacts(EMPTY_QUARANTINE).waters).toBeUndefined();
    const dry = { ...view, tanks: [{ ...view.tanks[0], water: undefined }] };
    expect(quarantineFacts(dry).waters).toEqual([]);
  });
});

describe('amorce de bactéries d’un bac posé (#553)', () => {
  it('filtre neuf du bac posé : amorcé seul, le bac principal garde son eau au bit près', () => {
    const room = roomWithQuarantine();
    const mainBefore = serializeWorld(worldOf(room, 0));
    expect(worldOf(room, 1).water.filter).toBe(NEW_TANK_FILTER);
    const result = doseTankStarter(room, 1);
    if (!result.ok) throw new Error(result.message);
    expect(result.outcome.message).toContain('Amorce de bactéries versée');
    expect(result.outcome.message).toContain('5 %');
    expect(worldOf(result.room, 1).water.bacteriaStarter).toBe(1);
    // Le bac principal est le même objet ; la pièce d'origine n'est pas modifiée.
    expect(worldOf(result.room, 0)).toBe(worldOf(room, 0));
    expect(serializeWorld(worldOf(result.room, 0))).toBe(mainBefore);
    expect(worldOf(room, 1).water.bacteriaStarter).toBeUndefined();
  });

  it('le filtre amorcé mûrit plus vite que sans amorce', () => {
    const room = roomWithQuarantine();
    const dosed = doseTankStarter(room, 1);
    if (!dosed.ok) throw new Error(dosed.message);
    const steps = Math.round(BACTERIA_STARTER_SECONDS / 4 / SIM_DT);
    const plain = advance(worldOf(room, 1), steps);
    const helped = advance(worldOf(dosed.room, 1), steps);
    expect(helped.water.filter).toBeGreaterThan(plain.water.filter + 0.05);
  }, 30_000);

  it('refus sans changement : bac inconnu, filtre mûr, amorce encore active, mode décor', () => {
    const room = roomWithQuarantine();
    const unknown = doseTankStarter(room, 99);
    expect(unknown).toEqual({
      ok: false,
      room,
      message: 'Bac introuvable',
      texts: { quarantine: { key: 'unknownTank' } },
    });
    // Bac de départ : filtre mûr.
    const mature = doseTankStarter(room, 0);
    expect(mature.ok).toBe(false);
    expect(mature.room).toBe(room);
    if (!mature.ok) expect(mature.message).toContain('Filtre déjà mûr');
    // Deuxième dose aussitôt : refusée.
    const first = doseTankStarter(room, 1);
    if (!first.ok) throw new Error(first.message);
    const second = doseTankStarter(first.room, 1);
    expect(second.ok).toBe(false);
    expect(second.room).toBe(first.room);
    if (!second.ok) expect(second.message).toContain('Amorce encore active');
    // Mode décor : refus.
    const decor = cloneWorld(worldOf(room, 1));
    setCareModeInPlace(decor, 'decor');
    const decorRoom = withWorld(room, 1, decor);
    const refused = doseTankStarter(decorRoom, 1);
    expect(refused).toEqual({
      ok: false,
      room: decorRoom,
      message: '« Quarantaine » est en mode décor : pas de soins',
      texts: { quarantine: { key: 'decor', params: { name: 'Quarantaine' } } },
    });
  });

  it('avancement du filtre : en pour cent tant qu’il n’est pas mûr, puis null', () => {
    const room = roomWithQuarantine();
    expect(immatureFilterPercent(findTank(room, 1) as RoomTank)).toBe(5);
    expect(immatureFilterPercent(findTank(room, 0) as RoomTank)).toBeNull();
    const half = cloneWorld(worldOf(room, 1));
    (half.water as { filter: number }).filter = 0.29;
    expect(immatureFilterPercent({ world: half })).toBe(29);
    (half.water as { filter: number }).filter = 1;
    expect(immatureFilterPercent({ world: half })).toBeNull();
    // Graine différente : même filtre neuf.
    const other = addTank(createRoom(7, ['tropical']), {
      environment: 'tropical',
      size: QUARANTINE_TANK_SIZE,
      placement: { supportId: null, x: 2.5, z: 2, quarter: 0 },
    });
    if (!other.ok) throw new Error(other.reason);
    expect(immatureFilterPercent(findTank(other.room, 1) as RoomTank)).toBe(5);
  });
});
