import { burrowEntryOf, copyBurrowHolds, noteBurrowHold } from './burrow-holds';
import type { BurrowHold } from './burrow-watch';

function hold(x: number): BurrowHold {
  return { x, y: 0.06, z: -x, look: true, lookX: 9, lookZ: 9 };
}

describe('guets au terrier exposés au rendu (#1389)', () => {
  it('aucun guet noté : `null`', () => {
    expect(burrowEntryOf({})).toBeNull();
  });

  it('entrée notée, copiée du guet, puis réécrite', () => {
    const fish = {};
    const source = hold(0.1);
    noteBurrowHold(fish, source);
    source.x = 5;
    expect(burrowEntryOf(fish)).toEqual({ x: 0.1, y: 0.06, z: -0.1 });
    noteBurrowHold(fish, hold(0.2));
    expect(burrowEntryOf(fish)).toEqual({ x: 0.2, y: 0.06, z: -0.2 });
  });

  it('guet fini : oublié ; le noter de nouveau fini est sans effet', () => {
    const fish = {};
    noteBurrowHold(fish, hold(0.1));
    noteBurrowHold(fish, null);
    noteBurrowHold(fish, null);
    expect(burrowEntryOf(fish)).toBeNull();
  });

  it('copie : même rang, entrées indépendantes de l’original', () => {
    const from = [{}, {}];
    const to = [{}, {}];
    noteBurrowHold(from[1], hold(0.3));
    copyBurrowHolds(from, to);
    noteBurrowHold(from[1], hold(0.4));
    expect(burrowEntryOf(to[0])).toBeNull();
    expect(burrowEntryOf(to[1])).toEqual({ x: 0.3, y: 0.06, z: -0.3 });
    copyBurrowHolds([], []);
  });
});
