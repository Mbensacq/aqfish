// Simulations longues de `purchase-forecast.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';
import { purchaseForecast } from './purchase-forecast';
import { forecastSummary } from './purchase-forecast-lines';
import { type PurchasePlan } from './purchase-verdict';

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
  it(
    `les trois mois terminent en moins de ${FORECAST_BUDGET_MS / 1000} s`,
    () => {
      const start = performance.now();
      purchaseForecast({ ...NEONS, liters: 2000, animals: [{ species: 'neon', count: 99 }] });

      expect(performance.now() - start).toBeLessThan(FORECAST_BUDGET_MS);
    },
    FORECAST_TIMEOUT_MS,
  );

  it('bac surpeuplé (30 néons dans 20 L) : eau mauvaise, animaux affaiblis, résumé défavorable', () => {
    const summary = forecastSummary(purchaseForecast(OVERCROWDED));

    expect(summary.level).toBe('defavorable');
    expect(summary.lines.find((l) => l.topic === 'eau')?.level).toBe('defavorable');
    expect(summary.lines.find((l) => l.topic === 'sante')?.level).toBe('defavorable');
  });
});
