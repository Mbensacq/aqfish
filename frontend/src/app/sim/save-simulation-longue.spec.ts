// Simulations longues de `save.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { parseWorld, serializeWorld, type ParseWorldResult, type SaveSettings } from './save';
import { advance, createDefaultWorld, feed } from './world';
import type { World } from './world-types';

/** Monde restauré, ou échec du test avec le message de refus. */
function restored(result: ParseWorldResult): {
  world: World;
  settings: SaveSettings;
  others: readonly World[];
} {
  if (!result.ok) {
    throw new Error(`sauvegarde refusée : ${result.error}`);
  }
  return result;
}

/** Sauvegarde valide d'un bac tropical avancé et nourri, en données modifiables. */
function validData(): Record<string, unknown> {
  const world = advance(feed(advance(createDefaultWorld(42), 120), 0.1, 0), 30);
  return JSON.parse(serializeWorld(world)) as Record<string, unknown>;
}

/** Relit `data` modifié par `mutate` (données JSON). */
function parseMutated(mutate: (data: Record<string, unknown>) => void): ParseWorldResult {
  const data = validData();
  mutate(data);
  return parseWorld(JSON.stringify(data));
}

describe('déterminisme après rechargement', () => {
  it.each([
    [42, 'tropical'],
    [7, 'tropical'],
    [99, 'bassin'],
    [5, 'paludarium'],
    [13, 'recif'],
  ] as const)(
    'graine %s (%s) : sauvegardé, rechargé puis avancé = jamais sauvegardé',
    (seed, environment) => {
      const saved = advance(feed(advance(createDefaultWorld(seed, environment), 300), 0, 0), 120);
      const { world: reloaded } = restored(parseWorld(serializeWorld(saved)));
      const steps = 1800;
      const continued = advance(saved, steps);
      const afterReload = advance(reloaded, steps);
      expect(afterReload).toEqual(continued);
      // `toEqual` compare les nombres avec `Object.is` : égalité au bit près, signe des
      // zéros compris ; le texte JSON doit aussi être identique.
      expect(JSON.stringify(afterReload)).toBe(JSON.stringify(continued));
      expect(afterReload.time).toBe(continued.time);
    },
    15_000,
  );
});

describe('parseWorld : champs inconnus et prototypes', () => {
  // Délai explicite (#244, docs/PIEGES.md) : ≈ 0,6 s en local, bien plus en CI lente.
  it('refuse sans lever des types inattendus partout', () => {
    for (const key of ['decor', 'fish', 'food', 'settings']) {
      for (const value of [null, 1, 'x', {}, [null], [1]]) {
        const result = parseMutated((d) => (d[key] = value));
        expect(result.ok).toBe(false);
      }
    }
    expect(parseWorld(undefined as unknown as string).ok).toBe(false);
  }, 15_000);
});
