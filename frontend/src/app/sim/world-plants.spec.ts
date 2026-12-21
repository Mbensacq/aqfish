// @vitest-environment node
import { ALGAE_PATCH_COUNT, type AlgaePatch } from './algae';
import { DEFAULT_DECOR } from './decor';
import { environmentWater } from './environment';
import { initialMaintenance } from './maintenance';
import { isGrowingPlant } from './plant-growth';
import type { MutableWaterState } from './water';
import { createWorld } from './world';
import {
  recordWorldMaintenanceInPlace,
  scrapeWorldAlgaeAlongInPlace,
  scrapeWorldAlgaeInPlace,
  setWorldCatappa,
  setWorldCatappaInPlace,
  worldAlgaePatches,
  worldHasCuttablePlants,
  worldHasPrunablePlants,
  worldPlantShade,
  worldShownPlantGrowth,
} from './world-plants';
import type { MutableWorld } from './world-types';

/** Plantes et entretien sortis de `world.ts` (#1247), cas que les autres tests ne prennent pas (#1258). */

/** Bac tropical au décor par défaut, sans animal, plantes à tige poussées de `growth` voxels. */
function grownTank(growth: number): MutableWorld {
  const world = createWorld(42, [], [], DEFAULT_DECOR, 'tropical') as MutableWorld;
  const plantGrowth: Record<string, number> = {};
  for (const item of world.decor.filter(isGrowingPlant)) {
    plantGrowth[String(item.seed)] = growth;
  }
  (world.water as MutableWaterState).plantGrowth = plantGrowth;
  return world;
}

/** Le même bac déclaré bassin, où rien ne pousse : plantes à tige et pousse gardées. */
const asPond = (world: MutableWorld): MutableWorld => ({ ...world, environment: 'bassin' });

describe('plantes à tailler (#513, #1258)', () => {
  it('vrai seulement s’il y a une plante à tige dans un bac où elle pousse', () => {
    const tank = grownTank(0);
    expect(tank.decor.some(isGrowingPlant)).toBe(true);
    expect(worldHasPrunablePlants(tank)).toBe(true);
    expect(worldHasPrunablePlants(asPond(tank))).toBe(false);
    const bare = createWorld(42, [], [], [], 'tropical');
    expect(worldHasPrunablePlants(bare)).toBe(false);
  });
});

describe('plantes à couper (#644, #1258)', () => {
  it('faux dans un bac où rien ne pousse, même avec une pousse enregistrée', () => {
    const tank = grownTank(9.5);
    expect(worldHasCuttablePlants(tank)).toBe(true);
    expect(worldHasCuttablePlants(asPond(tank))).toBe(false);
  });
});

describe('entretien enregistré (#513, #1258)', () => {
  it('ouvre le calendrier au temps courant puis note la tâche faite', () => {
    const world = { ...grownTank(0), time: 120 } as MutableWorld;
    expect(world.maintenance).toBeUndefined();
    recordWorldMaintenanceInPlace(world, 'prune');
    expect(world.maintenance).toEqual({
      lastDone: { waterChange: 120, filter: 120, waterTest: 120, prune: 120 },
      log: [{ task: 'prune', time: 120 }],
    });
  });

  it('garde le calendrier existant et ne remet à jour que la tâche faite', () => {
    const world = { ...grownTank(0), time: 500, maintenance: initialMaintenance(100) };
    recordWorldMaintenanceInPlace(world as MutableWorld, 'filter');
    expect(world.maintenance).toEqual({
      lastDone: { waterChange: 100, filter: 500, waterTest: 100, prune: 100 },
      log: [{ task: 'filter', time: 500 }],
    });
  });
});

/** Bac tropical sans plante où seule la plaque d'algues `index` est visible. */
function algaeTank(index: number): MutableWorld {
  const world = createWorld(42, [], [], [], 'tropical') as MutableWorld;
  const cover = Array.from({ length: ALGAE_PATCH_COUNT }, (_, i) => (i === index ? 1 : 0));
  (world.water as MutableWaterState).algae = cover;
  return world;
}

/** Rayon tiré du centre de l'eau vers le centre de la plaque `patch`. */
function rayTo(world: MutableWorld, patch: AlgaePatch) {
  const w = environmentWater(world);
  const origin = [(w.minX + w.maxX) / 2, (w.minY + w.maxY) / 2, (w.minZ + w.maxZ) / 2] as const;
  const direction = [patch.x - origin[0], patch.y - origin[1], patch.z - origin[2]] as const;
  return { origin, direction };
}

describe('plaques d’algues du bac (#476, #1258)', () => {
  it('aucune plaque hors des bacs à algues, des plaques dans le bac tropical', () => {
    expect(worldAlgaePatches(createWorld(42, [], [], [], 'bassin'))).toEqual([]);
    expect(worldAlgaePatches(createWorld(42, [], [], [], 'tropical'))).toHaveLength(
      ALGAE_PATCH_COUNT,
    );
  });

  it('raclette sur la plaque d’indice 0 : renvoie 0 et la retire de l’eau', () => {
    const world = algaeTank(0);
    const { origin, direction } = rayTo(world, worldAlgaePatches(world)[0]);
    expect(scrapeWorldAlgaeInPlace(world, origin, direction)).toBe(0);
    expect(world.water.algae).toBeUndefined();
  });

  it('passage de raclette : retire la plaque touchée, ne renvoie rien sans plaque', () => {
    const world = algaeTank(3);
    const ray = rayTo(world, worldAlgaePatches(world)[3]);
    expect(scrapeWorldAlgaeAlongInPlace(world, [ray])).toEqual([3]);
    expect(world.water.algae).toBeUndefined();
    expect(scrapeWorldAlgaeAlongInPlace(world, [ray])).toEqual([]);
  });
});

describe('pousse affichée et ombre des plantes (#477, #1258)', () => {
  it('pousse affichée seulement pour une plante à tige d’un bac où elle pousse', () => {
    const tank = grownTank(9.5);
    const tall = tank.decor.findIndex(isGrowingPlant);
    const other = tank.decor.findIndex((item) => !isGrowingPlant(item));
    expect(other).toBeGreaterThanOrEqual(0);
    expect(worldShownPlantGrowth(tank, tall)).toBeGreaterThan(0);
    expect(worldShownPlantGrowth(tank, other)).toBe(0);
    expect(worldShownPlantGrowth(tank, tank.decor.length)).toBe(0);
    expect(worldShownPlantGrowth(asPond(tank), tall)).toBe(0);
  });

  it('ombre des plantes hautes au fond, aucune dans un bac où rien ne pousse', () => {
    const tank = grownTank(40);
    expect(worldPlantShade(tank)).toBeLessThan(1);
    expect(worldPlantShade(asPond(tank))).toBe(1);
  });
});

describe('feuilles de catappa (#239, #1258)', () => {
  it('ajoute des feuilles, puis efface le champ sans feuille', () => {
    const world = grownTank(0);
    setWorldCatappaInPlace(world, 2);
    expect(world.water.catappa).toHaveLength(2);
    setWorldCatappaInPlace(world, 0);
    expect('catappa' in world.water).toBe(false);
  });

  it('version qui renvoie un nouvel état : le monde d’origine reste intact', () => {
    const world = grownTank(0);
    const next = setWorldCatappa(world, 3);
    expect(next.water.catappa).toHaveLength(3);
    expect(world.water.catappa).toBeUndefined();
  });
});

describe('raclette sans plaque touchée (#476, #1258)', () => {
  it('renvoie -1 et laisse l’eau intacte', () => {
    const world = grownTank(0);
    const before = JSON.stringify(world.water);
    expect(scrapeWorldAlgaeInPlace(world, [9, 9, 9], [0, 1, 0])).toBe(-1);
    expect(JSON.stringify(world.water)).toBe(before);
  });
});
