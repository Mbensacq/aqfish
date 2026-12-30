import { deriveSeed } from '../core/random/prng';
import { SIM_DT } from './constants';
import { createDayClock } from './daylight';
import { DEFAULT_DECOR } from './decor';
import { environmentById } from './environment';
import { hungerPerSecond } from './feeding';
import { setPopulation } from './population';
import {
  createRoom,
  defaultTankName,
  findTank,
  MAX_ROOM_TANKS,
  MAX_TANK_NAME_LENGTH,
  normalizeTankName,
  placeOf,
  renameTank,
  resolveSelectedTank,
  roomWorlds,
  stepRoom,
  syncRoom,
  TANK_SEED_SALT,
  tankSeed,
  type RoomState,
} from './room-state';
import { serializeWorld } from './save';
import { SPECIES } from './species';
import { advance, changeWorldWater, createDefaultWorld, createWorld, feed } from './world';
import type { World } from './world-types';
import { FRESH_PH } from './water-ph';
import { NITROGEN_DAY_SCALE } from './water-units';

/** Texte complet d'un monde (schéma 1) : comparaison au bit près. */
const text = (world: World): string => serializeWorld(world);

describe('tankSeed : graines des bacs (ADR 0061)', () => {
  it('le bac 0 a la graine de la pièce', () => {
    expect(tankSeed(42, 0)).toBe(42);
    expect(tankSeed(0, 0)).toBe(0);
    expect(tankSeed(0xffffffff, 0)).toBe(0xffffffff);
  });

  it('les autres bacs ont une graine dérivée avec le sel, distincte du sous-générateur des poissons', () => {
    for (const id of [1, 2, 31, 0xffffffff]) {
      expect(tankSeed(42, id)).toBe(deriveSeed(deriveSeed(42, TANK_SEED_SALT), id));
      expect(tankSeed(42, id)).not.toBe(deriveSeed(42, id));
    }
    const seeds = new Set(Array.from({ length: MAX_ROOM_TANKS }, (_, id) => tankSeed(7, id)));
    expect(seeds.size).toBe(MAX_ROOM_TANKS);
  });

  it('refuse une graine ou un identifiant invalide', () => {
    expect(() => tankSeed(-1, 0)).toThrow(RangeError);
    expect(() => tankSeed(1.5, 1)).toThrow(RangeError);
    expect(() => tankSeed(42, -1)).toThrow(RangeError);
    expect(() => tankSeed(42, 2 ** 32)).toThrow(RangeError);
  });
});

describe('createRoom', () => {
  it('pièce par défaut : un bac tropical, identique au monde de départ', () => {
    const room = createRoom(42);
    expect(room).toMatchObject({ seed: 42, tick: 0, nextTankId: 1 });
    expect(room.tanks).toHaveLength(1);
    expect(room.tanks[0]).toMatchObject({ id: 0, name: 'Bac tropical', place: 'piece' });
    expect(text(room.tanks[0]!.world)).toBe(text(createDefaultWorld(42)));
  });

  it('plusieurs bacs : graines dérivées, bassin au jardin', () => {
    const room = createRoom(9, ['tropical', 'bassin', 'recif']);
    expect(room.tanks.map((t) => [t.id, t.place, t.world.seed])).toEqual([
      [0, 'piece', 9],
      [1, 'jardin', tankSeed(9, 1)],
      [2, 'piece', tankSeed(9, 2)],
    ]);
    expect(room.nextTankId).toBe(3);
  });

  it('refuse une pièce vide ou trop grande', () => {
    expect(() => createRoom(1, [])).toThrow(RangeError);
    expect(() =>
      createRoom(
        1,
        Array.from({ length: MAX_ROOM_TANKS + 1 }, () => 'tropical' as const),
      ),
    ).toThrow(RangeError);
  });
});

describe('stepRoom : temps commun, aucune lecture croisée', () => {
  /** Pièce de deux bacs dont l'un a une eau très différente (affamé, eau changée, nourri). */
  function twoTanks(): RoomState {
    const room = createRoom(42, ['tropical', 'recif']);
    const busy = changeWorldWater(feed(setPopulation(room.tanks[1]!.world, 'clown', 0), 0, 0));
    return { ...room, tanks: [room.tanks[0]!, { ...room.tanks[1]!, world: busy }] };
  }

  it('déterminisme : deux exécutions identiques donnent le même état', () => {
    const clock = createDayClock(6, 120, false);
    const a = stepRoom(stepRoom(twoTanks(), 120, clock), 80, clock);
    const b = stepRoom(stepRoom(twoTanks(), 120, clock), 80, clock);
    expect(a.tick).toBe(200);
    expect(a.tanks.map((t) => text(t.world))).toEqual(b.tanks.map((t) => text(t.world)));
  }, 30_000);

  it('chaque bac évolue comme s’il était seul (eau, population, hasard)', () => {
    const clock = createDayClock(20, 300, false);
    const room = twoTanks();
    const after = stepRoom(room, 300, clock);
    for (const [i, tank] of room.tanks.entries()) {
      expect(text(after.tanks[i]!.world)).toBe(text(advance(tank.world, 300, clock)));
    }
    // Le bac 0 ne dépend pas de son voisin : même résultat avec un voisin différent.
    const other = { ...room, tanks: [room.tanks[0]!] };
    expect(text(stepRoom(other, 300, clock).tanks[0]!.world)).toBe(text(after.tanks[0]!.world));
    expect(after.tanks[0]!.world.water).not.toEqual(after.tanks[1]!.world.water);
  });

  it('est pure et accepte zéro pas', () => {
    const room = twoTanks();
    const before = room.tanks.map((t) => text(t.world));
    stepRoom(room, 50);
    expect(room.tanks.map((t) => text(t.world))).toEqual(before);
    const same = stepRoom(room, 0);
    expect(same.tick).toBe(0);
    expect(same.tanks.map((t) => t.world)).toEqual(room.tanks.map((t) => t.world));
    expect(() => stepRoom(room, -1)).toThrow(RangeError);
    expect(() => stepRoom(room, 0.5)).toThrow(RangeError);
  });
});

/**
 * Empreinte du bac tropical de graine 42 après 600 pas, relevée sur `main` (v1.3.2) ; changée
 * au cycle 514 (#1324) : les corydoras montent avaler de l'air jusqu'à la surface ; au cycle
 * 526 (#1327) : les guppys mâles paradent auprès des femelles.
 */
const GOLDEN_HASH = '13a4b5dc';
/** Composés azotés du bac affiché de ce test, relevés sur `main` (v1.29.6) avant #798. */
const BEFORE_798 = {
  ammonia: 0.03387303731560388,
  nitrite: 0.0003505855943115,
  nitrate: 0.000052365614301020484,
} as const;

/** Composés azotés du même bac relevés après le recalage sur le jour de jeu (#805). */
const AFTER_805 = {
  ammonia: 0.001463276741440777,
  nitrite: 0.0000019010318129728867,
  nitrate: 3.513761466260068e-8,
} as const;
/**
 * Composés azotés et pH du même bac depuis #821 (plantes actives) : les plantes en retirent un
 * peu et relèvent le pH d'autant.
 */
const AFTER_821 = {
  ammonia: 0.001459650409117813,
  nitrite: 0.000001897875575531862,
  nitrate: 3.505024738322309e-8,
  ph: 6.999911818873768,
} as const;
/**
 * Composés azotés et pH du même bac depuis #1163 (encrassement de l'éponge) : l'éponge, à peine
 * encrassée, convertit un peu moins d'ammoniaque ; les valeurs de #821 restent des bornes.
 */
const AFTER_1163 = {
  ammonia: 0.0014596511289783833,
  nitrite: 0.000001897696170789291,
  nitrate: 3.5044014761690795e-8,
  ph: 6.9999118188737866,
} as const;
/** pH du même bac relevé sur `main` (v1.30.1) avant #805. */
const BEFORE_805_PH = 6.999293968750003;

/** Empreinte FNV-1a 32 bits du texte complet d'un monde : « état haché ». */
function hashWorld(world: World): string {
  let hash = 0x811c9dc5;
  for (const char of text(world)) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

describe('stepRoom sauf le bac affiché (#316, lot 3b)', () => {
  /** Pièce de trois bacs : le bac 0 est le bac affiché, les autres avancent sans lui. */
  function threeTanks(seed: number): RoomState {
    return createRoom(seed, ['tropical', 'recif', 'eaufroide']);
  }

  it('un bac non affiché avance de N pas (eau, faim), de façon déterministe', () => {
    const clock = createDayClock(9, 120, false);
    const room = threeTanks(42);
    const a = stepRoom(room, 900, clock, 0);
    const b = stepRoom(threeTanks(42), 900, clock, 0);
    for (const i of [1, 2]) {
      const before = room.tanks[i]!.world;
      const after = a.tanks[i]!.world;
      expect(after.tick).toBe(before.tick + 900);
      expect(after.water).not.toEqual(before.water);
      expect(after.entities[0]!.hunger).toBeGreaterThan(before.entities[0]!.hunger);
      // Même graine, même état ; par lots ou d'un coup, même état aussi.
      expect(text(after)).toBe(text(b.tanks[i]!.world));
      const batched = stepRoom(
        stepRoom(stepRoom(room, 300, clock, 0), 300, clock, 0),
        300,
        clock,
        0,
      );
      expect(text(batched.tanks[i]!.world)).toBe(text(after));
    }
    // Autre graine, autre état.
    expect(text(stepRoom(threeTanks(43), 900, clock, 0).tanks[1]!.world)).not.toBe(
      text(a.tanks[1]!.world),
    );
  }, 30_000);

  it('le bac affiché n’est pas touché (même objet) et reste identique à l’avant-lot', () => {
    const clock = createDayClock(9, 120, false);
    // Bac affiché dans le décor d'avant #963 (sans radeaux de salvinia) : l'empreinte dorée
    // porte sur la boucle du bac affiché, pas sur le décor de départ, qui a changé depuis.
    const start = threeTanks(42);
    const tropical = environmentById('tropical');
    const before963 = createWorld(42, tropical.population, [], DEFAULT_DECOR, 'tropical');
    const room = {
      ...start,
      tanks: [{ ...start.tanks[0]!, world: before963 }, ...start.tanks.slice(1)],
    };
    const stepped = stepRoom(room, 600, clock, 0);
    expect(stepped.tanks[0]!.world).toBe(room.tanks[0]!.world);
    // L'hôte avance le bac affiché seul, en place : même état, avec ou sans voisins avancés.
    const alone = advance(room.tanks[0]!.world, 600, clock);
    const withRoom = advance(stepped.tanks[0]!.world, 600, clock);
    expect(hashWorld(withRoom)).toBe(hashWorld(alone));
    // Empreinte relevée sur `main` avant le lot 3b (v1.3.2) : la boucle du bac affiché n'a
    // pas changé. La pousse des plantes (#477, `water.plantGrowth`) est un état ajouté
    // depuis : retirée de l'empreinte, et vérifiée à part, tout le reste est identique.
    // Depuis #798, un bac à jeun ne produit plus que la part au repos : un tiers de
    // l'ammoniaque d'avant. Les composés azotés relevés sur `main` (v1.29.6) avant #798 sont
    // remis à leur place : tout le reste est identique à l'empreinte dorée, et les nouveaux
    // sont relevés à part (aucune nourriture dans ce bac). Depuis #805, l'azote et la dérive du
    // pH sont recalés sur le jour de jeu (`NITROGEN_DAY_SCALE`) : le pH relevé sur `main`
    // (v1.30.1) est remis lui aussi, et la nouvelle baisse vaut le huitième de l'ancienne.
    const { plantGrowth, spongeDirt, ...water } = alone.water;
    expect(plantGrowth).toBeDefined();
    // Depuis #1163, l'éponge du filtre s'encrasse (`water.spongeDirt`) : état ajouté, retiré de
    // l'empreinte et vérifié à part, comme la pousse des plantes.
    expect(spongeDirt).toBeGreaterThan(0);
    expect(spongeDirt).toBeLessThan(0.001);
    expect(Object.values(plantGrowth!).every((g) => g > 0 && g < 1)).toBe(true);
    // Depuis #821, les plantes du décor absorbent l'azote et relèvent d'autant le pH : les
    // valeurs de #805 restent des bornes (les plantes ne font que retirer), les nouvelles sont
    // relevées à part. Depuis #1163, l'éponge encrassée convertit un peu moins : plus
    // d'ammoniaque, moins de nitrites et de nitrates que les valeurs de #821, qui restent des
    // bornes.
    for (const compound of ['ammonia', 'nitrite', 'nitrate'] as const) {
      expect(water[compound]).toBe(AFTER_1163[compound]);
      expect(water[compound]).toBeLessThan(AFTER_805[compound]);
    }
    expect(water.ammonia).toBeGreaterThan(AFTER_821.ammonia);
    expect(water.nitrite).toBeLessThan(AFTER_821.nitrite);
    expect(water.nitrate).toBeLessThan(AFTER_821.nitrate);
    expect(water.ph).toBe(AFTER_1163.ph);
    expect(FRESH_PH.tropical - water.ph).toBeLessThan(
      (FRESH_PH.tropical - BEFORE_805_PH) * NITROGEN_DAY_SCALE,
    );
    // Depuis #964 (ADR 0203), la faim monte seize fois moins vite : la faim d'avant est
    // recalculée pas à pas avec l'ancienne vitesse (aucune nourriture dans ce bac), et la
    // nouvelle vérifiée à part.
    const startWorld = room.tanks[0]!.world;
    const ticks = alone.tick - startWorld.tick;
    const entities = alone.entities.map((fish, i) => {
      const def = SPECIES[fish.species];
      expect(fish.hunger).toBeCloseTo(
        startWorld.entities[i]!.hunger + ticks * SIM_DT * hungerPerSecond(def),
        9,
      );
      let hunger = startWorld.entities[i]!.hunger;
      for (let t = 0; t < ticks; t++) {
        hunger = Math.min(1, hunger + def.feeding.hungerRate * SIM_DT);
      }
      return { ...fish, hunger };
    });
    expect(
      hashWorld({
        ...alone,
        entities,
        water: { ...water, ...BEFORE_798, ph: BEFORE_805_PH },
      }),
    ).toBe(GOLDEN_HASH);
  }, 30_000);

  it('un identifiant inconnu avance tous les bacs', () => {
    const room = threeTanks(1);
    const all = stepRoom(room, 10, null, 99);
    expect(all.tanks.every((tank, i) => tank.world.tick === room.tanks[i]!.world.tick + 10)).toBe(
      true,
    );
  });
});

describe('renameTank : saisie libre (#316)', () => {
  const room = createRoom(5, ['tropical', 'recif']);

  it('renomme un bac, nom normalisé, les autres inchangés', () => {
    const renamed = renameTank(room, 1, '  Récif\tdu  salon\n');
    expect(findTank(renamed!, 1)?.name).toBe('Récif du salon');
    expect(findTank(renamed!, 0)).toBe(room.tanks[0]);
    expect(room.tanks[1]!.name).toBe('Récif');
  });

  it('refuse un nom vide (après normalisation) ou trop long', () => {
    for (const name of ['', '   ', '\u0000\u0007', '\n\t']) {
      expect(renameTank(room, 0, name)).toBeNull();
    }
    const max = 'a'.repeat(MAX_TANK_NAME_LENGTH);
    expect(findTank(renameTank(room, 0, max)!, 0)?.name).toBe(max);
    expect(renameTank(room, 0, `${max}b`)).toBeNull();
    // La borne porte sur le nom normalisé : des blancs en trop ne comptent pas.
    expect(renameTank(room, 0, `  ${max}  `)).not.toBeNull();
  });

  it('normalizeTankName remplace les caractères de contrôle', () => {
    expect(normalizeTankName('a\u0001b\u007fc')).toBe('a b c');
    expect(normalizeTankName('Bac 🐟')).toBe('Bac 🐟');
  });
});

describe('sélection et mondes de l’hôte', () => {
  it('resolveSelectedTank retombe sur le plus petit identifiant', () => {
    const room = createRoom(1, ['tropical', 'recif']);
    expect(resolveSelectedTank(room, 1)).toBe(1);
    expect(resolveSelectedTank(room, 7)).toBe(0);
    expect(resolveSelectedTank(room, null)).toBe(0);
    expect(resolveSelectedTank(room, undefined)).toBe(0);
    expect(() => resolveSelectedTank({ ...room, tanks: [] }, 0)).toThrow(RangeError);
    expect(findTank(room, 1)?.world.environment).toBe('recif');
    expect(findTank(room, 2)).toBeUndefined();
  });

  it('roomWorlds : le bac sélectionné et les autres, dans l’ordre des identifiants', () => {
    const room = createRoom(1, ['tropical', 'recif', 'bassin']);
    const worlds = roomWorlds(room, 1);
    expect(worlds.selectedTankId).toBe(1);
    expect(worlds.world).toBe(room.tanks[1]!.world);
    expect(worlds.others).toEqual([room.tanks[0]!.world, room.tanks[2]!.world]);
  });

  it('roomWorlds refuse deux bacs du même environnement (lots suivants)', () => {
    expect(() => roomWorlds(createRoom(1, ['tropical', 'tropical']), 0)).toThrow(
      /même environnement/,
    );
  });

  it('syncRoom garde identifiants et noms, et numérote les environnements nouveaux', () => {
    const tropical = createDefaultWorld(5);
    const first = syncRoom(null, tropical, []);
    expect(first.selectedTankId).toBe(0);
    expect(first.room).toMatchObject({ seed: 5, tick: 0, nextTankId: 1 });
    const renamed: RoomState = {
      ...first.room,
      tanks: [{ ...first.room.tanks[0]!, name: 'Mon bac' }],
    };
    const pond = advance(createDefaultWorld(5, 'bassin'), 30);
    const second = syncRoom(renamed, pond, [tropical]);
    expect(second.selectedTankId).toBe(1);
    expect(second.room.tick).toBe(30);
    expect(second.room.tanks.map((t) => [t.id, t.name, t.place])).toEqual([
      [0, 'Mon bac', 'piece'],
      [1, 'Bassin', 'jardin'],
    ]);
    // Un environnement quitté puis absent disparaît ; son identifiant n'est pas réutilisé.
    const third = syncRoom(second.room, createDefaultWorld(5, 'recif'), [pond]);
    expect(third.room.tanks.map((t) => t.id)).toEqual([1, 2]);
    expect(third.room.nextTankId).toBe(3);
  });

  it('syncRoom sans pièce : monde affiché en bac 0, autres dans l’ordre des environnements', () => {
    const shown = createDefaultWorld(3, 'recif');
    const synced = syncRoom(null, shown, [
      createDefaultWorld(3, 'paludarium'),
      createDefaultWorld(3, 'bassin'),
    ]);
    expect(synced.room.tanks.map((t) => t.world.environment)).toEqual([
      'recif',
      'bassin',
      'paludarium',
    ]);
    expect(synced.room.tanks.map((t) => t.world.seed)).toEqual([3, 3, 3]);
  });

  it('syncRoom refuse un environnement en double', () => {
    const tropical = createDefaultWorld(1);
    expect(() => syncRoom(null, tropical, [createDefaultWorld(2)])).toThrow(/double/);
  });

  it('placeOf et defaultTankName', () => {
    expect(placeOf('bassin')).toBe('jardin');
    expect(placeOf('eaufroide')).toBe('piece');
    expect(defaultTankName('recif')).toBe('Récif');
  });
});
