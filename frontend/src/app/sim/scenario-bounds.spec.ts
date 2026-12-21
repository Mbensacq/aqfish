// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { aboveOutOf, atMostOutOf, countOutOf, outOf, strictlyInsideOutOf } from './scenario-bounds';

describe('bornes des valeurs d’un scénario (#1172)', () => {
  it('outOf : bornes comprises, non fini refusé', () => {
    expect(outOf(0, 0, 1, 'x')).toBeNull();
    expect(outOf(1, 0, 1, 'x')).toBeNull();
    expect(outOf(1.01, 0, 1, 'x')).toBe('x dans [0, 1] attendu (reçu : 1.01)');
    expect(outOf(Number.NaN, 0, 1, 'x')).toBe('x dans [0, 1] attendu (reçu : NaN)');
  });

  it('countOutOf : entiers seulement, bornes comprises', () => {
    expect(countOutOf(0, 0, 3, 'n')).toBeNull();
    expect(countOutOf(3, 0, 3, 'n')).toBeNull();
    expect(countOutOf(1.5, 0, 3, 'n')).toBe('n dans [0, 3] attendu (reçu : 1.5)');
    expect(countOutOf(4, 0, 3, 'n')).not.toBeNull();
  });

  it('atMostOutOf : maximum exclu', () => {
    expect(atMostOutOf(0, 0, 1, 'x')).toBeNull();
    expect(atMostOutOf(0.999, 0, 1, 'x')).toBeNull();
    expect(atMostOutOf(1, 0, 1, 'x')).toBe('x dans [0, 1[ attendu (reçu : 1)');
    expect(atMostOutOf(Number.POSITIVE_INFINITY, 0, 1, 'x')).not.toBeNull();
  });

  it('aboveOutOf : minimum exclu, maximum compris (#1190)', () => {
    expect(aboveOutOf(0.01, 0, 400, 'KH')).toBeNull();
    expect(aboveOutOf(400, 0, 400, 'KH')).toBeNull();
    expect(aboveOutOf(0, 0, 400, 'KH')).toBe('KH dans ]0, 400] attendu (reçu : 0)');
    expect(aboveOutOf(400.5, 0, 400, 'KH')).toBe('KH dans ]0, 400] attendu (reçu : 400.5)');
    expect(aboveOutOf(Number.POSITIVE_INFINITY, 0, 400, 'KH')).not.toBeNull();
    expect(aboveOutOf(Number.NaN, 0, 400, 'KH')).not.toBeNull();
  });

  it('strictlyInsideOutOf : bornes exclues des deux côtés', () => {
    expect(strictlyInsideOutOf(0.3, 0, 1, 'x')).toBeNull();
    expect(strictlyInsideOutOf(0, 0, 1, 'x')).toBe('x dans ]0, 1[ attendu (reçu : 0)');
    expect(strictlyInsideOutOf(1, 0, 1, 'x')).toBe('x dans ]0, 1[ attendu (reçu : 1)');
    expect(strictlyInsideOutOf(Number.NaN, 0, 1, 'x')).not.toBeNull();
  });
});
