// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { AUTO_HINT_DELAY_SECONDS, autoHintDue } from './scenario-hint';

describe('indice automatique des consignes de scénario (#1180)', () => {
  it('le délai est une demi-journée de jeu, strictement positif', () => {
    expect(AUTO_HINT_DELAY_SECONDS).toBe(DEFAULT_DAY_LENGTH_SECONDS / 2);
    expect(AUTO_HINT_DELAY_SECONDS).toBeGreaterThan(0);
  });

  it('rien au moment du progrès', () => {
    expect(autoHintDue(0, 0)).toBe(false);
    expect(autoHintDue(5000, 5000)).toBe(false);
  });

  it('borne : rien juste avant le délai, l’indice pile au délai et après', () => {
    const since = 1234.5;
    expect(autoHintDue(since, since + AUTO_HINT_DELAY_SECONDS - 0.001)).toBe(false);
    expect(autoHintDue(since, since + AUTO_HINT_DELAY_SECONDS)).toBe(true);
    expect(autoHintDue(since, since + AUTO_HINT_DELAY_SECONDS + 1)).toBe(true);
    expect(autoHintDue(since, since + 100 * AUTO_HINT_DELAY_SECONDS)).toBe(true);
  });

  it('temps qui recule (bac plus ancien rechargé) : rien', () => {
    expect(autoHintDue(1000, 999)).toBe(false);
    expect(autoHintDue(AUTO_HINT_DELAY_SECONDS * 3, 0)).toBe(false);
  });

  it('temps non fini : rien', () => {
    expect(autoHintDue(Number.NaN, 1e6)).toBe(false);
    expect(autoHintDue(0, Number.NaN)).toBe(false);
    expect(autoHintDue(0, Number.POSITIVE_INFINITY)).toBe(false);
    expect(autoHintDue(Number.NEGATIVE_INFINITY, 0)).toBe(false);
  });
});
