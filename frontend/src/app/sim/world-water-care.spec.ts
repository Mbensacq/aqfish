// @vitest-environment node
import { setLightingInPlace } from './algae';
import { BACTERIA_STARTER_DOSE, doseBacteriaStarterInPlace } from './bacteria-starter';
import { rinseFilterInPlace } from './filter-rinse';
import { DEFAULT_LAMP_ON_HOUR } from './lamp';
import { dosePhRegulatorInPlace } from './ph-regulator';
import { applyTreatmentInPlace } from './treatment';
import { treatmentContextOf } from './treatment-context';
import { changeWaterInPlace, copyWater, setHeaterInPlace, type MutableWaterState } from './water';
import { doseConditionerInPlace } from './water-conditioner';
import {
  changeWorldWater,
  changeWorldWaterInPlace,
  doseWorldBacteriaStarterInPlace,
  doseWorldConditionerInPlace,
  doseWorldPhRegulatorInPlace,
  rinseWorldFilterInPlace,
  setWorldCarbonInPlace,
  setWorldHeater,
  setWorldHeaterInPlace,
  setWorldLampOnInPlace,
  setWorldLightingInPlace,
  setWorldUntreatedTapInPlace,
  siphonWorldInPlace,
  treatWorldInPlace,
} from './world-water-care';
import { createDefaultWorld } from './world';
import type { MutableWorld } from './world-types';

/** Gestes de soin sur l'eau sortis de `world.ts` (#1247), cas que les autres tests ne prennent pas (#1258). */

const world = (): MutableWorld => createDefaultWorld(42) as MutableWorld;
const water = (w: MutableWorld): MutableWaterState => w.water as MutableWaterState;

/** Monde par défaut à l'eau chargée (nitrate, ammoniaque) : un changement d'eau s'y voit. */
function dirtyWorld(): MutableWorld {
  const w = world();
  water(w).nitrate = 20;
  water(w).ammonia = 0.5;
  return w;
}

/**
 * Le geste `act` sur un monde à l'eau chargée a le même effet (eau et résultat) que `ref` sur
 * une copie de son eau ; `mustChange` : l'eau du monde a en plus bien changé (geste sans
 * résultat renvoyé).
 */
function expectDelegates<T>(
  act: (w: MutableWorld) => T,
  ref: (copy: MutableWaterState, w: MutableWorld) => T,
  mustChange = false,
): void {
  const w = dirtyWorld();
  const before = JSON.stringify(w.water);
  const copy = copyWater(w.water);
  const expected = ref(copy, w);
  const result = act(w);
  expect(result).toEqual(expected);
  expect(w.water).toEqual(copy);
  if (mustChange) {
    expect(JSON.stringify(w.water)).not.toBe(before);
  } else {
    expect(result).toBeDefined();
  }
}

describe('gestes sur l’eau délégués au modèle (#1258)', () => {
  it('traitement, amorce, conditionneur et régulateur de pH', () => {
    expectDelegates(
      (w) => treatWorldInPlace(w, 'chaleur', 30),
      (copy, w) =>
        applyTreatmentInPlace(copy, 'chaleur', 30, treatmentContextOf(w.environment, w.entities)),
    );
    expectDelegates(doseWorldBacteriaStarterInPlace, (copy) =>
      doseBacteriaStarterInPlace(copy, BACTERIA_STARTER_DOSE),
    );
    expectDelegates(
      (w) => doseWorldConditionerInPlace(w, 'liant'),
      (copy) => doseConditionerInPlace(copy, 'liant', 1),
    );
    expectDelegates(
      (w) => doseWorldPhRegulatorInPlace(w, 1),
      (copy) => dosePhRegulatorInPlace(copy, 1),
    );
  });

  it('changement d’eau, rinçage au robinet, chauffage et éclairage', () => {
    expectDelegates(
      changeWorldWaterInPlace,
      (copy, w) => {
        changeWaterInPlace(copy, w.environment);
      },
      true,
    );
    expectDelegates(
      (w) => rinseWorldFilterInPlace(w, 'robinet'),
      (copy) => {
        rinseFilterInPlace(copy, 'robinet');
      },
      true,
    );
    expectDelegates(
      (w) => setWorldHeaterInPlace(w, 27.04),
      (copy) => setHeaterInPlace(copy, 27.04),
    );
    expectDelegates(
      (w) => setWorldLightingInPlace(w, 11),
      (copy) => setLightingInPlace(copy, 11),
    );
  });

  it('versions qui renvoient un nouvel état : le monde d’origine reste intact', () => {
    const w = dirtyWorld();
    const before = JSON.stringify(w);
    const changed = changeWorldWater(w);
    const heated = setWorldHeater(w, 30);
    expect(JSON.stringify(w)).toBe(before);
    const expectedChange = copyWater(w.water);
    changeWaterInPlace(expectedChange, w.environment);
    expect(changed.water).toEqual(expectedChange);
    expect(heated.water.heater).toBe(30);
    expect(changed.water.nitrate).toBeLessThan(w.water.nitrate);
    expect(changed.entities).toEqual(w.entities);
  });
});

describe('siphon sans granulé touché (#1258)', () => {
  it('garde le même tableau de nourriture quand rien n’est aspiré', () => {
    const w = world();
    const food = w.food;
    const pass = siphonWorldInPlace(w, [{ origin: [0, 3, 0], direction: [0, -1, 0] }]);
    expect(pass).toEqual({ points: 1, food: 0 });
    expect(w.food).toBe(food);
  });

  it('ne compte pas un rayon qui n’atteint pas le sol', () => {
    const w = world();
    const up = { origin: [0, 3, 0], direction: [0, 1, 0] } as const;
    expect(siphonWorldInPlace(w, [up, up])).toEqual({ points: 0, food: 0 });
  });
});

describe('eau du robinet non traitée (#530)', () => {
  it('écrit le drapeau quand elle est activée, l’efface quand elle est coupée', () => {
    const w = world();
    expect(w.water.untreatedTap).toBeUndefined();
    setWorldUntreatedTapInPlace(w, true);
    expect(w.water.untreatedTap).toBe(true);
    setWorldUntreatedTapInPlace(w, true);
    expect(w.water.untreatedTap).toBe(true);
    setWorldUntreatedTapInPlace(w, false);
    expect('untreatedTap' in w.water).toBe(false);
  });

  it('coupée sur une eau sans drapeau : l’eau reste sans le champ', () => {
    const w = world();
    setWorldUntreatedTapInPlace(w, false);
    expect('untreatedTap' in w.water).toBe(false);
  });
});

describe('charbon actif (#531)', () => {
  it('placé puis retiré : le champ apparaît puis disparaît, avec un message à chaque fois', () => {
    const w = world();
    const added = setWorldCarbonInPlace(w, true);
    expect(water(w).carbon).toBe(true);
    expect(added.message.length).toBeGreaterThan(0);
    const removed = setWorldCarbonInPlace(w, false);
    expect('carbon' in w.water).toBe(false);
    expect(removed.message.length).toBeGreaterThan(0);
    expect(removed.message).not.toBe(added.message);
  });
});

describe('heure d’allumage de la lampe (#584)', () => {
  it('écrit une heure autre que celle par défaut, efface celle par défaut', () => {
    const w = world();
    const other = (DEFAULT_LAMP_ON_HOUR + 3) % 24;
    expect(setWorldLampOnInPlace(w, other)).toBe(true);
    expect(water(w).lampOn).toBe(other);
    expect(setWorldLampOnInPlace(w, DEFAULT_LAMP_ON_HOUR)).toBe(true);
    expect('lampOn' in w.water).toBe(false);
  });

  it('refuse une heure hors de 0 à 23 sans rien changer', () => {
    const w = world();
    expect(setWorldLampOnInPlace(w, 7)).toBe(true);
    const before = JSON.stringify(w.water);
    expect(setWorldLampOnInPlace(w, 24)).toBe(false);
    expect(setWorldLampOnInPlace(w, -1)).toBe(false);
    expect(JSON.stringify(w.water)).toBe(before);
  });
});
