import { describe, expect, it } from 'vitest';

import { FILTER_MATURATION_DAYS } from './filter-maturation';
import { environmentById } from './environment';
import { FORECAST_DAYS, purchaseForecast } from './purchase-forecast';
import { forecastSummary } from './purchase-forecast-lines';
import { GAME_APPROXIMATION_LABEL } from './purchase-line';
import { purchaseVerdict, type PurchasePlan } from './purchase-verdict';

/** Délai imposé par l'issue #996 aux trois mois en accéléré, sur la CI. */
const FORECAST_BUDGET_MS = 10_000;
/** Délai Vitest du test de budget : au-dessus du budget, pour que l'assertion décide (#1005). */
const FORECAST_TIMEOUT_MS = FORECAST_BUDGET_MS * 3;

const NEONS: PurchasePlan = {
  liters: 60,
  environment: 'tropical',
  animals: [{ species: 'neon', count: 6 }],
  plants: ['anubias-nana'],
};

const OVERCROWDED: PurchasePlan = {
  liters: 20,
  environment: 'tropical',
  animals: [{ species: 'neon', count: 30 }],
  plants: [],
};

describe('trois mois en accéléré (#996)', () => {
  it('mêmes entrées, même résumé des trois mois (déterminisme)', () => {
    const first = forecastSummary(purchaseForecast(NEONS));
    const second = forecastSummary(purchaseForecast({ ...NEONS, animals: [...NEONS.animals] }));

    expect(second).toEqual(first);
  }, 30_000);

  it(
    `les trois mois terminent en moins de ${FORECAST_BUDGET_MS / 1000} s`,
    () => {
      const start = performance.now();
      purchaseForecast({ ...NEONS, liters: 2000, animals: [{ species: 'neon', count: 99 }] });

      expect(performance.now() - start).toBeLessThan(FORECAST_BUDGET_MS);
    },
    FORECAST_TIMEOUT_MS,
  );

  it('cycle de l’azote : animaux ajoutés une fois l’eau prête, filtre mûr vers 8 semaines', () => {
    const forecast = purchaseForecast(NEONS);

    expect(FORECAST_DAYS).toBeGreaterThan(FILTER_MATURATION_DAYS);
    expect(forecast.animalsDay).toBeGreaterThan(7);
    expect(forecast.animalsDay).toBeLessThan(FILTER_MATURATION_DAYS);
    expect(forecast.filterMatureDay).toBe(FILTER_MATURATION_DAYS);
    expect(forecast.animalsIn).toBe(6);
    expect(forecast.animalsLeft).toBe(6);
    expect(forecast.ammonia.day).toBeGreaterThan(forecast.animalsDay!);
  });

  it('bac surpeuplé (30 néons dans 20 L) : eau mauvaise, animaux affaiblis, résumé défavorable', () => {
    const summary = forecastSummary(purchaseForecast(OVERCROWDED));

    expect(summary.level).toBe('defavorable');
    expect(summary.lines.find((l) => l.topic === 'eau')?.level).toBe('defavorable');
    expect(summary.lines.find((l) => l.topic === 'sante')?.level).toBe('defavorable');
  });

  // Le défaut du scénario S3 est à long terme (taille adulte, 150 L) : le verdict d'achat le
  // porte ; sur trois mois, les deux juvéniles gardent une eau « bonne » (#1002). Le résumé est
  // donc favorable, et ce test le prouve par la simulation plutôt que de le supposer.
  it('bac de 120 L et deux poissons rouges (scénario S3) : verdict défavorable motivé, trois mois sans alerte', () => {
    const plan: PurchasePlan = {
      liters: 120,
      environment: 'eaufroide',
      animals: [{ species: 'rouge', count: 2 }],
      plants: [],
    };

    const verdict = purchaseVerdict(plan);
    const summary = forecastSummary(purchaseForecast(plan));

    expect(verdict.level).toBe('defavorable');
    const capacity = verdict.lines.find((l) => l.topic === 'capacite');
    expect(capacity?.level).toBe('defavorable');
    expect(capacity?.text).toMatch(/150 L/);
    expect(verdict.lines.find((l) => l.topic === 'taille')?.text).toMatch(/cm/);
    expect(verdict.lines.find((l) => l.topic === 'duree-de-vie')?.text).toMatch(/ans/);
    expect(summary.lines.map((l) => l.topic)).toEqual(['cycle-azote', 'eau', 'sante', 'algues']);
    expect(summary.level).toBe('favorable');
    const water = summary.lines.find((l) => l.topic === 'eau');
    expect(water?.level).toBe('favorable');
    expect(water?.text).toMatch(/« bonne » tout du long/);
    const health = summary.lines.find((l) => l.topic === 'sante');
    expect(health?.level).toBe('favorable');
    expect(health?.text).toMatch(/2 sur 2/);
  });

  it('deux axolotls : repas comptés sur trois mois, donc santé pleine et eau chargée (#1411)', () => {
    const forecast = purchaseForecast({
      liters: 150,
      environment: 'eaufroide',
      animals: [{ species: 'axolotl', count: 2 }],
      plants: [],
    });

    // Sans repas à gros pas, leur faim les mettrait au plancher de santé en quelques jours.
    expect(forecast.animalsLeft).toBe(2);
    expect(forecast.minHealth).toBe(1);
    expect(forecast.ammonia.value).toBeGreaterThan(0);
  });

  it('sans animal : cyclage seul, ni eau ni santé dans le résumé', () => {
    const forecast = purchaseForecast({ ...NEONS, animals: [] });

    expect(forecast.animalsIn).toBe(0);
    expect(forecast.worstQuality).toBe('bonne');
    expect(forecastSummary(forecast).lines.map((l) => l.topic)).toEqual(['cycle-azote', 'algues']);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    'volume %s : le volume du bac du milieu sert, sans lever',
    (liters) => {
      const forecast = purchaseForecast({ ...NEONS, liters });

      expect(forecast.animalsIn).toBe(6);
    },
  );

  it.each(['tropical', 'bassin', 'paludarium', 'recif', 'eaufroide'] as const)(
    '« %s » : chaque ligne du résumé porte une raison et une source ou « approximation de jeu »',
    (environment) => {
      const summary = forecastSummary(
        purchaseForecast({
          liters: 100,
          environment,
          animals: environmentById(environment).population,
          plants: [],
        }),
      );

      for (const line of summary.lines) {
        expect(line.text.trim()).not.toBe('');
        expect(line.source.trim()).not.toBe('');
        expect(line.source).not.toMatch(/docs\//);
      }
      expect(summary.lines.some((l) => l.source.includes(GAME_APPROXIMATION_LABEL))).toBe(true);
    },
  );
});
